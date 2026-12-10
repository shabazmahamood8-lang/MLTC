export interface DestinationTopic {
  title: string;
  description: string;
}

export interface StudyDestination {
  id: 'germany' | 'south-korea' | 'italy';
  country: string;
  headline: string;
  ctaLabel: string;
  imageUrl: string;
  imageAlt: string;
  summary: string;
  degreeFocus: string;
  languageFocus: string;
  topics: DestinationTopic[];
}

export interface ImmigrationService {
  number: string;
  title: string;
  description: string;
}

export interface WhyChooseItem {
  number: string;
  title: string;
  description: string;
}

export const GLOBAL_IMMIGRATION_HERO_IMAGE = '/src/assets/images/global_immigration_hero_1796907994677.jpg';
export const WORLD_SUCCESS_IMAGE = '/src/assets/images/world_success_students_1796907995361.jpg';

export const STUDY_DESTINATIONS: StudyDestination[] = [
  {
    id: 'germany',
    country: 'Germany',
    headline: 'Study in Germany',
    ctaLabel: 'Explore Germany',
    imageUrl: '/src/assets/images/destination_germany_campus_1796907994287.jpg',
    imageAlt: 'German university campus courtyard with historic sandstone facade and modern glass lecture pavilion',
    summary:
      'Public research universities, engineering and management degrees, and structured language pathways for international applicants.',
    degreeFocus: "Bachelor's & Master's Programs",
    languageFocus: 'German (A1–C1 / TestDaF) or English Track',
    topics: [
      {
        title: 'Study in Germany',
        description:
          'Explore public universities and universities of applied sciences across major academic hubs offering internationally recognized degrees.',
      },
      {
        title: "Bachelor's Degree Programs",
        description:
          'Guidance on Studienkolleg foundation pathways, subject-restricted admissions, and direct undergraduate entry requirements.',
      },
      {
        title: "Master's Degree Programs",
        description:
          'Support for specialized postgraduate degrees in engineering, computer science, business, natural sciences, and humanities.',
      },
      {
        title: 'University Admission Guidance',
        description:
          'Step-by-step orientation covering uni-assist portals, direct university applications, winter/summer intakes, and academic matching.',
      },
      {
        title: 'Application Requirements',
        description:
          'Clear checklists for academic transcripts, grade conversion awareness, letters of motivation, CVs, and reference letters.',
      },
      {
        title: 'Language Requirements',
        description:
          'Alignment with German language proficiency expectations (Goethe / TestDaF / DSH) or IELTS/TOEFL scores for English-taught programs, paired with our on-campus German training.',
      },
      {
        title: 'Student Visa Guidance',
        description:
          'Structured preparation for German national student visa checklists, financial proof requirements (blocked account information), and embassy interview readiness.',
      },
      {
        title: 'Scholarships & Funding Opportunities',
        description:
          'Information on DAAD scholarships, merit grants, and tuition structure awareness across German federal states.',
      },
      {
        title: 'Accommodation & Student Life',
        description:
          'Practical orientation on Studentenwerk dormitories, city registration, health insurance setup, and everyday campus life in Germany.',
      },
    ],
  },
  {
    id: 'south-korea',
    country: 'South Korea',
    headline: 'Study in South Korea',
    ctaLabel: 'Explore South Korea',
    imageUrl: '/src/assets/images/destination_korea_campus_1796907993480.jpg',
    imageAlt: 'Contemporary Seoul university campus plaza with architectural glass buildings and cherry blossoms',
    summary:
      'Research-driven universities in Seoul and regional innovation cities with Korean language pathways, English-track majors, and scholarship guidance.',
    degreeFocus: 'Undergraduate & Graduate Degrees',
    languageFocus: 'Korean (TOPIK) & English-Track Options',
    topics: [
      {
        title: 'Study in South Korea',
        description:
          'Discover dynamic academic campuses blending technology, design, business, and global research across Seoul, Busan, Daejeon, and beyond.',
      },
      {
        title: 'Undergraduate Programs',
        description:
          'Guidance on four-year bachelor admissions, university language institutes, and dual Korean-English curriculum tracks.',
      },
      {
        title: "Graduate and Master's Programs",
        description:
          'Support for thesis and coursework master’s programs in STEM, global MBA, media studies, and international policy.',
      },
      {
        title: 'University Admission',
        description:
          'Timeline planning for Spring (March) and Fall (September) intakes, apostille/attestation steps, and faculty interview scheduling.',
      },
      {
        title: 'Korean Language Requirements',
        description:
          'Guidance on TOPIK levels required for direct admission or intensive university Korean language tracks, supported by Mission Language Training Center courses.',
      },
      {
        title: 'Scholarships',
        description:
          'Detailed information on Global Korea Scholarship (GKS) timelines, university-level tuition waivers, and academic merit awards.',
      },
      {
        title: 'Student Visa Guidance',
        description:
          'Preparation of D-2 degree visa and D-4 language trainee visa documentation, financial affidavits, and Certificate of Admission steps.',
      },
      {
        title: 'International Student Life',
        description:
          'Orientation on campus housing, alien registration card (ARC) procedures, public transit, and adapting smoothly to Korean student culture.',
      },
    ],
  },
  {
    id: 'italy',
    country: 'Italy',
    headline: 'Study in Italy',
    ctaLabel: 'Explore Italy',
    imageUrl: '/src/assets/images/destination_italy_campus_1796907995946.jpg',
    imageAlt: 'Historic Italian university courtyard colonnade with sunlit terracotta arches and walking students',
    summary:
      'Historic European universities offering extensive English-taught degree programs, regional scholarship pathways, and rich cultural heritage.',
    degreeFocus: "Bachelor's & Master's Programs",
    languageFocus: 'English-Taught & Italian Options',
    topics: [
      {
        title: 'Study in Italy',
        description:
          'Access centuries-old European academic traditions across Bologna, Milan, Rome, Padua, Turin, and Venice.',
      },
      {
        title: "Bachelor's Degree Programs",
        description:
          'Guidance on three-year Laurea programs in architecture, economics, engineering, computer science, and design.',
      },
      {
        title: "Master's Degree Programs",
        description:
          'Support for two-year Laurea Magistrale degrees focused on specialized research, industry links, and European mobility.',
      },
      {
        title: 'University Admission',
        description:
          'Clear navigation of university portals, Universitaly pre-enrollment, Declaration of Value (DOV), and CIMEA comparability procedures.',
      },
      {
        title: 'English-Taught Programs',
        description:
          'Curated orientation for degrees taught fully in English alongside foundational Italian language readiness for daily integration.',
      },
      {
        title: 'Scholarships',
        description:
          'Guidance on regional DSU need-based scholarships, MAECI grants, and Invest Your Talent in Italy funding opportunities.',
      },
      {
        title: 'Student Visa Guidance',
        description:
          'Organized preparation of Type D national study visa checklists, accommodation proof, financial means documentation, and embassy interviews.',
      },
      {
        title: 'Living in Italy',
        description:
          'Practical tips on university residences, codice fiscale registration, student transit passes, and European campus living.',
      },
    ],
  },
];

