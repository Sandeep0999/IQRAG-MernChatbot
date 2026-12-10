import path from 'node:path';
import { pathToFileURL } from 'node:url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import documentRoutes from './routes/documentRoutes.js';

dotenv.config();

/**
 * Validates required environment variables during startup so misconfigurations
 * are caught immediately with clear guidance.
 */
function validateEnvironment() {
  const requiredVars = ['MONGODB_URI', 'JWT_SECRET'];
  const missingRequired = requiredVars.filter((key) => !process.env[key]);

  if (missingRequired.length > 0) {
    console.error(
      `[Startup Error] Missing required environment variables: ${missingRequired.join(', ')}`
    );
    console.error('Copy .env.example to .env and fill in the required values.');
    process.exit(1);
  }

  if (process.env.JWT_SECRET === 'replace_with_a_secure_secret') {
    console.warn(
      '[Startup Warning] JWT_SECRET is using the placeholder value. Replace it with a strong secret.'
    );
  }

  const aiVars = [
    { key: 'GEMINI_API_KEY', placeholder: 'your_gemini_api_key' },
    { key: 'GROQ_API_KEY', placeholder: 'your_groq_api_key' },
  ];

  for (const { key, placeholder } of aiVars) {
    if (!process.env[key] || process.env[key] === placeholder) {
      console.warn(
        `[Startup Warning] ${key} is not configured. PDF embedding and AI chat endpoints require a valid key.`
      );
    }
  }

  if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_URL) {
    console.warn(
      '[Startup Warning] CLIENT_URL is not set. Set CLIENT_URL to your deployed frontend URL so CORS works in production.'
    );
  }
}

export function createApp() {
  const app = express();

  // Required behind reverse proxies (e.g., Render) so express-rate-limit reads real client IPs
  app.set('trust proxy', 1);

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests with no Origin header (e.g., Postman, curl) or allowed frontend URLs
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError('Not allowed by CORS policy.', 403));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Health Check API
  app.get('/api/health', (_req, res) => {
    const dbStates = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    res.status(200).json({
      success: true,
      app: '!QRAG',
      tagline: 'Upload. Ask. Understand.',
      status: 'ok',
      database: dbStates[mongoose.connection.readyState] || 'unknown',
      timestamp: new Date().toISOString(),
    });
  });

  // Application API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/chat', chatRoutes);

  // 404 & Centralized Error Middleware
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function startServer() {
  validateEnvironment();

  const PORT = Number(process.env.PORT) || 5000;

  try {
    await connectDB();
  } catch {
    console.error('[Startup Error] Unable to start server without a MongoDB connection.');
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`!QRAG backend ("Upload. Ask. Understand.") listening on port ${PORT}`);
  });

  // Allow up to 5 minutes for large PDF uploads and batch embedding generation
  server.requestTimeout = 300000;
}

// Only auto-start when executed directly (allows importing createApp in tests)
const isDirectRun =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase() ===
    import.meta.url.toLowerCase();

if (isDirectRun) {
  startServer();
}
