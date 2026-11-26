import React, { useEffect, useState } from 'react';
import { Shield, UserPlus, Trash2, Smartphone } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';

export function AuthorizedUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    try {
      const data = await apiFetch<{ users: User[] }>('/api/users');
      setUsers(data.users);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify({ email, name, role }),
      });
      setEmail('');
      setName('');
      setRole('member');
      await loadUsers();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: User) => {
    setError('');
    try {
      await apiFetch(`/api/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      await loadUsers();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRoleChange = async (u: User, nextRole: 'admin' | 'member') => {
    setError('');
    try {
      await apiFetch(`/api/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      await loadUsers();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (u: User) => {
    if (!confirm(`Remove ${u.email} from authorized users?`)) return;
    try {
      await apiFetch(`/api/users/${u.id}`, { method: 'DELETE' });
      await loadUsers();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Authorized Family Users</h2>
        <p className="text-sm text-slate-500">
          Only authorized Google accounts can sign in, view documents, and receive automated renewal reminders.
        </p>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      {isAdmin && (
        <form onSubmit={handleAddUser} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <UserPlus className="w-4 h-4 text-blue-600" />
            <span>Authorize New Google Account</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="family.member@gmail.com"
              className="px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Display Name (optional)"
              className="px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'admin' | 'member')}
                className="flex-1 px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                Authorize
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {users.map((u) => (
          <div key={u.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {u.avatar_url ? (
                <img src={u.avatar_url} alt={u.name} className="w-10 h-10 rounded-full object-cover" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center uppercase">
                  {u.name.charAt(0)}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900 truncate">{u.name}</p>
                  {!u.is_active && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-medium">
                      Disabled
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate">{u.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs text-slate-500 flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-full">
                <Smartphone className="w-3.5 h-3.5" />
                {u.device_count ?? 0} push device(s)
              </span>

              {isAdmin ? (
                <>
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u, e.target.value as 'admin' | 'member')}
                    className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    onClick={() => handleToggleActive(u)}
                    className={`text-xs px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                      u.is_active
                        ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    {u.is_active ? 'Disable' : 'Enable'}
                  </button>
                  {u.id !== currentUser?.id && (
                    <button
                      onClick={() => handleDelete(u)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                      title="Remove user"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </>
              ) : (
                <span className="text-xs font-semibold capitalize px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  {u.role}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
