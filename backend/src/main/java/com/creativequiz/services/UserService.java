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

        if (profileData.getUsername() != null) user.setUsername(profileData.getUsername());
        if (profileData.getInterests() != null) user.setInterests(profileData.getInterests());
        if (profileData.getSkills() != null) user.setSkills(profileData.getSkills());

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
}
