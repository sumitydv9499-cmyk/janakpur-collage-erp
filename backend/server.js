const express = require('express');
const cors = require('cors');
const { port, clientOrigin } = require('./config/env');
const { isPostgresEnabled } = require('./utils/fileDb');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const examRoutes = require('./routes/examRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const courseRoutes = require('./routes/courseRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const semesterRoutes = require('./routes/semesterRoutes');
const batchRoutes = require('./routes/batchRoutes');
const noticeRoutes = require('./routes/noticeRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
const timetableRoutes = require('./routes/timetableRoutes');
const feeRoutes = require('./routes/feeRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const approvalRoutes = require('./routes/approvalRoutes');
const lmsRoutes = require('./routes/lmsRoutes');
const resultRoutes = require('./routes/resultRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
app.disable('x-powered-by');

app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: isPostgresEnabled() ? 'postgresql' : 'json',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/semesters', semesterRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/lms', lmsRoutes);
app.use('/api/results', resultRoutes);

// 404 & Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`SMS Backend API running on http://localhost:${port}`);
});

module.exports = app;
