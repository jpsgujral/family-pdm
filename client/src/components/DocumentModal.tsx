import React, { useState } from 'react';
import { X, Upload, BellRing, Sparkles, Loader2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  DOCUMENT_CATEGORIES,
  getCategorySchema,
  type FamilyMember,
  type PersonalDocument,
} from '../types';

interface DocumentModalProps {
  members: FamilyMember[];
  initialCategory?: string;
  editingDoc?: PersonalDocument | null;
  onClose: () => void;
  onSaved: () => void;
}

export function DocumentModal({
  members,
  initialCategory,
  editingDoc,
  onClose,
  onSaved,
}: DocumentModalProps) {
  const defaultCat = editingDoc?.category || initialCategory || DOCUMENT_CATEGORIES[0].id;
  const initialSchema = getCategorySchema(defaultCat);

  const [familyMemberId, setFamilyMemberId] = useState<number>(
    editingDoc?.family_member_id || members[0]?.id || 1
  );
  const [category, setCategory] = useState(defaultCat);
  const [title, setTitle] = useState(editingDoc?.title || initialSchema.defaultTitle);
  const [documentNumber, setDocumentNumber] = useState(editingDoc?.document_number || '');
  const [issueDate, setIssueDate] = useState(editingDoc?.issue_date || '');
  const [expiryDate, setExpiryDate] = useState(editingDoc?.expiry_date || '');
  const [reminderDaysBefore, setReminderDaysBefore] = useState<number>(
    editingDoc?.reminder_days_before ?? 30
  );
  const [customReminderDate, setCustomReminderDate] = useState(editingDoc?.custom_reminder_date || '');
  const [details, setDetails] = useState<Record<string, string>>(editingDoc?.details || {});
  const [notes, setNotes] = useState(editingDoc?.notes || '');
  const [files, setFiles] = useState<FileList | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleScanFile = async (fileToScan: File) => {
    setError('');
    setScanMsg('');
    setScanning(true);
    try {
      const formData = new FormData();
      formData.append('file', fileToScan);
      formData.append('category', category);

      const res = await apiFetch<{
        extracted: {
          category?: string;
          title?: string;
          document_number?: string;
          issue_date?: string;
          expiry_date?: string;
          details?: Record<string, string>;
          notes?: string;
        };
      }>('/api/documents/scan', {
        method: 'POST',
        body: formData,
      });

      const ext = res.extracted;
      if (ext.category && DOCUMENT_CATEGORIES.some((c) => c.id === ext.category)) {
        setCategory(ext.category);
      }
      if (ext.title) setTitle(ext.title);
      if (ext.document_number) setDocumentNumber(ext.document_number);
      if (ext.issue_date) setIssueDate(ext.issue_date);
      if (ext.expiry_date) setExpiryDate(ext.expiry_date);
      if (ext.details) {
        setDetails((prev) => {
          const merged = { ...prev };
          for (const [k, v] of Object.entries(ext.details || {})) {
            if (v) merged[k] = v;
          }
          return merged;
        });
      }
      if (ext.notes) setNotes((prev) => (prev ? `${prev}\n${ext.notes}` : ext.notes || ''));

      // Also keep the scanned file queued for upload if user hasn't picked files yet
      if (!files || files.length === 0) {
        const dt = new DataTransfer();
        dt.items.add(fileToScan);
        setFiles(dt.files);
      }

      setScanMsg('Fields autofilled from document! Review and fill any remaining empty fields manually.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setScanning(false);
    }
  };

  const schema = getCategorySchema(category);

  const handleCategoryChange = (nextCat: string) => {
    const prevSchema = getCategorySchema(category);
    const nextSchema = getCategorySchema(nextCat);
    setCategory(nextCat);
    if (!editingDoc && (!title || title === prevSchema.defaultTitle)) {
      setTitle(nextSchema.defaultTitle);
    }
    if (!editingDoc) {
      setReminderDaysBefore(nextSchema.defaultReminderDays ?? 30);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        family_member_id: familyMemberId,
        category,
        title,
        document_number: documentNumber,
        issue_date: issueDate,
        expiry_date: expiryDate,
        reminder_days_before: Number(reminderDaysBefore),
        custom_reminder_date: customReminderDate,
        details,
        notes,
      };

      let savedDocId = editingDoc?.id;
      if (editingDoc) {
        await apiFetch(`/api/documents/${editingDoc.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        const res = await apiFetch<{ document: PersonalDocument }>('/api/documents', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        savedDocId = res.document.id;
      }

      if (files && files.length > 0 && savedDocId) {
        const formData = new FormData();
        for (let i = 0; i < files.length; i++) {
          formData.append('files', files[i]);
        }
        await apiFetch(`/api/documents/${savedDocId}/attachments`, {
          method: 'POST',
          body: formData,
        });
      }

      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-2xl max-h-[92vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-lg text-slate-900">
            {editingDoc ? 'Edit Document' : 'Add Family Document'}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
          )}

          {scanMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              {scanMsg}
            </div>
          )}

          {/* Gemini AI Scan & Autofill Banner */}
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-xl p-3.5 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-indigo-950">Scan &amp; Autofill with Gemini AI</p>
                <p className="text-[11px] text-indigo-700">
                  Upload a photo or PDF (Passport, Licence, Policy, Prescription, Court Notice) to autofill fields.
                </p>
              </div>
            </div>
            <label className="shrink-0 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
              {scanning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Scan Document
                </>
              )}
              <input
                type="file"
                accept="image/*,.pdf"
                disabled={scanning}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleScanFile(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Family Member *</label>
              <select
                value={familyMemberId}
                onChange={(e) => setFamilyMemberId(Number(e.target.value))}
                required
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.relationship})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Document Category *</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                required
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder={schema.defaultTitle}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{schema.numberLabel}</label>
              <input
                type="text"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                placeholder={`Enter ${schema.numberLabel.toLowerCase()}`}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {schema.issueLabel || 'Issue / Start Date'}
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {schema.expiryLabel || (schema.hasExpiry ? 'Expiry / Renewal Date' : 'Expiry Date (Optional)')}
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Category-Specific Dynamic Fields */}
          {schema.fields.length > 0 && (
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {schema.label} Specific Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {schema.fields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-medium text-slate-700 mb-1">{field.label}</label>
                    {field.type === 'select' && field.options ? (
                      <select
                        value={details[field.key] || ''}
                        onChange={(e) => setDetails({ ...details, [field.key]: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select...</option>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type || 'text'}
                        value={details[field.key] || ''}
                        onChange={(e) => setDetails({ ...details, [field.key]: e.target.value })}
                        placeholder={field.placeholder || ''}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Automated Reminder Trigger Settings */}
          <div className="bg-blue-50/70 rounded-xl p-4 border border-blue-200 space-y-3">
            <div className="flex items-center gap-2 text-blue-900">
              <BellRing className="w-4 h-4 text-blue-600" />
              <p className="text-xs font-bold uppercase tracking-wider">Automated Renewal Reminder</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Remind Days Before Renewal
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={reminderDaysBefore}
                  onChange={(e) => setReminderDaysBefore(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-blue-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">Default is 30 days before expiry.</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Custom Trigger Date (Optional)
                </label>
                <input
                  type="date"
                  value={customReminderDate}
                  onChange={(e) => setCustomReminderDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-blue-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Triggers alert on this exact date for all authorized users.
                </p>
              </div>
            </div>
          </div>

          {/* Notes & Attachments */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Agent phone, policy portal login hint, locker location..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Attach Scans / Photos / PDFs
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl cursor-pointer text-sm text-slate-600 bg-slate-50">
              <Upload className="w-4 h-4 text-blue-600" />
              <span>{files?.length ? `${files.length} file(s) selected` : 'Choose files or take photo'}</span>
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx"
                onChange={(e) => setFiles(e.target.files)}
                className="hidden"
              />
            </label>
          </div>
        </form>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : editingDoc ? 'Save Changes' : 'Create Document'}
          </button>
        </div>
      </div>
    </div>
  );
}
