import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose, { Model } from 'mongoose';
import { MongooseModels } from '../models/mongooseModels.ts';
import type {
  UserDoc,
  StudentProfileDoc,
  AdminProfileDoc,
  CourseCategoryDoc,
  CourseDoc,
  MentorDoc,
  BatchDoc,
  EnrollmentDoc,
  PaymentDoc,
  InstallmentPlanDoc,
  InstallmentDoc,
  AttendanceSessionDoc,
  AttendanceRecordDoc,
  ExamDoc,
  QuestionDoc,
  ExamAttemptDoc,
  ExamAnswerDoc,
  ExamResultDoc,
  NoticeDoc,
  ReviewDoc,
  SuccessStoryDoc,
  ContactMessageDoc,
  InquiryNoteDoc,
  ImmigrationSettingsDoc,
  StudyDestinationDoc,
  ImmigrationServiceDoc,
  ImmigrationSuccessStoryDoc,
  ImmigrationWhyChooseDoc,
  MediaAssetDoc,
  WebsiteSettingsDoc,
  SMSLogDoc,
  EmailLogDoc,
  AuditLogDoc,
  BaseDocument,
} from '../types/domain.ts';

export type CollectionMap = {
  users: UserDoc;
  studentProfiles: StudentProfileDoc;
  adminProfiles: AdminProfileDoc;
  courseCategories: CourseCategoryDoc;
  courses: CourseDoc;
  mentors: MentorDoc;
  batches: BatchDoc;
  enrollments: EnrollmentDoc;
  payments: PaymentDoc;
  installmentPlans: InstallmentPlanDoc;
  installments: InstallmentDoc;
  attendanceSessions: AttendanceSessionDoc;
  attendanceRecords: AttendanceRecordDoc;
  exams: ExamDoc;
  questions: QuestionDoc;
  examAttempts: ExamAttemptDoc;
  examAnswers: ExamAnswerDoc;
  examResults: ExamResultDoc;
  notices: NoticeDoc;
  reviews: ReviewDoc;
  successStories: SuccessStoryDoc;
  contactMessages: ContactMessageDoc;
  inquiryNotes: InquiryNoteDoc;
  immigrationSettings: ImmigrationSettingsDoc;
  studyDestinations: StudyDestinationDoc;
  immigrationServices: ImmigrationServiceDoc;
  immigrationSuccessStories: ImmigrationSuccessStoryDoc;
  immigrationWhyChooseItems: ImmigrationWhyChooseDoc;
  mediaAssets: MediaAssetDoc;
  websiteSettings: WebsiteSettingsDoc;
  smsLogs: SMSLogDoc;
  emailLogs: EmailLogDoc;
  auditLogs: AuditLogDoc;
};

export type CollectionName = keyof CollectionMap;

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'mltc_data')
  : path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'mltc_db.json');

type RawStore = { [K in CollectionName]: CollectionMap[K][] };

function createEmptyStore(): RawStore {
  return {
    users: [],
    studentProfiles: [],
    adminProfiles: [],
    courseCategories: [],
    courses: [],
    mentors: [],
    batches: [],
    enrollments: [],
    payments: [],
    installmentPlans: [],
    installments: [],
    attendanceSessions: [],
    attendanceRecords: [],
    exams: [],
    questions: [],
    examAttempts: [],
    examAnswers: [],
    examResults: [],
    notices: [],
    reviews: [],
    successStories: [],
    contactMessages: [],
    inquiryNotes: [],
    immigrationSettings: [],
    studyDestinations: [],
    immigrationServices: [],
    immigrationSuccessStories: [],
    immigrationWhyChooseItems: [],
    mediaAssets: [],
    websiteSettings: [],
    smsLogs: [],
    emailLogs: [],
    auditLogs: [],
  };
}

let useMongoose = false;
let localStore: RawStore = createEmptyStore();
let mutexQueue: Promise<void> = Promise.resolve();

