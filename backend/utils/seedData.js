const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

const departments = [
  { id: 'dept_cse', code: 'CSE', name: 'Computer Science and Engineering', head: 'Dr. Eleanor Vance' },
  { id: 'dept_it', code: 'IT', name: 'Information Technology', head: 'Dr. Marcus Chen' },
  { id: 'dept_ece', code: 'ECE', name: 'Electronics and Communication', head: 'Dr. Priya Nair' },
  { id: 'dept_me', code: 'ME', name: 'Mechanical Engineering', head: 'Dr. Robert Sterling' },
  { id: 'dept_ce', code: 'CE', name: 'Civil Engineering', head: 'Dr. Sofia Alvarez' },
];

const teachers = [
  {
    id: 'tch_1001',
    teacherId: 'TCH1001',
    fullName: 'Dr. Eleanor Vance',
    email: 'teacher@sms.local',
    phoneNumber: '+1 (555) 210-4401',
    gender: 'Female',
    department: 'Computer Science and Engineering',
    subject: 'Distributed Systems & Algorithms',
    qualification: 'Ph.D. in Computer Science',
    joiningDate: '2019-08-15',
    employmentStatus: 'Active',
    createdAt: '2024-01-10T09:00:00.000Z',
    updatedAt: '2026-01-15T10:30:00.000Z',
  },
  {
    id: 'tch_1002',
    teacherId: 'TCH1002',
    fullName: 'Dr. Marcus Chen',
    email: 'marcus.chen@sms.local',
    phoneNumber: '+1 (555) 210-4402',
    gender: 'Male',
    department: 'Information Technology',
    subject: 'Cloud Architecture & Security',
    qualification: 'Ph.D. in Information Systems',
    joiningDate: '2020-01-20',
    employmentStatus: 'Active',
    createdAt: '2024-01-10T09:05:00.000Z',
    updatedAt: '2026-01-18T11:00:00.000Z',
  },
  {
    id: 'tch_1003',
    teacherId: 'TCH1003',
    fullName: 'Dr. Priya Nair',
    email: 'priya.nair@sms.local',
    phoneNumber: '+1 (555) 210-4403',
    gender: 'Female',
    department: 'Electronics and Communication',
    subject: 'VLSI & Embedded Systems',
    qualification: 'Ph.D. in Electrical Engineering',
    joiningDate: '2018-07-01',
    employmentStatus: 'Active',
    createdAt: '2024-01-10T09:10:00.000Z',
    updatedAt: '2026-02-02T14:20:00.000Z',
  },
  {
    id: 'tch_1004',
    teacherId: 'TCH1004',
    fullName: 'Prof. Robert Sterling',
    email: 'robert.sterling@sms.local',
    phoneNumber: '+1 (555) 210-4404',
    gender: 'Male',
    department: 'Mechanical Engineering',
    subject: 'Thermodynamics & Robotics',
    qualification: 'M.Tech in Mechanical Design',
    joiningDate: '2021-03-11',
    employmentStatus: 'Active',
    createdAt: '2024-01-10T09:15:00.000Z',
    updatedAt: '2026-02-10T09:45:00.000Z',
  },
  {
    id: 'tch_1005',
    teacherId: 'TCH1005',
    fullName: 'Dr. Sofia Alvarez',
    email: 'sofia.alvarez@sms.local',
    phoneNumber: '+1 (555) 210-4405',
    gender: 'Female',
    department: 'Civil Engineering',
    subject: 'Structural Mechanics',
    qualification: 'Ph.D. in Civil Engineering',
    joiningDate: '2022-09-01',
    employmentStatus: 'On Leave',
    createdAt: '2024-01-10T09:20:00.000Z',
    updatedAt: '2026-03-01T16:00:00.000Z',
  },
];

const coursesByDept = {
  'Computer Science and Engineering': 'B.Tech Computer Science',
  'Information Technology': 'B.Tech Information Technology',
  'Electronics and Communication': 'B.Tech Electronics & Comm.',
  'Mechanical Engineering': 'B.Tech Mechanical Engineering',
  'Civil Engineering': 'B.Tech Civil Engineering',
};

