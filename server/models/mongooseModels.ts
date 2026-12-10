import mongoose, { Schema, Model } from 'mongoose';

const { Types } = Schema;

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['super_admin', 'admin', 'accountant', 'mentor', 'student'], default: 'student' },
    emailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String },
    emailVerificationExpires: { type: String },
    passwordResetTokenHash: { type: String },
    passwordResetExpires: { type: String },
    isActive: { type: Boolean, default: true },
    smsConsent: { type: Boolean, default: true },
    avatarUrl: { type: String },
    lastLoginAt: { type: String },
  },
  { timestamps: true }
);

const studentProfileSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: 'User', required: true, unique: true },
    studentCode: { type: String, required: true, unique: true },
    address: { type: String },
    guardianName: { type: String },
    guardianPhone: { type: String },
    dateOfBirth: { type: String },
    educationLevel: { type: String },
    targetCountry: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

const adminProfileSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: 'User', required: true, unique: true },
    department: { type: String },
    designation: { type: String },
    permissions: [{ type: String }],
  },
  { timestamps: true }
);

const courseCategorySchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const courseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    categoryId: { type: Types.ObjectId, ref: 'CourseCategory', required: true },
    categoryName: { type: String },
    shortDescription: { type: String, required: true },
    description: { type: String, required: true },
    thumbnailUrl: { type: String },
    fee: { type: Number, required: true, min: 0 },
    minInitialPayment: { type: Number, required: true, default: 10000 },
    installmentAmount: { type: Number, required: true, default: 5000 },
    installmentCount: { type: Number, required: true, default: 4 },
    duration: { type: String, required: true },
    classSchedule: { type: String, required: true },
    classType: { type: String, enum: ['Offline', 'Online', 'Hybrid'], default: 'Offline' },
    mentorId: { type: Types.ObjectId, ref: 'Mentor' },
    syllabus: [{ module: String, topics: [String] }],
    learningOutcomes: [{ type: String }],
    enrollmentInstructions: { type: String, default: '' },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const mentorSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: 'User' },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true },
    profileImageUrl: { type: String },
    designation: { type: String, required: true },
    specialization: { type: String, required: true },
    experience: { type: String, required: true },
    education: { type: String, required: true },
    biography: { type: String, required: true },
    assignedCourseIds: [{ type: Types.ObjectId, ref: 'Course' }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

const batchSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    mentorId: { type: Types.ObjectId, ref: 'Mentor' },
    schedule: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String },
    maxSeats: { type: Number, required: true, min: 1 },
    enrolledCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], default: 'upcoming' },
  },
  { timestamps: true }
);

const enrollmentSchema = new Schema(
  {
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    batchId: { type: Types.ObjectId, ref: 'Batch', required: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    paymentPlan: { type: String, enum: ['full', 'installment'], required: true },
    totalFee: { type: Number, required: true },
    totalPaid: { type: Number, default: 0 },
    remainingBalance: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending_payment', 'pending_approval', 'active', 'completed', 'rejected', 'cancelled'],
      default: 'pending_payment',
    },
    approvedBy: { type: Types.ObjectId, ref: 'User' },
    approvedAt: { type: String },
    rejectionReason: { type: String },
  },
  { timestamps: true }
);
enrollmentSchema.index(
  { studentId: 1, courseId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending_payment', 'pending_approval', 'active', 'completed'] } },
  }
);

const paymentSchema = new Schema(
  {
    receiptNumber: { type: String, required: true, unique: true },
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    enrollmentId: { type: Types.ObjectId, ref: 'Enrollment', required: true },
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    installmentId: { type: Types.ObjectId, ref: 'Installment' },
    paymentType: { type: String, enum: ['initial', 'installment', 'full', 'adjustment'], required: true },
    method: { type: String, enum: ['sslcommerz', 'bkash', 'bangla_qr', 'manual_adjustment'], required: true },
    amount: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['pending', 'pending_verification', 'paid', 'partial', 'overdue', 'failed', 'refunded'],
      default: 'pending',
    },
    transactionId: { type: String, sparse: true, unique: true },
    gatewaySessionKey: { type: String },
    gatewayValidationId: { type: String },
    gatewayRawResponse: { type: Schema.Types.Mixed },
    qrReference: { type: String },
    proofUrl: { type: String },
    proofNote: { type: String },
    verifiedBy: { type: Types.ObjectId, ref: 'User' },
    verifiedAt: { type: String },
    refundedBy: { type: Types.ObjectId, ref: 'User' },
    refundedAt: { type: String },
    refundReason: { type: String },
    paidAt: { type: String },
  },
  { timestamps: true }
);

