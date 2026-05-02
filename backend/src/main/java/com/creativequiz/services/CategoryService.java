package com.creativequiz.services;

import com.creativequiz.models.Category;
import com.creativequiz.repository.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class CategoryService {

    @Autowired
    private CategoryRepository categoryRepository;

    /**
     * Lấy tất cả danh mục đang hoạt động (không bao gồm các danh mục đã xóa mềm)
     */
    public List<Category> layTatCaDanhMucHoatDong() {
        return categoryRepository.findAllActive();
    }

    /**
     * Lấy tất cả danh mục cho Admin (bao gồm cả bị khóa/xóa mềm)
     */
    public List<Category> layTatCaDanhMucAdmin() {
        return categoryRepository.findAll();
    }

    /**
     * Tìm kiếm danh mục theo mã định danh (ID)
     */
    public Optional<Category> layDanhMucTheoId(Long id) {
        return categoryRepository.findById(id);
    }

    /**
     * Lưu mới một danh mục vào hệ thống
     */
    @Transactional
    public Category luuDanhMuc(Category danhMuc) {
        if (danhMuc.getParentCategory() != null && danhMuc.getParentCategory().getId() != null) {
            Category cha = categoryRepository.findById(danhMuc.getParentCategory().getId()).orElse(null);
            danhMuc.setParentCategory(cha);
        }
        
        Long companyId = com.creativequiz.security.SecurityUtils.getCurrentCompanyId();
        if (companyId != null) {
            com.creativequiz.models.Company comp = new com.creativequiz.models.Company();
            comp.setId(companyId);
            danhMuc.setCompany(comp);
            danhMuc.setIsPrivate(true);
        }
        
        return categoryRepository.save(danhMuc);
    }

    /**
     * Cập nhật thông tin danh mục hiện có
     */
    @Transactional
    public Optional<Category> capNhatDanhMuc(Long id, Category duLieuMoi) {
        return categoryRepository.findById(id).map(danhMucHienTai -> {
            danhMucHienTai.setName(duLieuMoi.getName());
            danhMucHienTai.setDescription(duLieuMoi.getDescription());
            danhMucHienTai.setStatus(duLieuMoi.getStatus());
            
            // Xử lý cập nhật danh mục cha
            if (duLieuMoi.getParentCategory() != null && duLieuMoi.getParentCategory().getId() != null) {
                // Tránh việc gán chính nó làm cha của nó
                if (!duLieuMoi.getParentCategory().getId().equals(id)) {
                    Category cha = categoryRepository.findById(duLieuMoi.getParentCategory().getId()).orElse(null);
                    danhMucHienTai.setParentCategory(cha);
                }
            } else {
                danhMucHienTai.setParentCategory(null);
            }
            
            return categoryRepository.save(danhMucHienTai);
        });
    }

    /**
     * Xử lý xóa danh mục: 
     * - Nếu có khóa học: Xóa mềm (chỉ ẩn đi để giữ dữ liệu lịch sử)
     * - Nếu không có khóa học: Xóa cứng (xóa hoàn toàn khỏi database)
     */
    @Transactional
    public boolean xoaDanhMuc(Long id) {
        return categoryRepository.findById(id).map(danhMuc -> {
            // Kiểm tra ràng buộc nghiệp vụ: Nếu đã có khóa học gắn với danh mục này
            if (danhMuc.getCourses() != null && !danhMuc.getCourses().isEmpty()) {
                danhMuc.setStatus("deleted");
                categoryRepository.save(danhMuc);
                return true; // Đã xử lý xóa mềm
            } else {
                categoryRepository.delete(danhMuc);
                return true; // Đã xóa cứng thành công
            }
        }).orElse(false);
    }
}
