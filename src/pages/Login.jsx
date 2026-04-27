import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { LogIn, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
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
            <BookOpen size={40} strokeWidth={2.5} />
          </div>
          <h1 className="text-5xl font-bold text-text mb-4 tracking-tight leading-tight">Start Your <br/>Learning Journey</h1>
          <p className="text-xl font-medium text-gray-500">Platform for industrial lifelong learning</p>
        </div>

        <div className="modern-card p-10 mb-8">
          {error && (
            <div className="mb-8 p-5 rounded-md bg-danger/10 text-danger text-sm font-bold border border-danger/20">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
               <Input
                 label="Username"
                 value={username}
                 onChange={(e) => setUsername(e.target.value)}
                 placeholder="Your username"
                 required
               />
            </div>
            <div className="mb-6">
               <Input
                 label="Password"
                 type="password"
                 value={password}
                 onChange={(e) => setPassword(e.target.value)}
                 placeholder="Your secret code"
                 required
               />
            </div>
            
            <Button type="submit" className="w-full mt-2 py-4 rounded-md text-lg bg-primary hover:bg-secondary text-white font-bold interactive-button" disabled={loading}>
              {loading ? 'Entering Arena...' : 'ACCESS PLATFORM'}
            </Button>
          </form>
        </div>

        <p className="text-center text-gray-500 text-lg font-bold">
          Don't have an account?{' '}
          <Link to="/register" className="text-primary hover:text-secondary hover:underline underline-offset-8 transition-colors">
            Join the collective
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
