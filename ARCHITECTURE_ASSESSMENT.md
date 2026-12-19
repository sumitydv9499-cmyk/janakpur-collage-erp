# University ERP Architecture Assessment & Implementation Plan

**Project:** EduPulse ERP (`student_management`)  
**Assessment Date:** 2026-12-18  
**Status:** Phase 1 Inspection Complete (No code modified during inspection)

---

## 1. Existing Architecture Analysis

### Technology Stack
- **Frontend (`frontend/`)**: React 18.3.1, Vite 6.0.1, Tailwind CSS 4.0.0 (`@tailwindcss/vite`), React Router DOM 6.27.0, Axios 1.7.7, Recharts 2.13.0, Lucide React 0.454.0.
- **Backend (`backend/`)**: Node.js (v25.2.1), Express 4.19.2, JWT (`jsonwebtoken`), Password Hashing (`bcryptjs`), CORS (`cors`), `dotenv`, `nodemon`.
- **Persistence**: Local JSON files in `backend/data/` managed by `backend/utils/fileDb.js` (per-file serialized write queue + atomic write with Windows `EPERM` fallback). Note: PostgreSQL (`psql`) is not currently installed on this host.

### Existing Features & Endpoints
- **Auth (`/api/auth`)**: Login by Email, Student ID, Teacher ID, or Username; `/me` with linked profile; `/logout`; `/change-password`; `/admin/set-credentials` (Admin-only).
- **Dashboards (`/api/dashboard`)**: Role-specific `/admin`, `/teacher`, `/student` dynamic aggregations and `/departments`.
- **Students & Teachers (`/api/students`, `/api/teachers`)**: Full CRUD, search, filter, sort, duplicate checks, auto-linked user credential creation/deletion.
- **Academic Masters (`/api/departments`, `/api/courses`, `/api/subjects`, `/api/semesters`, `/api/batches`)**: Admin CRUD + read-only access for Teachers/Students.
- **Attendance (`/api/attendance`)**: Student class roll call (`admin`/`teacher`), Teacher attendance (`admin` only), Student personal log (`/my`).
- **Exams & Marks (`/api/exams`)**: Marks entry, grade computation, 24-hour Teacher edit lock, Admin override & review, Student `/my` results.
- **News & Notices (`/api/notices`)**: Role- and department-targeted notices (`admin` full, `teacher` own/class, `student` read-only).

### Architectural Limitations & Gaps
1. **Database**: Currently JSON-file-based; lacks relational foreign keys, transactions, and PostgreSQL persistence.
2. **Missing ERP Modules**:
   - **Enrollment & Promotion History** (`student_enrollments`, `mentor_assignments`)
   - **Timetable & Class Scheduling** (periods, classrooms, conflict detection)
   - **Configurable Grading & GPA/CGPA Engine** (`grading_scales`, `student_results`, `back_papers`)
   - **LMS & Course Materials / Assignments** (file uploads, submissions, feedback)
   - **Fee Management** (`fee_structures`, `student_fees`, `payments`, receipts)
   - **Academic Calendar & Holidays** (`holidays`, `academic_events`)
   - **Approval Center & Grievances** (attendance/profile/rechecking requests)
   - **Student Documents & System Administration** (university settings, login history, backups, rate limiting)

---

## 2. Proposed Upgraded Architecture

- Retain **React + Vite + Tailwind + Recharts + Axios** on the frontend and **Node.js + Express MVC** (`routes/` → `controllers/` → `services/` → `middleware/`) on the backend.
- Introduce a **Repository / Data Access Layer** (Prisma ORM + PostgreSQL when PostgreSQL is provisioned, with a clean adapter interface so existing JSON data can be migrated safely without downtime).
- Add **Rate Limiting** (`express-rate-limit`), **Helmet** security headers, **Multer** file-upload validation (private `backend/uploads/` directory, MIME/size checks), and **PDF/Excel** export services (`pdfkit` / `xlsx`).
- Maintain the three role-isolated panels (`/admin/dashboard`, `/teacher/dashboard`, `/student/dashboard`) behind one shared JWT + RBAC system.

---

## 3. Current vs. Target Folder Structure

