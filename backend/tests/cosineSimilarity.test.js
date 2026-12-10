import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cosineSimilarity } from '../utils/cosineSimilarity.js';

describe('cosineSimilarity utility', () => {
  it('returns 1 for identical non-zero vectors', () => {
    const score = cosineSimilarity([1, 2, 3], [1, 2, 3]);
    assert.ok(Math.abs(score - 1) < 1e-10);
  });

  it('returns 0 for orthogonal vectors', () => {
    const score = cosineSimilarity([1, 0, 0], [0, 1, 0]);
    assert.equal(score, 0);
  });

  it('returns -1 for opposite vectors', () => {
    const score = cosineSimilarity([2, -4], [-2, 4]);
    assert.ok(Math.abs(score - -1) < 1e-10);
  });

  it('computes the exact cosine similarity for arbitrary vectors', () => {
    // A = [1, 2, 3], B = [4, 5, 6]
    // A·B = 4 + 10 + 18 = 32
    // ||A|| = sqrt(14), ||B|| = sqrt(77)
    const expected = 32 / (Math.sqrt(14) * Math.sqrt(77));
    const score = cosineSimilarity([1, 2, 3], [4, 5, 6]);
    assert.ok(Math.abs(score - expected) < 1e-10);
  });

  it('returns 0 safely when either vector has zero magnitude', () => {
    assert.equal(cosineSimilarity([0, 0, 0], [1, 2, 3]), 0);
    assert.equal(cosineSimilarity([1, 2, 3], [0, 0, 0]), 0);
  });

  it('throws an error for empty vectors', () => {
    assert.throws(() => cosineSimilarity([], []), /must not be empty/i);
  });

  it('throws an error for mismatched vector dimensions', () => {
    assert.throws(() => cosineSimilarity([1, 2], [1, 2, 3]), /dimension mismatch/i);
  });

  it('throws an error for invalid numerical values', () => {
    assert.throws(() => cosineSimilarity([1, NaN], [1, 2]), /invalid numerical value/i);
    assert.throws(() => cosineSimilarity([1, Infinity], [1, 2]), /invalid numerical value/i);
    assert.throws(() => cosineSimilarity([1, '2'], [1, 2]), /invalid numerical value/i);
  });

  it('throws an error for non-array inputs', () => {
    assert.throws(() => cosineSimilarity(null, [1, 2]), /must be arrays/i);
    assert.throws(() => cosineSimilarity([1, 2], 'not-an-array'), /must be arrays/i);
  });
});
