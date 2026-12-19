# API Documentation — EduPulse University ERP

**Base URL:** `http://localhost:5000/api` (proxied via `/api` in Vite dev server)  
**Authentication:** `Authorization: Bearer <JWT>`

## 1. Authentication (`/api/auth`)
- `POST /login` — Authenticate using Email, Student ID, Teacher ID, or Username + password (rate-limited).
- `POST /logout` — Authenticated session logout.
- `GET /me` — Current user profile + linked `studentProfile` or `teacherProfile`.
- `POST /change-password` — Update current user's password.
- `POST /admin/set-credentials` — **Admin only**: create/reset Student or Teacher login password.

## 2. Dashboards (`/api/dashboard`)
- `GET /admin` — **Admin only**: KPIs, 5 charts, recent activity.
- `GET /teacher` — **Teacher / Admin**: student KPIs, 4 charts, recent students.
- `GET /student` — **Student only**: own profile, GPA/marks/attendance charts, department benchmark.
- `GET /departments` — All roles: department list.

## 3. Students & Teachers (`/api/students`, `/api/teachers`)
- `GET /api/students`, `GET /api/students/:id` — Admin/Teacher (all); Student (own only).
- `POST /api/students`, `PUT /api/students/:id` — Admin/Teacher.
- `DELETE /api/students/:id` — Admin only (also removes linked login).
- `GET / POST / PUT / DELETE /api/teachers` — Admin only.

## 4. Academic Masters (`/api/departments`, `/courses`, `/subjects`, `/semesters`, `/batches`)
- `GET /` — All roles.
- `POST /`, `PUT /:id` — Admin only.

## 5. Enrollments, Promotions & Mentors (`/api/enrollments`)
- `GET /` — Admin/Teacher: historical enrollment records.
- `POST /`, `POST /promote` — Admin only: enroll or promote student while preserving history.
- `GET /mentors` — All roles (scoped for Teacher & Student).
- `POST /mentors` — Admin only: assign faculty mentor.

## 6. Timetable (`/api/timetable`)
- `GET /` — All roles (published schedules scoped for Teacher & Student).
- `POST /` — Admin only (enforces teacher, classroom, and section conflict detection -> `409`).
- `PATCH /:id/publish`, `DELETE /:id` — Admin only.

## 7. Attendance (`/api/attendance`)
- `GET /roster`, `GET /`, `POST /`, `PUT /:id` — Admin/Teacher (student class attendance).
- `DELETE /:id` — Admin only.
- `GET /my` — Student only (personal class attendance log).
- `GET /teachers/roster`, `GET /teachers`, `POST /teachers`, `PUT /teachers/:id`, `DELETE /teachers/:id` — Admin only (faculty attendance).

## 8. Examinations & Marks (`/api/exams`)
- `GET /roster`, `GET /`, `POST /` — Admin/Teacher.
- `PUT /:id` — Admin (anytime) / Teacher (within 24 hours of creation; `403` after 24h).
- `DELETE /:id` — Admin only.
- `GET /my` — Student only (own published results).

## 9. LMS & Assignments (`/api/lms`)
- `GET /materials`, `GET /materials/:id/download` — All roles.
- `POST /materials`, `DELETE /materials/:id` — Admin/Teacher (private file storage in `backend/uploads/`).
- `GET /assignments` — All roles.
- `POST /assignments`, `GET /assignments/:id/submissions`, `PATCH /submissions/:id/evaluate` — Admin/Teacher.
- `POST /assignments/:id/submit` — Student only.

## 10. Fees, Notices, Calendar & Approvals
- **Fees (`/api/fees`)**: `/structures`, `/student-fees`, `/assign`, `/pay`, `/payments` (Admin manages; Student views own; Teacher `403`).
- **Notices (`/api/notices`)**: `GET /` (all roles, targeted), `POST /` & `PUT/DELETE /:id` (Admin full; Teacher own/student notices).
- **Calendar (`/api/calendar`)**: `GET /` (all), `POST /` & `DELETE /:id` (Admin only).
- **Approvals (`/api/approvals`)**: `GET /`, `POST /` (all roles), `PATCH /:id/review` (Admin only).
