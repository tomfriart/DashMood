import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { emptyDashboard, normalize } from '../public/js/model.js';

export async function writeAtomic(path, text, mode = 0o644) {
  const tmp = `${path}.tmp`;
  await writeFile(tmp, text, { mode });
  await rename(tmp, path);
}

export async function openStore(dataDir) {
  await mkdir(join(dataDir, 'images'), { recursive: true });
  const file = join(dataDir, 'data.json');
  let data = normalize(emptyDashboard());

  let text = null;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    // Only a missing file means "new install"; anything else must not be overwritten.
    if (error.code !== 'ENOENT') throw error;
  }
  if (text !== null) {
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed?.tabs)) throw new Error('no tabs array');
      data = normalize(parsed);
    } catch (error) {
      const aside = `${file}.corrupt-${Date.now()}`;
      await rename(file, aside);
      console.error(`data.json is unreadable (${error.message}); kept as ${aside}`);
    }
  }

  let revision = 1;
  let queue = Promise.resolve();
  return {
    read: () => ({ data, revision }),
    // Returns the new revision, or null when the caller's copy is stale.
    save(next, expected) {
      const run = queue.then(async () => {
        if (expected !== revision) return null;
        const clean = normalize(next);
        await writeAtomic(file, JSON.stringify(clean, null, 2));
        data = clean;
        return ++revision;
      });
      queue = run.catch(() => {});
      return run;
    },
    findItem(id) {
      for (const tab of data.tabs) for (const col of tab.columns) {
        const item = col.items.find(i => i.id === id);
        if (item) return item;
      }
      return null;
    },
  };
}
