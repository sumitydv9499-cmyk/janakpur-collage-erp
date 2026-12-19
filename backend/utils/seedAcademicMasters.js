const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

function readJsonSafe(filename, fallback = []) {
  const filePath = path.join(dataDir, filename);
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJsonSafe(filename, data) {
  const filePath = path.join(dataDir, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// 1. Upgrade departments.json non-destructively
const existingDepts = readJsonSafe('departments.json', []);
const deptDescriptions = {
  CSE: 'Focuses on algorithms, distributed computing, AI, and software engineering.',
  IT: 'Focuses on enterprise systems, cloud infrastructure, and cybersecurity.',
  ECE: 'Focuses on VLSI design, embedded systems, and signal processing.',
  ME: 'Focuses on thermodynamics, robotics, CAD/CAM, and manufacturing.',
  CE: 'Focuses on structural engineering, geotechnics, and sustainable infrastructure.',
};
const now = new Date().toISOString();
const upgradedDepts = existingDepts.map((d, idx) => ({
  id: d.id,
  departmentId: d.departmentId || `DEPT-${d.code || idx + 1}`,
  code: d.code,
  name: d.name,
  description: d.description || deptDescriptions[d.code] || `${d.name} academic division.`,
  head: d.head,
  status: d.status || 'Active',
  createdAt: d.createdAt || '2024-01-10T09:00:00.000Z',
  updatedAt: d.updatedAt || now,
}));
writeJsonSafe('departments.json', upgradedDepts);

// 2. Seed courses.json if empty
if (readJsonSafe('courses.json', []).length === 0) {
  const courses = [
    {
      id: 'crs_cse_btech',
      courseId: 'CRS-101',
      code: 'BTCSE',
      name: 'B.Tech Computer Science',
      department: 'Computer Science and Engineering',
      durationYears: 4,
      totalSemesters: 8,
      courseType: 'Undergraduate',
      description: '4-year undergraduate engineering program in Computer Science.',
      status: 'Active',
      createdAt: '2024-01-10T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'crs_it_btech',
      courseId: 'CRS-102',
      code: 'BTIT',
      name: 'B.Tech Information Technology',
      department: 'Information Technology',
      durationYears: 4,
      totalSemesters: 8,
      courseType: 'Undergraduate',
      description: '4-year undergraduate program in Information Technology and Cloud Systems.',
      status: 'Active',
      createdAt: '2024-01-10T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'crs_ece_btech',
      courseId: 'CRS-103',
      code: 'BTECE',
      name: 'B.Tech Electronics & Comm.',
      department: 'Electronics and Communication',
      durationYears: 4,
      totalSemesters: 8,
      courseType: 'Undergraduate',
      description: '4-year undergraduate program in Electronics and Communication.',
      status: 'Active',
      createdAt: '2024-01-10T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'crs_me_btech',
      courseId: 'CRS-104',
      code: 'BTME',
      name: 'B.Tech Mechanical Engineering',
      department: 'Mechanical Engineering',
      durationYears: 4,
      totalSemesters: 8,
      courseType: 'Undergraduate',
      description: '4-year undergraduate program in Mechanical Engineering and Robotics.',
      status: 'Active',
      createdAt: '2024-01-10T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'crs_ce_btech',
      courseId: 'CRS-105',
      code: 'BTCE',
      name: 'B.Tech Civil Engineering',
      department: 'Civil Engineering',
      durationYears: 4,
      totalSemesters: 8,
      courseType: 'Undergraduate',
      description: '4-year undergraduate program in Civil and Structural Engineering.',
      status: 'Active',
      createdAt: '2024-01-10T09:00:00.000Z',
      updatedAt: now,
    },
  ];
  writeJsonSafe('courses.json', courses);
}

// 3. Seed subjects.json if empty
if (readJsonSafe('subjects.json', []).length === 0) {
  const subjects = [
    {
      id: 'sub_cs501',
      subjectId: 'SUB-CS501',
      code: 'CS501',
      name: 'Distributed Systems',
      course: 'B.Tech Computer Science',
      department: 'Computer Science and Engineering',
      semester: 5,
      creditHours: 4,
      subjectType: 'Theory',
      assignedTeacherId: 'TCH1001',
      assignedTeacherName: 'Dr. Eleanor Vance',
      status: 'Active',
      createdAt: '2024-01-15T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'sub_cs502',
      subjectId: 'SUB-CS502',
      code: 'CS502',
      name: 'Algorithms & Complexity Lab',
      course: 'B.Tech Computer Science',
      department: 'Computer Science and Engineering',
      semester: 5,
      creditHours: 2,
      subjectType: 'Practical',
      assignedTeacherId: 'TCH1001',
      assignedTeacherName: 'Dr. Eleanor Vance',
      status: 'Active',
      createdAt: '2024-01-15T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'sub_it501',
      subjectId: 'SUB-IT501',
      code: 'IT501',
      name: 'Cloud Architecture & Security',
      course: 'B.Tech Information Technology',
      department: 'Information Technology',
      semester: 5,
      creditHours: 4,
      subjectType: 'Theory + Practical',
      assignedTeacherId: 'TCH1002',
      assignedTeacherName: 'Dr. Marcus Chen',
      status: 'Active',
      createdAt: '2024-01-15T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'sub_ec501',
      subjectId: 'SUB-EC501',
      code: 'EC501',
      name: 'VLSI & Embedded Systems',
      course: 'B.Tech Electronics & Comm.',
      department: 'Electronics and Communication',
      semester: 5,
      creditHours: 4,
      subjectType: 'Theory + Practical',
      assignedTeacherId: 'TCH1003',
      assignedTeacherName: 'Dr. Priya Nair',
      status: 'Active',
      createdAt: '2024-01-15T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'sub_me501',
      subjectId: 'SUB-ME501',
      code: 'ME501',
      name: 'Thermodynamics & Robotics',
      course: 'B.Tech Mechanical Engineering',
      department: 'Mechanical Engineering',
      semester: 5,
      creditHours: 4,
      subjectType: 'Theory',
      assignedTeacherId: 'TCH1004',
      assignedTeacherName: 'Prof. Robert Sterling',
      status: 'Active',
      createdAt: '2024-01-15T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'sub_ce501',
      subjectId: 'SUB-CE501',
      code: 'CE501',
      name: 'Structural Mechanics',
      course: 'B.Tech Civil Engineering',
      department: 'Civil Engineering',
      semester: 5,
      creditHours: 4,
      subjectType: 'Theory',
      assignedTeacherId: 'TCH1005',
      assignedTeacherName: 'Dr. Sofia Alvarez',
      status: 'Active',
      createdAt: '2024-01-15T09:00:00.000Z',
      updatedAt: now,
    },
  ];
  writeJsonSafe('subjects.json', subjects);
}

// 4. Seed semesters.json if empty
if (readJsonSafe('semesters.json', []).length === 0) {
  const semesters = [
    {
      id: 'sem_fall_2026_1',
      semesterId: 'SEM-2026-1',
      name: 'Semester 1 (Fall 2026)',
      semesterNumber: 1,
      academicYear: '2026-2027',
      startDate: '2026-08-10',
      endDate: '2026-12-20',
      examStartDate: '2026-12-05',
      examEndDate: '2026-12-18',
      status: 'Active',
      createdAt: '2026-07-01T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'sem_fall_2026_3',
      semesterId: 'SEM-2026-3',
      name: 'Semester 3 (Fall 2026)',
      semesterNumber: 3,
      academicYear: '2026-2027',
      startDate: '2026-08-10',
      endDate: '2026-12-20',
      examStartDate: '2026-12-05',
      examEndDate: '2026-12-18',
      status: 'Active',
      createdAt: '2026-07-01T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'sem_fall_2026_5',
      semesterId: 'SEM-2026-5',
      name: 'Semester 5 (Fall 2026)',
      semesterNumber: 5,
      academicYear: '2026-2027',
      startDate: '2026-08-10',
      endDate: '2026-12-20',
      examStartDate: '2026-12-05',
      examEndDate: '2026-12-18',
      status: 'Active',
      createdAt: '2026-07-01T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'sem_spring_2027_6',
      semesterId: 'SEM-2027-6',
      name: 'Semester 6 (Spring 2027)',
      semesterNumber: 6,
      academicYear: '2026-2027',
      startDate: '2027-01-12',
      endDate: '2027-05-25',
      examStartDate: '2027-05-10',
      examEndDate: '2027-05-22',
      status: 'Upcoming',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedAt: now,
    },
  ];
  writeJsonSafe('semesters.json', semesters);
}

// 5. Seed batches.json if empty
if (readJsonSafe('batches.json', []).length === 0) {
  const batches = [
    {
      id: 'bat_cse_2024',
      batchId: 'BAT-CSE-2024',
      name: 'CSE Batch 2024–2028',
      admissionYear: 2024,
      department: 'Computer Science and Engineering',
      course: 'B.Tech Computer Science',
      sections: [
        {
          name: 'Section A',
          classroom: 'Block A - Room 301',
          classTeacherId: 'TCH1001',
          classTeacherName: 'Dr. Eleanor Vance',
          capacity: 60,
        },
        {
          name: 'Section B',
          classroom: 'Block A - Room 302',
          classTeacherId: 'TCH1001',
          classTeacherName: 'Dr. Eleanor Vance',
          capacity: 60,
        },
      ],
      status: 'Active',
      createdAt: '2024-08-01T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'bat_it_2024',
      batchId: 'BAT-IT-2024',
      name: 'IT Batch 2024–2028',
      admissionYear: 2024,
      department: 'Information Technology',
      course: 'B.Tech Information Technology',
      sections: [
        {
          name: 'Section A',
          classroom: 'Block B - Room 204',
          classTeacherId: 'TCH1002',
          classTeacherName: 'Dr. Marcus Chen',
          capacity: 60,
        },
      ],
      status: 'Active',
      createdAt: '2024-08-01T09:00:00.000Z',
      updatedAt: now,
    },
  ];
  writeJsonSafe('batches.json', batches);
}

console.log('Academic Master seed complete!');
