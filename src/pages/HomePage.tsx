import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, MapPin, Phone, Mail, Star, Send, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { apiRequest, formatBDT } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface HomeData {
  settings: {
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
    footerText: string;
    seoTitle: string;
    seoDescription: string;
  } | null;
  featuredCourses: {
    _id: string;
    title: string;
    slug: string;
    categoryName: string;
    shortDescription: string;
    thumbnailUrl?: string;
    fee: number;
    duration: string;
    mentorName: string;
    availableSeats: number;
  }[];
  allPublishedCoursesCount: number;
  mentors: {
    _id: string;
    fullName: string;
    profileImageUrl?: string;
    designation: string;
    specialization: string;
    experience: string;
    biography: string;
  }[];
  reviews: {
    _id: string;
    studentName: string;
    studentPhotoUrl?: string;
    courseName?: string;
    rating: number;
    reviewText: string;
  }[];
  successStories: {
    _id: string;
    studentName: string;
    courseName: string;
    achievement: string;
    studentImageUrl?: string;
    description: string;
  }[];
  notices: {
    _id: string;
    title: string;
    category: string;
    description: string;
    publishDate: string;
  }[];
  statistics: {
    enrolledStudents: number;
    activeCourses: number;
    availableMentors: number;
    publishedSuccessStories: number;
  };
}

