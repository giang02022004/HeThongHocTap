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

@CrossOrigin(origins = "*", maxAge = 3600)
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
  JwtUtils jwtUtils;

  @PostMapping("/signin")
  public ResponseEntity<?> dangNhap(@Valid @RequestBody LoginRequest yeuCauDangNhap) {

    Authentication xacThuc = authenticationManager.authenticate(
        new UsernamePasswordAuthenticationToken(yeuCauDangNhap.getUsername(), yeuCauDangNhap.getPassword()));

    SecurityContextHolder.getContext().setAuthentication(xacThuc);
    String maJwt = jwtUtils.generateJwtToken(xacThuc);
    
    UserDetailsImpl thongTinNguoiDung = (UserDetailsImpl) xacThuc.getPrincipal();    
    List<String> danhSachQuyen = thongTinNguoiDung.getAuthorities().stream()
        .map(quyen -> quyen.getAuthority())
        .collect(Collectors.toList());

    return ResponseEntity.ok(new JwtResponse(maJwt, 
                         thongTinNguoiDung.getId(), 
                         thongTinNguoiDung.getUsername(), 
                         thongTinNguoiDung.getEmail(), 
                         danhSachQuyen));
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

    if (vaiTro == null) {
      nguoiDungMoi.setRole("ROLE_USER");
    } else {
      if (vaiTro.equals("admin")) {
        nguoiDungMoi.setRole("ROLE_ADMIN");
      } else {
        nguoiDungMoi.setRole("ROLE_USER");
      }
    }

    userRepository.save(nguoiDungMoi);

    return ResponseEntity.ok(new MessageResponse("Đăng ký tài khoản thành công!"));
  }
}
