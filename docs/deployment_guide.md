# WebHub Production Deployment Guide 🚀

This guide provides step-by-step instructions for deploying **WebHub** in an industry-standard, secure, and production-ready environment.

---

## 📋 Prerequisites & Architecture

WebHub consists of 3 primary components:
1. **Frontend**: React + Vite SPA served via high-performance **Nginx**.
2. **Backend**: Express.js REST API using Prisma ORM & TypeScript.
3. **Database**: **PostgreSQL 16** for relational data persistence.

---

## 🐳 Option 1: Docker Compose Deployment (Recommended for VPS / Cloud Instances)

Deploy the entire stack (Postgres + Express API + Nginx SPA) on any Cloud Instance (AWS EC2, DigitalOcean, Hetzner, Linode, Azure) using Docker Compose.

### Step 1: Clone Repository & Create `.env`
```bash
git clone https://github.com/your-username/webhub.git
cd webhub

# Copy environment template
cp .env.example .env
```

### Step 2: Configure Environment Variables
Edit `.env` and configure your production credentials:
```env
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://yourdomain.com
JWT_SECRET=use_a_strong_random_64_character_string
POSTGRES_USER=webhub_user
POSTGRES_PASSWORD=your_strong_postgres_password
POSTGRES_DB=webhub_prod
DATABASE_URL="postgresql://webhub_user:your_strong_postgres_password@postgres:5432/webhub_prod?schema=public"

# GitHub OAuth App credentials
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_CALLBACK_URL=https://yourdomain.com/api/github/callback
```

### Step 3: Launch Production Container Stack
```bash
npm run docker:prod
```
This builds multi-stage Docker images for both backend and frontend and starts PostgreSQL, Express API, and Nginx.

### Step 4: Run Database Migrations & Initial Seed
```bash
docker exec -it webhub-backend npx prisma db push
docker exec -it webhub-backend npx prisma db seed
```

---

## ☁️ Option 2: Cloud PaaS Deployment (Render / Railway / Vercel)

### Backend & Database (Render / Railway)
1. **Database**: Provision a managed PostgreSQL instance on Render or Railway.
2. **Backend Service**:
   - Environment: `Node`
   - Build Command: `npm install --prefix backend && npm run build --prefix backend`
   - Start Command: `npx prisma db push --prefix backend && npm run start --prefix backend`
   - Environment Variables: Add `DATABASE_URL`, `JWT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`.

### Frontend (Vercel / Netlify / Render)
1. Connect frontend repository directory `frontend/`.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Add Environment Variable:
   - `VITE_API_BASE_URL`: `https://your-backend-api-domain.com/api`

---

## 🔒 Security Hardening Checklist

- [x] **SSL / HTTPS**: Configure Let's Encrypt / Certbot or Cloudflare proxy for SSL termination.
- [x] **CORS Rules**: Ensure `FRONTEND_URL` in backend `.env` matches your exact domain.
- [x] **Rate Limiting**: Rate limit set to 500 requests per 15 minutes per IP.
- [x] **Health Checks**: Monitor `/api/health` for automated uptime alerts.
- [x] **Graceful Shutdown**: SIGTERM/SIGINT signal listeners drain DB pools before container teardown.
