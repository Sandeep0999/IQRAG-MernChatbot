/**
 * Text Chunking Utility for !QRAG
 *
 * Why chunking and overlapping are necessary in RAG applications:
 * 1. Chunking: LLMs and embedding models have token/character limits, and sending an
 *    entire 50-page PDF for every question is slow, expensive, and dilutes relevance.
 *    Splitting text into smaller ~1,000-character chunks lets us embed and retrieve
 *    only the most relevant sections for a user's question.
 * 2. Overlapping: If we cut text strictly at fixed boundaries, a key sentence or idea
 *    might get split across two chunks, losing context. Repeating ~150 characters
 *    between adjacent chunks preserves continuity across boundaries.
 */

/**
 * Normalizes messy whitespace extracted from PDFs while keeping paragraph breaks.
 *
 * @param {string} rawText - Raw text extracted from a PDF.
 * @returns {string} Cleaned and normalized text.
 */
export function normalizeText(rawText) {
  if (typeof rawText !== 'string') {
    return '';
  }

  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ') // Collapse multiple spaces/tabs into one space
    .replace(/ *\n */g, '\n') // Remove spaces immediately around line breaks
    .replace(/\n{3,}/g, '\n\n') // Limit consecutive blank lines to one paragraph gap
    .trim();
}

/**
 * Finds a clean split point near the end of a candidate window, preferring
 * sentence boundaries first, then line breaks, then word boundaries.
 *
 * @param {string} text - Full normalized text.
 * @param {number} start - Window start index.
 * @param {number} maxEnd - Maximum end index for this chunk.
 * @returns {number} Chosen end index.
 */
function findBestBoundary(text, start, maxEnd) {
  const windowText = text.slice(start, maxEnd);
  const minSearchOffset = Math.floor(windowText.length * 0.5);

  // 1. Prefer ending at a sentence boundary (. ! ?) followed by whitespace or newline
  const sentenceRegex = /[.!?](?=\s|$)/g;
  let lastSentenceEnd = -1;
  let match;

  while ((match = sentenceRegex.exec(windowText)) !== null) {
    if (match.index >= minSearchOffset) {
      lastSentenceEnd = match.index + 1;
    }
  }

  if (lastSentenceEnd !== -1) {
    return start + lastSentenceEnd;
  }

  // 2. Otherwise prefer a paragraph or line break
  const lastNewline = windowText.lastIndexOf('\n');
  if (lastNewline >= minSearchOffset) {
    return start + lastNewline;
  }

  // 3. Otherwise split at the last space so we do not cut a word in half
  const lastSpace = windowText.lastIndexOf(' ');
  if (lastSpace >= minSearchOffset) {
    return start + lastSpace;
  }

  // 4. Fallback to hard cut if a very long unbroken token exists
  return maxEnd;
}

/**
 * Splits normalized document text into overlapping chunks with sequential indexes.
 *
 * @param {string} text - Extracted document text.
 * @param {number} [chunkSize=1000] - Target maximum characters per chunk.
 * @param {number} [overlap=150] - Target overlapping characters between consecutive chunks.
 * @returns {Array<{ chunkIndex: number, text: string }>} Array of indexed text chunks.
 */
export function chunkText(text, chunkSize = 1000, overlap = 150) {
  const normalizedText = normalizeText(text);

  if (!normalizedText) {
    return [];
  }

  const safeChunkSize = Number.isFinite(chunkSize) && chunkSize > 0 ? Math.floor(chunkSize) : 1000;
  let safeOverlap = Number.isFinite(overlap) && overlap >= 0 ? Math.floor(overlap) : 150;

  // Guard against overlap >= chunkSize, which would otherwise stall or loop forever
  if (safeOverlap >= safeChunkSize) {
    safeOverlap = Math.floor(safeChunkSize * 0.15);
  }

  const chunks = [];
  let start = 0;

  while (start < normalizedText.length) {
    const tentativeEnd = Math.min(start + safeChunkSize, normalizedText.length);
    const end =
      tentativeEnd < normalizedText.length
        ? findBestBoundary(normalizedText, start, tentativeEnd)
        : tentativeEnd;

    const chunkContent = normalizedText.slice(start, end).trim();

    if (chunkContent.length > 0) {
      chunks.push({
        chunkIndex: chunks.length,
        text: chunkContent,
      });
    }

    // Stop once we have reached the end of the text
    if (end >= normalizedText.length) {
      break;
    }

    // Compute the next start index with overlap, guaranteeing forward progress
    let nextStart = Math.max(start + 1, end - safeOverlap);

    // Nudge nextStart forward to a word boundary so the next chunk does not begin mid-word
    if (nextStart < end && nextStart > 0 && !/\s/.test(normalizedText[nextStart - 1])) {
      const nextWhitespace = normalizedText.slice(nextStart, end).search(/\s/);
      if (nextWhitespace !== -1 && nextStart + nextWhitespace + 1 < end) {
        nextStart = nextStart + nextWhitespace + 1;
      }
    }

    // Final safety guarantee against infinite loops
    if (nextStart <= start) {
      nextStart = start + 1;
    }

    start = nextStart;
  }

  return chunks;
}