const sampleStudents = [
  { name: 'Aarav Sharma', email: 'student@sms.local', gender: 'Male', dept: 'Computer Science and Engineering', sem: 5, gpa: 3.82, att: 94.5, status: 'Active', adm: '2024-08-12' },
  { name: 'Maya Lin', gender: 'Female', dept: 'Computer Science and Engineering', sem: 6, gpa: 3.91, att: 96.2, status: 'Active', adm: '2023-08-14' },
  { name: 'Liam OConnor', gender: 'Male', dept: 'Computer Science and Engineering', sem: 4, gpa: 3.45, att: 88.0, status: 'Active', adm: '2024-08-15' },
  { name: 'Zara Patel', gender: 'Female', dept: 'Computer Science and Engineering', sem: 3, gpa: 3.67, att: 91.5, status: 'Active', adm: '2025-08-10' },
  { name: 'Noah Kim', gender: 'Male', dept: 'Computer Science and Engineering', sem: 7, gpa: 3.12, att: 79.4, status: 'Active', adm: '2023-01-18' },
  { name: 'Chloe Dubois', gender: 'Female', dept: 'Computer Science and Engineering', sem: 2, gpa: 3.54, att: 90.0, status: 'Active', adm: '2025-08-12' },
  { name: 'Ethan Brooks', gender: 'Male', dept: 'Computer Science and Engineering', sem: 8, gpa: 3.76, att: 93.1, status: 'Graduated', adm: '2022-08-10' },
  { name: 'Ananya Verma', gender: 'Female', dept: 'Computer Science and Engineering', sem: 1, gpa: 3.60, att: 92.0, status: 'Active', adm: '2026-01-15' },

  { name: 'Lucas Fernandez', gender: 'Male', dept: 'Information Technology', sem: 5, gpa: 3.38, att: 85.4, status: 'Active', adm: '2024-08-14' },
  { name: 'Hannah Abbott', gender: 'Female', dept: 'Information Technology', sem: 6, gpa: 3.74, att: 93.8, status: 'Active', adm: '2023-08-16' },
  { name: 'Omar Hassan', gender: 'Male', dept: 'Information Technology', sem: 4, gpa: 2.88, att: 74.2, status: 'Active', adm: '2024-08-18' },
  { name: 'Isabella Rossi', gender: 'Female', dept: 'Information Technology', sem: 3, gpa: 3.59, att: 89.6, status: 'Active', adm: '2025-08-11' },
  { name: 'Devon Carter', gender: 'Non-binary', dept: 'Information Technology', sem: 7, gpa: 3.21, att: 81.0, status: 'Inactive', adm: '2023-01-20' },
  { name: 'Riya Kulkarni', gender: 'Female', dept: 'Information Technology', sem: 2, gpa: 3.85, att: 95.5, status: 'Active', adm: '2025-08-14' },
  { name: 'Julian Park', gender: 'Male', dept: 'Information Technology', sem: 8, gpa: 3.49, att: 87.3, status: 'Graduated', adm: '2022-08-12' },

  { name: 'Nadia Kowalski', gender: 'Female', dept: 'Electronics and Communication', sem: 5, gpa: 3.64, att: 91.2, status: 'Active', adm: '2024-08-11' },
  { name: 'Siddharth Rao', gender: 'Male', dept: 'Electronics and Communication', sem: 6, gpa: 3.29, att: 83.5, status: 'Active', adm: '2023-08-15' },
  { name: 'Emma Watson-Bell', gender: 'Female', dept: 'Electronics and Communication', sem: 4, gpa: 3.78, att: 94.0, status: 'Active', adm: '2024-08-19' },
  { name: 'Mateo Silva', gender: 'Male', dept: 'Electronics and Communication', sem: 3, gpa: 2.42, att: 58.5, status: 'Suspended', adm: '2025-08-09' },
  { name: 'Yuki Takahashi', gender: 'Female', dept: 'Electronics and Communication', sem: 7, gpa: 3.89, att: 97.1, status: 'Active', adm: '2023-01-16' },
  { name: 'Caleb Wright', gender: 'Male', dept: 'Electronics and Communication', sem: 1, gpa: 3.15, att: 84.0, status: 'Active', adm: '2026-01-18' },

  { name: 'Arjun Mehta', gender: 'Male', dept: 'Mechanical Engineering', sem: 5, gpa: 3.31, att: 86.2, status: 'Active', adm: '2024-08-13' },
  { name: 'Grace Miller', gender: 'Female', dept: 'Mechanical Engineering', sem: 6, gpa: 3.52, att: 88.9, status: 'Active', adm: '2023-08-17' },
  { name: 'Daniel Cho', gender: 'Male', dept: 'Mechanical Engineering', sem: 4, gpa: 2.75, att: 71.4, status: 'Active', adm: '2024-08-20' },
  { name: 'Fatima Al-Mansoor', gender: 'Female', dept: 'Mechanical Engineering', sem: 3, gpa: 3.68, att: 92.4, status: 'Active', adm: '2025-08-13' },
  { name: 'Samuel Adeyemi', gender: 'Male', dept: 'Mechanical Engineering', sem: 7, gpa: 3.05, att: 77.8, status: 'Inactive', adm: '2023-01-22' },
  { name: 'Elena Popov', gender: 'Female', dept: 'Mechanical Engineering', sem: 2, gpa: 3.44, att: 89.0, status: 'Active', adm: '2025-08-15' },

  { name: 'Victor Hugo', gender: 'Male', dept: 'Civil Engineering', sem: 5, gpa: 3.18, att: 82.6, status: 'Active', adm: '2024-08-16' },
  { name: 'Kira Lindqvist', gender: 'Female', dept: 'Civil Engineering', sem: 6, gpa: 3.71, att: 93.0, status: 'Active', adm: '2023-08-18' },
  { name: 'Rohan Deshmukh', gender: 'Male', dept: 'Civil Engineering', sem: 4, gpa: 2.95, att: 76.5, status: 'Active', adm: '2024-08-21' },
  { name: 'Amara Okafor', gender: 'Female', dept: 'Civil Engineering', sem: 3, gpa: 3.56, att: 90.3, status: 'Active', adm: '2025-08-12' },
  { name: 'Benjamin Hayes', gender: 'Male', dept: 'Civil Engineering', sem: 8, gpa: 3.40, att: 86.0, status: 'Graduated', adm: '2022-08-14' },
];

