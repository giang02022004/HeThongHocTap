import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { UserPlus, BookOpen } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (formData.password !== formData.confirmPassword) {
      return setError('Mật khẩu xác nhận không khớp!');
    }

    setLoading(true);
    try {
      await api.post('/auth/signup', {
        username: formData.username,
        email: formData.email,
        password: formData.password
      });
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50 overflow-hidden relative font-inter">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/10 rounded-full blur-[100px]" />
      
      <div className="w-full max-w-xl relative z-10">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary text-white mb-6 soft-shadow">
            <UserPlus size={40} strokeWidth={2.5} />
          </div>
          <h1 className="text-5xl font-bold text-text mb-4 tracking-tight leading-tight">Join the <br/>Collective</h1>
          <p className="text-xl font-medium text-gray-500">Create your account to start learning</p>
        </div>

        <div className="modern-card p-10 mb-8">
          {error && (
            <div className="mb-8 p-5 rounded-md bg-danger/10 text-danger text-sm font-bold border border-danger/20 flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-danger animate-pulse" />
              {error}
            </div>
          )}
          
          {success && (
            <div className="mb-8 p-5 rounded-md bg-success/10 text-success text-sm font-bold border border-success/20 flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-success animate-bounce" />
              Đăng ký thành công! Đang chuyển hướng...
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <Input
                label="Username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Chọn tên đăng nhập"
                required
              />
            </div>
            <div className="mb-4">
              <Input
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Địa chỉ email của bạn"
                required
              />
            </div>
            <div className="mb-4">
              <Input
                label="Password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Mật khẩu (ít nhất 6 ký tự)"
                required
              />
            </div>
            <div className="mb-6">
              <Input
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Nhập lại mật khẩu"
                required
              />
            </div>
            
            <Button type="submit" className="w-full mt-2 py-4 rounded-md text-lg bg-primary hover:bg-secondary text-white font-bold interactive-button" disabled={loading || success}>
              {loading ? 'Creating Identity...' : 'SIGN UP NOW'}
            </Button>
          </form>
        </div>

        <p className="text-center text-gray-500 text-lg font-bold">
          Already a member?{' '}
          <Link to="/login" className="text-primary hover:text-secondary hover:underline underline-offset-8 transition-colors">
            Return to Arena
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