export default function HomePage() {
  const { user } = useAuth();
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Contact form
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Review submission for verified logged-in students
  const [reviewForm, setReviewForm] = useState({ courseName: '', rating: 5, reviewText: '' });
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiRequest<HomeData>('/api/public/home')
      .then((res) => {
        setData(res);
        if (res.settings?.seoTitle) {
          document.title = res.settings.seoTitle;
        }
      })
      .catch((err) => setError(err.message || 'Failed to load homepage content.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setContactSubmitting(true);
    setContactFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/public/contact', {
        method: 'POST',
        json: contactForm,
      });
      setContactFeedback({ type: 'ok', text: res.message });
      setContactForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setContactFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to send message.' });
    } finally {
      setContactSubmitting(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/public/reviews', {
        method: 'POST',
        json: reviewForm,
      });
      setReviewFeedback({ type: 'ok', text: res.message });
      setReviewForm({ courseName: '', rating: 5, reviewText: '' });
    } catch (err) {
      setReviewFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to submit review.' });
    }
  }

  const settings = data?.settings;

  return (
    <PublicLayout settings={settings}>
      {loading && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 space-y-6">
          <div className="h-12 w-2/3 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
          <div className="h-72 w-full bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        </div>
      )}

      {error && (
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <p className="text-red-600 dark:text-red-400 font-medium">{error}</p>
        </div>
      )}

      {!loading && data && (
        <>
          {/* Hero Section */}
          <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="lg:col-span-6 flex flex-col justify-center space-y-6"
              >
                <p className="text-xs font-medium tracking-wide text-blue-900 dark:text-blue-400">
                  {settings?.tagline || 'Chittagong, Bangladesh'}
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]"
                  style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
                >
                  {settings?.heroTitle || 'Master Global Languages With Verified Academic Rigor'}
                </h1>
                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  {settings?.heroSubtitle}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-900 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Explore Courses</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to={user ? '/courses' : '/register'}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Enroll Now</span>
                  </Link>
                </div>
              </motion.div>

              <div className="lg:col-span-6">
                <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                  <img
                    src={settings?.heroImageUrl || '/src/assets/images/hero_campus_classroom_1796757813644.jpg'}
                    alt="Mission Language Training Center Classroom in Chittagong"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-4 left-4 right-4 text-white text-xs sm:text-sm flex items-center justify-between gap-4">
                    <span className="font-medium">{settings?.address}</span>
                    <span className="font-mono tabular-nums opacity-90">{settings?.phone}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Real Database Statistics Strip */}
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Enrolled Students</p>
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    {data.statistics.enrolledStudents}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Active Courses</p>
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    {data.statistics.activeCourses}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Available Mentors</p>
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    {data.statistics.availableMentors}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Published Success Stories</p>
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    {data.statistics.publishedSuccessStories}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Featured Courses */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  Language Training Programs
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Live cohorts published directly from our academic registry.
                </p>
              </div>
              <Link
                to="/courses"
                className="text-sm font-medium text-blue-900 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                View all courses ({data.allPublishedCoursesCount})
              </Link>
            </div>

            {data.featuredCourses.length === 0 ? (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-10 text-center">
                <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  No Published Courses Yet
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
                  Courses created and published in the Admin Dashboard will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.featuredCourses.map((course) => (
                  <article
                    key={course._id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      {course.thumbnailUrl ? (
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-500">
                          <BookOpen className="w-10 h-10" />
                        </div>
                      )}
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{course.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{course.duration}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{course.availableSeats} seats</span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          {course.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                          {course.shortDescription}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                          Mentor: <span className="text-slate-800 dark:text-slate-200 font-medium">{course.mentorName}</span>
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {formatBDT(course.fee)}
                        </span>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/courses/${course.slug}`}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            View Details
                          </Link>
                          <Link
                            to={`/courses/${course.slug}?enroll=1`}
                            className="px-3 py-1.5 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-xs font-medium hover:bg-blue-800 whitespace-nowrap shrink-0"
                          >
                            Enroll Now
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Why Choose Us / About */}
          <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {settings?.aboutTitle || 'Why Mission Language Training Center'}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {settings?.aboutDescription}
                </p>
              </div>
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {(settings?.whyChooseUs || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                  >
                    <p className="font-mono text-xs text-blue-900 dark:text-blue-400 font-semibold">
                      0{idx + 1}.
                    </p>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Our Mentors */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  Faculty & Mentors
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Active instructors teaching across our Chittagong cohorts.
                </p>
              </div>
              <Link to="/mentors" className="text-sm font-medium text-blue-900 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0">
                All Mentors
              </Link>
            </div>

            {data.mentors.length === 0 ? (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                Active mentor profiles managed in the Admin Dashboard will be displayed here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.mentors.slice(0, 3).map((m) => (
                  <div key={m._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
                    <div className="flex items-center gap-4">
                      {m.profileImageUrl ? (
                        <img
                          src={m.profileImageUrl}
                          alt={m.fullName}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-blue-900/10 dark:bg-blue-400/10 text-blue-900 dark:text-blue-300 flex items-center justify-center font-display font-bold text-lg">
                          {m.fullName.charAt(0)}
                        </div>
                      )}
                      <div>
                        <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">{m.fullName}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{m.designation}</p>
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <span>{m.specialization}</span>
                      <span aria-hidden="true">·</span>
                      <span>{m.experience}</span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3">{m.biography}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Student Reviews & Success Stories */}
          <section className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* Success Stories */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Student Success Stories
                  </h2>
                  <Link to="/success-stories" className="text-sm text-blue-900 dark:text-blue-400 hover:underline">
                    View all
                  </Link>
                </div>
                {data.successStories.length === 0 ? (
                  <p className="text-sm text-slate-500 border border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-slate-50 dark:bg-slate-950">
                    Published student achievements and visa/exam milestones will appear here.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {data.successStories.slice(0, 3).map((story) => (
                      <div key={story._id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">{story.studentName}</h3>
                          <span className="text-xs font-medium text-blue-900 dark:text-blue-400">{story.achievement}</span>
                        </div>
                        <p className="text-xs text-slate-500">{story.courseName}</p>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{story.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Approved Reviews */}
              <div className="space-y-6">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Verified Student Reviews
                </h2>
                {data.reviews.length === 0 ? (
                  <p className="text-sm text-slate-500 border border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-slate-50 dark:bg-slate-950">
                    Admin-approved student reviews will appear here once submitted and reviewed.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {data.reviews.slice(0, 3).map((rev) => (
                      <div key={rev._id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-sm text-slate-900 dark:text-white">{rev.studentName}</p>
                            {rev.courseName && <p className="text-xs text-slate-500">{rev.courseName}</p>}
                          </div>
                          <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                            {Array.from({ length: rev.rating }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-current" />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{rev.reviewText}</p>
                      </div>
                    ))}
                  </div>
                )}

                {user && user.role === 'student' && user.emailVerified && (
                  <form onSubmit={handleReviewSubmit} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                    <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      Share Your Learning Review
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Course name (e.g. German A1)"
                        value={reviewForm.courseName}
                        onChange={(e) => setReviewForm({ ...reviewForm, courseName: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                      />
                      <select
                        value={reviewForm.rating}
                        onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      >
                        <option value={5}>5 Stars — Excellent</option>
                        <option value={4}>4 Stars — Very Good</option>
                        <option value={3}>3 Stars — Good</option>
                        <option value={2}>2 Stars — Fair</option>
                        <option value={1}>1 Star — Needs Improvement</option>
                      </select>
                    </div>
                    <textarea
                      required
                      minLength={10}
                      rows={2}
                      placeholder="Write your honest review..."
                      value={reviewForm.reviewText}
                      onChange={(e) => setReviewForm({ ...reviewForm, reviewText: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                    {reviewFeedback && (
                      <p className={`text-xs ${reviewFeedback.type === 'ok' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {reviewFeedback.text}
                      </p>
                    )}
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-xs font-medium hover:bg-blue-800"
                    >
                      Submit Review for Approval
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>

          {/* Latest Notices */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
              Latest Institute Notices
            </h2>
            {data.notices.length === 0 ? (
              <p className="text-sm text-slate-500 border border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-white dark:bg-slate-900">
                No active public notices at this moment.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900">
                {data.notices.map((n) => (
                  <div key={n._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="capitalize font-medium text-blue-900 dark:text-blue-400">{n.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{n.publishDate}</span>
                      </div>
                      <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">{n.title}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{n.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Contact Section */}
          <section className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-5 space-y-5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  Visit or Contact Our Campus
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Have questions about batch schedules, German/Korean/Japanese exam tracks, or installment plans? Reach our admissions desk directly.
                </p>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-blue-900 dark:text-blue-400 mt-0.5 shrink-0" />
                    <span>{settings?.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-blue-900 dark:text-blue-400 shrink-0" />
                    <span className="font-mono tabular-nums">{settings?.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-blue-900 dark:text-blue-400 shrink-0" />
                    <span>{settings?.email}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  {settings?.googleMapsUrl && (
                    <a
                      href={settings.googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Open Google Maps Location
                    </a>
                  )}
                  {settings?.facebookUrl && (
                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Facebook Page
                    </a>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                <form
                  onSubmit={handleContactSubmit}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
                >
                  <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">Send an Inquiry</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Email</label>
                      <input
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        required
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Subject</label>
                      <input
                        type="text"
                        required
                        value={contactForm.subject}
                        onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Message</label>
                    <textarea
                      required
                      minLength={10}
                      rows={4}
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                  </div>
                  {contactFeedback && (
                    <div
                      className={`flex items-center gap-2 text-sm ${
                        contactFeedback.type === 'ok' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {contactFeedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      <span>{contactFeedback.text}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-900 text-white dark:bg-blue-600 hover:bg-blue-800 text-sm font-medium disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{contactSubmitting ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </form>
              </div>
            </div>
          </section>
        </>
      )}
    </PublicLayout>
  );
}
