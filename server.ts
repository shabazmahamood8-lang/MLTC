import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './server/db/store.ts';
import { ensureBaselineConfiguration } from './server/db/bootstrap.ts';
import { sanitizeMiddleware, csrfOriginGuard } from './server/middleware/security.ts';
import { authenticateOptional } from './server/middleware/auth.ts';
import { startScheduledJobs } from './server/services/cronService.ts';

import authRoutes from './server/routes/auth.ts';
import publicRoutes from './server/routes/public.ts';
import enrollmentRoutes from './server/routes/enrollments.ts';
import paymentRoutes from './server/routes/payments.ts';
import attendanceRoutes from './server/routes/attendance.ts';
import examRoutes from './server/routes/exams.ts';
import adminRoutes from './server/routes/admin.ts';
import mentorRoutes from './server/routes/mentor.ts';

async function startServer() {
  const dbInfo = await connectDatabase();
  await ensureBaselineConfiguration();
  startScheduledJobs();

  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(sanitizeMiddleware);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', databaseMode: dbInfo.mode });
  });

  app.use('/api', csrfOriginGuard);
  app.use('/api', authenticateOptional);

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/enrollments', enrollmentRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/exams', examRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/mentor', mentorRoutes);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) return next();
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mission Language Training Center server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
