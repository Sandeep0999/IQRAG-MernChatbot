import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  askQuestion,
  clearChatHistory,
  getChatHistory,
} from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many chat requests. Please slow down and try again shortly.',
  },
});

// Protect all chat routes with JWT authentication
router.use(protect);

router.post('/ask', chatLimiter, askQuestion);
router.get('/history/:documentId', getChatHistory);
router.delete('/history/:documentId', clearChatHistory);

export default router;