export function generateObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function loadLocalStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<RawStore>;
      localStore = { ...createEmptyStore(), ...parsed };
    } else {
      localStore = createEmptyStore();
      persistLocalStore();
    }
  } catch (err) {
    console.error('Failed to initialize local document store:', err);
    localStore = createEmptyStore();
  }
}

function persistLocalStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(localStore, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export async function connectDatabase(): Promise<{ mode: 'mongodb' | 'local_document_store' }> {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    if (mongoose.connection.readyState === 1) {
      useMongoose = true;
      return { mode: 'mongodb' };
    }
    await mongoose.connect(uri);
    useMongoose = true;
    console.log('Connected to MongoDB via Mongoose.');
    return { mode: 'mongodb' };
  }
  loadLocalStore();
  useMongoose = false;
  console.log(`MONGODB_URI not configured; running persistent local document store in ${DATA_FILE}.`);
  return { mode: 'local_document_store' };
}

export function isMongoConnected(): boolean {
  return useMongoose;
}

export async function withTransactionLock<T>(fn: () => Promise<T>): Promise<T> {
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const prev = mutexQueue;
  mutexQueue = prev.then(() => next);
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

function normalizeDoc<T>(doc: unknown): T {
  if (!doc) return doc as T;
  const plain = typeof (doc as { toObject?: () => unknown }).toObject === 'function'
    ? (doc as { toObject: () => Record<string, unknown> }).toObject()
    : ({ ...(doc as Record<string, unknown>) });
  if (plain._id !== undefined && plain._id !== null) {
    plain._id = String(plain._id);
  }
  for (const key of Object.keys(plain)) {
    const val = plain[key];
    if (val instanceof Date) {
      plain[key] = val.toISOString();
    } else if (val && typeof val === 'object' && !Array.isArray(val) && '_bsontype' in (val as Record<string, unknown>)) {
      plain[key] = String(val);
    } else if (Array.isArray(val)) {
      plain[key] = val.map((item) =>
        item && typeof item === 'object' && '_bsontype' in (item as Record<string, unknown>) ? String(item) : item
      );
    }
  }
  return plain as T;
}

function matchesFilter<T extends Record<string, unknown>>(doc: T, filter: Record<string, unknown>): boolean {
  for (const [key, condition] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(condition)) {
      const ok = condition.some((sub) => matchesFilter(doc, sub as Record<string, unknown>));
      if (!ok) return false;
      continue;
    }
    const value = doc[key];
    if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
      const ops = condition as Record<string, unknown>;
      if ('$in' in ops && Array.isArray(ops.$in)) {
        if (!ops.$in.map(String).includes(String(value))) return false;
      }
      if ('$nin' in ops && Array.isArray(ops.$nin)) {
        if (ops.$nin.map(String).includes(String(value))) return false;
      }
      if ('$ne' in ops) {
        if (String(value) === String(ops.$ne)) return false;
      }
      if ('$gte' in ops && String(value) < String(ops.$gte)) return false;
      if ('$lte' in ops && String(value) > String(ops.$lte)) return false;
      if ('$gt' in ops && !(Number(value) > Number(ops.$gt))) return false;
      if ('$lt' in ops && !(Number(value) < Number(ops.$lt))) return false;
    } else {
      if (condition === undefined) continue;
      if (String(value) !== String(condition)) return false;
    }
  }
  return true;
}

