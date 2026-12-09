import { Router } from 'express';
import { z } from 'zod';
import { db, withTransactionLock } from '../db/store.ts';
import {
  hashPassword,
  verifyPassword,
  generateOpaqueToken,
  hashOpaqueToken,
  signSessionToken,
  sanitizeUserForClient,
} from '../services/authService.ts';
import { sendEmail } from '../services/emailService.ts';
import { logAudit } from '../services/auditService.ts';
import { requireAuth } from '../middleware/auth.ts';
import { rateLimit, safeErrorMessage } from '../middleware/security.ts';

const router = Router();

function getBaseUrl(req: { headers: Record<string, unknown>; protocol: string }) {
  if (process.env.APP_URL?.trim()) return process.env.APP_URL.trim().replace(/\/$/, '');
  if (process.env.VERCEL_URL?.trim()) return `https://${process.env.VERCEL_URL.trim().replace(/\/$/, '')}`;
  const host = (req.headers['x-forwarded-host'] as string) || (req.headers.host as string) || 'localhost:3000';
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  return `${proto}://${host}`;
}

function isHttpsRequest(req: import('express').Request): boolean {
  if (process.env.VERCEL) return true;
  const protoHeader = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  const isLocalHost = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  if (req.secure || protoHeader === 'https') return true;
  if (!isLocalHost && process.env.APP_URL?.trim().startsWith('https://')) return true;
  return false;
}

