import { db } from './store.ts';

export async function ensureImmigrationBaseline(): Promise<void> {
  const existingSettings = await db.findOne('immigrationSettings', { singletonKey: 'primary' });
  if (!existingSettings) {
    await db.create('immigrationSettings', {
      singletonKey: 'primary',
      heroTitle: 'Your Global Education Journey Starts Here.',
      heroSubtitle: 'Study Abroad & Global Education Opportunities',
      heroDescription:
        'Explore international education opportunities and build your future with Mission Global Immigration.',
      heroImageUrl: '/src/assets/images/global_immigration_hero_1796907994677.jpg',
      heroPrimaryCtaText: 'Explore Study Destinations',
      heroPrimaryCtaUrl: '#study-destinations',
      heroSecondaryCtaText: 'Contact Our Consultants',
      heroSecondaryCtaUrl: '#consultation-section',
      heroVisible: true,
      worldSuccessTitle: 'World Success – Your Future Has No Borders',
      worldSuccessSubtitle: 'Global Perspective',
      worldSuccessDescription:
        'International higher education expands far beyond a classroom degree. By pairing verified language fluency at Mission Language Training Center with structured university and visa preparation, students step into global research communities, multicultural campuses, and international career opportunities with confidence.',
      worldSuccessImageUrl: '/src/assets/images/world_success_students_1796907995361.jpg',
      worldSuccessCtaText: 'Start Your Consultation',
      worldSuccessCtaUrl: '#consultation-section',
      worldSuccessVisible: true,
      whyChooseTitle: 'Why Choose Mission Global Immigration?',
      whyChooseSubtitle:
        'Practical, honest, student-centered guidance built around real academic requirements rather than exaggerated promises.',
      whyChooseVisible: true,
      consultationTitle: 'Speak With Our Study Abroad Consultants',
      consultationDescription:
        'Book an in-person consultation at our Chawkbazar campus in Chattogram or submit your study inquiry online to receive tailored program guidance.',
      consultationWhatsappNumber: '+8801782804921',
      consultationPhone: '01782-804921',
      consultationEmail: 'admissions@missionltc.edu.bd',
      consultationAddress: '4th Floor, SMS City Complex, Gulzar More, Chawkbazar, Chattogram, Bangladesh.',
      consultationCtaText: 'Book Consultation Inquiry',
      consultationCtaUrl: '#consultation-section',
      consultationVisible: true,
      whatsappNumber: '+8801782804921',
      whatsappDefaultMessage:
        'Hello Mission Language Training Center, I would like to know more about your courses and services.',
      whatsappVisible: true,
      whatsappTooltip: 'Chat with us on WhatsApp',
      whatsappPosition: 'bottom-right',
      seoTitle: 'Mission Global Immigration | Study Abroad & Global Education Opportunities',
      seoDescription:
        'Explore international education opportunities in Germany, South Korea, and Italy with Mission Global Immigration in Chattogram, Bangladesh.',
      seoKeywords:
        'Mission Global Immigration, study in Germany, study in South Korea, study in Italy, study abroad Chittagong, student visa guidance',
      ogImageUrl: '/src/assets/images/global_immigration_hero_1796907994677.jpg',
      canonicalUrl: '/global-immigration',
      robotsIndex: true,
    });
  }

  const destCount = await db.count('studyDestinations');
  if (destCount === 0) {
    const initialDestinations = [
      {
        countryName: 'Germany',
        slug: 'germany',
        headline: 'Study in Germany',
        imageUrl: '/src/assets/images/destination_germany_campus_1796907994287.jpg',
        flagUrl: '',
        summary:
          'Public research universities, engineering and management degrees, and structured language pathways for international applicants.',
        degreeFocus: "Bachelor's & Master's Programs",
        languageFocus: 'German (A1–C1 / TestDaF) or English Track',
        studyOpportunities: [
          "Bachelor's Degree Programs (Engineering, IT, Business, Applied Sciences)",
          "Master's Degree Programs (Research & English/German-Taught Tracks)",
          'Studienkolleg Foundation Pathways',
        ],
        requirements: [
          'Academic transcripts and secondary/university certificates',
          'German (Goethe / TestDaF / DSH) or IELTS/TOEFL proficiency',
          'Blocked account financial proof and national student visa checklist',
        ],
        benefits: [
          'Public university tuition structure awareness',
          'DAAD and institutional scholarship guidance',
          'Post-study academic and research campus integration',
        ],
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
        ctaText: 'Explore Germany',
        ctaUrl: '#destination-guide',
        displayOrder: 1,
        status: 'published' as const,
      },
      {
        countryName: 'South Korea',
        slug: 'south-korea',
        headline: 'Study in South Korea',
        imageUrl: '/src/assets/images/destination_korea_campus_1796907993480.jpg',
        flagUrl: '',
        summary:
          'Research-driven universities in Seoul and regional innovation cities with Korean language pathways, English-track majors, and scholarship guidance.',
        degreeFocus: 'Undergraduate & Graduate Degrees',
        languageFocus: 'Korean (TOPIK) & English-Track Options',
        studyOpportunities: [
          'Undergraduate Programs across STEM, Business, and Media',
          "Graduate and Master's Programs with Research Tracks",
          'University Korean Language Institutes (D-4 Track)',
        ],
        requirements: [
          'Verified academic transcripts with apostille/attestation',
          'TOPIK proficiency or IELTS for English-taught degrees',
          'Certificate of Admission & D-2 / D-4 visa checklist',
        ],
        benefits: [
          'Global Korea Scholarship (GKS) and university tuition waiver awareness',
          'Spring and Fall intake timeline coordination',
          'Campus dormitory and international student orientation',
        ],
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
        ctaText: 'Explore South Korea',
        ctaUrl: '#destination-guide',
        displayOrder: 2,
        status: 'published' as const,
      },
      {
        countryName: 'Italy',
        slug: 'italy',
        headline: 'Study in Italy',
        imageUrl: '/src/assets/images/destination_italy_campus_1796907995946.jpg',
        flagUrl: '',
        summary:
          'Historic European universities offering extensive English-taught degree programs, regional scholarship pathways, and rich cultural heritage.',
        degreeFocus: "Bachelor's & Master's Programs",
        languageFocus: 'English-Taught & Italian Options',
        studyOpportunities: [
          "Bachelor's (Laurea) in Architecture, Engineering, Economics & Design",
          "Master's (Laurea Magistrale) in English-Taught Faculties",
          'European academic mobility & research pathways',
        ],
        requirements: [
          'Universitaly pre-enrollment and university admission portal filing',
          'Declaration of Value (DOV) or CIMEA comparability documents',
          'Type D national study visa and accommodation/financial proof',
        ],
        benefits: [
          'Regional DSU scholarship, MAECI, and Invest Your Talent awareness',
          'Extensive English-taught undergraduate and graduate catalogs',
          'Structured living and student residency orientation',
        ],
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
        ctaText: 'Explore Italy',
        ctaUrl: '#destination-guide',
        displayOrder: 3,
        status: 'published' as const,
      },
    ];
    for (const dest of initialDestinations) {
      await db.create('studyDestinations', dest);
    }
  }

  const serviceCount = await db.count('immigrationServices');
  if (serviceCount === 0) {
    const initialServices = [
      {
        title: 'University Selection',
        slug: 'university-selection',
        shortDescription:
          'Shortlisting accredited public and private universities aligned with your academic background, language profile, and study budget.',
        detailedInfo:
          'We evaluate academic transcripts, subject prerequisites, and language readiness to build a tailored shortlist of realistic university programs across Germany, South Korea, and Italy.',
        iconName: 'Landmark',
        imageUrl: '',
        displayOrder: 1,
        status: 'published' as const,
      },
      {
        title: 'Admission Consultation',
        slug: 'admission-consultation',
        shortDescription:
          'One-on-one academic planning to match your career goals with Bachelor’s, Master’s, or language-pathway intakes.',
        detailedInfo:
          'Personalized consultation sessions map out intake calendars, language milestones, and academic progression options before applications open.',
        iconName: 'Compass',
        imageUrl: '',
        displayOrder: 2,
        status: 'published' as const,
      },
      {
        title: 'Application Processing Guidance',
        slug: 'application-processing-guidance',
        shortDescription:
          'Structured support through online university portals, intake deadlines, and pre-enrollment submissions such as uni-assist or Universitaly.',
        detailedInfo:
          'Step-by-step orientation on direct university portals, uni-assist filings, and Universitaly pre-enrollment verification.',
        iconName: 'FileCheck2',
        imageUrl: '',
        displayOrder: 3,
        status: 'published' as const,
      },
      {
        title: 'Document Preparation',
        slug: 'document-preparation',
        shortDescription:
          'Detailed checklists and formatting review for transcripts, academic CVs, motivation letters, and attestation requirements.',
        detailedInfo:
          'Comprehensive checklist reviews covering academic attestations, CVs, statements of purpose, and reference formatting.',
        iconName: 'BookOpen',
        imageUrl: '',
        displayOrder: 4,
        status: 'published' as const,
      },
      {
        title: 'Scholarship Guidance',
        slug: 'scholarship-guidance',
        shortDescription:
          'Clear information on national, regional, and university-level funding programs so you never miss eligible scholarship windows.',
        detailedInfo:
          'Guidance on eligibility timelines and documentation for DAAD, Global Korea Scholarship (GKS), regional Italian DSU grants, and institutional fee waivers.',
        iconName: 'GraduationCap',
        imageUrl: '',
        displayOrder: 5,
        status: 'published' as const,
      },
      {
        title: 'Visa Application Guidance',
        slug: 'visa-application-guidance',
        shortDescription:
          'Step-by-step document organization based on official embassy student visa checklists and financial documentation guidelines.',
        detailedInfo:
          'Organized review of official student visa checklists, blocked account or financial proof guidelines, health insurance, and embassy appointment prep.',
        iconName: 'ShieldCheck',
        imageUrl: '',
        displayOrder: 6,
        status: 'published' as const,
      },
      {
        title: 'Interview Preparation',
        slug: 'interview-preparation',
        shortDescription:
          'Realistic mock sessions covering university admission interviews and embassy visa interviews with calm, clear communication.',
        detailedInfo:
          'Mock interview practice designed to help students explain their academic choice, financial plan, and post-study goals clearly and honestly.',
        iconName: 'Globe2',
        imageUrl: '',
        displayOrder: 7,
        status: 'published' as const,
      },
      {
        title: 'Pre-Departure Guidance',
        slug: 'pre-departure-guidance',
        shortDescription:
          'Practical briefings covering housing options, arrival registration, health insurance awareness, and first-week campus essentials.',
        detailedInfo:
          'Orientation on student dormitories, city registration, banking, transit passes, and cultural adaptation ahead of departure.',
        iconName: 'PlaneTakeoff',
        imageUrl: '',
        displayOrder: 8,
        status: 'published' as const,
      },
    ];
    for (const svc of initialServices) {
      await db.create('immigrationServices', svc);
    }
  }

  const whyCount = await db.count('immigrationWhyChooseItems');
  if (whyCount === 0) {
    const initialWhyChoose = [
      {
        title: 'Personalized Consultation',
        description:
          'Every student receives a realistic study plan tailored to their academic records, language readiness, and preferred destination.',
        iconName: 'CheckCircle2',
        displayOrder: 1,
        status: 'published' as const,
      },
      {
        title: 'Destination Guidance',
        description:
          'Focused specialization in Germany, South Korea, and Italy—paired directly with Mission Language Training Center proficiency courses.',
        iconName: 'Globe2',
        displayOrder: 2,
        status: 'published' as const,
      },
      {
        title: 'Application Support',
        description:
          'Organized milestone tracking from document verification to portal submission so key intake deadlines are met accurately.',
        iconName: 'FileCheck2',
        displayOrder: 3,
        status: 'published' as const,
      },
      {
        title: 'Scholarship Information',
        description:
          'Upfront awareness of merit and need-based funding pathways, including DAAD, GKS, and Italian regional scholarships.',
        iconName: 'GraduationCap',
        displayOrder: 4,
        status: 'published' as const,
      },
      {
        title: 'Transparent Guidance',
        description:
          'Honest eligibility assessments and clear communication on official university criteria, costs, and timelines without false promises.',
        iconName: 'ShieldCheck',
        displayOrder: 5,
        status: 'published' as const,
      },
      {
        title: 'Student-Focused Support',
        description:
          'Dedicated assistance from initial inquiry in Chattogram through admission letters, visa filing preparation, and pre-departure orientation.',
        iconName: 'Compass',
        displayOrder: 6,
        status: 'published' as const,
      },
    ];
    for (const item of initialWhyChoose) {
      await db.create('immigrationWhyChooseItems', item);
    }
  }
}
