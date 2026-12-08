import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, CheckSquare, FileText, BookOpen } from 'lucide-react';
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function MentorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<{
    mentor: { fullName: string; designation: string; specialization: string } | null;
    courses: { _id: string; title: string; duration: string; classSchedule: string }[];
    batches: { _id: string; name: string; code: string; courseId: string; courseTitle: string; schedule: string; enrolledCount: number; maxSeats: number }[];
    students: { studentId: string; fullName: string; email: string; phone: string; courseTitle: string; batchName: string }[];
  }>({ mentor: null, courses: [], batches: [], students: [] });

  // Attendance marking state
  const [sessions, setSessions] = useState<{ _id: string; sessionTitle: string; attendanceDate: string; courseTitle: string; batchName: string; finalized: boolean }[]>([]);
  const [newSession, setNewSession] = useState({ batchId: '', sessionTitle: '', attendanceDate: new Date().toISOString().slice(0, 10) });
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [roster, setRoster] = useState<{ studentId: string; studentName: string; phone: string; status: string | null }[]>([]);
  const [attFeedback, setAttFeedback] = useState('');

  // Exams state
  const [exams, setExams] = useState<{ _id: string; title: string; courseTitle: string; batchName: string; examDate: string; resultsPublished: boolean }[]>([]);

  const loadData = useCallback(async () => {
    const [mRes, sRes, eRes] = await Promise.all([
      apiRequest<typeof data>('/api/mentor/dashboard'),
      apiRequest<{ sessions: typeof sessions }>('/api/attendance/sessions'),
      apiRequest<{ exams: typeof exams }>('/api/exams/manage'),
    ]);
    setData(mRes);
    setSessions(sRes.sessions);
    setExams(eRes.exams);
    if (mRes.batches.length > 0 && !newSession.batchId) {
      setNewSession((p) => ({ ...p, batchId: mRes.batches[0]._id }));
    }
  }, [newSession.batchId]);

  useEffect(() => {
    if (!user || !['mentor', 'admin', 'super_admin'].includes(user.role)) {
      navigate('/login');
      return;
    }
    void loadData();
  }, [user, navigate, loadData]);

  async function openSession(id: string) {
    setSelectedSessionId(id);
    const res = await apiRequest<{ roster: typeof roster }>(`/api/attendance/sessions/${id}`);
    setRoster(res.roster.map((r) => ({ ...r, status: r.status || 'present' })));
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    setAttFeedback('');
    const batch = data.batches.find((b) => b._id === newSession.batchId);
    if (!batch) return;
    try {
      const res = await apiRequest<{ session: { _id: string } }>('/api/attendance/sessions', {
        method: 'POST',
        json: {
          courseId: batch.courseId,
          batchId: batch._id,
          sessionTitle: newSession.sessionTitle,
          attendanceDate: newSession.attendanceDate,
        },
      });
      await loadData();
      await openSession(res.session._id);
      setNewSession((p) => ({ ...p, sessionTitle: '' }));
    } catch (err) {
      setAttFeedback(err instanceof Error ? err.message : 'Failed to create session.');
    }
  }

  async function handleSaveAttendance() {
    if (!selectedSessionId) return;
    await apiRequest(`/api/attendance/sessions/${selectedSessionId}/mark`, {
      method: 'POST',
      json: {
        entries: roster.map((r) => ({ studentId: r.studentId, status: r.status || 'present' })),
      },
    });
    setAttFeedback('Attendance saved. Click Finalize & Send SMS when ready.');
  }

  async function handleFinalizeAttendance() {
    if (!selectedSessionId) return;
    await handleSaveAttendance();
    const res = await apiRequest<{ message: string }>(`/api/attendance/sessions/${selectedSessionId}/finalize`, {
      method: 'POST',
    });
    setAttFeedback(res.message);
    await loadData();
  }

  const items: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'courses', label: 'Assigned Batches', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'students', label: 'Assigned Students', icon: <Users className="w-4 h-4" /> },
    { id: 'attendance', label: 'Attendance & SMS', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'exams', label: 'Exams', icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <DashboardShell portalTitle="Mentor Portal" items={items} activeId={tab} onSelect={setTab}>
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500">Assigned Courses</p>
              <p className="font-mono text-2xl font-bold mt-1">{data.courses.length}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500">Assigned Batches</p>
              <p className="font-mono text-2xl font-bold mt-1">{data.batches.length}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500">Active Students</p>
              <p className="font-mono text-2xl font-bold mt-1">{data.students.length}</p>
            </div>
          </div>
          {!data.mentor && (
            <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-sm">
              Your user account is not yet linked to a Mentor profile in Admin &gt; Mentor Management.
            </div>
          )}
        </div>
      )}

      {tab === 'courses' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr><th className="p-4">Batch</th><th className="p-4">Course</th><th className="p-4">Schedule</th><th className="p-4 text-right">Enrolled</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.batches.map((b) => (
                <tr key={b._id}>
                  <td className="p-4 font-medium">{b.name} ({b.code})</td>
                  <td className="p-4">{b.courseTitle}</td>
                  <td className="p-4 text-xs">{b.schedule}</td>
                  <td className="p-4 text-right font-mono">{b.enrolledCount} / {b.maxSeats}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'students' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr><th className="p-4">Student</th><th className="p-4">Phone</th><th className="p-4">Course</th><th className="p-4">Batch</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.students.map((s) => (
                <tr key={`${s.studentId}-${s.batchName}`}>
                  <td className="p-4 font-medium">{s.fullName}</td>
                  <td className="p-4 font-mono text-xs">{s.phone}</td>
                  <td className="p-4">{s.courseTitle}</td>
                  <td className="p-4 text-xs">{s.batchName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <form onSubmit={handleCreateSession} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base">Open Attendance Session</h3>
              <select required value={newSession.batchId} onChange={(e) => setNewSession({ ...newSession, batchId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
                <option value="">Select batch</option>
                {data.batches.map((b) => <option key={b._id} value={b._id}>{b.name} — {b.courseTitle}</option>)}
              </select>
              <input type="text" required placeholder="Session title (e.g. Lecture 04)" value={newSession.sessionTitle} onChange={(e) => setNewSession({ ...newSession, sessionTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
              <input type="date" required value={newSession.attendanceDate} onChange={(e) => setNewSession({ ...newSession, attendanceDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
              <button type="submit" className="w-full py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Create Session</button>
            </form>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <h4 className="font-semibold text-xs text-slate-500">Recent Sessions</h4>
              {sessions.map((s) => (
                <button key={s._id} type="button" onClick={() => void openSession(s._id)} className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs">
                  <p className="font-semibold">{s.sessionTitle} {s.finalized ? '(Finalized)' : '(Draft)'}</p>
                  <p className="text-slate-500">{s.batchName} · {s.attendanceDate}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <h3 className="font-display font-bold text-base">Student Roster</h3>
              {attFeedback && <p className="text-xs text-blue-700 dark:text-blue-400">{attFeedback}</p>}
              {!selectedSessionId ? (
                <p className="text-sm text-slate-500">Select or create a session to mark attendance.</p>
              ) : (
                <>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {roster.map((r, idx) => (
                      <div key={r.studentId} className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium">{r.studentName}</p>
                          <p className="text-xs font-mono text-slate-500">{r.phone}</p>
                        </div>
                        <select
                          value={r.status || 'present'}
                          onChange={(e) => {
                            const copy = [...roster];
                            copy[idx] = { ...r, status: e.target.value };
                            setRoster(copy);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        >
                          <option value="present">Present</option>
                          <option value="absent">Absent</option>
                          <option value="late">Late</option>
                          <option value="excused">Excused</option>
                        </select>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => void handleSaveAttendance()} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
                      Save Draft
                    </button>
                    <button type="button" onClick={() => void handleFinalizeAttendance()} className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">
                      Finalize &amp; Queue SMS
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'exams' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr><th className="p-4">Exam</th><th className="p-4">Course</th><th className="p-4">Batch</th><th className="p-4">Date</th><th className="p-4">Results Published</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {exams.map((ex) => (
                <tr key={ex._id}>
                  <td className="p-4 font-medium">{ex.title}</td>
                  <td className="p-4">{ex.courseTitle}</td>
                  <td className="p-4 text-xs">{ex.batchName}</td>
                  <td className="p-4 font-mono text-xs">{ex.examDate}</td>
                  <td className="p-4 text-xs">{ex.resultsPublished ? 'Published' : 'Unpublished'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
