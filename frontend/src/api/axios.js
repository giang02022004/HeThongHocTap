import axios from 'axios';

const api = axios.create({
  baseURL: `http://${window.location.hostname}:8080/api`,
  withCredentials: true,
});

// Interceptor tự động thêm JWT Token vào Header của mọi yêu cầu
api.interceptors.request.use(
  (config) => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
      console.log(`[Axios Request] Attaching Token to: ${config.url}`);
    } else {
      // Chỉ log cảnh báo nếu không phải là các đường dẫn công khai
      const isPublicPath = config.url.includes('/auth/signin') || config.url.includes('/auth/signup') || config.url.includes('/auth/register');
      if (!isPublicPath) {
        console.warn(`[Axios Request] No token found in localStorage for protected route: ${config.url}`);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor xử lý phản hồi để bắt lỗi 401 toàn cục
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      console.error('[Axios] Network Error - Is the backend running?');
      return Promise.reject(error);
    }
    
    const { response, config } = error;
    
    if (response && response.status === 401) {
      const path = window.location.pathname;
      const hasToken = (config.headers && config.headers.Authorization) ? "YES" : "NO";
      
      // Log chi tiết để debug
      console.group(`[Axios] 401 Unauthorized: ${config.url}`);
      console.error(`Frontend Path: ${path}`);
      console.error(`Has Token in Request: ${hasToken}`);
      console.groupEnd();
      
      // Nếu có Token mà vẫn 401 ở đường dẫn KHÔNG phải login -> Lỗi backend hoặc Token hết hạn
      if (hasToken === "YES" && !config.url.includes('/auth/signin')) {
         console.warn('[Axios] Token detected but server rejected it. Auto-logging out due to expired session.');
         localStorage.removeItem('user');
         localStorage.removeItem('token');
         window.location.href = '/login?expired=true';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
