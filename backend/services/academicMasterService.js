const { readJson, writeJson } = require('../utils/fileDb');
const {
  validateDepartmentPayload,
  validateCoursePayload,
  validateSubjectPayload,
  validateSemesterPayload,
  validateBatchPayload,
} = require('../utils/validators');
const { AppError } = require('../middleware/errorMiddleware');
const { logActivity } = require('./activityService');

// ==================== DEPARTMENTS ====================

async function listDepartments(query = {}) {
  const [departments, students, teachers, courses] = await Promise.all([
    readJson('departments.json'),
    readJson('students.json'),
    readJson('teachers.json'),
    readJson('courses.json'),
  ]);

  let result = departments.map((d) => ({
    ...d,
    studentCount: students.filter((s) => s.department === d.name).length,
    teacherCount: teachers.filter((t) => t.department === d.name).length,
    courseCount: courses.filter((c) => c.department === d.name).length,
  }));

  if (query.status && query.status !== 'All') {
    result = result.filter((d) => d.status === query.status);
  }
  if (query.search) {
    const term = String(query.search).trim().toLowerCase();
    result = result.filter(
      (d) =>
        d.name.toLowerCase().includes(term) ||
        d.code.toLowerCase().includes(term) ||
        (d.head && d.head.toLowerCase().includes(term))
    );
  }

  return result;
}

async function createDepartment(payload, actor) {
  const errors = validateDepartmentPayload(payload, false);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const departments = await readJson('departments.json');
  const code = payload.code.trim().toUpperCase();
  const name = payload.name.trim();

  if (departments.some((d) => d.code.toUpperCase() === code || d.name.toLowerCase() === name.toLowerCase())) {
    throw new AppError(`Department "${name}" (${code}) already exists.`, 409);
  }

  const now = new Date().toISOString();
  const item = {
    id: `dept_${code.toLowerCase()}_${Date.now().toString(36)}`,
    departmentId: `DEPT-${code}`,
    code,
    name,
    description: payload.description ? payload.description.trim() : `${name} academic division.`,
    head: payload.head.trim(),
    status: payload.status || 'Active',
    createdAt: now,
    updatedAt: now,
  };

  departments.push(item);
  await writeJson('departments.json', departments);

  await logActivity({
    action: 'CREATED',
    entityType: 'department',
    entityId: item.departmentId,
    entityName: item.name,
    actor,
    details: `Created department ${item.name} (${item.code})`,
  });

  return item;
}

async function updateDepartment(id, payload, actor) {
  const errors = validateDepartmentPayload(payload, true);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const departments = await readJson('departments.json');
  const idx = departments.findIndex((d) => d.id === id || d.departmentId === id);
  if (idx === -1) throw new AppError('Department not found.', 404);

  const existing = departments[idx];
  const nextCode = payload.code !== undefined ? payload.code.trim().toUpperCase() : existing.code;
  const nextName = payload.name !== undefined ? payload.name.trim() : existing.name;

  if (
    departments.some(
      (d, i) => i !== idx && (d.code.toUpperCase() === nextCode || d.name.toLowerCase() === nextName.toLowerCase())
    )
  ) {
    throw new AppError(`Another department with code "${nextCode}" or name "${nextName}" already exists.`, 409);
  }

  const updated = {
    ...existing,
    departmentId: `DEPT-${nextCode}`,
    code: nextCode,
    name: nextName,
    description: payload.description !== undefined ? payload.description.trim() : existing.description,
    head: payload.head !== undefined ? payload.head.trim() : existing.head,
    status: payload.status !== undefined ? payload.status : existing.status,
    updatedAt: new Date().toISOString(),
  };

  departments[idx] = updated;
  await writeJson('departments.json', departments);

  await logActivity({
    action: 'UPDATED',
    entityType: 'department',
    entityId: updated.departmentId,
    entityName: updated.name,
    actor,
    details: `Updated department ${updated.name} (${updated.status})`,
  });

  return updated;
}

// ==================== COURSES ====================

async function listCourses(query = {}) {
  const [courses, students] = await Promise.all([
    readJson('courses.json'),
    readJson('students.json'),
  ]);

  let result = courses.map((c) => ({
    ...c,
    enrolledCount: students.filter((s) => s.course === c.name).length,
  }));

  if (query.department && query.department !== 'All') {
    result = result.filter((c) => c.department === query.department);
  }
  if (query.status && query.status !== 'All') {
    result = result.filter((c) => c.status === query.status);
  }
  if (query.search) {
    const term = String(query.search).trim().toLowerCase();
    result = result.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.code.toLowerCase().includes(term) ||
        c.department.toLowerCase().includes(term)
    );
  }

  return result;
}

