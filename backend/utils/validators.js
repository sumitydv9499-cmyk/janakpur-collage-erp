const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function validateStudentPayload(payload, isUpdate = false) {
  const errors = [];

  if (!isUpdate || payload.studentId !== undefined) {
    if (!isNonEmptyString(payload.studentId)) {
      errors.push('Student ID is required.');
    }
  }
  if (!isUpdate || payload.fullName !== undefined) {
    if (!isNonEmptyString(payload.fullName) || payload.fullName.trim().length < 2) {
      errors.push('Full Name must be at least 2 characters.');
    }
  }
  if (!isUpdate || payload.email !== undefined) {
    if (!isNonEmptyString(payload.email) || !EMAIL_REGEX.test(payload.email.trim())) {
      errors.push('A valid Email address is required.');
    }
  }
  if (!isUpdate || payload.phoneNumber !== undefined) {
    if (!isNonEmptyString(payload.phoneNumber) || !PHONE_REGEX.test(payload.phoneNumber.trim())) {
      errors.push('A valid Phone Number is required.');
    }
  }
  if (!isUpdate || payload.gender !== undefined) {
    const allowedGenders = ['Male', 'Female', 'Other'];
    if (!allowedGenders.includes(payload.gender)) {
      errors.push('Gender must be Male, Female, or Other.');
    }
  }
  if (!isUpdate || payload.dateOfBirth !== undefined) {
    if (!isNonEmptyString(payload.dateOfBirth) || Number.isNaN(Date.parse(payload.dateOfBirth))) {
      errors.push('A valid Date of Birth is required.');
    }
  }
  if (!isUpdate || payload.address !== undefined) {
    if (!isNonEmptyString(payload.address)) {
      errors.push('Address is required.');
    }
  }
  if (!isUpdate || payload.department !== undefined) {
    if (!isNonEmptyString(payload.department)) {
      errors.push('Department is required.');
    }
  }
  if (!isUpdate || payload.course !== undefined) {
    if (!isNonEmptyString(payload.course)) {
      errors.push('Course is required.');
    }
  }
  if (!isUpdate || payload.semester !== undefined) {
    const sem = Number(payload.semester);
    if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
      errors.push('Semester must be an integer between 1 and 8.');
    }
  }
  if (!isUpdate || payload.admissionDate !== undefined) {
    if (!isNonEmptyString(payload.admissionDate) || Number.isNaN(Date.parse(payload.admissionDate))) {
      errors.push('A valid Admission Date is required.');
    }
  }
  if (!isUpdate || payload.enrollmentStatus !== undefined) {
    const allowedStatuses = ['Active', 'Inactive', 'Graduated', 'Suspended'];
    if (!allowedStatuses.includes(payload.enrollmentStatus)) {
      errors.push('Enrollment Status must be Active, Inactive, Graduated, or Suspended.');
    }
  }
  if (!isUpdate || payload.attendancePercentage !== undefined) {
    const att = Number(payload.attendancePercentage);
    if (Number.isNaN(att) || att < 0 || att > 100) {
      errors.push('Attendance Percentage must be between 0 and 100.');
    }
  }
  if (!isUpdate || payload.gpa !== undefined) {
    const gpa = Number(payload.gpa);
    if (Number.isNaN(gpa) || gpa < 0 || gpa > 4.0) {
      errors.push('GPA must be between 0.0 and 4.0.');
    }
  }
  if (payload.profileImage !== undefined && String(payload.profileImage).trim() !== '') {
    const img = String(payload.profileImage).trim();
    if (!/^https?:\/\/.+/i.test(img)) {
      errors.push('Profile Image must be a valid http:// or https:// URL.');
    }
  }

  return errors;
}

