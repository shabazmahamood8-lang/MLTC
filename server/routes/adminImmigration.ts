import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { requireAuth, requireRoles } from '../middleware/auth.ts';
import { logAudit } from '../services/auditService.ts';
import { safeErrorMessage } from '../middleware/security.ts';
import type { ContactMessageDoc, ImmigrationInquiryStatus } from '../types/domain.ts';

const router = Router();
const adminGuard = [requireAuth, requireRoles('super_admin', 'admin')] as const;

const IMMIGRATION_STATUSES = [
  'New',
  'Contacted',
  'Processing',
  'Document Required',
  'Approved',
  'Rejected',
  'Completed',
] as const;

function isSafeUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const safeUrlSchema = z
  .string()
  .max(500)
  .refine(isSafeUrl, { message: 'URL must start with https://, http://, /, or #.' });

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function mapLegacyToImmigrationStatus(msg: ContactMessageDoc): ImmigrationInquiryStatus {
  if (msg.immigrationStatus && IMMIGRATION_STATUSES.includes(msg.immigrationStatus)) {
    return msg.immigrationStatus;
  }
  if (msg.status === 'read') return 'Contacted';
  if (msg.status === 'replied') return 'Processing';
  if (msg.status === 'archived') return 'Completed';
  return 'New';
}

function mapImmigrationToLegacyStatus(status: ImmigrationInquiryStatus): ContactMessageDoc['status'] {
  if (status === 'New') return 'new';
  if (status === 'Contacted') return 'read';
  if (status === 'Completed' || status === 'Rejected') return 'archived';
  return 'replied';
}

function detectImageMagicType(buf: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (buf.length < 12) return null;
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

function handleUploadMiddleware(req: Request, res: Response, next: NextFunction) {
  upload.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Image must be 2 MB or smaller.' });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err) {
      return res.status(400).json({ error: 'Invalid upload request.' });
    }
    return next();
  });
}

