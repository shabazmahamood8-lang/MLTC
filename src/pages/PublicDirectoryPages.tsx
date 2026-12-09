import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, MapPin, Phone, Mail, Send, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { apiRequest } from '../lib/api';

export function MentorsPage() {
  const [mentors, setMentors] = useState<
    {
      _id: string;
      fullName: string;
      profileImageUrl?: string;
      designation: string;
      specialization: string;
      experience: string;
      education: string;
      biography: string;
      assignedCourses: { _id: string; title: string; slug: string }[];
    }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ mentors: typeof mentors }>('/api/public/mentors')
      .then((res) => setMentors(res.mentors))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Faculty & Mentors</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Certified language instructors guiding student cohorts at Mission Language Training Center.
          </p>
        </div>

        {loading ? (
          <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ) : mentors.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
            No active mentor profiles published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mentors.map((m) => (
              <div key={m._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-4">
                  {m.profileImageUrl ? (
                    <img src={m.profileImageUrl} alt={m.fullName} referrerPolicy="no-referrer" className="w-16 h-16 rounded-full object-cover" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-900/10 dark:bg-blue-400/10 text-blue-900 dark:text-blue-300 flex items-center justify-center font-display font-bold text-xl">
                      {m.fullName.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">{m.fullName}</h2>
                    <p className="text-xs text-blue-900 dark:text-blue-400 font-medium">{m.designation}</p>
                  </div>
                </div>
                <div className="text-xs text-slate-500 space-y-1">
                  <p>Specialization: {m.specialization}</p>
                  <p>Experience: {m.experience}</p>
                  <p>Education: {m.education}</p>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{m.biography}</p>
                {m.assignedCourses.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                    <span className="text-slate-500">Assigned Courses: </span>
                    {m.assignedCourses.map((c, idx) => (
                      <span key={c._id}>
                        {idx > 0 && ' · '}
                        <Link to={`/courses/${c.slug}`} className="text-blue-900 dark:text-blue-400 hover:underline">
                          {c.title}
                        </Link>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export function SuccessStoriesPage() {
  const [stories, setStories] = useState<
    {
      _id: string;
      studentName: string;
      courseName: string;
      achievement: string;
      studentImageUrl?: string;
      description: string;
    }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ stories: typeof stories }>('/api/public/success-stories')
      .then((res) => setStories(res.stories))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Student Success Stories</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Verified international admissions, language proficiency certifications, and career placements.
          </p>
        </div>

        {loading ? (
          <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ) : stories.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
            No published success stories yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((s) => (
              <div key={s._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
                <div className="flex items-center gap-3">
                  {s.studentImageUrl ? (
                    <img src={s.studentImageUrl} alt={s.studentName} referrerPolicy="no-referrer" className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center">
                      <Award className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{s.studentName}</h2>
                    <p className="text-xs text-slate-500">{s.courseName}</p>
                  </div>
                </div>
                <p className="text-xs font-semibold text-blue-900 dark:text-blue-400">{s.achievement}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export function ContactPage() {
  const [settings, setSettings] = useState<{ address?: string; phone?: string; email?: string; googleMapsUrl?: string; facebookUrl?: string } | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiRequest<{ settings: typeof settings }>('/api/public/home').then((res) => setSettings(res.settings));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/public/contact', {
        method: 'POST',
        json: form,
      });
      setFeedback({ type: 'ok', text: res.message });
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Submission failed.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Contact Mission Language Training Center</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Reach our Chittagong admissions office for course guidance, batch timings, or payment assistance.
          </p>
          <div className="space-y-3 text-sm pt-2">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-blue-900 dark:text-blue-400 mt-0.5 shrink-0" />
              <span>{settings?.address || '4th Floor, SMS City Complex, Gulzar More, Chawkbazar, Chattogram, Bangladesh.'}</span>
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
              <a href={settings.googleMapsUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
                View on Google Maps
              </a>
            )}
            {settings?.facebookUrl && (
              <a href={settings.facebookUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
                Facebook Page
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Send a Message</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="email" required placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="tel" required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="text" required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
            </div>
            <textarea required minLength={10} rows={5} placeholder="How can we help you?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
            {feedback && (
              <div className={`flex items-center gap-2 text-sm ${feedback.type === 'ok' ? 'text-emerald-600' : 'text-red-600'}`}>
                {feedback.type === 'ok' && <CheckCircle2 className="w-4 h-4" />}
                <span>{feedback.text}</span>
              </div>
            )}
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-sm font-medium">
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Sending...' : 'Submit Message'}</span>
            </button>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
