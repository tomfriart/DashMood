import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { writeAtomic } from './store.js';

const derive = promisify(scrypt);
const SESSION_MS = 12 * 60 * 60 * 1000;
const COOKIE = 'dashmood_session';
export const FALLBACK_PASSWORD = 'changeme';

export async function openAuth(dataDir, initialPassword) {
  const file = join(dataDir, 'auth.json');
  const sessions = new Map(); // token -> expiry
  const failures = new Map(); // client address -> { count, until }
  let record;

  const hash = async password => {
    const salt = randomBytes(16);
    return { salt: salt.toString('hex'), hash: (await derive(password, salt, 64)).toString('hex') };
  };
  const matches = async password => {
    const actual = await derive(String(password ?? ''), Buffer.from(record.salt, 'hex'), 64);
    return timingSafeEqual(actual, Buffer.from(record.hash, 'hex'));
  };
  const persist = () => writeAtomic(file, JSON.stringify(record), 0o600);

  try {
    record = JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    // A damaged password file must stop the start, not silently reset the password.
    if (error.code !== 'ENOENT') throw new Error(`Cannot read ${file}: ${error.message}. Delete it to reset the password.`);
    record = await hash(initialPassword || FALLBACK_PASSWORD);
    await persist();
  }

  const tokenOf = req => new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]+)`).exec(req.headers.cookie ?? '')?.[1];
  const cookie = (value, maxAge) => `${COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
  const newSession = () => {
    const token = randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_MS);
    return cookie(token, SESSION_MS / 1000);
  };

  return {
    isAuthed(req) {
      const expiry = sessions.get(tokenOf(req));
      return !!expiry && expiry > Date.now();
    },
    // Ten wrong passwords from one address lock it out for a minute.
    async login(req, password) {
      const who = req.socket.remoteAddress;
      const entry = failures.get(who) ?? { count: 0, until: 0 };
      if (entry.until > Date.now()) return { locked: true };
      if (!(await matches(password))) {
        entry.count += 1;
        if (entry.count >= 10) Object.assign(entry, { count: 0, until: Date.now() + 60_000 });
        failures.set(who, entry);
        return { ok: false };
      }
      failures.delete(who);
      for (const [token, expiry] of sessions) if (expiry < Date.now()) sessions.delete(token);
      return { ok: true, cookie: newSession(), defaultPassword: password === FALLBACK_PASSWORD };
    },
    logout(req) {
      sessions.delete(tokenOf(req));
      return cookie('', 0);
    },
    async change(current, next) {
      if (!(await matches(current))) return null;
      record = await hash(next);
      await persist();
      sessions.clear();
      return newSession();
    },
  };
}