function setSessionCookie(res: import('express').Response, req: import('express').Request, token: string) {
  const isHttps = isHttpsRequest(req);
  res.cookie('mltc_session', token, {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
    ...(isHttps ? { partitioned: true } : {}),
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.get('/bootstrap-status', async (_req, res) => {
  const adminCount = await db.count('users', { role: 'super_admin' });
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
  );
  res.json({
    hasAdmin: adminCount > 0,
    requiresPasscode: Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim()),
    smtpConfigured,
  });
});

const bootstrapSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
    email: z.string().trim().email('Please enter a valid email address.'),
    phone: z.string().trim().min(8, 'Please enter a valid phone number.').max(20),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
    confirmPassword: z.string().min(8, 'Confirm password must be at least 8 characters.').max(128),
    passcode: z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

router.post('/bootstrap-admin', rateLimit(10, 60_000), async (req, res) => {
  try {
    const parsed = bootstrapSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input.' });
    }
    const envPasscode = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
    if (envPasscode && parsed.data.passcode !== envPasscode) {
      return res.status(403).json({ error: 'Invalid bootstrap passcode.' });
    }

    const result = await withTransactionLock(async () => {
      const existingAdmin = await db.count('users', { role: 'super_admin' });
      if (existingAdmin > 0) {
        return { conflict: true as const };
      }
      const user = await db.create('users', {
        fullName: parsed.data.fullName.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        phone: parsed.data.phone.trim(),
        passwordHash: hashPassword(parsed.data.password),
        role: 'super_admin',
        emailVerified: true,
        isActive: true,
        smsConsent: true,
      });
      await db.create('adminProfiles', {
        userId: user._id,
        department: 'Executive Administration',
        designation: 'Super Administrator',
        permissions: ['*'],
      });
      await logAudit({
        actor: user,
        action: 'BOOTSTRAP_SUPER_ADMIN',
        entityType: 'User',
        entityId: user._id,
        summary: `Initial Super Admin account claimed for ${user.email}.`,
      });
      return { conflict: false as const, user };
    });

    if (result.conflict) {
      return res.status(403).json({ error: 'Super Admin is already configured. Please sign in.' });
    }

    const token = signSessionToken(result.user);
    setSessionCookie(res, req, token);
    return res.status(201).json({
      token,
      user: sanitizeUserForClient(result.user),
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required').max(100),
    email: z.string().email('Valid email address is required'),
    phone: z.string().min(8, 'Valid Bangladesh phone number is required').max(20),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string(),
    smsConsent: z.boolean().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

router.post('/register', rateLimit(15, 60_000), async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Validation failed.' });
    }
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await db.findOne('users', { email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const { raw, hash } = generateOpaqueToken();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const user = await db.create('users', {
      fullName: parsed.data.fullName.trim(),
      email,
      phone: parsed.data.phone.trim(),
      passwordHash: hashPassword(parsed.data.password),
      role: 'student',
      emailVerified: false,
      emailVerificationTokenHash: hash,
      emailVerificationExpires: expires,
      isActive: true,
      smsConsent: parsed.data.smsConsent ?? true,
    });

    const studentCode = `MLTC-${new Date().getFullYear()}-${String(await db.count('studentProfiles') + 1001)}`;
    await db.create('studentProfiles', {
      userId: user._id,
      studentCode,
    });

    const verifyUrl = `${getBaseUrl(req)}/verify-email?token=${raw}`;
    const emailResult = await sendEmail({
      recipientEmail: user.email,
      recipientName: user.fullName,
      eventType: 'email_verification',
      subject: 'Verify your Mission Language Training Center account',
      bodyPreview: `Click the link to verify ${user.email}: ${verifyUrl}`,
      actionUrl: verifyUrl,
      html: `<div style="font-family:sans-serif;max-width:560px"><h2>Verify your email</h2><p>Hello ${user.fullName},</p><p>Please verify your email address before enrolling in courses at Mission Language Training Center.</p><p><a href="${verifyUrl}" style="display:inline-block;padding:12px 20px;background:#1e3a8a;color:#fff;text-decoration:none;border-radius:6px">Verify Email Address</a></p><p>This link expires in 24 hours.</p></div>`,
    });

    await logAudit({
      actor: user,
      action: 'STUDENT_REGISTERED',
      entityType: 'User',
      entityId: user._id,
      summary: `Student registered (${user.email}); awaiting email verification.`,
    });

    const token = signSessionToken(user);
    setSessionCookie(res, req, token);

    return res.status(201).json({
      message: emailResult.smtpConfigured
        ? 'Account created. Please check your email inbox to verify your address before enrolling.'
        : 'Account created. Email verification is required before enrolling. (SMTP is not configured on this server; verification link has been recorded in Email Logs.)',
      token,
      user: sanitizeUserForClient(user),
      ...(emailResult.smtpConfigured ? {} : { verificationPreviewUrl: `/verify-email?token=${raw}` }),
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.get('/verify-email', async (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  if (!token) {
    return res.status(400).json({ error: 'Verification token is missing.' });
  }
  const tokenHash = hashOpaqueToken(token);
  const user = await db.findOne('users', { emailVerificationTokenHash: tokenHash });
  if (!user) {
    return res.status(400).json({ error: 'Invalid or already used verification token.' });
  }
  if (user.emailVerificationExpires && new Date(user.emailVerificationExpires).getTime() < Date.now()) {
    return res.status(400).json({ error: 'Verification token has expired. Please request a new link.' });
  }

  const updated = await db.updateById('users', user._id, {
    emailVerified: true,
    emailVerificationTokenHash: '',
    emailVerificationExpires: '',
  });

  await logAudit({
    actor: updated || user,
    action: 'EMAIL_VERIFIED',
    entityType: 'User',
    entityId: user._id,
    summary: `Verified email address for ${user.email}.`,
  });

  return res.json({
    message: 'Email address verified successfully. You can now enroll in courses.',
    user: sanitizeUserForClient(updated || user),
  });
});

router.post('/resend-verification', requireAuth, rateLimit(5, 60_000), async (req, res) => {
  const user = req.user!;
  if (user.emailVerified) {
    return res.json({ message: 'Email is already verified.' });
  }
  const { raw, hash } = generateOpaqueToken();
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await db.updateById('users', user._id, {
    emailVerificationTokenHash: hash,
    emailVerificationExpires: expires,
  });
  const verifyUrl = `${getBaseUrl(req)}/verify-email?token=${raw}`;
  const emailResult = await sendEmail({
    recipientEmail: user.email,
    recipientName: user.fullName,
    eventType: 'email_verification',
    subject: 'Verify your Mission Language Training Center account',
    bodyPreview: `Verification link: ${verifyUrl}`,
    actionUrl: verifyUrl,
    html: `<p>Click to verify your email: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
  });
  return res.json({
    message: emailResult.smtpConfigured
      ? 'Verification link sent to your email address.'
      : 'Verification link generated and recorded in Email Logs.',
    ...(emailResult.smtpConfigured ? {} : { verificationPreviewUrl: `/verify-email?token=${raw}` }),
  });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', rateLimit(20, 60_000), async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const email = parsed.data.email.trim().toLowerCase();
    const user = await db.findOne('users', { email });
    if (!user) {
      const totalUsers = await db.count('users', {});
      if (totalUsers === 0) {
        return res.status(401).json({
          error: 'No portal accounts exist yet. Use First-Time Super Admin Setup or register a student account first.',
          code: 'NO_ACCOUNTS_EXIST',
        });
      }
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!verifyPassword(parsed.data.password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'This account has been deactivated. Contact administration.' });
    }

    const updated = await db.updateById('users', user._id, {
      lastLoginAt: new Date().toISOString(),
    });
    const token = signSessionToken(user);
    setSessionCookie(res, req, token);

    return res.json({
      token,
      user: sanitizeUserForClient(updated || user),
    });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

router.post('/logout', (req, res) => {
  const isHttps = isHttpsRequest(req);
  res.clearCookie('mltc_session', {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
    ...(isHttps ? { partitioned: true } : {}),
    path: '/',
  });
  res.json({ message: 'Signed out successfully.' });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = req.user!;
  const profile =
    user.role === 'student' ? await db.findOne('studentProfiles', { userId: user._id }) : null;
  res.json({
    user: sanitizeUserForClient(user),
    studentProfile: profile,
  });
});

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100).optional(),
  phone: z.string().trim().min(8, 'Phone number must be at least 8 characters.').max(20).optional(),
  smsConsent: z.boolean().optional(),
  address: z.string().max(300).optional(),
  educationLevel: z.string().max(120).optional(),
  targetCountry: z.string().max(100).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().max(128).optional(),
});

router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    }
    const user = req.user!;
    const updates: Record<string, unknown> = {};
    if (parsed.data.fullName) updates.fullName = parsed.data.fullName.trim();
    if (parsed.data.phone) updates.phone = parsed.data.phone.trim();
    if (typeof parsed.data.smsConsent === 'boolean') updates.smsConsent = parsed.data.smsConsent;

    let passwordChanged = false;
    if (parsed.data.newPassword && parsed.data.newPassword.length > 0) {
      if (parsed.data.newPassword.length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters.' });
      }
      if (!parsed.data.currentPassword || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
      updates.passwordHash = hashPassword(parsed.data.newPassword);
      passwordChanged = true;
    }

    const updatedUser = await db.updateById('users', user._id, updates);

    if (user.role === 'student') {
      const profile = await db.findOne('studentProfiles', { userId: user._id });
      if (profile) {
        await db.updateById('studentProfiles', profile._id, {
          ...(parsed.data.address !== undefined ? { address: parsed.data.address } : {}),
          ...(parsed.data.educationLevel !== undefined ? { educationLevel: parsed.data.educationLevel } : {}),
          ...(parsed.data.targetCountry !== undefined ? { targetCountry: parsed.data.targetCountry } : {}),
        });
      }
    }

    if (passwordChanged) {
      await logAudit({
        actor: updatedUser || user,
        action: 'PASSWORD_CHANGED',
        entityType: 'User',
        entityId: user._id,
        summary: `Password changed by ${user.email}.`,
      });
    }

    return res.json({
      user: sanitizeUserForClient(updatedUser || user),
      message: passwordChanged ? 'Password updated successfully.' : 'Profile updated successfully.',
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.post('/forgot-password', rateLimit(10, 60_000), async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email) {
    return res.status(400).json({ error: 'Email address is required.' });
  }
  const user = await db.findOne('users', { email });
  if (!user) {
    return res.json({
      message: 'If an account exists for that email, a password reset link has been issued.',
    });
  }
  const { raw, hash } = generateOpaqueToken();
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  await db.updateById('users', user._id, {
    passwordResetTokenHash: hash,
    passwordResetExpires: expires,
  });
  const resetUrl = `${getBaseUrl(req)}/reset-password?token=${raw}`;
  const emailResult = await sendEmail({
    recipientEmail: user.email,
    recipientName: user.fullName,
    eventType: 'password_reset',
    subject: 'Password Reset Request — Mission Language Training Center',
    bodyPreview: `Reset link: ${resetUrl}`,
    actionUrl: resetUrl,
    html: `<p>Click to reset your password (expires in 1 hour): <a href="${resetUrl}">${resetUrl}</a></p>`,
  });

  return res.json({
    message: emailResult.smtpConfigured
      ? 'Password reset instructions sent to your email.'
      : 'Password reset link generated and stored in Email Logs.',
    ...(emailResult.smtpConfigured ? {} : { resetPreviewUrl: `/reset-password?token=${raw}` }),
  });
});

const resetSchema = z
  .object({
    token: z.string().min(10, 'Invalid or missing password reset token.'),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

router.post('/reset-password', rateLimit(10, 60_000), async (req, res) => {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reset request.' });
  }
  const tokenHash = hashOpaqueToken(parsed.data.token.trim());
  const user = await db.findOne('users', { passwordResetTokenHash: tokenHash });
  if (!user || !user.passwordResetExpires || new Date(user.passwordResetExpires).getTime() < Date.now()) {
    return res.status(400).json({ error: 'Reset token is invalid or has expired.' });
  }
  await db.updateById('users', user._id, {
    passwordHash: hashPassword(parsed.data.password),
    passwordResetTokenHash: '',
    passwordResetExpires: '',
  });
  await logAudit({
    actor: user,
    action: 'PASSWORD_RESET',
    entityType: 'User',
    entityId: user._id,
    summary: `Password reset completed for ${user.email}.`,
  });
  return res.json({ message: 'Password updated successfully. You can now sign in.' });
});

export default router;
