import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { requireAuth, requireVerifiedEmail } from '../middleware/auth.ts';
import { rateLimit, safeErrorMessage } from '../middleware/security.ts';

const router = Router();

router.get('/home', async (_req, res) => {
  try {
    const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });
    const categories = await db.find('courseCategories', { isActive: true });
    const courses = await db.find('courses', { status: 'published' }, { sort: { featured: -1, createdAt: -1 } });
    const mentors = await db.find('mentors', { status: 'active' }, { sort: { createdAt: -1 } });
    const batches = await db.find('batches', { status: { $in: ['upcoming', 'ongoing'] } });
    const approvedReviews = await db.find('reviews', { status: 'approved' }, { sort: { createdAt: -1 }, limit: 12 });
    const stories = await db.find('successStories', { status: 'published' }, { sort: { featured: -1, createdAt: -1 } });
    const today = new Date().toISOString().slice(0, 10);
    const notices = (await db.find('notices', { status: 'published' }, { sort: { publishDate: -1 }, limit: 10 })).filter(
      (n) => !n.expiryDate || n.expiryDate >= today
    );

    // Real database statistics — never hardcoded!
    const activeEnrollments = await db.find('enrollments', { status: { $in: ['active', 'completed'] } });
    const uniqueEnrolledStudents = new Set(activeEnrollments.map((e) => e.studentId)).size;
    const activeCoursesCount = courses.length;
    const availableMentorsCount = mentors.length;
    const publishedStoriesCount = stories.length;

    const mentorById = new Map(mentors.map((m) => [m._id, m]));
    const categoryById = new Map(categories.map((c) => [c._id, c]));

    const enrichedCourses = courses.map((course) => {
      const courseBatches = batches.filter((b) => b.courseId === course._id);
      const availableSeats = courseBatches.reduce((sum, b) => sum + Math.max(0, b.maxSeats - b.enrolledCount), 0);
      const mentor = course.mentorId ? mentorById.get(course.mentorId) : null;
      const cat = categoryById.get(course.categoryId);
      return {
        ...course,
        categoryName: cat?.name || course.categoryName || 'Language Program',
        mentorName: mentor?.fullName || 'Faculty Assigned Soon',
        mentorDesignation: mentor?.designation || '',
        availableSeats,
      };
    });

    return res.json({
      settings,
      categories,
      featuredCourses: enrichedCourses.slice(0, 6),
      allPublishedCoursesCount: enrichedCourses.length,
      mentors,
      reviews: approvedReviews,
      successStories: stories,
      notices,
      statistics: {
        enrolledStudents: uniqueEnrolledStudents,
        activeCourses: activeCoursesCount,
        availableMentors: availableMentorsCount,
        publishedSuccessStories: publishedStoriesCount,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

router.get('/categories', async (_req, res) => {
  const categories = await db.find('courseCategories', { isActive: true });
  res.json({ categories });
});

router.get('/courses', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const minFee = req.query.minFee ? Number(req.query.minFee) : 0;
    const maxFee = req.query.maxFee ? Number(req.query.maxFee) : Number.MAX_SAFE_INTEGER;
    const duration = typeof req.query.duration === 'string' ? req.query.duration.trim().toLowerCase() : '';

    const categories = await db.find('courseCategories', {});
    const mentors = await db.find('mentors', {});
    const batches = await db.find('batches', { status: { $in: ['upcoming', 'ongoing'] } });
    const courses = await db.find('courses', { status: 'published' }, { sort: { featured: -1, createdAt: -1 } });

    const catById = new Map(categories.map((c) => [c._id, c]));
    const catBySlug = new Map(categories.map((c) => [c.slug, c]));
    const mentorById = new Map(mentors.map((m) => [m._id, m]));

    let filtered = courses.map((course) => {
      const cat = catById.get(course.categoryId);
      const mentor = course.mentorId ? mentorById.get(course.mentorId) : null;
      const courseBatches = batches.filter((b) => b.courseId === course._id);
      const availableSeats = courseBatches.reduce((sum, b) => sum + Math.max(0, b.maxSeats - b.enrolledCount), 0);
      return {
        ...course,
        categoryName: cat?.name || course.categoryName || '',
        categorySlug: cat?.slug || '',
        mentorName: mentor?.fullName || 'To be announced',
        mentorDesignation: mentor?.designation || '',
        availableSeats,
        batches: courseBatches,
      };
    });

    if (category && category !== 'all') {
      const matchedCat = catBySlug.get(category) || catById.get(category);
      filtered = filtered.filter((c) => c.categoryId === (matchedCat?._id || category) || c.categorySlug === category);
    }
    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.title.toLowerCase().includes(search) ||
          c.shortDescription.toLowerCase().includes(search) ||
          c.categoryName.toLowerCase().includes(search)
      );
    }
    if (duration) {
      filtered = filtered.filter((c) => c.duration.toLowerCase().includes(duration));
    }
    filtered = filtered.filter((c) => c.fee >= minFee && c.fee <= maxFee);

    return res.json({ courses: filtered, categories: categories.filter((c) => c.isActive) });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

router.get('/courses/:slug', async (req, res) => {
  try {
    const course = await db.findOne('courses', { slug: req.params.slug, status: 'published' });
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    const category = await db.findById('courseCategories', course.categoryId);
    const mentor = course.mentorId ? await db.findById('mentors', course.mentorId) : null;
    const batches = await db.find('batches', { courseId: course._id, status: { $in: ['upcoming', 'ongoing'] } });
    const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });

    const availableSeats = batches.reduce((sum, b) => sum + Math.max(0, b.maxSeats - b.enrolledCount), 0);

    return res.json({
      course: {
        ...course,
        categoryName: category?.name || course.categoryName || '',
        availableSeats,
      },
      mentor,
      batches,
      paymentRules: {
        minInitialPayment: Math.max(course.minInitialPayment || 10000, settings?.minInitialPayment || 10000),
        minInstallmentAmount: settings?.minInstallmentAmount || 5000,
        installmentCount: course.installmentCount || settings?.defaultInstallmentCount || 4,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

router.get('/mentors', async (_req, res) => {
  const mentors = await db.find('mentors', { status: 'active' }, { sort: { createdAt: -1 } });
  const courses = await db.find('courses', { status: 'published' });
  const courseById = new Map(courses.map((c) => [c._id, c]));

  const enriched = mentors.map((m) => ({
    ...m,
    assignedCourses: (m.assignedCourseIds || [])
      .map((cid) => courseById.get(cid))
      .filter(Boolean)
      .map((c) => ({ _id: c!._id, title: c!.title, slug: c!.slug })),
  }));
  res.json({ mentors: enriched });
});

router.get('/success-stories', async (_req, res) => {
  const stories = await db.find('successStories', { status: 'published' }, { sort: { featured: -1, createdAt: -1 } });
  res.json({ stories });
});

router.get('/reviews', async (_req, res) => {
  const reviews = await db.find('reviews', { status: 'approved' }, { sort: { createdAt: -1 } });
  res.json({ reviews });
});

const submitReviewSchema = z.object({
  courseName: z.string().min(2).max(120),
  rating: z.number().int().min(1).max(5),
  reviewText: z.string().min(10).max(1000),
});

router.post('/reviews', requireAuth, requireVerifiedEmail, rateLimit(5, 60_000), async (req, res) => {
  const parsed = submitReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review.' });
  }
  const review = await db.create('reviews', {
    studentId: req.user!._id,
    studentName: req.user!.fullName,
    studentPhotoUrl: req.user!.avatarUrl,
    courseName: parsed.data.courseName.trim(),
    rating: parsed.data.rating,
    reviewText: parsed.data.reviewText.trim(),
    status: 'pending',
  });
  return res.status(201).json({
    message: 'Review submitted. It will appear publicly once approved by administration.',
    review,
  });
});

router.get('/notices', async (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const notices = (await db.find('notices', { status: 'published' }, { sort: { publishDate: -1 } })).filter(
    (n) => !n.expiryDate || n.expiryDate >= today
  );
  res.json({ notices });
});

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(8).max(25),
  subject: z.string().min(2).max(150),
  message: z.string().min(10).max(2000),
  inquiryType: z.enum(['general', 'global_immigration']).optional(),
  preferredCountry: z.string().max(100).optional(),
  preferredProgram: z.string().max(120).optional(),
  serviceInterest: z.string().max(120).optional(),
  sourcePage: z.string().max(120).optional(),
});

router.post('/contact', rateLimit(10, 60_000), async (req, res) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid contact form data.' });
    }
    const inferredType =
      parsed.data.inquiryType ||
      (parsed.data.preferredCountry || parsed.data.preferredProgram ? 'global_immigration' : 'general');
    const created = await db.create('contactMessages', {
      name: parsed.data.name.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      phone: parsed.data.phone.trim(),
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
      status: 'new',
      inquiryType: inferredType,
      preferredCountry: parsed.data.preferredCountry?.trim() || undefined,
      preferredProgram: parsed.data.preferredProgram?.trim() || undefined,
      serviceInterest: parsed.data.serviceInterest?.trim() || undefined,
      immigrationStatus: 'New',
      sourcePage: parsed.data.sourcePage?.trim() || undefined,
    });
    return res.status(201).json({
      message: 'Your inquiry has been received by Mission Language Training Center. We will respond shortly.',
      id: created._id,
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.get('/global-immigration', async (_req, res) => {
  try {
    const [settings, destinations, services, stories, whyChooseItems, siteSettings] = await Promise.all([
      db.findOne('immigrationSettings', { singletonKey: 'primary' }),
      db.find('studyDestinations', { status: 'published' }, { sort: { displayOrder: 1, createdAt: 1 } }),
      db.find('immigrationServices', { status: 'published' }, { sort: { displayOrder: 1, createdAt: 1 } }),
      db.find('immigrationSuccessStories', { status: 'published' }, { sort: { featured: -1, displayOrder: 1, createdAt: -1 } }),
      db.find('immigrationWhyChooseItems', { status: 'published' }, { sort: { displayOrder: 1, createdAt: 1 } }),
      db.findOne('websiteSettings', { singletonKey: 'primary' }),
    ]);

    return res.json({
      settings,
      siteSettings,
      destinations,
      services,
      stories,
      whyChooseItems,
    });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

router.get('/whatsapp-config', async (_req, res) => {
  try {
    const settings = await db.findOne('immigrationSettings', { singletonKey: 'primary' });
    return res.json({
      whatsappNumber: settings?.whatsappNumber || '+8801782804921',
      whatsappDefaultMessage:
        settings?.whatsappDefaultMessage ||
        'Hello Mission Language Training Center, I would like to know more about your courses and services.',
      whatsappVisible: settings?.whatsappVisible ?? true,
      whatsappTooltip: settings?.whatsappTooltip || 'Chat with us on WhatsApp',
      whatsappPosition: settings?.whatsappPosition || 'bottom-right',
    });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

router.get('/media/:id', async (req, res) => {
  try {
    const asset = await db.findById('mediaAssets', req.params.id);
    if (!asset) {
      return res.status(404).json({ error: 'Media asset not found.' });
    }
    const buf = Buffer.from(asset.base64Data, 'base64');
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(buf);
  } catch (err) {
    return res.status(404).json({ error: safeErrorMessage(err) });
  }
});

export default router;
