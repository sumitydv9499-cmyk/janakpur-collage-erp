# Janakpur Collage ERP — Student Management System (SMS)

A full-stack, role-based Student Management System built with **React + Tailwind CSS + Recharts** on the frontend and **Node.js + Express.js + JSON file persistence** on the backend.

## Features

- **Authentication & RBAC**: JWT authentication with `bcryptjs` password hashing and backend role-based authorization (`admin`, `teacher`, `student`).
- **Role-Based Dashboards**:
  - **Admin Dashboard**: University KPIs, 5 dynamic Recharts visualizations (Students by Department, Students by Semester, Enrollment Trends, Gender Distribution, Enrollment Status), and Recent System Activity.
  - **Teacher Dashboard**: Student KPIs, 4 dynamic charts (Semester, Department, Attendance Distribution, Academic Performance), and recently updated students.
  - **Student Dashboard**: Read-only personal profile, GPA & Marks charts, Attendance donut chart, and anonymous department benchmarks.
- **Student Management**: Full CRUD (delete restricted to Admin), search by name/ID/email, filter by department/semester/status, sorting, pagination, and profile view.
- **Teacher Management (Admin Only)**: Full CRUD, search, filtering, and profile inspection.
- **Reports & CSV Export**: Departmental GPA/attendance breakdown with CSV export.
- **Local JSON Persistence**: All data persists in `backend/data/*.json` across server restarts and browser refreshes.

## Project Structure

```
student_management/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── data/              # users.json, students.json, teachers.json, departments.json, activity.json
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── hooks/
    │   ├── layouts/
    │   ├── pages/
    │   ├── services/
    │   ├── utils/
    │   ├── App.jsx
    │   └── main.jsx
    ├── package.json
    └── vite.config.js
```

## Local Setup & Execution

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

The Express API runs on `http://localhost:5000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The React app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

## Development Demo Accounts

| Role    | Email               | Password      |
| ------- | ------------------- | ------------- |
| Admin   | `admin@sms.local`   | `Admin@123`   |
| Teacher | `teacher@sms.local` | `Teacher@123` |
| Student | `student@sms.local` | `Student@123` |
