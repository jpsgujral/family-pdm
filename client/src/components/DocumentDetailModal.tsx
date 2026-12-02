import { useState } from 'react';
import { X, Edit2, Trash2, Download, Calendar, Bell, FileText, RefreshCw } from 'lucide-react';
import { apiFetch, buildApiUrl, getAuthToken } from '../lib/api';
import { getCategorySchema, getDaysUntil, type PersonalDocument } from '../types';

interface DocumentDetailModalProps {
  doc: PersonalDocument;
  onClose: () => void;
  onEdit: (doc: PersonalDocument) => void;
  onUpdated: () => void;
}

export function DocumentDetailModal({ doc, onClose, onEdit, onUpdated }: DocumentDetailModalProps) {
  const [busy, setBusy] = useState(false);
  const schema = getCategorySchema(doc.category);
  const days = getDaysUntil(doc.expiry_date);
  const token = getAuthToken();

  const handleDelete = async () => {
    if (!confirm(`Delete "${doc.title}" permanently?`)) return;
    setBusy(true);
    try {
      await apiFetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      onUpdated();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAttachment = async (attId: number) => {
    if (!confirm('Remove this attachment?')) return;
    await apiFetch(`/api/documents/attachments/${attId}`, { method: 'DELETE' });
    onUpdated();
  };

  const handleRenewOneYear = async () => {
    if (!doc.expiry_date) return;
    const d = new Date(`${doc.expiry_date}T00:00:00Z`);
    d.setUTCFullYear(d.getUTCFullYear() + 1);
    const nextExpiry = d.toISOString().slice(0, 10);
    setBusy(true);
    try {
      await apiFetch(`/api/documents/${doc.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          family_member_id: doc.family_member_id,
          category: doc.category,
          title: doc.title,
          document_number: doc.document_number,
          issue_date: doc.issue_date,
          expiry_date: nextExpiry,
          reminder_days_before: doc.reminder_days_before,
          custom_reminder_date: doc.custom_reminder_date,
          details: doc.details,
          notes: doc.notes,
        }),
      });
      onUpdated();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl max-h-[92vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-blue-600">{schema.label}</span>
            <h3 className="font-bold text-lg text-slate-900">{doc.title}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Family Member</p>
              <p className="font-semibold text-slate-900">
                {doc.member_name} ({doc.member_relationship})
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{schema.numberLabel}</p>
              <p className="font-semibold font-mono text-slate-900">{doc.document_number || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{schema.issueLabel || 'Issue Date'}</p>
              <p className="font-medium text-slate-800">{doc.issue_date || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{schema.expiryLabel || 'Expiry / Renewal Date'}</p>
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {doc.expiry_date || 'No expiry'}
                {days !== null && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      days < 0
                        ? 'bg-red-100 text-red-700'
                        : days <= doc.reminder_days_before
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-blue-800 bg-blue-50 px-3.5 py-2.5 rounded-xl border border-blue-100">
            <Bell className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Auto-reminder: <strong>{doc.reminder_days_before} days</strong> before expiry
              {doc.custom_reminder_date ? ` • Custom trigger: ${doc.custom_reminder_date}` : ''}
            </span>
          </div>

          {Object.keys(doc.details || {}).length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Document Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {schema.fields.map((f) => {
                  const val = doc.details[f.key];
                  if (!val) return null;
                  return (
                    <div key={f.key} className="p-2.5 rounded-xl border border-slate-200 bg-white">
                      <p className="text-[11px] text-slate-500">{f.label}</p>
                      <p className="font-medium text-slate-900">{val}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {doc.notes && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Notes</h4>
              <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 whitespace-pre-wrap">
                {doc.notes}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Attachments ({doc.attachments.length})
            </h4>
            {doc.attachments.length === 0 ? (
              <p className="text-xs text-slate-400">No files attached.</p>
            ) : (
              <div className="space-y-2">
                {doc.attachments.map((att) => {
                  const url = buildApiUrl(`/api/documents/attachments/${att.id}?token=${encodeURIComponent(token || '')}`);
                  return (
                    <div
                      key={att.id}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">{att.original_name}</p>
                          <p className="text-[11px] text-slate-400">{Math.round(att.size_bytes / 1024)} KB</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-100"
                          title="Open / Download"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => handleDeleteAttachment(att.id)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-100 cursor-pointer"
                          title="Remove attachment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={handleDelete}
            disabled={busy}
            className="px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>

          <div className="flex items-center gap-2">
            {doc.expiry_date && (
              <button
                onClick={handleRenewOneYear}
                disabled={busy}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Renew +1 Yr
              </button>
            )}
            <button
              onClick={() => onEdit(doc)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
