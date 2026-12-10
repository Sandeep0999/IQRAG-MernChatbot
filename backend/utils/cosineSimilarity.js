/**
 * Cosine Similarity Utility for !QRAG
 *
 * Formula:
 *   Cosine Similarity = (A · B) / (||A|| × ||B||)
 *
 * Measures the cosine of the angle between two embedding vectors:
 *   1.0  -> identical direction (very high semantic similarity)
 *   0.0  -> orthogonal (unrelated)
 *  -1.0  -> opposite direction
 */

/**
 * Calculates the cosine similarity between two equal-length numerical vectors.
 *
 * @param {number[]} vectorA - First embedding vector.
 * @param {number[]} vectorB - Second embedding vector.
 * @returns {number} Cosine similarity score in [-1, 1], or 0 when either vector has zero magnitude.
 * @throws {Error} When vectors are not arrays, are empty, have different lengths, or contain non-finite numbers.
 */
export function cosineSimilarity(vectorA, vectorB) {
  if (!Array.isArray(vectorA) || !Array.isArray(vectorB)) {
    throw new Error('Both vectors must be arrays of numbers.');
  }

  if (vectorA.length === 0 || vectorB.length === 0) {
    throw new Error('Vectors must not be empty.');
  }

  if (vectorA.length !== vectorB.length) {
    throw new Error(
      `Vector dimension mismatch: expected equal lengths, got ${vectorA.length} and ${vectorB.length}.`
    );
  }

  let dotProduct = 0;
  let magnitudeASquared = 0;
  let magnitudeBSquared = 0;

  for (let i = 0; i < vectorA.length; i += 1) {
    const valA = vectorA[i];
    const valB = vectorB[i];

    if (typeof valA !== 'number' || typeof valB !== 'number' || !Number.isFinite(valA) || !Number.isFinite(valB)) {
      throw new Error(`Invalid numerical value in vector at index ${i}.`);
    }

    dotProduct += valA * valB;
    magnitudeASquared += valA * valA;
    magnitudeBSquared += valB * valB;
  }

  const magnitudeA = Math.sqrt(magnitudeASquared);
  const magnitudeB = Math.sqrt(magnitudeBSquared);

  // Avoid division by zero if either vector is all zeros
  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  const similarity = dotProduct / (magnitudeA * magnitudeB);

  // Clamp tiny floating-point rounding drift such as 1.0000000000000002
  return Math.max(-1, Math.min(1, similarity));
}
