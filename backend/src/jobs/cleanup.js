// delete expired folders and their files every minute
const { pool } = require('../db');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');


const UPLOADS_ROOT = path.join(__dirname, '..', '..', 'uploads');


async function runCleanup() {
const now = new Date();
const client = await pool.connect();
try {
const res = await client.query('SELECT id FROM folders WHERE expires_at <= $1', [now]);
for (const row of res.rows) {
const folderId = row.id;
const folderDir = path.join(UPLOADS_ROOT, folderId);
// remove files on disk
if (fs.existsSync(folderDir)) {
fs.rmSync(folderDir, { recursive: true, force: true });
}
// delete DB entries (files reference folder with cascade)
await client.query('DELETE FROM folders WHERE id=$1', [folderId]);
console.log('Deleted expired folder', folderId);
}
} catch (err) {
console.error('cleanup error', err);
} finally {
client.release();
}
}


module.exports = {
start() {
// run immediately and then every minute
runCleanup();
// schedule every minute
cron.schedule('* * * * *', runCleanup, { timezone: 'UTC' });
}
};