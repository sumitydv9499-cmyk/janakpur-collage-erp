import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');
const API_BASE_URL =
  rawApiUrl === '/api' || rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sms_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      if (!isLoginRequest) {
        localStorage.removeItem('sms_token');
        localStorage.removeItem('sms_user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  uploadProfilePhoto: (payload) => api.post('/auth/profile-photo', payload).then((r) => r.data),
  changePassword: (payload) => api.post('/auth/change-password', payload).then((r) => r.data),
  adminSetCredentials: (payload) =>
    api.post('/auth/admin/set-credentials', payload).then((r) => r.data),
};

export const studentApi = {
  list: (params) => api.get('/students', { params }).then((r) => r.data),
  get: (id) => api.get(`/students/${id}`).then((r) => r.data),
  create: (payload) => api.post('/students', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/students/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/students/${id}`).then((r) => r.data),
};

export const teacherApi = {
  list: (params) => api.get('/teachers', { params }).then((r) => r.data),
  get: (id) => api.get(`/teachers/${id}`).then((r) => r.data),
  create: (payload) => api.post('/teachers', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/teachers/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/teachers/${id}`).then((r) => r.data),
};

export const dashboardApi = {
  admin: () => api.get('/dashboard/admin').then((r) => r.data),
  teacher: () => api.get('/dashboard/teacher').then((r) => r.data),
  student: () => api.get('/dashboard/student').then((r) => r.data),
  departments: () => api.get('/dashboard/departments').then((r) => r.data),
};

export const attendanceApi = {
  list: (params) => api.get('/attendance', { params }).then((r) => r.data),
  roster: (params) => api.get('/attendance/roster', { params }).then((r) => r.data),
  myHistory: () => api.get('/attendance/my').then((r) => r.data),
  create: (payload) => api.post('/attendance', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/attendance/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/attendance/${id}`).then((r) => r.data),
  teacherRoster: (params) => api.get('/attendance/teachers/roster', { params }).then((r) => r.data),
  listTeacherSessions: (params) => api.get('/attendance/teachers', { params }).then((r) => r.data),
  createTeacherSession: (payload) => api.post('/attendance/teachers', payload).then((r) => r.data),
  updateTeacherSession: (id, payload) => api.put(`/attendance/teachers/${id}`, payload).then((r) => r.data),
  removeTeacherSession: (id) => api.delete(`/attendance/teachers/${id}`).then((r) => r.data),
};

export const examApi = {
  list: (params) => api.get('/exams', { params }).then((r) => r.data),
  roster: (params) => api.get('/exams/roster', { params }).then((r) => r.data),
  myMarks: () => api.get('/exams/my').then((r) => r.data),
  create: (payload) => api.post('/exams', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/exams/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/exams/${id}`).then((r) => r.data),
};

export const academicApi = {
  departments: (params) => api.get('/departments', { params }).then((r) => r.data),
  createDepartment: (payload) => api.post('/departments', payload).then((r) => r.data),
  updateDepartment: (id, payload) => api.put(`/departments/${id}`, payload).then((r) => r.data),

  courses: (params) => api.get('/courses', { params }).then((r) => r.data),
  createCourse: (payload) => api.post('/courses', payload).then((r) => r.data),
  updateCourse: (id, payload) => api.put(`/courses/${id}`, payload).then((r) => r.data),

  subjects: (params) => api.get('/subjects', { params }).then((r) => r.data),
  createSubject: (payload) => api.post('/subjects', payload).then((r) => r.data),
  updateSubject: (id, payload) => api.put(`/subjects/${id}`, payload).then((r) => r.data),

  semesters: () => api.get('/semesters').then((r) => r.data),
  createSemester: (payload) => api.post('/semesters', payload).then((r) => r.data),
  updateSemester: (id, payload) => api.put(`/semesters/${id}`, payload).then((r) => r.data),

  batches: (params) => api.get('/batches', { params }).then((r) => r.data),
  createBatch: (payload) => api.post('/batches', payload).then((r) => r.data),
  updateBatch: (id, payload) => api.put(`/batches/${id}`, payload).then((r) => r.data),
};

export const noticeApi = {
  list: (params) => api.get('/notices', { params }).then((r) => r.data),
  create: (payload) => api.post('/notices', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/notices/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/notices/${id}`).then((r) => r.data),
};

export const enrollmentApi = {
  list: (params) => api.get('/enrollments', { params }).then((r) => r.data),
  enroll: (payload) => api.post('/enrollments', payload).then((r) => r.data),
  promote: (payload) => api.post('/enrollments/promote', payload).then((r) => r.data),
  mentors: () => api.get('/enrollments/mentors').then((r) => r.data),
  assignMentor: (payload) => api.post('/enrollments/mentors', payload).then((r) => r.data),
};

export const timetableApi = {
  list: (params) => api.get('/timetable', { params }).then((r) => r.data),
  create: (payload) => api.post('/timetable', payload).then((r) => r.data),
  togglePublish: (id, published) =>
    api.patch(`/timetable/${id}/publish`, { published }).then((r) => r.data),
  remove: (id) => api.delete(`/timetable/${id}`).then((r) => r.data),
};

export const feeApi = {
  structures: () => api.get('/fees/structures').then((r) => r.data),
  createStructure: (payload) => api.post('/fees/structures', payload).then((r) => r.data),
  studentFees: (params) => api.get('/fees/student-fees', { params }).then((r) => r.data),
  assign: (payload) => api.post('/fees/assign', payload).then((r) => r.data),
  pay: (payload) => api.post('/fees/pay', payload).then((r) => r.data),
  payments: () => api.get('/fees/payments').then((r) => r.data),
};

export const calendarApi = {
  list: () => api.get('/calendar').then((r) => r.data),
  create: (payload) => api.post('/calendar', payload).then((r) => r.data),
  remove: (id) => api.delete(`/calendar/${id}`).then((r) => r.data),
};

export const approvalApi = {
  list: () => api.get('/approvals').then((r) => r.data),
  submit: (payload) => api.post('/approvals', payload).then((r) => r.data),
  review: (id, payload) => api.patch(`/approvals/${id}/review`, payload).then((r) => r.data),
};

export const lmsApi = {
  materials: (params) => api.get('/lms/materials', { params }).then((r) => r.data),
  createMaterial: (payload) => api.post('/lms/materials', payload).then((r) => r.data),
  deleteMaterial: (id) => api.delete(`/lms/materials/${id}`).then((r) => r.data),
  assignments: (params) => api.get('/lms/assignments', { params }).then((r) => r.data),
  createAssignment: (payload) => api.post('/lms/assignments', payload).then((r) => r.data),
  submitAssignment: (id, payload) => api.post(`/lms/assignments/${id}/submit`, payload).then((r) => r.data),
  submissions: (id) => api.get(`/lms/assignments/${id}/submissions`).then((r) => r.data),
  evaluateSubmission: (id, payload) => api.patch(`/lms/submissions/${id}/evaluate`, payload).then((r) => r.data),
};

export const resultApi = {
  list: (params) => api.get('/results', { params }).then((r) => r.data),
  get: (id) => api.get(`/results/${id}`).then((r) => r.data),
  create: (payload) => api.post('/results', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/results/${id}`, payload).then((r) => r.data),
  togglePublish: (id, published) =>
    api.patch(`/results/${id}/publish`, { published }).then((r) => r.data),
  remove: (id) => api.delete(`/results/${id}`).then((r) => r.data),
};

export default api;
