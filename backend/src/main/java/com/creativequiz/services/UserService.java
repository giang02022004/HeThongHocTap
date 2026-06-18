package com.creativequiz.services;

import com.creativequiz.models.User;
import com.creativequiz.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }

    public User updateProfile(Long userId, User profileData) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("Không tìm thấy người dùng!"));

        // Kiểm tra độc nhất của username nếu người dùng muốn đổi tên
        if (profileData.getUsername() != null && !profileData.getUsername().equals(user.getUsername())) {
            if (userRepository.existsByUsername(profileData.getUsername())) {
                throw new Exception("Tên người dùng này đã được sử dụng!");
            }
            user.setUsername(profileData.getUsername());
        }

        if (profileData.getInterests() != null) user.setInterests(profileData.getInterests());
        if (profileData.getSkills() != null) user.setSkills(profileData.getSkills());
        if (profileData.getJob() != null) user.setJob(profileData.getJob());
        if (profileData.getGoals() != null) user.setGoals(profileData.getGoals());
        if (profileData.getLevel() != null) user.setLevel(profileData.getLevel());
        if (profileData.getAgeGroup() != null) user.setAgeGroup(profileData.getAgeGroup());

        return userRepository.save(user);
    }

    public void changePassword(Long userId, String oldPassword, String newPassword) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("Không tìm thấy người dùng!"));

        if (!passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new Exception("Mật khẩu cũ không chính xác!");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    public User updateAvatar(Long userId, String avatarUrl) throws Exception {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("Không tìm thấy người dùng!"));
        
        user.setAvatar(avatarUrl);
        return userRepository.save(user);
    }

    public java.util.List<User> findAllUsers() {
        return userRepository.findAll();
    }

    public User updateAdminRole(Long userId, String newRole, Long companyId) throws Exception {
        User user = userRepository.findById(userId).orElseThrow(() -> new Exception("Không tìm thấy người dùng!"));
        user.setRole(newRole);
        if (companyId != null) {
            com.creativequiz.models.Company company = new com.creativequiz.models.Company();
            company.setId(companyId);
            user.setCompany(company);
        } else {
            user.setCompany(null);
        }
        return userRepository.save(user);
    }

    public User updateStatus(Long userId, String status) throws Exception {
        User user = userRepository.findById(userId).orElseThrow(() -> new Exception("Không tìm thấy người dùng!"));
        user.setStatus(status);
        return userRepository.save(user);
    }
}