function buildAcademicHistory(sem, gpa) {
  const history = [];
  for (let i = 1; i <= sem; i += 1) {
    const offset = ((i % 3) - 1) * 0.11;
    const semGpa = Number(Math.max(1.8, Math.min(4.0, gpa + offset)).toFixed(2));
    history.push({
      semester: `Sem ${i}`,
      gpa: semGpa,
      marks: Math.round((semGpa / 4.0) * 100),
      credits: 20,
    });
  }
  return history;
}

const students = sampleStudents.map((s, idx) => {
  const num = String(idx + 1).padStart(3, '0');
  const studentId = `STU2024${num}`;
  const slug = s.name.toLowerCase().replace(/[^a-z]+/g, '.');
  const gender = s.gender === 'Non-binary' ? 'Other' : s.gender;
  const birthYear = 2002 + (idx % 5);
  const birthMonth = String((idx % 12) + 1).padStart(2, '0');
  const birthDay = String(((idx * 3) % 27) + 1).padStart(2, '0');
  const updatedDay = String((idx % 25) + 1).padStart(2, '0');

  return {
    id: `stu_${num}`,
    studentId,
    fullName: s.name,
    email: s.email || `${slug}@sms.local`,
    phoneNumber: `+1 (555) 301-${String(1000 + idx).padStart(4, '0')}`,
    gender,
    dateOfBirth: `${birthYear}-${birthMonth}-${birthDay}`,
    address: `${100 + idx * 7} University Ave, Apt ${idx + 1}, Springfield`,
    department: s.dept,
    course: coursesByDept[s.dept],
    semester: s.sem,
    admissionDate: s.adm,
    enrollmentStatus: s.status,
    attendancePercentage: s.att,
    gpa: s.gpa,
    profileImage: '',
    academicHistory: buildAcademicHistory(s.sem, s.gpa),
    createdAt: `${s.adm}T09:00:00.000Z`,
    updatedAt: `2026-11-${updatedDay}T12:00:00.000Z`,
  };
});