function enforceLocalUniqueConstraints<K extends CollectionName>(
  collection: K,
  doc: CollectionMap[K],
  excludeId?: string
) {
  const list = localStore[collection] as CollectionMap[K][];
  const others = excludeId ? list.filter((d) => d._id !== excludeId) : list;

  if (collection === 'users') {
    const u = doc as UserDoc;
    if (others.some((o) => (o as UserDoc).email.toLowerCase() === u.email.toLowerCase())) {
      throw Object.assign(new Error('An account with this email already exists.'), { code: 11000 });
    }
  } else if (collection === 'courseCategories') {
    const c = doc as CourseCategoryDoc;
    if (others.some((o) => (o as CourseCategoryDoc).slug === c.slug || (o as CourseCategoryDoc).name.toLowerCase() === c.name.toLowerCase())) {
      throw Object.assign(new Error('Category name or slug already exists.'), { code: 11000 });
    }
  } else if (collection === 'courses') {
    const c = doc as CourseDoc;
    if (others.some((o) => (o as CourseDoc).slug === c.slug)) {
      throw Object.assign(new Error('Course slug already exists.'), { code: 11000 });
    }
  } else if (collection === 'mentors') {
    const m = doc as MentorDoc;
    if (others.some((o) => (o as MentorDoc).email.toLowerCase() === m.email.toLowerCase())) {
      throw Object.assign(new Error('Mentor email already exists.'), { code: 11000 });
    }
  } else if (collection === 'batches') {
    const b = doc as BatchDoc;
    if (others.some((o) => (o as BatchDoc).code.toLowerCase() === b.code.toLowerCase())) {
      throw Object.assign(new Error('Batch code already exists.'), { code: 11000 });
    }
  } else if (collection === 'enrollments') {
    const e = doc as EnrollmentDoc;
    const activeStatuses = new Set(['pending_payment', 'pending_approval', 'active', 'completed']);
    if (
      activeStatuses.has(e.status) &&
      others.some(
        (o) =>
          (o as EnrollmentDoc).studentId === e.studentId &&
          (o as EnrollmentDoc).courseId === e.courseId &&
          activeStatuses.has((o as EnrollmentDoc).status)
      )
    ) {
      throw Object.assign(new Error('Duplicate enrollment: student already has an active or pending enrollment for this course.'), { code: 11000 });
    }
  } else if (collection === 'payments') {
    const p = doc as PaymentDoc;
    if (others.some((o) => (o as PaymentDoc).receiptNumber === p.receiptNumber)) {
      throw Object.assign(new Error('Duplicate receipt number.'), { code: 11000 });
    }
    if (p.transactionId && others.some((o) => (o as PaymentDoc).transactionId === p.transactionId)) {
      throw Object.assign(new Error('Duplicate transaction ID detected.'), { code: 11000 });
    }
  } else if (collection === 'attendanceSessions') {
    const s = doc as AttendanceSessionDoc;
    if (
      others.some(
        (o) =>
          (o as AttendanceSessionDoc).batchId === s.batchId &&
          (o as AttendanceSessionDoc).attendanceDate === s.attendanceDate &&
          (o as AttendanceSessionDoc).sessionTitle.toLowerCase() === s.sessionTitle.toLowerCase()
      )
    ) {
      throw Object.assign(new Error('Attendance session already exists for this batch, date, and title.'), { code: 11000 });
    }
  } else if (collection === 'attendanceRecords') {
    const r = doc as AttendanceRecordDoc;
    if (others.some((o) => (o as AttendanceRecordDoc).sessionId === r.sessionId && (o as AttendanceRecordDoc).studentId === r.studentId)) {
      throw Object.assign(new Error('Duplicate attendance record for this student and session.'), { code: 11000 });
    }
  } else if (collection === 'examAttempts') {
    const a = doc as ExamAttemptDoc;
    if (
      others.some(
        (o) =>
          (o as ExamAttemptDoc).examId === a.examId &&
          (o as ExamAttemptDoc).studentId === a.studentId &&
          (o as ExamAttemptDoc).attemptNumber === a.attemptNumber
      )
    ) {
      throw Object.assign(new Error('Duplicate exam attempt.'), { code: 11000 });
    }
  } else if (collection === 'examAnswers') {
    const a = doc as ExamAnswerDoc;
    if (others.some((o) => (o as ExamAnswerDoc).attemptId === a.attemptId && (o as ExamAnswerDoc).questionId === a.questionId)) {
      throw Object.assign(new Error('Duplicate exam answer.'), { code: 11000 });
    }
  } else if (collection === 'smsLogs') {
    const l = doc as SMSLogDoc;
    if (others.some((o) => (o as SMSLogDoc).idempotencyKey === l.idempotencyKey)) {
      throw Object.assign(new Error('Duplicate SMS idempotency key.'), { code: 11000 });
    }
  } else if (collection === 'studyDestinations') {
    const d = doc as StudyDestinationDoc;
    if (others.some((o) => (o as StudyDestinationDoc).slug.toLowerCase() === d.slug.toLowerCase())) {
      throw Object.assign(new Error('A study destination with this slug already exists.'), { code: 11000 });
    }
  } else if (collection === 'immigrationServices') {
    const s = doc as ImmigrationServiceDoc;
    if (others.some((o) => (o as ImmigrationServiceDoc).slug.toLowerCase() === s.slug.toLowerCase())) {
      throw Object.assign(new Error('An immigration service with this slug already exists.'), { code: 11000 });
    }
  }
}

