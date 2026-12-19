const { readJson } = require('../utils/fileDb');
const { AppError } = require('../middleware/errorMiddleware');
const { getRecentActivities } = require('./activityService');

function buildDepartmentStats(students, departments) {
  const deptNames =
    departments.length > 0
      ? departments.map((d) => d.name)
      : [...new Set(students.map((s) => s.department))];

  return deptNames.map((deptName) => {
    const deptObj = departments.find((d) => d.name === deptName);
    const list = students.filter((s) => s.department === deptName);
    const count = list.length;
    const avgGpa =
      count > 0
        ? Number((list.reduce((sum, s) => sum + Number(s.gpa || 0), 0) / count).toFixed(2))
        : 0;
    const avgAttendance =
      count > 0
        ? Number(
            (
              list.reduce((sum, s) => sum + Number(s.attendancePercentage || 0), 0) / count
            ).toFixed(1)
          )
        : 0;

    return {
      department: deptName,
      shortName: deptObj?.code || deptName.split(' ').map((w) => w[0]).join('').toUpperCase(),
      count,
      avgGpa,
      avgAttendance,
    };
  });
}

function buildSemesterStats(students) {
  const buckets = Array.from({ length: 8 }, (_, idx) => ({
    semester: `Sem ${idx + 1}`,
    semesterNum: idx + 1,
    count: 0,
  }));

  students.forEach((s) => {
    const sem = Number(s.semester);
    if (sem >= 1 && sem <= 8) {
      buckets[sem - 1].count += 1;
    }
  });

  return buckets;
}

function buildEnrollmentTrends(students) {
  const map = new Map();
  students.forEach((s) => {
    if (!s.admissionDate) return;
    const date = new Date(s.admissionDate);
    if (Number.isNaN(date.getTime())) return;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const key = `${year}-${month}`;
    map.set(key, (map.get(key) || 0) + 1);
  });

  const sortedKeys = Array.from(map.keys()).sort();
  let cumulative = 0;
  return sortedKeys.map((key) => {
    const count = map.get(key);
    cumulative += count;
    const [y, m] = key.split('-');
    const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
    return {
      period: key,
      label,
      enrolled: count,
      cumulative,
    };
  });
}

function buildCountDistribution(items, field) {
  const counts = new Map();
  items.forEach((item) => {
    const val = item[field] || 'Unknown';
    counts.set(val, (counts.get(val) || 0) + 1);
  });
  return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
}

async function getAdminDashboard() {
  const [students, teachers, departments, recentActivity] = await Promise.all([
    readJson('students.json'),
    readJson('teachers.json'),
    readJson('departments.json'),
    getRecentActivities(10),
  ]);

  const totalStudents = students.length;
  const totalTeachers = teachers.length;
  const totalDepartments = departments.length;
  const activeStudents = students.filter((s) => s.enrollmentStatus === 'Active').length;
  const inactiveStudents = totalStudents - activeStudents;

  const averageGpa =
    totalStudents > 0
      ? Number(
          (students.reduce((sum, s) => sum + Number(s.gpa || 0), 0) / totalStudents).toFixed(2)
        )
      : 0;
  const averageAttendance =
    totalStudents > 0
      ? Number(
          (
            students.reduce((sum, s) => sum + Number(s.attendancePercentage || 0), 0) /
            totalStudents
          ).toFixed(1)
        )
      : 0;

  return {
    summary: {
      totalStudents,
      totalTeachers,
      totalDepartments,
      activeStudents,
      inactiveStudents,
      averageGpa,
      averageAttendance,
    },
    charts: {
      studentsByDepartment: buildDepartmentStats(students, departments),
      studentsBySemester: buildSemesterStats(students),
      enrollmentTrends: buildEnrollmentTrends(students),
      genderDistribution: buildCountDistribution(students, 'gender'),
      statusDistribution: buildCountDistribution(students, 'enrollmentStatus'),
    },
    recentActivity,
  };
}

