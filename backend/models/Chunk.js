import mongoose from 'mongoose';

const chunkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
      index: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    text: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Embedding must be a non-empty array of numbers',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for retrieving a user's document chunks in order
chunkSchema.index({ userId: 1, documentId: 1, chunkIndex: 1 });

const Chunk = mongoose.model('Chunk', chunkSchema);

export default Chunk;
