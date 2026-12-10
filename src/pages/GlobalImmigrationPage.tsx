import React, { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FileCheck2,
  Globe2,
  GraduationCap,
  Landmark,
  Mail,
  MapPin,
  Phone,
  PlaneTakeoff,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout, SiteSettingsSummary } from '../components/Layout';
import { WhatsAppActionLink } from '../components/WhatsAppWidget';
import {
  GLOBAL_IMMIGRATION_HERO_IMAGE,
  IMMIGRATION_SERVICES,
  STUDY_DESTINATIONS,
  StudyDestination,
  WHY_CHOOSE_ITEMS,
  WORLD_SUCCESS_IMAGE,
} from '../data/globalImmigrationData';
import { apiRequest } from '../lib/api';

interface ExtendedSettings extends SiteSettingsSummary {
  googleMapsUrl?: string;
}

function ImageWithFallback({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-amber-300 ${className}`}
      >
        <Globe2 className="w-12 h-12 opacity-70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function WorldBordersIllustration() {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      aria-hidden="true"
      className="w-full h-auto text-blue-900/15 dark:text-blue-400/20"
    >
      <circle cx="180" cy="110" r="88" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
      <ellipse cx="180" cy="110" rx="88" ry="34" stroke="currentColor" strokeWidth="1.25" />
      <ellipse cx="180" cy="110" rx="44" ry="88" stroke="currentColor" strokeWidth="1.25" />
      <line x1="92" y1="110" x2="268" y2="110" stroke="currentColor" strokeWidth="1.25" />
      <path
        d="M112 132 C136 88, 178 72, 224 84 C244 90, 256 100, 260 108"
        stroke="#D97706"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3 5"
      />
      <circle cx="112" cy="132" r="4.5" fill="#D97706" />
      <circle cx="164" cy="84" r="4.5" fill="#1E3A8A" />
      <circle cx="204" cy="80" r="4.5" fill="#1E3A8A" />
      <circle cx="256" cy="105" r="4.5" fill="#D97706" />
    </svg>
  );
}

const SERVICE_ICONS = [
  Landmark,
  Compass,
  FileCheck2,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Globe2,
  PlaneTakeoff,
];

export default function GlobalImmigrationPage() {
  const [settings, setSettings] = useState<ExtendedSettings | null>(null);
  const [selectedCountryId, setSelectedCountryId] = useState<StudyDestination['id']>('germany');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    preferredCountry: 'Germany',
    preferredProgram: "Bachelor's Degree",
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Mission Global Immigration | Study Abroad & Global Education Opportunities';
    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') || '';
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Explore international education opportunities in Germany, South Korea, and Italy with Mission Global Immigration in Chattogram, Bangladesh.'
      );
    }

    apiRequest<{ settings: ExtendedSettings }>('/api/public/home')
      .then((res) => {
        if (res.settings) setSettings(res.settings);
      })
      .catch(() => {
        // Fallback campus details stay active when public settings cannot be fetched
      });

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
    };
  }, []);

  const selectedDestination =
    STUDY_DESTINATIONS.find((dest) => dest.id === selectedCountryId) || STUDY_DESTINATIONS[0];

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleExploreDestination(destination: StudyDestination) {
    setSelectedCountryId(destination.id);
    setForm((prev) => ({ ...prev, preferredCountry: destination.country }));
    scrollToSection('destination-guide');
  }

  function handleInquireCountry(countryName: string) {
    setForm((prev) => ({ ...prev, preferredCountry: countryName }));
    scrollToSection('consultation-section');
  }

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const trimmedName = form.fullName.trim();
    const trimmedEmail = form.email.trim();
    const trimmedPhone = form.phone.trim();
    const trimmedMsg = form.message.trim();

    if (trimmedName.length < 2) {
      setFeedback({ type: 'err', text: 'Please enter your full name.' });
      setSubmitting(false);
      return;
    }
    if (trimmedPhone.length < 8) {
      setFeedback({ type: 'err', text: 'Please provide a valid phone or WhatsApp number.' });
      setSubmitting(false);
      return;
    }
    if (trimmedMsg.length < 10) {
      setFeedback({
        type: 'err',
        text: 'Please share at least a brief message (10+ characters) about your study goals.',
      });
      setSubmitting(false);
      return;
    }

    const formattedSubject = `Mission Global Immigration: ${form.preferredCountry} — ${form.preferredProgram}`.slice(
      0,
      150
    );
    const formattedMessage = [
      `Preferred Country: ${form.preferredCountry}`,
      `Preferred Study Program: ${form.preferredProgram}`,
      '',
      'Student Inquiry:',
      trimmedMsg,
    ]
      .join('\n')
      .slice(0, 2000);

    try {
      const res = await apiRequest<{ message: string }>('/api/public/contact', {
        method: 'POST',
        json: {
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          subject: formattedSubject,
          message: formattedMessage,
        },
      });
      setFeedback({ type: 'ok', text: res.message });
      setForm({
        fullName: '',
        email: '',
        phone: '',
        preferredCountry: form.preferredCountry,
        preferredProgram: "Bachelor's Degree",
        message: '',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to send inquiry right now. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  const campusPhone = settings?.phone || '01782-804921';
  const campusAddress =
    settings?.address || '4th Floor, SMS City Complex, Gulzar More, Chawkbazar, Chattogram, Bangladesh.';
  const campusEmail = settings?.email || 'admissions@missionltc.edu.bd';

  return (
    <MotionConfig reducedMotion="user">
      <PublicLayout settings={settings}>
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden bg-blue-950 text-white border-b border-blue-900">
          <div className="absolute inset-0">
            <ImageWithFallback
              src={GLOBAL_IMMIGRATION_HERO_IMAGE}
              alt="International university campus courtyard and library"
              className="w-full h-full object-cover object-center opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-blue-950 via-blue-950/90 to-blue-950/65" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 lg:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="lg:col-span-7 space-y-6"
              >
                <div className="space-y-2">
                  <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-amber-400">
                    Mission Global Immigration
                  </p>
                  <p className="text-sm text-slate-300 font-medium">
                    Study Abroad &amp; Global Education Opportunities
                  </p>
                </div>

                <h1 className="font-display font-bold tracking-tight text-white text-[clamp(2.25rem,4.2vw,3.75rem)] leading-[1.08]">
                  Your Global Education Journey Starts Here.
                </h1>

                <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
                  Explore international education opportunities and build your future with Mission Global Immigration.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => scrollToSection('study-destinations')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors shadow-sm cursor-pointer"
                  >
                    <span>Explore Study Destinations</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('consultation-section')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-white font-medium text-sm backdrop-blur transition-colors cursor-pointer"
                  >
                    <span>Contact Our Consultants</span>
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.1 }}
                className="lg:col-span-5"
              >
                <div className="rounded-2xl overflow-hidden border border-white/15 bg-slate-900/70 backdrop-blur shadow-2xl">
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <ImageWithFallback
                      src={GLOBAL_IMMIGRATION_HERO_IMAGE}
                      alt="International graduate students walking across university campus"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 sm:p-6 space-y-3 border-t border-white/10">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                      Guided Academic Pathways
                    </p>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      Dedicated admission guidance for Bachelor&apos;s, Master&apos;s, language tracks, scholarships, and student visas across Germany, South Korea, and Italy.
                    </p>
                    <div className="pt-2 border-t border-white/10 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300">
                      <span>Germany</span>
                      <span className="text-amber-400/70">•</span>
                      <span>South Korea</span>
                      <span className="text-amber-400/70">•</span>
                      <span>Italy</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 2. STUDY DESTINATIONS */}
        <section id="study-destinations" className="py-16 sm:py-20 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-900 dark:text-amber-400">
                Study Destinations
              </p>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
                Focused International Education Destinations
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Select a destination below to inspect Bachelor&apos;s and Master&apos;s pathways, language expectations, scholarship options, visa guidance, and student life details.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {STUDY_DESTINATIONS.map((dest, idx) => {
                const isSelected = dest.id === selectedCountryId;
                return (
                  <motion.article
                    key={dest.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                    className={`flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border transition-colors ${
                      isSelected
                        ? 'border-blue-900 dark:border-amber-400 shadow-lg'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                      <ImageWithFallback
                        src={dest.imageUrl}
                        alt={dest.imageAlt}
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                      />
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                            {dest.headline}
                          </h3>
                          <span className="font-mono text-xs text-slate-400 tabular-nums">
                            0{idx + 1}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {dest.summary}
                        </p>
                        <dl className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-500 dark:text-slate-400">Programs</dt>
                            <dd className="font-medium text-slate-800 dark:text-slate-200 text-right">
                              {dest.degreeFocus}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-500 dark:text-slate-400">Language</dt>
                            <dd className="font-medium text-slate-800 dark:text-slate-200 text-right">
                              {dest.languageFocus}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleExploreDestination(dest)}
                        className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-900 text-white hover:bg-blue-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400'
                            : 'bg-slate-900 text-white hover:bg-blue-900 dark:bg-slate-800 dark:text-white dark:hover:bg-blue-600'
                        }`}
                      >
                        <span>{dest.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>

            {/* Interactive Country Curriculum & Guidance Guide */}
            <div
              id="destination-guide"
              className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-950/50">
                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Select destination guide">
                  {STUDY_DESTINATIONS.map((dest) => {
                    const active = dest.id === selectedDestination.id;
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCountryId(dest.id)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                        }`}
                      >
                        {dest.country}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => handleInquireCountry(selectedDestination.country)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-900 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  <span>Inquire about {selectedDestination.country}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-6">
                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                      {selectedDestination.headline}: Complete Pathway Overview
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
                      {selectedDestination.summary}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {selectedDestination.topics.length} Guidance Areas
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {selectedDestination.topics.map((topic, tIdx) => (
                    <div
                      key={topic.title}
                      className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                          {topic.title}
                        </h4>
                        <span className="font-mono text-xs text-blue-900/60 dark:text-amber-400/70 tabular-nums">
                          {String(tIdx + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {topic.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. OUR IMMIGRATION SERVICES */}
        <section className="py-16 sm:py-20 bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-900 dark:text-amber-400">
                  Our Immigration Services
                </p>
                <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
                  End-to-End Study Abroad Support
                </h2>
              </div>
              <p className="lg:col-span-5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Structured consultation covering academic shortlisting, document readiness, scholarships, and student visa guidance.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {IMMIGRATION_SERVICES.map((service, index) => {
                const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
                return (
                  <motion.div
                    key={service.number}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: (index % 4) * 0.05 }}
                    className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 flex flex-col justify-between space-y-4 hover:border-blue-900/40 dark:hover:border-amber-400/50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg bg-blue-900/10 dark:bg-blue-400/10 text-blue-900 dark:text-amber-400 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                        {service.number}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                        {service.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {service.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. WORLD SUCCESS SECTION */}
        <section className="py-16 sm:py-20 bg-blue-950 text-white relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-6"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
                  Global Perspective
                </p>
                <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-[2.6rem] leading-tight text-white">
                  World Success – Your Future Has No Borders
                </h2>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  International higher education expands far beyond a classroom degree. By pairing verified language fluency at Mission Language Training Center with structured university and visa preparation, students step into global research communities, multicultural campuses, and international career opportunities with confidence.
                </p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Whether preparing for engineering lectures in Germany, innovation labs in South Korea, or historic academic faculties in Italy, strong preparation turns ambition into a clear academic roadmap.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => scrollToSection('consultation-section')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    <span>Start Your Consultation</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <WhatsAppActionLink
                    label="Ask via WhatsApp"
                    message="Hello Mission Global Immigration, I would like guidance on studying abroad."
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-colors"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                className="lg:col-span-6 space-y-4"
              >
                <div className="rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-slate-900">
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <ImageWithFallback
                      src={WORLD_SUCCESS_IMAGE}
                      alt="International students collaborating outdoors on a global university terrace at sunrise"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5">
                    <WorldBordersIllustration />
                  </div>
                  <div className="sm:col-span-7 space-y-1.5">
                    <h3 className="font-display font-semibold text-base text-amber-400">
                      Language Readiness Meets Admission Planning
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Integrated preparation connecting Chattogram classrooms to university intakes in Europe and East Asia.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 5. WHY CHOOSE MISSION GLOBAL IMMIGRATION */}
        <section className="py-16 sm:py-20 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-900 dark:text-amber-400">
                Our Advisory Principles
              </p>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
                Why Choose Mission Global Immigration?
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Practical, honest, student-centered guidance built around real academic requirements rather than exaggerated promises.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {WHY_CHOOSE_ITEMS.map((item) => (
                <div
                  key={item.number}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-blue-900 dark:text-amber-400 tabular-nums">
                      {item.number}
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. CONTACT & CONSULTATION SECTION */}
        <section
          id="consultation-section"
          className="scroll-mt-20 py-16 sm:py-20 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-900 dark:text-amber-400">
                  Contact &amp; Consultation
                </p>
                <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white tracking-tight">
                  Speak With Our Study Abroad Consultants
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Book an in-person consultation at our Chawkbazar campus in Chattogram or submit your study inquiry online to receive tailored program guidance.
                </p>
              </div>

              <div className="space-y-3.5 text-sm text-slate-700 dark:text-slate-300 pt-1">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-blue-900 dark:text-amber-400 mt-1 shrink-0" />
                  <span>{campusAddress}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-blue-900 dark:text-amber-400 shrink-0" />
                  <a
                    href="tel:+8801782804921"
                    className="font-mono tabular-nums font-medium hover:text-blue-900 dark:hover:text-amber-400"
                  >
                    {campusPhone}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-blue-900 dark:text-amber-400 shrink-0" />
                  <a
                    href={`mailto:${campusEmail}`}
                    className="hover:text-blue-900 dark:hover:text-amber-400"
                  >
                    {campusEmail}
                  </a>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    Direct Consultation Channels
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Connect immediately with our Chattogram advisory desk for intake dates and document checklists.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <WhatsAppActionLink
                    label="WhatsApp Consultation"
                    message="Hello Mission Language Training Center, I would like to know more about Mission Global Immigration study abroad consultation."
                  />
                  <a
                    href="tel:+8801782804921"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call {campusPhone}</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleInquirySubmit}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                    Student Inquiry Form
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    All inquiries are delivered directly to our admissions and global education desk.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="gi-fullName" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Full Name
                    </label>
                    <input
                      id="gi-fullName"
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="Your full name"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-800"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="gi-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Email Address
                    </label>
                    <input
                      id="gi-email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-800"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="gi-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Phone Number
                    </label>
                    <input
                      id="gi-phone"
                      type="tel"
                      required
                      minLength={8}
                      maxLength={25}
                      placeholder="+880 1XXX-XXXXXX"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-800"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="gi-country" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Preferred Country
                    </label>
                    <select
                      id="gi-country"
                      value={form.preferredCountry}
                      onChange={(e) => setForm({ ...form, preferredCountry: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-800"
                    >
                      <option value="Germany">Germany</option>
                      <option value="South Korea">South Korea</option>
                      <option value="Italy">Italy</option>
                      <option value="Undecided / Need Consultation">Undecided / Need Consultation</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="gi-program" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Preferred Study Program
                  </label>
                  <select
                    id="gi-program"
                    value={form.preferredProgram}
                    onChange={(e) => setForm({ ...form, preferredProgram: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-800"
                  >
                    <option value="Bachelor's Degree">Bachelor&apos;s Degree</option>
                    <option value="Master's Degree">Master&apos;s Degree</option>
                    <option value="Language Pathway + Degree">Language Pathway + Degree</option>
                    <option value="Scholarship & Visa Guidance">Scholarship &amp; Visa Guidance</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="gi-message" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Message
                  </label>
                  <textarea
                    id="gi-message"
                    required
                    minLength={10}
                    maxLength={1800}
                    rows={4}
                    placeholder="Share your last academic qualification, language background, or questions about studying abroad..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-800"
                  />
                </div>

                {feedback && (
                  <div
                    role="status"
                    className={`flex items-start gap-2.5 p-3.5 rounded-lg text-sm ${
                      feedback.type === 'ok'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                    }`}
                  >
                    {feedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-900 hover:bg-blue-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-slate-950 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Submitting Inquiry...' : 'Book Consultation Inquiry'}</span>
                  </button>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Chawkbazar, Chattogram · +880 1782-804921
                  </span>
                </div>
              </form>
            </div>
          </div>
        </section>
      </PublicLayout>
    </MotionConfig>
  );
}
