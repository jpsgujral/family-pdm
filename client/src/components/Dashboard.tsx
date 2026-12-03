import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  Car,
  CheckCircle2,
  CreditCard,
  FileText,
  HeartPulse,
  Home,
  Landmark,
  Plane,
  Plus,
  Scale,
  Shield,
  Sparkles,
  Stethoscope,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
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

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  passport: Plane,
  driving_licence: Car,
  car_insurance: Shield,
  health_insurance: HeartPulse,
  life_insurance: HeartPulse,
  vehicle_rc_puc: Car,
  national_id: CreditCard,
  visa: Plane,
  property_lease: Home,
  medical_prescription: Stethoscope,
  court_legal: Scale,
  company_legal: Building2,
  bank_account: Landmark,
  warranty_other: Wrench,
};

const QUICK_ADD_STYLES: Record<string, { card: string; iconBg: string }> = {
  blue: {
    card: 'bg-gradient-to-br from-blue-50 via-white to-blue-100/70 border-blue-200 hover:border-blue-400 text-blue-950',
    iconBg: 'bg-blue-600 text-white',
  },
  indigo: {
    card: 'bg-gradient-to-br from-indigo-50 via-white to-indigo-100/70 border-indigo-200 hover:border-indigo-400 text-indigo-950',
    iconBg: 'bg-indigo-600 text-white',
  },
  amber: {
    card: 'bg-gradient-to-br from-amber-50 via-white to-amber-100/70 border-amber-200 hover:border-amber-400 text-amber-950',
    iconBg: 'bg-amber-500 text-white',
  },
  emerald: {
    card: 'bg-gradient-to-br from-emerald-50 via-white to-emerald-100/70 border-emerald-200 hover:border-emerald-400 text-emerald-950',
    iconBg: 'bg-emerald-600 text-white',
  },
  teal: {
    card: 'bg-gradient-to-br from-teal-50 via-white to-teal-100/70 border-teal-200 hover:border-teal-400 text-teal-950',
    iconBg: 'bg-teal-600 text-white',
  },
  orange: {
    card: 'bg-gradient-to-br from-orange-50 via-white to-orange-100/70 border-orange-200 hover:border-orange-400 text-orange-950',
    iconBg: 'bg-orange-500 text-white',
  },
  violet: {
    card: 'bg-gradient-to-br from-violet-50 via-white to-violet-100/70 border-violet-200 hover:border-violet-400 text-violet-950',
    iconBg: 'bg-violet-600 text-white',
  },
  sky: {
    card: 'bg-gradient-to-br from-sky-50 via-white to-sky-100/70 border-sky-200 hover:border-sky-400 text-sky-950',
    iconBg: 'bg-sky-600 text-white',
  },
  rose: {
    card: 'bg-gradient-to-br from-rose-50 via-white to-rose-100/70 border-rose-200 hover:border-rose-400 text-rose-950',
    iconBg: 'bg-rose-600 text-white',
  },
  cyan: {
    card: 'bg-gradient-to-br from-cyan-50 via-white to-cyan-100/70 border-cyan-200 hover:border-cyan-400 text-cyan-950',
    iconBg: 'bg-cyan-600 text-white',
  },
  purple: {
    card: 'bg-gradient-to-br from-purple-50 via-white to-purple-100/70 border-purple-200 hover:border-purple-400 text-purple-950',
    iconBg: 'bg-purple-600 text-white',
  },
  pink: {
    card: 'bg-gradient-to-br from-pink-50 via-white to-pink-100/70 border-pink-200 hover:border-pink-400 text-pink-950',
    iconBg: 'bg-pink-600 text-white',
  },
  slate: {
    card: 'bg-gradient-to-br from-slate-100 via-white to-slate-200/70 border-slate-300 hover:border-slate-400 text-slate-900',
    iconBg: 'bg-slate-600 text-white',
  },
};

