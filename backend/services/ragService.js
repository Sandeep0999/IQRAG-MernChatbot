import Chunk from '../models/Chunk.js';
import Document from '../models/Document.js';
import Message from '../models/Message.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { cosineSimilarity } from '../utils/cosineSimilarity.js';
import { chunkText } from '../utils/textChunker.js';
import { generateDocumentEmbeddings, generateEmbedding } from './embeddingService.js';
import { generateAnswer } from './llmService.js';
import { MAX_CHUNKS_PER_DOCUMENT, extractTextFromPdf } from './pdfService.js';

/**
 * Formats a Document Mongoose object into the public API response shape.
 */
export function formatDocumentResponse(doc) {
  return {
    _id: doc._id,
    originalName: doc.originalName,
    fileSize: doc.fileSize,
    status: doc.status,
    createdAt: doc.createdAt,
  };
}

/**
 * Complete Document Ingestion Pipeline:
 * PDF Upload -> Text Extraction -> Cleaning -> Chunking -> Gemini Embeddings -> MongoDB -> Ready
 *
 * @param {{ userId: string, file: Express.Multer.File }} params
 * @returns {Promise<object>} Formatted ready document record.
 */
export async function processAndStoreDocument({ userId, file }) {
  const document = await Document.create({
    userId,
    originalName: file.originalname,
    fileSize: file.size,
    status: 'processing',
  });

  try {
    // 1. Extract and clean PDF text
    const { text } = await extractTextFromPdf(file.buffer);

    // 2. Chunk text with configurable size and overlap
    const chunkSize = Number(process.env.CHUNK_SIZE) || 1000;
    const chunkOverlap = Number(process.env.CHUNK_OVERLAP) || 150;
    const chunks = chunkText(text, chunkSize, chunkOverlap);

    if (chunks.length === 0) {
      throw new AppError('No usable text chunks could be created from this PDF.', 400);
    }

    if (chunks.length > MAX_CHUNKS_PER_DOCUMENT) {
      throw new AppError(
        `This PDF produced ${chunks.length} chunks, which exceeds the limit of ${MAX_CHUNKS_PER_DOCUMENT} chunks per document.`,
        413
      );
    }

    // 3. Generate Gemini embeddings for each chunk
    const embeddedChunks = await generateDocumentEmbeddings(chunks);

    // 4. Persist chunks and embeddings in MongoDB
    const chunkDocs = embeddedChunks.map((item) => ({
      userId,
      documentId: document._id,
      chunkIndex: item.chunkIndex,
      text: item.text,
      embedding: item.embedding,
    }));

    await Chunk.insertMany(chunkDocs);

    // 5. Mark document ready
    document.status = 'ready';
    await document.save();

    return formatDocumentResponse(document);
  } catch (error) {
    // Clean up any partially stored chunks and mark document as failed
    await Chunk.deleteMany({ documentId: document._id }).catch(() => {});
    document.status = 'failed';
    await document.save().catch(() => {});
    throw error;
  }
}

/**
 * Complete Question Answering Pipeline:
 * Verify Ownership & Status -> Question Embedding -> Fetch User Chunks -> Cosine Similarity
 * -> Top K Chunks -> Build Context -> Groq LLM -> Save Chat History -> Return Answer & Sources
 *
 * @param {{ userId: string, documentId: string, question: string }} params
 * @returns {Promise<{ answer: string, sources: Array<{ chunkIndex: number, text: string }> }>}
 */
export async function askDocumentQuestion({ userId, documentId, question }) {
  // 1. Verify document exists and belongs to the authenticated user
  const document = await Document.findById(documentId);

  if (!document) {
    throw new AppError('Document not found.', 404);
  }

  if (document.userId.toString() !== userId) {
    throw new AppError('You do not have permission to access this document.', 403);
  }

  if (document.status === 'processing') {
    throw new AppError('This document is still being processed. Please wait.', 400);
  }

  if (document.status === 'failed') {
    throw new AppError(
      'This document failed during processing and cannot be queried.',
      400
    );
  }

  // 2. Generate embedding for the user's question
  const questionEmbedding = await generateEmbedding(question, 'RETRIEVAL_QUERY');

  // 3. Retrieve chunks belonging only to this user and document
  const storedChunks = await Chunk.find({
    userId,
    documentId: document._id,
  }).select('chunkIndex text embedding');

  if (!storedChunks || storedChunks.length === 0) {
    throw new AppError('No indexed chunks were found for this document.', 404);
  }

  // 4. Calculate cosine similarity between question embedding and each stored chunk
  const scoredChunks = [];

  for (const chunk of storedChunks) {
    if (
      Array.isArray(chunk.embedding) &&
      chunk.embedding.length === questionEmbedding.length
    ) {
      const score = cosineSimilarity(questionEmbedding, chunk.embedding);
      scoredChunks.push({
        chunkIndex: chunk.chunkIndex,
        text: chunk.text,
        score,
      });
    }
  }

  if (scoredChunks.length === 0) {
    throw new AppError(
      'Stored document embeddings do not match the current embedding dimensions. Please re-upload the document.',
      400
    );
  }

  // 5. Sort descending by similarity score and take top K chunks (default 5)
  const topK = Math.max(1, Number(process.env.TOP_K) || 5);
  scoredChunks.sort((a, b) => b.score - a.score);
  const topChunks = scoredChunks.slice(0, topK);

  // 6. Combine retrieved chunks into a labeled context string
  const context = topChunks
    .map(
      (chunk, idx) =>
        `[Retrieved Context #${idx + 1} | Chunk Index: ${chunk.chunkIndex}]\n${chunk.text}`
    )
    .join('\n\n---\n\n');

  // 7. Generate grounded answer from Groq LLM
  const answer = await generateAnswer(question, context);

  // Prepare retrieved context references (shown as retrieved context, not guaranteed proof)
  const sources = topChunks.map((chunk) => ({
    chunkIndex: chunk.chunkIndex,
    text: chunk.text,
  }));

  // 8. Save user question and assistant response to MongoDB chat history
  await Message.insertMany([
    {
      userId,
      documentId: document._id,
      role: 'user',
      content: question,
      sources: [],
    },
    {
      userId,
      documentId: document._id,
      role: 'assistant',
      content: answer,
      sources,
    },
  ]);

  return {
    answer,
    sources,
  };
}
