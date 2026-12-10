import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppShell } from './components/AppLayout';
import PageTransition from './components/PageTransition';

// Route Guards
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import StudentDashboard from './pages/StudentDashboard';
import TechnicianDashboard from './pages/TechnicianDashboard';
import Equipment from './pages/Equipment';
import EquipmentDetails from './pages/EquipmentDetails';
import Bookings from './pages/Bookings';
import Maintenance from './pages/Maintenance';
import Analytics from './pages/Analytics';
import Recommendations from './pages/Recommendations';
import Departments from './pages/Departments';
import Profile from './pages/Profile';

// Root Redirect Helper
const RootRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;

  switch (user.role) {
    case 'admin':
      return <Navigate to="/dashboard/admin" replace />;
    case 'faculty':
      return <Navigate to="/dashboard/faculty" replace />;
    case 'technician':
      return <Navigate to="/dashboard/technician" replace />;
    case 'student':
    default:
      return <Navigate to="/dashboard/student" replace />;
  }
};

export const App = () => {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <NotificationProvider>
          <Routes>
            {/* Public Routes */}
            <Route
              path="/login"
              element={
                <PageTransition>
                  <Login />
                </PageTransition>
              }
            />
            <Route
              path="/register"
              element={
                <PageTransition>
                  <Register />
                </PageTransition>
              }
            />

            {/* Root Route */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <RootRedirect />
                </ProtectedRoute>
              }
            />

            {/* Authenticated Application Shell (Persistent TopNavbar + Page Transitions) */}
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              {/* Role Dashboards */}
              <Route
                path="/dashboard/admin"
                element={
                  <RoleRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </RoleRoute>
                }
              />

              <Route
                path="/dashboard/faculty"
                element={
                  <RoleRoute allowedRoles={['faculty', 'admin']}>
                    <FacultyDashboard />
                  </RoleRoute>
                }
              />

              <Route
                path="/dashboard/student"
                element={
                  <RoleRoute allowedRoles={['student', 'faculty', 'admin']}>
                    <StudentDashboard />
                  </RoleRoute>
                }
              />

              <Route
                path="/dashboard/technician"
                element={
                  <RoleRoute allowedRoles={['technician', 'admin']}>
                    <TechnicianDashboard />
                  </RoleRoute>
                }
              />

              {/* Core Operational Routes */}
              <Route path="/equipment" element={<Equipment />} />
              <Route path="/equipment/:id" element={<EquipmentDetails />} />
              <Route path="/bookings" element={<Bookings />} />
              <Route path="/maintenance" element={<Maintenance />} />

              {/* Innovation Engine & Analytics */}
              <Route path="/recommendations" element={<Recommendations />} />
              <Route
                path="/analytics"
                element={
                  <RoleRoute allowedRoles={['admin', 'faculty']}>
                    <Analytics />
                  </RoleRoute>
                }
              />

              {/* Department Management */}
              <Route
                path="/departments"
                element={
                  <RoleRoute allowedRoles={['admin', 'faculty']}>
                    <Departments />
                  </RoleRoute>
                }
              />

              {/* User Profile */}
              <Route path="/profile" element={<Profile />} />
            </Route>

            {/* 404 Catch-All */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </NotificationProvider>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
};

export default App;
