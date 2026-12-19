/**
 * Non-destructive JSON -> PostgreSQL migration & seed script.
 * Usage (once PostgreSQL & @prisma/client are configured):
 *   npx prisma migrate dev --name init_university_erp
 *   node prisma/seed.js
 */
const fs = require('fs');
const path = require('path');

function readJson(filename) {
  const p = path.join(__dirname, '..', 'data', filename);
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

async function main() {
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();

  try {
    const departments = readJson('departments.json');
    for (const d of departments) {
      await prisma.department.upsert({
        where: { code: d.code },
        update: { name: d.name, head: d.head, description: d.description || null },
        create: {
          departmentId: d.departmentId || `DEPT-${d.code}`,
          code: d.code,
          name: d.name,
          description: d.description || null,
          head: d.head,
          status: d.status === 'Inactive' ? 'Inactive' : 'Active',
        },
      });
    }

    const deptMap = new Map(
      (await prisma.department.findMany()).map((d) => [d.name, d.id])
    );

    const courses = readJson('courses.json');
    for (const c of courses) {
      const departmentId = deptMap.get(c.department);
      if (!departmentId) continue;
      await prisma.course.upsert({
        where: { code: c.code },
        update: { name: c.name },
        create: {
          courseId: c.courseId || `CRS-${c.code}`,
          code: c.code,
          name: c.name,
          departmentId,
          durationYears: Number(c.durationYears) || 4,
          totalSemesters: Number(c.totalSemesters) || 8,
          courseType: c.courseType || 'Undergraduate',
          description: c.description || null,
        },
      });
    }

    const teachers = readJson('teachers.json');
    for (const t of teachers) {
      const departmentId = deptMap.get(t.department);
      if (!departmentId) continue;
      await prisma.teacher.upsert({
        where: { teacherId: t.teacherId },
        update: { fullName: t.fullName, email: t.email },
        create: {
          teacherId: t.teacherId,
          fullName: t.fullName,
          email: t.email,
          phoneNumber: t.phoneNumber,
          gender: t.gender,
          departmentId,
          subject: t.subject,
          qualification: t.qualification,
          joiningDate: new Date(t.joiningDate),
          employmentStatus: t.employmentStatus || 'Active',
        },
      });
    }

    const students = readJson('students.json');
    for (const s of students) {
      const departmentId = deptMap.get(s.department);
      if (!departmentId) continue;
      await prisma.student.upsert({
        where: { studentId: s.studentId },
        update: { fullName: s.fullName, gpa: Number(s.gpa) || 0 },
        create: {
          studentId: s.studentId,
          fullName: s.fullName,
          email: s.email,
          phoneNumber: s.phoneNumber,
          gender: s.gender,
          dateOfBirth: new Date(s.dateOfBirth),
          address: s.address,
          departmentId,
          course: s.course,
          semester: Number(s.semester) || 1,
          admissionDate: new Date(s.admissionDate),
          enrollmentStatus: s.enrollmentStatus || 'Active',
          attendancePercentage: Number(s.attendancePercentage) || 0,
          gpa: Number(s.gpa) || 0,
          profileImage: s.profileImage || null,
        },
      });
    }

    const users = readJson('users.json');
    for (const u of users) {
      await prisma.user.upsert({
        where: { email: u.email },
        update: { fullName: u.fullName, passwordHash: u.passwordHash },
        create: {
          username: u.username || u.email.split('@')[0],
          email: u.email,
          fullName: u.fullName,
          role: u.role,
          passwordHash: u.passwordHash,
          studentId: u.studentId || null,
          teacherId: u.teacherId || null,
        },
      });
    }

    console.log('PostgreSQL migration seed completed successfully.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