function validateTeacherPayload(payload, isUpdate = false) {
  const errors = [];

  if (!isUpdate || payload.teacherId !== undefined) {
    if (!isNonEmptyString(payload.teacherId)) {
      errors.push('Teacher ID is required.');
    }
  }
  if (!isUpdate || payload.fullName !== undefined) {
    if (!isNonEmptyString(payload.fullName) || payload.fullName.trim().length < 2) {
      errors.push('Full Name must be at least 2 characters.');
    }
  }
  if (!isUpdate || payload.email !== undefined) {
    if (!isNonEmptyString(payload.email) || !EMAIL_REGEX.test(payload.email.trim())) {
      errors.push('A valid Email address is required.');
    }
  }
  if (!isUpdate || payload.phoneNumber !== undefined) {
    if (!isNonEmptyString(payload.phoneNumber) || !PHONE_REGEX.test(payload.phoneNumber.trim())) {
      errors.push('A valid Phone Number is required.');
    }
  }
  if (!isUpdate || payload.gender !== undefined) {
    const allowedGenders = ['Male', 'Female', 'Other'];
    if (!allowedGenders.includes(payload.gender)) {
      errors.push('Gender must be Male, Female, or Other.');
    }
  }
  if (!isUpdate || payload.department !== undefined) {
    if (!isNonEmptyString(payload.department)) {
      errors.push('Department is required.');
    }
  }
  if (!isUpdate || payload.subject !== undefined) {
    if (!isNonEmptyString(payload.subject)) {
      errors.push('Subject is required.');
    }
  }
  if (!isUpdate || payload.qualification !== undefined) {
    if (!isNonEmptyString(payload.qualification)) {
      errors.push('Qualification is required.');
    }
  }
  if (!isUpdate || payload.joiningDate !== undefined) {
    if (!isNonEmptyString(payload.joiningDate) || Number.isNaN(Date.parse(payload.joiningDate))) {
      errors.push('A valid Joining Date is required.');
    }
  }
  if (!isUpdate || payload.employmentStatus !== undefined) {
    const allowedStatuses = ['Active', 'On Leave', 'Inactive'];
    if (!allowedStatuses.includes(payload.employmentStatus)) {
      errors.push('Employment Status must be Active, On Leave, or Inactive.');
    }
  }

  return errors;
}

function validateAttendancePayload(payload) {
  const errors = [];
  if (!isNonEmptyString(payload.date) || Number.isNaN(Date.parse(payload.date))) {
    errors.push('A valid Date is required.');
  }
  if (!isNonEmptyString(payload.department)) {
    errors.push('Department is required.');
  }
  const sem = Number(payload.semester);
  if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
    errors.push('Semester must be an integer between 1 and 8.');
  }
  if (!isNonEmptyString(payload.subject)) {
    errors.push('Subject is required.');
  }
  if (!Array.isArray(payload.records) || payload.records.length === 0) {
    errors.push('At least one student attendance record is required.');
  } else {
    const allowedStatuses = ['Present', 'Absent', 'Late'];
    for (const rec of payload.records) {
      if (!isNonEmptyString(rec.studentId) || !allowedStatuses.includes(rec.status)) {
        errors.push('Each attendance record must include a valid studentId and status (Present, Absent, or Late).');
        break;
      }
    }
  }
  return errors;
}

function validateTeacherAttendancePayload(payload) {
  const errors = [];
  if (!isNonEmptyString(payload.date) || Number.isNaN(Date.parse(payload.date))) {
    errors.push('A valid Date is required.');
  }
  if (!isNonEmptyString(payload.department)) {
    errors.push('Department is required.');
  }
  if (!Array.isArray(payload.records) || payload.records.length === 0) {
    errors.push('At least one teacher attendance record is required.');
  } else {
    const allowedStatuses = ['Present', 'Absent', 'Late', 'On Leave'];
    for (const rec of payload.records) {
      if (!isNonEmptyString(rec.teacherId) || !allowedStatuses.includes(rec.status)) {
        errors.push(
          'Each record must include a valid teacherId and status (Present, Absent, Late, or On Leave).'
        );
        break;
      }
    }
  }
  return errors;
}

