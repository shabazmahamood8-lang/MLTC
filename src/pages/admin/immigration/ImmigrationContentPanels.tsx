import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import {
  ConfirmDeleteDialog,
  FeedbackBanner,
  ICON_CHOICES,
  ImageUploadField,
  statusColorClass,
} from './SharedControls';

export type ImmigrationSubTab =
  | 'overview'
  | 'hero'
  | 'destinations'
  | 'services'
  | 'stories'
  | 'why-choose'
  | 'consultation'
  | 'inquiries'
  | 'whatsapp'
  | 'seo';

export function OverviewPanel({ onNavigate }: { onNavigate: (tab: ImmigrationSubTab) => void }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ overview: any }>('/api/admin/immigration/overview')
      .then((res) => setData(res.overview))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  if (!data) return null;

  const cards: { label: string; value: string; sub: string; tab: ImmigrationSubTab }[] = [
    {
      label: 'Study Destinations',
      value: `${data.destinations.published} / ${data.destinations.total}`,
      sub: 'Published / Total Countries',
      tab: 'destinations',
    },
    {
      label: 'Immigration Services',
      value: `${data.services.published} / ${data.services.total}`,
      sub: 'Published / Total Services',
      tab: 'services',
    },
    {
      label: 'World Success Stories',
      value: `${data.stories.published} / ${data.stories.total}`,
      sub: 'Published / Total Entries',
      tab: 'stories',
    },
    {
      label: 'Why Choose Pillars',
      value: `${data.whyChoose.published} / ${data.whyChoose.total}`,
      sub: 'Published / Total Reasons',
      tab: 'why-choose',
    },
    {
      label: 'Student Inquiries',
      value: String(data.inquiries.total),
      sub: `${data.inquiries.globalImmigration} Immigration · Unified Queue`,
      tab: 'inquiries',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onNavigate(c.tab)}
            className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-900/50 dark:hover:border-amber-400/50 transition-colors space-y-1.5"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{c.label}</p>
            <p className="font-mono font-bold text-2xl text-slate-900 dark:text-white tabular-nums">{c.value}</p>
            <p className="text-[11px] text-slate-500">{c.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Student Inquiry Pipeline
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('inquiries')}
              className="text-xs font-semibold text-blue-900 dark:text-amber-400 hover:underline"
            >
              Manage Inquiries
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(data.inquiries.byStatus || {}).map(([st, count]) => (
              <div
                key={st}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60"
              >
                <p className="text-[11px] text-slate-500 truncate">{st}</p>
                <p className="font-mono font-bold text-lg text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {String(count)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            Live Module Visibility &amp; Status
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-300">Hero Banner</span>
              <span className={`px-2 py-0.5 rounded border font-medium ${data.heroVisible ? statusColorClass('published') : statusColorClass('draft')}`}>
                {data.heroVisible ? 'Visible' : 'Hidden'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-300">Consultation Section</span>
              <span className={`px-2 py-0.5 rounded border font-medium ${data.consultationVisible ? statusColorClass('published') : statusColorClass('draft')}`}>
                {data.consultationVisible ? 'Visible' : 'Hidden'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-300">Global Floating WhatsApp</span>
              <span className={`px-2 py-0.5 rounded border font-medium ${data.whatsappVisible ? statusColorClass('published') : statusColorClass('draft')}`}>
                {data.whatsappVisible ? 'Visible' : 'Hidden'}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-500">Settings Last Updated</span>
              <span className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                {data.settingsLastUpdatedAt ? new Date(data.settingsLastUpdatedAt).toLocaleString() : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroManagementPanel() {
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
          heroTitle: settings.heroTitle,
          heroSubtitle: settings.heroSubtitle,
          heroDescription: settings.heroDescription,
          heroImageUrl: settings.heroImageUrl,
          heroPrimaryCtaText: settings.heroPrimaryCtaText,
          heroPrimaryCtaUrl: settings.heroPrimaryCtaUrl,
          heroSecondaryCtaText: settings.heroSecondaryCtaText,
          heroSecondaryCtaUrl: settings.heroSecondaryCtaUrl,
          heroVisible: Boolean(settings.heroVisible),
        },
      });
      setSettings(res.settings);
      setFeedback({ type: 'ok', text: 'Hero section saved and published to live page.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save hero settings.' });
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;

  return (
    <form onSubmit={save} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Hero Section Management</h3>
          <p className="text-xs text-slate-500">
            Last updated: <span className="font-mono tabular-nums">{settings.updatedAt ? new Date(settings.updatedAt).toLocaleString() : '—'}</span>
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(settings.heroVisible)}
            onChange={(e) => setSettings({ ...settings, heroVisible: e.target.checked })}
            className="rounded border-slate-300"
          />
          <span>Show Hero Section Publicly</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="sm:col-span-2 space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Hero Title</label>
          <input
            type="text"
            required
            value={settings.heroTitle}
            onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Subtitle</label>
          <input
            type="text"
            required
            value={settings.heroSubtitle}
            onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Description</label>
          <textarea
            rows={3}
            required
            value={settings.heroDescription}
            onChange={(e) => setSettings({ ...settings, heroDescription: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <ImageUploadField
            label="Background & Showcase Image"
            value={settings.heroImageUrl || ''}
            onChange={(url) => setSettings({ ...settings, heroImageUrl: url })}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Primary CTA Text</label>
          <input
            type="text"
            required
            value={settings.heroPrimaryCtaText}
            onChange={(e) => setSettings({ ...settings, heroPrimaryCtaText: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Primary CTA URL</label>
          <input
            type="text"
            required
            value={settings.heroPrimaryCtaUrl}
            onChange={(e) => setSettings({ ...settings, heroPrimaryCtaUrl: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Secondary CTA Text</label>
          <input
            type="text"
            required
            value={settings.heroSecondaryCtaText}
            onChange={(e) => setSettings({ ...settings, heroSecondaryCtaText: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Secondary CTA URL</label>
          <input
            type="text"
            required
            value={settings.heroSecondaryCtaUrl}
            onChange={(e) => setSettings({ ...settings, heroSecondaryCtaUrl: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono"
          />
        </div>
      </div>

      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />
      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 dark:bg-amber-500 dark:text-slate-950 text-white text-xs font-semibold disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Save Hero Settings'}
      </button>
    </form>
  );
}

const emptyDestForm = {
  countryName: '',
  slug: '',
  headline: '',
  imageUrl: '',
  flagUrl: '',
  summary: '',
  degreeFocus: "Bachelor's & Master's Programs",
  languageFocus: '',
  studyOpportunitiesText: '',
  requirementsText: '',
  benefitsText: '',
  topics: [{ title: '', description: '' }],
  ctaText: 'Explore Destination',
  ctaUrl: '#destination-guide',
  displayOrder: 1,
  status: 'published' as 'published' | 'draft',
};

export function StudyDestinationsPanel() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyDestForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function load() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (statusFilter !== 'all') q.set('status', statusFilter);
      const res = await apiRequest<{ destinations: any[] }>(`/api/admin/immigration/destinations?${q.toString()}`);
      setItems(res.destinations);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [statusFilter]);

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyDestForm, displayOrder: items.length + 1 });
    setModalOpen(true);
  }

  function openEdit(d: any) {
    setEditingId(d._id);
    setForm({
      countryName: d.countryName || '',
      slug: d.slug || '',
      headline: d.headline || '',
      imageUrl: d.imageUrl || '',
      flagUrl: d.flagUrl || '',
      summary: d.summary || '',
      degreeFocus: d.degreeFocus || '',
      languageFocus: d.languageFocus || '',
      studyOpportunitiesText: (d.studyOpportunities || []).join('\n'),
      requirementsText: (d.requirements || []).join('\n'),
      benefitsText: (d.benefits || []).join('\n'),
      topics: d.topics?.length ? d.topics : [{ title: '', description: '' }],
      ctaText: d.ctaText || 'Explore Destination',
      ctaUrl: d.ctaUrl || '#destination-guide',
      displayOrder: Number(d.displayOrder || 1),
      status: d.status || 'published',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const payload = {
      countryName: form.countryName.trim(),
      slug: form.slug.trim() || undefined,
      headline: form.headline.trim(),
      imageUrl: form.imageUrl.trim(),
      flagUrl: form.flagUrl.trim(),
      summary: form.summary.trim(),
      degreeFocus: form.degreeFocus.trim(),
      languageFocus: form.languageFocus.trim(),
      studyOpportunities: form.studyOpportunitiesText.split('\n').map((s) => s.trim()).filter(Boolean),
      requirements: form.requirementsText.split('\n').map((s) => s.trim()).filter(Boolean),
      benefits: form.benefitsText.split('\n').map((s) => s.trim()).filter(Boolean),
      topics: form.topics.filter((t) => t.title.trim() && t.description.trim()),
      ctaText: form.ctaText.trim(),
      ctaUrl: form.ctaUrl.trim(),
      displayOrder: Number(form.displayOrder || 1),
      status: form.status,
    };
    try {
      if (editingId) {
        await apiRequest(`/api/admin/immigration/destinations/${editingId}`, { method: 'PATCH', json: payload });
        setFeedback({ type: 'ok', text: `Updated ${payload.countryName}.` });
      } else {
        await apiRequest('/api/admin/immigration/destinations', { method: 'POST', json: payload });
        setFeedback({ type: 'ok', text: `Added ${payload.countryName}.` });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save destination.' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(d: any) {
    const next = d.status === 'published' ? 'draft' : 'published';
    await apiRequest(`/api/admin/immigration/destinations/${d._id}`, { method: 'PATCH', json: { status: next } });
    setFeedback({ type: 'ok', text: `${d.countryName} marked as ${next}.` });
    await load();
  }

  async function moveOrder(index: number, dir: -1 | 1) {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    await apiRequest('/api/admin/immigration/destinations/reorder', {
      method: 'POST',
      json: { orderedIds: copy.map((c) => c._id) },
    });
    await load();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/immigration/destinations/${deleteTarget._id}`, { method: 'DELETE' });
      setFeedback({ type: 'ok', text: `Deleted ${deleteTarget.countryName}.` });
      setDeleteTarget(null);
      await load();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search countries..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void load();
                }
              }}
              className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft / Hidden</option>
          </select>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 dark:bg-amber-500 dark:text-slate-950 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Add Study Destination</span>
        </button>
      </div>

      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />

      {loading ? (
        <div className="h-48 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-500">No study destinations match your filter.</p>
          <button type="button" onClick={openCreate} className="px-4 py-2 rounded-lg bg-blue-900 text-white text-xs font-medium">
            Create First Destination
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Destination</th>
                <th className="p-3">Programs &amp; Language</th>
                <th className="p-3">Status</th>
                <th className="p-3">Updated</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {items.map((d, idx) => (
                <tr key={d._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="p-3 font-mono tabular-nums">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveOrder(idx, -1)} disabled={idx === 0} className="p-1 disabled:opacity-30" aria-label="Move up">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <span>{d.displayOrder}</span>
                      <button type="button" onClick={() => moveOrder(idx, 1)} disabled={idx === items.length - 1} className="p-1 disabled:opacity-30" aria-label="Move down">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <img src={d.imageUrl} alt={d.countryName} referrerPolicy="no-referrer" className="w-12 h-9 rounded object-cover border border-slate-200 dark:border-slate-700" />
                      <div>
                        <p className="font-semibold text-sm text-slate-900 dark:text-white">{d.countryName}</p>
                        <p className="text-[11px] text-slate-500">{d.headline}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <p className="text-slate-700 dark:text-slate-200">{d.degreeFocus}</p>
                    <p className="text-[11px] text-slate-500">{d.languageFocus}</p>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded border text-[11px] font-medium capitalize ${statusColorClass(d.status)}`}>
                      {d.status}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-[11px] text-slate-500 tabular-nums">
                    {d.updatedAt ? new Date(d.updatedAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" onClick={() => toggleStatus(d)} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800" title={d.status === 'published' ? 'Unpublish' : 'Publish'}>
                        {d.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button type="button" onClick={() => openEdit(d)} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800" title="Edit">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => setDeleteTarget(d)} className="p-1.5 rounded border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-3xl w-full p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {editingId ? `Edit Destination: ${form.countryName}` : 'Add Study Destination'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="block font-medium">Country Name</label>
                <input type="text" required value={form.countryName} onChange={(e) => setForm({ ...form, countryName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>
              <div className="space-y-1">
                <label className="block font-medium">Headline</label>
                <input type="text" required value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>
              <div className="space-y-1">
                <label className="block font-medium">Degree Focus</label>
                <input type="text" required value={form.degreeFocus} onChange={(e) => setForm({ ...form, degreeFocus: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>
              <div className="space-y-1">
                <label className="block font-medium">Language Focus</label>
                <input type="text" required value={form.languageFocus} onChange={(e) => setForm({ ...form, languageFocus: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>
              <div className="sm:col-span-2">
                <ImageUploadField label="Destination Campus Image" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} />
              </div>
              <div className="sm:col-span-2">
                <ImageUploadField label="Country Flag Image (Optional)" value={form.flagUrl} onChange={(url) => setForm({ ...form, flagUrl: url })} placeholder="Optional flag URL or upload" />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block font-medium">Summary Description</label>
                <textarea rows={2} required minLength={10} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>
              <div className="space-y-1">
                <label className="block font-medium">Study Opportunities (one per line)</label>
                <textarea rows={3} value={form.studyOpportunitiesText} onChange={(e) => setForm({ ...form, studyOpportunitiesText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>
              <div className="space-y-1">
                <label className="block font-medium">Requirements (one per line)</label>
                <textarea rows={3} value={form.requirementsText} onChange={(e) => setForm({ ...form, requirementsText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block font-medium">Key Benefits (one per line)</label>
                <textarea rows={2} value={form.benefitsText} onChange={(e) => setForm({ ...form, benefitsText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>

              <div className="sm:col-span-2 space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Detailed Guidance Topics</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, topics: [...form.topics, { title: '', description: '' }] })}
                    className="text-blue-800 dark:text-amber-400 font-medium hover:underline"
                  >
                    + Add Topic
                  </button>
                </div>
                {form.topics.map((topic, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                    <input
                      type="text"
                      placeholder="Topic title"
                      value={topic.title}
                      onChange={(e) => {
                        const next = [...form.topics];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm({ ...form, topics: next });
                      }}
                      className="sm:col-span-4 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      type="text"
                      placeholder="Topic guidance description"
                      value={topic.description}
                      onChange={(e) => {
                        const next = [...form.topics];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setForm({ ...form, topics: next });
                      }}
                      className="sm:col-span-7 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, topics: form.topics.filter((_, i) => i !== idx) })}
                      className="sm:col-span-1 p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                      aria-label="Remove topic"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <label className="block font-medium">CTA Button Text</label>
                <input type="text" required value={form.ctaText} onChange={(e) => setForm({ ...form, ctaText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
              </div>
              <div className="space-y-1">
                <label className="block font-medium">CTA URL / Anchor</label>
                <input type="text" required value={form.ctaUrl} onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" />
              </div>
              <div className="space-y-1">
                <label className="block font-medium">Display Order</label>
                <input type="number" min={1} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" />
              </div>
              <div className="space-y-1">
                <label className="block font-medium">Publish Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'published' | 'draft' })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value="published">Published (Visible)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 text-xs font-semibold disabled:opacity-60">
                {saving ? 'Saving...' : 'Save Destination'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.countryName || 'destination'}?`}
        description="This permanently removes this study destination and its pathway topics from the database and public page."
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

const emptyServiceForm = {
  title: '',
  shortDescription: '',
  detailedInfo: '',
  iconName: 'Compass',
  imageUrl: '',
  displayOrder: 1,
  status: 'published' as 'published' | 'draft',
};

export function ImmigrationServicesPanel() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyServiceForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await apiRequest<{ services: any[] }>('/api/admin/immigration/services');
      setItems(res.services);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyServiceForm, displayOrder: items.length + 1 });
    setModalOpen(true);
  }

  function openEdit(s: any) {
    setEditingId(s._id);
    setForm({
      title: s.title || '',
      shortDescription: s.shortDescription || '',
      detailedInfo: s.detailedInfo || '',
      iconName: s.iconName || 'Compass',
      imageUrl: s.imageUrl || '',
      displayOrder: Number(s.displayOrder || 1),
      status: s.status || 'published',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/immigration/services/${editingId}`, { method: 'PATCH', json: form });
        setFeedback({ type: 'ok', text: `Updated "${form.title}".` });
      } else {
        await apiRequest('/api/admin/immigration/services', { method: 'POST', json: form });
        setFeedback({ type: 'ok', text: `Created service "${form.title}".` });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save service.' });
    } finally {
      setSaving(false);
    }
  }

  async function moveOrder(index: number, dir: -1 | 1) {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    await apiRequest('/api/admin/immigration/services/reorder', {
      method: 'POST',
      json: { orderedIds: copy.map((c) => c._id) },
    });
    await load();
  }

  async function toggleStatus(s: any) {
    const next = s.status === 'published' ? 'draft' : 'published';
    await apiRequest(`/api/admin/immigration/services/${s._id}`, { method: 'PATCH', json: { status: next } });
    await load();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/immigration/services/${deleteTarget._id}`, { method: 'DELETE' });
      setFeedback({ type: 'ok', text: `Deleted service "${deleteTarget.title}".` });
      setDeleteTarget(null);
      await load();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div>
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Immigration Services CRUD</h3>
          <p className="text-xs text-slate-500">Manage service titles, detailed descriptions, icons/images, ordering, and publish status.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 text-xs font-semibold">
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </button>
      </div>

      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />

      {loading ? (
        <div className="h-48 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Service</th>
                <th className="p-3">Icon</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {items.map((s, idx) => (
                <tr key={s._id}>
                  <td className="p-3 font-mono tabular-nums">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveOrder(idx, -1)} disabled={idx === 0} className="p-1 disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
                      <span>{s.displayOrder}</span>
                      <button type="button" onClick={() => moveOrder(idx, 1)} disabled={idx === items.length - 1} className="p-1 disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                  <td className="p-3 max-w-md">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">{s.title}</p>
                    <p className="text-slate-500 line-clamp-2">{s.shortDescription}</p>
                  </td>
                  <td className="p-3 font-mono text-slate-500">{s.iconName}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded border font-medium capitalize ${statusColorClass(s.status)}`}>{s.status}</span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => toggleStatus(s)} className="p-1.5 rounded border border-slate-200 dark:border-slate-700" title={s.status === 'published' ? 'Unpublish' : 'Publish'}>
                        {s.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button type="button" onClick={() => openEdit(s)} className="p-1.5 rounded border border-slate-200 dark:border-slate-700"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setDeleteTarget(s)} className="p-1.5 rounded border border-red-200 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base">{editingId ? 'Edit Service' : 'Create Service'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div><label className="block font-medium mb-1">Service Title</label><input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div><label className="block font-medium mb-1">Short Description</label><textarea rows={2} required minLength={5} value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div><label className="block font-medium mb-1">Detailed Guidance Info</label><textarea rows={3} value={form.detailedInfo} onChange={(e) => setForm({ ...form, detailedInfo: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Icon</label>
                  <select value={form.iconName} onChange={(e) => setForm({ ...form, iconName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                    {ICON_CHOICES.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'published' | 'draft' })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>
              <ImageUploadField label="Service Icon / Image (Optional)" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} placeholder="Optional custom icon/image URL" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Cancel</button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 text-xs font-semibold">{saving ? 'Saving...' : 'Save Service'}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        description="This service will be permanently removed from the database and public Global Immigration page."
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

const emptyStoryForm = {
  studentName: '',
  destinationCountry: 'Germany',
  programTitle: '',
  description: '',
  testimonial: '',
  studentPhotoUrl: '',
  displayOrder: 1,
  featured: false,
  status: 'published' as 'published' | 'draft',
};

export function SuccessStoriesPanel() {
  const [settings, setSettings] = useState<any>(null);
  const [stories, setStories] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyStoryForm);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [sRes, listRes] = await Promise.all([
      apiRequest<{ settings: any }>('/api/admin/immigration/settings'),
      apiRequest<{ stories: any[] }>('/api/admin/immigration/success-stories'),
    ]);
    setSettings(sRes.settings);
    setStories(listRes.stories);
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveBanner(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ settings: any }>('/api/admin/immigration/settings', {
        method: 'PUT',
        json: {
          worldSuccessTitle: settings.worldSuccessTitle,
          worldSuccessSubtitle: settings.worldSuccessSubtitle,
          worldSuccessDescription: settings.worldSuccessDescription,
          worldSuccessImageUrl: settings.worldSuccessImageUrl,
          worldSuccessCtaText: settings.worldSuccessCtaText,
          worldSuccessCtaUrl: settings.worldSuccessCtaUrl,
          worldSuccessVisible: Boolean(settings.worldSuccessVisible),
        },
      });
      setSettings(res.settings);
      setFeedback({ type: 'ok', text: 'World Success showcase banner updated.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  }

  async function saveStory(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/immigration/success-stories/${editingId}`, { method: 'PATCH', json: form });
        setFeedback({ type: 'ok', text: 'Success story updated.' });
      } else {
        await apiRequest('/api/admin/immigration/success-stories', { method: 'POST', json: form });
        setFeedback({ type: 'ok', text: 'Success story added.' });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save story.' });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    await apiRequest(`/api/admin/immigration/success-stories/${deleteTarget._id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    setFeedback({ type: 'ok', text: 'Success story deleted.' });
    await load();
  }

  if (!settings) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;

  return (
    <div className="space-y-6">
      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />

      <form onSubmit={saveBanner} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">World Success Showcase Settings</h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={Boolean(settings.worldSuccessVisible)} onChange={(e) => setSettings({ ...settings, worldSuccessVisible: e.target.checked })} />
            <span>Show World Success Section</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div><label className="block font-medium mb-1">Section Title</label><input type="text" required value={settings.worldSuccessTitle} onChange={(e) => setSettings({ ...settings, worldSuccessTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block font-medium mb-1">Kicker / Subtitle</label><input type="text" required value={settings.worldSuccessSubtitle} onChange={(e) => setSettings({ ...settings, worldSuccessSubtitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div className="sm:col-span-2"><label className="block font-medium mb-1">Narrative Description</label><textarea rows={3} required value={settings.worldSuccessDescription} onChange={(e) => setSettings({ ...settings, worldSuccessDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div className="sm:col-span-2"><ImageUploadField label="Showcase Image" value={settings.worldSuccessImageUrl || ''} onChange={(url) => setSettings({ ...settings, worldSuccessImageUrl: url })} /></div>
          <div><label className="block font-medium mb-1">CTA Text</label><input type="text" required value={settings.worldSuccessCtaText} onChange={(e) => setSettings({ ...settings, worldSuccessCtaText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block font-medium mb-1">CTA URL</label><input type="text" required value={settings.worldSuccessCtaUrl} onChange={(e) => setSettings({ ...settings, worldSuccessCtaUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
        </div>
        <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 text-xs font-semibold">Save Showcase Banner</button>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Published Student Success Entries</h3>
            <p className="text-xs text-slate-500">Add real student testimonials and destination outcomes (only verified entries appear publicly).</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ ...emptyStoryForm, displayOrder: stories.length + 1 });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Story</span>
          </button>
        </div>

        {stories.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            No student success entries added yet. Only authentic entries you publish here will appear under World Success.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {stories.map((st) => (
              <div key={st._id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  {st.studentPhotoUrl ? (
                    <img src={st.studentPhotoUrl} alt={st.studentName} referrerPolicy="no-referrer" className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold">{st.studentName.charAt(0)}</div>
                  )}
                  <div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">{st.studentName} · <span className="text-blue-800 dark:text-amber-400">{st.destinationCountry}</span></p>
                    <p className="text-slate-500">{st.programTitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded border capitalize ${statusColorClass(st.status)}`}>{st.status}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/immigration/success-stories/${st._id}`, {
                        method: 'PATCH',
                        json: { status: st.status === 'published' ? 'draft' : 'published' },
                      });
                      await load();
                    }}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700"
                  >
                    {st.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(st._id);
                      setForm({
                        studentName: st.studentName,
                        destinationCountry: st.destinationCountry,
                        programTitle: st.programTitle,
                        description: st.description,
                        testimonial: st.testimonial || '',
                        studentPhotoUrl: st.studentPhotoUrl || '',
                        displayOrder: Number(st.displayOrder || 1),
                        featured: Boolean(st.featured),
                        status: st.status,
                      });
                      setModalOpen(true);
                    }}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(st)} className="p-1.5 rounded border border-red-200 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form onSubmit={saveStory} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base">{editingId ? 'Edit Success Story' : 'Add Success Story'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block font-medium mb-1">Student Name</label><input type="text" required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
                <div><label className="block font-medium mb-1">Destination Country</label><input type="text" required value={form.destinationCountry} onChange={(e) => setForm({ ...form, destinationCountry: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              </div>
              <div><label className="block font-medium mb-1">Program / Outcome</label><input type="text" required value={form.programTitle} onChange={(e) => setForm({ ...form, programTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div><label className="block font-medium mb-1">Success Description</label><textarea rows={2} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <div><label className="block font-medium mb-1">Student Testimonial</label><textarea rows={2} value={form.testimonial} onChange={(e) => setForm({ ...form, testimonial: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
              <ImageUploadField label="Student Photo" value={form.studentPhotoUrl} onChange={(url) => setForm({ ...form, studentPhotoUrl: url })} placeholder="Optional student photo" />
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block font-medium mb-1">Display Order</label><input type="number" min={1} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono" /></div>
                <div>
                  <label className="block font-medium mb-1">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'published' | 'draft' })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Cancel</button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 text-xs font-semibold">Save Story</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title={`Delete story for ${deleteTarget?.studentName}?`}
        description="This entry will be permanently removed."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

const emptyWhyForm = { title: '', description: '', iconName: 'CheckCircle2', displayOrder: 1, status: 'published' as 'published' | 'draft' };

export function WhyChoosePanel() {
  const [settings, setSettings] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyWhyForm);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function load() {
    const [sRes, listRes] = await Promise.all([
      apiRequest<{ settings: any }>('/api/admin/immigration/settings'),
      apiRequest<{ items: any[] }>('/api/admin/immigration/why-choose'),
    ]);
    setSettings(sRes.settings);
    setItems(listRes.items);
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveHeader(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const res = await apiRequest<{ settings: any }>('/api/admin/immigration/settings', {
      method: 'PUT',
      json: {
        whyChooseTitle: settings.whyChooseTitle,
        whyChooseSubtitle: settings.whyChooseSubtitle,
        whyChooseVisible: Boolean(settings.whyChooseVisible),
      },
    });
    setSettings(res.settings);
    setFeedback({ type: 'ok', text: 'Why Choose section header updated.' });
  }

  async function saveItem(e: React.FormEvent) {
    e.preventDefault();
    if (editingId) {
      await apiRequest(`/api/admin/immigration/why-choose/${editingId}`, { method: 'PATCH', json: form });
      setFeedback({ type: 'ok', text: 'Reason updated.' });
    } else {
      await apiRequest('/api/admin/immigration/why-choose', { method: 'POST', json: form });
      setFeedback({ type: 'ok', text: 'Reason added.' });
    }
    setModalOpen(false);
    await load();
  }

  async function moveOrder(index: number, dir: -1 | 1) {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    await apiRequest('/api/admin/immigration/why-choose/reorder', {
      method: 'POST',
      json: { orderedIds: copy.map((c) => c._id) },
    });
    await load();
  }

  if (!settings) return <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;

  return (
    <div className="space-y-6">
      <FeedbackBanner feedback={feedback} onClear={() => setFeedback(null)} />

      <form onSubmit={saveHeader} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-xs">
        <div className="flex justify-between items-center">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Section Header &amp; Visibility</h3>
          <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
            <input type="checkbox" checked={Boolean(settings.whyChooseVisible)} onChange={(e) => setSettings({ ...settings, whyChooseVisible: e.target.checked })} />
            <span>Show Why Choose Section</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="block font-medium mb-1">Heading</label><input type="text" required value={settings.whyChooseTitle} onChange={(e) => setSettings({ ...settings, whyChooseTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
          <div><label className="block font-medium mb-1">Subtitle</label><input type="text" required value={settings.whyChooseSubtitle} onChange={(e) => setSettings({ ...settings, whyChooseSubtitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold">Save Section Header</button>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-display font-bold text-base">Advisory Pillars ({items.length})</h3>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ ...emptyWhyForm, displayOrder: items.length + 1 });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Reason</span>
          </button>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {items.map((item, idx) => (
            <div key={item._id} className="py-3 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 font-mono">
                  <button type="button" onClick={() => moveOrder(idx, -1)} disabled={idx === 0} className="p-1 disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <span>{item.displayOrder}</span>
                  <button type="button" onClick={() => moveOrder(idx, 1)} disabled={idx === items.length - 1} className="p-1 disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
                </div>
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">{item.title} <span className="text-[11px] font-mono text-slate-400">({item.iconName})</span></p>
                  <p className="text-slate-500">{item.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`px-2 py-0.5 rounded border capitalize ${statusColorClass(item.status)}`}>{item.status}</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(item._id);
                    setForm({
                      title: item.title,
                      description: item.description,
                      iconName: item.iconName || 'CheckCircle2',
                      displayOrder: Number(item.displayOrder || 1),
                      status: item.status || 'published',
                    });
                    setModalOpen(true);
                  }}
                  className="p-1.5 rounded border border-slate-200 dark:border-slate-700"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setDeleteTarget(item)} className="p-1.5 rounded border border-red-200 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={saveItem} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base">{editingId ? 'Edit Reason' : 'Add Reason'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <div><label className="block font-medium mb-1">Title</label><input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
            <div><label className="block font-medium mb-1">Description</label><textarea rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Icon</label>
                <select value={form.iconName} onChange={(e) => setForm({ ...form, iconName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  {ICON_CHOICES.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'published' | 'draft' })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        description="This item will be permanently removed."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await apiRequest(`/api/admin/immigration/why-choose/${deleteTarget._id}`, { method: 'DELETE' });
          setDeleteTarget(null);
          setFeedback({ type: 'ok', text: 'Reason deleted.' });
          await load();
        }}
      />
    </div>
  );
}