async function createCourse(payload, actor) {
  const errors = validateCoursePayload(payload, false);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const courses = await readJson('courses.json');
  const code = payload.code.trim().toUpperCase();
  const name = payload.name.trim();

  if (courses.some((c) => c.code.toUpperCase() === code || c.name.toLowerCase() === name.toLowerCase())) {
    throw new AppError(`Course "${name}" (${code}) already exists.`, 409);
  }

  const now = new Date().toISOString();
  const item = {
    id: `crs_${code.toLowerCase()}_${Date.now().toString(36)}`,
    courseId: `CRS-${code}`,
    code,
    name,
    department: payload.department.trim(),
    durationYears: Number(payload.durationYears),
    totalSemesters: Number(payload.totalSemesters),
    courseType: payload.courseType || 'Undergraduate',
    description: payload.description ? payload.description.trim() : '',
    status: payload.status || 'Active',
    createdAt: now,
    updatedAt: now,
  };

  courses.push(item);
  await writeJson('courses.json', courses);

  await logActivity({
    action: 'CREATED',
    entityType: 'course',
    entityId: item.courseId,
    entityName: item.name,
    actor,
    details: `Created course ${item.name} (${item.code}) under ${item.department}`,
  });

  return item;
}

async function updateCourse(id, payload, actor) {
  const errors = validateCoursePayload(payload, true);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const courses = await readJson('courses.json');
  const idx = courses.findIndex((c) => c.id === id || c.courseId === id);
  if (idx === -1) throw new AppError('Course not found.', 404);

  const existing = courses[idx];
  const updated = {
    ...existing,
    code: payload.code !== undefined ? payload.code.trim().toUpperCase() : existing.code,
    name: payload.name !== undefined ? payload.name.trim() : existing.name,
    department: payload.department !== undefined ? payload.department.trim() : existing.department,
    durationYears: payload.durationYears !== undefined ? Number(payload.durationYears) : existing.durationYears,
    totalSemesters: payload.totalSemesters !== undefined ? Number(payload.totalSemesters) : existing.totalSemesters,
    courseType: payload.courseType !== undefined ? payload.courseType : existing.courseType,
    description: payload.description !== undefined ? payload.description.trim() : existing.description,
    status: payload.status !== undefined ? payload.status : existing.status,
    updatedAt: new Date().toISOString(),
  };

  courses[idx] = updated;
  await writeJson('courses.json', courses);

  await logActivity({
    action: 'UPDATED',
    entityType: 'course',
    entityId: updated.courseId,
    entityName: updated.name,
    actor,
    details: `Updated course ${updated.name} (${updated.code})`,
  });

  return updated;
}

// ==================== SUBJECTS ====================

async function listSubjects(query = {}) {
  let subjects = await readJson('subjects.json');

  if (query.department && query.department !== 'All') {
    subjects = subjects.filter((s) => s.department === query.department);
  }
  if (query.semester && query.semester !== 'All') {
    subjects = subjects.filter((s) => Number(s.semester) === Number(query.semester));
  }
  if (query.search) {
    const term = String(query.search).trim().toLowerCase();
    subjects = subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.code.toLowerCase().includes(term) ||
        (s.assignedTeacherName && s.assignedTeacherName.toLowerCase().includes(term))
    );
  }

  return subjects;
}

