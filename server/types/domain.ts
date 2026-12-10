export type UserRole = 'super_admin' | 'admin' | 'accountant' | 'mentor' | 'student';

export interface BaseDocument {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserDoc extends BaseDocument {
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  emailVerified: boolean;
  emailVerificationTokenHash?: string;
  emailVerificationExpires?: string;
  passwordResetTokenHash?: string;
  passwordResetExpires?: string;
  isActive: boolean;
  smsConsent: boolean;
  avatarUrl?: string;
  lastLoginAt?: string;
}

export interface StudentProfileDoc extends BaseDocument {
  userId: string;
  studentCode: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
  dateOfBirth?: string;
  educationLevel?: string;
  targetCountry?: string;
  notes?: string;
}

export interface AdminProfileDoc extends BaseDocument {
  userId: string;
  department?: string;
  designation?: string;
  permissions: string[];
}

export interface CourseCategoryDoc extends BaseDocument {
  name: string;
  slug: string;
  description?: string;
  isActive: boolean;
}

export interface CourseDoc extends BaseDocument {
  title: string;
  slug: string;
  categoryId: string;
  categoryName?: string;
  shortDescription: string;
  description: string;
  thumbnailUrl?: string;
  fee: number;
  minInitialPayment: number;
  installmentAmount: number;
  installmentCount: number;
  duration: string;
  classSchedule: string;
  classType: 'Offline' | 'Online' | 'Hybrid';
  mentorId?: string;
  syllabus: { module: string; topics: string[] }[];
  learningOutcomes: string[];
  enrollmentInstructions: string;
  status: 'draft' | 'published' | 'archived';
  featured: boolean;
}

export interface MentorDoc extends BaseDocument {
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  profileImageUrl?: string;
  designation: string;
  specialization: string;
  experience: string;
  education: string;
  biography: string;
  assignedCourseIds: string[];
  status: 'active' | 'inactive';
}

export interface BatchDoc extends BaseDocument {
  name: string;
  code: string;
  courseId: string;
  mentorId?: string;
  schedule: string;
  startDate: string;
  endDate?: string;
  maxSeats: number;
  enrolledCount: number;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
}

export interface EnrollmentDoc extends BaseDocument {
  studentId: string;
  courseId: string;
  batchId: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  paymentPlan: 'full' | 'installment';
  totalFee: number;
  totalPaid: number;
  remainingBalance: number;
  status: 'pending_payment' | 'pending_approval' | 'active' | 'completed' | 'rejected' | 'cancelled';
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
}

export type PaymentMethod = 'sslcommerz' | 'bkash' | 'bangla_qr' | 'manual_adjustment';
export type PaymentStatus = 'pending' | 'pending_verification' | 'paid' | 'partial' | 'overdue' | 'failed' | 'refunded';

export interface PaymentDoc extends BaseDocument {
  receiptNumber: string;
  studentId: string;
  enrollmentId: string;
  courseId: string;
  installmentId?: string;
  paymentType: 'initial' | 'installment' | 'full' | 'adjustment';
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  transactionId?: string;
  gatewaySessionKey?: string;
  gatewayValidationId?: string;
  gatewayRawResponse?: Record<string, unknown>;
  qrReference?: string;
  proofUrl?: string;
  proofNote?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  refundedBy?: string;
  refundedAt?: string;
  refundReason?: string;
  paidAt?: string;
}

export interface InstallmentPlanDoc extends BaseDocument {
  enrollmentId: string;
  studentId: string;
  courseId: string;
  totalFee: number;
  initialPaid: number;
  remainingBalance: number;
  installmentAmount: number;
  numberOfInstallments: number;
  gracePeriodDays: number;
  lateFeeAmount: number;
  status: 'active' | 'completed' | 'overdue' | 'cancelled';
}

export interface InstallmentDoc extends BaseDocument {
  planId: string;
  enrollmentId: string;
  studentId: string;
  installmentNumber: number;
  label: string;
  dueAmount: number;
  paidAmount: number;
  lateFeeApplied: number;
  dueDate: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  paidAt?: string;
}

export interface AttendanceSessionDoc extends BaseDocument {
  courseId: string;
  batchId: string;
  sessionTitle: string;
  attendanceDate: string;
  createdBy: string;
  finalized: boolean;
  finalizedAt?: string;
  finalizedBy?: string;
}

export interface AttendanceRecordDoc extends BaseDocument {
  sessionId: string;
  studentId: string;
  courseId: string;
  batchId: string;
  attendanceDate: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  markedBy: string;
  remarks?: string;
}

export interface ExamDoc extends BaseDocument {
  title: string;
  description: string;
  instructions: string;
  courseId: string;
  batchId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  maxAttempts: number;
  status: 'draft' | 'published' | 'archived';
  resultsPublished: boolean;
  resultsPublishedAt?: string;
  createdBy: string;
}

export interface QuestionDoc extends BaseDocument {
  examId: string;
  order: number;
  type: 'mcq_single' | 'mcq_multi' | 'true_false' | 'short_answer';
  prompt: string;
  options: string[];
  correctAnswers: string[];
  marks: number;
}

export interface ExamAttemptDoc extends BaseDocument {
  examId: string;
  studentId: string;
  attemptNumber: number;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string;
  status: 'in_progress' | 'submitted' | 'auto_submitted';
}

export interface ExamAnswerDoc extends BaseDocument {
  attemptId: string;
  examId: string;
  questionId: string;
  studentId: string;
  selectedAnswers: string[];
  shortAnswerText?: string;
  awardedMarks?: number;
  isGraded: boolean;
}

export interface ExamResultDoc extends BaseDocument {
  examId: string;
  attemptId: string;
  studentId: string;
  courseId: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  passed: boolean;
  published: boolean;
  publishedAt?: string;
  teacherFeedback?: string;
  gradedBy?: string;
}

export interface NoticeDoc extends BaseDocument {
  title: string;
  category: 'course' | 'exam' | 'schedule' | 'payment' | 'general' | 'holiday';
  description: string;
  attachmentUrl?: string;
  targetAudience: 'all' | 'students' | 'mentors' | 'course_specific';
  courseId?: string;
  publishDate: string;
  expiryDate?: string;
  status: 'draft' | 'published' | 'scheduled' | 'expired';
  createdBy: string;
}

export interface ReviewDoc extends BaseDocument {
  studentId?: string;
  studentName: string;
  studentPhotoUrl?: string;
  courseName?: string;
  rating: number;
  reviewText: string;
  status: 'pending' | 'approved' | 'rejected';
  moderatedBy?: string;
  moderatedAt?: string;
}

export interface SuccessStoryDoc extends BaseDocument {
  studentName: string;
  courseName: string;
  achievement: string;
  studentImageUrl?: string;
  description: string;
  status: 'draft' | 'published';
  featured: boolean;
}

export type ImmigrationInquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Processing'
  | 'Document Required'
  | 'Approved'
  | 'Rejected'
  | 'Completed';

export interface ContactMessageDoc extends BaseDocument {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied' | 'archived';
  adminNotes?: string;
  inquiryType?: 'general' | 'global_immigration';
  preferredCountry?: string;
  preferredProgram?: string;
  serviceInterest?: string;
  immigrationStatus?: ImmigrationInquiryStatus;
  sourcePage?: string;
}

export interface InquiryNoteDoc extends BaseDocument {
  inquiryId: string;
  authorId: string;
  authorName: string;
  note: string;
}

export interface ImmigrationSettingsDoc extends BaseDocument {
  singletonKey: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  heroImageUrl: string;
  heroPrimaryCtaText: string;
  heroPrimaryCtaUrl: string;
  heroSecondaryCtaText: string;
  heroSecondaryCtaUrl: string;
  heroVisible: boolean;
  worldSuccessTitle: string;
  worldSuccessSubtitle: string;
  worldSuccessDescription: string;
  worldSuccessImageUrl: string;
  worldSuccessCtaText: string;
  worldSuccessCtaUrl: string;
  worldSuccessVisible: boolean;
  whyChooseTitle: string;
  whyChooseSubtitle: string;
  whyChooseVisible: boolean;
  consultationTitle: string;
  consultationDescription: string;
  consultationWhatsappNumber: string;
  consultationPhone: string;
  consultationEmail: string;
  consultationAddress: string;
  consultationCtaText: string;
  consultationCtaUrl: string;
  consultationVisible: boolean;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  whatsappVisible: boolean;
  whatsappTooltip: string;
  whatsappPosition: 'bottom-right' | 'bottom-left';
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  ogImageUrl: string;
  canonicalUrl: string;
  robotsIndex: boolean;
  updatedBy?: string;
}

export interface StudyDestinationDoc extends BaseDocument {
  countryName: string;
  slug: string;
  headline: string;
  imageUrl: string;
  flagUrl?: string;
  summary: string;
  degreeFocus: string;
  languageFocus: string;
  studyOpportunities: string[];
  requirements: string[];
  benefits: string[];
  topics: { title: string; description: string }[];
  ctaText: string;
  ctaUrl: string;
  displayOrder: number;
  status: 'published' | 'draft';
}

export interface ImmigrationServiceDoc extends BaseDocument {
  title: string;
  slug: string;
  shortDescription: string;
  detailedInfo: string;
  iconName: string;
  imageUrl?: string;
  displayOrder: number;
  status: 'published' | 'draft';
}

export interface ImmigrationSuccessStoryDoc extends BaseDocument {
  studentName: string;
  destinationCountry: string;
  programTitle: string;
  description: string;
  testimonial: string;
  studentPhotoUrl?: string;
  displayOrder: number;
  featured: boolean;
  status: 'published' | 'draft';
}

export interface ImmigrationWhyChooseDoc extends BaseDocument {
  title: string;
  description: string;
  iconName: string;
  displayOrder: number;
  status: 'published' | 'draft';
}

export interface MediaAssetDoc extends BaseDocument {
  filename: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  base64Data: string;
  uploadedBy: string;
}

export interface WebsiteSettingsDoc extends BaseDocument {
  singletonKey: string;
  instituteName: string;
  tagline: string;
  logoUrl?: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  aboutTitle: string;
  aboutDescription: string;
  whyChooseUs: { title: string; description: string }[];
  phone: string;
  email: string;
  address: string;
  googleMapsUrl: string;
  facebookUrl: string;
  youtubeUrl?: string;
  linkedinUrl?: string;
  footerText: string;
  seoTitle: string;
  seoDescription: string;
  banglaQrImageUrl: string;
  banglaQrMerchantName: string;
  banglaQrMerchantNumber: string;
  minInitialPayment: number;
  minInstallmentAmount: number;
  defaultInstallmentCount: number;
  gracePeriodDays: number;
  lateFeeAmount: number;
}

export interface SMSLogDoc extends BaseDocument {
  idempotencyKey: string;
  studentId?: string;
  recipientName: string;
  phone: string;
  eventType: 'attendance_present' | 'attendance_absent' | 'installment_reminder' | 'overdue_reminder' | 'exam_reminder' | 'manual';
  message: string;
  status: 'queued' | 'sent' | 'failed';
  attempts: number;
  providerResponse?: string;
  lastAttemptAt?: string;
  sentAt?: string;
}

export interface EmailLogDoc extends BaseDocument {
  recipientEmail: string;
  recipientName?: string;
  eventType: 'email_verification' | 'password_reset' | 'enrollment_confirmation' | 'installment_reminder' | 'manual';
  subject: string;
  bodyPreview: string;
  actionUrl?: string;
  status: 'queued' | 'sent' | 'failed';
  providerResponse?: string;
  sentAt?: string;
}

export interface AuditLogDoc extends BaseDocument {
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}