const installmentPlanSchema = new Schema(
  {
    enrollmentId: { type: Types.ObjectId, ref: 'Enrollment', required: true, unique: true },
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    totalFee: { type: Number, required: true },
    initialPaid: { type: Number, required: true },
    remainingBalance: { type: Number, required: true },
    installmentAmount: { type: Number, required: true },
    numberOfInstallments: { type: Number, required: true },
    gracePeriodDays: { type: Number, default: 5 },
    lateFeeAmount: { type: Number, default: 500 },
    status: { type: String, enum: ['active', 'completed', 'overdue', 'cancelled'], default: 'active' },
  },
  { timestamps: true }
);

const installmentSchema = new Schema(
  {
    planId: { type: Types.ObjectId, ref: 'InstallmentPlan', required: true },
    enrollmentId: { type: Types.ObjectId, ref: 'Enrollment', required: true },
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    installmentNumber: { type: Number, required: true },
    label: { type: String, required: true },
    dueAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    lateFeeApplied: { type: Number, default: 0 },
    dueDate: { type: String, required: true },
    status: { type: String, enum: ['pending', 'partial', 'paid', 'overdue'], default: 'pending' },
    paidAt: { type: String },
  },
  { timestamps: true }
);

const attendanceSessionSchema = new Schema(
  {
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    batchId: { type: Types.ObjectId, ref: 'Batch', required: true },
    sessionTitle: { type: String, required: true },
    attendanceDate: { type: String, required: true },
    createdBy: { type: Types.ObjectId, ref: 'User', required: true },
    finalized: { type: Boolean, default: false },
    finalizedAt: { type: String },
    finalizedBy: { type: Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);
attendanceSessionSchema.index({ batchId: 1, attendanceDate: 1, sessionTitle: 1 }, { unique: true });

const attendanceRecordSchema = new Schema(
  {
    sessionId: { type: Types.ObjectId, ref: 'AttendanceSession', required: true },
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    batchId: { type: Types.ObjectId, ref: 'Batch', required: true },
    attendanceDate: { type: String, required: true },
    status: { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
    markedBy: { type: Types.ObjectId, ref: 'User', required: true },
    remarks: { type: String },
  },
  { timestamps: true }
);
attendanceRecordSchema.index({ sessionId: 1, studentId: 1 }, { unique: true });

const examSchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    instructions: { type: String, default: '' },
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    batchId: { type: Types.ObjectId, ref: 'Batch', required: true },
    examDate: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    totalMarks: { type: Number, required: true, min: 1 },
    passingMarks: { type: Number, required: true, min: 0 },
    maxAttempts: { type: Number, default: 1, min: 1 },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
    resultsPublished: { type: Boolean, default: false },
    resultsPublishedAt: { type: String },
    createdBy: { type: Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const questionSchema = new Schema(
  {
    examId: { type: Types.ObjectId, ref: 'Exam', required: true },
    order: { type: Number, required: true },
    type: { type: String, enum: ['mcq_single', 'mcq_multi', 'true_false', 'short_answer'], required: true },
    prompt: { type: String, required: true },
    options: [{ type: String }],
    correctAnswers: [{ type: String }],
    marks: { type: Number, required: true, min: 1 },
  },
  { timestamps: true }
);

const examAttemptSchema = new Schema(
  {
    examId: { type: Types.ObjectId, ref: 'Exam', required: true },
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    attemptNumber: { type: Number, required: true },
    startedAt: { type: String, required: true },
    expiresAt: { type: String, required: true },
    submittedAt: { type: String },
    status: { type: String, enum: ['in_progress', 'submitted', 'auto_submitted'], default: 'in_progress' },
  },
  { timestamps: true }
);
examAttemptSchema.index({ examId: 1, studentId: 1, attemptNumber: 1 }, { unique: true });

const examAnswerSchema = new Schema(
  {
    attemptId: { type: Types.ObjectId, ref: 'ExamAttempt', required: true },
    examId: { type: Types.ObjectId, ref: 'Exam', required: true },
    questionId: { type: Types.ObjectId, ref: 'Question', required: true },
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    selectedAnswers: [{ type: String }],
    shortAnswerText: { type: String },
    awardedMarks: { type: Number },
    isGraded: { type: Boolean, default: false },
  },
  { timestamps: true }
);
examAnswerSchema.index({ attemptId: 1, questionId: 1 }, { unique: true });

const examResultSchema = new Schema(
  {
    examId: { type: Types.ObjectId, ref: 'Exam', required: true },
    attemptId: { type: Types.ObjectId, ref: 'ExamAttempt', required: true, unique: true },
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    totalMarks: { type: Number, required: true },
    obtainedMarks: { type: Number, required: true },
    percentage: { type: Number, required: true },
    passed: { type: Boolean, required: true },
    published: { type: Boolean, default: false },
    publishedAt: { type: String },
    teacherFeedback: { type: String },
    gradedBy: { type: Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const noticeSchema = new Schema(
  {
    title: { type: String, required: true },
    category: { type: String, enum: ['course', 'exam', 'schedule', 'payment', 'general', 'holiday'], required: true },
    description: { type: String, required: true },
    attachmentUrl: { type: String },
    targetAudience: { type: String, enum: ['all', 'students', 'mentors', 'course_specific'], default: 'all' },
    courseId: { type: Types.ObjectId, ref: 'Course' },
    publishDate: { type: String, required: true },
    expiryDate: { type: String },
    status: { type: String, enum: ['draft', 'published', 'scheduled', 'expired'], default: 'published' },
    createdBy: { type: Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const reviewSchema = new Schema(
  {
    studentId: { type: Types.ObjectId, ref: 'User' },
    studentName: { type: String, required: true },
    studentPhotoUrl: { type: String },
    courseName: { type: String },
    rating: { type: Number, required: true, min: 1, max: 5 },
    reviewText: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    moderatedBy: { type: Types.ObjectId, ref: 'User' },
    moderatedAt: { type: String },
  },
  { timestamps: true }
);

const successStorySchema = new Schema(
  {
    studentName: { type: String, required: true },
    courseName: { type: String, required: true },
    achievement: { type: String, required: true },
    studentImageUrl: { type: String },
    description: { type: String, required: true },
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const contactMessageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['new', 'read', 'replied', 'archived'], default: 'new' },
    adminNotes: { type: String },
    inquiryType: { type: String, enum: ['general', 'global_immigration'], default: 'general' },
    preferredCountry: { type: String, trim: true },
    preferredProgram: { type: String, trim: true },
    serviceInterest: { type: String, trim: true },
    immigrationStatus: {
      type: String,
      enum: ['New', 'Contacted', 'Processing', 'Document Required', 'Approved', 'Rejected', 'Completed'],
      default: 'New',
    },
    sourcePage: { type: String, trim: true },
  },
  { timestamps: true }
);
contactMessageSchema.index({ inquiryType: 1, immigrationStatus: 1, preferredCountry: 1, createdAt: -1 });

const inquiryNoteSchema = new Schema(
  {
    inquiryId: { type: Types.ObjectId, ref: 'ContactMessage', required: true },
    authorId: { type: Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    note: { type: String, required: true },
  },
  { timestamps: true }
);
inquiryNoteSchema.index({ inquiryId: 1, createdAt: -1 });

const immigrationSettingsSchema = new Schema(
  {
    singletonKey: { type: String, required: true, unique: true, default: 'primary' },
    heroTitle: { type: String, required: true },
    heroSubtitle: { type: String, required: true },
    heroDescription: { type: String, required: true },
    heroImageUrl: { type: String, required: true },
    heroPrimaryCtaText: { type: String, required: true },
    heroPrimaryCtaUrl: { type: String, required: true },
    heroSecondaryCtaText: { type: String, required: true },
    heroSecondaryCtaUrl: { type: String, required: true },
    heroVisible: { type: Boolean, default: true },
    worldSuccessTitle: { type: String, required: true },
    worldSuccessSubtitle: { type: String, required: true },
    worldSuccessDescription: { type: String, required: true },
    worldSuccessImageUrl: { type: String, required: true },
    worldSuccessCtaText: { type: String, required: true },
    worldSuccessCtaUrl: { type: String, required: true },
    worldSuccessVisible: { type: Boolean, default: true },
    whyChooseTitle: { type: String, required: true },
    whyChooseSubtitle: { type: String, required: true },
    whyChooseVisible: { type: Boolean, default: true },
    consultationTitle: { type: String, required: true },
    consultationDescription: { type: String, required: true },
    consultationWhatsappNumber: { type: String, required: true },
    consultationPhone: { type: String, required: true },
    consultationEmail: { type: String, required: true },
    consultationAddress: { type: String, required: true },
    consultationCtaText: { type: String, required: true },
    consultationCtaUrl: { type: String, required: true },
    consultationVisible: { type: Boolean, default: true },
    whatsappNumber: { type: String, required: true },
    whatsappDefaultMessage: { type: String, required: true },
    whatsappVisible: { type: Boolean, default: true },
    whatsappTooltip: { type: String, required: true },
    whatsappPosition: { type: String, enum: ['bottom-right', 'bottom-left'], default: 'bottom-right' },
    seoTitle: { type: String, required: true },
    seoDescription: { type: String, required: true },
    seoKeywords: { type: String, default: '' },
    ogImageUrl: { type: String, default: '' },
    canonicalUrl: { type: String, default: '' },
    robotsIndex: { type: Boolean, default: true },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

const studyDestinationSchema = new Schema(
  {
    countryName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    headline: { type: String, required: true, trim: true },
    imageUrl: { type: String, required: true },
    flagUrl: { type: String, default: '' },
    summary: { type: String, required: true },
    degreeFocus: { type: String, required: true },
    languageFocus: { type: String, required: true },
    studyOpportunities: [{ type: String }],
    requirements: [{ type: String }],
    benefits: [{ type: String }],
    topics: [{ title: String, description: String }],
    ctaText: { type: String, required: true },
    ctaUrl: { type: String, required: true },
    displayOrder: { type: Number, default: 1 },
    status: { type: String, enum: ['published', 'draft'], default: 'published' },
  },
  { timestamps: true }
);
studyDestinationSchema.index({ status: 1, displayOrder: 1 });

const immigrationServiceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    shortDescription: { type: String, required: true },
    detailedInfo: { type: String, default: '' },
    iconName: { type: String, default: 'Compass' },
    imageUrl: { type: String, default: '' },
    displayOrder: { type: Number, default: 1 },
    status: { type: String, enum: ['published', 'draft'], default: 'published' },
  },
  { timestamps: true }
);
immigrationServiceSchema.index({ status: 1, displayOrder: 1 });

const immigrationSuccessStorySchema = new Schema(
  {
    studentName: { type: String, required: true, trim: true },
    destinationCountry: { type: String, required: true, trim: true },
    programTitle: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    testimonial: { type: String, default: '' },
    studentPhotoUrl: { type: String, default: '' },
    displayOrder: { type: Number, default: 1 },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ['published', 'draft'], default: 'published' },
  },
  { timestamps: true }
);
immigrationSuccessStorySchema.index({ status: 1, displayOrder: 1 });

const immigrationWhyChooseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    iconName: { type: String, default: 'CheckCircle2' },
    displayOrder: { type: Number, default: 1 },
    status: { type: String, enum: ['published', 'draft'], default: 'published' },
  },
  { timestamps: true }
);
immigrationWhyChooseSchema.index({ status: 1, displayOrder: 1 });

const mediaAssetSchema = new Schema(
  {
    filename: { type: String, required: true },
    mimeType: { type: String, enum: ['image/png', 'image/jpeg', 'image/webp'], required: true },
    sizeBytes: { type: Number, required: true },
    base64Data: { type: String, required: true },
    uploadedBy: { type: Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const websiteSettingsSchema = new Schema(
  {
    singletonKey: { type: String, required: true, unique: true, default: 'primary' },
    instituteName: { type: String, required: true },
    tagline: { type: String, required: true },
    logoUrl: { type: String },
    heroTitle: { type: String, required: true },
    heroSubtitle: { type: String, required: true },
    heroImageUrl: { type: String, required: true },
    aboutTitle: { type: String, required: true },
    aboutDescription: { type: String, required: true },
    whyChooseUs: [{ title: String, description: String }],
    phone: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true },
    googleMapsUrl: { type: String, required: true },
    facebookUrl: { type: String, required: true },
    youtubeUrl: { type: String },
    linkedinUrl: { type: String },
    footerText: { type: String, required: true },
    seoTitle: { type: String, required: true },
    seoDescription: { type: String, required: true },
    banglaQrImageUrl: { type: String, required: true },
    banglaQrMerchantName: { type: String, required: true },
    banglaQrMerchantNumber: { type: String, required: true },
    minInitialPayment: { type: Number, default: 10000 },
    minInstallmentAmount: { type: Number, default: 5000 },
    defaultInstallmentCount: { type: Number, default: 4 },
    gracePeriodDays: { type: Number, default: 5 },
    lateFeeAmount: { type: Number, default: 500 },
  },
  { timestamps: true }
);

const smsLogSchema = new Schema(
  {
    idempotencyKey: { type: String, required: true, unique: true },
    studentId: { type: Types.ObjectId, ref: 'User' },
    recipientName: { type: String, required: true },
    phone: { type: String, required: true },
    eventType: {
      type: String,
      enum: ['attendance_present', 'attendance_absent', 'installment_reminder', 'overdue_reminder', 'exam_reminder', 'manual'],
      required: true,
    },
    message: { type: String, required: true },
    status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'queued' },
    attempts: { type: Number, default: 0 },
    providerResponse: { type: String },
    lastAttemptAt: { type: String },
    sentAt: { type: String },
  },
  { timestamps: true }
);

const emailLogSchema = new Schema(
  {
    recipientEmail: { type: String, required: true },
    recipientName: { type: String },
    eventType: {
      type: String,
      enum: ['email_verification', 'password_reset', 'enrollment_confirmation', 'installment_reminder', 'manual'],
      required: true,
    },
    subject: { type: String, required: true },
    bodyPreview: { type: String, required: true },
    actionUrl: { type: String },
    status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'queued' },
    providerResponse: { type: String },
    sentAt: { type: String },
  },
  { timestamps: true }
);

const auditLogSchema = new Schema(
  {
    actorId: { type: String, required: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, required: true },
    summary: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

function getModel<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const MongooseModels = {
  users: () => getModel('User', userSchema),
  studentProfiles: () => getModel('StudentProfile', studentProfileSchema),
  adminProfiles: () => getModel('AdminProfile', adminProfileSchema),
  courseCategories: () => getModel('CourseCategory', courseCategorySchema),
  courses: () => getModel('Course', courseSchema),
  mentors: () => getModel('Mentor', mentorSchema),
  batches: () => getModel('Batch', batchSchema),
  enrollments: () => getModel('Enrollment', enrollmentSchema),
  payments: () => getModel('Payment', paymentSchema),
  installmentPlans: () => getModel('InstallmentPlan', installmentPlanSchema),
  installments: () => getModel('Installment', installmentSchema),
  attendanceSessions: () => getModel('AttendanceSession', attendanceSessionSchema),
  attendanceRecords: () => getModel('AttendanceRecord', attendanceRecordSchema),
  exams: () => getModel('Exam', examSchema),
  questions: () => getModel('Question', questionSchema),
  examAttempts: () => getModel('ExamAttempt', examAttemptSchema),
  examAnswers: () => getModel('ExamAnswer', examAnswerSchema),
  examResults: () => getModel('ExamResult', examResultSchema),
  notices: () => getModel('Notice', noticeSchema),
  reviews: () => getModel('Review', reviewSchema),
  successStories: () => getModel('SuccessStory', successStorySchema),
  contactMessages: () => getModel('ContactMessage', contactMessageSchema),
  inquiryNotes: () => getModel('InquiryNote', inquiryNoteSchema),
  immigrationSettings: () => getModel('ImmigrationSettings', immigrationSettingsSchema),
  studyDestinations: () => getModel('StudyDestination', studyDestinationSchema),
  immigrationServices: () => getModel('ImmigrationService', immigrationServiceSchema),
  immigrationSuccessStories: () => getModel('ImmigrationSuccessStory', immigrationSuccessStorySchema),
  immigrationWhyChooseItems: () => getModel('ImmigrationWhyChoose', immigrationWhyChooseSchema),
  mediaAssets: () => getModel('MediaAsset', mediaAssetSchema),
  websiteSettings: () => getModel('WebsiteSettings', websiteSettingsSchema),
  smsLogs: () => getModel('SMSLog', smsLogSchema),
  emailLogs: () => getModel('EmailLog', emailLogSchema),
  auditLogs: () => getModel('AuditLog', auditLogSchema),
};