export const IMMIGRATION_SERVICES: ImmigrationService[] = [
  {
    number: '01',
    title: 'University Selection',
    description:
      'Shortlisting accredited public and private universities aligned with your academic background, language profile, and study budget.',
  },
  {
    number: '02',
    title: 'Admission Consultation',
    description:
      'One-on-one academic planning to match your career goals with Bachelor’s, Master’s, or language-pathway intakes.',
  },
  {
    number: '03',
    title: 'Application Processing Guidance',
    description:
      'Structured support through online university portals, intake deadlines, and pre-enrollment submissions such as uni-assist or Universitaly.',
  },
  {
    number: '04',
    title: 'Document Preparation',
    description:
      'Detailed checklists and formatting review for transcripts, academic CVs, motivation letters, and attestation requirements.',
  },
  {
    number: '05',
    title: 'Scholarship Guidance',
    description:
      'Clear information on national, regional, and university-level funding programs so you never miss eligible scholarship windows.',
  },
  {
    number: '06',
    title: 'Visa Application Guidance',
    description:
      'Step-by-step document organization based on official embassy student visa checklists and financial documentation guidelines.',
  },
  {
    number: '07',
    title: 'Interview Preparation',
    description:
      'Realistic mock sessions covering university admission interviews and embassy visa interviews with calm, clear communication.',
  },
  {
    number: '08',
    title: 'Pre-Departure Guidance',
    description:
      'Practical briefings covering housing options, arrival registration, health insurance awareness, and first-week campus essentials.',
  },
];

export const WHY_CHOOSE_ITEMS: WhyChooseItem[] = [
  {
    number: '01',
    title: 'Personalized Consultation',
    description:
      'Every student receives a realistic study plan tailored to their academic records, language readiness, and preferred destination.',
  },
  {
    number: '02',
    title: 'Destination Guidance',
    description:
      'Focused specialization in Germany, South Korea, and Italy—paired directly with Mission Language Training Center proficiency courses.',
  },
  {
    number: '03',
    title: 'Application Support',
    description:
      'Organized milestone tracking from document verification to portal submission so key intake deadlines are met accurately.',
  },
  {
    number: '04',
    title: 'Scholarship Information',
    description:
      'Upfront awareness of merit and need-based funding pathways, including DAAD, GKS, and Italian regional scholarships.',
  },
  {
    number: '05',
    title: 'Transparent Guidance',
    description:
      'Honest eligibility assessments and clear communication on official university criteria, costs, and timelines without false promises.',
  },
  {
    number: '06',
    title: 'Student-Focused Support',
    description:
      'Dedicated assistance from initial inquiry in Chattogram through admission letters, visa filing preparation, and pre-departure orientation.',
  },
];
