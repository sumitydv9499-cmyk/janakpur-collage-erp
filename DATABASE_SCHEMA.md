# Database Schema & PostgreSQL Migration Plan

## Current Storage Assessment
- The application currently persists data in `backend/data/*.json` via `backend/utils/fileDb.js`.
- PostgreSQL (`psql`) is not currently installed on this local host, so JSON persistence remains active to keep the running system operational without data loss.

## Target Normalized PostgreSQL Schema (Prisma-Ready)

### Core Identity & Academic Masters (Phase 1)
1. **`users`**: `id` (PK), `username` (UNIQUE), `email` (UNIQUE), `full_name`, `role` (`admin` | `teacher` | `student`), `password_hash`, `teacher_id` (FK -> `teachers`), `student_id` (FK -> `students`).
2. **`departments`**: `id` (PK), `department_id` (UNIQUE), `code` (UNIQUE), `name` (UNIQUE), `description`, `head`, `status`, `created_at`, `updated_at`.
3. **`courses`**: `id` (PK), `course_id` (UNIQUE), `code` (UNIQUE), `name` (UNIQUE), `department_id` (FK -> `departments`), `duration_years`, `total_semesters`, `course_type`, `description`, `status`.
4. **`subjects`**: `id` (PK), `subject_id` (UNIQUE), `code` (UNIQUE), `name`, `course_id` (FK -> `courses`), `department_id` (FK -> `departments`), `semester_number`, `credit_hours`, `subject_type`, `assigned_teacher_id` (FK -> `teachers`), `status`.
5. **`semesters`**: `id` (PK), `semester_id` (UNIQUE), `name`, `semester_number`, `academic_year`, `start_date`, `end_date`, `exam_start_date`, `exam_end_date`, `status`.
6. **`batches`**: `id` (PK), `batch_id` (UNIQUE), `name`, `admission_year`, `department_id` (FK -> `departments`), `course_id` (FK -> `courses`), `status`.
7. **`sections`**: `id` (PK), `batch_id` (FK -> `batches`), `name`, `classroom`, `class_teacher_id` (FK -> `teachers`), `capacity`.

### Planned Entities (Phases 2–10)
- `students`, `teachers`, `student_enrollments`, `teacher_assignments`
- `class_sessions`, `attendance_records`, `teacher_attendance_sessions`
- `examinations`, `examination_schedules`, `marks`, `grading_scales`, `student_results`
- `assignments`, `assignment_submissions`, `timetable_entries`
- `notifications`, `notification_reads`, `academic_calendar`, `student_requests`, `student_documents`, `activity_logs`
