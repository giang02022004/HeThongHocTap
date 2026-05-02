package com.creativequiz.controllers;

import com.creativequiz.models.Company;
import com.creativequiz.repository.CompanyRepository;
import com.creativequiz.security.SecurityUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/company")
public class CompanyController {

    @Autowired
    private CompanyRepository companyRepository;
    @GetMapping("/admin/list")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getAllCompanies() {
        return ResponseEntity.ok(companyRepository.findAll());
    }

    @PostMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createCompany(@RequestBody Company company) {
        // Tự sinh mã công ty (subdomain) nếu admin không nhập
        if (company.getSubdomain() == null || company.getSubdomain().isBlank()) {
            String base = company.getName()
                    .toLowerCase()
                    .replaceAll("[^a-z0-9]", "")   // bỏ ký tự đặc biệt
                    .replaceAll("\\s+", "");         // bỏ khoảng trắng
            if (base.isEmpty()) base = "company";
            // Thêm 4 chữ số ngẫu nhiên để đảm bảo unique
            String code = base + String.format("%04d", (int)(Math.random() * 9000) + 1000);
            // Đảm bảo không trùng
            while (companyRepository.findBySubdomain(code).isPresent()) {
                code = base + String.format("%04d", (int)(Math.random() * 9000) + 1000);
            }
            company.setSubdomain(code);
        } else {
            // Kiểm tra mã không trùng
            String code = company.getSubdomain().toLowerCase().replaceAll("[^a-z0-9]", "");
            if (companyRepository.findBySubdomain(code).isPresent()) {
                return ResponseEntity.badRequest().body(java.util.Map.of("message", "Mã công ty đã tồn tại, vui lòng chọn mã khác!"));
            }
            company.setSubdomain(code);
        }
        return ResponseEntity.ok(companyRepository.save(company));
    }

    @PutMapping("/admin/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateCompany(@PathVariable Long id, @RequestBody Company companyDetails) {
        Company company = companyRepository.findById(id).orElseThrow();
        company.setName(companyDetails.getName());
        // Cho phép cập nhật subdomain nếu muốn
        if (companyDetails.getSubdomain() != null && !companyDetails.getSubdomain().isBlank()) {
            String newCode = companyDetails.getSubdomain().toLowerCase().replaceAll("[^a-z0-9]", "");
            java.util.Optional<Company> existing = companyRepository.findBySubdomain(newCode);
            if (existing.isPresent() && !existing.get().getId().equals(id)) {
                return ResponseEntity.badRequest().body(java.util.Map.of("message", "Mã công ty đã tồn tại!"));
            }
            company.setSubdomain(newCode);
        }
        return ResponseEntity.ok(companyRepository.save(company));
    }

    @DeleteMapping("/admin/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteCompany(@PathVariable Long id) {
        companyRepository.deleteById(id);
        return ResponseEntity.ok(java.util.Map.of("message", "Xóa công ty thành công"));
    }

    @GetMapping("/onboarding-config")
    public ResponseEntity<?> getOnboardingConfig() {
        Long companyId = SecurityUtils.getCurrentCompanyId();
        if (companyId == null) {
            return ResponseEntity.ok().build();
        }

        Optional<Company> companyOpt = companyRepository.findById(companyId);
        if (companyOpt.isPresent()) {
            Company company = companyOpt.get();
            return ResponseEntity.ok(new OnboardingConfigResponse(
                    company.getCustomJobs(),
                    company.getCustomSkills(),
                    company.getCustomGoals(),
                    company.getCustomInterests()
            ));
        }
        return ResponseEntity.ok().build();
    }

    @PutMapping("/onboarding-config")
    @PreAuthorize("hasRole('COMPANY_ADMIN')")
    public ResponseEntity<?> updateOnboardingConfig(@RequestBody OnboardingConfigResponse request) {
        Long companyId = SecurityUtils.getCurrentCompanyId();
        if (companyId == null) {
            return ResponseEntity.status(403).body("Không tìm thấy công ty");
        }

        Optional<Company> companyOpt = companyRepository.findById(companyId);
        if (companyOpt.isPresent()) {
            Company company = companyOpt.get();
            company.setCustomJobs(request.getCustomJobs());
            company.setCustomSkills(request.getCustomSkills());
            company.setCustomGoals(request.getCustomGoals());
            company.setCustomInterests(request.getCustomInterests());
            companyRepository.save(company);
            return ResponseEntity.ok("Cập nhật thành công cấu hình Onboarding");
        }
        return ResponseEntity.notFound().build();
    }
    @Autowired
    private com.creativequiz.repository.UserRepository userRepository;

    @Autowired
    private com.creativequiz.repository.QuizResultRepository quizResultRepository;

    @GetMapping("/users/scores")
    @PreAuthorize("hasRole('COMPANY_ADMIN')")
    public ResponseEntity<?> getCompanyUserScores() {
        Long companyId = SecurityUtils.getCurrentCompanyId();
        if (companyId == null) {
            return ResponseEntity.status(403).body("Không tìm thấy công ty");
        }

        java.util.List<com.creativequiz.models.User> users = userRepository.findByCompanyId(companyId);
        java.util.List<java.util.Map<String, Object>> userScores = new java.util.ArrayList<>();

        for (com.creativequiz.models.User user : users) {
            java.util.List<com.creativequiz.models.QuizResult> results = quizResultRepository.findByUserId(user.getId());
            float totalScore = 0;
            for (com.creativequiz.models.QuizResult res : results) {
                if (res.getScore() != null) {
                    totalScore += res.getScore();
                }
            }
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("userId", user.getId());
            map.put("username", user.getUsername());
            map.put("email", user.getEmail());
            map.put("totalScore", totalScore);
            map.put("quizCount", results.size());
            userScores.add(map);
        }

        userScores.sort((a, b) -> Float.compare((Float) b.get("totalScore"), (Float) a.get("totalScore")));
        return ResponseEntity.ok(userScores);
    }
    public static class OnboardingConfigResponse {
        private String customJobs;
        private String customSkills;
        private String customGoals;
        private String customInterests;

        public OnboardingConfigResponse() {}

        public OnboardingConfigResponse(String customJobs, String customSkills, String customGoals, String customInterests) {
            this.customJobs = customJobs;
            this.customSkills = customSkills;
            this.customGoals = customGoals;
            this.customInterests = customInterests;
        }

        public String getCustomJobs() { return customJobs; }
        public void setCustomJobs(String customJobs) { this.customJobs = customJobs; }

        public String getCustomSkills() { return customSkills; }
        public void setCustomSkills(String customSkills) { this.customSkills = customSkills; }

        public String getCustomGoals() { return customGoals; }
        public void setCustomGoals(String customGoals) { this.customGoals = customGoals; }

        public String getCustomInterests() { return customInterests; }
        public void setCustomInterests(String customInterests) { this.customInterests = customInterests; }
    }
}
