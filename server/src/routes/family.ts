import { Router } from 'express';
import { dbAll, dbGet, dbRun } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { broadcastVaultUpdate } from '../services/realtimeService.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (_req, res) => {
  const members = await dbAll(
    `SELECT fm.*, (SELECT COUNT(*) FROM documents d WHERE d.family_member_id = fm.id) as document_count
     FROM family_members fm
     ORDER BY fm.id ASC`
  );
  res.json({ members });
});

router.post('/', async (req, res) => {
  const { name, relationship, date_of_birth, notes } = req.body as {
    name?: string;
    relationship?: string;
    date_of_birth?: string;
    notes?: string;
  };
  if (!name?.trim()) {
    res.status(400).json({ error: 'Member name is required' });
    return;
  }
  const result = await dbRun(
    'INSERT INTO family_members (name, relationship, date_of_birth, notes) VALUES (?, ?, ?, ?)',
    [name.trim(), (relationship || 'Family').trim(), date_of_birth || '', notes || '']
  );
  const member = await dbGet('SELECT * FROM family_members WHERE id = ?', [result.lastInsertRowid]);
  broadcastVaultUpdate('family_members');
  res.status(201).json({ member });
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, relationship, date_of_birth, notes } = req.body as {
    name?: string;
    relationship?: string;
    date_of_birth?: string;
    notes?: string;
  };
  if (!name?.trim()) {
    res.status(400).json({ error: 'Member name is required' });
    return;
  }
  const info = await dbRun(
    'UPDATE family_members SET name = ?, relationship = ?, date_of_birth = ?, notes = ? WHERE id = ?',
    [name.trim(), (relationship || 'Family').trim(), date_of_birth || '', notes || '', id]
  );
  if (info.changes === 0) {
    res.status(404).json({ error: 'Family member not found' });
    return;
  }
  const member = await dbGet('SELECT * FROM family_members WHERE id = ?', [id]);
  broadcastVaultUpdate('family_members');
  res.json({ member });
});

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const row = await dbGet<{ count: number | string }>('SELECT COUNT(*) as count FROM family_members');
  if (Number(row?.count ?? 0) <= 1) {
    res.status(400).json({ error: 'At least one family member profile must remain' });
    return;
  }
  const info = await dbRun('DELETE FROM family_members WHERE id = ?', [id]);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Family member not found' });
    return;
  }
  broadcastVaultUpdate('family_members');
  res.json({ success: true });
});

export default router;
