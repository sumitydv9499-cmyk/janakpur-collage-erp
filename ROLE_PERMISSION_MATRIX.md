# Role-Based Access Control (RBAC) Matrix

All permissions are enforced on the backend via `authenticate` and `authorize(...roles)` middleware in `backend/middleware/authMiddleware.js` plus record-ownership checks in services.

| Module / Action | Admin | Teacher | Student |
| --- | --- | --- | --- |
| **Login / Logout / Change Password** | Yes | Yes | Yes |
| **Admin Set/Reset Student & Teacher Passwords** | Yes | No (`403`) | No (`403`) |
| **Admin Dashboard** | Yes | No (`403`) | No (`403`) |
| **Teacher Dashboard** | Yes | Yes | No (`403`) |
| **Student Dashboard** | No (`403`) | No (`403`) | Yes (Own only) |
| **Student CRUD** | Create, Read, Update, Delete | Create, Read, Update | Read Own (`403` on others/edits) |
| **Teacher CRUD** | Create, Read, Update, Delete | No (`403`) | No (`403`) |
| **Academic Masters** | Create, Read, Update | Read | Read |
| **Enrollments & Promotion** | Full | Read | No (`403`) |
| **Mentor Assignments** | Create, Read | Read Own Mentees | Read Own Mentor |
| **Timetable** | Create, Publish, Delete, Read | Read Published | Read Own Section |
| **Student Class Attendance** | Create, Read, Edit, Delete | Create, Read, Edit | Read Own (`/my`) |
| **Teacher Attendance** | Create, Read, Edit, Delete | No (`403`) | No (`403`) |
| **Exams & Marks** | Create, Review, Edit Anytime, Delete | Create, Read, Edit (<24h only) | Read Own (`/my`) |
| **LMS Materials & Assignments** | Upload, Create, Grade, Delete | Upload, Create, Grade | Download, Submit Own |
| **Fee Management** | Structures, Assign, Record Payment | No (`403`) | Read Own Invoices & Receipts |
| **News & Notices** | Create, Edit, Delete Any | Create, Edit/Delete Own | Read Targeted |
| **Academic Calendar** | Create, Read, Delete | Read | Read |
| **Approval Center** | Read All, Approve/Reject | Submit & Read | Submit & Read Own |
