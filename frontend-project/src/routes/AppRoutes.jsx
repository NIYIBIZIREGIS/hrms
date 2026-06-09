import React from 'react';
import { Routes, Route } from 'react-router-dom';
import LandingLayout from '../layouts/LandingLayout';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from './ProtectedRoute';
import Landing from '../pages/Landing';
import Login from '../pages/Login';
import Register from '../pages/Register';
import Dashboard from '../pages/Dashboard';
import Employees from '../pages/Employees';
import Departments from '../pages/Departments';
import Positions from '../pages/Positions';
import Users from '../pages/Users';
import Reports from '../pages/Reports';
import Profile from '../pages/Profile';
import NotFound from '../pages/NotFound';
import Forbidden from '../pages/Forbidden';

const AppRoutes = () => {
  return (
    <Routes>
      <Route element={<LandingLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/employees/new" element={<Employees />} />
        <Route path="/employees/:id" element={<Employees />} />
        <Route path="/employees/:id/edit" element={<Employees />} />
        <Route path="/departments" element={<Departments />} />
        <Route path="/departments/new" element={<Departments />} />
        <Route path="/departments/:id/edit" element={<Departments />} />
        <Route path="/positions" element={<Positions />} />
        <Route path="/positions/new" element={<Positions />} />
        <Route path="/positions/:id/edit" element={<Positions />} />
        <Route
          path="/users"
          element={
            <ProtectedRoute requiredRole="Admin">
              <Users />
            </ProtectedRoute>
          }
        />
        <Route path="/reports" element={<Reports />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route path="/forbidden" element={<Forbidden />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
