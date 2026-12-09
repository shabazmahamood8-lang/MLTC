import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  CreditCard,
  CalendarClock,
  CheckSquare,
  FileText,
  Award,
  Bell,
  Settings,
  AlertCircle,
  Clock,
  Receipt,
} from 'lucide-react';
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell';
import { ReceiptModal } from '../components/ReceiptModal';
import { PasswordInput } from './AuthPages';
import { apiRequest, formatBDT } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface EnrichedEnrollment {
  _id: string;
  status: string;
  paymentPlan: string;
  totalFee: number;
  totalPaid: number;
  remainingBalance: number;
  createdAt: string;
  course?: {
    _id: string;
    title: string;
    slug: string;
    duration: string;
    classSchedule: string;
    classType: string;
    syllabus: { module: string; topics: string[] }[];
  };
  batch?: { _id: string; name: string; code: string; schedule: string; startDate: string };
  mentor?: { fullName: string; designation: string; phone: string; email: string } | null;
  installmentPlan?: { _id: string; status: string } | null;
  installments: {
    _id: string;
    label: string;
    dueAmount: number;
    paidAmount: number;
    dueDate: string;
    status: string;
  }[];
}

interface PaymentRecord {
  _id: string;
  receiptNumber: string;
  courseTitle: string;
  paymentType: string;
  method: string;
  amount: number;
  status: string;
  transactionId?: string;
  createdAt: string;
}

interface ExamBoardItem {
  _id: string;
  title: string;
  description: string;
  instructions: string;
  courseTitle: string;
  batchName: string;
  examDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  maxAttempts: number;
  attemptsUsed: number;
  activeAttempt?: { _id: string; expiresAt: string } | null;
}

interface ExamResultItem {
  _id: string;
  examTitle: string;
  courseTitle: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  passed: boolean;
  publishedAt?: string;
  teacherFeedback?: string;
}

