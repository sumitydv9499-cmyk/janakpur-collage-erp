# Project Architecture — EduPulse University ERP

## Overview
EduPulse ERP is a full-stack, role-based College/University Student Management ERP built on:
- **Frontend**: React 18, Vite 6, Tailwind CSS v4, React Router v6, Axios, Recharts, Lucide React.
- **Backend**: Node.js, Express.js (MVC: `routes/` -> `controllers/` -> `services/` -> `utils/fileDb.js`).
- **Authentication & Security**: JWT (`jsonwebtoken`), `bcryptjs` password hashing, `authenticate` & `authorize(...roles)` middleware, input validators (`backend/utils/validators.js`), and `activity_logs` (`activity.json`).
- **Persistence**: Currently uses atomic local JSON file storage (`backend/data/*.json`) with serialized per-file write queues (`fileDb.js`), designed for safe incremental migration to PostgreSQL + Prisma ORM (see `DATABASE_SCHEMA.md`).

## Modules Implemented
1. **Authentication & RBAC**: `admin`, `teacher`, `student` roles with backend-enforced authorization.
2. **Student & Teacher Management**: Full CRUD, search, filter, sort, pagination, and profile views.
3. **Academic Master Management (Phase 1)**:
   - Departments (`/api/departments`)
   - Courses (`/api/courses`)
   - Subjects (`/api/subjects`)
   - Semesters (`/api/semesters`)
   - Batches & Sections (`/api/batches`)
4. **Attendance Management**: Student class roll call (`/api/attendance`), Teacher attendance (`/api/attendance/teachers`, Admin only), and student personal attendance history (`/api/attendance/my`).
5. **Examination & Marks Management**: Exam entry & grading (`/api/exams`) with a 24-hour edit lock for Teachers (Admin override).
6. **Role-Based Dashboards & Reports**: Dynamic Recharts analytics and CSV export.