async function createSubject(payload, actor) {
  const errors = validateSubjectPayload(payload, false);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const [subjects, teachers] = await Promise.all([
    readJson('subjects.json'),
    readJson('teachers.json'),
  ]);

  const code = payload.code.trim().toUpperCase();
  if (subjects.some((s) => s.code.toUpperCase() === code)) {
    throw new AppError(`Subject code "${code}" already exists.`, 409);
  }

  const teacher = teachers.find((t) => t.teacherId === payload.assignedTeacherId);
  const now = new Date().toISOString();

  const item = {
    id: `sub_${code.toLowerCase()}_${Date.now().toString(36)}`,
    subjectId: `SUB-${code}`,
    code,
    name: payload.name.trim(),
    course: payload.course.trim(),
    department: payload.department.trim(),
    semester: Number(payload.semester),
    creditHours: Number(payload.creditHours),
    subjectType: payload.subjectType || 'Theory',
    assignedTeacherId: teacher ? teacher.teacherId : payload.assignedTeacherId || '',
    assignedTeacherName: teacher ? teacher.fullName : payload.assignedTeacherName || 'Unassigned',
    status: payload.status || 'Active',
    createdAt: now,
    updatedAt: now,
  };

  subjects.push(item);
  await writeJson('subjects.json', subjects);

  await logActivity({
    action: 'CREATED',
    entityType: 'subject',
    entityId: item.subjectId,
    entityName: item.name,
    actor,
    details: `Created subject ${item.name} (${item.code}) for Sem ${item.semester}`,
  });

  return item;
}

async function updateSubject(id, payload, actor) {
  const errors = validateSubjectPayload(payload, true);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const [subjects, teachers] = await Promise.all([
    readJson('subjects.json'),
    readJson('teachers.json'),
  ]);

  const idx = subjects.findIndex((s) => s.id === id || s.subjectId === id);
  if (idx === -1) throw new AppError('Subject not found.', 404);

  const existing = subjects[idx];
  const nextTeacherId =
    payload.assignedTeacherId !== undefined ? payload.assignedTeacherId : existing.assignedTeacherId;
  const teacher = teachers.find((t) => t.teacherId === nextTeacherId);

  const updated = {
    ...existing,
    code: payload.code !== undefined ? payload.code.trim().toUpperCase() : existing.code,
    name: payload.name !== undefined ? payload.name.trim() : existing.name,
    course: payload.course !== undefined ? payload.course.trim() : existing.course,
    department: payload.department !== undefined ? payload.department.trim() : existing.department,
    semester: payload.semester !== undefined ? Number(payload.semester) : existing.semester,
    creditHours: payload.creditHours !== undefined ? Number(payload.creditHours) : existing.creditHours,
    subjectType: payload.subjectType !== undefined ? payload.subjectType : existing.subjectType,
    assignedTeacherId: nextTeacherId,
    assignedTeacherName: teacher ? teacher.fullName : existing.assignedTeacherName,
    status: payload.status !== undefined ? payload.status : existing.status,
    updatedAt: new Date().toISOString(),
  };

  subjects[idx] = updated;
  await writeJson('subjects.json', subjects);

  await logActivity({
    action: 'UPDATED',
    entityType: 'subject',
    entityId: updated.subjectId,
    entityName: updated.name,
    actor,
    details: `Updated subject ${updated.name} (${updated.code})`,
  });

  return updated;
}

// ==================== SEMESTERS ====================

async function listSemesters() {
  const [semesters, students] = await Promise.all([
    readJson('semesters.json'),
    readJson('students.json'),
  ]);

  return semesters.map((sem) => ({
    ...sem,
    studentCount: students.filter((s) => Number(s.semester) === Number(sem.semesterNumber)).length,
  }));
}

async function createSemester(payload, actor) {
  const errors = validateSemesterPayload(payload, false);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const semesters = await readJson('semesters.json');
  const now = new Date().toISOString();
  const num = Number(payload.semesterNumber);

  const item = {
    id: `sem_${Date.now().toString(36)}`,
    semesterId: `SEM-${payload.academicYear.split('-')[0] || '2026'}-${num}`,
    name: payload.name.trim(),
    semesterNumber: num,
    academicYear: payload.academicYear.trim(),
    startDate: payload.startDate,
    endDate: payload.endDate,
    examStartDate: payload.examStartDate || '',
    examEndDate: payload.examEndDate || '',
    status: payload.status || 'Upcoming',
    createdAt: now,
    updatedAt: now,
  };

  semesters.push(item);
  await writeJson('semesters.json', semesters);

  await logActivity({
    action: 'CREATED',
    entityType: 'semester',
    entityId: item.semesterId,
    entityName: item.name,
    actor,
    details: `Created ${item.name} (${item.academicYear})`,
  });

  return item;
}