export default function StudentDashboard() {
  const { user, studentProfile, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');

  const [enrollments, setEnrollments] = useState<EnrichedEnrollment[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [attendance, setAttendance] = useState<{
    summary: { presentCount: number; absentCount: number; totalCount: number; percentage: number };
    records: { _id: string; attendanceDate: string; courseTitle: string; batchName: string; sessionTitle: string; status: string }[];
  }>({ summary: { presentCount: 0, absentCount: 0, totalCount: 0, percentage: 0 }, records: [] });
  const [exams, setExams] = useState<ExamBoardItem[]>([]);
  const [results, setResults] = useState<ExamResultItem[]>([]);
  const [notices, setNotices] = useState<{ _id: string; title: string; category: string; description: string; publishDate: string }[]>([]);
  const [settings, setSettings] = useState<{ banglaQrImageUrl?: string; banglaQrMerchantName?: string; banglaQrMerchantNumber?: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState('');

  // Installment Payment form state
  const [payEnrollmentId, setPayEnrollmentId] = useState('');
  const [payAmount, setPayAmount] = useState(5000);
  const [payMethod, setPayMethod] = useState<'bangla_qr' | 'sslcommerz' | 'bkash'>('bangla_qr');
  const [qrReference, setQrReference] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [payFeedback, setPayFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Active Online Exam Player state
  const [activeExamSession, setActiveExamSession] = useState<{
    exam: ExamBoardItem;
    attemptId: string;
    expiresAt: string;
    questions: { _id: string; order: number; type: string; prompt: string; options: string[]; marks: number }[];
    answers: Record<string, { selectedAnswers: string[]; shortAnswerText: string }>;
  } | null>(null);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [examMsg, setExamMsg] = useState('');

  // Profile form
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    address: studentProfile?.address || '',
    educationLevel: studentProfile?.educationLevel || '',
    targetCountry: studentProfile?.targetCountry || '',
    smsConsent: user?.smsConsent !== false,
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [enrRes, payRes, attRes, exRes, notRes, homeRes] = await Promise.all([
        apiRequest<{ enrollments: EnrichedEnrollment[] }>('/api/enrollments/my'),
        apiRequest<{ payments: PaymentRecord[] }>('/api/payments/my'),
        apiRequest<typeof attendance>('/api/attendance/my'),
        apiRequest<{ exams: ExamBoardItem[]; results: ExamResultItem[] }>('/api/exams/student/board'),
        apiRequest<{ notices: typeof notices }>('/api/public/notices'),
        apiRequest<{ settings: typeof settings }>('/api/public/home'),
      ]);
      setEnrollments(enrRes.enrollments);
      setPayments(payRes.payments);
      setAttendance(attRes);
      setExams(exRes.exams);
      setResults(exRes.results);
      setNotices(notRes.notices);
      setSettings(homeRes.settings);
      const withBalance = enrRes.enrollments.find((e) => e.remainingBalance > 0 && e.status === 'active');
      if (withBalance && !payEnrollmentId) {
        setPayEnrollmentId(withBalance._id);
        setPayAmount(Math.min(withBalance.remainingBalance, Math.max(5000, withBalance.installments.find((i) => i.status !== 'paid')?.dueAmount || 5000)));
      }
    } finally {
      setLoading(false);
    }
  }, [payEnrollmentId]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    void loadAll();
  }, [user, navigate, loadAll]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName,
        phone: user.phone,
        address: studentProfile?.address || '',
        educationLevel: studentProfile?.educationLevel || '',
        targetCountry: studentProfile?.targetCountry || '',
        smsConsent: user.smsConsent !== false,
      });
    }
  }, [user, studentProfile]);

  const handleSubmitExam = useCallback(async () => {
    if (!activeExamSession) return;
    try {
      const res = await apiRequest<{ message: string }>(`/api/exams/attempts/${activeExamSession.attemptId}/submit`, {
        method: 'POST',
      });
      setExamMsg(res.message);
      setActiveExamSession(null);
      await loadAll();
    } catch (err) {
      setExamMsg(err instanceof Error ? err.message : 'Failed to submit exam.');
    }
  }, [activeExamSession, loadAll]);

  // Live exam countdown timer + auto-submit
  useEffect(() => {
    if (!activeExamSession) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(activeExamSession.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        void handleSubmitExam();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [activeExamSession, handleSubmitExam]);

  async function handleResendVerification() {
    try {
      const res = await apiRequest<{ message: string; verificationPreviewUrl?: string }>('/api/auth/resend-verification', {
        method: 'POST',
      });
      setVerifyFeedback(
        res.verificationPreviewUrl
          ? `${res.message} Preview link: ${window.location.origin}${res.verificationPreviewUrl}`
          : res.message
      );
    } catch (err) {
      setVerifyFeedback(err instanceof Error ? err.message : 'Failed to send verification link.');
    }
  }

  async function handlePayInstallment(e: React.FormEvent) {
    e.preventDefault();
    setPayFeedback(null);
    try {
      const res = await apiRequest<{ message?: string; gatewayUrl?: string }>('/api/payments/installment', {
        method: 'POST',
        json: {
          enrollmentId: payEnrollmentId,
          amount: Number(payAmount),
          method: payMethod,
          qrReference,
          proofNote,
        },
      });
      if (res.gatewayUrl) {
        window.location.href = res.gatewayUrl;
        return;
      }
      setPayFeedback({ type: 'ok', text: res.message || 'Installment payment recorded.' });
      setQrReference('');
      setProofNote('');
      await loadAll();
    } catch (err) {
      setPayFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Payment failed.' });
    }
  }

  async function handleStartExam(exam: ExamBoardItem) {
    setExamMsg('');
    try {
      const res = await apiRequest<{
        attempt: { _id: string; expiresAt: string };
        questions: { _id: string; order: number; type: string; prompt: string; options: string[]; marks: number }[];
        savedAnswers: { questionId: string; selectedAnswers: string[]; shortAnswerText?: string }[];
      }>(`/api/exams/${exam._id}/start`, { method: 'POST' });

      const map: Record<string, { selectedAnswers: string[]; shortAnswerText: string }> = {};
      for (const q of res.questions) {
        const saved = res.savedAnswers.find((a) => a.questionId === q._id);
        map[q._id] = {
          selectedAnswers: saved?.selectedAnswers || [],
          shortAnswerText: saved?.shortAnswerText || '',
        };
      }
      setActiveExamSession({
        exam,
        attemptId: res.attempt._id,
        expiresAt: res.attempt.expiresAt,
        questions: res.questions,
        answers: map,
      });
      setCurrentQIdx(0);
    } catch (err) {
      setExamMsg(err instanceof Error ? err.message : 'Could not start exam.');
    }
  }

  async function saveAnswer(questionId: string, selectedAnswers: string[], shortAnswerText: string) {
    if (!activeExamSession) return;
    setActiveExamSession((prev) =>
      prev
        ? {
            ...prev,
            answers: { ...prev.answers, [questionId]: { selectedAnswers, shortAnswerText } },
          }
        : null
    );
    await apiRequest(`/api/exams/attempts/${activeExamSession.attemptId}/answer`, {
      method: 'POST',
      json: { questionId, selectedAnswers, shortAnswerText },
    });
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg('');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/profile', {
        method: 'PATCH',
        json: profileForm,
      });
      setProfileMsg(res.message);
      await refreshUser();
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    if (passwordForm.newPassword.length < 8) {
      setPasswordMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setPasswordMsg({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/profile', {
        method: 'PATCH',
        json: {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        },
      });
      setPasswordMsg({ type: 'ok', text: res.message || 'Password updated successfully.' });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err) {
      setPasswordMsg({ type: 'err', text: err instanceof Error ? err.message : 'Unable to update password.' });
    }
  }

  const sidebarItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'courses', label: 'My Courses', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'enrollments', label: 'My Enrollment', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'payments', label: 'Payment History', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'installments', label: 'Installments', icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'attendance', label: 'Attendance', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'exams', label: 'Exam Board', icon: <FileText className="w-4 h-4" /> },
    { id: 'results', label: 'Exam Results', icon: <Award className="w-4 h-4" /> },
    { id: 'notices', label: 'Notices', icon: <Bell className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const totalPaid = enrollments.reduce((s, e) => s + e.totalPaid, 0);
  const totalFee = enrollments.reduce((s, e) => s + e.totalFee, 0);
  const remainingBalance = enrollments.reduce((s, e) => s + e.remainingBalance, 0);
  const nextDueInstallment = enrollments
    .flatMap((e) => e.installments)
    .filter((i) => i.status !== 'paid')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  return (
    <DashboardShell portalTitle="Student Portal" items={sidebarItems} activeId={tab} onSelect={setTab}>
      {user && !user.emailVerified && (
        <div className="mb-6 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm space-y-1">
            <p className="font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>Verify Your Email Address to Unlock Enrollment</span>
            </p>
            {verifyFeedback && <p className="text-xs break-all">{verifyFeedback}</p>}
          </div>
          <button
            type="button"
            onClick={handleResendVerification}
            className="px-4 py-2 rounded-lg bg-amber-900 text-white text-xs font-medium whitespace-nowrap shrink-0"
          >
            Resend Verification Link
          </button>
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Enrolled Courses</p>
                  <p className="font-mono tabular-nums text-2xl font-bold mt-1">{enrollments.length}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Total Paid</p>
                  <p className="font-mono tabular-nums text-2xl font-bold mt-1 text-emerald-700 dark:text-emerald-400">
                    {formatBDT(totalPaid)}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Remaining Balance</p>
                  <p className="font-mono tabular-nums text-2xl font-bold mt-1 text-amber-700 dark:text-amber-400">
                    {formatBDT(remainingBalance)}
                  </p>
                  {nextDueInstallment && (
                    <p className="text-xs text-slate-500 mt-1">Next due: {nextDueInstallment.dueDate}</p>
                  )}
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Attendance Rate</p>
                  <p className="font-mono tabular-nums text-2xl font-bold mt-1">{attendance.summary.percentage}%</p>
                </div>
              </div>

              {/* Payment Progress Bar */}
              {totalFee > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-display font-semibold">Overall Tuition Payment Progress</span>
                    <span className="font-mono tabular-nums text-xs">
                      Paid: {formatBDT(totalPaid)} / {formatBDT(totalFee)} · Remaining: {formatBDT(remainingBalance)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-900 dark:bg-blue-500 transition-all"
                      style={{ width: `${Math.min(100, Math.round((totalPaid / totalFee) * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-base">Upcoming Exams</h2>
                    <button type="button" onClick={() => setTab('exams')} className="text-xs text-blue-900 dark:text-blue-400 hover:underline">
                      Exam Board
                    </button>
                  </div>
                  {exams.length === 0 ? (
                    <p className="text-sm text-slate-500">No exams scheduled for your active batches.</p>
                  ) : (
                    <div className="space-y-3">
                      {exams.slice(0, 3).map((ex) => (
                        <div key={ex._id} className="flex items-center justify-between text-sm border-b border-slate-100 dark:border-slate-800 pb-2.5 last:border-0">
                          <div>
                            <p className="font-medium">{ex.title}</p>
                            <p className="text-xs text-slate-500">{ex.courseTitle} · {ex.examDate}</p>
                          </div>
                          <span className="font-mono text-xs">{ex.durationMinutes} min</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                  <h2 className="font-display font-bold text-base">Latest Notices</h2>
                  {notices.length === 0 ? (
                    <p className="text-sm text-slate-500">No published notices.</p>
                  ) : (
                    <div className="space-y-3">
                      {notices.slice(0, 4).map((n) => (
                        <div key={n._id} className="border-b border-slate-100 dark:border-slate-800 pb-2.5 last:border-0">
                          <p className="text-xs text-slate-500">{n.category} · {n.publishDate}</p>
                          <p className="font-medium text-sm">{n.title}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'courses' && (
            <div className="space-y-4">
              {enrollments.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm text-slate-500">You have not enrolled in any courses yet.</p>
                  <Link to="/courses" className="inline-block px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">
                    Browse Courses
                  </Link>
                </div>
              ) : (
                enrollments.map((enr) => (
                  <div key={enr._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-slate-500">Batch: {enr.batch?.name} ({enr.batch?.code}) · Status: {enr.status.replace('_', ' ')}</p>
                        <h3 className="font-display font-bold text-lg">{enr.course?.title}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          Schedule: {enr.batch?.schedule || enr.course?.classSchedule} · Mentor: {enr.mentor?.fullName || 'Assigned Faculty'}
                        </p>
                      </div>
                      <div className="text-right font-mono text-xs tabular-nums">
                        <p>Paid: {formatBDT(enr.totalPaid)} / {formatBDT(enr.totalFee)}</p>
                        <p className="text-amber-600 dark:text-amber-400">Balance: {formatBDT(enr.remainingBalance)}</p>
                      </div>
                    </div>
                    {enr.course?.syllabus && enr.course.syllabus.length > 0 && (
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <p className="font-semibold text-slate-700 dark:text-slate-300">Course Syllabus Modules:</p>
                        <p className="text-slate-500">{enr.course.syllabus.map((s) => s.module).join(' · ')}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'enrollments' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="p-4">Course</th>
                    <th className="p-4">Batch</th>
                    <th className="p-4">Plan</th>
                    <th className="p-4 text-right">Fee</th>
                    <th className="p-4 text-right">Paid</th>
                    <th className="p-4 text-right">Remaining</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {enrollments.length === 0 ? (
                    <tr><td colSpan={7} className="p-8 text-center text-slate-500">No enrollment records found.</td></tr>
                  ) : (
                    enrollments.map((e) => (
                      <tr key={e._id}>
                        <td className="p-4 font-medium">{e.course?.title}</td>
                        <td className="p-4 text-xs">{e.batch?.name}</td>
                        <td className="p-4 capitalize text-xs">{e.paymentPlan}</td>
                        <td className="p-4 text-right font-mono tabular-nums">{formatBDT(e.totalFee)}</td>
                        <td className="p-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{formatBDT(e.totalPaid)}</td>
                        <td className="p-4 text-right font-mono tabular-nums">{formatBDT(e.remainingBalance)}</td>
                        <td className="p-4 capitalize text-xs font-medium">{e.status.replace('_', ' ')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'payments' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="p-4">Receipt</th>
                    <th className="p-4">Course</th>
                    <th className="p-4">Method</th>
                    <th className="p-4 text-right">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Date</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {payments.length === 0 ? (
                    <tr><td colSpan={7} className="p-8 text-center text-slate-500">No payments recorded yet.</td></tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p._id}>
                        <td className="p-4 font-mono text-xs">{p.receiptNumber}</td>
                        <td className="p-4">{p.courseTitle}</td>
                        <td className="p-4 uppercase text-xs font-mono">{p.method}</td>
                        <td className="p-4 text-right font-mono tabular-nums font-semibold">{formatBDT(p.amount)}</td>
                        <td className="p-4 capitalize text-xs">{p.status.replace('_', ' ')}</td>
                        <td className="p-4 text-xs font-mono">{p.createdAt.slice(0, 10)}</td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() => setReceiptId(p._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Receipt</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'installments' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                {enrollments.filter((e) => e.installments.length > 0).length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-sm text-slate-500">
                    No active installment schedules. Installment schedules are generated after your initial down payment is verified.
                  </div>
                ) : (
                  enrollments
                    .filter((e) => e.installments.length > 0)
                    .map((e) => (
                      <div key={e._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="font-display font-bold text-base">{e.course?.title}</h3>
                          <span className="font-mono text-xs tabular-nums">
                            Paid {formatBDT(e.totalPaid)} / {formatBDT(e.totalFee)}
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-600"
                            style={{ width: `${Math.round((e.totalPaid / e.totalFee) * 100)}%` }}
                          />
                        </div>
                        <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                          {e.installments.map((inst) => (
                            <div key={inst._id} className="py-2.5 flex items-center justify-between">
                              <div>
                                <p className="font-medium">{inst.label}</p>
                                <p className="text-xs text-slate-500">Due: {inst.dueDate}</p>
                              </div>
                              <div className="text-right font-mono tabular-nums text-xs">
                                <p>{formatBDT(inst.paidAmount)} / {formatBDT(inst.dueAmount)}</p>
                                <p className={`uppercase font-semibold ${inst.status === 'paid' ? 'text-emerald-600' : inst.status === 'overdue' ? 'text-red-600' : 'text-amber-600'}`}>
                                  {inst.status}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                )}
              </div>

              <div className="lg:col-span-5">
                <form onSubmit={handlePayInstallment} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                  <h3 className="font-display font-bold text-base">Pay Installment</h3>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Course Enrollment</label>
                    <select
                      required
                      value={payEnrollmentId}
                      onChange={(e) => setPayEnrollmentId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    >
                      <option value="">Select active enrollment</option>
                      {enrollments
                        .filter((e) => e.remainingBalance > 0 && e.status === 'active')
                        .map((e) => (
                          <option key={e._id} value={e._id}>
                            {e.course?.title} (Remaining: {formatBDT(e.remainingBalance)})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Amount (Min BDT 5,000)</label>
                    <input
                      type="number"
                      required
                      min={5000}
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Method</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    >
                      <option value="bangla_qr">Bangla QR (Manual Verification)</option>
                      <option value="sslcommerz">SSLCommerz</option>
                      <option value="bkash">bKash</option>
                    </select>
                  </div>
                  {payMethod === 'bangla_qr' && (
                    <div className="space-y-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      {settings?.banglaQrImageUrl && (
                        <img src={settings.banglaQrImageUrl} alt="Bangla QR" referrerPolicy="no-referrer" className="w-28 h-28 rounded object-cover" />
                      )}
                      <input
                        type="text"
                        required
                        placeholder="Bangla QR Transaction Reference"
                        value={qrReference}
                        onChange={(e) => setQrReference(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Proof note (optional)"
                        value={proofNote}
                        onChange={(e) => setProofNote(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                  )}
                  {payFeedback && (
                    <p className={`text-xs ${payFeedback.type === 'ok' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {payFeedback.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={!payEnrollmentId}
                    className="w-full py-2.5 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-sm font-medium disabled:opacity-50"
                  >
                    Submit Installment Payment
                  </button>
                </form>
              </div>
            </div>
          )}

          {tab === 'attendance' && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Present Days</p>
                  <p className="font-mono text-2xl font-bold text-emerald-600 mt-1">{attendance.summary.presentCount}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Absent Days</p>
                  <p className="font-mono text-2xl font-bold text-red-600 mt-1">{attendance.summary.absentCount}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Attendance Rate</p>
                  <p className="font-mono text-2xl font-bold mt-1">{attendance.summary.percentage}%</p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <tr>
                      <th className="p-4">Date</th>
                      <th className="p-4">Course</th>
                      <th className="p-4">Batch</th>
                      <th className="p-4">Session</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {attendance.records.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-slate-500">No attendance records recorded yet.</td></tr>
                    ) : (
                      attendance.records.map((r) => (
                        <tr key={r._id}>
                          <td className="p-4 font-mono text-xs">{r.attendanceDate}</td>
                          <td className="p-4">{r.courseTitle}</td>
                          <td className="p-4 text-xs">{r.batchName}</td>
                          <td className="p-4">{r.sessionTitle}</td>
                          <td className="p-4 uppercase text-xs font-semibold">{r.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'exams' && (
            <div className="space-y-6">
              {examMsg && (
                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-sm">
                  {examMsg}
                </div>
              )}

              {activeExamSession ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div>
                      <h2 className="font-display font-bold text-lg">{activeExamSession.exam.title}</h2>
                      <p className="text-xs text-slate-500">{activeExamSession.exam.instructions}</p>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-sm font-bold text-red-600 dark:text-red-400">
                      <Clock className="w-4 h-4" />
                      <span>
                        {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  {/* Question Navigator */}
                  <div className="flex flex-wrap gap-2">
                    {activeExamSession.questions.map((q, idx) => {
                      const ans = activeExamSession.answers[q._id];
                      const answered = (ans?.selectedAnswers?.length || 0) > 0 || Boolean(ans?.shortAnswerText?.trim());
                      return (
                        <button
                          key={q._id}
                          type="button"
                          onClick={() => setCurrentQIdx(idx)}
                          className={`w-9 h-9 rounded-lg text-xs font-mono font-semibold border ${
                            idx === currentQIdx
                              ? 'bg-blue-900 text-white border-blue-900'
                              : answered
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300'
                                : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  {activeExamSession.questions[currentQIdx] && (() => {
                    const q = activeExamSession.questions[currentQIdx];
                    const currentAns = activeExamSession.answers[q._id] || { selectedAnswers: [], shortAnswerText: '' };
                    return (
                      <div className="space-y-4 py-2">
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>Question {currentQIdx + 1} of {activeExamSession.questions.length}</span>
                          <span className="font-mono">{q.marks} Marks</span>
                        </div>
                        <p className="font-medium text-base">{q.prompt}</p>

                        {q.type === 'short_answer' ? (
                          <textarea
                            rows={4}
                            value={currentAns.shortAnswerText}
                            onChange={(e) => void saveAnswer(q._id, [], e.target.value)}
                            placeholder="Write your answer here (auto-saved)..."
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                          />
                        ) : (
                          <div className="space-y-2">
                            {(q.type === 'true_false' ? ['True', 'False'] : q.options).map((opt) => {
                              const checked = currentAns.selectedAnswers.includes(opt);
                              return (
                                <label
                                  key={opt}
                                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer text-sm ${
                                    checked
                                      ? 'border-blue-900 bg-blue-50 dark:bg-blue-950/40 dark:border-blue-500'
                                      : 'border-slate-200 dark:border-slate-800'
                                  }`}
                                >
                                  <input
                                    type={q.type === 'mcq_multi' ? 'checkbox' : 'radio'}
                                    name={`q_${q._id}`}
                                    checked={checked}
                                    onChange={() => {
                                      const next =
                                        q.type === 'mcq_multi'
                                          ? checked
                                            ? currentAns.selectedAnswers.filter((x) => x !== opt)
                                            : [...currentAns.selectedAnswers, opt]
                                          : [opt];
                                      void saveAnswer(q._id, next, '');
                                    }}
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={currentQIdx === 0}
                      onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                      className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <div className="flex gap-2">
                      {currentQIdx < activeExamSession.questions.length - 1 && (
                        <button
                          type="button"
                          onClick={() => setCurrentQIdx((i) => i + 1)}
                          className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                        >
                          Next
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleSubmitExam()}
                        className="px-5 py-2 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-xs font-medium"
                      >
                        Submit Exam
                      </button>
                    </div>
                  </div>
                </div>
              ) : exams.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
                  No published exams available for your enrolled batches.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {exams.map((ex) => (
                    <div key={ex._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
                      <p className="text-xs text-slate-500">{ex.courseTitle} · {ex.batchName}</p>
                      <h3 className="font-display font-bold text-lg">{ex.title}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{ex.description}</p>
                      <div className="text-xs font-mono text-slate-500 space-y-1">
                        <p>Date: {ex.examDate} ({ex.startTime} – {ex.endTime})</p>
                        <p>Duration: {ex.durationMinutes} min · Marks: {ex.totalMarks} (Pass: {ex.passingMarks})</p>
                        <p>Attempts: {ex.attemptsUsed} / {ex.maxAttempts}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!ex.activeAttempt && ex.attemptsUsed >= ex.maxAttempts}
                        onClick={() => void handleStartExam(ex)}
                        className="px-4 py-2 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-xs font-medium disabled:opacity-50"
                      >
                        {ex.activeAttempt ? 'Resume Exam' : ex.attemptsUsed >= ex.maxAttempts ? 'Attempts Completed' : 'Start Exam'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'results' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="p-4">Exam</th>
                    <th className="p-4">Course</th>
                    <th className="p-4 text-right">Marks</th>
                    <th className="p-4 text-right">Percentage</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {results.length === 0 ? (
                    <tr><td colSpan={6} className="p-8 text-center text-slate-500">No published exam results yet.</td></tr>
                  ) : (
                    results.map((r) => (
                      <tr key={r._id}>
                        <td className="p-4 font-medium">{r.examTitle}</td>
                        <td className="p-4">{r.courseTitle}</td>
                        <td className="p-4 text-right font-mono tabular-nums">{r.obtainedMarks} / {r.totalMarks}</td>
                        <td className="p-4 text-right font-mono tabular-nums">{r.percentage}%</td>
                        <td className={`p-4 font-semibold text-xs ${r.passed ? 'text-emerald-600' : 'text-red-600'}`}>
                          {r.passed ? 'PASS' : 'FAIL'}
                        </td>
                        <td className="p-4 text-xs text-slate-500">{r.teacherFeedback || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'notices' && (
            <div className="space-y-4">
              {notices.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-sm text-slate-500">
                  No notices published.
                </div>
              ) : (
                notices.map((n) => (
                  <div key={n._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
                    <p className="text-xs text-slate-500 capitalize">{n.category} · {n.publishDate}</p>
                    <h3 className="font-display font-bold text-base">{n.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{n.description}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form onSubmit={handleSaveProfile} className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="font-display font-bold text-lg">Profile & Notification Preferences</h2>
                {studentProfile?.studentCode && (
                  <p className="text-xs font-mono text-slate-500">Student ID: {studentProfile.studentCode}</p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Full Name</label>
                    <input type="text" required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Phone</label>
                    <input type="tel" required value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Education Level</label>
                    <input type="text" value={profileForm.educationLevel} onChange={(e) => setProfileForm({ ...profileForm, educationLevel: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Target Country</label>
                    <input type="text" value={profileForm.targetCountry} onChange={(e) => setProfileForm({ ...profileForm, targetCountry: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Address</label>
                  <input type="text" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={profileForm.smsConsent} onChange={(e) => setProfileForm({ ...profileForm, smsConsent: e.target.checked })} />
                  <span>Receive automated class attendance and installment SMS alerts</span>
                </label>
                {profileMsg && <p className="text-xs text-emerald-600">{profileMsg}</p>}
                <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-sm font-medium whitespace-nowrap">
                  Save Profile
                </button>
              </form>

              <form onSubmit={handleChangePassword} className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="font-display font-bold text-lg">Change Portal Password</h2>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Current Password</label>
                  <PasswordInput
                    required
                    autoComplete="current-password"
                    value={passwordForm.currentPassword}
                    onChange={(v) => setPasswordForm({ ...passwordForm, currentPassword: v })}
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">New Password (min 8 characters)</label>
                  <PasswordInput
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={passwordForm.newPassword}
                    onChange={(v) => setPasswordForm({ ...passwordForm, newPassword: v })}
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Confirm New Password</label>
                  <PasswordInput
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={passwordForm.confirmNewPassword}
                    onChange={(v) => setPasswordForm({ ...passwordForm, confirmNewPassword: v })}
                  />
                </div>
                {passwordMsg && (
                  <p className={`text-xs ${passwordMsg.type === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {passwordMsg.text}
                  </p>
                )}
                <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-sm font-medium whitespace-nowrap">
                  Update Password
                </button>
              </form>
            </div>
          )}
        </>
      )}

      {receiptId && <ReceiptModal paymentId={receiptId} onClose={() => setReceiptId(null)} />}
    </DashboardShell>
  );
}
