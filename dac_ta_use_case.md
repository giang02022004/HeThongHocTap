# 4.1.5 Đặc tả Use Case chính

Dưới đây là đặc tả cho 3 Use Case quan trọng và mang tính đặc thù nhất của hệ thống (kết hợp AI và nghiệp vụ doanh nghiệp). 
### 1. Đặc tả Use Case: Làm bài kiểm tra (Có tích hợp AI Xác thực khuôn mặt)
**Tóm tắt**: Học viên thực hiện bài kiểm tra cuối khóa. Để đảm bảo tính trung thực (đặc biệt đối với chứng chỉ doanh nghiệp), hệ thống yêu cầu xác thực khuôn mặt bằng AI trước khi làm bài.
- **Tác nhân chính**: Học viên (User)
- **Tác nhân phụ**: Hệ thống AI
- **Điều kiện trước (Pre-condition)**: Học viên đã đăng nhập và hoàn thành các bài học bắt buộc của khóa học.
- **Điều kiện sau (Post-condition)**: Điểm số bài thi được hệ thống ghi nhận; học viên được cấp chứng chỉ nếu đạt điểm yêu cầu.

**Luồng sự kiện chính (Main Flow)**:
1. Học viên nhấn vào nút "Làm bài kiểm tra" tại giao diện khóa học.
2. Hệ thống yêu cầu quyền truy cập Camera và hiển thị màn hình quét khuôn mặt.
3. Học viên định vị khuôn mặt vào khung hình và hệ thống chụp ảnh.
4. Hệ thống AI phân tích, so sánh ảnh chụp với dữ liệu khuôn mặt đã đăng ký trong hồ sơ.
5. Khi xác thực thành công, hệ thống hiển thị danh sách câu hỏi trắc nghiệm (có đếm ngược thời gian).
6. Học viên chọn đáp án cho từng câu hỏi và nhấn "Nộp bài".
7. Hệ thống chấm điểm tự động, lưu kết quả và hiển thị thông báo đạt/trượt.

**Luồng phụ / Ngoại lệ (Alternative Flow)**:
- **4a. Xác thực khuôn mặt thất bại**: Hệ thống cảnh báo "Không nhận diện được khuôn mặt" và yêu cầu chụp lại. Nếu thất bại quá 3 lần, bài thi bị khóa tạm thời và gửi thông báo đến Quản lý.
- **6a. Mất kết nối mạng / Thoát giữa chừng**: Hệ thống kích hoạt tính năng **Lưu nháp bài thi (Draft)**. Lần tới truy cập, học viên có thể tiếp tục làm bài từ trạng thái đã lưu thay vì làm lại từ đầu.

---

### 2. Đặc tả Use Case: Tạo lộ trình học tập bằng AI
**Tóm tắt**: Dựa trên kỹ năng hiện tại, công việc và mục tiêu của học viên, AI sẽ tự động phân tích và cá nhân hóa một lộ trình học tập chuẩn xác.
- **Tác nhân chính**: Học viên (User)
- **Tác nhân phụ**: Hệ thống AI
- **Điều kiện trước (Pre-condition)**: Học viên đã đăng nhập.
- **Điều kiện sau (Post-condition)**: Hệ thống tạo ra một lộ trình học tập và lưu vào hồ sơ cá nhân của học viên.

**Luồng sự kiện chính (Main Flow)**:
1. Học viên truy cập chức năng "Khám phá lộ trình AI" trên Dashboard.
2. Hệ thống kiểm tra dữ liệu hồ sơ (kỹ năng hiện tại, chức vụ, mục tiêu thăng tiến).
3. Học viên bổ sung các yêu cầu cụ thể (VD: "Muốn học thêm về An toàn lao động").
4. Hệ thống đóng gói dữ liệu và gửi yêu cầu tới Hệ thống AI (LLM).
5. Hệ thống AI phân tích và trả về một lộ trình học chia theo từng giai đoạn (Phase 1, Phase 2...), kèm theo danh sách các khóa học đề xuất.
6. Hệ thống render lộ trình dưới dạng giao diện trực quan (Roadmap UI).
7. Học viên nhấn "Lưu lộ trình" để bắt đầu theo dõi.

**Luồng phụ / Ngoại lệ (Alternative Flow)**:
- **2a. Hồ sơ trống**: Hệ thống hiện form yêu cầu học viên điền thông tin (Nghề nghiệp, Điểm mạnh, Điểm yếu) trước khi AI có thể đưa ra tư vấn.
- **4a. AI Service không phản hồi (Timeout)**: Hệ thống thông báo xin lỗi và gợi ý các lộ trình mặc định (Template) của hệ thống tạm thời thay thế.

---

### 3. Đặc tả Use Case: Theo dõi tiến độ học tập
**Tóm tắt**: Quản lý công ty giám sát tiến độ học tập và điểm số của các công nhân/nhân viên trực thuộc công ty mình để đôn đốc, đánh giá KPI.
- **Tác nhân chính**: Quản lý (Company Admin)
- **Điều kiện trước (Pre-condition)**: Người dùng đã đăng nhập với vai trò `ROLE_COMPANY_ADMIN`.
- **Điều kiện sau (Post-condition)**: Quản lý nắm được tổng quan tiến độ của nhân sự và có thể có những hành động nhắc nhở kịp thời.

**Luồng sự kiện chính (Main Flow)**:
1. Quản lý truy cập vào trang "Theo dõi tiến độ" từ thanh menu.
2. Hệ thống truy vấn danh sách toàn bộ học viên có chung `company_id` với Quản lý.
3. Hệ thống tính toán và hiển thị dữ liệu lên bảng thống kê bao gồm: Họ tên, Tên khóa học đang tham gia, Tiến độ hoàn thành (%), và Điểm thi cao nhất.
4. Quản lý thao tác lọc (Filter) danh sách để tìm những nhân viên có tiến độ dưới 50%.
5. Hệ thống trả về danh sách học viên theo tiêu chí lọc.
6. Quản lý chọn tính năng "Gửi nhắc nhở" (Push Reminder) cho các học viên chậm tiến độ.
**Luồng phụ / Ngoại lệ (Alternative Flow)**:
- **2a. Công ty chưa có nhân viên nào đăng ký**: Bảng thống kê trống, hệ thống hiển thị nút "Mời nhân viên tham gia" cùng với mã Code công ty.
