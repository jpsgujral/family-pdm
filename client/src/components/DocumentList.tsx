import { useMemo, useState } from 'react';
import {
  Paperclip,
  Plus,
  Search,
  Calendar,
  User as UserIcon,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import {
  DOCUMENT_CATEGORIES,
  getCategorySchema,
  getDaysUntil,
  type FamilyMember,
  type PersonalDocument,
} from '../types';

interface DocumentListProps {
  documents: PersonalDocument[];
  members: FamilyMember[];
  onSelectDocument: (doc: PersonalDocument) => void;
  onAddDocument: () => void;
}

const CATEGORY_COLOR_STYLES: Record<string, { badge: string; border: string }> = {
  blue: { badge: 'bg-blue-100 text-blue-800', border: 'border-l-4 border-l-blue-500' },
  indigo: { badge: 'bg-indigo-100 text-indigo-800', border: 'border-l-4 border-l-indigo-500' },
  amber: { badge: 'bg-amber-100 text-amber-800', border: 'border-l-4 border-l-amber-500' },
  emerald: { badge: 'bg-emerald-100 text-emerald-800', border: 'border-l-4 border-l-emerald-500' },
  teal: { badge: 'bg-teal-100 text-teal-800', border: 'border-l-4 border-l-teal-500' },
  orange: { badge: 'bg-orange-100 text-orange-800', border: 'border-l-4 border-l-orange-500' },
  violet: { badge: 'bg-violet-100 text-violet-800', border: 'border-l-4 border-l-violet-500' },
  sky: { badge: 'bg-sky-100 text-sky-800', border: 'border-l-4 border-l-sky-500' },
  rose: { badge: 'bg-rose-100 text-rose-800', border: 'border-l-4 border-l-rose-500' },
  cyan: { badge: 'bg-cyan-100 text-cyan-800', border: 'border-l-4 border-l-cyan-500' },
  purple: { badge: 'bg-purple-100 text-purple-800', border: 'border-l-4 border-l-purple-500' },
  pink: { badge: 'bg-pink-100 text-pink-800', border: 'border-l-4 border-l-pink-500' },
  slate: { badge: 'bg-slate-200 text-slate-800', border: 'border-l-4 border-l-slate-500' },
};

export function DocumentList({ documents, members, onSelectDocument, onAddDocument }: DocumentListProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [memberFilter, setMemberFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'expiring' | 'expired' | 'valid'>('all');
  const [collapsedMembers, setCollapsedMembers] = useState<Record<number, boolean>>({});

  const filtered = useMemo(() => {
    return documents.filter((doc) => {
      if (categoryFilter !== 'all' && doc.category !== categoryFilter) return false;
      if (memberFilter !== 'all' && String(doc.family_member_id) !== memberFilter) return false;

      const days = getDaysUntil(doc.expiry_date);
      if (statusFilter === 'expired' && (days === null || days >= 0)) return false;
      if (statusFilter === 'expiring' && (days === null || days < 0 || days > (doc.reminder_days_before || 30)))
        return false;
      if (statusFilter === 'valid' && days !== null && days < 0) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [
          doc.title,
          doc.document_number,
          doc.member_name,
          doc.notes,
          ...Object.values(doc.details || {}),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, categoryFilter, memberFilter, statusFilter, search]);

  const groupedByMember = useMemo(() => {
    const map = new Map<
      number,
      {
        memberId: number;
        memberName: string;
        relationship: string;
        docs: PersonalDocument[];
        urgentCount: number;
      }
    >();

    for (const doc of filtered) {
      let group = map.get(doc.family_member_id);
      if (!group) {
        group = {
          memberId: doc.family_member_id,
          memberName: doc.member_name,
          relationship: doc.member_relationship,
          docs: [],
          urgentCount: 0,
        };
        map.set(doc.family_member_id, group);
      }
      group.docs.push(doc);
      const days = getDaysUntil(doc.expiry_date);
      if (days !== null && days <= (doc.reminder_days_before || 30)) {
        group.urgentCount++;
      }
    }

    return Array.from(map.values());
  }, [filtered]);

  const toggleMember = (memberId: number) => {
    setCollapsedMembers((prev) => ({ ...prev, [memberId]: !prev[memberId] }));
  };

  const expandAll = () => setCollapsedMembers({});
  const collapseAll = () => {
    const next: Record<number, boolean> = {};
    for (const g of groupedByMember) next[g.memberId] = true;
    setCollapsedMembers(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Documents Vault</h2>
          <p className="text-sm text-slate-500">
            {filtered.length} document(s) across {groupedByMember.length} profile(s)
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {groupedByMember.length > 1 && (
            <>
              <button
                type="button"
                onClick={expandAll}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-blue-600" />
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronsDownUp className="w-3.5 h-3.5 text-slate-500" />
                Collapse All
              </button>
            </>
          )}
          <button
            onClick={onAddDocument}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Document
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search number, insurer, name..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Categories</option>
          {DOCUMENT_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Family Members</option>
          {members.map((m) => (
            <option key={m.id} value={String(m.id)}>
              {m.name} ({m.relationship})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Statuses</option>
          <option value="expiring">Due for Renewal</option>
          <option value="expired">Expired</option>
          <option value="valid">Valid / Active</option>
        </select>
      </div>

      {/* Grouped Document Cards by Family Member */}
      {groupedByMember.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 space-y-2">
          <p className="font-medium text-slate-700">No documents match your filters</p>
          <p className="text-xs">Try clearing filters or add a new document.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByMember.map((group) => {
            const isCollapsed = Boolean(collapsedMembers[group.memberId]);
            return (
              <div
                key={group.memberId}
                className="bg-white/80 rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleMember(group.memberId)}
                  className="w-full px-4 sm:px-5 py-3.5 bg-gradient-to-r from-indigo-50/90 via-blue-50/70 to-white hover:from-indigo-100/80 flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0 uppercase shadow-xs">
                      {group.memberName.charAt(0)}
                    </div>
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm sm:text-base truncate">
                          {group.memberName}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                          {group.relationship}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {group.urgentCount > 0 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {group.urgentCount} alert{group.urgentCount === 1 ? '' : 's'}
                      </span>
                    )}
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700">
                      {group.docs.length} {group.docs.length === 1 ? 'doc' : 'docs'}
                    </span>
                    {isCollapsed ? (
                      <ChevronRight className="w-5 h-5 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-indigo-600" />
                    )}
                  </div>
                </button>

                {!isCollapsed && (
                  <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5 border-t border-slate-100">
                    {group.docs.map((doc) => {
                      const schema = getCategorySchema(doc.category);
                      const catStyle = CATEGORY_COLOR_STYLES[schema.color] || CATEGORY_COLOR_STYLES.slate;
                      const days = getDaysUntil(doc.expiry_date);
                      const isExpired = days !== null && days < 0;
                      const isDueSoon = days !== null && days >= 0 && days <= (doc.reminder_days_before || 30);

                      return (
                        <button
                          key={doc.id}
                          onClick={() => onSelectDocument(doc)}
                          className={`text-left bg-white hover:shadow-md border border-slate-200 ${catStyle.border} rounded-2xl p-4 shadow-sm transition flex flex-col justify-between gap-3 cursor-pointer`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${catStyle.badge}`}>
                                {schema.label}
                              </span>
                              {days !== null && (
                                <span
                                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                    isExpired
                                      ? 'bg-red-100 text-red-700'
                                      : isDueSoon
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-50 text-emerald-700'
                                  }`}
                                >
                                  {isExpired
                                    ? `Expired ${Math.abs(days)}d ago`
                                    : days === 0
                                      ? 'Expires today'
                                      : `${days}d left`}
                                </span>
                              )}
                            </div>

                            <div>
                              <h3 className="font-bold text-slate-900 text-base">{doc.title}</h3>
                              {doc.document_number && (
                                <p className="text-xs text-slate-500 font-mono mt-0.5">{doc.document_number}</p>
                              )}
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                            <span className="flex items-center gap-1.5">
                              <UserIcon className="w-3.5 h-3.5" />
                              {doc.member_name}
                            </span>
                            <div className="flex items-center gap-3">
                              {doc.attachments.length > 0 && (
                                <span className="flex items-center gap-1">
                                  <Paperclip className="w-3.5 h-3.5" />
                                  {doc.attachments.length}
                                </span>
                              )}
                              {doc.expiry_date && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {doc.expiry_date}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
