import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { ENV } from './config/env';
import { authRouter } from './routes/auth';
import { characterRouter } from './routes/character';
import { roomsRouter } from './routes/rooms';
import { economyRouter } from './routes/economy';
import { adminRouter } from './routes/admin';
import { attachSocketServer } from './game/socketServer';
import { startGameLoop } from './game/GameLoop';

const app = express();
const httpServer = http.createServer(app);

app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: false,
    frameguard: false,
  })
);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    max: 600,
    message: { error: 'ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่' },
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'phop-suwan-server', uptime: process.uptime() });
});

app.get('/download/phop-suwan-fixed.zip', (_req, res) => {
  const zipCandidates = [
    path.resolve(process.cwd(), 'phop-suwan-fixed.zip'),
    path.resolve(__dirname, '../../../../phop-suwan-fixed.zip'),
    path.resolve(__dirname, '../../../phop-suwan-fixed.zip'),
  ];
  const zipFile = zipCandidates.find((p) => fs.existsSync(p));
  if (!zipFile) {
    res.status(404).json({ error: 'ไม่พบไฟล์ zip กรุณาติดต่อผู้ดูแลระบบ' });
    return;
  }
  res.download(zipFile, 'phop-suwan-fixed.zip');
});

app.use('/api/auth', authRouter);
app.use('/api/characters', characterRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/economy', economyRouter);
app.use('/api/admin', adminRouter);

// Clean JSON 404 for unknown API paths (never send HTML to apiRequest)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'ไม่พบ API ที่ร้องขอ' });
});

// Serve built Vite client (single-process setup for AI Studio on port 3000)
const clientDistCandidates = [
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(__dirname, '../../../client/dist'),
  path.resolve(process.cwd(), 'apps/client/dist'),
  path.resolve(process.cwd(), '../client/dist'),
];
const clientDistDir = clientDistCandidates.find((p) => fs.existsSync(path.join(p, 'index.html')));

if (clientDistDir) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io') || req.path.startsWith('/download')) return next();
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
} else {
  console.warn('[AI Studio] Client dist not found — build @phop-suwan/client to serve the UI.');
}

// Global Express error handler — always return structured Thai JSON instead of HTML 500
app.use((err: Error & { status?: number; type?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' });
    return;
  }
  console.error('[Server Error]', err?.message || err);
  if (!res.headersSent) {
    res.status(err?.status || 500).json({
      error: err?.message || 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง',
    });
  }
});

process.on('unhandledRejection', (reason) => {
  console.error('[UnhandledRejection]', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[UncaughtException]', err);
});

attachSocketServer(httpServer);
startGameLoop();

httpServer.listen(ENV.PORT, '0.0.0.0', () => {
  console.log(`Phop Suwan Server (HTTP + Socket.io) running on http://0.0.0.0:${ENV.PORT}`);
});
