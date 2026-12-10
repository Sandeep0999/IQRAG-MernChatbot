import { GoogleGenAI } from '@google/genai';
import { AppError } from '../middleware/errorMiddleware.js';

const DEFAULT_EMBEDDING_MODEL = 'gemini-embedding-001';
const EMBEDDING_TIMEOUT_MS = 30000;
const EMBEDDING_BATCH_SIZE = 5;
const BATCH_DELAY_MS = 150;

let cachedClient = null;
let cachedApiKey = null;

/**
 * Lazily initializes and returns the Google GenAI client.
 */
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'your_gemini_api_key') {
    throw new AppError(
      'GEMINI_API_KEY is missing or not configured on the server.',
      500
    );
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }

  return cachedClient;
}

/**
 * Checks whether the configured model supports Gemini embedding task types
 * and output dimensionality scaling.
 */
function isGeminiEmbeddingModel(modelName) {
  return /gemini-embedding|text-embedding/i.test(modelName);
}

/**
 * Validates that an embedding vector returned by the API is a non-empty array of finite numbers.
 */
function validateEmbeddingVector(vector) {
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new AppError('Embedding API returned an empty embedding vector.', 502);
  }

  for (let i = 0; i < vector.length; i += 1) {
    if (typeof vector[i] !== 'number' || !Number.isFinite(vector[i])) {
      throw new AppError('Embedding API returned invalid numerical values.', 502);
    }
  }

  return vector;
}

/**
 * Maps Gemini SDK errors into clear, safe HTTP errors.
 */
function mapGeminiError(error) {
  if (error instanceof AppError) {
    return error;
  }

  const status = error?.status || error?.statusCode;
  const message = error?.message || '';

  if (error?.name === 'AbortError' || error?.name === 'TimeoutError' || /timeout/i.test(message)) {
    return new AppError('Gemini Embedding API request timed out. Please try again.', 502);
  }

  if (status === 401 || status === 403 || /api key|permission|unauthenticated/i.test(message)) {
    return new AppError(
      'Gemini Embedding API authentication failed. Please verify GEMINI_API_KEY.',
      502
    );
  }

  if (status === 429 || /rate limit|quota|resource exhausted/i.test(message)) {
    return new AppError(
      'Gemini Embedding API rate limit exceeded. Please wait a moment and try again.',
      429
    );
  }

  return new AppError(
    'Failed to generate vector embeddings using Gemini Embedding API.',
    502
  );
}

/**
 * Generates a single embedding vector using the Gemini Embedding API.
 *
 * @param {string} text - Input text to embed.
 * @param {'RETRIEVAL_QUERY'|'RETRIEVAL_DOCUMENT'} [taskType='RETRIEVAL_QUERY'] - Embedding task type.
 * @returns {Promise<number[]>} Embedding vector.
 */
export async function generateEmbedding(text, taskType = 'RETRIEVAL_QUERY') {
  if (typeof text !== 'string' || !text.trim()) {
    throw new AppError('Cannot generate an embedding for empty text.', 400);
  }

  const ai = getGeminiClient();
  const model = process.env.EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;

  const config = {
    abortSignal: AbortSignal.timeout(EMBEDDING_TIMEOUT_MS),
  };

  if (isGeminiEmbeddingModel(model)) {
    config.taskType = taskType;
    config.outputDimensionality = 768;
  }

  try {
    const response = await ai.models.embedContent({
      model,
      contents: text,
      config,
    });

    const values = response?.embeddings?.[0]?.values;
    return validateEmbeddingVector(values);
  } catch (error) {
    throw mapGeminiError(error);
  }
}

/**
 * Generates embeddings for an array of document text chunks in small batches
 * so we avoid spiking rate limits or overwhelming the API.
 *
 * @param {Array<{ chunkIndex: number, text: string }>} chunks - Document text chunks.
 * @returns {Promise<Array<{ chunkIndex: number, text: string, embedding: number[] }>>} Chunks with embeddings.
 */
export async function generateDocumentEmbeddings(chunks) {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new AppError('No text chunks were provided for embedding generation.', 400);
  }

  const embeddedChunks = [];

  for (let i = 0; i < chunks.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = chunks.slice(i, i + EMBEDDING_BATCH_SIZE);

    const batchResults = await Promise.all(
      batch.map(async (chunk) => {
        const embedding = await generateEmbedding(chunk.text, 'RETRIEVAL_DOCUMENT');
        return {
          chunkIndex: chunk.chunkIndex,
          text: chunk.text,
          embedding,
        };
      })
    );

    embeddedChunks.push(...batchResults);

    // Small pause between batches to stay friendly with free-tier rate limits
    if (i + EMBEDDING_BATCH_SIZE < chunks.length) {
      await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY_MS));
    }
  }

  return embeddedChunks;
}
