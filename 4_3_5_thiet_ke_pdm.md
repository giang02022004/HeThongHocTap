### 4.3.5. Thiết kế Từ điển Dữ liệu Vật lý (PDM)

Hệ thống CreativeQuiz bao gồm 17 thực thể được cài đặt trên hệ quản trị Cơ sở dữ liệu quan hệ (RDBMS). Dưới đây là từ điển dữ liệu chi tiết cho toàn bộ 17 bảng trong hệ thống, bao gồm kiểu dữ liệu vật lý và các ràng buộc toàn vẹn.

#### I. Module Quản trị B2B (Core)

**1. Bảng `doanh_nghiep` (Tổ chức / Công ty)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_doanh_nghiep` | BIGINT | **PK**, AUTO_INCREMENT | Mã định danh doanh nghiệp |
| `ten_doanh_nghiep` | VARCHAR(255) | NOT NULL | Tên công ty đối tác |
| `subdomain` | VARCHAR(255) | **UNIQUE** | Tên miền phụ cấp phát riêng |
| `logo_url` | VARCHAR(255) | NULL | Đường dẫn ảnh logo |
| `mau_chu_de` | VARCHAR(50) | NULL | Mã màu hex chủ đạo |
| `trang_thai` | VARCHAR(50) | **CHECK** (`trang_thai` IN ('ACTIVE', 'SUSPENDED')) | Trạng thái hoạt động |
| `nghe_nghiep_tu_chon` | TEXT | NULL | Tùy chỉnh danh sách nghề nghiệp |
| `ky_nang_tu_chon` | TEXT | NULL | Tùy chỉnh danh sách kỹ năng |
| `muc_tieu_tu_chon` | TEXT | NULL | Tùy chỉnh mục tiêu học tập |
| `so_thich_tu_chon` | TEXT | NULL | Tùy chỉnh sở thích |
| `ngay_tao` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Ngày đăng ký hệ thống |

#### II. Module Người Dùng & Tương Tác

**2. Bảng `nguoi_dung` (Quản trị Người Dùng)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_nguoi_dung` | BIGINT | **PK**, AUTO_INCREMENT | Mã người dùng |
| `ten_dang_nhap` | VARCHAR(255) | NOT NULL, **UNIQUE** | Tên đăng nhập |
| `email` | VARCHAR(255) | NOT NULL, **UNIQUE** | Email liên lạc |
| `mat_khau` | VARCHAR(255) | NOT NULL | Mật khẩu (Bcrypt) |
| `vai_tro` | VARCHAR(50) | **CHECK** (`vai_tro` IN ('ADMIN', 'TEACHER', 'STUDENT')) | Quyền hạn |
| `cap_do` | VARCHAR(50) | NULL | Cấp độ học viên |
| `so_thich` | TEXT | NULL | Dữ liệu sở thích (JSON) |
| `ky_nang` | TEXT | NULL | Dữ liệu kỹ năng (JSON) |
| `nghe_nghiep` | VARCHAR(255) | NULL | Nghề nghiệp hiện tại |
| `muc_tieu` | TEXT | NULL | Mục tiêu học tập (JSON) |
| `kieu_hoc` | VARCHAR(50) | NULL | Phong cách học tập |
| `tong_ket_hanh_vi` | TEXT | NULL | Báo cáo hành vi học tập |
| `trang_thai` | VARCHAR(50) | DEFAULT 'ACTIVE' | Trạng thái tài khoản |
| `anh_dai_dien` | VARCHAR(255) | NULL | URL ảnh đại diện |
| `lo_trinh_ai` | TEXT | NULL | Lộ trình AI gợi ý |
| `anh_khuon_mat` | LONGTEXT | NULL | Dữ liệu Base64 nhận diện |
| `ngay_tao` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Ngày tạo tài khoản |
| `ma_doanh_nghiep` | BIGINT | **FK** | Mã tổ chức trực thuộc |

**3. Bảng `nhat_ky_hoat_dong` (Lịch sử thao tác)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_nhat_ky` | BIGINT | **PK**, AUTO_INCREMENT | Mã nhật ký |
| `loai_hoat_dong` | VARCHAR(50) | NOT NULL | Loại hành động (CREATE, UPDATE...) |
| `ma_muc_tieu` | BIGINT | NULL | ID của đối tượng bị tác động |
| `chi_tiet` | TEXT | NULL | Chi tiết log dạng JSON |
| `thoi_gian` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời điểm ghi log |
| `ma_nguoi_dung` | BIGINT | **FK** | Người thực hiện hành động |

**4. Bảng `tin_nhan_chat` (Hệ thống Chat nội bộ)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_tin_nhan` | BIGINT | **PK**, AUTO_INCREMENT | Mã tin nhắn |
| `noi_dung` | TEXT | NOT NULL | Nội dung văn bản |
| `ngay_tao` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời gian gửi |
| `da_doc` | BOOLEAN | DEFAULT FALSE | Trạng thái đã xem |
| `da_thu_hoi` | BOOLEAN | DEFAULT FALSE | Trạng thái đã thu hồi |
| `ma_nguoi_gui` | BIGINT | **FK**, NOT NULL | ID Người gửi |
| `ma_nguoi_nhan` | BIGINT | **FK**, NOT NULL | ID Người nhận |

