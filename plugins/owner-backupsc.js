import fs from 'fs';
import { exec } from 'child_process';
import cp from 'child_process';
import { promisify } from 'util';
let exec_ = promisify(exec).bind(cp);

const EXCLUDES = [
  'node_modules/*',
  'sessions/*',
  'sessions_backup/*',
  'database/*',
  'database.json',
  'database.json.*',
  'tmp/*',
  'backups/*',
  '*.log',
  'config.js',
  'config.local.js',
  '.env',
  'BackupScript*.zip',
];

let handler = async (m, { conn }) => {
  if (m.isGroup) return m.reply('Perintah ini hanya bisa dijalankan di chat pribadi (DM) owner.');
  const zipFileName = `BackupScript-${Date.now()}.zip`;
  const excludeArgs = EXCLUDES.map(p => `-x "${p}"`).join(' ');
  m.reply('Sedang memulai proses backup (tanpa sesi, database, dan file sensitif)...');
  try {
    await exec_(`zip -r ${zipFileName} . ${excludeArgs}`);
    if (!fs.existsSync(zipFileName)) return m.reply('File zip tidak ditemukan.');
    const file = fs.readFileSync(zipFileName);
    await conn.sendMessage(
      m.chat,
      {
        document: file,
        mimetype: 'application/zip',
        fileName: 'BackupScript.zip',
        caption: 'Backup selesai (tanpa sesi/database/rahasia).',
      },
      { quoted: m }
    );
  } catch (error) {
    m.reply('Terjadi kesalahan saat melakukan backup.');
    console.error(error);
  } finally {
    try {
      if (fs.existsSync(zipFileName)) fs.unlinkSync(zipFileName);
    } catch {}
  }
};

handler.help = ['backupsc'];
handler.tags = ['owner'];
handler.command = ['backupsc'];
handler.owner = true;
handler.rowner = true;

export default handler;
