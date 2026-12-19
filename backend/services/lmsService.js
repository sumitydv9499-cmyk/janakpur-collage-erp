const fs = require('fs');
const path = require('path');
const { readJson, writeJson } = require('../utils/fileDb');
const { AppError } = require('../middleware/errorMiddleware');
const { savePrivateFile, PRIVATE_UPLOADS_DIR } = require('../middleware/uploadMiddleware');
const { logActivity } = require('./activityService');

const MATERIALS_FILE = 'course_materials.json';
const ASSIGNMENTS_FILE = 'assignments.json';
const SUBMISSIONS_FILE = 'assignment_submissions.json';

async function getStudentProfile(user) {
  const students = await readJson('students.json');
  return students.find(
    (s) =>
      s.studentId === user.studentId ||
      s.email.toLowerCase() === user.email.toLowerCase()
  );
}

// ==================== COURSE MATERIALS ====================

async function listMaterials(query = {}, currentUser) {
  let items = await readJson(MATERIALS_FILE);

  if (currentUser.role === 'student') {
    const stu = await getStudentProfile(currentUser);
    if (stu) {
      items = items.filter(
        (m) =>
          m.department === stu.department &&
          Number(m.semester) === Number(stu.semester)
      );
    }
  }

  if (query.department && query.department !== 'All') {
    items = items.filter((m) => m.department === query.department);
  }
  if (query.semester && query.semester !== 'All') {
    items = items.filter((m) => Number(m.semester) === Number(query.semester));
  }

  items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return items;
}

async function createMaterial(payload, actor) {
  const { title, subject, department, semester, description = '', fileName, base64Data } = payload;
  if (!title || !subject || !department || !semester) {
    throw new AppError('Title, subject, department, and semester are required.', 400);
  }

  let fileMeta = null;
  if (fileName && base64Data) {
    fileMeta = await savePrivateFile({
      fileName,
      base64Data,
      folder: 'materials',
    });
  }

  const materials = await readJson(MATERIALS_FILE);
  const item = {
    id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: title.trim(),
    subject: subject.trim(),
    department: department.trim(),
    semester: Number(semester),
    description: description.trim(),
    fileName: fileMeta ? fileMeta.originalName : null,
    filePath: fileMeta ? fileMeta.relativePath : null,
    uploadedById: actor.id,
    uploadedByName: actor.fullName,
    createdAt: new Date().toISOString(),
  };

  materials.unshift(item);
  await writeJson(MATERIALS_FILE, materials);

  await logActivity({
    action: 'CREATED',
    entityType: 'course_material',
    entityId: item.id,
    entityName: item.title,
    actor,
    details: `Uploaded study material "${item.title}" for ${item.subject} (Sem ${item.semester})`,
  });

  return item;
}

async function getMaterialDownload(id) {
  const materials = await readJson(MATERIALS_FILE);
  const item = materials.find((m) => m.id === id);
  if (!item || !item.filePath) {
    throw new AppError('Attached file not found.', 404);
  }
  const absPath = path.join(PRIVATE_UPLOADS_DIR, item.filePath);
  if (!fs.existsSync(absPath)) {
    throw new AppError('File missing on disk.', 404);
  }
  return { absPath, fileName: item.fileName || path.basename(absPath) };
}

async function deleteMaterial(id, actor) {
  const materials = await readJson(MATERIALS_FILE);
  const idx = materials.findIndex((m) => m.id === id);
  if (idx === -1) throw new AppError('Material not found.', 404);

  if (actor.role === 'teacher' && materials[idx].uploadedById !== actor.id) {
    throw new AppError('Teachers can only delete materials they uploaded.', 403);
  }

  const [removed] = materials.splice(idx, 1);
  await writeJson(MATERIALS_FILE, materials);

  if (removed.filePath) {
    const absPath = path.join(PRIVATE_UPLOADS_DIR, removed.filePath);
    fs.promises.unlink(absPath).catch(() => {});
  }

  return removed;
}

// ==================== ASSIGNMENTS & SUBMISSIONS ====================

async function listAssignments(query = {}, currentUser) {
  let assignments = await readJson(ASSIGNMENTS_FILE);
  const submissions = await readJson(SUBMISSIONS_FILE);

  if (currentUser.role === 'student') {
    const stu = await getStudentProfile(currentUser);
    if (stu) {
      assignments = assignments.filter(
        (a) =>
          a.department === stu.department &&
          Number(a.semester) === Number(stu.semester)
      );
    }
    assignments = assignments.map((a) => {
      const sub = submissions.find(
        (s) => s.assignmentId === a.id && s.studentId === (stu?.studentId || currentUser.studentId)
      );
      return {
        ...a,
        mySubmission: sub || null,
      };
    });
  } else {
    assignments = assignments.map((a) => ({
      ...a,
      submissionCount: submissions.filter((s) => s.assignmentId === a.id).length,
    }));
  }

  if (query.department && query.department !== 'All') {
    assignments = assignments.filter((a) => a.department === query.department);
  }
  if (query.semester && query.semester !== 'All') {
    assignments = assignments.filter((a) => Number(a.semester) === Number(query.semester));
  }

  assignments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return assignments;
}