function applyUpdate<T extends BaseDocument>(doc: T, update: Record<string, unknown>): T {
  const next = { ...doc, updatedAt: new Date().toISOString() } as unknown as Record<string, unknown>;
  for (const [key, val] of Object.entries(update)) {
    if (key === '$inc' && val && typeof val === 'object') {
      for (const [incKey, incVal] of Object.entries(val as Record<string, number>)) {
        next[incKey] = (Number(next[incKey]) || 0) + incVal;
      }
    } else if (key === '$set' && val && typeof val === 'object') {
      Object.assign(next, val);
    } else if (!key.startsWith('$')) {
      next[key] = val;
    }
  }
  return next as T;
}

function getMongooseModel<K extends CollectionName>(name: K): Model<CollectionMap[K]> {
  return MongooseModels[name]() as unknown as Model<CollectionMap[K]>;
}

export const db = {
  async find<K extends CollectionName>(
    collection: K,
    filter: Record<string, unknown> = {},
    options: { sort?: Record<string, 1 | -1>; limit?: number; skip?: number } = {}
  ): Promise<CollectionMap[K][]> {
    if (useMongoose) {
      let query = getMongooseModel(collection).find(filter);
      if (options.sort) query = query.sort(options.sort);
      if (options.skip) query = query.skip(options.skip);
      if (options.limit) query = query.limit(options.limit);
      const rows = await query.lean().exec();
      return rows.map((r) => normalizeDoc<CollectionMap[K]>(r));
    }
    let items = (localStore[collection] as CollectionMap[K][]).filter((d) =>
      matchesFilter(d as unknown as Record<string, unknown>, filter)
    );
    if (options.sort) {
      const sortEntries = Object.entries(options.sort);
      items = [...items].sort((a, b) => {
        for (const [k, dir] of sortEntries) {
          const av = (a as unknown as Record<string, unknown>)[k];
          const bv = (b as unknown as Record<string, unknown>)[k];
          if (av === bv) continue;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          if (typeof av === 'number' && typeof bv === 'number') {
            return (av - bv) * dir;
          }
          return String(av).localeCompare(String(bv)) * dir;
        }
        return 0;
      });
    }
    if (options.skip) items = items.slice(options.skip);
    if (options.limit) items = items.slice(0, options.limit);
    return items.map((i) => structuredClone(i));
  },

  async findOne<K extends CollectionName>(
    collection: K,
    filter: Record<string, unknown>
  ): Promise<CollectionMap[K] | null> {
    if (useMongoose) {
      const row = await getMongooseModel(collection).findOne(filter).lean().exec();
      return row ? normalizeDoc<CollectionMap[K]>(row) : null;
    }
    const found = (localStore[collection] as CollectionMap[K][]).find((d) =>
      matchesFilter(d as unknown as Record<string, unknown>, filter)
    );
    return found ? structuredClone(found) : null;
  },

  async findById<K extends CollectionName>(collection: K, id: string): Promise<CollectionMap[K] | null> {
    if (!id) return null;
    if (useMongoose) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const row = await getMongooseModel(collection).findById(id).lean().exec();
      return row ? normalizeDoc<CollectionMap[K]>(row) : null;
    }
    const found = (localStore[collection] as CollectionMap[K][]).find((d) => d._id === id);
    return found ? structuredClone(found) : null;
  },

  async count<K extends CollectionName>(collection: K, filter: Record<string, unknown> = {}): Promise<number> {
    if (useMongoose) {
      return getMongooseModel(collection).countDocuments(filter).exec();
    }
    return (localStore[collection] as CollectionMap[K][]).filter((d) =>
      matchesFilter(d as unknown as Record<string, unknown>, filter)
    ).length;
  },

  async create<K extends CollectionName>(
    collection: K,
    data: Omit<CollectionMap[K], '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<CollectionMap[K]> {
    if (useMongoose) {
      const created = await getMongooseModel(collection).create(data as never);
      return normalizeDoc<CollectionMap[K]>(created);
    }
    const now = new Date().toISOString();
    const doc = {
      ...structuredClone(data),
      _id: generateObjectId(),
      createdAt: now,
      updatedAt: now,
    } as CollectionMap[K];
    enforceLocalUniqueConstraints(collection, doc);
    (localStore[collection] as CollectionMap[K][]).push(doc);
    persistLocalStore();
    return structuredClone(doc);
  },

  async updateById<K extends CollectionName>(
    collection: K,
    id: string,
    update: Record<string, unknown>
  ): Promise<CollectionMap[K] | null> {
    if (!id) return null;
    if (useMongoose) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await getMongooseModel(collection)
        .findByIdAndUpdate(id, update, { new: true, runValidators: true })
        .lean()
        .exec();
      return updated ? normalizeDoc<CollectionMap[K]>(updated) : null;
    }
    const list = localStore[collection] as CollectionMap[K][];
    const idx = list.findIndex((d) => d._id === id);
    if (idx === -1) return null;
    const next = applyUpdate(list[idx], update);
    enforceLocalUniqueConstraints(collection, next, id);
    list[idx] = next;
    persistLocalStore();
    return structuredClone(next);
  },

  async updateMany<K extends CollectionName>(
    collection: K,
    filter: Record<string, unknown>,
    update: Record<string, unknown>
  ): Promise<number> {
    if (useMongoose) {
      const res = await getMongooseModel(collection).updateMany(filter, update).exec();
      return res.modifiedCount || 0;
    }
    const list = localStore[collection] as CollectionMap[K][];
    let count = 0;
    for (let i = 0; i < list.length; i++) {
      if (matchesFilter(list[i] as unknown as Record<string, unknown>, filter)) {
        list[i] = applyUpdate(list[i], update);
        count++;
      }
    }
    if (count > 0) persistLocalStore();
    return count;
  },

  async deleteById<K extends CollectionName>(collection: K, id: string): Promise<boolean> {
    if (!id) return false;
    if (useMongoose) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await getMongooseModel(collection).findByIdAndDelete(id).exec();
      return Boolean(res);
    }
    const list = localStore[collection] as CollectionMap[K][];
    const idx = list.findIndex((d) => d._id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    persistLocalStore();
    return true;
  },

  async deleteMany<K extends CollectionName>(collection: K, filter: Record<string, unknown>): Promise<number> {
    if (useMongoose) {
      const res = await getMongooseModel(collection).deleteMany(filter).exec();
      return res.deletedCount || 0;
    }
    const list = localStore[collection] as CollectionMap[K][];
    const before = list.length;
    localStore[collection] = list.filter(
      (d) => !matchesFilter(d as unknown as Record<string, unknown>, filter)
    ) as RawStore[K];
    const deleted = before - localStore[collection].length;
    if (deleted > 0) persistLocalStore();
    return deleted;
  },
};
