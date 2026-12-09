import type { Request, Response } from 'express';
import { createApiApp, ensureAppReady } from '../server/app.ts';

const app = createApiApp();

export default async function handler(req: Request, res: Response) {
  await ensureAppReady();
  return app(req, res);
}
