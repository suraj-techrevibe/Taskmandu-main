import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import type { Request } from 'express';
import multer from 'multer';
import { ApiError } from '../../utils/ApiError';
import { UPLOAD_ROOT } from '../../middlewares/upload';

const imageTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
  ['image/heic', '.heic'],
  ['image/heif', '.heif'],
  ['image/avif', '.avif'],
]);
const finalTypes = new Map([
  ...imageTypes,
  ['application/pdf', '.pdf'],
  ['application/zip', '.zip'],
  ['application/x-zip-compressed', '.zip'],
]);

function uploader(kind: 'screenshots' | 'finals') {
  const allowed = kind === 'screenshots' ? imageTypes : finalTypes;
  return multer({
    storage: multer.diskStorage({
      destination(req: Request, _file, cb) {
        const dir = path.join(UPLOAD_ROOT, 'production', req.params.id, kind);
        fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename(_req, file, cb) {
        cb(null, `${randomUUID()}${allowed.get(file.mimetype) ?? ''}`);
      },
    }),
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter(_req, file, cb) {
      if (allowed.has(file.mimetype)) cb(null, true);
      else cb(ApiError.badRequest(kind === 'screenshots' ? 'Upload a PNG, JPEG, WEBP, GIF, HEIC, HEIF, or AVIF image' : 'Upload an image, PDF, or ZIP file'));
    },
  });
}

export const screenshotUpload = uploader('screenshots');
export const finalUpload = uploader('finals');

export function productionFilePath(id: string, kind: 'screenshots' | 'finals', filename: string) {
  return `production/${id}/${kind}/${filename}`;
}

export function removeProductionFile(relativePath: string | undefined) {
  if (!relativePath?.startsWith('production/')) return;
  const absolute = path.resolve(UPLOAD_ROOT, relativePath);
  if (absolute.startsWith(`${UPLOAD_ROOT}${path.sep}`)) fs.rm(absolute, { force: true }, () => undefined);
}
