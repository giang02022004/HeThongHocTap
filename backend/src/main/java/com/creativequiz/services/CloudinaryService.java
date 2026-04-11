package com.creativequiz.services;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@Service
public class CloudinaryService {

    @Autowired
    private Cloudinary cloudinary;

    public String upload(MultipartFile file) throws IOException {
        // Sử dụng resource_type auto để Cloudinary tự nhận diện Video/Image/File
        Map uploadResult = cloudinary.uploader().upload(file.getBytes(),
                ObjectUtils.asMap("resource_type", "auto"));
        return uploadResult.get("secure_url").toString(); // Sử dụng secure_url để luôn dùng HTTPS
    }

    public String uploadVideo(MultipartFile file) throws IOException {
        // Với video cực lớn (từ 100MB+), Cloudinary khuyến khích dùng upload_large hoặc đảm bảo resource_type là video
        Map uploadResult = cloudinary.uploader().upload(file.getBytes(),
                ObjectUtils.asMap("resource_type", "video"));
        return uploadResult.get("secure_url").toString();
    }
}
