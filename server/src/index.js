import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import { Server } from 'socket.io';
import { connectDB, isMongoConnected } from './config/db.js';
import { ensureSeedData } from './data/seed.js';
import { setupSocket } from './socket.js';
import authRoutes from './routes/auth.js';
import workspaceRoutes from './routes/workspaces.js';
import { createEntityRouter } from './routes/entities.js';
import graphRoutes from './routes/graph.js';
import searchAndDashboardRoutes from './routes/searchAndDashboard.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5000;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.set('io', io);
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'NEXUS API',
    database: isMongoConnected() ? 'mongodb' : 'local-json-store',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/notes', createEntityRouter('Note', 'note'));
app.use('/api/projects', createEntityRouter('Project', 'project'));
app.use('/api/bookmarks', createEntityRouter('Bookmark', 'bookmark'));
app.use('/api/tasks', createEntityRouter('Task', 'task'));
app.use('/api/graph', graphRoutes);
app.use('/api', searchAndDashboardRoutes);

// Serve production frontend if built
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

setupSocket(io);

async function start() {
  await connectDB();
  await ensureSeedData();
  server.listen(PORT, () => {
    console.log(`[NEXUS] Server running on http://localhost:${PORT}`);
  });
}

start();
