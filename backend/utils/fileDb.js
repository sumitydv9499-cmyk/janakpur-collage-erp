const fs = require('fs/promises');
const path = require('path');
const { dataDir, databaseUrl } = require('../config/env');

// Simple per-file write queue to avoid race conditions during concurrent writes
const writeQueues = new Map();

let pool = null;
let pgInitPromise = null;

function isPostgresEnabled() {
  return Boolean(databaseUrl && databaseUrl.trim().length > 0);
}

function getPool() {
  if (!pool) {
    const { Pool } = require('pg');
    const isLocal =
      databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
    pool = new Pool({
      connectionString: databaseUrl,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }
  return pool;
}

async function ensurePgTable() {
  if (!pgInitPromise) {
    pgInitPromise = (async () => {
      const p = getPool();
      await p.query(`
        CREATE TABLE IF NOT EXISTS erp_collections (
          name TEXT PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      pgInitPromise = null;
      throw err;
    });
  }
  return pgInitPromise;
}

function getFilePath(filename) {
  return path.join(dataDir, filename);
}

async function readLocalFile(filename) {
  const filePath = getFilePath(filename);
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

/**
 * Reads a collection from PostgreSQL (if DATABASE_URL is set) or local JSON file.
 * On first read in PostgreSQL, automatically seeds from backend/data/<filename> if present.
 */
async function readJson(filename) {
  if (isPostgresEnabled()) {
    await ensurePgTable();
    const p = getPool();
    const res = await p.query(
      'SELECT data FROM erp_collections WHERE name = $1',
      [filename]
    );
    if (res.rows.length > 0) {
      return res.rows[0].data;
    }

    // Auto-seed collection from local JSON file on first access
    const seedData = await readLocalFile(filename);
    await p.query(
      `INSERT INTO erp_collections (name, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (name) DO NOTHING`,
      [filename, JSON.stringify(seedData)]
    );
    return seedData;
  }

  return readLocalFile(filename);
}

/**
 * Writes a collection to PostgreSQL (if DATABASE_URL is set) or atomically to local JSON file.
 */
async function writeJson(filename, data) {
  if (isPostgresEnabled()) {
    await ensurePgTable();
    const p = getPool();
    await p.query(
      `INSERT INTO erp_collections (name, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (name) DO UPDATE
       SET data = EXCLUDED.data, updated_at = NOW()`,
      [filename, JSON.stringify(data)]
    );
    return;
  }

  const filePath = getFilePath(filename);
  const previous = writeQueues.get(filename) || Promise.resolve();

  const next = previous.then(async () => {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tempPath = `${filePath}.tmp`;
    const serialized = JSON.stringify(data, null, 2);
    await fs.writeFile(tempPath, serialized, 'utf-8');
    try {
      await fs.rename(tempPath, filePath);
    } catch (err) {
      if (err.code === 'EPERM' || err.code === 'EACCES') {
        await fs.writeFile(filePath, serialized, 'utf-8');
        await fs.unlink(tempPath).catch(() => {});
      } else {
        throw err;
      }
    }
  });

  // Keep queue alive even if a write fails
  writeQueues.set(
    filename,
    next.catch(() => {})
  );

  return next;
}

module.exports = {
  readJson,
  writeJson,
  isPostgresEnabled,
};
