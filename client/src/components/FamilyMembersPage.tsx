import React, { useState } from 'react';
import { Plus, Trash2, Edit2, UserPlus } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { FamilyMember } from '../types';

interface FamilyMembersPageProps {
  members: FamilyMember[];
  onRefresh: () => void;
}

const RELATIONSHIPS = ['Self', 'Spouse', 'Child', 'Parent', 'Sibling', 'Company / Business', 'Vehicle / Asset', 'Other'];

export function FamilyMembersPage({ members, onRefresh }: FamilyMembersPageProps) {
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('Spouse');
  const [dob, setDob] = useState('');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setName('');
    setRelationship('Spouse');
    setDob('');
    setNotes('');
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { name, relationship, date_of_birth: dob, notes };
      if (editingId) {
        await apiFetch(`/api/family-members/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/family-members', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      resetForm();
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (m: FamilyMember) => {
    setEditingId(m.id);
    setName(m.name);
    setRelationship(m.relationship);
    setDob(m.date_of_birth || '');
    setNotes(m.notes || '');
  };

  const handleDelete = async (m: FamilyMember) => {
    if (!confirm(`Delete profile "${m.name}" and all their documents?`)) return;
    try {
      await apiFetch(`/api/family-members/${m.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Family Profiles</h2>
        <p className="text-sm text-slate-500">
          Organize documents by family member (or shared assets like a family car).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <UserPlus className="w-4 h-4 text-blue-600" />
          <span>{editingId ? 'Edit Family Profile' : 'Add Family Member'}</span>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Full Name"
            className="px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            className="px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {RELATIONSHIPS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            title="Date of Birth (optional)"
            className="px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes (e.g. blood group, emergency contact)"
            className="flex-1 px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Update' : 'Add Member'}
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {members.map((m) => (
          <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900">{m.name}</h3>
                <span className="inline-block text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 mt-1">
                  {m.relationship}
                </span>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {m.document_count ?? 0} docs
              </span>
            </div>
            {m.date_of_birth && <p className="text-xs text-slate-500">DOB: {m.date_of_birth}</p>}
            {m.notes && <p className="text-xs text-slate-600">{m.notes}</p>}
            <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => handleEdit(m)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                title="Edit"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(m)}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
