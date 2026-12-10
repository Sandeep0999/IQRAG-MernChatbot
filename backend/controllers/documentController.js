import mongoose from 'mongoose';
import Chunk from '../models/Chunk.js';
import Document from '../models/Document.js';
import Message from '../models/Message.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { hasValidPdfSignature } from '../middleware/uploadMiddleware.js';
import { formatDocumentResponse, processAndStoreDocument } from '../services/ragService.js';

/**
 * Validates that a MongoDB ObjectId is well-formed and verifies ownership.
 */
async function findOwnedDocument(documentId, userId) {
  if (!mongoose.Types.ObjectId.isValid(documentId)) {
    throw new AppError('Invalid document ID format.', 400);
  }

  const document = await Document.findById(documentId);

  if (!document) {
    throw new AppError('Document not found.', 404);
  }

  if (document.userId.toString() !== userId) {
    throw new AppError('You do not have permission to access this document.', 403);
  }

  return document;
}

/**
 * POST /api/documents/upload
 * Uploads a single PDF, extracts text, chunks it, generates embeddings, and saves to MongoDB.
 */
export async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('Please upload a PDF file using the "file" field.', 400);
    }

    if (!hasValidPdfSignature(req.file.buffer)) {
      throw new AppError('Invalid PDF file signature. Please upload a valid PDF.', 400);
    }

    const document = await processAndStoreDocument({
      userId: req.userId,
      file: req.file,
    });

    return res.status(201).json({
      success: true,
      document,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/documents
 * Lists all documents owned by the authenticated user.
 */
export async function getDocuments(req, res, next) {
  try {
    const documents = await Document.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .select('_id originalName fileSize status createdAt');

    return res.status(200).json({
      success: true,
      documents: documents.map(formatDocumentResponse),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/documents/:id
 * Fetches a single document owned by the authenticated user.
 */
export async function getDocumentById(req, res, next) {
  try {
    const document = await findOwnedDocument(req.params.id, req.userId);

    return res.status(200).json({
      success: true,
      document: formatDocumentResponse(document),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/documents/:id
 * Deletes a document along with all its associated chunks and chat messages.
 */
export async function deleteDocument(req, res, next) {
  try {
    const document = await findOwnedDocument(req.params.id, req.userId);

    await Promise.all([
      Chunk.deleteMany({ documentId: document._id, userId: req.userId }),
      Message.deleteMany({ documentId: document._id, userId: req.userId }),
    ]);

    await Document.deleteOne({ _id: document._id, userId: req.userId });

    return res.status(200).json({
      success: true,
      message: 'Deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
}
