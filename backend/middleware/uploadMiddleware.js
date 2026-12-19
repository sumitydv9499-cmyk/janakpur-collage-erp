const fs = require('fs');
const path = require('path');
const { AppError } = require('./errorMiddleware');

const PRIVATE_UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.csv',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates and persists a base64-encoded file payload into private backend/uploads/<folder>.
 * Never stores files in a publicly served directory.
 */
async function savePrivateFile({ fileName, base64Data, folder = 'general' }) {
  if (!fileName || !base64Data) {
    throw new AppError('File name and file data are required.', 400);
  }

  const ext = path.extname(String(fileName)).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new AppError(
      `Unsupported file type "${ext}". Allowed: ${Array.from(ALLOWED_EXTENSIONS).join(', ')}`,
      400
    );
  }

  const cleanBase64 = String(base64Data).replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new AppError('File size must be between 1 byte and 5 MB.', 400);
  }

  const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '');
  const targetDir = path.join(PRIVATE_UPLOADS_DIR, safeFolder);
  await fs.promises.mkdir(targetDir, { recursive: true });

  const safeBase = path.basename(String(fileName), ext).replace(/[^a-zA-Z0-9_-]/g, '_');
  const storedName = `${Date.now()}_${safeBase}${ext}`;
  const fullPath = path.join(targetDir, storedName);

  await fs.promises.writeFile(fullPath, buffer);

  return {
    originalName: fileName,
    storedName,
    relativePath: path.join(safeFolder, storedName),
    sizeBytes: buffer.length,
    ext,
  };
}

module.exports = {
  PRIVATE_UPLOADS_DIR,
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
  savePrivateFile,
};
