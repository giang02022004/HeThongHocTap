package com.creativequiz.controllers;

import com.creativequiz.models.User;
import com.creativequiz.payload.request.LoginRequest;
import com.creativequiz.payload.request.SignupRequest;
import com.creativequiz.payload.response.JwtResponse;
import com.creativequiz.payload.response.MessageResponse;
import com.creativequiz.repository.UserRepository;
import com.creativequiz.security.jwt.JwtUtils;
import com.creativequiz.security.services.UserDetailsImpl;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  @Autowired
  AuthenticationManager authenticationManager;

  @Autowired
  UserRepository userRepository;

  @Autowired
  PasswordEncoder encoder;

  @Autowired
  com.creativequiz.repository.CompanyRepository companyRepository;

  @Autowired
  JwtUtils jwtUtils;

  @PostMapping("/signin")
  public ResponseEntity<?> dangNhap(@Valid @RequestBody LoginRequest yeuCauDangNhap) {

    Authentication xacThuc = authenticationManager.authenticate(
        new UsernamePasswordAuthenticationToken(yeuCauDangNhap.getUsername(), yeuCauDangNhap.getPassword()));

    SecurityContextHolder.getContext().setAuthentication(xacThuc);

    UserDetailsImpl thongTinNguoiDung = (UserDetailsImpl) xacThuc.getPrincipal();

    // ── Kiểm tra tài khoản bị khóa ────────────────────────────────────────────
    // Phải load lại từ DB vì UserDetailsImpl chỉ cache status tại thời điểm tạo token.
    // Admin có thể khóa user BẤT KỲ LÚC NÀO mà không cần user đăng xuất trước.
    com.creativequiz.models.User userEntity =
        userRepository.findById(thongTinNguoiDung.getId())
            .orElseThrow(() -> new RuntimeException("Người dùng không tồn tại"));

    if ("banned".equalsIgnoreCase(userEntity.getStatus())) {
      SecurityContextHolder.clearContext();
      return ResponseEntity.status(403)
          .body(new com.creativequiz.payload.response.MessageResponse(
              "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ."));
    }
    // ──────────────────────────────────────────────────────────────────────────

    ResponseCookie maJwtCookie = jwtUtils.generateJwtCookie(thongTinNguoiDung);

    List<String> danhSachQuyen = thongTinNguoiDung.getAuthorities().stream()
        .map(quyen -> quyen.getAuthority())
        .collect(Collectors.toList());

    com.creativequiz.models.Company company = userEntity.getCompany();

    return ResponseEntity.ok()
        .header(HttpHeaders.SET_COOKIE, maJwtCookie.toString())
        .body(new JwtResponse(maJwtCookie.getValue(),
                         thongTinNguoiDung.getId(),
                         thongTinNguoiDung.getUsername(),
                         thongTinNguoiDung.getEmail(),
                         danhSachQuyen,
                         thongTinNguoiDung.getJob(),
                         thongTinNguoiDung.getGoals(),
                         thongTinNguoiDung.getInterests(),
                         thongTinNguoiDung.getSkills(),
                         thongTinNguoiDung.getLevel(),
                         thongTinNguoiDung.getLearningStyle(),
                         thongTinNguoiDung.getBehaviorSummary(),
                         company != null ? company.getId() : null,
                         company != null ? company.getName() : null,
                         company != null ? company.getLogoUrl() : null,
                         company != null ? company.getThemeColor() : null,
                         userEntity.getFaceImage(),
                         thongTinNguoiDung.getAgeGroup()));
  }

  @PostMapping("/signout")
  public ResponseEntity<?> dangXuat() {
    ResponseCookie cookie = jwtUtils.getCleanJwtCookie();
    return ResponseEntity.ok()
        .header(HttpHeaders.SET_COOKIE, cookie.toString())
        .body(new MessageResponse("Bạn đã đăng xuất!"));
  }

  @PostMapping("/signup")
  public ResponseEntity<?> dangKy(@Valid @RequestBody SignupRequest yeuCauDangKy) {
    // Kiểm tra tên đăng nhập đã tồn tại chưa
    if (userRepository.existsByUsername(yeuCauDangKy.getUsername())) {
      return ResponseEntity
          .badRequest()
          .body(new MessageResponse("Lỗi: Tên đăng nhập đã được sử dụng!"));
    }

    // Kiểm tra email đã tồn tại chưa
    if (userRepository.existsByEmail(yeuCauDangKy.getEmail())) {
      return ResponseEntity
          .badRequest()
          .body(new MessageResponse("Lỗi: Email đã được đăng ký!"));
    }

    // Tạo tài khoản người dùng mới
    User nguoiDungMoi = new User(yeuCauDangKy.getUsername(), 
               yeuCauDangKy.getEmail(),
               encoder.encode(yeuCauDangKy.getPassword()));

    String vaiTro = yeuCauDangKy.getRole();

    if ("admin".equalsIgnoreCase(vaiTro)) {
        nguoiDungMoi.setRole("ROLE_ADMIN");
    } else if ("company_admin".equalsIgnoreCase(vaiTro) || "ROLE_COMPANY_ADMIN".equalsIgnoreCase(vaiTro)) {
        nguoiDungMoi.setRole("ROLE_COMPANY_ADMIN");
    } else {
        nguoiDungMoi.setRole("ROLE_USER");
    }

    // Gắn công ty theo mã subdomain (bắt buộc nếu là COMPANY_ADMIN)
    if (yeuCauDangKy.getCompanyCode() != null && !yeuCauDangKy.getCompanyCode().isEmpty()) {
        java.util.Optional<com.creativequiz.models.Company> compOpt =
                companyRepository.findBySubdomain(yeuCauDangKy.getCompanyCode());
        if (compOpt.isPresent()) {
            nguoiDungMoi.setCompany(compOpt.get());
        } else {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Lỗi: Mã doanh nghiệp không hợp lệ!"));
        }
    } else if ("ROLE_COMPANY_ADMIN".equals(nguoiDungMoi.getRole())) {
        // Company Admin bắt buộc phải có mã công ty
        return ResponseEntity.badRequest()
                .body(new MessageResponse("Lỗi: Quản trị viên công ty cần nhập mã doanh nghiệp!"));
    }

    userRepository.save(nguoiDungMoi);
    return ResponseEntity.ok(new MessageResponse("Đăng ký tài khoản thành công!"));
  }
}
