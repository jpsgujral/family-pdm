import { Router } from 'express';
import multer from 'multer';
import { dbAll, dbGet, dbRun } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { isGeminiEnabled, scanDocumentWithGemini } from '../services/geminiService.js';
import { broadcastVaultUpdate } from '../services/realtimeService.js';
import { deleteStoredFile, getFileStream, saveUploadedFile } from '../services/storageService.js';

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

interface DocumentRow {
  id: number;
  family_member_id: number;
  category: string;
  title: string;
  document_number: string;
  issue_date: string;
  expiry_date: string;
  reminder_days_before: number;
  custom_reminder_date: string;
  last_reminded_at: string;
  details_json: string;
  notes: string;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  member_name: string;
  member_relationship: string;
}

async function hydrateDocuments(rows: DocumentRow[]) {
  const attachmentsByDoc = new Map<number, unknown[]>();
  if (rows.length > 0) {
    const allAtt = await dbAll<{ document_id: number }>(
      'SELECT id, document_id, original_name, mime_type, size_bytes, created_at FROM document_attachments'
    );
    for (const att of allAtt) {
      const list = attachmentsByDoc.get(att.document_id) || [];
      list.push(att);
      attachmentsByDoc.set(att.document_id, list);
    }
  }

  return rows.map((row) => {
    let details: Record<string, string> = {};
    try {
      details = JSON.parse(row.details_json || '{}');
    } catch {
      details = {};
    }
    return {
      ...row,
      details,
      attachments: attachmentsByDoc.get(row.id) || [],
    };
  });
}

