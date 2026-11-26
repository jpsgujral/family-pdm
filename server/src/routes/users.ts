import { Router } from 'express';
import { dbAll, dbGet, dbRun } from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (_req, res) => {
  const users = await dbAll(
    `SELECT u.id, u.email, u.name, u.avatar_url, u.role, u.is_active, u.created_at, u.last_login_at,
            (SELECT COUNT(*) FROM push_subscriptions ps WHERE ps.user_id = u.id) as device_count
     FROM users u
     ORDER BY u.role ASC, u.created_at ASC`
  );
  res.json({ users });
});

router.post('/', requireAdmin, async (req, res) => {
  const { email, name, role } = req.body as { email?: string; name?: string; role?: 'admin' | 'member' };
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    res.status(400).json({ error: 'Valid Google email address is required' });
    return;
  }

  const existing = await dbGet('SELECT id FROM users WHERE email = ?', [cleanEmail]);
  if (existing) {
    res.status(409).json({ error: 'This email is already in the authorized users list' });
    return;
  }

  const cleanName = (name || cleanEmail.split('@')[0]).trim();
  const cleanRole = role === 'admin' ? 'admin' : 'member';

  const result = await dbRun('INSERT INTO users (email, name, role, is_active) VALUES (?, ?, ?, 1)', [
    cleanEmail,
    cleanName,
    cleanRole,
  ]);

  const user = await dbGet('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json({ user });
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const targetId = Number(req.params.id);
  const { role, is_active, name } = req.body as { role?: 'admin' | 'member'; is_active?: boolean; name?: string };

  const target = await dbGet<{ id: number; role: string; is_active: number }>('SELECT * FROM users WHERE id = ?', [
    targetId,
  ]);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  if (targetId === req.user!.id && (is_active === false || role === 'member')) {
    const otherAdmins = await dbGet<{ count: number | string }>(
      "SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND is_active = 1 AND id != ?",
      [targetId]
    );
    if (Number(otherAdmins?.count ?? 0) === 0) {
      res.status(400).json({ error: 'Cannot remove or deactivate the only active admin' });
      return;
    }
  }

  const nextRole = role === 'admin' || role === 'member' ? role : target.role;
  const nextActive = typeof is_active === 'boolean' ? (is_active ? 1 : 0) : target.is_active;
  const nextName = typeof name === 'string' && name.trim() ? name.trim() : undefined;

  if (nextName) {
    await dbRun('UPDATE users SET role = ?, is_active = ?, name = ? WHERE id = ?', [
      nextRole,
      nextActive,
      nextName,
      targetId,
    ]);
  } else {
    await dbRun('UPDATE users SET role = ?, is_active = ? WHERE id = ?', [nextRole, nextActive, targetId]);
  }

  const updated = await dbGet('SELECT * FROM users WHERE id = ?', [targetId]);
  res.json({ user: updated });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'You cannot delete your own account' });
    return;
  }

  const info = await dbRun('DELETE FROM users WHERE id = ?', [targetId]);
  if (info.changes === 0) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ success: true });
});

export default router;
