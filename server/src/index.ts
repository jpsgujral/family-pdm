import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import cron from 'node-cron';
import { config } from './config.js';
import { initDb } from './db.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import familyRoutes from './routes/family.js';
import documentRoutes from './routes/documents.js';
import notificationRoutes from './routes/notifications.js';
import { requireAuth } from './middleware/auth.js';
import { registerSseClient } from './services/realtimeService.js';
import { runReminderCheck } from './services/reminderService.js';

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: false }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get('/api/events', requireAuth, registerSseClient);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/family-members', familyRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/notifications', notificationRoutes);

// Serve built frontend in production
const clientDist = path.resolve(process.cwd(), '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

async function start() {
  await initDb();

  app.listen(config.port, () => {
    console.log(`[Server] FamilyVault PDM running on http://localhost:${config.port}`);

    runReminderCheck(false).then((summary) => {
      console.log('[Reminders] Startup check:', summary);
    });

    cron.schedule('0 8,14,20 * * *', () => {
      runReminderCheck(false).then((summary) => {
        console.log('[Reminders] Scheduled check:', summary);
      });
    });
  });
}

start().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
