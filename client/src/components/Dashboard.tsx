import { AlertTriangle, CalendarClock, CheckCircle2, FileText, Plus, Users } from 'lucide-react';
import {
  DOCUMENT_CATEGORIES,
  getCategorySchema,
  getDaysUntil,
  type FamilyMember,
  type PersonalDocument,
} from '../types';

interface DashboardProps {
  documents: PersonalDocument[];
  members: FamilyMember[];
  onQuickAddCategory: (categoryId: string) => void;
  onSelectDocument: (doc: PersonalDocument) => void;
  onViewAllDocuments: () => void;
}

export function Dashboard({
  documents,
  members,
  onQuickAddCategory,
  onSelectDocument,
  onViewAllDocuments,
}: DashboardProps) {
  const expiredDocs = documents.filter((d) => {
    const days = getDaysUntil(d.expiry_date);
    return days !== null && days < 0;
  });

  const dueSoonDocs = documents.filter((d) => {
    const days = getDaysUntil(d.expiry_date);
    return days !== null && days >= 0 && days <= (d.reminder_days_before || 30);
  });

  const upcomingCustomReminders = documents.filter((d) => {
    if (!d.custom_reminder_date) return false;
    const days = getDaysUntil(d.custom_reminder_date);
    return days !== null && days <= 14 && days >= -7;
  });

  const attentionList = [...expiredDocs, ...dueSoonDocs].sort((a, b) =>
    a.expiry_date.localeCompare(b.expiry_date)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Family Document Overview</h2>
          <p className="text-sm text-slate-500">
            Track renewals, trigger dates, and vault documents across all family members.
          </p>
        </div>
        <button
          onClick={onViewAllDocuments}
          className="self-start sm:self-auto text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
        >
          View all documents &rarr;
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl p-4 shadow-md shadow-blue-600/20">
          <div className="flex items-center justify-between text-blue-100 text-xs font-medium">
            <span>Total Documents</span>
            <FileText className="w-4 h-4 text-white" />
          </div>
          <p className="mt-2 text-2xl font-bold">{documents.length}</p>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-orange-500 text-white rounded-2xl p-4 shadow-md shadow-amber-500/20">
          <div className="flex items-center justify-between text-amber-50 text-xs font-medium">
            <span>Due for Renewal</span>
            <CalendarClock className="w-4 h-4 text-white" />
          </div>
          <p className="mt-2 text-2xl font-bold">{dueSoonDocs.length}</p>
        </div>

        <div className="bg-gradient-to-br from-rose-500 to-red-600 text-white rounded-2xl p-4 shadow-md shadow-rose-500/20">
          <div className="flex items-center justify-between text-rose-50 text-xs font-medium">
            <span>Expired</span>
            <AlertTriangle className="w-4 h-4 text-white" />
          </div>
          <p className="mt-2 text-2xl font-bold">{expiredDocs.length}</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-4 shadow-md shadow-emerald-500/20">
          <div className="flex items-center justify-between text-emerald-50 text-xs font-medium">
            <span>Family Profiles</span>
            <Users className="w-4 h-4 text-white" />
          </div>
          <p className="mt-2 text-2xl font-bold">{members.length}</p>
        </div>
      </div>

      {/* Renewals Requiring Attention */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Upcoming Renewals &amp; Expired</h3>
          <span className="text-xs text-slate-500">Auto-notifies all authorized users</span>
        </div>
        {attentionList.length === 0 ? (
          <div className="p-8 text-center text-slate-500 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <p className="font-medium text-slate-700">All documents are up to date!</p>
            <p className="text-xs">No documents are expired or within their renewal reminder window.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {attentionList.map((doc) => {
              const days = getDaysUntil(doc.expiry_date)!;
              const schema = getCategorySchema(doc.category);
              const isExpired = days < 0;
              return (
                <button
                  key={doc.id}
                  onClick={() => onSelectDocument(doc)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 flex items-center justify-between gap-4 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {schema.label}
                      </span>
                      <span className="text-xs text-slate-500">{doc.member_name}</span>
                    </div>
                    <p className="font-semibold text-slate-900 truncate mt-1">{doc.title}</p>
                    {doc.document_number && (
                      <p className="text-xs text-slate-500 truncate">No: {doc.document_number}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                        isExpired
                          ? 'bg-red-100 text-red-700'
                          : days <= 7
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isExpired
                        ? `Expired ${Math.abs(days)}d ago`
                        : days === 0
                          ? 'Expires Today'
                          : `${days}d left`}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-1">{doc.expiry_date}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {upcomingCustomReminders.length > 0 && (
        <section className="bg-white rounded-2xl border border-blue-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-blue-100 bg-blue-50/50">
            <h3 className="font-semibold text-blue-900 text-sm">Custom Trigger Date Reminders</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingCustomReminders.map((doc) => (
              <button
                key={`custom-${doc.id}`}
                onClick={() => onSelectDocument(doc)}
                className="w-full text-left px-5 py-3 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
              >
                <div>
                  <p className="font-medium text-slate-900 text-sm">{doc.title}</p>
                  <p className="text-xs text-slate-500">{doc.member_name}</p>
                </div>
                <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                  Trigger: {doc.custom_reminder_date}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Quick Add by Category */}
      <section className="space-y-3">
        <h3 className="font-semibold text-slate-900 text-sm">Quick Add Document</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {DOCUMENT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onQuickAddCategory(cat.id)}
              className="p-3 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 group-hover:text-blue-700 line-clamp-1">
                  {cat.label}
                </span>
                <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {cat.hasExpiry ? `Default ${cat.defaultReminderDays}d alert` : 'No expiry'}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