```text
student_management/
├── backend/
│   ├── config/          # env.js, db.js (PostgreSQL/Prisma client)
│   ├── controllers/     # Existing + timetable, lms, fees, calendar, approvals, reports
│   ├── data/            # Existing JSON files (preserved for migration seed)
│   ├── middleware/      # authMiddleware.js, errorMiddleware.js, rateLimiter.js, uploadMiddleware.js
│   ├── prisma/          # schema.prisma + migrations/ + seed.js (Target)
│   ├── routes/          # Modular REST route files per domain
│   ├── services/        # Business logic per domain
│   ├── uploads/         # Private non-public file storage (assignments, documents, attachments)
│   └── utils/           # fileDb.js, validators.js, pdfGenerator.js, excelExporter.js
└── frontend/
    └── src/
        ├── components/  # Reusable Modal, ConfirmDialog, Pagination, StatCard, DataTable
        ├── context/     # AuthContext, ToastContext
        ├── layouts/     # DashboardLayout (role-dynamic sidebar + top profile menu)
        ├── pages/
        │   ├── admin/   # AdminDashboard, AcademicMasters, Timetable, Fees, Approvals, Settings
        │   ├── teacher/ # TeacherDashboard, MyClasses, LMSMaterials, Assignments, Mentorship
        │   ├── student/ # StudentDashboard, Academics, LMS, Fees, DigitalID, Requests
        │   └── shared/  # Login, Notices, Profile, Calendar
        └── services/    # api.js (modular domain API clients)
```

---

## 4. Updated Database ER Diagram

```mermaid
erDiagram
    USERS ||--o| STUDENTS : links
    USERS ||--o| TEACHERS : links
    DEPARTMENTS ||--o{ COURSES : offers
    DEPARTMENTS ||--o{ SUBJECTS : owns
    DEPARTMENTS ||--o{ BATCHES : contains
    COURSES ||--o{ STUDENT_ENROLLMENTS : tracks
    SEMESTERS ||--o{ STUDENT_ENROLLMENTS : period
    BATCHES ||--o{ SECTIONS : divides
    STUDENTS ||--o{ STUDENT_ENROLLMENTS : history
    TEACHERS ||--o{ TEACHER_ASSIGNMENTS : assigned
    SUBJECTS ||--o{ TEACHER_ASSIGNMENTS : taught_by
    TEACHERS ||--o{ MENTOR_ASSIGNMENTS : mentors
    STUDENTS ||--o{ MENTOR_ASSIGNMENTS : mentees

    TIMETABLE_ENTRIES }o--|| SUBJECTS : schedules
    TIMETABLE_ENTRIES }o--|| TEACHERS : taught_by
    TIMETABLE_ENTRIES }o--|| SECTIONS : for_section

    CLASS_SESSIONS ||--o{ ATTENDANCE_RECORDS : contains
    STUDENTS ||--o{ ATTENDANCE_RECORDS : marked

    EXAMINATIONS ||--o{ MARKS : records
    STUDENTS ||--o{ MARKS : earns
    STUDENTS ||--o{ STUDENT_RESULTS : summarizes

    SUBJECTS ||--o{ COURSE_MATERIALS : has
    SUBJECTS ||--o{ ASSIGNMENTS : has
    ASSIGNMENTS ||--o{ ASSIGNMENT_SUBMISSIONS : receives

    FEE_STRUCTURES ||--o{ STUDENT_FEES : billed
    STUDENT_FEES ||--o{ PAYMENTS : settles

    STUDENTS ||--o{ APPROVAL_REQUESTS : submits
    STUDENTS ||--o{ STUDENT_DOCUMENTS : uploads
```

---

## 5. Database Migration Plan (JSON → PostgreSQL + Prisma)

1. **Provision PostgreSQL**: Install/configure PostgreSQL and `DATABASE_URL` in `backend/.env`.
2. **Define `prisma/schema.prisma`**: Model all entities with PKs, FKs, unique constraints, indexes, and `createdAt`/`updatedAt`.
3. **Run Initial Migration**: `npx prisma migrate dev --name init_university_erp`.
4. **Non-Destructive Seed/Import Script**: Read existing `backend/data/*.json` (`users`, `departments`, `courses`, `subjects`, `semesters`, `batches`, `teachers`, `students`, `attendance`, `teacher_attendance`, `exams`, `notices`, `activity`) and upsert into PostgreSQL in dependency order inside transactions, preserving all existing IDs and `bcrypt` password hashes.
5. **Switch Services**: Swap `fileDb` calls in services for `prisma` queries module by module, verifying each endpoint before removing JSON fallback.

---

## 6. Admin, Teacher, and Student Module Breakdown

