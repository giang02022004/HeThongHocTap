# 🎓 AI-LMS: Hệ Thống Học Tập Doanh Nghiệp Thông Minh (Enterprise Smart E-Learning)

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.4-brightgreen?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-19.2-blue?logo=react&logoColor=white)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-orange?logo=mysql&logoColor=white)](https://www.mysql.com)
[![Capacitor](https://img.shields.io/badge/Capacitor-6.2-blueviolet?logo=capacitor&logoColor=white)](https://capacitorjs.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.0-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Ant Design](https://img.shields.io/badge/Ant_Design-6.3-0170FE?logo=antdesign&logoColor=white)](https://ant.design)

---

## 📝 Giới thiệu Chung

**AI-LMS** là một nền tảng quản lý học tập doanh nghiệp (**B2B Smart E-Learning**) hiện đại, giải quyết trọn vẹn nhu cầu đào tạo nhân sự, kiểm tra năng lực trực tuyến, và phân tích khoảng cách kỹ năng của doanh nghiệp. Hệ thống được tích hợp các tính năng trí tuệ nhân tạo (AI) đột phá nhằm cá nhân hóa việc học tập của từng nhân viên và đảm bảo tính minh bạch, chống gian lận trong thi cử.

Hệ thống được phát triển với kiến trúc **3-Tier** tách biệt, phân chia rõ ràng giữa giao diện người dùng (Client Tier), logic nghiệp vụ (Core Business Tier), và dịch vụ tính toán AI (AI Service Tier).

---

## 🚀 Các Tính Năng Nổi Bật

### 1. 🏢 Mô Hình Đào Tạo Doanh Nghiệp B2B
* **Subdomain Licensing:** Cấp phát phân vùng phụ cho từng doanh nghiệp đối tác (ví dụ: `samsung.lms.com`, `viettel.lms.com`).
* **White-Label Branding:** Doanh nghiệp tự do cấu hình logo, tùy biến tông màu chủ đạo (`mau_chu_de`), và quản lý văn hóa/bộ quy chuẩn riêng biệt.
* **Theo Dõi Tiến Độ Nhân Sự:** Quản lý doanh nghiệp (`ROLE_COMPANY_ADMIN`) có bảng dashboard chi tiết giám sát quá trình học tập, thống kê điểm số, tiến độ của từng công nhân/nhân viên trực thuộc để đánh giá KPI.

### 2. 🛡️ Xác Thực Khuôn Mặt Bằng AI (Chống Gian Lận Thi Cử)
* **Verify trước khi thi:** Để đảm bảo tính trung thực (nhất là đối với các chứng chỉ nghiệp vụ, an toàn lao động), học viên buộc phải xác thực khuôn mặt qua camera.
* **Nhận diện thời gian thực:** AI Service so khớp khuôn mặt hiện tại với dữ liệu khuôn mặt gốc đăng ký trong hồ sơ bằng thư viện **InsightFace** và **OpenCV** (chạy trên file mô hình ONNX).
* **Cơ chế khóa đề phòng:** Nếu nhận diện sai quá 3 lần, hệ thống sẽ tự động khóa lượt thi và thông báo về cho Quản lý.

### 3. 🗺️ Tạo Lộ Trình Học Tập Cá Nhân Hóa (AI Learning Path)
* **Phân tích hồ sơ:** AI tự động đọc dữ liệu về kỹ năng hiện tại, cấp độ chuyên môn, mục tiêu thăng tiến và sở thích của học viên.
* **Sinh lộ trình động:** Sử dụng các mô hình ngôn ngữ lớn (Gemini API hoặc Local Ollama `gemma2:9b`) thông qua **LangChain** để vạch ra lộ trình học chia theo từng giai đoạn (Phase), kèm theo danh sách đề xuất các khóa học thực tế có trong hệ thống.

### 4. 🎯 Công Cụ Gợi Ý Khóa Học Thông Minh (Hybrid Recommendation Engine)
* **Phối hợp 3 lớp (3-Layer Hybrid):** Kết hợp các phương pháp **Collaborative Filtering** (Lọc cộng tác dựa trên hành vi người dùng tương tự), **Content-Based** (Dựa trên nội dung khóa học), và **Skill Gap Analysis** (Gợi ý khóa học bù đắp lỗ hổng kỹ năng mà doanh nghiệp yêu cầu).
* **Tự động tối ưu:** Đưa ra các gợi ý khóa học thích hợp nhất ngay trên màn hình Dashboard của học viên nhằm nâng cao hiệu suất học tập.

### 5. ✍️ Tạo Đề Thi Tự Động Bằng AI (Smart Quiz Generator)
* **Biến đổi bài giảng:** Giảng viên chỉ cần tải lên nội dung bài học, AI sẽ tự động phân tích và sinh ra bộ câu hỏi trắc nghiệm gồm 5 câu (đầy đủ các mức độ Dễ, Trung bình, Khó) kèm đáp án chính xác định dạng JSON.

### 6. 💬 Chatbot Hỗ Trợ & Chat Nhóm Thời Gian Thực
* **Trợ lý ảo SmartBuddy:** Cho phép học viên trao đổi, hỏi đáp các thắc mắc liên quan tới bài học thông qua giao diện chat tích hợp AI.
* **Real-time Chat:** Sử dụng giao thức **WebSocket (STOMP/SockJS)** giúp các học viên và giảng viên tương tác, nhắn tin nội bộ tức thì.

---

## 📐 Kiến Trúc Hệ Thống

Hệ thống được tổ chức thành 3 phần chính như sơ đồ dưới đây:

```mermaid
graph TD
    subgraph Client_Tier [📱 Giao Diện Người Dùng]
        React[React SPA + Vite]
        Capacitor[Capacitor Android/PWA]
        StompClient[WebSocket Client - StompJS]
    end

    subgraph API_Gateway [🔀 Nginx Reverse Proxy]
        Nginx[Nginx Router & Gateway]
    end

    subgraph Business_Tier [🍃 Core Service]
        SpringBoot[Spring Boot 3.2.4]
        SpringSecurity[Spring Security & JWT]
        SpringData[Spring Data JPA]
        WebSocketServer[WebSocket Message Broker]
    end

    subgraph AI_Tier [🤖 Dịch Vụ AI]
        FastAPI[FastAPI Service]
        InsightFace[InsightFace & OpenCV]
        LangChain[LangChain Orchestrator]
        RecEngine[Hybrid Recommendation Engine]
    end

    subgraph Data_Tier [🗄️ Lưu Trữ & Hạ Tầng]
        MySQL[(MySQL 8.0)]
        Cloudinary[(Cloudinary Media CDN)]
        Ollama[(Ollama LLM Engine)]
        Gemini[(Gemini Pro API)]
    end

    %% Tương tác client
    React --> Nginx
    Capacitor --> React
    StompClient --> Nginx

    %% Tương tác gateway -> backend
    Nginx -- REST API --> SpringSecurity
    Nginx -- WS Traffic --> WebSocketServer
    
    %% Tương tác Spring Boot
    SpringSecurity --> SpringBoot
    SpringBoot --> SpringData
    
    %% Tương tác Spring Boot -> AI
    SpringBoot -- HTTP Request --> FastAPI
    
    %% Tương tác nội bộ AI Service
    FastAPI --> InsightFace
    FastAPI --> LangChain
    FastAPI --> RecEngine
    
    %% Tương tác Dữ liệu
    SpringData --> MySQL
    SpringBoot -- Upload Media --> Cloudinary
    LangChain --> Ollama
    LangChain --> Gemini
```

---

## 📂 Cấu Trúc Dự Án

Thư mục gốc bao gồm các thành phần:

```text
├── backend/            # Mã nguồn Spring Boot Backend (Java 17)
│   ├── src/            # Controllers, Services, Repositories, Models
│   └── pom.xml         # Quản lý thư viện Maven
├── frontend/           # Mã nguồn React Frontend (Vite)
│   ├── src/            # Components, Pages, Assets, Hooks
│   ├── package.json    # Quản lý thư viện Node.js
│   └── vite.config.js  # Cấu hình Vite & PWA
├── ai-service/         # Dịch vụ AI (Python 3)
│   ├── main.py         # Điểm khởi chạy FastAPI & APIs
│   ├── recommendation_engine.py  # Hệ thống gợi ý Hybrid
│   └── requirements.txt # Thư viện Python cần thiết
├── *.uml               # Các sơ đồ thiết kế hệ thống (PlantUML)
├── dac_ta_use_case.md  # Đặc tả chi tiết các Use Case chính
└── README.md           # Hướng dẫn này
```

---

## 🛠️ Hướng Dẫn Khởi Chạy Hệ Thống

### 1. Cấu hình & Khởi chạy AI Service (FastAPI)
Yêu cầu cài đặt **Python 3.10+** và **Ollama** (với mô hình `gemma2:9b`).

1. Di chuyển vào thư mục `ai-service`:
   ```bash
   cd ai-service
   ```
2. Tạo môi trường ảo và cài đặt thư viện:
   ```bash
   python -m venv venv
   # Kích hoạt trên Windows:
   .\venv\Scripts\activate
   # Cài đặt thư viện:
   pip install -r requirements.txt
   ```
3. Cấu hình file `.env`:
   Tạo file `.env` tại thư mục gốc `ai-service/` với nội dung:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=your_database_name
   ```
4. Khởi động Ollama trên máy tính của bạn và tải mô hình:
   ```bash
   ollama run gemma2:9b
   ```
5. Khởi chạy FastAPI server:
   ```bash
   uvicorn main:app --host 127.0.0.1 --port 8000 --reload
   ```

---

### 2. Cấu hình & Khởi chạy Core Backend (Spring Boot)
Yêu cầu cài đặt **JDK 17** và **Maven**.

1. Cấu hình cơ sở dữ liệu MySQL:
   * Tạo một database mới tên là `creative_quiz` (hoặc tên tùy chọn).
2. Cấu hình file `backend/src/main/resources/application.properties` (hoặc cấu hình tương đương):
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/creative_quiz?useSSL=false&serverTimezone=UTC
   spring.datasource.username=root
   spring.datasource.password=your_mysql_password
   
   # JWT Configuration
   jwt.secret=your_super_secret_key_with_at_least_256_bits_length_here
   jwt.expiration=86400000
   
   # Gemini / AI Config
   gemini.api.key=your_gemini_api_key_here
   
   # Cloudinary Config
   cloudinary.cloud-name=your_cloudinary_name
   cloudinary.api-key=your_cloudinary_api_key
   cloudinary.api-secret=your_cloudinary_api_secret
   ```
3. Di chuyển vào thư mục `backend`:
   ```bash
   cd backend
   ```
4. Build và khởi chạy:
   ```bash
   mvn clean install
   mvn spring-boot:run
   ```
   *Backend sẽ chạy trên cổng `8080`.*

---

### 3. Cấu hình & Khởi chạy Frontend (React + Vite)
Yêu cầu cài đặt **Node.js v18+**.

1. Di chuyển vào thư mục `frontend`:
   ```bash
   cd frontend
   ```
2. Cài đặt các package phụ thuộc:
   ```bash
   npm install
   ```
3. Khởi chạy môi trường phát triển:
   ```bash
   npm run dev
   ```
   *Giao diện sẽ chạy tại địa chỉ `http://localhost:5173`.*
4. *(Tùy chọn)* Khởi chạy dưới dạng Android App bằng Capacitor:
   ```bash
   npx cap sync android
   npx cap open android
   ```

---

## 📊 Sơ Đồ Thiết Kế Chi Tiết

Dự án này lưu trữ đầy đủ các tài liệu thiết kế PlantUML hỗ trợ phát triển:
* **Kiến trúc tổng thể:** `arch_overall.uml`
* **Mô hình Cơ sở dữ liệu:** `erd_diagram.uml`, `pdm_database.uml`
* **Mô hình Ca sử dụng:** `use_case.uml`
* **Biểu đồ Tuần tự (Sequence Diagrams):** Xem chi tiết các file `seq_*.uml` cho các tính năng Đăng nhập, Tạo lộ trình AI, Điểm danh khuôn mặt, Làm bài thi,...
* **Biểu đồ Trạng thái (State Machine Diagrams):** Xem các file `state_machine_*.uml` để nắm bắt vòng đời của Khóa học và Bài thi.

---

## 👨‍💻 Đội Ngũ Phát Triển & Bản Quyền

Dự án được xây dựng và duy trì bởi các kỹ sư công nghệ chuyên môn cao. 
Mọi thông tin chi tiết hoặc đóng góp ý kiến vui lòng gửi yêu cầu Pull Request hoặc liên hệ qua kênh hỗ trợ của hệ thống.
