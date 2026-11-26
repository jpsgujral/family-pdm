import fs from 'node:fs';
import webpush from 'web-push';
import admin from 'firebase-admin';
import { config } from '../config.js';
import { dbAll, dbRun } from '../db.js';

webpush.setVapidDetails('mailto:family-vault@localhost', config.vapidPublicKey, config.vapidPrivateKey);

let fcmEnabled = false;
if (config.firebaseServiceAccountPath && fs.existsSync(config.firebaseServiceAccountPath)) {
  try {
    const serviceAccount = JSON.parse(fs.readFileSync(config.firebaseServiceAccountPath, 'utf-8'));
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    fcmEnabled = true;
    console.log('[FCM] Firebase Admin initialized for mobile push notifications');
  } catch (err) {
    console.warn('[FCM] Failed to initialize Firebase Admin:', err);
  }
}

export function isFcmEnabled(): boolean {
  return fcmEnabled;
}

interface DocRow {
  id: number;
  title: string;
  category: string;
  document_number: string;
  expiry_date: string;
  reminder_days_before: number;
  custom_reminder_date: string;
  last_reminded_at: string;
  member_name: string;
}

interface UserRow {
  id: number;
  email: string;
  name: string;
}

interface SubRow {
  id: number;
  user_id: number;
  platform: 'web' | 'fcm';
  endpoint_or_token: string;
  subscription_json: string;
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function diffDays(fromISO: string, toISO: string): number {
  const from = new Date(`${fromISO}T00:00:00Z`).getTime();
  const to = new Date(`${toISO}T00:00:00Z`).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

function subtractDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return toISODate(d);
}

export async function runReminderCheck(force = false): Promise<{ checked: number; triggered: number; notificationsCreated: number }> {
  const today = toISODate(new Date());

  const docs = await dbAll<DocRow>(
    `SELECT d.id, d.title, d.category, d.document_number, d.expiry_date,
            d.reminder_days_before, d.custom_reminder_date, d.last_reminded_at,
            fm.name as member_name
     FROM documents d
     JOIN family_members fm ON fm.id = d.family_member_id
     WHERE d.expiry_date != '' OR d.custom_reminder_date != ''`
  );

  const authorizedUsers = await dbAll<UserRow>('SELECT id, email, name FROM users WHERE is_active = 1');

  if (authorizedUsers.length === 0) {
    return { checked: docs.length, triggered: 0, notificationsCreated: 0 };
  }

  let triggered = 0;
  let notificationsCreated = 0;

  for (const doc of docs) {
    if (!force && doc.last_reminded_at === today) {
      continue;
    }

    let shouldNotify = false;
    let triggerType = 'reminder';
    let title = '';
    let message = '';

    const hasExpiry = Boolean(doc.expiry_date);
    const hasCustom = Boolean(doc.custom_reminder_date);
    const daysLeft = hasExpiry ? diffDays(today, doc.expiry_date) : null;
    const reminderDays = doc.reminder_days_before ?? 30;

    if (hasCustom && doc.custom_reminder_date === today) {
      shouldNotify = true;
      triggerType = 'custom_date';
      title = `Reminder: ${doc.title}`;
      message = `${doc.member_name}'s ${doc.category} (${doc.title}) reached its scheduled reminder date (${doc.custom_reminder_date}).`;
    } else if (hasCustom && today > doc.custom_reminder_date && !doc.last_reminded_at) {
      shouldNotify = true;
      triggerType = 'custom_date';
      title = `Reminder: ${doc.title}`;
      message = `${doc.member_name}'s ${doc.category} (${doc.title}) passed its reminder date (${doc.custom_reminder_date}).`;
    } else if (hasExpiry && daysLeft !== null) {
      const triggerDate = subtractDays(doc.expiry_date, reminderDays);
      const isInitialWindow = today >= triggerDate && !doc.last_reminded_at;
      const isMilestone = daysLeft === reminderDays || daysLeft === 7 || daysLeft === 1 || daysLeft === 0;
      const isOverdueFirstNotice = daysLeft < 0 && !doc.last_reminded_at;

      if (isInitialWindow || isMilestone || isOverdueFirstNotice || (force && today >= triggerDate)) {
        shouldNotify = true;
        if (daysLeft < 0) {
          triggerType = 'expired';
          title = `Expired: ${doc.title}`;
          message = `${doc.member_name}'s ${doc.category} (${doc.title}) expired ${Math.abs(daysLeft)} day(s) ago on ${doc.expiry_date}.`;
        } else if (daysLeft === 0) {
          triggerType = 'due_today';
          title = `Expires Today: ${doc.title}`;
          message = `${doc.member_name}'s ${doc.category} (${doc.title}) expires today (${doc.expiry_date}).`;
        } else {
          triggerType = 'reminder_30d';
          title = `Renewal in ${daysLeft} day${daysLeft === 1 ? '' : 's'}: ${doc.title}`;
          message = `${doc.member_name}'s ${doc.category} (${doc.title}) expires on ${doc.expiry_date}.`;
        }
      }
    }

    if (!shouldNotify) continue;

    triggered++;
    await dbRun('UPDATE documents SET last_reminded_at = ? WHERE id = ?', [today, doc.id]);

    for (const user of authorizedUsers) {
      await dbRun(
        'INSERT INTO notifications (user_id, document_id, title, message, trigger_type) VALUES (?, ?, ?, ?, ?)',
        [user.id, doc.id, title, message, triggerType]
      );
      notificationsCreated++;
    }

    await dispatchPushToAllAuthorizedUsers(title, message, doc.id);
  }

  return { checked: docs.length, triggered, notificationsCreated };
}

export async function dispatchPushToAllAuthorizedUsers(
  title: string,
  body: string,
  documentId?: number
): Promise<void> {
  const subs = await dbAll<SubRow>(
    `SELECT ps.id, ps.user_id, ps.platform, ps.endpoint_or_token, ps.subscription_json
     FROM push_subscriptions ps
     JOIN users u ON u.id = ps.user_id
     WHERE u.is_active = 1`
  );

  const payload = JSON.stringify({
    title,
    body,
    documentId: documentId ?? null,
    url: documentId ? `/?doc=${documentId}` : '/',
  });

  for (const sub of subs) {
    if (sub.platform === 'web') {
      try {
        const parsed = JSON.parse(sub.subscription_json);
        await webpush.sendNotification(parsed, payload);
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await dbRun('DELETE FROM push_subscriptions WHERE id = ?', [sub.id]);
        }
      }
    } else if (sub.platform === 'fcm' && fcmEnabled) {
      try {
        await admin.messaging().send({
          token: sub.endpoint_or_token,
          notification: { title, body },
          data: {
            documentId: documentId ? String(documentId) : '',
          },
        });
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === 'messaging/registration-token-not-registered') {
          await dbRun('DELETE FROM push_subscriptions WHERE id = ?', [sub.id]);
        }
      }
    }
  }
}