router.get('/', async (req, res) => {
  const { category, familyMemberId, search } = req.query as {
    category?: string;
    familyMemberId?: string;
    search?: string;
  };

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (category && category !== 'all') {
    conditions.push('d.category = ?');
    params.push(category);
  }
  if (familyMemberId && familyMemberId !== 'all') {
    conditions.push('d.family_member_id = ?');
    params.push(Number(familyMemberId));
  }
  if (search && search.trim()) {
    const q = `%${search.trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(d.title) LIKE ? OR LOWER(d.document_number) LIKE ? OR LOWER(d.notes) LIKE ? OR LOWER(d.details_json) LIKE ? OR LOWER(fm.name) LIKE ?)'
    );
    params.push(q, q, q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await dbAll<DocumentRow>(
    `SELECT d.*, fm.name as member_name, fm.relationship as member_relationship
     FROM documents d
     JOIN family_members fm ON fm.id = d.family_member_id
     ${whereClause}
     ORDER BY CASE WHEN d.expiry_date = '' THEN 1 ELSE 0 END, d.expiry_date ASC, d.updated_at DESC`,
    params
  );

  res.json({ documents: await hydrateDocuments(rows) });
});

router.get('/scan-status', (_req, res) => {
  res.json({ enabled: isGeminiEnabled() });
});

router.post('/scan', upload.single('file'), async (req, res) => {
  try {
    if (!isGeminiEnabled()) {
      res.status(400).json({ error: 'Gemini AI scanning is not configured (missing GEMINI_API_KEY on server).' });
      return;
    }
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select an image or PDF file to scan.' });
      return;
    }
    const preferredCategory = typeof req.body?.category === 'string' ? req.body.category : undefined;
    const extracted = await scanDocumentWithGemini(file.buffer, file.mimetype, preferredCategory);
    res.json({ extracted });
  } catch (err) {
    console.error('[Gemini Scan] Error:', err);
    res.status(500).json({ error: (err as Error).message || 'Failed to scan document' });
  }
});

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const row = await dbGet<DocumentRow>(
    `SELECT d.*, fm.name as member_name, fm.relationship as member_relationship
     FROM documents d
     JOIN family_members fm ON fm.id = d.family_member_id
     WHERE d.id = ?`,
    [id]
  );

  if (!row) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }
  res.json({ document: (await hydrateDocuments([row]))[0] });
});

router.post('/', async (req, res) => {
  const {
    family_member_id,
    category,
    title,
    document_number,
    issue_date,
    expiry_date,
    reminder_days_before,
    custom_reminder_date,
    details,
    notes,
  } = req.body as {
    family_member_id?: number;
    category?: string;
    title?: string;
    document_number?: string;
    issue_date?: string;
    expiry_date?: string;
    reminder_days_before?: number;
    custom_reminder_date?: string;
    details?: Record<string, string>;
    notes?: string;
  };

  if (!family_member_id || !category?.trim() || !title?.trim()) {
    res.status(400).json({ error: 'Family member, category, and document title are required' });
    return;
  }

  const reminderDays =
    typeof reminder_days_before === 'number' && !Number.isNaN(reminder_days_before) && reminder_days_before >= 0
      ? Math.round(reminder_days_before)
      : 30;

  const result = await dbRun(
    `INSERT INTO documents (
       family_member_id, category, title, document_number, issue_date, expiry_date,
       reminder_days_before, custom_reminder_date, details_json, notes, created_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      Number(family_member_id),
      category.trim(),
      title.trim(),
      (document_number || '').trim(),
      issue_date || '',
      expiry_date || '',
      reminderDays,
      custom_reminder_date || '',
      JSON.stringify(details || {}),
      notes || '',
      req.user!.id,
    ]
  );

  const created = await dbGet<DocumentRow>(
    `SELECT d.*, fm.name as member_name, fm.relationship as member_relationship
     FROM documents d
     JOIN family_members fm ON fm.id = d.family_member_id
     WHERE d.id = ?`,
    [result.lastInsertRowid]
  );

  broadcastVaultUpdate('documents');
  res.status(201).json({ document: (await hydrateDocuments(created ? [created] : []))[0] });
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const existing = await dbGet<{
    expiry_date: string;
    reminder_days_before: number;
    custom_reminder_date: string;
    last_reminded_at: string;
  }>('SELECT * FROM documents WHERE id = ?', [id]);

  if (!existing) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }

  const {
    family_member_id,
    category,
    title,
    document_number,
    issue_date,
    expiry_date,
    reminder_days_before,
    custom_reminder_date,
    details,
    notes,
  } = req.body as {
    family_member_id?: number;
    category?: string;
    title?: string;
    document_number?: string;
    issue_date?: string;
    expiry_date?: string;
    reminder_days_before?: number;
    custom_reminder_date?: string;
    details?: Record<string, string>;
    notes?: string;
  };

  if (!family_member_id || !category?.trim() || !title?.trim()) {
    res.status(400).json({ error: 'Family member, category, and document title are required' });
    return;
  }

  const reminderDays =
    typeof reminder_days_before === 'number' && !Number.isNaN(reminder_days_before) && reminder_days_before >= 0
      ? Math.round(reminder_days_before)
      : 30;

  const nextExpiry = expiry_date || '';
  const nextCustomDate = custom_reminder_date || '';
  const datesChanged =
    nextExpiry !== existing.expiry_date ||
    nextCustomDate !== existing.custom_reminder_date ||
    reminderDays !== existing.reminder_days_before;

  await dbRun(
    `UPDATE documents SET
       family_member_id = ?, category = ?, title = ?, document_number = ?,
       issue_date = ?, expiry_date = ?, reminder_days_before = ?, custom_reminder_date = ?,
       last_reminded_at = ?, details_json = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      Number(family_member_id),
      category.trim(),
      title.trim(),
      (document_number || '').trim(),
      issue_date || '',
      nextExpiry,
      reminderDays,
      nextCustomDate,
      datesChanged ? '' : existing.last_reminded_at,
      JSON.stringify(details || {}),
      notes || '',
      id,
    ]
  );

  const updated = await dbGet<DocumentRow>(
    `SELECT d.*, fm.name as member_name, fm.relationship as member_relationship
     FROM documents d
     JOIN family_members fm ON fm.id = d.family_member_id
     WHERE d.id = ?`,
    [id]
  );

  broadcastVaultUpdate('documents');
  res.json({ document: (await hydrateDocuments(updated ? [updated] : []))[0] });
});

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const attachments = await dbAll<{ stored_name: string }>(
    'SELECT stored_name FROM document_attachments WHERE document_id = ?',
    [id]
  );

  const info = await dbRun('DELETE FROM documents WHERE id = ?', [id]);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }

  for (const att of attachments) {
    await deleteStoredFile(att.stored_name);
  }

  broadcastVaultUpdate('documents');
  res.json({ success: true });
});

router.post('/:id/attachments', upload.array('files', 10), async (req, res) => {
  const docId = Number(req.params.id);
  const doc = await dbGet('SELECT id FROM documents WHERE id = ?', [docId]);
  if (!doc) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }

  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) {
    res.status(400).json({ error: 'No files uploaded' });
    return;
  }

  const createdIds: number[] = [];
  for (const file of files) {
    const storedName = await saveUploadedFile(file.buffer, file.originalname, file.mimetype);
    const result = await dbRun(
      'INSERT INTO document_attachments (document_id, original_name, stored_name, mime_type, size_bytes, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)',
      [docId, file.originalname, storedName, file.mimetype, file.size, req.user!.id]
    );
    createdIds.push(result.lastInsertRowid);
  }

  const attachments = await dbAll(
    `SELECT id, document_id, original_name, mime_type, size_bytes, created_at
     FROM document_attachments WHERE id IN (${createdIds.map(() => '?').join(',')})`,
    createdIds
  );

  broadcastVaultUpdate('documents');
  res.status(201).json({ attachments });
});

router.get('/attachments/:attachmentId', async (req, res) => {
  const attachmentId = Number(req.params.attachmentId);
  const att = await dbGet<{ original_name: string; stored_name: string; mime_type: string; size_bytes: number }>(
    'SELECT original_name, stored_name, mime_type, size_bytes FROM document_attachments WHERE id = ?',
    [attachmentId]
  );

  if (!att) {
    res.status(404).json({ error: 'Attachment not found' });
    return;
  }

  const stream = await getFileStream(att.stored_name);
  if (!stream) {
    res.status(404).json({ error: 'File missing from storage' });
    return;
  }

  const disposition = req.query.download === '1' ? 'attachment' : 'inline';
  const safeName = att.original_name.replace(/["\\]/g, '');
  res.setHeader('Content-Type', att.mime_type || 'application/octet-stream');
  if (att.size_bytes > 0) {
    res.setHeader('Content-Length', String(att.size_bytes));
  }
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(att.original_name)}`
  );
  stream.pipe(res);
});

router.delete('/attachments/:attachmentId', async (req, res) => {
  const attachmentId = Number(req.params.attachmentId);
  const att = await dbGet<{ stored_name: string }>('SELECT stored_name FROM document_attachments WHERE id = ?', [
    attachmentId,
  ]);

  if (!att) {
    res.status(404).json({ error: 'Attachment not found' });
    return;
  }

  await dbRun('DELETE FROM document_attachments WHERE id = ?', [attachmentId]);
  await deleteStoredFile(att.stored_name);
  broadcastVaultUpdate('documents');
  res.json({ success: true });
});

export default router;
