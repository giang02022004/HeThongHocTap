import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <div>Loading...</div>;
  if (user) {
    if (user.roles && user.roles.includes('ROLE_ADMIN')) {
      return <Navigate to="/" />;
    }
    return <Navigate to="/" />;
  }

  return children;
};

export default PublicRoute;