**5. Bảng `tin_nhan_ai` (Lịch sử Chatbot AI)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_tin_nhan_ai`| BIGINT | **PK**, AUTO_INCREMENT | Mã đoạn chat AI |
| `vai_tro` | VARCHAR(50) | **CHECK** (`vai_tro` IN ('USER', 'ASSISTANT')) | Nguồn gửi tin nhắn |
| `noi_dung` | TEXT | NOT NULL | Nội dung trao đổi với AI |
| `ngay_tao` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời gian gửi |
| `ma_nguoi_dung` | BIGINT | **FK**, NOT NULL | Phiên chat thuộc về người dùng nào |

#### III. Module Khóa Học & Nội Dung

**6. Bảng `danh_muc` (Danh mục khóa học)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_danh_muc` | BIGINT | **PK**, AUTO_INCREMENT | Mã danh mục |
| `ten_danh_muc` | VARCHAR(255) | NOT NULL | Tên chủ đề học |
| `mo_ta` | TEXT | NULL | Mô tả chi tiết |
| `trang_thai` | VARCHAR(50) | DEFAULT 'ACTIVE' | Trạng thái sử dụng |
| `kieu_rieng_tu` | BOOLEAN | DEFAULT FALSE | Cờ khóa mục nội dung nội bộ |
| `ma_danh_muc_cha`| BIGINT | **FK**, NULL | Danh mục cha (Cấu trúc phân cấp đa tầng) |
| `ma_doanh_nghiep`| BIGINT | **FK**, NULL | Doanh nghiệp quản lý |

**7. Bảng `khoa_hoc` (Khóa Học chính)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_khoa_hoc` | BIGINT | **PK**, AUTO_INCREMENT | Mã khóa học |
| `tieu_de` | VARCHAR(255) | NOT NULL | Tên khóa học |
| `mo_ta` | TEXT | NULL | Thông tin tổng quan |
| `cap_do` | VARCHAR(50) | **CHECK** (`cap_do` IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')) | Cấp độ yêu cầu |
| `trang_thai` | VARCHAR(50) | DEFAULT 'DRAFT' | Trạng thái (DRAFT, PUBLISHED) |
| `anh_bia` | VARCHAR(255) | NULL | Link ảnh thumbnail khóa học |
| `kieu_rieng_tu` | BOOLEAN | DEFAULT FALSE | Giới hạn chỉ lưu hành nội bộ doanh nghiệp |
| `ngay_tao` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Ngày tạo khóa học |
| `ma_danh_muc` | BIGINT | **FK**, NOT NULL | Thuộc chuyên mục nào |
| `ma_doanh_nghiep`| BIGINT | **FK**, NOT NULL | Doanh nghiệp chủ quản |

**8. Bảng `bai_giang` (Bài Giảng cha)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_bai_giang` | BIGINT | **PK**, AUTO_INCREMENT | Mã định danh bài giảng |
| `tieu_de` | VARCHAR(255) | NOT NULL | Tên chương học |
| `noi_dung` | TEXT | NULL | Đoạn văn mô tả phụ |
| `thu_tu` | INT | NOT NULL | Vị trí sắp xếp trong lộ trình |
| `ma_khoa_hoc` | BIGINT | **FK**, NOT NULL | Thuộc khóa học nào |

**9. Bảng `bai_giang_video` (Dữ liệu kế thừa Video)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_video` | BIGINT | **PK**, AUTO_INCREMENT | ID video |
| `tieu_de` | VARCHAR(255) | NULL | Tiêu đề phụ của video |
| `duong_dan` | VARCHAR(255) | NOT NULL | Link luồng Streaming (M3U8 / MP4) |
| `anh_thu_nho` | VARCHAR(255) | NULL | Ảnh nền cover lúc chưa phát |
| `thoi_luong` | INT | NOT NULL | Tổng thời lượng (giây) |
| `ma_bai_giang` | BIGINT | **FK**, **UNIQUE**, NOT NULL | Liên kết 1-1 chặt chẽ với Bài giảng cha |

**10. Bảng `tai_lieu_doc` (Dữ liệu kế thừa Bài đọc)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_tai_lieu` | BIGINT | **PK**, AUTO_INCREMENT | ID tài liệu đọc |
| `noi_dung` | TEXT | NOT NULL | Nội dung định dạng Markdown/Rich Text |
| `ma_bai_giang` | BIGINT | **FK**, **UNIQUE**, NOT NULL | Liên kết 1-1 chặt chẽ với Bài giảng cha |

#### IV. Module Đánh Giá (Quiz) & AI

