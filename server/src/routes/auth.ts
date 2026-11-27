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

async function verifyGoogleAndLogin(credential: string): Promise<{ token: string; user: AuthUser }> {
  if (!googleClient || !config.googleClientId) {
    throw Object.assign(new Error('GOOGLE_CLIENT_ID is not configured on the server'), { status: 500 });
  }

  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: config.googleClientId,
  });
  const payload = ticket.getPayload();
  if (!payload?.email || !payload.email_verified) {
    throw Object.assign(new Error('Verified Google email is required'), { status: 401 });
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
      throw Object.assign(
        new Error(`Access denied for ${email}. Ask your Family Admin to authorize this Google email.`),
        { status: 403 }
      );
    }
  } else {
    if (!user.is_active) {
      throw Object.assign(new Error('Your account has been deactivated by the Family Admin.'), { status: 403 });
    }
    await dbRun('UPDATE users SET name = ?, avatar_url = ?, last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [
      name,
      avatarUrl,
      user.id,
    ]);
    user = await dbGet<AuthUser>('SELECT * FROM users WHERE id = ?', [user.id]);
  }

  if (!user) {
    throw Object.assign(new Error('Failed to load user record'), { status: 500 });
  }

  const token = signToken(user);
  return { token, user };
}

router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body as { credential?: string };
    if (!credential) {
      res.status(400).json({ error: 'Missing Google credential token' });
      return;
    }
    const result = await verifyGoogleAndLogin(credential);
    res.json(result);
  } catch (err) {
    const status = (err as { status?: number }).status || 401;
    res.status(status).json({ error: (err as Error).message || 'Invalid Google credential' });
  }
});

router.post('/google/redirect', async (req, res) => {
  try {
    const credential = typeof req.body?.credential === 'string' ? req.body.credential : '';
    if (!credential) {
      res.redirect('/?auth_error=' + encodeURIComponent('Missing Google credential token'));
      return;
    }
    const { token } = await verifyGoogleAndLogin(credential);
    res.redirect('/?auth_token=' + encodeURIComponent(token));
  } catch (err) {
    console.error('[Auth] Google redirect login error:', err);
    res.redirect('/?auth_error=' + encodeURIComponent((err as Error).message || 'Google sign-in failed'));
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