function validateExamPayload(payload) {
  const errors = [];
  if (!isNonEmptyString(payload.examName)) {
    errors.push('Exam Name is required.');
  }
  const allowedTypes = ['Midterm', 'Final', 'Quiz', 'Practical'];
  if (!allowedTypes.includes(payload.examType)) {
    errors.push('Exam Type must be Midterm, Final, Quiz, or Practical.');
  }
  if (!isNonEmptyString(payload.subject)) {
    errors.push('Subject is required.');
  }
  if (!isNonEmptyString(payload.department)) {
    errors.push('Department is required.');
  }
  const sem = Number(payload.semester);
  if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
    errors.push('Semester must be an integer between 1 and 8.');
  }
  if (!isNonEmptyString(payload.examDate) || Number.isNaN(Date.parse(payload.examDate))) {
    errors.push('A valid Exam Date is required.');
  }
  const maxMarks = Number(payload.maxMarks);
  const passingMarks = Number(payload.passingMarks);
  if (Number.isNaN(maxMarks) || maxMarks <= 0 || maxMarks > 1000) {
    errors.push('Max Marks must be between 1 and 1000.');
  }
  if (Number.isNaN(passingMarks) || passingMarks < 0 || passingMarks > maxMarks) {
    errors.push('Passing Marks must be between 0 and Max Marks.');
  }
  if (!Array.isArray(payload.records) || payload.records.length === 0) {
    errors.push('At least one student marks record is required.');
  } else {
    for (const rec of payload.records) {
      const m = Number(rec.marksObtained);
      if (!isNonEmptyString(rec.studentId) || Number.isNaN(m) || m < 0 || m > maxMarks) {
        errors.push(`Each student mark must be between 0 and ${maxMarks}.`);
        break;
      }
    }
  }
  return errors;
}

function validateDepartmentPayload(payload, isUpdate = false) {
  const errors = [];
  if (!isUpdate || payload.code !== undefined) {
    if (!isNonEmptyString(payload.code)) errors.push('Department Code is required.');
  }
  if (!isUpdate || payload.name !== undefined) {
    if (!isNonEmptyString(payload.name)) errors.push('Department Name is required.');
  }
  if (!isUpdate || payload.head !== undefined) {
    if (!isNonEmptyString(payload.head)) errors.push('Head of Department is required.');
  }
  if (payload.status !== undefined && !['Active', 'Inactive'].includes(payload.status)) {
    errors.push('Status must be Active or Inactive.');
  }
  return errors;
}

function validateCoursePayload(payload, isUpdate = false) {
  const errors = [];
  if (!isUpdate || payload.code !== undefined) {
    if (!isNonEmptyString(payload.code)) errors.push('Course Code is required.');
  }
  if (!isUpdate || payload.name !== undefined) {
    if (!isNonEmptyString(payload.name)) errors.push('Course Name is required.');
  }
  if (!isUpdate || payload.department !== undefined) {
    if (!isNonEmptyString(payload.department)) errors.push('Department is required.');
  }
  if (!isUpdate || payload.durationYears !== undefined) {
    const dur = Number(payload.durationYears);
    if (Number.isNaN(dur) || dur < 1 || dur > 6) errors.push('Duration must be 1–6 years.');
  }
  if (!isUpdate || payload.totalSemesters !== undefined) {
    const sems = Number(payload.totalSemesters);
    if (!Number.isInteger(sems) || sems < 1 || sems > 12) {
      errors.push('Total Semesters must be 1–12.');
    }
  }
  if (payload.status !== undefined && !['Active', 'Inactive'].includes(payload.status)) {
    errors.push('Status must be Active or Inactive.');
  }
  return errors;
}

function validateSubjectPayload(payload, isUpdate = false) {
  const errors = [];
  if (!isUpdate || payload.code !== undefined) {
    if (!isNonEmptyString(payload.code)) errors.push('Subject Code is required.');
  }
  if (!isUpdate || payload.name !== undefined) {
    if (!isNonEmptyString(payload.name)) errors.push('Subject Name is required.');
  }
  if (!isUpdate || payload.course !== undefined) {
    if (!isNonEmptyString(payload.course)) errors.push('Course is required.');
  }
  if (!isUpdate || payload.department !== undefined) {
    if (!isNonEmptyString(payload.department)) errors.push('Department is required.');
  }
  if (!isUpdate || payload.semester !== undefined) {
    const sem = Number(payload.semester);
    if (!Number.isInteger(sem) || sem < 1 || sem > 12) errors.push('Semester must be 1–12.');
  }
  if (!isUpdate || payload.creditHours !== undefined) {
    const cr = Number(payload.creditHours);
    if (Number.isNaN(cr) || cr < 1 || cr > 10) errors.push('Credit Hours must be 1–10.');
  }
  if (
    payload.subjectType !== undefined &&
    !['Theory', 'Practical', 'Theory + Practical'].includes(payload.subjectType)
  ) {
    errors.push('Subject Type must be Theory, Practical, or Theory + Practical.');
  }
  return errors;
}