const users = [
  {
    id: 'usr_admin_1',
    username: 'admin',
    email: 'admin@sms.local',
    fullName: 'System Administrator',
    role: 'admin',
    passwordHash: bcrypt.hashSync('Admin@123', 10),
  },
  {
    id: 'usr_teacher_1',
    username: 'teacher',
    email: 'teacher@sms.local',
    fullName: 'Dr. Eleanor Vance',
    role: 'teacher',
    teacherId: 'TCH1001',
    passwordHash: bcrypt.hashSync('Teacher@123', 10),
  },
  {
    id: 'usr_student_1',
    username: 'student',
    email: 'student@sms.local',
    fullName: 'Aarav Sharma',
    role: 'student',
    studentId: 'STU2024001',
    passwordHash: bcrypt.hashSync('Student@123', 10),
  },
];

const activity = [
  {
    id: 'act_seed_1',
    action: 'CREATED',
    entityType: 'student',
    entityId: 'STU2024008',
    entityName: 'Ananya Verma',
    actorName: 'System Administrator',
    actorRole: 'admin',
    details: 'Enrolled Ananya Verma (STU2024008) in Computer Science and Engineering',
    timestamp: '2026-12-16T10:15:00.000Z',
  },
  {
    id: 'act_seed_2',
    action: 'UPDATED',
    entityType: 'student',
    entityId: 'STU2024001',
    entityName: 'Aarav Sharma',
    actorName: 'Dr. Eleanor Vance',
    actorRole: 'teacher',
    details: 'Updated academic record for Aarav Sharma (STU2024001)',
    timestamp: '2026-12-15T14:40:00.000Z',
  },
  {
    id: 'act_seed_3',
    action: 'UPDATED',
    entityType: 'teacher',
    entityId: 'TCH1005',
    entityName: 'Dr. Sofia Alvarez',
    actorName: 'System Administrator',
    actorRole: 'admin',
    details: 'Updated faculty status for Dr. Sofia Alvarez (TCH1005)',
    timestamp: '2026-12-14T09:20:00.000Z',
  },
  {
    id: 'act_seed_4',
    action: 'CREATED',
    entityType: 'student',
    entityId: 'STU2024021',
    entityName: 'Caleb Wright',
    actorName: 'Dr. Eleanor Vance',
    actorRole: 'teacher',
    details: 'Enrolled Caleb Wright (STU2024021) in Electronics and Communication',
    timestamp: '2026-12-13T11:05:00.000Z',
  },
];

fs.writeFileSync(path.join(dataDir, 'departments.json'), JSON.stringify(departments, null, 2));
fs.writeFileSync(path.join(dataDir, 'teachers.json'), JSON.stringify(teachers, null, 2));
fs.writeFileSync(path.join(dataDir, 'students.json'), JSON.stringify(students, null, 2));
fs.writeFileSync(path.join(dataDir, 'users.json'), JSON.stringify(users, null, 2));
fs.writeFileSync(path.join(dataDir, 'activity.json'), JSON.stringify(activity, null, 2));

console.log('Seeded departments:', departments.length);
console.log('Seeded teachers:', teachers.length);
console.log('Seeded students:', students.length);
console.log('Seeded users:', users.length);
console.log('Seeded activity:', activity.length);
