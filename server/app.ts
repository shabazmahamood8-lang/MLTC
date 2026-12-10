import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { connectDatabase } from './db/store.ts';
import { ensureBaselineConfiguration } from './db/bootstrap.ts';
import { sanitizeMiddleware, csrfOriginGuard } from './middleware/security.ts';
import { authenticateOptional } from './middleware/auth.ts';
import { runMaintenanceJobs } from './services/cronService.ts';

import authRoutes from './routes/auth.ts';
import publicRoutes from './routes/public.ts';
import enrollmentRoutes from './routes/enrollments.ts';
import paymentRoutes from './routes/payments.ts';
import attendanceRoutes from './routes/attendance.ts';
import examRoutes from './routes/exams.ts';
import adminRoutes from './routes/admin.ts';
import adminImmigrationRoutes from './routes/adminImmigration.ts';
import mentorRoutes from './routes/mentor.ts';

let readyPromise: Promise<{ mode: 'mongodb' | 'local_document_store' }> | null = null;

export function ensureAppReady(): Promise<{ mode: 'mongodb' | 'local_document_store' }> {
  if (!readyPromise) {
    readyPromise = (async () => {
      const dbInfo = await connectDatabase();
      await ensureBaselineConfiguration();
      return dbInfo;
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

export function createApiApp() {
  const app = express();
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

  app.get('/api/health', async (_req, res) => {
    const dbInfo = await ensureAppReady();
    res.json({ status: 'ok', databaseMode: dbInfo.mode });
  });

  app.use('/api', csrfOriginGuard);
  app.use('/api', authenticateOptional);

  app.get('/api/cron/run', async (req, res) => {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = String(req.headers.authorization || '');
    const expected = cronSecret ? `Bearer ${cronSecret}` : '';
    const isCronAuthorized =
      Boolean(cronSecret) &&
      authHeader.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected));
    const isAdminUser = Boolean(req.user && ['super_admin', 'admin'].includes(req.user.role));

    if (!isCronAuthorized && !isAdminUser) {
      return res.status(401).json({ error: 'Unauthorized cron trigger.' });
    }
    await ensureAppReady();
    await runMaintenanceJobs();
    return res.json({ status: 'ok', ranAt: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/enrollments', enrollmentRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/exams', examRoutes);
  app.use('/api/admin/immigration', adminImmigrationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/mentor', mentorRoutes);

  return app;
}
