import { chownSync, lstatSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const dataDir = process.env.DATA_DIR || '/data';
const port = Number(process.env.PORT) || 8080;

// Started as root (the Docker default): own the data folder, then drop to PUID/PGID.
function dropPrivileges() {
  if (process.getuid?.() !== 0) return;
  const uid = Number(process.env.PUID ?? 99);
  const gid = Number(process.env.PGID ?? 100);
  const own = path => {
    const info = lstatSync(path);
    if (info.isSymbolicLink()) return;
    if (info.uid !== uid || info.gid !== gid) chownSync(path, uid, gid);
    if (info.isDirectory()) for (const name of readdirSync(path)) own(join(path, name));
  };
  mkdirSync(join(dataDir, 'images'), { recursive: true });
  own(dataDir);
  process.setgroups([gid]);
  process.setgid(gid);
  process.setuid(uid);
}

dropPrivileges();
const server = await createApp({
  dataDir,
  publicDir: fileURLToPath(new URL('../public', import.meta.url)),
  initialPassword: process.env.DASHMOOD_PASSWORD,
});
server.listen(port, () => console.log(`DashMood listening on port ${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)) && server.closeAllConnections());