async function createAssignment(payload, actor) {
  const { title, subject, department, semester, dueDate, maxMarks = 100, description = '' } = payload;
  if (!title || !subject || !department || !semester || !dueDate) {
    throw new AppError('Title, subject, department, semester, and due date are required.', 400);
  }

  const assignments = await readJson(ASSIGNMENTS_FILE);
  const item = {
    id: `asg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: title.trim(),
    subject: subject.trim(),
    department: department.trim(),
    semester: Number(semester),
    dueDate,
    maxMarks: Number(maxMarks) || 100,
    description: description.trim(),
    createdById: actor.id,
    createdByName: actor.fullName,
    createdAt: new Date().toISOString(),
  };

  assignments.unshift(item);
  await writeJson(ASSIGNMENTS_FILE, assignments);

  await logActivity({
    action: 'CREATED',
    entityType: 'assignment',
    entityId: item.id,
    entityName: item.title,
    actor,
    details: `Created assignment "${item.title}" for ${item.subject} (due ${item.dueDate})`,
  });

  return item;
}

async function submitAssignment(assignmentId, payload, actor) {
  const { notes = '', fileName, base64Data } = payload;
  if (!notes.trim() && !(fileName && base64Data)) {
    throw new AppError('Please provide submission notes or attach a file.', 400);
  }

  const [assignments, submissions, stu] = await Promise.all([
    readJson(ASSIGNMENTS_FILE),
    readJson(SUBMISSIONS_FILE),
    getStudentProfile(actor),
  ]);

  const assignment = assignments.find((a) => a.id === assignmentId);
  if (!assignment) throw new AppError('Assignment not found.', 404);

  const studentId = stu?.studentId || actor.studentId;
  const existingIdx = submissions.findIndex(
    (s) => s.assignmentId === assignmentId && s.studentId === studentId
  );
  if (existingIdx !== -1 && submissions[existingIdx].status === 'Evaluated') {
    throw new AppError('Cannot resubmit an assignment that has already been evaluated.', 400);
  }

  let fileMeta = null;
  if (fileName && base64Data) {
    fileMeta = await savePrivateFile({
      fileName,
      base64Data,
      folder: 'submissions',
    });
  }

  const isLate = new Date() > new Date(`${assignment.dueDate}T23:59:59`);
  const entry = {
    id: existingIdx !== -1 ? submissions[existingIdx].id : `subm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    assignmentId,
    studentId,
    studentName: stu?.fullName || actor.fullName,
    notes: notes.trim(),
    fileName: fileMeta ? fileMeta.originalName : existingIdx !== -1 ? submissions[existingIdx].fileName : null,
    filePath: fileMeta ? fileMeta.relativePath : existingIdx !== -1 ? submissions[existingIdx].filePath : null,
    status: isLate ? 'Late' : 'Submitted',
    marks: null,
    feedback: '',
    submittedAt: new Date().toISOString(),
  };

  if (existingIdx !== -1) submissions[existingIdx] = entry;
  else submissions.unshift(entry);

  await writeJson(SUBMISSIONS_FILE, submissions);
  return entry;
}

async function listSubmissions(assignmentId) {
  const submissions = await readJson(SUBMISSIONS_FILE);
  return submissions.filter((s) => s.assignmentId === assignmentId);
}

async function evaluateSubmission(submissionId, payload, actor) {
  const { marks, feedback = '' } = payload;
  const submissions = await readJson(SUBMISSIONS_FILE);
  const idx = submissions.findIndex((s) => s.id === submissionId);
  if (idx === -1) throw new AppError('Submission not found.', 404);

  const assignments = await readJson(ASSIGNMENTS_FILE);
  const assignment = assignments.find((a) => a.id === submissions[idx].assignmentId);
  const maxMarks = assignment ? assignment.maxMarks : 100;
  const numMarks = Number(marks);

  if (Number.isNaN(numMarks) || numMarks < 0 || numMarks > maxMarks) {
    throw new AppError(`Marks must be between 0 and ${maxMarks}.`, 400);
  }

  submissions[idx] = {
    ...submissions[idx],
    marks: numMarks,
    feedback: feedback.trim(),
    status: 'Evaluated',
    evaluatedBy: actor.fullName,
    evaluatedAt: new Date().toISOString(),
  };

  await writeJson(SUBMISSIONS_FILE, submissions);
  return submissions[idx];
}

module.exports = {
  listMaterials,
  createMaterial,
  getMaterialDownload,
  deleteMaterial,
  listAssignments,
  createAssignment,
  submitAssignment,
  listSubmissions,
  evaluateSubmission,
};
