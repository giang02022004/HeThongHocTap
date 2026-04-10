import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { BookOpen } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50 overflow-hidden relative">

      {/* Background blur giữ nguyên nhưng nhẹ hơn */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-gray-200/40 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-gray-300/40 rounded-full blur-[120px]" />

      <div className="w-full max-w-xl relative z-10">

        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white border shadow-sm mb-6">
            <BookOpen size={36} className="text-gray-700" />
          </div>

          <h1 className="text-4xl font-semibold text-gray-900 mb-3 tracking-tight">
            Bắt đầu hành trình <br /> học tập của bạn
          </h1>

          <p className="text-base text-gray-500">
            Nền tảng học tập suốt đời dành cho công nhân
          </p>
        </div>

        {/* Card */}
        <Card className="p-10 mb-8 bg-white border shadow-sm rounded-3xl" hover={false}>

          {error && (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            <Input
              label="Tên đăng nhập"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Tên đăng nhập của bạn"
              required
              className="focus:ring-1 focus:ring-black focus:border-black"
            />

            <Input
              label="Mật khẩu"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu của bạn"
              required
              className="focus:ring-1 focus:ring-black focus:border-black"
            />

            <Button
              type="submit"
              className="w-full mt-4 py-4 rounded-xl bg-black text-white hover:opacity-90 transition active:scale-95"
              disabled={loading}
            >
              {loading ? 'Đang truy cập...' : 'Truy cập nền tảng'}
            </Button>

          </form>
        </Card>

        {/* Footer */}
        <p className="text-center text-gray-500 text-sm">
          Bạn chưa có tài khoản?{' '}
          <Link
            to="/register"
            className="text-black font-medium hover:underline"
          >
            Đăng ký tài khoản
          </Link>
        </p>

      </div>
    </div>
  );
};

export default Login;