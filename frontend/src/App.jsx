import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/common/PrivateRoute';
import PublicRoute from './components/common/PublicRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import CareerPathway from './pages/CareerPathway';
import QuizSession from './pages/QuizSession';
import QuizResult from './pages/QuizResult';
import AdminDashboard from './pages/AdminDashboard';
import AdminRoute from './components/common/AdminRoute';
import Profile from './pages/Profile';
import Certificate from './pages/Certificate';
import LearningAnalytics from './pages/LearningAnalytics';
import AIChatBot from './components/AIChatBot';

// Wrapper component to enable AnimatePresence with useLocation
const AnimatedRoutes = () => {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        } />
        <Route path="/" element={
          <PrivateRoute>
            <Home />
          </PrivateRoute>
        } />
        <Route path="/career-pathway" element={
          <PrivateRoute>
            <CareerPathway />
          </PrivateRoute>
        } />
        <Route path="/quiz/:id" element={
          <PrivateRoute>
            <QuizSession />
          </PrivateRoute>
        } />
        <Route path="/quiz-result/:id" element={
          <PrivateRoute>
            <QuizResult />
          </PrivateRoute>
        } />
        <Route path="/admin" element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        } />
        <Route path="/profile" element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        } />
        <Route path="/analytics" element={
          <PrivateRoute>
            <LearningAnalytics />
          </PrivateRoute>
        } />
        <Route path="/certificate/:courseId" element={
          <PrivateRoute>
            <Certificate />
          </PrivateRoute>
        } />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </AnimatePresence>
  );
};

import { App as AntdApp } from 'antd';

function App() {
  return (
    <AuthProvider>
      <AntdApp>
        <Router>
          <AnimatedRoutes />
          <AIChatBot />
        </Router>
      </AntdApp>
    </AuthProvider>
  );
}

export default App;
