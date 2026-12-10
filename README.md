# !QRAG – Intelligent Document Assistant

**Upload. Ask. Understand.**

!QRAG is a MERN-based Retrieval-Augmented Generation (RAG) chatbot that allows users to register, log in, upload text-based PDF documents (up to 100 MB), and ask questions grounded strictly in their uploaded documents with verifiable source chunk citations.

## Repository Structure

```text
IQRAG/
├── backend/       # Node.js, Express, MongoDB/Mongoose, Gemini Embeddings, Groq LLM
├── frontend/      # React, Vite, Tailwind CSS, Framer Motion, Axios
└── render.yaml    # Render deployment blueprint (Web Service + Static Site)
```

## Quick Start (Local Development)

### 1. Backend

```bash
cd backend
cp .env.example .env
# Add MONGODB_URI, JWT_SECRET, GEMINI_API_KEY, and GROQ_API_KEY to .env
npm install
npm test
npm run dev
```

Runs at `http://localhost:5000` (Health check: `GET /api/health`).

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Runs at `http://localhost:5173`.

## Deploying on Render

This repository includes a [`render.yaml`](./render.yaml) blueprint for deploying:
1. **`qrag-backend`** — Node Web Service (`rootDir: backend`, health check `/api/health`).
2. **`qrag-frontend`** — Static Site (`rootDir: frontend`, publish `dist`, SPA rewrite `/* -> /index.html`).

See [backend/README.md](./backend/README.md) and [frontend/README.md](./frontend/README.md) for detailed documentation.
