import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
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
      // Không xóa session khi chỉ là lỗi mạng tạm thời
      return Promise.reject(error);
    }
    
    const { response, config } = error;
    
    if (response && response.status === 401) {
      const path = window.location.pathname;
      console.error(`[Axios Response] 401 Unauthorized detected at: ${path} for URL: ${config.url}`);
      
      // Chỉ xử lý nếu không phải đang ở trang login/register
      if (path !== '/login' && path !== '/register') {
        const hasTokenInRequest = config.headers && config.headers.Authorization;
        const isLoginRoute = config.url.includes('/auth/signin');

        if (hasTokenInRequest && !isLoginRoute) {
          console.error('[Axios] 401 Unauthorized detected! KEEPING TOKEN to prevent onboarding loops. Please check backend logs for authentication errors.');
          // KHÔNG XÓA TOKEN Ở ĐÂY - TRÁNH VÒNG LẶP ONBOARDING
        } else {
          console.warn('[Axios Response] Unauthorized request without token or at login route. Access denied but keeping session.');
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
