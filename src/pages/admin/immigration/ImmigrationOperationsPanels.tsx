import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageSquarePlus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import {
  ConfirmDeleteDialog,
  FeedbackBanner,
  ImageUploadField,
  INQUIRY_STATUS_OPTIONS,
  statusColorClass,
} from './SharedControls';

export function ConsultationSettingsPanel() {
  const [settings, setSettings] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiRequest<{ settings: any }>('/api/admin/immigration/settings').then((r) => setSettings(r.settings));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ settings: any }>('/api/admin/immigration/settings', {
        method: 'PUT',
        json: {
          consultationTitle: settings.consultationTitle,
          consultationDescription: settings.consultationDescription,
          consultationWhatsappNumber: settings.consultationWhatsappNumber,
          consultationPhone: settings.consultationPhone,
          consultationEmail: settings.consultationEmail,
          consultationAddress: settings.consultationAddress,
          consultationCtaText: settings.consultationCtaText,
          consultationCtaUrl: settings.consultationCtaUrl,
          consultationVisible: Boolean(settings.consultationVisible),
        },
      });
      setSettings(res.settings);
      setFeedback({ type: 'ok', text: 'Consultation section updated.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save consultation settings.' });
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;

  return (
    <form onSubmit={save} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Consultation Section Management</h3>
          <p className="text-slate-500">Controls contact details, CTA label, and visibility for the Global Immigration consultation section.</p>
        </div>
        <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
          <input type="checkbox" checked={Boolean(settings.consultationVisible)} onChange={(e) => setSettings({ ...settings, consultationVisible: e.target.checked })} />
          <span>Show Consultation Section</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2"><label className="block font-medium mb-1">Section Title</label><input type="text" required value={settings.consultationTitle} onChange={(e) => setSettings({ ...settings, consultationTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" /></div>
        <div className="sm:col-span-2"><label className="block font-medium mb-1">Description</label><textarea rows={2} required value={settings.consultationDescription} onChange={(e) => setSettings({ ...settings, consultationDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" /></div>
        <div><label className="block font-medium mb-1">WhatsApp Number</label><input type="text" required value={settings.consultationWhatsappNumber} onChange={(e) => setSettings({ ...settings, consultationWhatsappNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
        <div><label className="block font-medium mb-1">Phone Number</label><input type="text" required value={settings.consultationPhone} onChange={(e) => setSettings({ ...settings, consultationPhone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
        <div><label className="block font-medium mb-1">Consultation Email</label><input type="email" required value={settings.consultationEmail} onChange={(e) => setSettings({ ...settings, consultationEmail: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
        <div><label className="block font-medium mb-1">Campus Address</label><input type="text" required value={settings.consultationAddress} onChange={(e) => setSettings({ ...settings, consultationAddress: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
        <div><label className="block font-medium mb-1">Submit CTA Text</label><input type="text" required value={settings.consultationCtaText} onChange={(e) => setSettings({ ...settings, consultationCtaText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
        <div><label className="block font-medium mb-1">CTA Anchor / URL</label><input type="text" required value={settings.consultationCtaUrl} onChange={(e) => setSettings({ ...settings, consultationCtaUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
      </div>

      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />
      <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold disabled:opacity-60">
        {saving ? 'Saving...' : 'Save Consultation Settings'}
      </button>
    </form>
  );
}

export function StudentInquiriesPanel() {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filtersMeta, setFiltersMeta] = useState<{ countries: string[]; services: string[] }>({ countries: [], services: [] });
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [activeInquiry, setActiveInquiry] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [newNote, setNewNote] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  async function load(targetPage = page) {
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(targetPage), limit: '15' });
      if (search.trim()) q.set('search', search.trim());
      if (countryFilter) q.set('country', countryFilter);
      if (serviceFilter) q.set('service', serviceFilter);
      if (statusFilter !== 'all') q.set('status', statusFilter);
      if (typeFilter !== 'all') q.set('inquiryType', typeFilter);
      if (fromDate) q.set('from', fromDate);
      if (toDate) q.set('to', toDate);

      const res = await apiRequest<{
        inquiries: any[];
        total: number;
        page: number;
        totalPages: number;
        availableFilters: { countries: string[]; services: string[] };
      }>(`/api/admin/immigration/inquiries?${q.toString()}`);

      setInquiries(res.inquiries);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
      setFiltersMeta(res.availableFilters || { countries: [], services: [] });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(1);
  }, [countryFilter, serviceFilter, statusFilter, typeFilter, fromDate, toDate]);

  async function openDetail(id: string) {
    const res = await apiRequest<{ inquiry: any; notes: any[] }>(`/api/admin/immigration/inquiries/${id}`);
    setActiveInquiry(res.inquiry);
    setNotes(res.notes);
    setNewNote('');
    setDetailOpen(true);
  }

  async function updateStatusInline(id: string, nextStatus: string) {
    await apiRequest(`/api/admin/immigration/inquiries/${id}`, {
      method: 'PATCH',
      json: { immigrationStatus: nextStatus },
    });
    setFeedback({ type: 'ok', text: `Inquiry status updated to "${nextStatus}".` });
    await load(page);
  }

  async function saveInquiryEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeInquiry) return;
    setSavingDetail(true);
    try {
      const res = await apiRequest<{ inquiry: any }>(`/api/admin/immigration/inquiries/${activeInquiry._id}`, {
        method: 'PATCH',
        json: {
          name: activeInquiry.name,
          email: activeInquiry.email,
          phone: activeInquiry.phone,
          subject: activeInquiry.subject,
          message: activeInquiry.message,
          preferredCountry: activeInquiry.preferredCountry || '',
          preferredProgram: activeInquiry.preferredProgram || '',
          serviceInterest: activeInquiry.serviceInterest || '',
          immigrationStatus: activeInquiry.immigrationStatus,
        },
      });
      setActiveInquiry(res.inquiry);
      setFeedback({ type: 'ok', text: 'Inquiry record updated.' });
      await load(page);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to update inquiry.' });
    } finally {
      setSavingDetail(false);
    }
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!activeInquiry || newNote.trim().length < 2) return;
    const res = await apiRequest<{ note: any }>(`/api/admin/immigration/inquiries/${activeInquiry._id}/notes`, {
      method: 'POST',
      json: { note: newNote.trim() },
    });
    setNotes((prev) => [res.note, ...prev]);
    setNewNote('');
    await load(page);
  }

  async function removeNote(noteId: string) {
    if (!activeInquiry) return;
    await apiRequest(`/api/admin/immigration/inquiries/${activeInquiry._id}/notes/${noteId}`, { method: 'DELETE' });
    setNotes((prev) => prev.filter((n) => n._id !== noteId));
    await load(page);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/immigration/inquiries/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      if (activeInquiry?._id === deleteTarget._id) setDetailOpen(false);
      setFeedback({ type: 'ok', text: `Deleted inquiry from ${deleteTarget.name}.` });
      await load(1);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Student Inquiries ({total})
            </h3>
            <p className="text-xs text-slate-500">Unified student inquiry &amp; contact queue preserving all existing records.</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void load(1);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
              <input
                type="text"
                placeholder="Search name, phone, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs w-56"
              />
            </div>
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-900 text-white text-xs font-medium">Search</button>
          </form>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="all">All Inquiries</option>
            <option value="global_immigration">Global Immigration Only</option>
            <option value="general">General Contact</option>
          </select>
          <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="">All Countries</option>
            {filtersMeta.countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="">All Programs / Services</option>
            {filtersMeta.services.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="all">All Statuses</option>
            {INQUIRY_STATUS_OPTIONS.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
          <div className="flex items-center gap-1">
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-1/2 px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono text-[11px]" title="From date" />
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-1/2 px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono text-[11px]" title="To date" />
          </div>
        </div>
      </div>

      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />

      {loading ? (
        <div className="h-52 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : inquiries.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
          No student inquiries match the active filters.
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="p-3">Student</th>
                <th className="p-3">Country &amp; Program</th>
                <th className="p-3">Date</th>
                <th className="p-3">Status</th>
                <th className="p-3">Notes</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {inquiries.map((inq) => (
                <tr key={inq._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="p-3">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">{inq.name}</p>
                    <p className="text-[11px] font-mono text-slate-500">{inq.phone} · {inq.email}</p>
                  </td>
                  <td className="p-3">
                    <p className="font-medium text-slate-800 dark:text-slate-200">{inq.preferredCountry || 'General Inquiry'}</p>
                    <p className="text-[11px] text-slate-500 truncate max-w-xs">{inq.preferredProgram || inq.subject}</p>
                  </td>
                  <td className="p-3 font-mono text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                    {new Date(inq.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-3">
                    <select
                      value={inq.immigrationStatus}
                      onChange={(e) => updateStatusInline(inq._id, e.target.value)}
                      className={`px-2 py-1 rounded border text-[11px] font-medium ${statusColorClass(inq.immigrationStatus)}`}
                    >
                      {INQUIRY_STATUS_OPTIONS.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </td>
                  <td className="p-3 font-mono tabular-nums text-slate-500">{inq.notesCount || 0}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => openDetail(inq._id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                      <button type="button" onClick={() => setDeleteTarget(inq)} className="p-1.5 rounded border border-red-200 text-red-600" title="Delete inquiry">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-mono tabular-nums">Page {page} of {totalPages}</span>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page <= 1} onClick={() => load(page - 1)} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
                <button type="button" disabled={page >= totalPages} onClick={() => load(page + 1)} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}
        </div>
      )}

      {detailOpen && activeInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-3xl w-full p-6 space-y-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Student Inquiry Details</h3>
                <p className="text-[11px] font-mono text-slate-500">Submitted {new Date(activeInquiry.createdAt).toLocaleString()}</p>
              </div>
              <button type="button" onClick={() => setDetailOpen(false)}><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={saveInquiryEdit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><label className="block font-medium mb-1">Full Name</label><input type="text" required value={activeInquiry.name} onChange={(e) => setActiveInquiry({ ...activeInquiry, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div><label className="block font-medium mb-1">Email</label><input type="email" required value={activeInquiry.email} onChange={(e) => setActiveInquiry({ ...activeInquiry, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div><label className="block font-medium mb-1">Phone</label><input type="text" required value={activeInquiry.phone} onChange={(e) => setActiveInquiry({ ...activeInquiry, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
              <div>
                <label className="block font-medium mb-1">Inquiry Status</label>
                <select value={activeInquiry.immigrationStatus} onChange={(e) => setActiveInquiry({ ...activeInquiry, immigrationStatus: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  {INQUIRY_STATUS_OPTIONS.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div><label className="block font-medium mb-1">Preferred Country</label><input type="text" value={activeInquiry.preferredCountry || ''} onChange={(e) => setActiveInquiry({ ...activeInquiry, preferredCountry: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div><label className="block font-medium mb-1">Preferred Study Program</label><input type="text" value={activeInquiry.preferredProgram || ''} onChange={(e) => setActiveInquiry({ ...activeInquiry, preferredProgram: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div className="sm:col-span-2"><label className="block font-medium mb-1">Subject</label><input type="text" required value={activeInquiry.subject} onChange={(e) => setActiveInquiry({ ...activeInquiry, subject: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div className="sm:col-span-2"><label className="block font-medium mb-1">Student Message</label><textarea rows={4} required value={activeInquiry.message} onChange={(e) => setActiveInquiry({ ...activeInquiry, message: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button type="submit" disabled={savingDetail} className="px-4 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold">
                  {savingDetail ? 'Updating...' : 'Save Inquiry Changes'}
                </button>
              </div>
            </form>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3 text-xs">
              <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">Internal Staff Notes</h4>
              <form onSubmit={addNote} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add an internal follow-up note (never visible publicly)..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white dark:bg-slate-700 font-medium">
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Add Note</span>
                </button>
              </form>
              {notes.length === 0 ? (
                <p className="text-slate-500">No internal notes recorded for this inquiry yet.</p>
              ) : (
                <div className="space-y-2">
                  {notes.map((n) => (
                    <div key={n._id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-slate-800 dark:text-slate-200">{n.note}</p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {n.authorName} · {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <button type="button" onClick={() => removeNote(n._id)} className="text-red-500 hover:underline text-[11px]">Remove</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title={`Delete inquiry from ${deleteTarget?.name}?`}
        description="This permanently removes the student inquiry and its attached internal notes."
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export function WhatsAppSettingsPanel() {
  const [settings, setSettings] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiRequest<{ settings: any }>('/api/admin/immigration/settings').then((r) => setSettings(r.settings));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ settings: any }>('/api/admin/immigration/settings', {
        method: 'PUT',
        json: {
          whatsappNumber: settings.whatsappNumber,
          whatsappDefaultMessage: settings.whatsappDefaultMessage,
          whatsappVisible: Boolean(settings.whatsappVisible),
          whatsappTooltip: settings.whatsappTooltip,
          whatsappPosition: settings.whatsappPosition,
        },
      });
      setSettings(res.settings);
      window.dispatchEvent(new Event('mltc:whatsapp-updated'));
      setFeedback({ type: 'ok', text: 'Global WhatsApp settings updated across all pages.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save WhatsApp settings.' });
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;

  return (
    <form onSubmit={save} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Global WhatsApp Management</h3>
          <p className="text-slate-500">Controls the floating WhatsApp button shown on every page across the website.</p>
        </div>
        <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
          <input type="checkbox" checked={Boolean(settings.whatsappVisible)} onChange={(e) => setSettings({ ...settings, whatsappVisible: e.target.checked })} />
          <span>Enable Floating WhatsApp Button</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="block font-medium mb-1">WhatsApp Number</label><input type="text" required value={settings.whatsappNumber} onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono text-sm" /></div>
        <div>
          <label className="block font-medium mb-1">Button Position</label>
          <select value={settings.whatsappPosition || 'bottom-right'} onChange={(e) => setSettings({ ...settings, whatsappPosition: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
          </select>
        </div>
        <div className="sm:col-span-2"><label className="block font-medium mb-1">Tooltip Text</label><input type="text" required value={settings.whatsappTooltip} onChange={(e) => setSettings({ ...settings, whatsappTooltip: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" /></div>
        <div className="sm:col-span-2"><label className="block font-medium mb-1">Default Pre-filled Message</label><textarea rows={3} required value={settings.whatsappDefaultMessage} onChange={(e) => setSettings({ ...settings, whatsappDefaultMessage: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" /></div>
      </div>

      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />
      <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold disabled:opacity-60">
        {saving ? 'Saving...' : 'Save WhatsApp Settings'}
      </button>
    </form>
  );
}

export function SeoSettingsPanel() {
  const [settings, setSettings] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiRequest<{ settings: any }>('/api/admin/immigration/settings').then((r) => setSettings(r.settings));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ settings: any }>('/api/admin/immigration/settings', {
        method: 'PUT',
        json: {
          seoTitle: settings.seoTitle,
          seoDescription: settings.seoDescription,
          seoKeywords: settings.seoKeywords || '',
          ogImageUrl: settings.ogImageUrl || '',
          canonicalUrl: settings.canonicalUrl || '',
          robotsIndex: Boolean(settings.robotsIndex),
        },
      });
      setSettings(res.settings);
      setFeedback({ type: 'ok', text: 'SEO metadata saved and active on Mission Global Immigration.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save SEO settings.' });
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;

  return (
    <form onSubmit={save} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">SEO &amp; Search Indexing Settings</h3>
          <p className="text-slate-500">Manage document title, meta description, keywords, Open Graph preview image, canonical URL, and indexing.</p>
        </div>
        <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
          <input type="checkbox" checked={Boolean(settings.robotsIndex)} onChange={(e) => setSettings({ ...settings, robotsIndex: e.target.checked })} />
          <span>Allow Search Engine Indexing (index, follow)</span>
        </label>
      </div>

      <div className="space-y-4">
        <div><label className="block font-medium mb-1">SEO Title</label><input type="text" required value={settings.seoTitle} onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" /></div>
        <div><label className="block font-medium mb-1">Meta Description</label><textarea rows={2} required value={settings.seoDescription} onChange={(e) => setSettings({ ...settings, seoDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" /></div>
        <div><label className="block font-medium mb-1">Meta Keywords (comma separated)</label><input type="text" value={settings.seoKeywords || ''} onChange={(e) => setSettings({ ...settings, seoKeywords: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm" /></div>
        <div><label className="block font-medium mb-1">Canonical URL</label><input type="text" value={settings.canonicalUrl || ''} onChange={(e) => setSettings({ ...settings, canonicalUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
        <ImageUploadField label="Open Graph Social Share Image" value={settings.ogImageUrl || ''} onChange={(url) => setSettings({ ...settings, ogImageUrl: url })} />
      </div>

      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />
      <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold disabled:opacity-60">
        {saving ? 'Saving...' : 'Save SEO Settings'}
      </button>
    </form>
  );
}
