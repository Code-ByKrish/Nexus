# NEXUS — The Internet Within Your Workspace

An interconnected MERN-stack digital workspace where users organize their personal and team life—uniting **Notes & Collaborative Docs**, **Bookmarks & Resources**, **Tasks & Projects**, **Customisable Dashboards**, **Global Search (`Ctrl+K`)**, **Real-Time Collaboration (Socket.IO)**, and a **Visual Knowledge Graph** connecting notes, projects, bookmarks, tasks, and people.

## Tech Stack
- **Frontend**: React 18, Vite, Lucide Icons, Socket.IO Client
- **Backend**: Node.js, Express, Socket.IO, JWT Auth (`bcryptjs` + `jsonwebtoken`)
- **Database**: MongoDB (via Mongoose when `MONGO_URI` is set) with an automatic persistent local JSON store fallback (`server/src/data/nexus-db.json`) so it runs out of the box.

## Running Locally

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Start Backend & Frontend (in separate terminals)
```bash
# Terminal 1 — Express + Socket.IO API (port 5000)
npm run dev:server

# Terminal 2 — Vite React Client (port 5173)
npm run dev:client
```

### 3. Production Build & Single-Server Mode
```bash
npm run build
npm start
```

## Demo Login
Click **"Launch Demo Workspace (Alex Mercer)"** on the sign-in screen, or sign in with:
- **Email**: `alex@nexus.app`
- **Password**: `nexus123`
