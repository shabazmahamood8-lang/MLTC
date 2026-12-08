import type { Request, Response, NextFunction } from 'express';

/**
 * Recursively strips MongoDB operator keys ($...) and dotted keys to prevent NoSQL operator injection.
 */
export function sanitizeObject(input: unknown): unknown {
  if (Array.isArray(input)) {
    return input.map(sanitizeObject);
  }
  if (input && typeof input === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeObject(val);
    }
    return clean;
  }
  return input;
}

export function sanitizeMiddleware(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (key.startsWith('$')) {
        delete (req.query as Record<string, unknown>)[key];
      }
    }
  }
  next();
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.baseUrl}:${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
    }
    return next();
  };
}

/**
 * Verifies same-origin or explicit X-Requested-With / Bearer header on mutating API calls.
 */
export function csrfOriginGuard(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }
  // External gateway IPN/callbacks are verified by gateway signature/validation API
  if (req.path.startsWith('/payments/sslcommerz/') || req.path.startsWith('/payments/bkash/callback')) {
    return next();
  }
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
  if (hasBearer || hasCustomHeader) {
    return next();
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.host === host) {
        return next();
      }
    } catch {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
  }
  // Allow same-origin requests without Origin header only if custom header or bearer is absent in curl/forms?
  // Reject cookie-only cross-site mutations lacking custom header or matching origin.
  if (req.cookies?.mltc_session && !hasCustomHeader && !hasBearer) {
    return res.status(403).json({ error: 'CSRF check failed: missing X-Requested-With header.' });
  }
  return next();
}

export function safeErrorMessage(err: unknown, fallback = 'An unexpected server error occurred.'): string {
  if (err && typeof err === 'object' && 'code' in err && (err as { code?: number }).code === 11000) {
    return err instanceof Error && err.message ? err.message : 'A duplicate record already exists.';
  }
  if (err instanceof Error) {
    // Do not expose raw Mongoose/Mongo stack traces or internal connection strings
    if (err.message.includes('mongodb://') || err.message.includes('ECONNREFUSED')) {
      return fallback;
    }
    return err.message;
  }
  return fallback;
}
