### 4.3.3. Chuẩn hoá Cơ sở dữ liệu (1NF - 3NF)

Quá trình thiết kế cơ sở dữ liệu của nền tảng CreativeQuiz tuân thủ nghiêm ngặt các quy tắc chuẩn hóa từ Dạng chuẩn 1 (1NF) đến Dạng chuẩn 3 (3NF) để đảm bảo tối ưu hóa không gian lưu trữ, loại bỏ hiện tượng dư thừa dữ liệu và tránh các dị thường trong quá trình thêm, sửa, xóa (Anomalies).

#### 1. Nguyên tắc chuẩn hóa

*   **Dạng chuẩn 1 (1NF - First Normal Form):** Mọi thuộc tính (cột) trong bảng phải chứa giá trị nguyên tố (đơn trị), không được chứa đa trị (nhiều giá trị trong một ô) hoặc thuộc tính phức hợp. Mỗi dòng dữ liệu (record) phải có tính duy nhất, thường được xác định bởi một Khóa chính (Primary Key).
*   **Dạng chuẩn 2 (2NF - Second Normal Form):** Bảng dữ liệu phải đạt chuẩn 1NF. Đồng thời, tất cả các thuộc tính không phải là khóa (Non-key attributes) phải phụ thuộc hàm **hoàn toàn** vào Khóa chính. Điều này có nghĩa là không có thuộc tính nào chỉ phụ thuộc vào một phần của khóa chính (chỉ xảy ra khi bảng có Khóa chính kép).
*   **Dạng chuẩn 3 (3NF - Third Normal Form):** Bảng dữ liệu phải đạt chuẩn 2NF. Đồng thời, không có bất kỳ thuộc tính không khóa nào được phụ thuộc hàm bắc cầu vào Khóa chính thông qua một thuộc tính không khóa khác. Nói cách khác, mọi thuộc tính không khóa phải độc lập hoàn toàn với nhau và chỉ phụ thuộc trực tiếp vào Khóa chính.

#### 2. Ví dụ minh họa quá trình chuẩn hóa thực tế trong hệ thống

Hệ thống của chúng tôi không chứng minh liệt kê toàn bộ 17 bảng, mà lấy 2 ví dụ tiêu biểu nhất trong quá trình phân tích thiết kế để minh họa cách áp dụng các quy tắc trên:

**Ví dụ 1: Chuẩn hóa 3NF đối với thực thể Người Dùng và Doanh Nghiệp**

*   **Vấn đề ban đầu (Chưa đạt 3NF):** Trong thiết kế nháp, bảng `NGUOI_DUNG` lưu trữ cả thông tin của công ty mà người đó trực thuộc: 
    `NGUOI_DUNG(ma_nguoi_dung, ten_dang_nhap, email, ma_doanh_nghiep, ten_doanh_nghiep, logo_doanh_nghiep)`.
*   **Phân tích lỗi:** Có sự phụ thuộc hàm bắc cầu: `ma_nguoi_dung` ➔ `ma_doanh_nghiep` ➔ `ten_doanh_nghiep`, `logo_doanh_nghiep`. Nếu doanh nghiệp đổi logo, ta phải cập nhật lại hàng ngàn dòng của người dùng.
*   **Giải pháp (Đạt 3NF):** Tách thông tin doanh nghiệp ra thành một bảng riêng biệt `DOANH_NGHIEP`. Bảng `NGUOI_DUNG` chỉ giữ lại khóa ngoại `ma_doanh_nghiep`.
    *   `DOANH_NGHIEP(ma_doanh_nghiep, ten_doanh_nghiep, logo_url, ...)`
    *   `NGUOI_DUNG(ma_nguoi_dung, ten_dang_nhap, email, ma_doanh_nghiep)`

**Ví dụ 2: Chuẩn hóa 2NF đối với thực thể Tiến Độ Học Tập**

*   **Vấn đề ban đầu (Chưa đạt 2NF):** Để theo dõi việc học viên xem video, thiết kế nháp đưa ra bảng: 
    `TIEN_DO_HOC(ma_nguoi_dung, ma_bai_giang, thoi_gian_xem, tieu_de_bai_giang)`. Khóa chính của bảng này là một khóa kép `(ma_nguoi_dung, ma_bai_giang)`.
*   **Phân tích lỗi:** Thuộc tính `tieu_de_bai_giang` chỉ phụ thuộc vào `ma_bai_giang` (chỉ là một nửa của khóa chính kép) chứ không phụ thuộc vào `ma_nguoi_dung`. Đây là lỗi phụ thuộc hàm từng phần. Nếu sửa tiêu đề bài giảng, ta phải sửa mọi bản ghi tiến độ của sinh viên.
*   **Giải pháp (Đạt 2NF):** Tách thuộc tính `tieu_de_bai_giang` trả về đúng thực thể `BAI_GIANG` của nó. Bảng `TIEN_DO_HOC` chỉ còn lại các thuộc tính miêu tả đúng hành vi của học viên đối với bài giảng đó.
    *   `BAI_GIANG(ma_bai_giang, tieu_de_bai_giang, noi_dung, ...)`
    *   `TIEN_DO_HOC(ma_nguoi_dung, ma_bai_giang, thoi_gian_xem, da_xem_video)`
