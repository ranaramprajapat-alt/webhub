# WebHub — GitHub-Connected Web Project Sharing Platform

WebHub is a full-stack, developer-focused platform where creators showcase their web applications, portfolios, and dashboards directly connected to their GitHub repositories.

> **GitHub is the single source of truth for source code.** WebHub stores application metadata, project references, live deployment URLs, and community interaction data (likes, bookmarks, comments, views, analytics).

---

## 🌟 Key Features

- 🔗 **GitHub Integration**: Connect via GitHub OAuth or PAT to list repositories, auto-detect technologies, and read README documentation.
- 🚀 **Import Project Workflow**: Select a repository, auto-detect language & framework badges, configure custom title, description, category, and live deployment URL.
- 🖥️ **Sandboxed Live Preview**: Embed live website deployments (`github.io`, Vercel, Netlify) with responsive device viewports ([Desktop], [Tablet], [Mobile], [Fullscreen]).
- 💻 **Monaco Code Viewer**: Explore repository file trees and read source files with syntax highlighting (TSX, TS, JS, CSS, JSON, Markdown, Python).
- 🔍 **Discovery & Search**: Multi-field search, category filters, tech stack tags, and deterministic trending ranking algorithms.
- ❤️ **Social Interactions**: Like, bookmark, comment, view count throttling, and social sharing.
- 📊 **Creator Dashboard**: Track total projects, views over time, likes, bookmarks, and execute one-click GitHub metadata syncs.
- 🛡️ **Admin Moderation**: Platform statistics, user status management (suspend/restore), project curation (featured tags), and reports queue.

---

## 📁 Repository Monorepo Structure

```text
webhub/
├── backend/                  # Node.js + Express + TypeScript REST API
│   ├── prisma/               # Database Schema (SQLite / PostgreSQL) & Seed Script
│   └── src/                  # Controllers, Routes, GitHub Utils & Auth Middleware
├── frontend/                 # React + Vite + Tailwind CSS + Monaco Editor
│   └── src/                  # Components, Pages, Context & API Client
├── docs/                     # Full Documentation (API, Architecture, Security, Deployment)
├── docker-compose.yml        # Docker production deployment compose configuration
└── README.md
```

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18+)
- npm or yarn

### 1. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Setup Database & Run Migrations

```bash
cd ../backend

# Generate Prisma Client & Push Database Schema (SQLite default for zero-config local run)
npm run prisma:db:push

# Seed initial categories, demo users, and showcase projects
npm run prisma:seed
```

### 3. Start Development Servers

```bash
# Start backend server (runs on http://localhost:5000)
cd backend
npm run dev

# In another terminal window, start frontend dev server (runs on http://localhost:3000)
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser!

---

## 🔐 Environment Variables Configuration

Copy `.env.example` to `.env` or set environment variables:

```env
NODE_ENV=development
PORT=5000
BACKEND_URL=http://localhost:5000
FRONTEND_URL=http://localhost:3000
JWT_SECRET=super_secret_jwt_key_webhub_2026_dev_mode
DATABASE_URL="file:./dev.db"

# GitHub OAuth App Credentials (Optional for local testing)
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_CALLBACK_URL=http://localhost:5000/api/github/callback
```

---

## 📖 Documentation

- [API Specification](docs/API.md)
- [Architecture & Principles](docs/ARCHITECTURE.md)
- [GitHub Integration Guide](docs/GITHUB-INTEGRATION.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Security Model](docs/SECURITY.md)
