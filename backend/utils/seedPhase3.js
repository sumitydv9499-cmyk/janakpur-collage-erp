const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

function seedIfEmpty(filename, data) {
  const p = path.join(dataDir, filename);
  if (fs.existsSync(p) && JSON.parse(fs.readFileSync(p, 'utf-8')).length > 0) return;
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

seedIfEmpty('enrollments.json', [
  {
    id: 'enr_seed_1',
    studentId: 'STU2024001',
    studentName: 'Aarav Sharma',
    course: 'B.Tech Computer Science',
    department: 'Computer Science and Engineering',
    semester: 5,
    academicYear: '2026-2027',
    batch: 'CSE Batch 2024–2028',
    section: 'Section A',
    status: 'Enrolled',
    enrolledAt: '2026-08-10T09:00:00.000Z',
  },
]);

seedIfEmpty('mentor_assignments.json', [
  {
    id: 'mnt_seed_1',
    teacherId: 'TCH1001',
    teacherName: 'Dr. Eleanor Vance',
    teacherEmail: 'teacher@sms.local',
    studentId: 'STU2024001',
    studentName: 'Aarav Sharma',
    department: 'Computer Science and Engineering',
    notes: 'Academic advisor for Fall 2026.',
    assignedAt: '2026-08-12T10:00:00.000Z',
  },
]);

seedIfEmpty('timetable.json', [
  {
    id: 'tt_seed_1',
    dayOfWeek: 'Monday',
    period: 1,
    startTime: '09:00',
    endTime: '10:00',
    classroom: 'Block A - Room 301',
    subjectName: 'Distributed Systems',
    teacherId: 'TCH1001',
    teacherName: 'Dr. Eleanor Vance',
    department: 'Computer Science and Engineering',
    semester: 5,
    section: 'Section A',
    published: true,
    createdAt: '2026-08-05T09:00:00.000Z',
  },
  {
    id: 'tt_seed_2',
    dayOfWeek: 'Wednesday',
    period: 2,
    startTime: '10:15',
    endTime: '11:15',
    classroom: 'Block A - Lab 2',
    subjectName: 'Algorithms & Complexity Lab',
    teacherId: 'TCH1001',
    teacherName: 'Dr. Eleanor Vance',
    department: 'Computer Science and Engineering',
    semester: 5,
    section: 'Section A',
    published: true,
    createdAt: '2026-08-05T09:05:00.000Z',
  },
]);

seedIfEmpty('fee_structures.json', [
  {
    id: 'fee_seed_1',
    course: 'B.Tech Computer Science',
    semester: 5,
    title: 'Semester 5 Tuition & Lab Fee',
    amount: 2450,
    dueDate: '2026-12-30',
    createdAt: '2026-08-01T09:00:00.000Z',
  },
]);

seedIfEmpty('student_fees.json', [
  {
    id: 'sfee_seed_1',
    studentId: 'STU2024001',
    studentName: 'Aarav Sharma',
    department: 'Computer Science and Engineering',
    feeStructureId: 'fee_seed_1',
    title: 'Semester 5 Tuition & Lab Fee',
    semester: 5,
    amountDue: 2450,
    amountPaid: 1450,
    dueDate: '2026-12-30',
    status: 'Partial',
    createdAt: '2026-08-10T09:00:00.000Z',
  },
]);

seedIfEmpty('payments.json', [
  {
    id: 'pay_seed_1',
    receiptNumber: 'RCP-849201',
    studentFeeId: 'sfee_seed_1',
    studentId: 'STU2024001',
    studentName: 'Aarav Sharma',
    title: 'Semester 5 Tuition & Lab Fee',
    amount: 1450,
    method: 'Bank Transfer',
    recordedBy: 'System Administrator',
    paidAt: '2026-08-15T11:30:00.000Z',
  },
]);

seedIfEmpty('calendar.json', [
  {
    id: 'cal_seed_1',
    title: 'Winter Break',
    eventType: 'Holiday',
    startDate: '2026-12-24',
    endDate: '2027-01-03',
    description: 'University closed for winter holidays.',
    createdBy: 'System Administrator',
    createdAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'cal_seed_2',
    title: 'Spring 2027 Semester Orientation',
    eventType: 'Event',
    startDate: '2027-01-12',
    endDate: '2027-01-12',
    description: 'Academic orientation and course registration.',
    createdBy: 'System Administrator',
    createdAt: '2026-11-01T09:00:00.000Z',
  },
]);

seedIfEmpty('approvals.json', [
  {
    id: 'apr_seed_1',
    studentId: 'STU2024001',
    requesterName: 'Aarav Sharma',
    requesterRole: 'student',
    requestType: 'Document Request',
    details: 'Requesting official Bonafide Certificate for internship application.',
    status: 'Pending',
    reviewedBy: null,
    remarks: '',
    createdAt: '2026-12-16T10:00:00.000Z',
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
]);

console.log('Phase 3 ERP seed complete!');
