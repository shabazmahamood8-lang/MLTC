import { db } from './store.ts';
import { ensureImmigrationBaseline } from './immigrationSeed.ts';

const DEFAULT_CATEGORIES = [
  {
    name: 'German Language',
    slug: 'german-language',
    description: 'Goethe-Zertifikat aligned A1 to B2 intensive language tracks for higher study and career pathways in Germany.',
    isActive: true,
  },
  {
    name: 'Korean Language',
    slug: 'korean-language',
    description: 'EPS-TOPIK and TOPIK structured Korean training for work permits and Korean university admissions.',
    isActive: true,
  },
  {
    name: 'English Language',
    slug: 'english-language',
    description: 'IELTS academic/general preparation, spoken fluency, and business communication mastery.',
    isActive: true,
  },
  {
    name: 'Japanese Language',
    slug: 'japanese-language',
    description: 'JLPT N5–N3 and NAT-TEST preparation covering Kanji, grammar, listening, and cultural readiness.',
    isActive: true,
  },
];

export async function ensureBaselineConfiguration(): Promise<void> {
  const existingSettings = await db.findOne('websiteSettings', { singletonKey: 'primary' });
  if (!existingSettings) {
    await db.create('websiteSettings', {
      singletonKey: 'primary',
      instituteName: 'Mission Language Training Center',
      tagline: 'Structured International Language Education in Chittagong',
      logoUrl: '/assets/aistudio/a31ae3f8-e7a8-431d-948e-11b4b31a4036_81634cdd.png',
      heroTitle: 'Master Global Languages With Verified Academic Rigor',
      heroSubtitle:
        'Mission Language Training Center in Chittagong prepares learners for Germany, South Korea, Japan, and global English certifications through structured cohorts, live assessments, and transparent progress tracking.',
      heroImageUrl: '/src/assets/images/hero_campus_classroom_1796757813644.jpg',
      aboutTitle: 'Built for Measurable Proficiency',
      aboutDescription:
        'Located in Chittagong, Bangladesh, Mission Language Training Center combines certified language instructors, small cohort sizes, structured syllabus milestones, and continuous examination feedback so every student progresses with clarity.',
      whyChooseUs: [
        {
          title: 'CEFR, TOPIK & JLPT Aligned Curriculum',
          description: 'Every syllabus maps directly to official international examination benchmarks and embassy interview standards.',
        },
        {
          title: 'Verified Attendance & Parent Alerts',
          description: 'Class attendance is recorded per session and triggers automated SMS notifications to keep learners accountable.',
        },
        {
          title: 'Structured Online Assessments',
          description: 'Timed mock exams with automated objective grading and detailed instructor feedback prepare students for test day.',
        },
        {
          title: 'Transparent Installment Tracking',
          description: 'Pay via SSLCommerz, bKash, or Bangla QR with automated digital receipts and real-time installment balances.',
        },
      ],
      phone: '01782-804921',
      email: 'admissions@missionltc.edu.bd',
      address: '4th Floor, SMS City Complex, Gulzar More, Chawkbazar, Chattogram, Bangladesh.',
      googleMapsUrl: 'https://maps.google.com/?q=Mission+Language+Chittagong+Bangladesh',
      facebookUrl: 'https://www.facebook.com/MissionLanguageChittagong',
      youtubeUrl: '',
      linkedinUrl: '',
      footerText: 'Mission Language Training Center, Chittagong. All academic records and fee receipts are digitally verified.',
      seoTitle: 'Mission Language Training Center | Chittagong, Bangladesh',
      seoDescription:
        'International language training center in Chittagong offering German, Korean, English, and Japanese programs.',
      banglaQrImageUrl: '/src/assets/images/bangla_qr_stand_1796757814136.jpg',
      banglaQrMerchantName: 'Mission Language Training Center',
      banglaQrMerchantNumber: 'Configure Merchant Account in Settings',
      minInitialPayment: 10000,
      minInstallmentAmount: 5000,
      defaultInstallmentCount: 4,
      gracePeriodDays: 5,
      lateFeeAmount: 500,
    });
  } else {
    const patch: Record<string, unknown> = {};
    if (!existingSettings.logoUrl) {
      patch.logoUrl = '/assets/aistudio/a31ae3f8-e7a8-431d-948e-11b4b31a4036_81634cdd.png';
    }
    if (!existingSettings.phone || existingSettings.phone === '+880 1800-000000') {
      patch.phone = '01782-804921';
    }
    if (!existingSettings.address || existingSettings.address === 'GEC Circle, Nasirabad, Chattogram 4000, Bangladesh') {
      patch.address = '4th Floor, SMS City Complex, Gulzar More, Chawkbazar, Chattogram, Bangladesh.';
    }
    if (!existingSettings.googleMapsUrl || existingSettings.googleMapsUrl === 'https://maps.google.com/?q=GEC+Circle+Chittagong+Bangladesh') {
      patch.googleMapsUrl = 'https://maps.google.com/?q=Mission+Language+Chittagong+Bangladesh';
    }
    if (!existingSettings.facebookUrl || existingSettings.facebookUrl === 'https://facebook.com') {
      patch.facebookUrl = 'https://www.facebook.com/MissionLanguageChittagong';
    }
    if (Object.keys(patch).length > 0) {
      await db.updateById('websiteSettings', existingSettings._id, patch);
    }
  }

  const categoryCount = await db.count('courseCategories');
  if (categoryCount === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await db.create('courseCategories', cat);
    }
  }

  await ensureImmigrationBaseline();
}