// 1. Overview
router.get('/overview', ...adminGuard, async (_req, res) => {
  try {
    const [settings, destinations, services, stories, whyItems, messages] = await Promise.all([
      db.findOne('immigrationSettings', { singletonKey: 'primary' }),
      db.find('studyDestinations', {}),
      db.find('immigrationServices', {}),
      db.find('immigrationSuccessStories', {}),
      db.find('immigrationWhyChooseItems', {}),
      db.find('contactMessages', {}),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const st of IMMIGRATION_STATUSES) statusCounts[st] = 0;

    let immigrationInquiriesCount = 0;
    for (const m of messages) {
      const normalized = mapLegacyToImmigrationStatus(m);
      statusCounts[normalized] = (statusCounts[normalized] || 0) + 1;
      if (m.inquiryType === 'global_immigration' || m.preferredCountry) {
        immigrationInquiriesCount += 1;
      }
    }

    return res.json({
      overview: {
        destinations: {
          total: destinations.length,
          published: destinations.filter((d) => d.status === 'published').length,
        },
        services: {
          total: services.length,
          published: services.filter((s) => s.status === 'published').length,
        },
        stories: {
          total: stories.length,
          published: stories.filter((s) => s.status === 'published').length,
        },
        whyChoose: {
          total: whyItems.length,
          published: whyItems.filter((w) => w.status === 'published').length,
        },
        inquiries: {
          total: messages.length,
          globalImmigration: immigrationInquiriesCount,
          byStatus: statusCounts,
        },
        settingsLastUpdatedAt: settings?.updatedAt || null,
        heroVisible: settings?.heroVisible ?? true,
        consultationVisible: settings?.consultationVisible ?? true,
        whatsappVisible: settings?.whatsappVisible ?? true,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

// 2. Settings (Hero, World Success, Why Choose header, Consultation, WhatsApp, SEO)
router.get('/settings', ...adminGuard, async (_req, res) => {
  try {
    const settings = await db.findOne('immigrationSettings', { singletonKey: 'primary' });
    return res.json({ settings });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

const settingsPatchSchema = z.object({
  heroTitle: z.string().min(2).max(200).optional(),
  heroSubtitle: z.string().min(2).max(200).optional(),
  heroDescription: z.string().min(5).max(1000).optional(),
  heroImageUrl: safeUrlSchema.optional(),
  heroPrimaryCtaText: z.string().min(1).max(80).optional(),
  heroPrimaryCtaUrl: safeUrlSchema.optional(),
  heroSecondaryCtaText: z.string().min(1).max(80).optional(),
  heroSecondaryCtaUrl: safeUrlSchema.optional(),
  heroVisible: z.boolean().optional(),
  worldSuccessTitle: z.string().min(2).max(200).optional(),
  worldSuccessSubtitle: z.string().min(1).max(120).optional(),
  worldSuccessDescription: z.string().min(5).max(2000).optional(),
  worldSuccessImageUrl: safeUrlSchema.optional(),
  worldSuccessCtaText: z.string().min(1).max(80).optional(),
  worldSuccessCtaUrl: safeUrlSchema.optional(),
  worldSuccessVisible: z.boolean().optional(),
  whyChooseTitle: z.string().min(2).max(200).optional(),
  whyChooseSubtitle: z.string().min(2).max(500).optional(),
  whyChooseVisible: z.boolean().optional(),
  consultationTitle: z.string().min(2).max(200).optional(),
  consultationDescription: z.string().min(5).max(1000).optional(),
  consultationWhatsappNumber: z.string().min(6).max(30).optional(),
  consultationPhone: z.string().min(6).max(30).optional(),
  consultationEmail: z.string().email().optional(),
  consultationAddress: z.string().min(4).max(300).optional(),
  consultationCtaText: z.string().min(1).max(80).optional(),
  consultationCtaUrl: safeUrlSchema.optional(),
  consultationVisible: z.boolean().optional(),
  whatsappNumber: z.string().min(6).max(30).optional(),
  whatsappDefaultMessage: z.string().min(1).max(500).optional(),
  whatsappVisible: z.boolean().optional(),
  whatsappTooltip: z.string().min(1).max(100).optional(),
  whatsappPosition: z.enum(['bottom-right', 'bottom-left']).optional(),
  seoTitle: z.string().min(2).max(160).optional(),
  seoDescription: z.string().min(5).max(320).optional(),
  seoKeywords: z.string().max(400).optional(),
  ogImageUrl: safeUrlSchema.optional(),
  canonicalUrl: safeUrlSchema.optional(),
  robotsIndex: z.boolean().optional(),
});

router.put('/settings', ...adminGuard, async (req, res) => {
  try {
    const existing = await db.findOne('immigrationSettings', { singletonKey: 'primary' });
    if (!existing) {
      return res.status(404).json({ error: 'Immigration settings record not initialized.' });
    }
    const parsed = settingsPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings payload.' });
    }
    const updated = await db.updateById('immigrationSettings', existing._id, {
      ...parsed.data,
      updatedBy: req.user!._id,
    });
    await logAudit({
      actor: req.user,
      action: 'IMMIGRATION_SETTINGS_UPDATED',
      entityType: 'ImmigrationSettings',
      entityId: existing._id,
      summary: 'Updated Mission Global Immigration settings.',
    });
    return res.json({ settings: updated });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

// 3. Secure Image Upload (PNG, JPEG, WebP up to 2MB)
router.post('/upload', ...adminGuard, handleUploadMiddleware, async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No image file provided. Use multipart form field "file".' });
    }
    const detectedMime = detectImageMagicType(file.buffer);
    if (!detectedMime) {
      return res.status(400).json({ error: 'Unsupported file type. Only PNG, JPEG, and WebP images are permitted.' });
    }
    const safeFilename = (file.originalname || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
    const created = await db.create('mediaAssets', {
      filename: safeFilename,
      mimeType: detectedMime,
      sizeBytes: file.size,
      base64Data: file.buffer.toString('base64'),
      uploadedBy: req.user!._id,
    });
    await logAudit({
      actor: req.user,
      action: 'MEDIA_ASSET_UPLOADED',
      entityType: 'MediaAsset',
      entityId: created._id,
      summary: `Uploaded image ${safeFilename} (${detectedMime}).`,
    });
    return res.status(201).json({
      url: `/api/public/media/${created._id}`,
      asset: {
        _id: created._id,
        filename: created.filename,
        mimeType: created.mimeType,
        sizeBytes: created.sizeBytes,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

// 4. Study Destinations CRUD
const destinationSchema = z.object({
  countryName: z.string().min(2).max(80),
  slug: z.string().min(2).max(100).optional(),
  headline: z.string().min(2).max(140),
  imageUrl: safeUrlSchema.refine((v) => v.trim().length > 0, { message: 'Destination image is required.' }),
  flagUrl: safeUrlSchema.optional().default(''),
  summary: z.string().min(10).max(800),
  degreeFocus: z.string().min(2).max(140),
  languageFocus: z.string().min(2).max(140),
  studyOpportunities: z.array(z.string().min(1).max(300)).default([]),
  requirements: z.array(z.string().min(1).max(300)).default([]),
  benefits: z.array(z.string().min(1).max(300)).default([]),
  topics: z
    .array(z.object({ title: z.string().min(1).max(140), description: z.string().min(1).max(600) }))
    .default([]),
  ctaText: z.string().min(1).max(80).default('Explore Destination'),
  ctaUrl: safeUrlSchema.default('#destination-guide'),
  displayOrder: z.number().int().min(0).default(1),
  status: z.enum(['published', 'draft']).default('published'),
});

router.get('/destinations', ...adminGuard, async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const status = typeof req.query.status === 'string' ? req.query.status : 'all';
  let items = await db.find('studyDestinations', {}, { sort: { displayOrder: 1, createdAt: 1 } });
  if (status === 'published' || status === 'draft') {
    items = items.filter((d) => d.status === status);
  }
  if (search) {
    items = items.filter(
      (d) =>
        d.countryName.toLowerCase().includes(search) ||
        d.headline.toLowerCase().includes(search) ||
        d.summary.toLowerCase().includes(search)
    );
  }
  return res.json({ destinations: items });
});

router.post('/destinations', ...adminGuard, async (req, res) => {
  try {
    const parsed = destinationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid destination payload.' });
    }
    const slug = toSlug(parsed.data.slug || parsed.data.countryName);
    const created = await db.create('studyDestinations', { ...parsed.data, slug });
    await logAudit({
      actor: req.user,
      action: 'DESTINATION_CREATED',
      entityType: 'StudyDestination',
      entityId: created._id,
      summary: `Created study destination ${created.countryName}.`,
    });
    return res.status(201).json({ destination: created });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/destinations/:id', ...adminGuard, async (req, res) => {
  try {
    const parsed = destinationSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid destination update.' });
    }
    const patch: Record<string, unknown> = { ...parsed.data };
    if (typeof patch.slug === 'string') patch.slug = toSlug(patch.slug);
    const updated = await db.updateById('studyDestinations', req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Study destination not found.' });
    await logAudit({
      actor: req.user,
      action: 'DESTINATION_UPDATED',
      entityType: 'StudyDestination',
      entityId: updated._id,
      summary: `Updated study destination ${updated.countryName}.`,
    });
    return res.json({ destination: updated });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.delete('/destinations/:id', ...adminGuard, async (req, res) => {
  const existing = await db.findById('studyDestinations', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Study destination not found.' });
  await db.deleteById('studyDestinations', req.params.id);
  await logAudit({
    actor: req.user,
    action: 'DESTINATION_DELETED',
    entityType: 'StudyDestination',
    entityId: req.params.id,
    summary: `Deleted study destination ${existing.countryName}.`,
  });
  return res.json({ message: 'Study destination deleted.' });
});

router.post('/destinations/reorder', ...adminGuard, async (req, res) => {
  const orderedIds = z.array(z.string().min(1)).safeParse(req.body?.orderedIds);
  if (!orderedIds.success) return res.status(400).json({ error: 'orderedIds array is required.' });
  for (let i = 0; i < orderedIds.data.length; i++) {
    await db.updateById('studyDestinations', orderedIds.data[i], { displayOrder: i + 1 });
  }
  return res.json({ destinations: await db.find('studyDestinations', {}, { sort: { displayOrder: 1, createdAt: 1 } }) });
});

// 5. Immigration Services CRUD
const serviceSchema = z.object({
  title: z.string().min(2).max(120),
  slug: z.string().min(2).max(140).optional(),
  shortDescription: z.string().min(5).max(500),
  detailedInfo: z.string().max(2000).default(''),
  iconName: z.string().min(1).max(60).default('Compass'),
  imageUrl: safeUrlSchema.optional().default(''),
  displayOrder: z.number().int().min(0).default(1),
  status: z.enum(['published', 'draft']).default('published'),
});

router.get('/services', ...adminGuard, async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const status = typeof req.query.status === 'string' ? req.query.status : 'all';
  let items = await db.find('immigrationServices', {}, { sort: { displayOrder: 1, createdAt: 1 } });
  if (status === 'published' || status === 'draft') {
    items = items.filter((s) => s.status === status);
  }
  if (search) {
    items = items.filter(
      (s) => s.title.toLowerCase().includes(search) || s.shortDescription.toLowerCase().includes(search)
    );
  }
  return res.json({ services: items });
});

router.post('/services', ...adminGuard, async (req, res) => {
  try {
    const parsed = serviceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service payload.' });
    }
    const slug = toSlug(parsed.data.slug || parsed.data.title);
    const created = await db.create('immigrationServices', { ...parsed.data, slug });
    await logAudit({
      actor: req.user,
      action: 'IMMIGRATION_SERVICE_CREATED',
      entityType: 'ImmigrationService',
      entityId: created._id,
      summary: `Created immigration service "${created.title}".`,
    });
    return res.status(201).json({ service: created });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/services/:id', ...adminGuard, async (req, res) => {
  try {
    const parsed = serviceSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service update.' });
    }
    const patch: Record<string, unknown> = { ...parsed.data };
    if (typeof patch.slug === 'string') patch.slug = toSlug(patch.slug);
    const updated = await db.updateById('immigrationServices', req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Immigration service not found.' });
    await logAudit({
      actor: req.user,
      action: 'IMMIGRATION_SERVICE_UPDATED',
      entityType: 'ImmigrationService',
      entityId: updated._id,
      summary: `Updated immigration service "${updated.title}".`,
    });
    return res.json({ service: updated });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.delete('/services/:id', ...adminGuard, async (req, res) => {
  const existing = await db.findById('immigrationServices', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Immigration service not found.' });
  await db.deleteById('immigrationServices', req.params.id);
  await logAudit({
    actor: req.user,
    action: 'IMMIGRATION_SERVICE_DELETED',
    entityType: 'ImmigrationService',
    entityId: req.params.id,
    summary: `Deleted immigration service "${existing.title}".`,
  });
  return res.json({ message: 'Immigration service deleted.' });
});

router.post('/services/reorder', ...adminGuard, async (req, res) => {
  const orderedIds = z.array(z.string().min(1)).safeParse(req.body?.orderedIds);
  if (!orderedIds.success) return res.status(400).json({ error: 'orderedIds array is required.' });
  for (let i = 0; i < orderedIds.data.length; i++) {
    await db.updateById('immigrationServices', orderedIds.data[i], { displayOrder: i + 1 });
  }
  return res.json({ services: await db.find('immigrationServices', {}, { sort: { displayOrder: 1, createdAt: 1 } }) });
});

// 6. World Success Showcase Stories CRUD
const storySchema = z.object({
  studentName: z.string().min(2).max(120),
  destinationCountry: z.string().min(2).max(80),
  programTitle: z.string().min(2).max(160),
  description: z.string().min(5).max(1200),
  testimonial: z.string().max(1200).default(''),
  studentPhotoUrl: safeUrlSchema.optional().default(''),
  displayOrder: z.number().int().min(0).default(1),
  featured: z.boolean().default(false),
  status: z.enum(['published', 'draft']).default('published'),
});

router.get('/success-stories', ...adminGuard, async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'all';
  let items = await db.find('immigrationSuccessStories', {}, { sort: { displayOrder: 1, createdAt: -1 } });
  if (status === 'published' || status === 'draft') {
    items = items.filter((s) => s.status === status);
  }
  return res.json({ stories: items });
});

router.post('/success-stories', ...adminGuard, async (req, res) => {
  try {
    const parsed = storySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid success story payload.' });
    }
    const created = await db.create('immigrationSuccessStories', parsed.data);
    await logAudit({
      actor: req.user,
      action: 'IMMIGRATION_STORY_CREATED',
      entityType: 'ImmigrationSuccessStory',
      entityId: created._id,
      summary: `Created global success story for ${created.studentName}.`,
    });
    return res.status(201).json({ story: created });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/success-stories/:id', ...adminGuard, async (req, res) => {
  try {
    const parsed = storySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid success story update.' });
    }
    const updated = await db.updateById('immigrationSuccessStories', req.params.id, parsed.data);
    if (!updated) return res.status(404).json({ error: 'Success story not found.' });
    await logAudit({
      actor: req.user,
      action: 'IMMIGRATION_STORY_UPDATED',
      entityType: 'ImmigrationSuccessStory',
      entityId: updated._id,
      summary: `Updated global success story for ${updated.studentName}.`,
    });
    return res.json({ story: updated });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.delete('/success-stories/:id', ...adminGuard, async (req, res) => {
  const existing = await db.findById('immigrationSuccessStories', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Success story not found.' });
  await db.deleteById('immigrationSuccessStories', req.params.id);
  await logAudit({
    actor: req.user,
    action: 'IMMIGRATION_STORY_DELETED',
    entityType: 'ImmigrationSuccessStory',
    entityId: req.params.id,
    summary: `Deleted global success story for ${existing.studentName}.`,
  });
  return res.json({ message: 'Success story deleted.' });
});

// 7. Why Choose Us CRUD
const whyChooseSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(5).max(600),
  iconName: z.string().min(1).max(60).default('CheckCircle2'),
  displayOrder: z.number().int().min(0).default(1),
  status: z.enum(['published', 'draft']).default('published'),
});

router.get('/why-choose', ...adminGuard, async (_req, res) => {
  const items = await db.find('immigrationWhyChooseItems', {}, { sort: { displayOrder: 1, createdAt: 1 } });
  return res.json({ items });
});

router.post('/why-choose', ...adminGuard, async (req, res) => {
  try {
    const parsed = whyChooseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid item payload.' });
    }
    const created = await db.create('immigrationWhyChooseItems', parsed.data);
    await logAudit({
      actor: req.user,
      action: 'WHY_CHOOSE_CREATED',
      entityType: 'ImmigrationWhyChoose',
      entityId: created._id,
      summary: `Created Why Choose item "${created.title}".`,
    });
    return res.status(201).json({ item: created });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/why-choose/:id', ...adminGuard, async (req, res) => {
  try {
    const parsed = whyChooseSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid item update.' });
    }
    const updated = await db.updateById('immigrationWhyChooseItems', req.params.id, parsed.data);
    if (!updated) return res.status(404).json({ error: 'Item not found.' });
    await logAudit({
      actor: req.user,
      action: 'WHY_CHOOSE_UPDATED',
      entityType: 'ImmigrationWhyChoose',
      entityId: updated._id,
      summary: `Updated Why Choose item "${updated.title}".`,
    });
    return res.json({ item: updated });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.delete('/why-choose/:id', ...adminGuard, async (req, res) => {
  const existing = await db.findById('immigrationWhyChooseItems', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Item not found.' });
  await db.deleteById('immigrationWhyChooseItems', req.params.id);
  await logAudit({
    actor: req.user,
    action: 'WHY_CHOOSE_DELETED',
    entityType: 'ImmigrationWhyChoose',
    entityId: req.params.id,
    summary: `Deleted Why Choose item "${existing.title}".`,
  });
  return res.json({ message: 'Item deleted.' });
});

router.post('/why-choose/reorder', ...adminGuard, async (req, res) => {
  const orderedIds = z.array(z.string().min(1)).safeParse(req.body?.orderedIds);
  if (!orderedIds.success) return res.status(400).json({ error: 'orderedIds array is required.' });
  for (let i = 0; i < orderedIds.data.length; i++) {
    await db.updateById('immigrationWhyChooseItems', orderedIds.data[i], { displayOrder: i + 1 });
  }
  return res.json({ items: await db.find('immigrationWhyChooseItems', {}, { sort: { displayOrder: 1, createdAt: 1 } }) });
});

// 8. Unified Student Inquiries + Notes CRUD (preserving all existing contactMessages records)
router.get('/inquiries', ...adminGuard, async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const country = typeof req.query.country === 'string' ? req.query.country.trim().toLowerCase() : '';
    const service = typeof req.query.service === 'string' ? req.query.service.trim().toLowerCase() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const inquiryType = typeof req.query.inquiryType === 'string' ? req.query.inquiryType.trim() : 'all';
    const from = typeof req.query.from === 'string' ? req.query.from.trim() : '';
    const to = typeof req.query.to === 'string' ? req.query.to.trim() : '';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));

    const allMessages = await db.find('contactMessages', {}, { sort: { createdAt: -1 } });
    const allNotes = await db.find('inquiryNotes', {}, { sort: { createdAt: -1 } });
    const noteCountByInquiry = new Map<string, number>();
    for (const note of allNotes) {
      noteCountByInquiry.set(note.inquiryId, (noteCountByInquiry.get(note.inquiryId) || 0) + 1);
    }

    const countrySet = new Set<string>();
    const serviceSet = new Set<string>();
    for (const m of allMessages) {
      if (m.preferredCountry) countrySet.add(m.preferredCountry);
      if (m.preferredProgram) serviceSet.add(m.preferredProgram);
      if (m.serviceInterest) serviceSet.add(m.serviceInterest);
    }

    let enriched = allMessages.map((m) => ({
      ...m,
      inquiryType: m.inquiryType || (m.preferredCountry || m.subject.toLowerCase().includes('immigration') ? 'global_immigration' : 'general'),
      immigrationStatus: mapLegacyToImmigrationStatus(m),
      notesCount: noteCountByInquiry.get(m._id) || 0,
    }));

    if (inquiryType !== 'all') {
      enriched = enriched.filter((m) => m.inquiryType === inquiryType);
    }
    if (country) {
      enriched = enriched.filter((m) => (m.preferredCountry || '').toLowerCase().includes(country));
    }
    if (service) {
      enriched = enriched.filter(
        (m) =>
          (m.preferredProgram || '').toLowerCase().includes(service) ||
          (m.serviceInterest || '').toLowerCase().includes(service) ||
          m.subject.toLowerCase().includes(service)
      );
    }
    if (statusFilter && statusFilter !== 'all') {
      enriched = enriched.filter((m) => m.immigrationStatus === statusFilter);
    }
    if (from) {
      enriched = enriched.filter((m) => m.createdAt.slice(0, 10) >= from);
    }
    if (to) {
      enriched = enriched.filter((m) => m.createdAt.slice(0, 10) <= to);
    }
    if (search) {
      enriched = enriched.filter(
        (m) =>
          m.name.toLowerCase().includes(search) ||
          m.phone.toLowerCase().includes(search) ||
          m.email.toLowerCase().includes(search) ||
          m.subject.toLowerCase().includes(search) ||
          (m.preferredCountry || '').toLowerCase().includes(search)
      );
    }

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const paged = enriched.slice((safePage - 1) * limit, safePage * limit);

    return res.json({
      inquiries: paged,
      total,
      page: safePage,
      limit,
      totalPages,
      availableFilters: {
        countries: Array.from(countrySet).sort(),
        services: Array.from(serviceSet).sort(),
        statuses: IMMIGRATION_STATUSES,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

router.get('/inquiries/:id', ...adminGuard, async (req, res) => {
  const inquiry = await db.findById('contactMessages', req.params.id);
  if (!inquiry) return res.status(404).json({ error: 'Inquiry not found.' });
  const notes = await db.find('inquiryNotes', { inquiryId: inquiry._id }, { sort: { createdAt: -1 } });
  return res.json({
    inquiry: {
      ...inquiry,
      inquiryType: inquiry.inquiryType || (inquiry.preferredCountry ? 'global_immigration' : 'general'),
      immigrationStatus: mapLegacyToImmigrationStatus(inquiry),
    },
    notes,
  });
});

const inquiryUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(6).max(30).optional(),
  subject: z.string().min(2).max(150).optional(),
  message: z.string().min(2).max(2000).optional(),
  preferredCountry: z.string().max(100).optional(),
  preferredProgram: z.string().max(120).optional(),
  serviceInterest: z.string().max(120).optional(),
  inquiryType: z.enum(['general', 'global_immigration']).optional(),
  immigrationStatus: z.enum(IMMIGRATION_STATUSES).optional(),
  adminNotes: z.string().max(2000).optional(),
});

router.patch('/inquiries/:id', ...adminGuard, async (req, res) => {
  try {
    const existing = await db.findById('contactMessages', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Inquiry not found.' });

    const parsed = inquiryUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inquiry update.' });
    }

    const patch: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.email) patch.email = parsed.data.email.trim().toLowerCase();
    if (parsed.data.immigrationStatus) {
      patch.status = mapImmigrationToLegacyStatus(parsed.data.immigrationStatus);
    }

    const updated = await db.updateById('contactMessages', req.params.id, patch);
    await logAudit({
      actor: req.user,
      action: 'INQUIRY_UPDATED',
      entityType: 'ContactMessage',
      entityId: req.params.id,
      summary: `Updated inquiry for ${updated?.name || existing.name} (${patch.immigrationStatus || existing.immigrationStatus || 'unchanged'}).`,
    });
    return res.json({
      inquiry: updated
        ? { ...updated, immigrationStatus: mapLegacyToImmigrationStatus(updated) }
        : null,
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.delete('/inquiries/:id', ...adminGuard, async (req, res) => {
  const existing = await db.findById('contactMessages', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Inquiry not found.' });
  await db.deleteMany('inquiryNotes', { inquiryId: req.params.id });
  await db.deleteById('contactMessages', req.params.id);
  await logAudit({
    actor: req.user,
    action: 'INQUIRY_DELETED',
    entityType: 'ContactMessage',
    entityId: req.params.id,
    summary: `Deleted student inquiry from ${existing.name} (${existing.email}).`,
  });
  return res.json({ message: 'Inquiry deleted.' });
});

router.post('/inquiries/:id/notes', ...adminGuard, async (req, res) => {
  const existing = await db.findById('contactMessages', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Inquiry not found.' });
  const noteText = String(req.body?.note || '').trim();
  if (noteText.length < 2 || noteText.length > 2000) {
    return res.status(400).json({ error: 'Note must be between 2 and 2000 characters.' });
  }
  const created = await db.create('inquiryNotes', {
    inquiryId: existing._id,
    authorId: req.user!._id,
    authorName: req.user!.fullName,
    note: noteText,
  });
  await logAudit({
    actor: req.user,
    action: 'INQUIRY_NOTE_ADDED',
    entityType: 'InquiryNote',
    entityId: created._id,
    summary: `Added internal note to inquiry from ${existing.name}.`,
  });
  return res.status(201).json({ note: created });
});

router.delete('/inquiries/:id/notes/:noteId', ...adminGuard, async (req, res) => {
  const note = await db.findById('inquiryNotes', req.params.noteId);
  if (!note || note.inquiryId !== req.params.id) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  await db.deleteById('inquiryNotes', req.params.noteId);
  return res.json({ message: 'Note deleted.' });
});

export default router;