async function getTeacherDashboard() {
  const [students, departments, recentActivity] = await Promise.all([
    readJson('students.json'),
    readJson('departments.json'),
    getRecentActivities(8, 'student'),
  ]);

  const totalStudents = students.length;
  const activeStudents = students.filter((s) => s.enrollmentStatus === 'Active').length;
  const averageAttendance =
    totalStudents > 0
      ? Number(
          (
            students.reduce((sum, s) => sum + Number(s.attendancePercentage || 0), 0) /
            totalStudents
          ).toFixed(1)
        )
      : 0;
  const averageGpa =
    totalStudents > 0
      ? Number(
          (students.reduce((sum, s) => sum + Number(s.gpa || 0), 0) / totalStudents).toFixed(2)
        )
      : 0;

  const attendanceDistribution = [
    { range: '90-100%', count: 0 },
    { range: '75-89%', count: 0 },
    { range: '60-74%', count: 0 },
    { range: '<60%', count: 0 },
  ];
  students.forEach((s) => {
    const att = Number(s.attendancePercentage || 0);
    if (att >= 90) attendanceDistribution[0].count += 1;
    else if (att >= 75) attendanceDistribution[1].count += 1;
    else if (att >= 60) attendanceDistribution[2].count += 1;
    else attendanceDistribution[3].count += 1;
  });

  const academicPerformance = [
    { tier: '3.5 - 4.0', label: 'Distinction', count: 0 },
    { tier: '3.0 - 3.49', label: 'Merit', count: 0 },
    { tier: '2.5 - 2.99', label: 'Pass', count: 0 },
    { tier: '< 2.5', label: 'Needs Support', count: 0 },
  ];
  students.forEach((s) => {
    const gpa = Number(s.gpa || 0);
    if (gpa >= 3.5) academicPerformance[0].count += 1;
    else if (gpa >= 3.0) academicPerformance[1].count += 1;
    else if (gpa >= 2.5) academicPerformance[2].count += 1;
    else academicPerformance[3].count += 1;
  });

  const recentStudents = [...students]
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
    .slice(0, 6);

  return {
    summary: {
      totalStudents,
      activeStudents,
      averageAttendance,
      averageGpa,
    },
    charts: {
      studentsBySemester: buildSemesterStats(students),
      studentsByDepartment: buildDepartmentStats(students, departments),
      attendanceDistribution,
      academicPerformance,
    },
    recentStudents,
    recentActivity,
  };
}

async function getStudentDashboard(currentUser) {
  const students = await readJson('students.json');
  const student = students.find(
    (s) =>
      s.studentId === currentUser.studentId ||
      s.email.toLowerCase() === currentUser.email.toLowerCase()
  );

  if (!student) {
    throw new AppError('Student profile not found for this account.', 404);
  }

  const academicHistory = Array.isArray(student.academicHistory) ? student.academicHistory : [];
  const attendancePct = Number(student.attendancePercentage || 0);
  const absentPct = Number(Math.max(0, 100 - attendancePct).toFixed(1));

  // Anonymous department benchmark (no other student's private info exposed)
  const deptPeers = students.filter((s) => s.department === student.department);
  const deptAvgGpa =
    deptPeers.length > 0
      ? Number(
          (deptPeers.reduce((sum, s) => sum + Number(s.gpa || 0), 0) / deptPeers.length).toFixed(2)
        )
      : Number(student.gpa);
  const deptAvgAttendance =
    deptPeers.length > 0
      ? Number(
          (
            deptPeers.reduce((sum, s) => sum + Number(s.attendancePercentage || 0), 0) /
            deptPeers.length
          ).toFixed(1)
        )
      : attendancePct;

  return {
    student,
    charts: {
      academicPerformance: academicHistory,
      semesterMarks: academicHistory.map((item) => ({
        semester: item.semester,
        marks: item.marks,
        gpa: item.gpa,
      })),
      attendanceOverview: [
        { name: 'Present', value: attendancePct },
        { name: 'Absent', value: absentPct },
      ],
      benchmark: {
        deptAvgGpa,
        deptAvgAttendance,
      },
    },
  };
}

module.exports = {
  getAdminDashboard,
  getTeacherDashboard,
  getStudentDashboard,
};
