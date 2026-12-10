import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { chunkText, normalizeText } from '../utils/textChunker.js';

describe('textChunker utility', () => {
  it('returns an empty array for empty or whitespace-only text', () => {
    assert.deepEqual(chunkText(''), []);
    assert.deepEqual(chunkText('   \n\t  \r\n '), []);
    assert.deepEqual(chunkText(null), []);
    assert.deepEqual(chunkText(undefined), []);
  });

  it('normalizes extra spaces and blank lines cleanly', () => {
    const messy = 'Hello    world.\r\n\r\n\r\n\r\nThis\tis   !QRAG.   ';
    assert.equal(normalizeText(messy), 'Hello world.\n\nThis is !QRAG.');
  });

  it('handles small documents as a single chunk with chunkIndex 0', () => {
    const shortText = 'RAG stands for Retrieval-Augmented Generation.';
    const result = chunkText(shortText, 1000, 150);

    assert.equal(result.length, 1);
    assert.deepEqual(result[0], {
      chunkIndex: 0,
      text: shortText,
    });
  });

  it('splits long text into indexed chunks respecting chunkSize and sentence boundaries', () => {
    const sentences = [];
    for (let i = 1; i <= 25; i += 1) {
      sentences.push(`Sentence number ${i} explains how !QRAG indexes PDF documents for students.`);
    }
    const longText = sentences.join(' ');

    const chunks = chunkText(longText, 300, 60);

    assert.ok(chunks.length > 1, 'Expected multiple chunks');
    chunks.forEach((chunk, index) => {
      assert.equal(chunk.chunkIndex, index);
      assert.ok(chunk.text.length > 0);
      assert.ok(chunk.text.length <= 300);
    });
  });

  it('preserves overlapping context between consecutive chunks', () => {
    const words = Array.from({ length: 120 }, (_, i) => `word${i}`);
    const text = words.join(' ');

    const chunks = chunkText(text, 200, 50);
    assert.ok(chunks.length >= 3);

    // The end of chunk 0 should share words with the beginning of chunk 1
    const firstChunkWords = chunks[0].text.split(' ');
    const secondChunkWords = chunks[1].text.split(' ');
    const tailOfFirst = firstChunkWords.slice(-3);

    const hasOverlap = tailOfFirst.some((word) => secondChunkWords.includes(word));
    assert.equal(hasOverlap, true);
  });

  it('prevents infinite loops even when overlap is greater than or equal to chunkSize', () => {
    const text = 'Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi.';
    const chunks = chunkText(text, 30, 50);

    assert.ok(chunks.length >= 2);
    assert.ok(chunks.length < 50);
  });
});
