# !QRAG Frontend — Upload. Ask. Understand.

A clean, responsive React + Vite + Tailwind CSS frontend for **!QRAG – Intelligent Document Assistant**, connected to the Express + MongoDB + Gemini + Groq RAG backend.

## Features

- **Editorial Landing Page (`/`)**: Sticky navigation, hero with live product preview, capabilities grid, 3-step workflow, and reduced-motion-aware scroll reveals.
- **Authentication (`/login`, `/signup`)**: Form validation, password visibility toggle, Remember Me persistence (`localStorage` vs `sessionStorage`), and JWT integration.
- **Conversational RAG Chat (`/chat`)**:
  - Gemini-inspired floating multiline prompt composer (`Enter` to send, `Shift + Enter` for newline) with document context selector and quick PDF upload modal.
  - Dedicated conversation scroll container with smart auto-scroll preservation (never forces scroll when reading older messages) and a "Latest messages" jump button.
  - Full Markdown rendering (`react-markdown`, `remark-gfm`, `rehype-highlight`) with syntax-highlighted code blocks, copy buttons, tables, and expandable retrieved chunk citations.
  - Clear conversation history ("New chat") with confirmation modal.
- **Knowledge Base Management (`/documents`)**:
  - Natural page-level scrolling with sticky header.
  - Drag-and-drop PDF upload zone (100 MB limit, `.pdf` validation, live upload progress, and processing feedback).
  - Search and status filtering (`All`, `Indexed`, `Processing`, `Failed`).
  - Responsive desktop table & mobile card layout, metadata details modal, and delete confirmation.
- **Theme System**: Light, Dark, and System preference modes persisted in `localStorage`.

## Setup & Execution

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and connects to `VITE_API_BASE_URL` (default `http://localhost:5000/api`).

To build for production:

```bash
cd frontend
npm run build
```