- **Admin Panel (`/admin/*`)**: Dashboard, User & Credential Management (CSV/Excel import/export, mentor assignment), Academic Masters & Enrollment/Promotion, Timetable Builder (conflict detection), Attendance Policy & Approval, Exam/Grading/Result Publication, Fee Structures & Offline Payments, Notices, Holidays/Calendar, Approval Center, PDF/Excel/CSV Reports, System Settings & Backups.
- **Teacher Panel (`/teacher/*`)**: Filtered Dashboard (assigned classes/subjects only), My Classes & Mentees, Class Attendance (with edit window), Marks Entry & Submission for Approval, LMS Materials & Assignments (grading + feedback), Class Notices & Mentor Chat.
- **Student Panel (`/student/*`)**: Enhanced Dashboard (mentor, timetable, dues, deadlines, attendance), Academics (Timetable, Attendance, Exam Schedule, Results, GPA/CGPA, Backlogs), LMS (Materials, Assignment Submission), Fees (Structure, Dues, Receipts), Digital ID & Documents, Notices, Calendar & Academic Requests.

---

## 7. API Endpoint Plan

| Group | Base Path | Key Endpoints |
| --- | --- | --- |
| Auth & Users | `/api/auth` | `/login`, `/logout`, `/me`, `/change-password`, `/admin/set-credentials` |
| Masters | `/api/departments`, `/api/courses`, `/api/subjects`, `/api/semesters`, `/api/batches` | `GET`, `POST`, `PUT`, `PATCH` |
| People & Enrollment | `/api/students`, `/api/teachers`, `/api/enrollments`, `/api/mentors` | CRUD, promote, bulk import/export |
| Timetable | `/api/timetable` | `GET`, `POST`, `PUT`, `/conflicts`, `/publish` |
| Attendance | `/api/attendance` | `/roster`, `/`, `/my`, `/teachers`, `/policies`, `/corrections` |
| Exams & Results | `/api/exams`, `/api/results` | CRUD, `/submit`, `/approve`, `/publish`, `/grading-scales`, `/transcript/:id` |
| LMS | `/api/materials`, `/api/assignments` | CRUD, `/submit`, `/evaluate` |
| Fees | `/api/fees` | `/structures`, `/student/:id`, `/pay`, `/receipt/:id` |
| Comms & Calendar | `/api/notices`, `/api/calendar`, `/api/messages` | CRUD, role-targeted feeds, mentor chat |
| Governance | `/api/approvals`, `/api/documents`, `/api/reports`, `/api/system` | Review queue, secure upload/download, PDF/Excel, backups |

---

## 8. RBAC Permission Matrix

| Module / Action | Admin | Teacher | Student |
| --- | --- | --- | --- |
| Users & Credentials | Full CRUD | None (`403`) | None (`403`) |
| Academic Masters | Full CRUD | Read assigned (`GET`) | Read own (`GET`) |
| Student Enrollment & Promotion | Full | View assigned | View own |
| Timetable | Full + Publish | View own/assigned | View own section |
| Attendance | All + Approve + Lock | Assigned classes (24h edit) | View own |
| Exams & Results | Create + Approve + Publish + Override | Enter/Submit assigned (24h edit) | View published own |
| LMS & Assignments | Full | Assigned subjects + Grade | View + Submit own |
| Fees & Receipts | Full + Record Payment | None (`403`) | View own + Download receipt |
| Notices & Calendar | Full | Class/Student notices + View | View targeted |
| Approvals & Documents | Approve/Reject/Verify | Raise/Review assigned | Submit own + View status |
| System Settings & Backups | Full | None (`403`) | None (`403`) |

---

## 9. Phased Implementation Roadmap & Critical Risks

### Phases
- **Phase 1 (Complete)**: Existing Architecture Audit & Assessment.
- **Phase 2**: Database & Backend Architecture (PostgreSQL/Prisma schema + migration script + rate limiting & file upload middleware).
- **Phase 3**: Admin Panel Upgrades (Enrollment/Promotion, Timetable, Fee Management, Approval Center, System Settings).
- **Phase 4**: Teacher Panel Upgrades (Assigned-class scoping, LMS & Assignments, Mentor Management).
- **Phase 5**: Student Panel Upgrades (LMS submission, Fees & Receipts, Timetable, Digital ID, Academic Requests).
- **Phase 6**: Integration, RBAC, File Upload, and Concurrent Testing.
- **Phase 7**: Production & Deployment Preparation.

### Critical Risks Identified
1. **PostgreSQL Availability**: `psql` is not currently installed on this local Windows environment. We must either install PostgreSQL locally (or connect to a provisioned Postgres instance) before executing Prisma migrations in Phase 2, or keep the JSON adapter active until `DATABASE_URL` is configured.
2. **OneDrive File Locking (`EPERM`)**: Keeping project data files inside OneDrive-synced folders can cause transient `EPERM` errors on atomic renames (mitigated in `fileDb.js`; migrating to PostgreSQL eliminates this permanently).
3. **Teacher Assignment Scoping**: Existing Teacher endpoints currently list all students; Phase 4 must introduce `teacher_assignments` scoping without breaking existing Teacher workflows.
