import { Router } from 'express';
import { config } from '../config.js';
import { dbAll, dbGet, dbRun } from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import {
  dispatchPushToAllAuthorizedUsers,
  isFcmEnabled,
  runReminderCheck,
} from '../services/reminderService.js';

const router = Router();

// Public cron webhook (protected by CRON_SECRET) for external schedulers like cron-job.org
router.post('/cron', async (req, res) => {
  const secret = process.env.CRON_SECRET || '';
  const provided = (req.headers['x-cron-secret'] as string) || (req.query.key as string) || '';
  if (!secret || provided !== secret) {
    res.status(403).json({ error: 'Invalid cron secret' });
    return;
  }
  const summary = await runReminderCheck(false);
  res.json({ summary });
});

router.use(requireAuth);

router.get('/', async (req, res) => {
  const notifications = await dbAll(
    `SELECT n.*, d.title as document_title, d.category as document_category
     FROM notifications n
     LEFT JOIN documents d ON d.id = n.document_id
     WHERE n.user_id = ?
     ORDER BY n.created_at DESC, n.id DESC
     LIMIT 100`,
    [req.user!.id]
  );

  const countRow = await dbGet<{ count: number | string }>(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
    [req.user!.id]
  );

  res.json({ notifications, unreadCount: Number(countRow?.count ?? 0) });
});

router.post('/read', async (req, res) => {
  const { notificationId, all } = req.body as { notificationId?: number; all?: boolean };
  if (all) {
    await dbRun('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user!.id]);
  } else if (notificationId) {
    await dbRun('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [
      Number(notificationId),
      req.user!.id,
    ]);
  }
  res.json({ success: true });
});

router.get('/vapid-public-key', (_req, res) => {
  res.json({
    publicKey: config.vapidPublicKey,
    fcmEnabled: isFcmEnabled(),
  });
});

router.post('/subscribe', async (req, res) => {
  const { platform, subscription, token, deviceName } = req.body as {
    platform?: 'web' | 'fcm';
    subscription?: { endpoint?: string };
    token?: string;
    deviceName?: string;
  };

  if (platform === 'web' && subscription?.endpoint) {
    await dbRun(
      `INSERT INTO push_subscriptions (user_id, platform, endpoint_or_token, subscription_json, device_name)
       VALUES (?, 'web', ?, ?, ?)
       ON CONFLICT(endpoint_or_token) DO UPDATE SET
         user_id = excluded.user_id,
         subscription_json = excluded.subscription_json,
         device_name = excluded.device_name`,
      [req.user!.id, subscription.endpoint, JSON.stringify(subscription), deviceName || 'Web Browser']
    );
    res.json({ success: true });
    return;
  }

  if (platform === 'fcm' && token) {
    await dbRun(
      `INSERT INTO push_subscriptions (user_id, platform, endpoint_or_token, subscription_json, device_name)
       VALUES (?, 'fcm', ?, '{}', ?)
       ON CONFLICT(endpoint_or_token) DO UPDATE SET
         user_id = excluded.user_id,
         device_name = excluded.device_name`,
      [req.user!.id, token, deviceName || 'Android App']
    );
    res.json({ success: true });
    return;
  }

  res.status(400).json({ error: 'Invalid push subscription payload' });
});

router.post('/check-now', requireAdmin, async (_req, res) => {
  const summary = await runReminderCheck(true);
  res.json({ summary });
});

router.post('/test-push', requireAdmin, async (_req, res) => {
  await dispatchPushToAllAuthorizedUsers(
    'FamilyVault Test Notification',
    'Push notifications are working for all authorized family members!'
  );
  res.json({ success: true });
});

export default router;
