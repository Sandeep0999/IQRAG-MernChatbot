import mongoose from 'mongoose';
import Document from '../models/Document.js';
import Message from '../models/Message.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { askDocumentQuestion } from '../services/ragService.js';

const MAX_QUESTION_LENGTH = 2000;

/**
 * Verifies a valid documentId and confirms the authenticated user owns the document.
 */
async function verifyDocumentOwnership(documentId, userId) {
  if (!documentId || !mongoose.Types.ObjectId.isValid(documentId)) {
    throw new AppError('Invalid document ID format.', 400);
  }

  const document = await Document.findById(documentId).select('_id userId status');

  if (!document) {
    throw new AppError('Document not found.', 404);
  }

  if (document.userId.toString() !== userId) {
    throw new AppError('You do not have permission to access this document.', 403);
  }

  return document;
}

/**
 * POST /api/chat/ask
 * Runs the RAG pipeline for a user question against a specific ready document.
 */
export async function askQuestion(req, res, next) {
  try {
    const { documentId, question } = req.body || {};

    if (!documentId || typeof documentId !== 'string' || !mongoose.Types.ObjectId.isValid(documentId)) {
      throw new AppError('A valid documentId is required.', 400);
    }

    if (typeof question !== 'string' || !question.trim()) {
      throw new AppError('Question cannot be empty.', 400);
    }

    const trimmedQuestion = question.trim();
    if (trimmedQuestion.length > MAX_QUESTION_LENGTH) {
      throw new AppError(
        `Question cannot exceed ${MAX_QUESTION_LENGTH} characters.`,
        400
      );
    }

    const result = await askDocumentQuestion({
      userId: req.userId,
      documentId,
      question: trimmedQuestion,
    });

    return res.status(200).json({
      success: true,
      answer: result.answer,
      sources: result.sources,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/chat/history/:documentId
 * Retrieves chronological chat history for a user's document.
 */
export async function getChatHistory(req, res, next) {
  try {
    const { documentId } = req.params;

    await verifyDocumentOwnership(documentId, req.userId);

    const messages = await Message.find({
      userId: req.userId,
      documentId,
    })
      .sort({ createdAt: 1 })
      .select('role content sources createdAt -_id');

    return res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/chat/history/:documentId
 * Clears all chat messages for a user's selected document (supports "New Chat").
 */
export async function clearChatHistory(req, res, next) {
  try {
    const { documentId } = req.params;

    await verifyDocumentOwnership(documentId, req.userId);

    await Message.deleteMany({
      userId: req.userId,
      documentId,
    });

    return res.status(200).json({
      success: true,
      message: 'Deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
}
