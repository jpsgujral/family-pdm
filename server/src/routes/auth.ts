import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { config } from '../config.js';
import { dbGet, dbRun } from '../db.js';
import { requireAuth, signToken, type AuthUser } from '../middleware/auth.js';

const router = Router();
const googleClient = config.googleClientId ? new OAuth2Client(config.googleClientId) : null;

router.get('/config', (_req, res) => {
  res.json({
    googleClientId: config.googleClientId,
    allowDemoLogin: config.allowDemoLogin,
  });
});

router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body as { credential?: string };
    if (!credential) {
      res.status(400).json({ error: 'Missing Google credential token' });
      return;
    }
    if (!googleClient || !config.googleClientId) {
      res.status(500).json({ error: 'GOOGLE_CLIENT_ID is not configured on the server' });
      return;
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: config.googleClientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
      res.status(401).json({ error: 'Verified Google email is required' });
      return;
    }

    const email = payload.email.trim().toLowerCase();
    const name = payload.name || email.split('@')[0];
    const avatarUrl = payload.picture || '';

    const countRow = await dbGet<{ count: number | string }>('SELECT COUNT(*) as count FROM users');
    const totalUsers = Number(countRow?.count ?? 0);
    let user = await dbGet<AuthUser>('SELECT * FROM users WHERE email = ?', [email]);

    if (!user) {
      if (totalUsers === 0 || (config.adminEmail && email === config.adminEmail)) {
        const result = await dbRun(
          "INSERT INTO users (email, name, avatar_url, role, is_active, last_login_at) VALUES (?, ?, ?, 'admin', 1, CURRENT_TIMESTAMP)",
          [email, name, avatarUrl]
        );
        user = await dbGet<AuthUser>('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
      } else {
        res.status(403).json({
          error: `Access denied for ${email}. Ask your Family Admin to authorize this Google email.`,
        });
        return;
      }
    } else {
      if (!user.is_active) {
        res.status(403).json({ error: 'Your account has been deactivated by the Family Admin.' });
        return;
      }
      await dbRun('UPDATE users SET name = ?, avatar_url = ?, last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [
        name,
        avatarUrl,
        user.id,
      ]);
      user = await dbGet<AuthUser>('SELECT * FROM users WHERE id = ?', [user.id]);
    }

    if (!user) {
      res.status(500).json({ error: 'Failed to load user record' });
      return;
    }

    const token = signToken(user);
    res.json({ token, user });
  } catch (err) {
    console.error('[Auth] Google login error:', err);
    res.status(401).json({ error: 'Invalid Google credential' });
  }
});

router.post('/demo', async (req, res) => {
  if (!config.allowDemoLogin) {
    res.status(403).json({ error: 'Demo login is disabled' });
    return;
  }

  const requestedEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const email = requestedEmail || 'family.admin@example.com';
  const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : 'Family Admin (Demo)';

  const countRow = await dbGet<{ count: number | string }>('SELECT COUNT(*) as count FROM users');
  const totalUsers = Number(countRow?.count ?? 0);
  let user = await dbGet<AuthUser>('SELECT * FROM users WHERE email = ?', [email]);

  if (!user) {
    const role = totalUsers === 0 || email === 'family.admin@example.com' ? 'admin' : 'member';
    const result = await dbRun(
      "INSERT INTO users (email, name, avatar_url, role, is_active, last_login_at) VALUES (?, ?, '', ?, 1, CURRENT_TIMESTAMP)",
      [email, name, role]
    );
    user = await dbGet<AuthUser>('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
  } else {
    if (!user.is_active) {
      res.status(403).json({ error: 'This user is deactivated' });
      return;
    }
    await dbRun('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
  }

  if (!user) {
    res.status(500).json({ error: 'Failed to load user record' });
    return;
  }

  const token = signToken(user);
  res.json({ token, user });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
