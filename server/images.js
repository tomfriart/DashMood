import { readdir, writeFile, unlink } from 'node:fs/promises';
import { extname, join } from 'node:path';

export const IMAGE_TYPES = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg', '.pjpeg': 'image/jpeg', '.pjp': 'image/jpeg',
  '.png': 'image/png', '.apng': 'image/apng', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.bmp': 'image/bmp', '.tif': 'image/tiff', '.tiff': 'image/tiff',
  '.heic': 'image/heic', '.heif': 'image/heif',
};
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const isImageName = name => Object.hasOwn(IMAGE_TYPES, extname(name).toLowerCase());
// A name that could leave the folder or hide a file is refused, not repaired.
export const isSafeName = name => !!name && !/[/\\\0]/.test(name) && !name.startsWith('.') && isImageName(name);

export async function listImages(dir) {
  return (await readdir(dir)).filter(isSafeName).sort();
}

export async function saveImage(dir, requested, content) {
  if (!isSafeName(requested)) return null;
  const clean = requested.replace(/[^A-Za-z0-9._-]/g, '_').slice(-120);
  const ext = extname(clean);
  const stem = clean.slice(0, -ext.length);
  for (let i = 0; i < 1000; i++) {
    const name = i ? `${stem}_${i}${ext}` : clean;
    try {
      await writeFile(join(dir, name), content, { flag: 'wx' });
      return name;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
  return null;
}

export async function deleteImage(dir, name) {
  if (!isSafeName(name)) return false;
  try {
    await unlink(join(dir, name));
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}
