import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import StudentProfile from './pages/StudentProfile';
import Reports from './pages/Reports';
import AttendanceManagement from './pages/AttendanceManagement';
import ExamManagement from './pages/ExamManagement';
import AcademicMasters from './pages/AcademicMasters';
import Notices from './pages/Notices';
import EnrollmentsAndMentors from './pages/EnrollmentsAndMentors';
import TimetableManagement from './pages/TimetableManagement';
import FeeManagement from './pages/FeeManagement';
import LmsPortal from './pages/LmsPortal';
import ExamResults from './pages/ExamResults';
import {
  AcademicCalendarPage,
  ApprovalsCenterPage,
} from './pages/ApprovalsAndCalendar';
import {
  ProfilePage,
  SettingsPage,
  StudentAcademicsPage,
} from './pages/ProfileAndSettings';
import { getDashboardPathForRole } from './utils/formatters';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPathForRole(user.role)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<RootRedirect />} />

            <Route
              element={
                <ProtectedRoute allowedRoles={['admin', 'teacher', 'student']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <TeacherDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/students"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                    <Students />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/students/:id"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher', 'student']}>
                    <StudentProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teachers"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Teachers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/academic-masters"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AcademicMasters />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                    <Reports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/attendance-management"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                    <AttendanceManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                    <ExamManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notices"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher', 'student']}>
                    <Notices />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/enrollments"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <EnrollmentsAndMentors />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/timetable"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher', 'student']}>
                    <TimetableManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/fees"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'student']}>
                    <FeeManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/calendar"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher', 'student']}>
                    <AcademicCalendarPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/approvals"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher', 'student']}>
                    <ApprovalsCenterPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lms"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher', 'student']}>
                    <LmsPortal />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/results"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'student']}>
                    <ExamResults />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher', 'student']}>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/academics"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentAcademicsPage mode="academics" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/attendance"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentAcademicsPage mode="attendance" />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
