import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Loader from './components/Loader';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import ManageCourses from './pages/admin/ManageCourses';
import CourseForm from './pages/admin/CourseForm';
import CourseStudents from './pages/admin/CourseStudents';
import ManageTests from './pages/admin/ManageTests';
import TestBuilder from './pages/admin/TestBuilder';

import StudentDashboard from './pages/student/StudentDashboard';
import BrowseCourses from './pages/student/BrowseCourses';
import CourseDetails from './pages/student/CourseDetails';
import TakeTest from './pages/student/TakeTest';
import TestResult from './pages/student/TestResult';
import TestHistory from './pages/student/TestHistory';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loader message="Loading..." />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
      replace
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ManageCourses />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses/new"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <CourseForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <CourseForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses/:id/students"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <CourseStudents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses/:id/tests"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ManageTests />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses/:courseId/tests/new"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <TestBuilder />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/tests/:testId/edit"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <TestBuilder />
              </ProtectedRoute>
            }
          />

          {/* Student Routes */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/courses"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <BrowseCourses />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/courses/:id"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <CourseDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/tests/:id"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <TakeTest />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/results/:attemptId"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <TestResult />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/history"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <TestHistory />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
