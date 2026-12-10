import React, { useRef, useState } from 'react';
import { Upload, X, AlertTriangle, Loader2, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

export function FeedbackBanner({
  feedback,
  onClear,
}: {
  feedback: { type: 'ok' | 'err'; text: string } | null;
  onClear?: () => void;
}) {
  if (!feedback) return null;
  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-xs font-medium border ${
        feedback.type === 'ok'
          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
          : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
      }`}
    >
      <div className="flex items-center gap-2">
        {feedback.type === 'ok' ? (
          <CheckCircle2 className="w-4 h-4 shrink-0" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0" />
        )}
        <span>{feedback.text}</span>
      </div>
      {onClear && (
        <button type="button" onClick={onClear} className="p-0.5 opacity-70 hover:opacity-100" aria-label="Dismiss">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function ConfirmDeleteDialog({
  open,
  title,
  description,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">{title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-60"
          >
            {busy ? 'Deleting...' : 'Delete Permanently'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = '/src/assets/images/...',
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Image exceeds 2 MB size limit.');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest<{ url: string }>('/api/admin/immigration/upload', {
        method: 'POST',
        body: formData,
      });
      onChange(res.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono text-slate-900 dark:text-white"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFile}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
        </button>
      </div>
      {uploadError && <p className="text-[11px] text-red-600 dark:text-red-400">{uploadError}</p>}
      {value ? (
        <div className="flex items-center gap-3 pt-1">
          <img
            src={value}
            alt={label}
            referrerPolicy="no-referrer"
            className="w-14 h-10 rounded-md object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[11px] text-slate-500 hover:text-red-600 dark:hover:text-red-400"
          >
            Clear image
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <ImageIcon className="w-3 h-3" />
          <span>PNG, JPEG, or WebP (max 2 MB)</span>
        </div>
      )}
    </div>
  );
}

export const ICON_CHOICES = [
  'Landmark',
  'Compass',
  'FileCheck2',
  'BookOpen',
  'GraduationCap',
  'ShieldCheck',
  'Globe2',
  'PlaneTakeoff',
  'CheckCircle2',
  'Award',
  'Building2',
  'Sparkles',
];

export const INQUIRY_STATUS_OPTIONS = [
  'New',
  'Contacted',
  'Processing',
  'Document Required',
  'Approved',
  'Rejected',
  'Completed',
] as const;

export function statusColorClass(status: string): string {
  switch (status) {
    case 'Approved':
    case 'Completed':
    case 'published':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
    case 'Processing':
    case 'Contacted':
      return 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800';
    case 'Document Required':
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
    case 'Rejected':
      return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
}
