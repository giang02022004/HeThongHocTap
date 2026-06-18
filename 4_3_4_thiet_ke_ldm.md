### 4.3.4. Thiết kế mô hình dữ liệu logic (Logical Data Model - LDM)

Để đảm bảo tính toàn vẹn dữ liệu và dễ dàng quản lý, cơ sở dữ liệu được rã thành 17 bảng và chia làm 4 module nghiệp vụ chính.

**Quy ước biểu diễn:**

- Khóa chính (Primary Key - PK): Được gạch chân (VD: `id`)
- Khóa ngoại (Foreign Key - FK): Được ghi chú (FK) bên cạnh

---

#### 1. Module Quản trị Hệ thống & Người dùng

**1. Bảng CÔNG TY (CONG_TY)**

- **Lược đồ:** CONG_TY(id, ten_cong_ty, logo_url, mau_chu_dao, ten_mien_phu, trang_thai, custom_goals, custom_interests, custom_jobs, custom_skills, ngay_tao)
- **PK:** id
- **FK:** Không có

**2. Bảng NGƯỜI DÙNG (NGUOI_DUNG)**

- **Lược đồ:** NGUOI_DUNG(id, ten, email, mat_khau, vai_tro, cap_do, so_thich, ky_nang, cong_viec, muc_tieu, avatar, tom_tat_hanh_vi, trang_thai, ngay_tao, company_id)
- **PK:** id
- **FK:** `company_id` tham chiếu CONG_TY(id)

#### 2. Module Học liệu & Nội dung

**3. Bảng DANH MỤC (DANH_MUC)**

- **Lược đồ:** DANH_MUC(id, ten_danh_muc, mo_ta, is_private, trang_thai, danh_muc_cha_id, company_id)
- **PK:** id
- **FK:** `danh_muc_cha_id` tham chiếu DANH_MUC(id), `company_id` tham chiếu CONG_TY(id)

**4. Bảng KHÓA HỌC (KHOA_HOC)**

- **Lược đồ:** KHOA_HOC(id, ten_khoa_hoc, mo_ta, cap_do, hinh_anh, is_private, trang_thai, ngay_tao, category_id, company_id)
- **PK:** id
- **FK:** `category_id` tham chiếu DANH_MUC(id), `company_id` tham chiếu CONG_TY(id)

**5. Bảng BÀI HỌC (BAI_HOC)**

- **Lược đồ:** BAI_HOC(id, tieu_de, noi_dung, thu_tu, khoa_hoc_id)
- **PK:** id
- **FK:** `khoa_hoc_id` tham chiếu KHOA_HOC(id)

**6. Bảng VIDEO BÀI HỌC (VIDEO_BAI_HOC)**

- **Lược đồ:** VIDEO_BAI_HOC(id, tieu_de, duong_dan_video, thoi_luong, hinh_thu_nho, bai_hoc_id)
- **PK:** id
- **FK:** `bai_hoc_id` tham chiếu BAI_HOC(id)

**7. Bảng NỘI DUNG ĐỌC (NOI_DUNG_DOC)**

- **Lược đồ:** NOI_DUNG_DOC(id, noi_dung, bai_hoc_id)
- **PK:** id
- **FK:** `bai_hoc_id` tham chiếu BAI_HOC(id)

#### 3. Module Bài kiểm tra & Hoạt động Học tập

**8. Bảng ĐĂNG KÝ KHÓA HỌC (DANG_KY_KHOA_HOC)**

- **Lược đồ:** DANG_KY_KHOA_HOC(id, ngay_dang_ky, nguoi_dung_id, khoa_hoc_id)
- **PK:** id
- **FK:** `nguoi_dung_id` tham chiếu NGUOI_DUNG(id), `khoa_hoc_id` tham chiếu KHOA_HOC(id)

**9. Bảng TIẾN ĐỘ HỌC (TIEN_DO_HOC)**

- **Lược đồ:** TIEN_DO_HOC(id, thoi_gian_xem, da_xem_video, da_lam_bai, user_id, bai_hoc_id)
- **PK:** id
- **FK:** `user_id` tham chiếu NGUOI_DUNG(id), `bai_hoc_id` tham chiếu BAI_HOC(id)

**10. Bảng BÀI KIỂM TRA (BAI_KIEM_TRA)**

- **Lược đồ:** BAI_KIEM_TRA(id, tieu_de, cap_do, khoa_hoc_id, bai_hoc_id)
- **PK:** id
- **FK:** `khoa_hoc_id` tham chiếu KHOA_HOC(id), `bai_hoc_id` tham chiếu BAI_HOC(id)

**11. Bảng CÂU HỎI (CAU_HOI)**

- **Lược đồ:** CAU_HOI(id, noi_dung, loai_cau_hoi, do_kho, muc_do_ai, bai_kiem_tra_id, bai_hoc_id)
- **PK:** id
- **FK:** `bai_kiem_tra_id` tham chiếu BAI_KIEM_TRA(id), `bai_hoc_id` tham chiếu BAI_HOC(id)

**12. Bảng ĐÁP ÁN (DAP_AN)**

- **Lược đồ:** DAP_AN(id, noi_dung, la_dung, giai_thich, cau_hoi_id)
- **PK:** id
- **FK:** `cau_hoi_id` tham chiếu CAU_HOI(id)

**13. Bảng KẾT QUẢ THI (KET_QUA)**

- **Lược đồ:** KET_QUA(id, diem, cap_do, thoi_gian_lam, ngay_nop, nguoi_dung_id, bai_kiem_tra_id)
- **PK:** id
- **FK:** `nguoi_dung_id` tham chiếu NGUOI_DUNG(id), `bai_kiem_tra_id` tham chiếu BAI_KIEM_TRA(id)

**14. Bảng BÀI THI TẠM/LUU NHÁP (QUIZ_NHAP)**

- **Lược đồ:** QUIZ_NHAP(id, du_lieu, nguoi_dung_id, bai_kiem_tra_id)
- **PK:** id
- **FK:** `nguoi_dung_id` tham chiếu NGUOI_DUNG(id), `bai_kiem_tra_id` tham chiếu BAI_KIEM_TRA(id)

#### 4. Module Trí tuệ Nhân tạo & Tương tác

**15. Bảng TIN NHẮN (TIN_NHAN_CHAT)**

- **Lược đồ:** TIN_NHAN_CHAT(id, noi_dung, ngay_tao, da_doc, da_thu_hoi, nguoi_gui_id, nguoi_nhan_id)
- **PK:** id
- **FK:** `nguoi_gui_id`, `nguoi_nhan_id` tham chiếu NGUOI_DUNG(id)

**16. Bảng TRỢ LÝ ẢO (AI_CHAT_MESSAGES)**

- **Lược đồ:** AI_CHAT_MESSAGES(id, vai_tro, noi_dung, ngay_tao, nguoi_dung_id)
- **PK:** id
- **FK:** `nguoi_dung_id` tham chiếu NGUOI_DUNG(id)

**17. Bảng NHẬT KÝ HỆ THỐNG (HOAT_DONG_NGUOI_DUNG)**

- **Lược đồ:** HOAT_DONG_NGUOI_DUNG(id, loai_hoat_dong, chi_tiet, doi_tuong_id, thoi_gian, user_id)
- **PK:** id
- **FK:** `user_id` tham chiếu NGUOI_DUNG(id)
