# !QRAG – Intelligent Document Assistant

**Tagline:** *Upload. Ask. Understand.*

!QRAG is a MERN-based Retrieval-Augmented Generation (RAG) backend built with **Node.js**, **Express.js**, **MongoDB**, **Gemini Embeddings**, and **Groq LLM**. It allows authenticated users to upload text-based PDF documents, index their contents as vector embeddings, and ask natural-language questions grounded strictly in their uploaded document.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Problem Statement](#problem-statement)
3. [Project Objectives](#project-objectives)
4. [Technology Stack](#technology-stack)
5. [Main Features](#main-features)
6. [Backend Architecture](#backend-architecture)
7. [Database Models](#database-models)
8. [Authentication Workflow](#authentication-workflow)
9. [PDF Processing Workflow](#pdf-processing-workflow)
10. [RAG Pipeline](#rag-pipeline)
11. [Core RAG Concepts Explained](#core-rag-concepts-explained)
12. [REST API Documentation](#rest-api-documentation)
13. [Environment Variables & API Keys](#environment-variables--api-keys)
14. [Installation & Execution](#installation--execution)
15. [Testing](#testing)
16. [Project Limitations & Data Notice](#project-limitations--data-notice)
17. [Future Scope](#future-scope)

---

## Project Overview

Students, researchers, and professionals frequently work with lengthy PDF notes, textbooks, and reports. Manually searching for specific explanations inside large files is slow, while general AI chatbots often hallucinate or lack access to private documents.

**!QRAG** solves this by implementing a clean, genuine **Retrieval-Augmented Generation (RAG)** pipeline from scratch without heavy agent frameworks or separate vector databases. Every user has private access to their own documents and chat history.

## Problem Statement

- General-purpose LLMs cannot answer questions about private or course-specific PDFs unless the content is supplied.
- Sending an entire 50-page PDF in every prompt exceeds token limits, increases latency, and degrades answer accuracy.
- Keyword search (`Ctrl+F`) fails when the user's phrasing differs from the exact words in the PDF.

## Project Objectives

- Build a secure, JWT-authenticated Node.js + Express + MongoDB backend (`qrag-backend`).
- Extract and clean text from uploaded PDF documents with proper validation and error handling.
- Split text into overlapping chunks and convert them into real vector embeddings using the Gemini Embedding API.
- Implement cosine similarity search in plain JavaScript to retrieve the top relevant chunks.
- Generate grounded answers using Groq's LLM with strict anti-hallucination and prompt-injection defenses.
- Persist per-document chat history and retrieved source excerpts in MongoDB.

---

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| Runtime | Node.js (ES Modules) | Server runtime |
| Framework | Express.js | REST API routing & middleware |
| Database | MongoDB + Mongoose | Users, documents, chunks, embeddings, chat messages |
| Authentication | JSON Web Token (JWT) + bcryptjs | Password hashing & 7-day Bearer token auth |
| File Upload | Multer (Memory Storage) | Single PDF upload handling up to 100 MB |
| PDF Extraction | `pdf-parse` | Extracting plain text from text-based PDFs |
| Embeddings | `@google/genai` (Gemini Embedding API) | Converting chunks and questions into vectors |
| LLM Inference | `groq-sdk` | Fast grounded answer generation |
| Security & Ops | `cors`, `express-rate-limit`, `dotenv`, `nodemon` | CORS protection, rate limiting, env config, dev reload |

---

## Main Features

- **User Authentication:** Register, log in, and fetch authenticated profile (`bcryptjs` hashing + 7-day JWT).
- **Strict Ownership Isolation:** Every document, vector chunk, and chat message is tied to `userId`.
- **PDF Validation:** Verifies `.pdf` extension, `application/pdf` MIME type, `%PDF-` file signature, 100 MB upload limit, concurrency limits, and processing text/chunk limits.
- **Graceful Edge-Case Handling:** Detects empty, scanned (no text), encrypted, and corrupted PDFs cleanly without OCR.
- **Genuine RAG Pipeline:** Real Gemini embeddings + manual JavaScript cosine similarity + Groq LLM answer generation.
- **Source References:** Returns the retrieved `chunkIndex` and `text` excerpts alongside each answer.
- **Chat History Management:** Saves chronological Q&A per document and supports clearing history ("New Chat").

---

## Backend Architecture

The backend follows a clean, beginner-friendly **MVC + Services** architecture:

```text
backend/
├── config/
│   └── db.js                      # MongoDB connection setup
├── controllers/
│   ├── authController.js          # Register, login, /me handlers
│   ├── documentController.js      # Upload, list, get, delete document handlers
│   └── chatController.js          # Ask question, get/clear chat history handlers
├── models/
│   ├── User.js                    # User schema (unique email, hashed password)
│   ├── Document.js                # Document metadata & processing status
│   ├── Chunk.js                   # Text chunks + numerical embedding vectors
│   └── Message.js                 # User & assistant chat history + retrieved sources
├── routes/
│   ├── authRoutes.js              # /api/auth/* routes + auth rate limiter
│   ├── documentRoutes.js          # /api/documents/* protected routes
│   └── chatRoutes.js              # /api/chat/* protected routes
├── middleware/
│   ├── authMiddleware.js          # Bearer JWT verification
│   ├── uploadMiddleware.js        # Multer memory upload, PDF filter, concurrency limit
│   └── errorMiddleware.js         # AppError class, 404 handler, centralized error handler
├── services/
│   ├── pdfService.js              # pdf-parse text extraction & validation
│   ├── embeddingService.js        # Gemini Embedding API integration
│   ├── llmService.js              # Groq SDK chat completion integration
│   └── ragService.js              # Orchestrates ingestion & Q&A pipelines
├── utils/
│   ├── textChunker.js             # Whitespace normalization & overlapping text chunker
│   └── cosineSimilarity.js        # Manual dot-product & magnitude cosine similarity
├── tests/
│   ├── textChunker.test.js        # Unit tests for chunking & overlap
│   └── cosineSimilarity.test.js   # Unit tests for cosine similarity math & edge cases
├── postman/
│   └── QRAG.postman_collection.json
├── server.js                      # Express app setup, CORS, health check, startup
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## Database Models

Database name: `qrag`

1. **`User`**: `name`, `email` (unique, normalized lowercase), `password` (bcrypt hash, `select: false`), `timestamps`.
2. **`Document`**: `userId` (ref `User`), `originalName`, `fileSize`, `status` (`processing` | `ready` | `failed`), `timestamps`. Indexed on `{ userId: 1, createdAt: -1 }`.
3. **`Chunk`**: `userId` (ref `User`), `documentId` (ref `Document`), `chunkIndex`, `text`, `embedding` (`[Number]`), `timestamps`. Indexed on `{ userId: 1, documentId: 1, chunkIndex: 1 }`.
4. **`Message`**: `userId` (ref `User`), `documentId` (ref `Document`), `role` (`user` | `assistant`), `content`, `sources` (`[{ chunkIndex, text }]`), `timestamps`. Indexed on `{ userId: 1, documentId: 1, createdAt: 1 }`.

---

## Authentication Workflow

1. **Register (`POST /api/auth/register`)**: Validates `name`, email format, and password length (`>= 8`), checks for duplicate normalized email, hashes password with `bcryptjs`, and saves the user.
2. **Login (`POST /api/auth/login`)**: Verifies credentials with `bcrypt.compare`, signs a JWT with `JWT_SECRET` expiring in `7d`, and returns `{ success, token, user }`.
3. **Protected Requests**: Clients send `Authorization: Bearer <token>`. The `protect` middleware verifies the JWT, loads the user, and attaches `req.userId` and `req.user`.

---

## PDF Processing Workflow

1. Verify authenticated user and upload concurrency slot (max 3 concurrent in-memory uploads).
2. Validate `.pdf` extension, `application/pdf` MIME type, file size (`<= 100 MB`), and `%PDF-` binary signature.
3. Create a `Document` record with `status: "processing"`.
4. Extract text via `pdf-parse` (`PDFParse`) and reject empty, encrypted, or scanned PDFs.
5. Enforce processing guardrails (`MAX_EXTRACTED_TEXT_LENGTH = 500,000` characters, `MAX_CHUNKS_PER_DOCUMENT = 600`).
6. Clean text and split into overlapping chunks (`CHUNK_SIZE = 1000`, `CHUNK_OVERLAP = 150`).
7. Generate Gemini embeddings in small batches (`RETRIEVAL_DOCUMENT` task type).
8. Store all `Chunk` records in MongoDB and update `Document.status = "ready"`.
9. On any failure, clean up partial chunks and set `Document.status = "failed"`.

---

## RAG Pipeline

### Document Ingestion Pipeline

```text
PDF Upload -> PDF Text Extraction -> Text Cleaning -> Text Chunking
-> Gemini Embedding API -> Store Chunks & Embeddings in MongoDB -> Document Ready
```

### Question Answering Pipeline

```text
User Question -> Generate Question Embedding (RETRIEVAL_QUERY)
-> Retrieve User's Document Embeddings from MongoDB -> Calculate Cosine Similarity
-> Select Top 5 Relevant Chunks -> Build Context -> Send Context + Question to Groq LLM
-> Generate Grounded Answer -> Save Chat History -> Return Answer & Retrieved Sources
```

---

## Core RAG Concepts Explained

### 1. Text Chunking & Overlap
- **Why chunk?** Embedding models and LLMs work best on focused passages rather than entire books. Smaller chunks (~1,000 characters) allow precise retrieval of just the paragraphs relevant to a question.
- **Why overlap?** Cutting strictly every 1,000 characters can split a key sentence or concept across two chunks. Repeating ~150 characters between adjacent chunks preserves boundary context. `chunkText()` also prefers splitting at sentence (`.`, `!`, `?`) or word boundaries.

### 2. Vector Embeddings
An embedding turns text into a fixed-length list of numbers (for example, 768 dimensions) representing semantic meaning. Texts with similar ideas (even using different synonyms) produce vectors pointing in similar directions. !QRAG uses Gemini's `gemini-embedding-001` with `RETRIEVAL_DOCUMENT` for stored chunks and `RETRIEVAL_QUERY` for user questions.

### 3. Cosine Similarity
!QRAG computes cosine similarity manually in JavaScript (`utils/cosineSimilarity.js`):

$$\text{Cosine Similarity} = \frac{A \cdot B}{\|A\| \times \|B\|}$$

- `1.0` means vectors point in the exact same direction (highest relevance).
- `0.0` means vectors are orthogonal (unrelated).
- `-1.0` means opposite directions.

The implementation safely handles zero-magnitude vectors (returns `0`) and rejects empty, mismatched-dimension, or non-numeric vectors.

---

## REST API Documentation

Base URL: `http://localhost:5000/api`

### Health Check
- `GET /api/health` — Returns server and MongoDB connection status.

### Authentication
- `POST /api/auth/register` — Body: `{ name, email, password }` -> `201` `{ success: true, message: "Registration successful" }`
- `POST /api/auth/login` — Body: `{ email, password }` -> `200` `{ success: true, token, user }`
- `GET /api/auth/me` *(Protected)* — Returns `{ success: true, user }`

### Documents *(All Protected)*
- `POST /api/documents/upload` — `multipart/form-data` with field `file` -> `201` `{ success: true, document }`
- `GET /api/documents` — Lists authenticated user's documents -> `200` `{ success: true, documents }`
- `GET /api/documents/:id` — Returns single owned document -> `200` `{ success: true, document }`
- `DELETE /api/documents/:id` — Deletes document, its chunks, and its chat messages -> `200` `{ success: true, message: "Deleted successfully" }`

### Chat *(All Protected)*
- `POST /api/chat/ask` — Body: `{ documentId, question }` -> `200` `{ success: true, answer, sources }`
- `GET /api/chat/history/:documentId` — Returns chronological messages -> `200` `{ success: true, messages }`
- `DELETE /api/chat/history/:documentId` — Clears chat history for the document -> `200` `{ success: true, message: "Deleted successfully" }`

### Error Format & Status Codes
All errors return `{ "success": false, "message": "Clear error message" }` using standard HTTP codes: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `413`, `429`, `500`, `502`, `503`.

---

## Environment Variables & API Keys

Copy `.env.example` to `.env` inside `backend/`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/qrag
JWT_SECRET=replace_with_a_secure_secret
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GEMINI_API_KEY=your_gemini_api_key
EMBEDDING_MODEL=gemini-embedding-001
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE_MB=100
CHUNK_SIZE=1000
CHUNK_OVERLAP=150
TOP_K=5
```

### Obtaining API Keys
1. **Gemini API Key (`GEMINI_API_KEY`)**:
   - Visit [Google AI Studio](https://aistudio.google.com/apikey) and sign in with your Google account.
   - Click **Create API Key** and copy it into `GEMINI_API_KEY`.
   - Default supported embedding model: `gemini-embedding-001`.
2. **Groq API Key (`GROQ_API_KEY`)**:
   - Visit [Groq Console](https://console.groq.com/keys) and sign in.
   - Generate a new API key and copy it into `GROQ_API_KEY`.
   - Default supported chat model: `openai/gpt-oss-120b` (configurable via `GROQ_MODEL`).

---

## Installation & Execution

1. **Prerequisites:** Node.js v20+ and a running MongoDB instance (local MongoDB Community Server or MongoDB Atlas URI).
2. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```
3. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and `GROQ_API_KEY`.
4. **Run in development mode (with nodemon):**
   ```bash
   npm run dev
   ```
5. **Run in production mode:**
   ```bash
   npm start
   ```

The API server runs on `http://localhost:5000`.

---

## Testing

### Unit Tests (Chunking & Cosine Similarity)
```bash
cd backend
npm test
```

### Postman Collection
Import `backend/postman/QRAG.postman_collection.json` into Postman:
1. Run **Health Check** to confirm the server and MongoDB are up.
2. Run **Register User**, then **Login User** (automatically stores `{{token}}`).
3. Run **Upload PDF Document** with a text-based PDF file selected under `file` (automatically stores `{{documentId}}`).
4. Run **Ask Document Question**, **Get Chat History**, **Clear Chat History**, and **Delete Document**.

---

## Project Limitations & Data Notice

- **Text-Based PDFs Only:** The current version supports PDFs with selectable text; scanned image-only PDFs are rejected without OCR.
- **Single-Document Retrieval:** Each chat question searches only the selected document rather than across multiple documents simultaneously.
- **Basic Chat History:** Chat messages are stored chronologically for display; each question is retrieved independently without multi-turn conversational memory.
- **External AI Processing Notice:** When using !QRAG, extracted document text chunks are sent to the **Gemini Embedding API**, and the top retrieved document excerpts plus your question are sent to the **Groq API** to generate answers. Do not upload strictly confidential documents unless permitted by your organization.

---

## Future Scope

- Multi-document querying and folder/collection organization.
- Optional OCR support (e.g., Tesseract) for scanned PDFs.
- Conversational follow-up memory with query rewriting.
- Streaming LLM responses (Server-Sent Events) for real-time typing effect.
- Support for `.docx`, `.txt`, and `.md` files.
