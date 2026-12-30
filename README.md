# Personal Maintenance System (PMS)

[![CI](https://github.com/swayamshukla/Personal-Maintenance-System/actions/workflows/ci.yml/badge.svg)](https://github.com/swayamshukla/Personal-Maintenance-System/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/Status-Active-indigo)

A full-stack, responsive personal productivity and lifestyle management web application built with **React (Vite)**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**.

Manage your documents, photos, notes, tasks, daily habits, expenses, focused work sessions, and gym workouts from one secure, centralized dashboard — with light/dark mode, **5 selectable accent color palettes**, and complete per-user data isolation.

---

## Features

- **Authentication & Security** — Registration, login, bcrypt password hashing (12 rounds), stateless JWT authentication, protected routes, Helmet headers, auth rate limiting, and strict user-level data isolation across all APIs and uploaded files.
- **Dashboard** — Time-aware greeting with live clock, dynamic KPI cards (Documents, Pictures, Notes, Working Hours, Gym Activities), weekly productivity area chart (Recharts), recent activity feed, and quick actions.
- **Document Management** — Upload PDF, DOCX, and PPTX files (max 20 MB), inline PDF preview, protected file downloads, edit metadata, delete (also cleans up stored file), search, and category filtering (`Personal`, `Academic`, `Professional`, `Financial`, `Other`).
- **Picture Gallery** — Upload up to 10 images at once (`JPG`, `PNG`, `WEBP`, `GIF`), organize into custom albums, responsive grid, full-screen lightbox preview with keyboard navigation (`←`/`→`/`Esc`), download, search, and delete.
- **Notes Management** — Create, edit, delete, search, sort (Recently Updated / Newest / Title), copy to clipboard, pin/unpin notes to the top, assign categories and tags, filter by tag/category, and view creation & modification timestamps.
- **Work Time Tracker** — Refresh-safe live timer backed by MongoDB (`running` / `paused` / `completed` states + server timestamp sync), header mini-timer indicator visible across all pages, daily focus goal progress bar, manual offline session logging, CSV export, work categories (`Study`, `Coding`, `Project`, `Personal`, `Other`), daily/weekly/total stats, Recharts bar & pie charts, and full session history.
- **Gym Activity Tracker** — Log workouts with exercise name, category, sets, reps, weight (kg), duration (min), optional calories burned, workout date, and notes. Includes automatic Personal Record (**PR**) detection, CSV export, weekly duration & volume progress charts, search, edit, and delete.
- **Activity History** — Centralized chronological feed across all 5 modules with type filters, live counts, date range filters, and search.
- **Daily Habits & Streaks** — Track daily habits with a 7-day interactive check-in matrix, color tags, weekly completion targets, automatic current & best streak calculation, and category filtering.
- **Expense & Budget Tracker** — Track personal income and expenses, live net balance KPIs, 6-month cashflow bar chart, category spending breakdown pie chart, filters, and CSV export.
- **LeetCode & Codeforces Vault** — Paste and store your DSA/CP code solutions and approach notes with platform tags (`LeetCode`, `Codeforces`, `Other`), problem ID & URL, difficulty / CF rating, language, time & space complexity, topic chips, status (`Solved`, `Attempted`, `Revisit`), line-numbered code viewer with one-click copy, search, and CSV export.
- **Tasks & To-Do Manager** — Create tasks with priorities (`low`/`medium`/`high`), statuses (`todo`/`in_progress`/`done`), categories, optional due dates, automatic overdue badges, and one-click completion toggle.
- **Full JSON Data Backup** — Download a portable JSON snapshot of all personal records directly from Account Settings (`GET /api/export/json`).
- **Global Search (`Ctrl+K` / `Cmd+K`)** — Instant command palette searching across documents, pictures, notes, workouts, habits, expenses, and tasks with strict user isolation.
- **Account Settings** — Update profile name, change password securely, and permanently delete account with cascading cleanup of all database records and stored files.
- **UI/UX & Polish** — Light & dark mode, 5 customizable accent themes (Indigo, Emerald, Violet, Ocean, Rose), shimmer skeleton loaders, animated SVG progress rings, 28-day habit consistency heatmap, muscle group pie chart, spending limit alert bar, daily motivation banner, drag-and-drop uploads, route-based code splitting (`React.lazy`), React Error Boundary, keyboard shortcuts guide (`?`), and accessible modals.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite 6, Tailwind CSS 3, React Router 6, Axios, Lucide React, Recharts, React Hot Toast |
| Backend | Node.js, Express.js, Mongoose, Zod, Multer, JWT, bcryptjs, Helmet, CORS, Morgan |
| Database | MongoDB |
| File Storage | Cloudinary (optional) or secure authenticated local disk storage fallback |

---

## Project Structure

```text
Personal-Maintenance-System/
├── backend/
│   ├── src/
│   │   ├── config/          # env, db, Cloudinary/local storage adapter
│   │   ├── controllers/     # Route business logic
│   │   ├── middleware/      # JWT auth, Multer upload validation, Zod validation, errors
│   │   ├── models/          # User, Document, Picture, Note, WorkSession, Workout, Activity
│   │   ├── routes/          # Express REST routes
│   │   ├── utils/           # Activity logger & helpers
│   │   ├── app.js
│   │   └── server.js
│   ├── uploads/             # Local file storage fallback (private, not statically served)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client with JWT interceptor & blob helpers
│   │   ├── components/      # Layout, Modal, ConfirmDialog, AuthImage, EmptyState, etc.
│   │   ├── context/         # AuthContext, ThemeContext, TimerContext
│   │   ├── pages/           # All application pages
│   │   ├── utils/           # Formatters
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** v18+ (tested on v24)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a free **MongoDB Atlas** connection string

### 1. Configure Environment Variables

Copy the example env files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/personal_maintenance_system
JWT_SECRET=replace_with_a_long_random_secret_key_min_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional Cloudinary Storage (leave blank to use local disk storage fallback)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

> **Storage Fallback:** When Cloudinary credentials are left blank, uploaded documents and pictures are automatically stored inside `backend/uploads/` and served strictly through JWT-authenticated API endpoints (`/api/documents/:id/file` and `/api/pictures/:id/file`), so no user can access another user's files.

### 2. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Run Both Servers

Open two terminals:

**Terminal 1 — Backend (http://localhost:5000)**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (http://localhost:5173)**
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser, register a new account, and start using PMS.

---

## Automated Tests, Seed Data & Docker

### Run Backend Tests
```bash
cd backend
npm test
```

### Seed Demo Account (Optional)
Populate realistic sample notes, work sessions, workouts, and activities:
```bash
cd backend
npm run seed
```
Credentials created: `demo@pms.local` / `Password123!`

### Run with Docker Compose
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000/api`
- OpenAPI Specification: `backend/docs/openapi.yaml`

---

## REST API Overview

All endpoints except `/api/health`, `/api/auth/register`, and `/api/auth/login` require `Authorization: Bearer <token>`.

| Module | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile` |
| Dashboard | `GET /api/dashboard/summary` |
| Documents | `GET /api/documents`, `POST /api/documents`, `GET /api/documents/:id/file`, `PUT /api/documents/:id`, `DELETE /api/documents/:id` |
| Pictures | `GET /api/pictures`, `POST /api/pictures`, `GET /api/pictures/:id/file`, `PUT /api/pictures/:id`, `DELETE /api/pictures/:id` |
| Notes | `GET /api/notes`, `POST /api/notes`, `PUT /api/notes/:id`, `PATCH /api/notes/:id/pin`, `DELETE /api/notes/:id` |
| Work Tracker | `GET /api/work/active`, `GET /api/work/history`, `POST /api/work/start`, `PATCH /api/work/:id/pause`, `PATCH /api/work/:id/resume`, `PATCH /api/work/:id`, `POST /api/work/:id/stop`, `DELETE /api/work/:id` |
| Gym Tracker | `GET /api/workouts`, `POST /api/workouts`, `PUT /api/workouts/:id`, `DELETE /api/workouts/:id` |
| Activity | `GET /api/activities` |

---

## Production Deployment Notes

1. **Database:** Provision a **MongoDB Atlas** cluster and set `MONGODB_URI`.
2. **Storage:** Configure **Cloudinary** (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) so uploaded files persist across ephemeral container restarts.
3. **Backend:** Deploy `backend/` to Render, Railway, or Fly.io with `NODE_ENV=production`, a strong `JWT_SECRET`, and `CLIENT_URL` set to your deployed frontend origin.
4. **Frontend:** Build with `npm run build` in `frontend/` and deploy `frontend/dist` to Vercel or Netlify with `VITE_API_URL=https://your-backend-url/api`.
