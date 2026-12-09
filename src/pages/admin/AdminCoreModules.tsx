import React, { useEffect, useState, useCallback } from 'react';
import { apiRequest, formatBDT } from '../../lib/api';
import { PasswordInput } from '../AuthPages';

const PRESET_COURSE_IMAGES = [
  { label: 'German Language Desk', url: '/src/assets/images/course_german_flagship_1796757813893.jpg' },
  { label: 'Korean Hangul Study', url: '/src/assets/images/course_korean_flagship_1796757812866.jpg' },
  { label: 'Japanese Kanji Study', url: '/src/assets/images/course_japanese_flagship_1796757813199.jpg' },
  { label: 'MLTC Campus Classroom', url: '/src/assets/images/hero_campus_classroom_1796757813644.jpg' },
];

export function AdminOverviewModule() {
  const [data, setData] = useState<{
    stats: Record<string, number>;
    charts: { monthlyRevenue: { month: string; amount: number }[]; enrollmentsByCourse: { course: string; count: number }[] };
  } | null>(null);

  useEffect(() => {
    apiRequest<typeof data>('/api/admin/overview').then(setData);
  }, []);

  if (!data) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  const s = data.stats;
  const cards = [
    { label: 'Total Students', val: s.totalStudents },
    { label: 'Active Students', val: s.activeStudents },
    { label: 'Pending Enrollments', val: s.pendingEnrollments },
    { label: 'Total Courses', val: s.totalCourses },
    { label: 'Active Courses', val: s.activeCourses },
    { label: 'Total Mentors', val: s.totalMentors },
    { label: 'Total Revenue', val: formatBDT(s.totalRevenue) },
    { label: 'Pending Payments', val: s.pendingPayments },
    { label: 'Overdue Installments', val: s.overduePayments },
    { label: "Today's Attendance", val: s.todaysAttendance },
    { label: 'Upcoming Exams', val: s.upcomingExams },
  ];

  const maxRev = Math.max(1, ...data.charts.monthlyRevenue.map((m) => m.amount));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className="font-mono tabular-nums text-xl font-bold mt-1">{c.val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base">Monthly Verified Revenue (Real DB Records)</h3>
          {data.charts.monthlyRevenue.length === 0 ? (
            <p className="text-sm text-slate-500">No verified payments recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {data.charts.monthlyRevenue.map((m) => (
                <div key={m.month} className="space-y-1 text-xs">
                  <div className="flex justify-between font-mono">
                    <span>{m.month}</span>
                    <span>{formatBDT(m.amount)}</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-blue-900 dark:bg-blue-500" style={{ width: `${Math.round((m.amount / maxRev) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base">Active Enrollments by Course</h3>
          {data.charts.enrollmentsByCourse.length === 0 ? (
            <p className="text-sm text-slate-500">No active enrollments yet.</p>
          ) : (
            <div className="space-y-2.5 text-sm">
              {data.charts.enrollmentsByCourse.map((row) => (
                <div key={row.course} className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span>{row.course}</span>
                  <span className="font-mono font-bold">{row.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminCoursesModule() {
  const [courses, setCourses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [mentors, setMentors] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    title: '',
    slug: '',
    categoryId: '',
    shortDescription: '',
    description: '',
    thumbnailUrl: PRESET_COURSE_IMAGES[0].url,
    fee: 30000,
    minInitialPayment: 10000,
    installmentAmount: 5000,
    installmentCount: 4,
    duration: '4 Months',
    classSchedule: 'Sun · Tue · Thu (4:00 PM – 6:00 PM)',
    classType: 'Offline',
    mentorId: '',
    learningOutcomesText: 'Speaking fluency\nGrammar mastery\nOfficial exam readiness',
    syllabusText: 'Module 1: Foundations & Phonetics | Alphabet, Greetings, Core Syntax\nModule 2: Grammar & Conversation | Cases, Tenses, Listening Drills',
    enrollmentInstructions: 'Verify email, select a batch, and pay minimum BDT 10,000 initial fee.',
    status: 'published',
    featured: true,
  });

  const load = useCallback(async () => {
    const [cRes, catRes, mRes] = await Promise.all([
      apiRequest<{ courses: any[] }>('/api/admin/courses'),
      apiRequest<{ categories: any[] }>('/api/admin/categories'),
      apiRequest<{ mentors: any[] }>('/api/admin/mentors'),
    ]);
    setCourses(cRes.courses);
    setCategories(catRes.categories);
    setMentors(mRes.mentors);
    if (catRes.categories.length > 0 && !form.categoryId) {
      setForm((p) => ({ ...p, categoryId: catRes.categories[0]._id }));
    }
  }, [form.categoryId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      categoryId: form.categoryId,
      shortDescription: form.shortDescription,
      description: form.description,
      thumbnailUrl: form.thumbnailUrl,
      fee: Number(form.fee),
      minInitialPayment: Math.max(10000, Number(form.minInitialPayment)),
      installmentAmount: Math.max(5000, Number(form.installmentAmount)),
      installmentCount: Number(form.installmentCount),
      duration: form.duration,
      classSchedule: form.classSchedule,
      classType: form.classType,
      mentorId: form.mentorId || undefined,
      learningOutcomes: form.learningOutcomesText.split('\n').map((s) => s.trim()).filter(Boolean),
      syllabus: form.syllabusText
        .split('\n')
        .map((line) => {
          const [module, topicsRaw] = line.split('|');
          return {
            module: (module || '').trim(),
            topics: (topicsRaw || '').split(',').map((t) => t.trim()).filter(Boolean),
          };
        })
        .filter((s) => s.module),
      enrollmentInstructions: form.enrollmentInstructions,
      status: form.status,
      featured: form.featured,
    };

    try {
      if (editingId) {
        await apiRequest(`/api/admin/courses/${editingId}`, { method: 'PATCH', json: payload });
        setMsg('Course updated.');
      } else {
        await apiRequest('/api/admin/courses', { method: 'POST', json: payload });
        setMsg('Course created.');
      }
      setEditingId(null);
      setForm((p) => ({ ...p, title: '', slug: '', shortDescription: '', description: '' }));
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Save failed.');
    }
  }

  async function toggleStatus(c: any, nextStatus: string) {
    await apiRequest(`/api/admin/courses/${c._id}`, { method: 'PATCH', json: { status: nextStatus } });
    await load();
  }

  async function handleDelete(id: string) {
    const res = await apiRequest<{ message: string }>(`/api/admin/courses/${id}`, { method: 'DELETE' });
    setMsg(res.message);
    await load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display font-bold text-base">{editingId ? 'Edit Course' : 'Create Course'}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input type="text" required placeholder="Course Title (e.g. German Language A1)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" placeholder="URL Slug (e.g. german-a1)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            {categories.map((cat) => <option key={cat._id} value={cat._id}>{cat.name}</option>)}
          </select>
          <input type="number" required placeholder="Total Fee (BDT)" value={form.fee} onChange={(e) => setForm({ ...form, fee: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <input type="number" required min={10000} placeholder="Min Initial Payment (10000)" value={form.minInitialPayment} onChange={(e) => setForm({ ...form, minInitialPayment: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <input type="number" required min={5000} placeholder="Installment Amount (5000)" value={form.installmentAmount} onChange={(e) => setForm({ ...form, installmentAmount: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <input type="text" required placeholder="Duration" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" required placeholder="Schedule" value={form.classSchedule} onChange={(e) => setForm({ ...form, classSchedule: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <select value={form.mentorId} onChange={(e) => setForm({ ...form, mentorId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="">Assign Mentor (Optional)</option>
            {mentors.map((m) => <option key={m._id} value={m._id}>{m.fullName}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select value={form.thumbnailUrl} onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            {PRESET_COURSE_IMAGES.map((img) => <option key={img.url} value={img.url}>{img.label}</option>)}
          </select>
          <select value={form.classType} onChange={(e) => setForm({ ...form, classType: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="Offline">Offline (Campus)</option>
            <option value="Online">Online</option>
            <option value="Hybrid">Hybrid</option>
          </select>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <input type="text" required placeholder="Short description (1-2 lines)" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        <textarea required rows={3} placeholder="Full course description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <textarea rows={3} placeholder="Learning outcomes (one per line)" value={form.learningOutcomesText} onChange={(e) => setForm({ ...form, learningOutcomesText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <textarea rows={3} placeholder="Syllabus: Module Title | Topic 1, Topic 2" value={form.syllabusText} onChange={(e) => setForm({ ...form, syllabusText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
        </div>
        {msg && <p className="text-xs text-blue-700 dark:text-blue-400">{msg}</p>}
        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">{editingId ? 'Save Changes' : 'Create Course'}</button>
          {editingId && <button type="button" onClick={() => setEditingId(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs">Cancel</button>}
        </div>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <tr><th className="p-4">Title</th><th className="p-4">Category</th><th className="p-4 text-right">Fee</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {courses.map((c) => (
              <tr key={c._id}>
                <td className="p-4 font-medium">{c.title} <span className="text-xs font-mono text-slate-400">/{c.slug}</span></td>
                <td className="p-4 text-xs">{c.categoryName}</td>
                <td className="p-4 text-right font-mono">{formatBDT(c.fee)}</td>
                <td className="p-4 capitalize text-xs">{c.status}</td>
                <td className="p-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(c._id);
                      setForm({
                        ...form,
                        title: c.title,
                        slug: c.slug,
                        categoryId: c.categoryId,
                        shortDescription: c.shortDescription,
                        description: c.description,
                        thumbnailUrl: c.thumbnailUrl || PRESET_COURSE_IMAGES[0].url,
                        fee: c.fee,
                        minInitialPayment: c.minInitialPayment,
                        installmentAmount: c.installmentAmount,
                        installmentCount: c.installmentCount,
                        duration: c.duration,
                        classSchedule: c.classSchedule,
                        classType: c.classType,
                        mentorId: c.mentorId || '',
                        status: c.status,
                      });
                    }}
                    className="text-xs text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    Edit
                  </button>
                  <button type="button" onClick={() => void toggleStatus(c, c.status === 'published' ? 'draft' : 'published')} className="text-xs hover:underline">
                    {c.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  <button type="button" onClick={() => void handleDelete(c._id)} className="text-xs text-red-600 hover:underline">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCategoriesModule() {
  const [categories, setCategories] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const load = () => apiRequest<{ categories: any[] }>('/api/admin/categories').then((r) => setCategories(r.categories));
  useEffect(() => { void load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/admin/categories', { method: 'POST', json: { name, description } });
    setName(''); setDescription('');
    await load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-wrap gap-3">
        <input type="text" required placeholder="Category Name" value={name} onChange={(e) => setName(e.target.value)} className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        <input type="text" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="flex-[2] min-w-[240px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Add Category</button>
      </form>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        {categories.map((c) => (
          <div key={c._id} className="p-4 flex items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold">{c.name} <span className="font-mono text-xs text-slate-400">({c.slug})</span></p>
              <p className="text-xs text-slate-500">{c.description}</p>
            </div>
            <button type="button" onClick={async () => { await apiRequest(`/api/admin/categories/${c._id}`, { method: 'DELETE' }); await load(); }} className="text-xs text-red-600 hover:underline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminStudentsModule() {
  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', address: '' });
  const [msg, setMsg] = useState('');
  const [resetTarget, setResetTarget] = useState<{ id: string; email: string } | null>(null);
  const [resetPw, setResetPw] = useState('');

  const load = useCallback(() => {
    apiRequest<{ students: any[] }>(`/api/admin/students?search=${encodeURIComponent(search)}`).then((r) => setStudents(r.students));
  }, [search]);

  useEffect(() => { void load(); }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    try {
      await apiRequest('/api/admin/students', { method: 'POST', json: form });
      setForm({ fullName: '', email: '', phone: '', password: '', address: '' });
      setMsg('Student account created.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to create student.');
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setMsg('');
    try {
      await apiRequest(`/api/admin/students/${resetTarget.id}`, { method: 'PATCH', json: { newPassword: resetPw } });
      setMsg(`Password updated for ${resetTarget.email}.`);
      setResetTarget(null);
      setResetPw('');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to reset password.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-base">Register Student Manually</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="tel" required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <PasswordInput required minLength={8} placeholder="Password (min 8)" value={form.password} onChange={(v) => setForm({ ...form, password: v })} className="py-2" />
          <input type="text" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        </div>
        {msg && <p className="text-xs text-blue-700 dark:text-blue-400">{msg}</p>}
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Create Student</button>
      </form>

      {resetTarget && (
        <form onSubmit={handleResetPassword} className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium">Set new password for {resetTarget.email}:</span>
          <div className="w-64">
            <PasswordInput required minLength={8} placeholder="New password (min 8)" value={resetPw} onChange={setResetPw} className="bg-white dark:bg-slate-900 py-1.5" />
          </div>
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-900 text-white text-xs font-medium whitespace-nowrap">Save Password</button>
          <button type="button" onClick={() => { setResetTarget(null); setResetPw(''); }} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Cancel</button>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <input type="text" placeholder="Search students by name, email, phone, or ID..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full max-w-md px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr><th className="p-3">Student</th><th className="p-3">Phone</th><th className="p-3">Verified</th><th className="p-3 text-right">Paid</th><th className="p-3 text-right">Balance</th><th className="p-3 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {students.map((s) => (
                <tr key={s._id}>
                  <td className="p-3">
                    <p className="font-medium">{s.fullName}</p>
                    <p className="text-xs text-slate-500">{s.email} · {s.profile?.studentCode}</p>
                  </td>
                  <td className="p-3 font-mono text-xs">{s.phone}</td>
                  <td className="p-3 text-xs">{s.emailVerified ? 'Verified' : 'Unverified'}</td>
                  <td className="p-3 text-right font-mono">{formatBDT(s.totalPaid)}</td>
                  <td className="p-3 text-right font-mono">{formatBDT(s.remainingBalance)}</td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    {!s.emailVerified && (
                      <button type="button" onClick={async () => { await apiRequest(`/api/admin/students/${s._id}`, { method: 'PATCH', json: { emailVerified: true } }); void load(); }} className="text-xs text-blue-700 hover:underline">
                        Verify
                      </button>
                    )}
                    <button type="button" onClick={() => { setResetTarget({ id: s._id, email: s.email }); setResetPw(''); }} className="text-xs text-amber-700 dark:text-amber-400 hover:underline">
                      Reset Password
                    </button>
                    <button type="button" onClick={async () => { await apiRequest(`/api/admin/students/${s._id}`, { method: 'PATCH', json: { isActive: !s.isActive } }); void load(); }} className="text-xs text-red-600 hover:underline">
                      {s.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminEnrollmentsModule() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [status, setStatus] = useState('all');

  const load = useCallback(() => {
    apiRequest<{ enrollments: any[] }>(`/api/enrollments?status=${status}`).then((r) => setEnrollments(r.enrollments));
  }, [status]);

  useEffect(() => { void load(); }, [load]);

  async function updateStatus(id: string, nextStatus: string) {
    await apiRequest(`/api/enrollments/${id}/status`, { method: 'PATCH', json: { status: nextStatus } });
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {['all', 'pending_payment', 'pending_approval', 'active', 'completed', 'rejected', 'cancelled'].map((st) => (
          <button key={st} type="button" onClick={() => setStatus(st)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${status === st ? 'bg-blue-900 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'}`}>
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <tr><th className="p-3">Student</th><th className="p-3">Course &amp; Batch</th><th className="p-3 text-right">Paid / Fee</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {enrollments.map((e) => (
              <tr key={e._id}>
                <td className="p-3"><p className="font-medium">{e.fullName}</p><p className="text-xs text-slate-500">{e.email}</p></td>
                <td className="p-3"><p>{e.courseTitle}</p><p className="text-xs text-slate-500">{e.batchName}</p></td>
                <td className="p-3 text-right font-mono text-xs">{formatBDT(e.totalPaid)} / {formatBDT(e.totalFee)}</td>
                <td className="p-3 capitalize text-xs font-medium">{e.status.replace('_', ' ')}</td>
                <td className="p-3 text-right space-x-2 text-xs">
                  {e.status !== 'active' && <button type="button" onClick={() => void updateStatus(e._id, 'active')} className="text-emerald-600 hover:underline">Approve</button>}
                  {e.status !== 'rejected' && <button type="button" onClick={() => void updateStatus(e._id, 'rejected')} className="text-amber-600 hover:underline">Reject</button>}
                  {e.status !== 'cancelled' && <button type="button" onClick={() => void updateStatus(e._id, 'cancelled')} className="text-red-600 hover:underline">Cancel</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminBatchesModule() {
  const [batches, setBatches] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [mentors, setMentors] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', code: '', courseId: '', mentorId: '', schedule: 'Sun-Tue-Thu 4 PM', startDate: new Date().toISOString().slice(0, 10), maxSeats: 25, status: 'upcoming' });

  const load = useCallback(async () => {
    const [bRes, cRes, mRes] = await Promise.all([
      apiRequest<{ batches: any[] }>('/api/admin/batches'),
      apiRequest<{ courses: any[] }>('/api/admin/courses'),
      apiRequest<{ mentors: any[] }>('/api/admin/mentors'),
    ]);
    setBatches(bRes.batches);
    setCourses(cRes.courses);
    setMentors(mRes.mentors);
    if (cRes.courses.length > 0 && !form.courseId) setForm((p) => ({ ...p, courseId: cRes.courses[0]._id }));
  }, [form.courseId]);

  useEffect(() => { void load(); }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/admin/batches', { method: 'POST', json: { ...form, maxSeats: Number(form.maxSeats) } });
    setForm((p) => ({ ...p, name: '', code: '' }));
    await load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-base">Create Batch</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" required placeholder="Batch Name (e.g. German A1 Morning)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" required placeholder="Batch Code (e.g. GER-A1-01)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <select required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
          </select>
          <select value={form.mentorId} onChange={(e) => setForm({ ...form, mentorId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="">Assign Mentor</option>
            {mentors.map((m) => <option key={m._id} value={m._id}>{m.fullName}</option>)}
          </select>
          <input type="text" required placeholder="Schedule" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <input type="number" required min={1} placeholder="Max Seats" value={form.maxSeats} onChange={(e) => setForm({ ...form, maxSeats: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Create Batch</button>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <tr><th className="p-3">Batch</th><th className="p-3">Course</th><th className="p-3">Schedule</th><th className="p-3 text-right">Seats</th><th className="p-3 text-right">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {batches.map((b) => (
              <tr key={b._id}>
                <td className="p-3 font-medium">{b.name} <span className="font-mono text-xs text-slate-400">({b.code})</span></td>
                <td className="p-3">{b.courseTitle}</td>
                <td className="p-3 text-xs">{b.schedule}</td>
                <td className="p-3 text-right font-mono">{b.enrolledCount} / {b.maxSeats}</td>
                <td className="p-3 text-right"><button type="button" onClick={async () => { await apiRequest(`/api/admin/batches/${b._id}`, { method: 'DELETE' }); void load(); }} className="text-xs text-red-600 hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminMentorsModule() {
  const [mentors, setMentors] = useState<any[]>([]);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', designation: 'Senior Language Instructor', specialization: 'German A1-B2', experience: '6 Years', education: 'MA in Germanistics', biography: '' });
  const [msg, setMsg] = useState('');
  const [resetTarget, setResetTarget] = useState<{ id: string; email: string } | null>(null);
  const [resetPw, setResetPw] = useState('');

  const load = () => apiRequest<{ mentors: any[] }>('/api/admin/mentors').then((r) => setMentors(r.mentors));
  useEffect(() => { void load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (form.password && form.password.length < 8) {
      setMsg('Portal login password must be at least 8 characters if provided.');
      return;
    }
    try {
      await apiRequest('/api/admin/mentors', { method: 'POST', json: form });
      setForm({ fullName: '', email: '', phone: '', password: '', designation: 'Senior Language Instructor', specialization: '', experience: '', education: '', biography: '' });
      setMsg('Mentor profile created.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to add mentor.');
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setMsg('');
    try {
      await apiRequest(`/api/admin/mentors/${resetTarget.id}`, { method: 'PATCH', json: { newPassword: resetPw } });
      setMsg(`Portal password updated for ${resetTarget.email}.`);
      setResetTarget(null);
      setResetPw('');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to update mentor password.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-base">Add Mentor &amp; Portal Account</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="tel" required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <PasswordInput minLength={8} placeholder="Portal Login Password (min 8, optional)" value={form.password} onChange={(v) => setForm({ ...form, password: v })} className="py-2" />
          <input type="text" required placeholder="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" required placeholder="Specialization" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" required placeholder="Experience" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" required placeholder="Education" value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        </div>
        <textarea required rows={2} placeholder="Short Biography" value={form.biography} onChange={(e) => setForm({ ...form, biography: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        {msg && <p className="text-xs text-blue-700 dark:text-blue-400">{msg}</p>}
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Add Mentor</button>
      </form>

      {resetTarget && (
        <form onSubmit={handleResetPassword} className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium">Set portal password for mentor {resetTarget.email}:</span>
          <div className="w-64">
            <PasswordInput required minLength={8} placeholder="New password (min 8)" value={resetPw} onChange={setResetPw} className="bg-white dark:bg-slate-900 py-1.5" />
          </div>
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-900 text-white text-xs font-medium whitespace-nowrap">Save Password</button>
          <button type="button" onClick={() => { setResetTarget(null); setResetPw(''); }} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Cancel</button>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        {mentors.map((m) => (
          <div key={m._id} className="p-4 flex items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold">{m.fullName} — <span className="text-xs text-slate-500">{m.designation}</span></p>
              <p className="text-xs text-slate-500">{m.specialization} · {m.email} · {m.phone}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button type="button" onClick={() => { setResetTarget({ id: m._id, email: m.email }); setResetPw(''); }} className="text-xs text-amber-700 dark:text-amber-400 hover:underline">
                {m.userId ? 'Reset Password' : 'Enable Portal Login'}
              </button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/mentors/${m._id}`, { method: 'DELETE' }); void load(); }} className="text-xs text-red-600 hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
