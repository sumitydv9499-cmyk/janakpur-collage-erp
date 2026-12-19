# Deployment Guide — EduPulse University ERP

## 1. Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set strong production values:
```env
PORT=5000
JWT_SECRET=<strong-random-64-char-secret>
JWT_EXPIRES_IN=24h
CLIENT_ORIGIN=https://your-frontend-domain.com
NODE_ENV=production
DATABASE_URL="postgresql://user:password@host:5432/edupulse_erp?schema=public"
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=https://your-api-domain.com/api
```

## 2. Database Migration (PostgreSQL + Prisma)
When deploying with PostgreSQL:
```bash
cd backend
npm install prisma @prisma/client
npx prisma migrate deploy
node prisma/seed.js
```
The seed script (`backend/prisma/seed.js`) non-destructively imports existing records from `backend/data/*.json`.

## 3. Build & Run

### Frontend Production Build
```bash
cd frontend
npm install
npm run build
```
Serve `frontend/dist/` behind Nginx, Vercel, Netlify, or Express static hosting with SPA fallback (`index.html`).

### Backend Production Start
```bash
cd backend
npm install --omit=dev
npm start
```

## 4. Security & Backup Checklist
- Use HTTPS (TLS) in production and set `CLIENT_ORIGIN` strictly to your frontend origin.
- Rotate `JWT_SECRET` before production launch and remove/change demo accounts (`admin@sms.local`, `teacher@sms.local`, `student@sms.local`).
- Back up `backend/uploads/` and PostgreSQL (or `backend/data/*.json` if running in local JSON mode) daily.
