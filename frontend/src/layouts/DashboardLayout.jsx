import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BarChart3,
  Settings,
  LogOut,
  UserCircle,
  BookOpen,
  CalendarCheck,
  Menu,
  X,
  ShieldCheck,
  FileSpreadsheet,
  Building2,
  Bell,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  LayoutGrid,
  Megaphone,
  CalendarDays,
  CreditCard,
  ArrowUpRight,
  Award,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi } from '../services/api';
import Modal from '../components/Modal';
import { getInitials } from '../utils/formatters';

const NAV_BY_ROLE = {
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/academic-masters', label: 'Academic Masters', icon: Building2 },
    { to: '/enrollments', label: 'Enrollments & Mentors', icon: ArrowUpRight },
    { to: '/students', label: 'Student Management', icon: GraduationCap },
    { to: '/teachers', label: 'Teacher Management', icon: Users },
    { to: '/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/attendance-management', label: 'Attendance', icon: CalendarCheck },
    { to: '/exams', label: 'Exams & Marks', icon: FileSpreadsheet },
    { to: '/results', label: 'Examination Results', icon: Award },
    { to: '/lms', label: 'LMS & Assignments', icon: BookOpen },
    { to: '/fees', label: 'Fee Management', icon: CreditCard },
    { to: '/approvals', label: 'Approval Center', icon: ClipboardCheck },
    { to: '/calendar', label: 'Academic Calendar', icon: CalendarDays },
    { to: '/notices', label: 'News & Notices', icon: Megaphone },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ],
  teacher: [
    { to: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/students', label: 'Student Management', icon: GraduationCap },
    { to: '/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/attendance-management', label: 'Attendance', icon: CalendarCheck },
    { to: '/exams', label: 'Exams & Marks', icon: FileSpreadsheet },
    { to: '/lms', label: 'LMS & Assignments', icon: BookOpen },
    { to: '/calendar', label: 'Academic Calendar', icon: CalendarDays },
    { to: '/notices', label: 'News & Notices', icon: Megaphone },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ],
  student: [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/profile', label: 'My Profile', icon: UserCircle },
    { to: '/academics', label: 'Academic Records', icon: BookOpen },
    { to: '/results', label: 'Examination Results', icon: Award },
    { to: '/lms', label: 'LMS & Assignments', icon: FileSpreadsheet },
    { to: '/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { to: '/fees', label: 'Fees & Receipts', icon: CreditCard },
    { to: '/approvals', label: 'My Requests', icon: ClipboardCheck },
    { to: '/calendar', label: 'Academic Calendar', icon: CalendarDays },
    { to: '/notices', label: 'News & Notices', icon: Megaphone },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('sms_theme') === 'dark');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const menuRef = useRef(null);
  const navItems = NAV_BY_ROLE[user?.role] || [];

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('sms_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('sms_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await logout();
    toast.info('You have been logged out.');
    navigate('/login');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error('Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      toast.success('Password updated successfully.');
      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  const studentProfile = user?.studentProfile;
  const teacherProfile = user?.teacherProfile;
  const avatarUrl =
    user?.profileImage || studentProfile?.profileImage || teacherProfile?.profileImage || '';
  const displayId =
    studentProfile?.studentId ||
    teacherProfile?.teacherId ||
    user?.studentId ||
    user?.teacherId ||
    user?.role?.toUpperCase();

  const roleBadgeColor =
    user?.role === 'admin'
      ? 'bg-indigo-50 text-indigo-700 ring-indigo-600/20'
      : user?.role === 'teacher'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
      : 'bg-sky-50 text-sky-700 ring-sky-600/20';

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-16 items-center gap-3 px-5 border-b border-slate-200">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900 leading-tight">Janakpur Collage ERP</p>
          <p className="text-[11px] font-medium text-slate-500">College Portal</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Sidebar Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full shadow-xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              <span>Janakpur Collage Academic Portal</span>
            </div>
          </div>

          {/* Right Header: Role Badge + Day/Night Icon + Notification Bell + Profile Dropdown */}
          <div className="flex items-center gap-3" ref={menuRef}>
            <span
              className={`hidden sm:inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${roleBadgeColor}`}
            >
              {user?.role}
            </span>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Switch to Day mode' : 'Switch to Night mode'}
              title={darkMode ? 'Day Mode' : 'Night Mode'}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              {darkMode ? (
                <Sun className="h-5 w-5 text-amber-500" />
              ) : (
                <Moon className="h-5 w-5 text-indigo-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/notices')}
              aria-label="Open News and Notices"
              title="News & Notices"
              className="inline-flex items-center gap-0.5 rounded-lg p-1.5 text-emerald-700 hover:bg-slate-100 transition-colors"
            >
              <Bell className="h-5 w-5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 rounded-xl px-2 py-1 hover:bg-slate-100 transition-colors text-left"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white overflow-hidden">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={user?.fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(user?.fullName || user?.email)
                  )}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-800 leading-tight">
                    {user?.fullName}
                  </p>
                  <p className="text-xs font-medium text-slate-500">{displayId}</p>
                </div>
                {profileMenuOpen ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl py-3 px-4 z-50 space-y-2.5"
                >
                  {/* Institutional Summary Rows */}
                  {user?.role === 'student' && studentProfile && (
                    <div className="space-y-2 pb-2.5 border-b border-slate-100 text-sm text-slate-700">
                      <div className="flex items-center gap-2.5">
                        <ClipboardCheck className="h-4 w-4 text-sky-500 shrink-0" />
                        <span>
                          Student ID: <strong className="font-semibold">{studentProfile.studentId}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <ClipboardCheck className="h-4 w-4 text-sky-500 shrink-0" />
                        <span className="truncate">
                          Enrollment No.: <strong className="font-semibold">{studentProfile.id.toUpperCase()}</strong>
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <LayoutGrid className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
                        <div className="leading-snug">
                          <p className="font-medium text-slate-800">
                            {studentProfile.course} ({studentProfile.department})
                          </p>
                          <p className="text-xs font-semibold text-slate-600 mt-0.5">
                            SEMESTER {studentProfile.semester} · GPA {studentProfile.gpa}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {user?.role === 'teacher' && (
                    <div className="space-y-2 pb-2.5 border-b border-slate-100 text-sm text-slate-700">
                      <div className="flex items-center gap-2.5">
                        <ClipboardCheck className="h-4 w-4 text-sky-500 shrink-0" />
                        <span>
                          Teacher ID: <strong className="font-semibold">{teacherProfile?.teacherId || displayId}</strong>
                        </span>
                      </div>
                      {teacherProfile?.department && (
                        <div className="flex items-start gap-2.5">
                          <LayoutGrid className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-slate-800">{teacherProfile.department}</p>
                            <p className="text-xs text-slate-500">{teacherProfile.subject}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {user?.role === 'admin' && (
                    <div className="space-y-2 pb-2.5 border-b border-slate-100 text-sm text-slate-700">
                      <div className="flex items-center gap-2.5">
                        <ClipboardCheck className="h-4 w-4 text-sky-500 shrink-0" />
                        <span>
                          Role: <strong className="font-semibold">System Administrator</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <LayoutGrid className="h-4 w-4 text-sky-500 shrink-0" />
                        <span className="truncate text-slate-600">{user.email}</span>
                      </div>
                    </div>
                  )}

                  {/* Action Links */}
                  <div className="space-y-1 text-sm">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/profile');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <UserCircle className="h-4.5 w-4.5 text-sky-500 shrink-0" />
                      <span className="font-medium">My Profile</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setPasswordModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <Settings className="h-4.5 w-4.5 text-sky-500 shrink-0" />
                      <span className="font-medium">Change Password</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                    >
                      <LogOut className="h-4.5 w-4.5 text-sky-500 shrink-0" />
                      <span className="font-medium">Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Change Password Modal */}
      <Modal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Change Password"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Current Password *
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New Password (min 6 chars) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm New Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={changingPassword}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {changingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