async function updateSemester(id, payload, actor) {
  const errors = validateSemesterPayload(payload, true);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const semesters = await readJson('semesters.json');
  const idx = semesters.findIndex((s) => s.id === id || s.semesterId === id);
  if (idx === -1) throw new AppError('Semester not found.', 404);

  const existing = semesters[idx];
  const updated = {
    ...existing,
    name: payload.name !== undefined ? payload.name.trim() : existing.name,
    semesterNumber:
      payload.semesterNumber !== undefined ? Number(payload.semesterNumber) : existing.semesterNumber,
    academicYear: payload.academicYear !== undefined ? payload.academicYear.trim() : existing.academicYear,
    startDate: payload.startDate !== undefined ? payload.startDate : existing.startDate,
    endDate: payload.endDate !== undefined ? payload.endDate : existing.endDate,
    examStartDate: payload.examStartDate !== undefined ? payload.examStartDate : existing.examStartDate,
    examEndDate: payload.examEndDate !== undefined ? payload.examEndDate : existing.examEndDate,
    status: payload.status !== undefined ? payload.status : existing.status,
    updatedAt: new Date().toISOString(),
  };

  semesters[idx] = updated;
  await writeJson('semesters.json', semesters);

  await logActivity({
    action: 'UPDATED',
    entityType: 'semester',
    entityId: updated.semesterId,
    entityName: updated.name,
    actor,
    details: `Updated ${updated.name} (status: ${updated.status})`,
  });

  return updated;
}

// ==================== BATCHES & SECTIONS ====================

async function listBatches(query = {}) {
  const [batches, students] = await Promise.all([
    readJson('batches.json'),
    readJson('students.json'),
  ]);

  let result = batches.map((b) => ({
    ...b,
    studentCount: students.filter(
      (s) =>
        s.department === b.department &&
        (s.batchId === b.batchId ||
          (s.admissionDate && new Date(s.admissionDate).getFullYear() === Number(b.admissionYear)))
    ).length,
  }));

  if (query.department && query.department !== 'All') {
    result = result.filter((b) => b.department === query.department);
  }

  return result;
}

async function createBatch(payload, actor) {
  const errors = validateBatchPayload(payload, false);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const batches = await readJson('batches.json');
  const now = new Date().toISOString();
  const yr = Number(payload.admissionYear);

  const item = {
    id: `bat_${Date.now().toString(36)}`,
    batchId: `BAT-${yr}-${batches.length + 1}`,
    name: payload.name.trim(),
    admissionYear: yr,
    department: payload.department.trim(),
    course: payload.course.trim(),
    sections: Array.isArray(payload.sections) ? payload.sections : [],
    status: payload.status || 'Active',
    createdAt: now,
    updatedAt: now,
  };

  batches.push(item);
  await writeJson('batches.json', batches);

  await logActivity({
    action: 'CREATED',
    entityType: 'batch',
    entityId: item.batchId,
    entityName: item.name,
    actor,
    details: `Created academic batch ${item.name} (${item.department})`,
  });

  return item;
}

async function updateBatch(id, payload, actor) {
  const errors = validateBatchPayload(payload, true);
  if (errors.length > 0) throw new AppError('Validation failed.', 400, errors);

  const batches = await readJson('batches.json');
  const idx = batches.findIndex((b) => b.id === id || b.batchId === id);
  if (idx === -1) throw new AppError('Batch not found.', 404);

  const existing = batches[idx];
  const updated = {
    ...existing,
    name: payload.name !== undefined ? payload.name.trim() : existing.name,
    admissionYear: payload.admissionYear !== undefined ? Number(payload.admissionYear) : existing.admissionYear,
    department: payload.department !== undefined ? payload.department.trim() : existing.department,
    course: payload.course !== undefined ? payload.course.trim() : existing.course,
    sections: Array.isArray(payload.sections) ? payload.sections : existing.sections,
    status: payload.status !== undefined ? payload.status : existing.status,
    updatedAt: new Date().toISOString(),
  };

  batches[idx] = updated;
  await writeJson('batches.json', batches);

  await logActivity({
    action: 'UPDATED',
    entityType: 'batch',
    entityId: updated.batchId,
    entityName: updated.name,
    actor,
    details: `Updated batch ${updated.name}`,
  });

  return updated;
}

module.exports = {
  listDepartments,
  createDepartment,
  updateDepartment,
  listCourses,
  createCourse,
  updateCourse,
  listSubjects,
  createSubject,
  updateSubject,
  listSemesters,
  createSemester,
  updateSemester,
  listBatches,
  createBatch,
  updateBatch,
};
