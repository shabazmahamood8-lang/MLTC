import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { PasswordInput } from '../AuthPages';

export function AdminCMSModule({ mode }: { mode: 'cms' | 'settings' }) {
  const [settings, setSettings] = useState<any>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiRequest<{ settings: any }>('/api/admin/settings').then((r) => setSettings(r.settings));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const res = await apiRequest<{ settings: any }>('/api/admin/settings', { method: 'PUT', json: settings });
    setSettings(res.settings);
    setMsg('Saved successfully.');
  }

  if (!settings) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;

  return (
    <form onSubmit={save} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
      <h2 className="font-display font-bold text-base">
        {mode === 'cms' ? 'Website Content Management System (CMS)' : 'Payment & Installment Rules'}
      </h2>

      {mode === 'cms' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div><label className="block text-xs text-slate-500 mb-1">Institute Name</label><input type="text" value={settings.instituteName} onChange={(e) => setSettings({ ...settings, instituteName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Tagline</label><input type="text" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div className="sm:col-span-2"><label className="block text-xs text-slate-500 mb-1">Navbar Logo URL</label><input type="text" value={settings.logoUrl || ''} onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono text-xs" /></div>
          <div className="sm:col-span-2"><label className="block text-xs text-slate-500 mb-1">Hero Title</label><input type="text" value={settings.heroTitle} onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div className="sm:col-span-2"><label className="block text-xs text-slate-500 mb-1">Hero Subtitle</label><textarea rows={2} value={settings.heroSubtitle} onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Phone</label><input type="text" value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Contact Email</label><input type="email" value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div className="sm:col-span-2"><label className="block text-xs text-slate-500 mb-1">Chittagong Address</label><input type="text" value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Google Maps URL</label><input type="text" value={settings.googleMapsUrl} onChange={(e) => setSettings({ ...settings, googleMapsUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Facebook URL</label><input type="text" value={settings.facebookUrl} onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">SEO Title</label><input type="text" value={settings.seoTitle} onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Footer Text</label><input type="text" value={settings.footerText} onChange={(e) => setSettings({ ...settings, footerText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div><label className="block text-xs text-slate-500 mb-1">Min Initial Payment (BDT &ge; 10,000)</label><input type="number" min={10000} value={settings.minInitialPayment} onChange={(e) => setSettings({ ...settings, minInitialPayment: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Min Installment (BDT &ge; 5,000)</label><input type="number" min={5000} value={settings.minInstallmentAmount} onChange={(e) => setSettings({ ...settings, minInstallmentAmount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Default Installments</label><input type="number" min={1} value={settings.defaultInstallmentCount} onChange={(e) => setSettings({ ...settings, defaultInstallmentCount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Grace Period (Days)</label><input type="number" min={0} value={settings.gracePeriodDays} onChange={(e) => setSettings({ ...settings, gracePeriodDays: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Late Fee (BDT)</label><input type="number" min={0} value={settings.lateFeeAmount} onChange={(e) => setSettings({ ...settings, lateFeeAmount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
          <div><label className="block text-xs text-slate-500 mb-1">Bangla QR Merchant Account</label><input type="text" value={settings.banglaQrMerchantNumber} onChange={(e) => setSettings({ ...settings, banglaQrMerchantNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
        </div>
      )}

      {msg && <p className="text-xs text-emerald-600">{msg}</p>}
      <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-900 text-white text-xs font-medium">Save Configuration</button>
    </form>
  );
}

export function AdminContactMessagesModule() {
  const [messages, setMessages] = useState<any[]>([]);
  const load = () => apiRequest<{ messages: any[] }>('/api/admin/contact-messages').then((r) => setMessages(r.messages));
  useEffect(() => { void load(); }, []);
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
      {messages.length === 0 ? <p className="p-6 text-sm text-slate-500">No contact inquiries yet.</p> : messages.map((m) => (
        <div key={m._id} className="p-4 space-y-1 text-sm">
          <div className="flex justify-between">
            <p className="font-semibold">{m.subject} — {m.name} ({m.email})</p>
            <select value={m.status} onChange={async (e) => { await apiRequest(`/api/admin/contact-messages/${m._id}`, { method: 'PATCH', json: { status: e.target.value } }); void load(); }} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
              <option value="new">New</option><option value="read">Read</option><option value="replied">Replied</option><option value="archived">Archived</option>
            </select>
          </div>
          <p className="text-xs font-mono text-slate-500">{m.phone}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">{m.message}</p>
        </div>
      ))}
    </div>
  );
}

export function AdminSmsModule() {
  const [logs, setLogs] = useState<any[]>([]);
  const load = () => apiRequest<{ logs: any[] }>('/api/attendance/sms-logs').then((r) => setLogs(r.logs));
  useEffect(() => { void load(); }, []);
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
          <tr><th className="p-3">Recipient</th><th className="p-3">Event</th><th className="p-3">Message</th><th className="p-3">Status</th><th className="p-3">Provider Response</th><th className="p-3 text-right">Action</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {logs.length === 0 ? <tr><td colSpan={6} className="p-6 text-center text-slate-500">No SMS notifications queued yet.</td></tr> : logs.map((l) => (
            <tr key={l._id}>
              <td className="p-3"><p className="font-medium">{l.recipientName}</p><p className="text-xs font-mono text-slate-500">{l.phone}</p></td>
              <td className="p-3 text-xs">{l.eventType}</td>
              <td className="p-3 text-xs max-w-xs">{l.message}</td>
              <td className="p-3 uppercase text-xs font-semibold">{l.status}</td>
              <td className="p-3 text-xs text-slate-500 max-w-xs">{l.providerResponse || '—'}</td>
              <td className="p-3 text-right">
                {l.status !== 'sent' && <button type="button" onClick={async () => { await apiRequest(`/api/attendance/sms-logs/${l._id}/retry`, { method: 'POST' }); void load(); }} className="text-xs text-blue-700 hover:underline">Retry</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminEmailLogsModule() {
  const [logs, setLogs] = useState<any[]>([]);
  useEffect(() => { apiRequest<{ logs: any[] }>('/api/admin/email-logs').then((r) => setLogs(r.logs)); }, []);
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
          <tr><th className="p-3">Recipient</th><th className="p-3">Subject</th><th className="p-3">Status</th><th className="p-3">Details / Action Link</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {logs.length === 0 ? <tr><td colSpan={4} className="p-6 text-center text-slate-500">No email logs yet.</td></tr> : logs.map((l) => (
            <tr key={l._id}>
              <td className="p-3 text-xs">{l.recipientEmail}</td>
              <td className="p-3 text-xs font-medium">{l.subject}</td>
              <td className="p-3 uppercase text-xs font-semibold">{l.status}</td>
              <td className="p-3 text-xs text-slate-500 break-all">{l.actionUrl || l.providerResponse}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminReportsModule() {
  const [type, setType] = useState('payments');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    const params = new URLSearchParams({ type });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    apiRequest<{ rows: Record<string, unknown>[] }>(`/api/admin/reports?${params.toString()}`).then((r) => setRows(r.rows));
  }, [type, from, to]);

  function downloadCsv() {
    if (rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mltc_${type}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const headers = rows[0] ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
          <option value="payments">Payment &amp; Revenue Report</option>
          <option value="outstanding">Outstanding Balances Report</option>
          <option value="enrollments">Course Enrollment Report</option>
          <option value="attendance">Attendance Report</option>
          <option value="exams">Exam Performance Report</option>
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono" />
        <button type="button" onClick={downloadCsv} disabled={rows.length === 0} className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium disabled:opacity-50">
          Export CSV
        </button>
        <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
          Print Report
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No records match the selected report criteria.</p>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>{headers.map((h) => <th key={h} className="p-3">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((r, idx) => (
                <tr key={idx}>{headers.map((h) => <td key={h} className="p-3 font-mono">{String(r[h] ?? '')}</td>)}</tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminUsersModule() {
  const [users, setUsers] = useState<any[]>([]);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', role: 'admin' });
  const [msg, setMsg] = useState('');
  const [resetTarget, setResetTarget] = useState<{ id: string; email: string } | null>(null);
  const [resetPw, setResetPw] = useState('');

  const load = () => apiRequest<{ users: any[] }>('/api/admin/users').then((r) => setUsers(r.users));
  useEffect(() => { void load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    try {
      await apiRequest('/api/admin/users', { method: 'POST', json: form });
      setForm({ fullName: '', email: '', phone: '', password: '', role: 'admin' });
      setMsg('Staff account created.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to create user.');
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setMsg('');
    try {
      await apiRequest(`/api/admin/users/${resetTarget.id}`, { method: 'PATCH', json: { newPassword: resetPw } });
      setMsg(`Password updated for ${resetTarget.email}.`);
      setResetTarget(null);
      setResetPw('');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to reset password.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-base">Create Staff User (Super Admin Only)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="tel" required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <PasswordInput required minLength={8} placeholder="Password (min 8)" value={form.password} onChange={(v) => setForm({ ...form, password: v })} className="py-2" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="admin">Admin</option><option value="accountant">Accountant</option><option value="mentor">Mentor</option>
          </select>
        </div>
        {msg && <p className="text-xs text-blue-700 dark:text-blue-400">{msg}</p>}
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">Create Staff Account</button>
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

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        {users.map((u) => (
          <div key={u._id} className="p-4 flex justify-between items-center text-sm gap-4">
            <div><p className="font-semibold">{u.fullName} <span className="text-xs font-mono text-slate-400">({u.role})</span></p><p className="text-xs text-slate-500">{u.email}</p></div>
            <div className="flex items-center gap-3 shrink-0">
              <button type="button" onClick={() => { setResetTarget({ id: u._id, email: u.email }); setResetPw(''); }} className="text-xs text-amber-700 dark:text-amber-400 hover:underline">
                Reset Password
              </button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/users/${u._id}`, { method: 'PATCH', json: { isActive: !u.isActive } }); void load(); }} className="text-xs text-red-600 hover:underline">
                {u.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminAuditLogsModule() {
  const [logs, setLogs] = useState<any[]>([]);
  useEffect(() => { apiRequest<{ logs: any[] }>('/api/admin/audit-logs').then((r) => setLogs(r.logs)); }, []);
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
      <table className="w-full text-xs text-left">
        <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
          <tr><th className="p-3">Time</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Summary</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {logs.map((l) => (
            <tr key={l._id}>
              <td className="p-3 font-mono whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
              <td className="p-3">{l.actorName} ({l.actorRole})</td>
              <td className="p-3 font-mono">{l.action}</td>
              <td className="p-3">{l.summary}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
