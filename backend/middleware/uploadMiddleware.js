import path from 'node:path';
import multer from 'multer';
import { AppError } from './errorMiddleware.js';

const MAX_CONCURRENT_UPLOADS = 3;
let activeUploads = 0;

/**
 * Limits concurrent in-memory PDF uploads so multiple 100 MB files
 * cannot exhaust server RAM at the same time.
 */
export function limitUploadConcurrency(_req, res, next) {
  if (activeUploads >= MAX_CONCURRENT_UPLOADS) {
    return next(
      new AppError(
        'Server is currently busy processing other document uploads. Please try again in a moment.',
        503
      )
    );
  }

  activeUploads += 1;
  let released = false;

  const releaseSlot = () => {
    if (!released) {
      released = true;
      activeUploads = Math.max(0, activeUploads - 1);
    }
  };

  res.on('finish', releaseSlot);
  res.on('close', releaseSlot);

  next();
}

/**
 * Checks whether a buffer begins with the standard PDF magic header (%PDF-).
 * Allows up to 1024 leading bytes because some valid PDFs have minor whitespace/BOM headers.
 *
 * @param {Buffer} buffer - Uploaded file buffer.
 * @returns {boolean} True if buffer has a valid PDF signature.
 */
export function hasValidPdfSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    return false;
  }

  const headerSlice = buffer.subarray(0, Math.min(buffer.length, 1024)).toString('latin1');
  return headerSlice.includes('%PDF-');
}

const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB) || 100;
const maxFileSizeBytes = maxFileSizeMb * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxFileSizeBytes,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const isPdfExtension = extension === '.pdf';
    const isPdfMimeType = file.mimetype === 'application/pdf';

    if (!isPdfExtension || !isPdfMimeType) {
      return cb(new AppError('Only valid PDF (.pdf) files are allowed.', 400));
    }

    return cb(null, true);
  },
});

export const uploadSinglePdf = upload.single('file');