function validateSemesterPayload(payload, isUpdate = false) {
  const errors = [];
  if (!isUpdate || payload.name !== undefined) {
    if (!isNonEmptyString(payload.name)) errors.push('Semester Name is required.');
  }
  if (!isUpdate || payload.semesterNumber !== undefined) {
    const num = Number(payload.semesterNumber);
    if (!Number.isInteger(num) || num < 1 || num > 12) errors.push('Semester Number must be 1–12.');
  }
  if (!isUpdate || payload.academicYear !== undefined) {
    if (!isNonEmptyString(payload.academicYear)) errors.push('Academic Year is required.');
  }
  if (!isUpdate || payload.startDate !== undefined) {
    if (!isNonEmptyString(payload.startDate) || Number.isNaN(Date.parse(payload.startDate))) {
      errors.push('Valid Start Date is required.');
    }
  }
  if (!isUpdate || payload.endDate !== undefined) {
    if (!isNonEmptyString(payload.endDate) || Number.isNaN(Date.parse(payload.endDate))) {
      errors.push('Valid End Date is required.');
    }
  }
  if (payload.status !== undefined && !['Upcoming', 'Active', 'Closed'].includes(payload.status)) {
    errors.push('Status must be Upcoming, Active, or Closed.');
  }
  return errors;
}

function validateBatchPayload(payload, isUpdate = false) {
  const errors = [];
  if (!isUpdate || payload.name !== undefined) {
    if (!isNonEmptyString(payload.name)) errors.push('Batch Name is required.');
  }
  if (!isUpdate || payload.admissionYear !== undefined) {
    const yr = Number(payload.admissionYear);
    if (!Number.isInteger(yr) || yr < 2000 || yr > 2100) {
      errors.push('Admission Year must be between 2000 and 2100.');
    }
  }
  if (!isUpdate || payload.department !== undefined) {
    if (!isNonEmptyString(payload.department)) errors.push('Department is required.');
  }
  if (!isUpdate || payload.course !== undefined) {
    if (!isNonEmptyString(payload.course)) errors.push('Course is required.');
  }
  return errors;
}

function validateNoticePayload(payload, isUpdate = false) {
  const errors = [];
  if (!isUpdate || payload.title !== undefined) {
    if (!isNonEmptyString(payload.title) || payload.title.trim().length < 3) {
      errors.push('Notice title must be at least 3 characters.');
    }
  }
  if (!isUpdate || payload.content !== undefined) {
    if (!isNonEmptyString(payload.content) || payload.content.trim().length < 5) {
      errors.push('Notice content must be at least 5 characters.');
    }
  }
  if (
    payload.category !== undefined &&
    !['General', 'Examination', 'Academic', 'Holiday', 'Event'].includes(payload.category)
  ) {
    errors.push('Category must be General, Examination, Academic, Holiday, or Event.');
  }
  if (
    payload.priority !== undefined &&
    !['Normal', 'Important', 'Urgent'].includes(payload.priority)
  ) {
    errors.push('Priority must be Normal, Important, or Urgent.');
  }
  if (
    payload.targetRole !== undefined &&
    !['All', 'teacher', 'student'].includes(payload.targetRole)
  ) {
    errors.push('Target audience must be All, teacher, or student.');
  }
  return errors;
}

module.exports = {
  validateStudentPayload,
  validateTeacherPayload,
  validateAttendancePayload,
  validateTeacherAttendancePayload,
  validateExamPayload,
  validateDepartmentPayload,
  validateCoursePayload,
  validateSubjectPayload,
  validateSemesterPayload,
  validateBatchPayload,
  validateNoticePayload,
};
