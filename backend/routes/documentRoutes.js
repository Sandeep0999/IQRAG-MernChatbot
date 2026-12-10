import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  deleteDocument,
  getDocumentById,
  getDocuments,
  uploadDocument,
} from '../controllers/documentController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  limitUploadConcurrency,
  uploadSinglePdf,
} from '../middleware/uploadMiddleware.js';

const router = express.Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many document upload requests. Please wait a few minutes and try again.',
  },
});

// Protect all document routes with JWT authentication
router.use(protect);

router.post('/upload', uploadLimiter, limitUploadConcurrency, uploadSinglePdf, uploadDocument);
router.get('/', getDocuments);
router.get('/:id', getDocumentById);
router.delete('/:id', deleteDocument);

export default router;
