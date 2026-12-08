import React, { useEffect, useState, useCallback } from 'react';
import { apiRequest, formatBDT } from '../../lib/api';
import { ReceiptModal } from '../../components/ReceiptModal';

export function AdminPaymentsModule() {
  const [payments, setPayments] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [adjForm, setAdjForm] = useState({ enrollmentId: '', amount: 5000, note: '' });
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const [pRes, eRes] = await Promise.all([
      apiRequest<{ payments: any[] }>('/api/payments'),
      apiRequest<{ enrollments: any[] }>('/api/enrollments'),
    ]);
    setPayments(pRes.payments);
    setEnrollments(eRes.enrollments);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function verify(id: string) {
    setMsg('');
    const res = await apiRequest<{ message: string }>(`/api/payments/${id}/verify`, { method: 'POST' });
    setMsg(res.message);
    await load();
  }

  async function reject(id: string) {
    await apiRequest(`/api/payments/${id}/reject`, { method: 'POST' });
    await load();
  }

  async function refund(id: string) {
    await apiRequest(`/api/payments/${id}/refund`, { method: 'POST', json: { reason: 'Admin authorized refund' } });
    await load();
  }

  async function handleAdjustment(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    try {
      await apiRequest('/api/payments/adjustment', {
        method: 'POST',
        json: { ...adjForm, amount: Number(adjForm.amount) },
      });
      setAdjForm({ enrollmentId: '', amount: 5000, note: '' });
      setMsg('Manual payment recorded and verified.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdjustment} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-slate-500 mb-1">Authorized Manual Payment / Adjustment</label>
          <select required value={adjForm.enrollmentId} onChange={(e) => setAdjForm({ ...adjForm, enrollmentId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="">Select Enrollment</option>
            {enrollments.map((e) => <option key={e._id} value={e._id}>{e.fullName} — {e.courseTitle} (Bal: {formatBDT(e.remainingBalance)})</option>)}
          </select>
        </div>
        <input type="number" required min={1} value={adjForm.amount} onChange={(e) => setAdjForm({ ...adjForm, amount: Number(e.target.value) })} className="w-36 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
        <input type="text" required placeholder="Adjustment Note / Receipt Ref" value={adjForm.note} onChange={(e) => setAdjForm({ ...adjForm, note: e.target.value })} className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Record Verified Payment</button>
      </form>
      {msg && <p className="text-xs text-blue-700 dark:text-blue-400">{msg}</p>}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <tr><th className="p-3">Receipt</th><th className="p-3">Student</th><th className="p-3">Method &amp; Ref</th><th className="p-3 text-right">Amount</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {payments.map((p) => (
              <tr key={p._id}>
                <td className="p-3 font-mono text-xs">{p.receiptNumber}</td>
                <td className="p-3"><p className="font-medium">{p.studentName}</p><p className="text-xs text-slate-500">{p.courseTitle}</p></td>
                <td className="p-3 text-xs font-mono">{p.method.toUpperCase()} · {p.qrReference || p.transactionId || '—'}</td>
                <td className="p-3 text-right font-mono font-semibold">{formatBDT(p.amount)}</td>
                <td className="p-3 capitalize text-xs font-medium">{p.status.replace('_', ' ')}</td>
                <td className="p-3 text-right space-x-2 text-xs">
                  {p.status === 'pending_verification' && (
                    <>
                      <button type="button" onClick={() => void verify(p._id)} className="text-emerald-600 font-semibold hover:underline">Verify</button>
                      <button type="button" onClick={() => void reject(p._id)} className="text-red-600 hover:underline">Reject</button>
                    </>
                  )}
                  {p.status === 'paid' && (
                    <button type="button" onClick={() => void refund(p._id)} className="text-amber-600 hover:underline">Refund</button>
                  )}
                  <button type="button" onClick={() => setReceiptId(p._id)} className="text-blue-700 dark:text-blue-400 hover:underline">Receipt</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {receiptId && <ReceiptModal paymentId={receiptId} onClose={() => setReceiptId(null)} />}
    </div>
  );
}

export function AdminInstallmentsModule() {
  const [plans, setPlans] = useState<any[]>([]);
  useEffect(() => { apiRequest<{ plans: any[] }>('/api/admin/installments').then((r) => setPlans(r.plans)); }, []);
  return (
    <div className="space-y-4">
      {plans.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-sm text-slate-500">No installment plans generated yet.</div>
      ) : (
        plans.map((p) => (
          <div key={p._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <div><p className="font-bold">{p.studentName} — {p.courseTitle}</p><p className="text-xs font-mono text-slate-500">{p.studentPhone}</p></div>
              <div className="font-mono text-xs text-right"><p>Total Fee: {formatBDT(p.totalFee)}</p><p>Remaining: {formatBDT(p.remainingBalance)}</p></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {p.installments.map((inst: any) => (
                <div key={inst._id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  <p className="font-semibold">{inst.label} ({inst.dueDate})</p>
                  <p className="font-mono">{formatBDT(inst.paidAmount)} / {formatBDT(inst.dueAmount)}</p>
                  <p className="uppercase text-[11px] font-medium text-slate-500">{inst.status}</p>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function AdminAttendanceModule() {
  const [batches, setBatches] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [roster, setRoster] = useState<any[]>([]);
  const [form, setForm] = useState({ batchId: '', sessionTitle: '', attendanceDate: new Date().toISOString().slice(0, 10) });
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const [bRes, sRes] = await Promise.all([
      apiRequest<{ batches: any[] }>('/api/admin/batches'),
      apiRequest<{ sessions: any[] }>('/api/attendance/sessions'),
    ]);
    setBatches(bRes.batches);
    setSessions(sRes.sessions);
    if (bRes.batches.length > 0 && !form.batchId) setForm((p) => ({ ...p, batchId: bRes.batches[0]._id }));
  }, [form.batchId]);

  useEffect(() => { void load(); }, [load]);

  async function open(id: string) {
    setSelectedId(id);
    const res = await apiRequest<{ roster: any[] }>(`/api/attendance/sessions/${id}`);
    setRoster(res.roster.map((r) => ({ ...r, status: r.status || 'present' })));
  }

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    const b = batches.find((x) => x._id === form.batchId);
    if (!b) return;
    const res = await apiRequest<{ session: { _id: string } }>('/api/attendance/sessions', {
      method: 'POST',
      json: { courseId: b.courseId, batchId: b._id, sessionTitle: form.sessionTitle, attendanceDate: form.attendanceDate },
    });
    setForm((p) => ({ ...p, sessionTitle: '' }));
    await load();
    await open(res.session._id);
  }

  async function save(finalize: boolean) {
    await apiRequest(`/api/attendance/sessions/${selectedId}/mark`, {
      method: 'POST',
      json: { entries: roster.map((r) => ({ studentId: r.studentId, status: r.status || 'present' })) },
    });
    if (finalize) {
      const res = await apiRequest<{ message: string }>(`/api/attendance/sessions/${selectedId}/finalize`, { method: 'POST' });
      setMsg(res.message);
    } else {
      setMsg('Attendance saved.');
    }
    await load();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 space-y-4">
        <form onSubmit={createSession} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="font-display font-bold text-base">Create Attendance Session</h3>
          <select required value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            {batches.map((b) => <option key={b._id} value={b._id}>{b.name} — {b.courseTitle}</option>)}
          </select>
          <input type="text" required placeholder="Session Title" value={form.sessionTitle} onChange={(e) => setForm({ ...form, sessionTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="date" required value={form.attendanceDate} onChange={(e) => setForm({ ...form, attendanceDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <button type="submit" className="w-full py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Open Session</button>
        </form>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
          {sessions.map((s) => (
            <button key={s._id} type="button" onClick={() => void open(s._id)} className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs">
              <p className="font-semibold">{s.sessionTitle} ({s.finalized ? 'Finalized' : 'Draft'})</p>
              <p className="text-slate-500">{s.batchName} · {s.attendanceDate}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base">Mark &amp; Finalize Attendance</h3>
        {msg && <p className="text-xs text-blue-700 dark:text-blue-400">{msg}</p>}
        {!selectedId ? (
          <p className="text-sm text-slate-500">Select a session from the left panel.</p>
        ) : (
          <>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {roster.map((r, i) => (
                <div key={r.studentId} className="py-2.5 flex items-center justify-between text-sm">
                  <div><p className="font-medium">{r.studentName}</p><p className="text-xs font-mono text-slate-500">{r.phone}</p></div>
                  <select value={r.status} onChange={(e) => { const c = [...roster]; c[i] = { ...r, status: e.target.value }; setRoster(c); }} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="late">Late</option>
                    <option value="excused">Excused</option>
                  </select>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => void save(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">Save / Correct</button>
              <button type="button" onClick={() => void save(true)} className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Finalize &amp; Send SMS</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function AdminExamsModule() {
  const [exams, setExams] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    instructions: 'Answer all questions within the timer.',
    batchId: '',
    examDate: new Date().toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '12:00',
    durationMinutes: 30,
    totalMarks: 20,
    passingMarks: 10,
    maxAttempts: 1,
    status: 'published',
  });
  const [qPrompt, setQPrompt] = useState('');
  const [qType, setQType] = useState<'mcq_single' | 'mcq_multi' | 'true_false' | 'short_answer'>('mcq_single');
  const [qOptions, setQOptions] = useState('Option A, Option B, Option C, Option D');
  const [qCorrect, setQCorrect] = useState('Option A');
  const [qMarks, setQMarks] = useState(5);
  const [questionsDraft, setQuestionsDraft] = useState<any[]>([]);

  const load = useCallback(async () => {
    const [eRes, bRes] = await Promise.all([
      apiRequest<{ exams: any[] }>('/api/exams/manage'),
      apiRequest<{ batches: any[] }>('/api/admin/batches'),
    ]);
    setExams(eRes.exams);
    setBatches(bRes.batches);
    if (bRes.batches.length > 0 && !form.batchId) setForm((p) => ({ ...p, batchId: bRes.batches[0]._id }));
  }, [form.batchId]);

  useEffect(() => { void load(); }, [load]);

  function addQuestionToDraft() {
    if (!qPrompt.trim()) return;
    const opts = qType === 'true_false' ? ['True', 'False'] : qType === 'short_answer' ? [] : qOptions.split(',').map((s) => s.trim()).filter(Boolean);
    const corr = qType === 'short_answer' ? [] : qCorrect.split(',').map((s) => s.trim()).filter(Boolean);
    setQuestionsDraft((p) => [...p, { type: qType, prompt: qPrompt.trim(), options: opts, correctAnswers: corr, marks: Number(qMarks) }]);
    setQPrompt('');
  }

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    const batch = batches.find((b) => b._id === form.batchId);
    if (!batch) return;
    await apiRequest('/api/exams/manage', {
      method: 'POST',
      json: {
        ...form,
        courseId: batch.courseId,
        durationMinutes: Number(form.durationMinutes),
        totalMarks: Number(form.totalMarks),
        passingMarks: Number(form.passingMarks),
        maxAttempts: Number(form.maxAttempts),
        questions: questionsDraft,
      },
    });
    setForm((p) => ({ ...p, title: '', description: '' }));
    setQuestionsDraft([]);
    await load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreateExam} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base">Create Online Exam</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" required placeholder="Exam Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <select required value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            {batches.map((b) => <option key={b._id} value={b._id}>{b.name} — {b.courseTitle}</option>)}
          </select>
          <input type="date" required value={form.examDate} onChange={(e) => setForm({ ...form, examDate: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <input type="number" required placeholder="Duration (min)" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <input type="number" required placeholder="Total Marks" value={form.totalMarks} onChange={(e) => setForm({ ...form, totalMarks: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
          <input type="number" required placeholder="Passing Marks" value={form.passingMarks} onChange={(e) => setForm({ ...form, passingMarks: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
          <p className="text-xs font-semibold">Add Questions ({questionsDraft.length} added)</p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <select value={qType} onChange={(e) => setQType(e.target.value as typeof qType)} className="px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
              <option value="mcq_single">MCQ (Single)</option>
              <option value="mcq_multi">MCQ (Multiple)</option>
              <option value="true_false">True / False</option>
              <option value="short_answer">Short Answer</option>
            </select>
            <input type="text" placeholder="Question prompt" value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} className="sm:col-span-2 px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            <input type="number" min={1} placeholder="Marks" value={qMarks} onChange={(e) => setQMarks(Number(e.target.value))} className="px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
          </div>
          {qType !== 'short_answer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {qType !== 'true_false' && (
                <input type="text" placeholder="Comma-separated options" value={qOptions} onChange={(e) => setQOptions(e.target.value)} className="px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
              )}
              <input type="text" placeholder="Correct answer(s), comma-separated" value={qCorrect} onChange={(e) => setQCorrect(e.target.value)} className="px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            </div>
          )}
          <button type="button" onClick={addQuestionToDraft} className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium">
            + Add Question to Exam
          </button>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Save &amp; Publish Exam</button>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <tr><th className="p-3">Exam</th><th className="p-3">Course / Batch</th><th className="p-3">Questions</th><th className="p-3">Results</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {exams.map((ex) => (
              <tr key={ex._id}>
                <td className="p-3 font-medium">{ex.title}</td>
                <td className="p-3 text-xs">{ex.courseTitle} · {ex.batchName}</td>
                <td className="p-3 font-mono text-xs">{ex.questionCount}</td>
                <td className="p-3 text-xs">{ex.resultsPublished ? 'Published' : 'Hidden'}</td>
                <td className="p-3 text-right space-x-2 text-xs">
                  <button type="button" onClick={async () => { await apiRequest(`/api/exams/manage/${ex._id}`, { method: 'PATCH', json: { resultsPublished: !ex.resultsPublished } }); void load(); }} className="text-blue-700 hover:underline">
                    {ex.resultsPublished ? 'Unpublish Results' : 'Publish Results'}
                  </button>
                  <button type="button" onClick={async () => { await apiRequest(`/api/exams/manage/${ex._id}`, { method: 'DELETE' }); void load(); }} className="text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminExamResultsModule() {
  const [exams, setExams] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<any>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});

  useEffect(() => {
    apiRequest<{ exams: any[] }>('/api/exams/manage').then((r) => {
      setExams(r.exams);
      if (r.exams[0]) setSelectedId(r.exams[0]._id);
    });
  }, []);

  const loadDetail = useCallback(() => {
    if (!selectedId) return;
    apiRequest<any>(`/api/exams/manage/${selectedId}`).then(setDetail);
  }, [selectedId]);

  useEffect(() => { loadDetail(); }, [loadDetail]);

  return (
    <div className="space-y-4">
      <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
        {exams.map((e) => <option key={e._id} value={e._id}>{e.title} ({e.batchName})</option>)}
      </select>
      {detail && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          {detail.results.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No student submissions yet for this exam.</p>
          ) : (
            detail.results.map((r: any) => (
              <div key={r._id} className="p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="font-semibold">{r.studentName} ({r.studentEmail})</span>
                  <span className="font-mono">{r.obtainedMarks} / {r.totalMarks} ({r.percentage}%) — {r.passed ? 'PASS' : 'FAIL'}</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Teacher feedback..."
                    value={feedbackMap[r._id] ?? r.teacherFeedback ?? ''}
                    onChange={(e) => setFeedbackMap({ ...feedbackMap, [r._id]: e.target.value })}
                    className="flex-1 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/exams/results/${r._id}/grade`, {
                        method: 'POST',
                        json: { teacherFeedback: feedbackMap[r._id] ?? '' },
                      });
                      loadDetail();
                    }}
                    className="px-3 py-1.5 rounded bg-blue-900 text-white text-xs"
                  >
                    Save Feedback
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function AdminNoticesModule() {
  const [notices, setNotices] = useState<any[]>([]);
  const [form, setForm] = useState({ title: '', category: 'general', description: '', publishDate: new Date().toISOString().slice(0, 10), expiryDate: '', status: 'published' });

  const load = () => apiRequest<{ notices: any[] }>('/api/admin/notices').then((r) => setNotices(r.notices));
  useEffect(() => { void load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/admin/notices', { method: 'POST', json: form });
    setForm((p) => ({ ...p, title: '', description: '' }));
    await load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-base">Publish Notice</h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input type="text" required placeholder="Notice Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="general">General</option><option value="course">Course</option><option value="exam">Exam</option><option value="schedule">Schedule</option><option value="payment">Payment</option><option value="holiday">Holiday</option>
          </select>
          <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono" />
        </div>
        <textarea required rows={2} placeholder="Notice content" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Publish Notice</button>
      </form>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        {notices.map((n) => (
          <div key={n._id} className="p-4 flex justify-between items-center text-sm">
            <div><p className="font-semibold">{n.title}</p><p className="text-xs text-slate-500">{n.category} · {n.publishDate} · {n.status}</p></div>
            <button type="button" onClick={async () => { await apiRequest(`/api/admin/notices/${n._id}`, { method: 'DELETE' }); void load(); }} className="text-xs text-red-600 hover:underline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminReviewsModule() {
  const [reviews, setReviews] = useState<any[]>([]);
  const load = () => apiRequest<{ reviews: any[] }>('/api/admin/reviews').then((r) => setReviews(r.reviews));
  useEffect(() => { void load(); }, []);
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
      {reviews.length === 0 ? <p className="p-6 text-sm text-slate-500">No student reviews submitted yet.</p> : reviews.map((r) => (
        <div key={r._id} className="p-4 flex items-center justify-between gap-4 text-sm">
          <div>
            <p className="font-semibold">{r.studentName} ({r.rating}/5) — <span className="capitalize text-xs">{r.status}</span></p>
            <p className="text-xs text-slate-500">{r.reviewText}</p>
          </div>
          <div className="space-x-2 text-xs shrink-0">
            <button type="button" onClick={async () => { await apiRequest(`/api/admin/reviews/${r._id}`, { method: 'PATCH', json: { status: 'approved' } }); void load(); }} className="text-emerald-600 hover:underline">Approve</button>
            <button type="button" onClick={async () => { await apiRequest(`/api/admin/reviews/${r._id}`, { method: 'PATCH', json: { status: 'rejected' } }); void load(); }} className="text-amber-600 hover:underline">Reject</button>
            <button type="button" onClick={async () => { await apiRequest(`/api/admin/reviews/${r._id}`, { method: 'DELETE' }); void load(); }} className="text-red-600 hover:underline">Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminSuccessStoriesModule() {
  const [stories, setStories] = useState<any[]>([]);
  const [form, setForm] = useState({ studentName: '', courseName: '', achievement: '', description: '', status: 'published' });
  const load = () => apiRequest<{ stories: any[] }>('/api/admin/success-stories').then((r) => setStories(r.stories));
  useEffect(() => { void load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/admin/success-stories', { method: 'POST', json: form });
    setForm({ studentName: '', courseName: '', achievement: '', description: '', status: 'published' });
    await load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-base">Add Success Story</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" required placeholder="Student Name" value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" required placeholder="Course Name" value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" required placeholder="Achievement (e.g. Goethe B1 & TU Munich)" value={form.achievement} onChange={(e) => setForm({ ...form, achievement: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        </div>
        <textarea required rows={2} placeholder="Story description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Publish Story</button>
      </form>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        {stories.map((s) => (
          <div key={s._id} className="p-4 flex justify-between items-center text-sm">
            <div><p className="font-semibold">{s.studentName} — {s.achievement}</p><p className="text-xs text-slate-500">{s.courseName}</p></div>
            <button type="button" onClick={async () => { await apiRequest(`/api/admin/success-stories/${s._id}`, { method: 'DELETE' }); void load(); }} className="text-xs text-red-600 hover:underline">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
