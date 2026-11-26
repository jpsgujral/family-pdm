import { useState } from 'react';
import { BellRing, CheckCheck, Play, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { registerPushNotifications } from '../lib/push';
import { useAuth } from '../context/AuthContext';
import type { AppNotification } from '../types';

interface NotificationsPanelProps {
  notifications: AppNotification[];
  onRefresh: () => void;
}

export function NotificationsPanel({ notifications, onRefresh }: NotificationsPanelProps) {
  const { user } = useAuth();
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const handleEnablePush = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await registerPushNotifications();
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAllRead = async () => {
    await apiFetch('/api/notifications/read', {
      method: 'POST',
      body: JSON.stringify({ all: true }),
    });
    onRefresh();
  };

  const handleMarkOneRead = async (id: number) => {
    await apiFetch('/api/notifications/read', {
      method: 'POST',
      body: JSON.stringify({ notificationId: id }),
    });
    onRefresh();
  };

  const handleCheckNow = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await apiFetch<{ summary: { checked: number; triggered: number; notificationsCreated: number } }>(
        '/api/notifications/check-now',
        { method: 'POST' }
      );
      setStatusMsg(
        `Checked ${res.summary.checked} doc(s), triggered ${res.summary.triggered} reminder(s), sent ${res.summary.notificationsCreated} alert(s).`
      );
      onRefresh();
    } catch (err) {
      setStatusMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleTestPush = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      await apiFetch('/api/notifications/test-push', { method: 'POST' });
      setStatusMsg('Test push notification dispatched to all subscribed devices!');
    } catch (err) {
      setStatusMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Renewal Alerts &amp; Push</h2>
          <p className="text-sm text-slate-500">
            Reminders are sent 30 days before expiry (or on your custom trigger date) to all authorized users.
          </p>
        </div>

        {notifications.some((n) => !n.is_read) && (
          <button
            onClick={handleMarkAllRead}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-blue-600" />
            Mark all read
          </button>
        )}
      </div>

      {/* Push Notification Setup Card */}
      <div className="bg-white rounded-2xl border border-blue-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-sm">Enable Push Notifications on This Device</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Works on Desktop browsers, Mobile browsers (Web Push), and the Android APK (FCM).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleEnablePush}
            disabled={busy}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            Enable Push
          </button>
          {user?.role === 'admin' && (
            <>
              <button
                onClick={handleCheckNow}
                disabled={busy}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Run Check
              </button>
              <button
                onClick={handleTestPush}
                disabled={busy}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Test Push
              </button>
            </>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm">{statusMsg}</div>
      )}

      {/* Notifications List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            No alerts yet. Automated reminders will appear here when documents approach renewal.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && handleMarkOneRead(n.id)}
              className={`p-4 flex items-start justify-between gap-3 transition ${
                n.is_read ? 'bg-white' : 'bg-blue-50/50 cursor-pointer hover:bg-blue-50'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                  <p className="font-semibold text-sm text-slate-900">{n.title}</p>
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
                <p className="text-[11px] text-slate-400">{new Date(n.created_at + 'Z').toLocaleString()}</p>
              </div>
              {!n.is_read && (
                <span className="text-[11px] font-semibold text-blue-600 shrink-0">New</span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
