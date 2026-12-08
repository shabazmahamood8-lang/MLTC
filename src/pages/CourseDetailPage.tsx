import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, AlertCircle } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { apiRequest, formatBDT } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface CourseDetailResponse {
  course: {
    _id: string;
    title: string;
    slug: string;
    categoryName: string;
    shortDescription: string;
    description: string;
    thumbnailUrl?: string;
    fee: number;
    minInitialPayment: number;
    installmentAmount: number;
    installmentCount: number;
    duration: string;
    classSchedule: string;
    classType: string;
    syllabus: { module: string; topics: string[] }[];
    learningOutcomes: string[];
    enrollmentInstructions: string;
    availableSeats: number;
  };
  mentor: {
    _id: string;
    fullName: string;
    designation: string;
    specialization: string;
    experience: string;
    biography: string;
  } | null;
  batches: {
    _id: string;
    name: string;
    code: string;
    schedule: string;
    startDate: string;
    maxSeats: number;
    enrolledCount: number;
  }[];
  paymentRules: {
    minInitialPayment: number;
    minInstallmentAmount: number;
    installmentCount: number;
  };
}

export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [detail, setDetail] = useState<CourseDetailResponse | null>(null);
  const [settings, setSettings] = useState<{ banglaQrImageUrl?: string; banglaQrMerchantName?: string; banglaQrMerchantNumber?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Enrollment form state
  const [showEnrollPanel, setShowEnrollPanel] = useState(searchParams.get('enroll') === '1');
  const [batchId, setBatchId] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentPlan, setPaymentPlan] = useState<'installment' | 'full'>('installment');
  const [paymentMethod, setPaymentMethod] = useState<'bangla_qr' | 'sslcommerz' | 'bkash'>('bangla_qr');
  const [initialAmount, setInitialAmount] = useState(10000);
  const [qrReference, setQrReference] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([
      apiRequest<CourseDetailResponse>(`/api/public/courses/${slug}`),
      apiRequest<{ settings: typeof settings }>('/api/public/home'),
    ])
      .then(([courseRes, homeRes]) => {
        setDetail(courseRes);
        setSettings(homeRes.settings);
        if (courseRes.batches.length > 0) {
          const openBatch = courseRes.batches.find((b) => b.maxSeats - b.enrolledCount > 0) || courseRes.batches[0];
          setBatchId(openBatch._id);
        }
        setInitialAmount(Math.min(courseRes.course.fee, courseRes.paymentRules.minInitialPayment));
      })
      .catch((err) => setError(err.message || 'Course not found.'))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (user?.phone && !phone) setPhone(user.phone);
  }, [user, phone]);

  async function handleEnrollSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setSubmitResult(null);
    setSubmitting(true);

    try {
      const amount = paymentPlan === 'full' ? detail.course.fee : Number(initialAmount);
      if (paymentPlan === 'installment' && amount < detail.paymentRules.minInitialPayment) {
        setSubmitResult({
          type: 'err',
          text: `Initial payment cannot be less than BDT ${detail.paymentRules.minInitialPayment.toLocaleString()}.`,
        });
        setSubmitting(false);
        return;
      }

      const res = await apiRequest<{ message?: string; gatewayUrl?: string }>('/api/enrollments', {
        method: 'POST',
        json: {
          courseId: detail.course._id,
          batchId,
          phone,
          address,
          paymentPlan,
          paymentMethod,
          initialAmount: amount,
          qrReference,
          proofNote,
        },
      });

      if (res.gatewayUrl) {
        window.location.href = res.gatewayUrl;
        return;
      }
      setSubmitResult({
        type: 'ok',
        text: res.message || 'Enrollment request submitted! Redirecting to your dashboard...',
      });
      setTimeout(() => navigate('/student'), 1500);
    } catch (err) {
      setSubmitResult({
        type: 'err',
        text: err instanceof Error ? err.message : 'Enrollment submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        {loading && <div className="h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />}
        {error && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
            <p className="text-red-600 dark:text-red-400 font-medium">{error}</p>
            <Link to="/courses" className="text-sm text-blue-900 dark:text-blue-400 hover:underline">
              Back to Course Catalog
            </Link>
          </div>
        )}

        {!loading && detail && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                  <span>{detail.course.categoryName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{detail.course.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{detail.course.classType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{detail.course.availableSeats} seats available</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                  {detail.course.title}
                </h1>
                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {detail.course.description}
                </p>
              </div>

              {detail.course.thumbnailUrl && (
                <div className="aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                  <img
                    src={detail.course.thumbnailUrl}
                    alt={detail.course.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Learning Outcomes */}
              {detail.course.learningOutcomes.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Learning Outcomes</h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                    {detail.course.learningOutcomes.map((o, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Course Syllabus */}
              {detail.course.syllabus.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Course Syllabus</h2>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {detail.course.syllabus.map((mod, idx) => (
                      <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                          0{idx + 1}. {mod.module}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{mod.topics.join(' · ')}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mentor Card */}
              {detail.mentor && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
                  <p className="text-xs text-slate-500">Assigned Course Mentor</p>
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">{detail.mentor.fullName}</h2>
                  <p className="text-xs text-blue-900 dark:text-blue-400">
                    {detail.mentor.designation} · {detail.mentor.specialization} · {detail.mentor.experience}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{detail.mentor.biography}</p>
                </div>
              )}
            </div>

            {/* Right Sidebar: Tuition, Installment Options & Enroll Now Form */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 sticky top-24">
                <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <p className="text-xs text-slate-500">Total Program Fee</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
                      {formatBDT(detail.course.fee)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    <p>Schedule: {detail.course.classSchedule}</p>
                    <p>Min Down Payment: <span className="font-mono">{formatBDT(detail.paymentRules.minInitialPayment)}</span></p>
                  </div>
                </div>

                {detail.course.enrollmentInstructions && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {detail.course.enrollmentInstructions}
                  </p>
                )}

                {!showEnrollPanel ? (
                  <button
                    type="button"
                    onClick={() => setShowEnrollPanel(true)}
                    disabled={detail.batches.length === 0}
                    className="w-full py-3 px-4 rounded-lg bg-blue-900 text-white dark:bg-blue-600 hover:bg-blue-800 font-medium text-sm disabled:opacity-50"
                  >
                    {detail.batches.length === 0 ? 'No Open Batches Available' : 'Enroll Now'}
                  </button>
                ) : !user ? (
                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3 text-sm">
                    <p className="font-medium text-slate-900 dark:text-white">Sign in required to enroll</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Create an account and verify your email address to enroll in {detail.course.title}.
                    </p>
                    <div className="flex gap-2">
                      <Link to="/login" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">
                        Login
                      </Link>
                      <Link to="/register" className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
                        Create Account
                      </Link>
                    </div>
                  </div>
                ) : !user.emailVerified ? (
                  <div className="p-4 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 space-y-2 text-sm text-amber-900 dark:text-amber-200">
                    <div className="flex items-center gap-2 font-semibold">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Email Verification Mandatory</span>
                    </div>
                    <p className="text-xs">
                      Your email ({user.email}) is not verified yet. Unverified accounts cannot enroll. Please verify from your Student Dashboard or click the verification link sent during registration.
                    </p>
                    <Link to="/student" className="inline-block text-xs font-medium underline">
                      Go to Student Portal to Resend Verification
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleEnrollSubmit} className="space-y-4 text-sm">
                    <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                      <div>
                        <p className="text-slate-500">Student</p>
                        <p className="font-medium text-slate-900 dark:text-white">{user.fullName}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Verified Email</p>
                        <p className="font-medium text-slate-900 dark:text-white truncate">{user.email}</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Preferred Batch
                      </label>
                      <select
                        required
                        value={batchId}
                        onChange={(e) => setBatchId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      >
                        {detail.batches.map((b) => {
                          const left = Math.max(0, b.maxSeats - b.enrolledCount);
                          return (
                            <option key={b._id} value={b._id} disabled={left === 0}>
                              {b.name} ({b.schedule}) — {left} seats left
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Phone</label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Address</label>
                        <input
                          type="text"
                          required
                          placeholder="Chittagong address"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Payment Plan</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentPlan('installment')}
                          className={`py-2 px-3 rounded-lg border text-xs font-medium ${
                            paymentPlan === 'installment'
                              ? 'border-blue-900 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:border-blue-400 dark:text-blue-200'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          Installment Plan
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentPlan('full')}
                          className={`py-2 px-3 rounded-lg border text-xs font-medium ${
                            paymentPlan === 'full'
                              ? 'border-blue-900 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:border-blue-400 dark:text-blue-200'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          Full Payment ({formatBDT(detail.course.fee)})
                        </button>
                      </div>
                    </div>

                    {paymentPlan === 'installment' && (
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Initial Down Payment (Min {formatBDT(detail.paymentRules.minInitialPayment)})
                        </label>
                        <input
                          type="number"
                          required
                          min={detail.paymentRules.minInitialPayment}
                          max={detail.course.fee}
                          value={initialAmount}
                          onChange={(e) => setInitialAmount(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono tabular-nums"
                        />
                        <p className="text-xs text-slate-500 mt-1">
                          Remaining balance after down payment:{' '}
                          <span className="font-mono font-semibold">
                            {formatBDT(Math.max(0, detail.course.fee - Number(initialAmount || 0)))}
                          </span>{' '}
                          (Min {formatBDT(detail.paymentRules.minInstallmentAmount)} per installment)
                        </p>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Payment Method</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      >
                        <option value="bangla_qr">Bangla QR (Manual Verification)</option>
                        <option value="sslcommerz">SSLCommerz Online Gateway</option>
                        <option value="bkash">bKash Tokenized Checkout</option>
                      </select>
                    </div>

                    {paymentMethod === 'bangla_qr' && (
                      <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
                        <div className="flex items-center gap-4">
                          <img
                            src={settings?.banglaQrImageUrl || '/src/assets/images/bangla_qr_stand_1796757814136.jpg'}
                            alt="Bangla QR Code"
                            referrerPolicy="no-referrer"
                            className="w-24 h-24 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                          />
                          <div className="text-xs space-y-1">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {settings?.banglaQrMerchantName || 'Mission Language Training Center'}
                            </p>
                            <p className="text-slate-500">{settings?.banglaQrMerchantNumber}</p>
                            <p className="text-slate-500">Scan via any Bangla QR app, pay, then enter your Transaction Reference below.</p>
                          </div>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="Bangla QR Transaction Reference ID"
                          value={qrReference}
                          onChange={(e) => setQrReference(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                        />
                        <input
                          type="text"
                          placeholder="Payment proof note / sender last 4 digits (optional)"
                          value={proofNote}
                          onChange={(e) => setProofNote(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        />
                      </div>
                    )}

                    {submitResult && (
                      <div
                        className={`p-3 rounded-lg text-xs ${
                          submitResult.type === 'ok'
                            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                        }`}
                      >
                        {submitResult.text}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 px-4 rounded-lg bg-blue-900 text-white dark:bg-blue-600 hover:bg-blue-800 font-medium text-sm disabled:opacity-50"
                    >
                      {submitting
                        ? 'Processing Enrollment...'
                        : `Complete Enrollment (${formatBDT(paymentPlan === 'full' ? detail.course.fee : initialAmount)})`}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