export function Dashboard({
  documents,
  members,
  onQuickAddCategory,
  onSelectDocument,
  onViewAllDocuments,
}: DashboardProps) {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Family';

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
      {/* Hero Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 text-white p-5 sm:p-7 shadow-lg shadow-blue-600/20">
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-12 w-40 h-40 rounded-full bg-cyan-300/15 blur-2xl pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-semibold text-blue-50">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>AI-Powered Family &amp; Company Vault</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Welcome back, {firstName}
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
              Track passports, insurance, medical prescriptions, court hearings, banking &amp; company records with smart alerts.
            </p>
          </div>

          <button
            onClick={onViewAllDocuments}
            className="self-start sm:self-auto shrink-0 px-4 py-2.5 rounded-2xl bg-white text-indigo-700 hover:bg-blue-50 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md transition cursor-pointer"
          >
            <span>Open Documents Vault</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-2xl p-4 shadow-md shadow-blue-600/20 hover:-translate-y-0.5 transition">
          <div className="flex items-center justify-between">
            <span className="text-blue-100 text-xs font-semibold">Total Documents</span>
            <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold">{documents.length}</p>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl p-4 shadow-md shadow-amber-500/20 hover:-translate-y-0.5 transition">
          <div className="flex items-center justify-between">
            <span className="text-amber-50 text-xs font-semibold">Due for Renewal</span>
            <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
              <CalendarClock className="w-4 h-4 text-white" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold">{dueSoonDocs.length}</p>
        </div>

        <div className="bg-gradient-to-br from-rose-500 to-red-600 text-white rounded-2xl p-4 shadow-md shadow-rose-500/20 hover:-translate-y-0.5 transition">
          <div className="flex items-center justify-between">
            <span className="text-rose-50 text-xs font-semibold">Expired / Overdue</span>
            <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-white" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold">{expiredDocs.length}</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-4 shadow-md shadow-emerald-500/20 hover:-translate-y-0.5 transition">
          <div className="flex items-center justify-between">
            <span className="text-emerald-50 text-xs font-semibold">Profiles &amp; Firms</span>
            <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
              <Users className="w-4 h-4 text-white" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold">{members.length}</p>
        </div>
      </div>

      {/* Renewals Requiring Attention */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base">Upcoming Renewals &amp; Alerts</h3>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
            Auto-notifies all users
          </span>
        </div>
        {attentionList.length === 0 ? (
          <div className="p-8 text-center text-slate-500 space-y-2 bg-gradient-to-b from-emerald-50/40 to-white">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <p className="font-bold text-slate-800">All documents are up to date!</p>
            <p className="text-xs text-slate-500">No documents are expired or within their renewal reminder window.</p>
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
                  className="w-full text-left px-5 py-3.5 hover:bg-blue-50/40 flex items-center justify-between gap-4 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-1.5 h-10 rounded-full shrink-0 ${
                        isExpired ? 'bg-rose-500' : days <= 7 ? 'bg-orange-500' : 'bg-amber-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {schema.label}
                        </span>
                        <span className="text-xs text-slate-500 truncate">{doc.member_name}</span>
                      </div>
                      <p className="font-bold text-slate-900 truncate mt-0.5">{doc.title}</p>
                      {doc.document_number && (
                        <p className="text-xs text-slate-500 truncate font-mono">{doc.document_number}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                        isExpired
                          ? 'bg-rose-100 text-rose-700'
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
        <section className="bg-white rounded-3xl border border-blue-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50">
            <h3 className="font-bold text-blue-900 text-sm">Custom Trigger Date Reminders</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingCustomReminders.map((doc) => (
              <button
                key={`custom-${doc.id}`}
                onClick={() => onSelectDocument(doc)}
                className="w-full text-left px-5 py-3 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
              >
                <div>
                  <p className="font-semibold text-slate-900 text-sm">{doc.title}</p>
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
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base">Quick Add Document</h3>
          <span className="text-xs text-slate-500">Tap a category to scan or add</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {DOCUMENT_CATEGORIES.map((cat) => {
            const tileStyle = QUICK_ADD_STYLES[cat.color] || QUICK_ADD_STYLES.slate;
            const Icon = CATEGORY_ICONS[cat.id] || FileText;
            return (
              <button
                key={cat.id}
                onClick={() => onQuickAddCategory(cat.id)}
                className={`p-3.5 border rounded-2xl text-left transition shadow-2xs hover:shadow-md hover:-translate-y-0.5 group cursor-pointer ${tileStyle.card}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-xs ${tileStyle.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-110 transition">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                </div>
                <p className="text-xs font-bold leading-snug line-clamp-2">{cat.label}</p>
                <p className="text-[11px] opacity-70 mt-1 font-medium">
                  {cat.hasExpiry ? `${cat.defaultReminderDays}d alert` : 'No expiry'}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
