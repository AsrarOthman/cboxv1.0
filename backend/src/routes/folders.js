const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../db');
const bcrypt = require('bcrypt');
// Create uploads dir if not exist
const UPLOADS_ROOT = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOADS_ROOT)) fs.mkdirSync(UPLOADS_ROOT, { recursive: true });

// Multer storage: write files into temporary then move into folder-specific dir
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_ROOT);
  },
  filename: (req, file, cb) => {
    // ensure unique
    const uniq = Date.now() + '-' + Math.round(Math.random()*1e9);
    cb(null, uniq + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 1 * 1024 * 1024 * 1024 // 1 GB per file
  }
});

// helper to compute expires_at from duration minutes
function computeExpiry(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

// Create folder + upload files
// Expect multipart/form-data with fields: name, duration (minutes: 1,5,10,30), password (optional), files[]
router.post('/', upload.array('files'), async (req, res) => {
  const { name, duration, password } = req.body;
  const minutes = parseInt(duration, 10) || 1;
  if (!name) return res.status(400).json({ error: 'name required' });
  if (![1,5,10,30].includes(minutes)) return res.status(400).json({ error: 'invalid duration' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const expires_at = computeExpiry(minutes);
    let password_hash = null;
    if (password && password.length) {
      password_hash = await bcrypt.hash(password, 10);
    }
    const insertFolder = await client.query(
      `INSERT INTO folders (name, password_hash, expires_at) VALUES ($1,$2,$3) RETURNING id, created_at`,
      [name, password_hash, expires_at]
    );
    const folderId = insertFolder.rows[0].id;

    // create folder dir
    const folderDir = path.join(UPLOADS_ROOT, folderId);
    fs.mkdirSync(folderDir);

    // move uploaded files into folderDir and record in DB
    const files = req.files || [];
    for (const f of files) {
      const dest = path.join(folderDir, f.filename);
      fs.renameSync(f.path, dest);
      await client.query(
        `INSERT INTO files (folder_id, filename, original_name, mime, size) VALUES ($1,$2,$3,$4,$5)`,
        [folderId, f.filename, f.originalname, f.mimetype, f.size]
      );
    }

    await client.query('COMMIT');
    res.json({ id: folderId, expires_at });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'server error' });
  } finally {
    client.release();
  }
});

// Search folders by name (query param q)
router.get('/search', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json([]);
  const sql = `SELECT id, name, created_at, expires_at FROM folders WHERE lower(name) LIKE $1 ORDER BY created_at DESC LIMIT 50`;
  const r = await pool.query(sql, [`%${q.toLowerCase()}%`]);
  res.json(r.rows);
});

// Get folder details (requires password if set). Provide files list with URLs.
router.post('/:id/access', express.json(), async (req, res) => {
  const folderId = req.params.id;
  const { password } = req.body;
  const r = await pool.query('SELECT id, name, password_hash, expires_at FROM folders WHERE id=$1', [folderId]);
  if (r.rowCount === 0) return res.status(404).json({ error: 'not found' });
  const folder = r.rows[0];
  if (new Date(folder.expires_at) < new Date()) return res.status(410).json({ error: 'expired' });
  if (folder.password_hash) {
    if (!password) return res.status(401).json({ error: 'password required' });
    const ok = await bcrypt.compare(password, folder.password_hash);
    if (!ok) return res.status(403).json({ error: 'invalid password' });
  }
  const files = await pool.query('SELECT id, filename, original_name, mime, size FROM files WHERE folder_id=$1', [folderId]);
  const filesList = files.rows.map(f => ({
    id: f.id,
    original_name: f.original_name,
    size: f.size,
    url: `/uploads/${folderId}/${f.filename}`
  }));
  res.json({ id: folder.id, name: folder.name, files: filesList, expires_at: folder.expires_at });
});
module.exports = router;