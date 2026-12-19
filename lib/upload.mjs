// Safe image upload / delete for student pictures stored under public/uploads.
// The client's file name and type are never trusted: the type comes from the file's bytes and
// the name on disk is random, so nothing can be written or deleted outside public/uploads.
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_ERROR = 'Only JPG, PNG or WEBP pictures up to 5 MB are allowed.';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
const UPLOAD_URL = /^\/uploads\/[A-Za-z0-9][A-Za-z0-9._-]*$/;

export class UploadError extends Error {}

export function isUploadedFile(value) {
  return !!value && typeof value === 'object' && 'arrayBuffer' in value && value.size > 0;
}

function detectImageExt(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

// Saves an uploaded image and returns its public path (/uploads/<uuid>.<ext>). Throws UploadError.
export async function saveUploadedImage(file) {
  if (!isUploadedFile(file) || file.size > MAX_UPLOAD_BYTES) throw new UploadError(UPLOAD_ERROR);
  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExt(buffer);
  if (!ext || buffer.length > MAX_UPLOAD_BYTES) throw new UploadError(UPLOAD_ERROR);
  await mkdir(UPLOAD_DIR, { recursive: true });
  const fileName = `${randomUUID()}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, fileName), buffer);
  return `/uploads/${fileName}`;
}

// Deletes a stored picture, only if the path is a plain file directly inside public/uploads.
export async function deleteUpload(publicPath) {
  if (typeof publicPath !== 'string' || !UPLOAD_URL.test(publicPath)) return;
  const full = path.resolve(UPLOAD_DIR, path.basename(publicPath));
  if (path.dirname(full) !== UPLOAD_DIR) return;
  try { await unlink(full); } catch { /* already gone */ }
}
