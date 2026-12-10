import {
  FormatError,
  InvalidPDFException,
  PDFParse,
  PasswordException,
} from 'pdf-parse';
import { AppError } from '../middleware/errorMiddleware.js';
import { hasValidPdfSignature } from '../middleware/uploadMiddleware.js';
import { normalizeText } from '../utils/textChunker.js';

// Processing guardrails to prevent excessive memory and embedding API usage
export const MAX_EXTRACTED_TEXT_LENGTH = 500000;
export const MAX_CHUNKS_PER_DOCUMENT = 600;
const MIN_MEANINGFUL_TEXT_LENGTH = 10;

/**
 * Extracts, validates, and normalizes text from a PDF buffer using pdf-parse.
 * Does not perform OCR; scanned or empty PDFs fail with a clear message.
 *
 * @param {Buffer} buffer - In-memory PDF file buffer.
 * @returns {Promise<{ text: string, totalPages: number }>} Cleaned text and page count.
 */
export async function extractTextFromPdf(buffer) {
  if (!hasValidPdfSignature(buffer)) {
    throw new AppError('Invalid file signature. Please upload a genuine PDF file.', 400);
  }

  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    const cleanedText = normalizeText(result?.text || '');

    if (!cleanedText || cleanedText.length < MIN_MEANINGFUL_TEXT_LENGTH) {
      throw new AppError(
        'No extractable text was found in this PDF. Empty and scanned image-only PDFs are not supported.',
        400
      );
    }

    if (cleanedText.length > MAX_EXTRACTED_TEXT_LENGTH) {
      throw new AppError(
        `Extracted PDF text (${cleanedText.length.toLocaleString()} characters) exceeds the maximum processing limit of ${MAX_EXTRACTED_TEXT_LENGTH.toLocaleString()} characters.`,
        413
      );
    }

    return {
      text: cleanedText,
      totalPages: result?.total || 0,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof PasswordException || /password|encrypted/i.test(error?.message || '')) {
      throw new AppError(
        'This PDF is encrypted or password-protected. Please remove the password and upload it again.',
        400
      );
    }

    if (
      error instanceof InvalidPDFException ||
      error instanceof FormatError ||
      /invalid pdf|corrupt|xref|trailer|startxref/i.test(error?.message || '')
    ) {
      throw new AppError(
        'The uploaded PDF file appears to be corrupted or malformed.',
        400
      );
    }

    throw new AppError('Failed to extract text from the uploaded PDF.', 400);
  } finally {
    await parser.destroy().catch(() => {});
  }
}