**11. Bảng `bai_kiem_tra` (Đề Thi)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_bai_kiem_tra`| BIGINT | **PK**, AUTO_INCREMENT | Mã định danh bài thi |
| `tieu_de` | VARCHAR(255) | NOT NULL | Tên bộ đề |
| `cap_do` | VARCHAR(50) | NULL | Cấp độ đánh giá của đề thi |
| `ma_khoa_hoc` | BIGINT | **FK**, NOT NULL | Đề thi thuộc khóa học nào |

**12. Bảng `cau_hoi` (Ngân hàng câu hỏi)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_cau_hoi` | BIGINT | **PK**, AUTO_INCREMENT | ID Câu hỏi |
| `noi_dung` | TEXT | NOT NULL | Nội dung câu truy vấn |
| `do_kho` | VARCHAR(50) | NULL | Độ khó do Giảng viên gán thủ công |
| `do_kho_ai` | VARCHAR(50) | NULL | Độ khó do AI LLM tự động nhận diện |
| `loai_cau_hoi` | VARCHAR(50) | **CHECK** (`loai_cau_hoi` IN ('SINGLE', 'MULTIPLE')) | Trắc nghiệm 1 hay nhiều đáp án |
| `ma_bai_kiem_tra`| BIGINT | **FK**, NULL | Trỏ tới Đề thi chính |
| `ma_bai_giang` | BIGINT | **FK**, NULL | Trỏ tới Bài tập ôn tập ngắn cuối bài giảng |

**13. Bảng `dap_an` (Đáp án trắc nghiệm)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_dap_an` | BIGINT | **PK**, AUTO_INCREMENT | ID phương án lựa chọn |
| `noi_dung` | TEXT | NOT NULL | Nội dung text của đáp án (VD: A, B, C...) |
| `la_dap_an_dung` | BOOLEAN | DEFAULT FALSE | Xác định đây là kết quả Đúng/Sai |
| `giai_thich` | TEXT | NULL | Lời giải thích chi tiết khi học viên trả lời sai |
| `ma_cau_hoi` | BIGINT | **FK**, NOT NULL | Thuộc câu hỏi nào |

#### V. Module Tiến Độ Học Tập (Tracking)

**14. Bảng `ghi_danh` (Enrollment - Đăng ký học)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_ghi_danh` | BIGINT | **PK**, AUTO_INCREMENT | Mã luồng học tập |
| `ngay_ghi_danh` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời điểm bấm tham gia khóa học |
| `ma_nguoi_dung` | BIGINT | **FK**, NOT NULL | Học viên nào đăng ký |
| `ma_khoa_hoc` | BIGINT | **FK**, NOT NULL | Khóa học nào được đăng ký |
| **Composite** | N/A | **UNIQUE** (`ma_nguoi_dung`, `ma_khoa_hoc`) | Ràng buộc toàn vẹn: 1 Sinh viên không thể đăng ký trùng lặp 1 khóa học nhiều lần |

**15. Bảng `tien_do_hoc` (Theo dõi xem video / thao tác bài)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_tien_do` | BIGINT | **PK**, AUTO_INCREMENT | ID tiến trình tracking |
| `da_xem_video` | BOOLEAN | DEFAULT FALSE | Cờ xác nhận đã xem hết Video |
| `da_lam_bai` | BOOLEAN | DEFAULT FALSE | Cờ xác nhận đã làm bài ôn tập |
| `thoi_gian_xem` | INT | DEFAULT 0 | Lưu trữ tổng số giây (seconds) đã xem để phục vụ Pause/Resume |
| `ma_nguoi_dung` | BIGINT | **FK**, NOT NULL | Theo dõi học viên nào |
| `ma_bai_giang` | BIGINT | **FK**, NOT NULL | Tracking tại bài giảng nào |

**16. Bảng `ket_qua_thi` (Lịch sử làm bài thi / Quiz Result)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_ket_qua` | BIGINT | **PK**, AUTO_INCREMENT | ID kết quả thi |
| `diem_so` | FLOAT | NOT NULL | Điểm số được hệ thống auto-grade |
| `cap_do` | VARCHAR(50) | NULL | Đánh giá trình độ (Khá, Giỏi, Xuất Sắc...) |
| `thoi_gian_lam` | INT | NOT NULL | Tổng thời lượng làm bài tính bằng giây |
| `ngay_nop` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời gian bấm nút Submit |
| `ma_nguoi_dung` | BIGINT | **FK**, NOT NULL | Thí sinh |
| `ma_bai_kiem_tra`| BIGINT | **FK**, NOT NULL | Đề thi nộp vào |

**17. Bảng `bai_thi_nhap` (Quiz Draft / Auto-save)**
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `ma_bai_nhap` | BIGINT | **PK**, AUTO_INCREMENT | ID nháp bài thi |
| `du_lieu_nhap` | TEXT | NOT NULL | Chuỗi JSON lưu trữ trạng thái check box / radio đang chọn dở |
| `ngay_cap_nhat` | TIMESTAMP | ON UPDATE CURRENT_TIMESTAMP | Thời điểm trigger lệnh auto-save cuối cùng |
| `ma_nguoi_dung` | BIGINT | **FK**, NOT NULL | Người đang làm bài |
| `ma_bai_kiem_tra`| BIGINT | **FK**, NOT NULL | Đề thi đang làm |
| **Composite** | N/A | **UNIQUE** (`ma_nguoi_dung`, `ma_bai_kiem_tra`) | Đảm bảo hệ thống không bị rác rưởi bởi hàng nghìn bản nháp ảo |
