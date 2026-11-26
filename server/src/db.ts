import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';
import { config } from './config.js';

export const isPostgres = Boolean(config.databaseUrl);

const pgPool = isPostgres
  ? new Pool({
      connectionString: config.databaseUrl,
      ssl: config.databaseUrl.includes('localhost') ? false : { rejectUnauthorized: false },
    })
  : null;

const sqliteDb = !isPostgres ? new DatabaseSync(config.dbPath) : null;
if (sqliteDb) {
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
}

function toPgPlaceholders(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

export async function dbAll<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (pgPool) {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return res.rows as T[];
  }
  return sqliteDb!.prepare(sql).all(...(params as never[])) as unknown as T[];
}

export async function dbGet<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  if (pgPool) {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return res.rows[0] as T | undefined;
  }
  return sqliteDb!.prepare(sql).get(...(params as never[])) as unknown as T | undefined;
}

export async function dbRun(
  sql: string,
  params: unknown[] = []
): Promise<{ lastInsertRowid: number; changes: number }> {
  if (pgPool) {
    let pgSql = toPgPlaceholders(sql).trim();
    const isInsert = /^insert\s+into/i.test(pgSql);
    if (isInsert && !/\breturning\b/i.test(pgSql)) {
      pgSql = `${pgSql} RETURNING id`;
    }
    const res = await pgPool.query(pgSql, params);
    return {
      lastInsertRowid: isInsert && res.rows[0]?.id ? Number(res.rows[0].id) : 0,
      changes: res.rowCount ?? 0,
    };
  }
  const info = sqliteDb!.prepare(sql).run(...(params as never[]));
  return {
    lastInsertRowid: Number(info.lastInsertRowid ?? 0),
    changes: Number(info.changes ?? 0),
  };
}

export async function initDb(): Promise<void> {
  if (pgPool) {
    console.log('[DB] Using PostgreSQL (cloud database)');
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        avatar_url TEXT DEFAULT '',
        role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin', 'member')),
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_login_at TIMESTAMPTZ
      );

      CREATE TABLE IF NOT EXISTS family_members (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        relationship TEXT NOT NULL DEFAULT 'Self',
        date_of_birth TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        family_member_id INTEGER NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        document_number TEXT DEFAULT '',
        issue_date TEXT DEFAULT '',
        expiry_date TEXT DEFAULT '',
        reminder_days_before INTEGER NOT NULL DEFAULT 30,
        custom_reminder_date TEXT DEFAULT '',
        last_reminded_at TEXT DEFAULT '',
        details_json TEXT NOT NULL DEFAULT '{}',
        notes TEXT DEFAULT '',
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS document_attachments (
        id SERIAL PRIMARY KEY,
        document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        original_name TEXT NOT NULL,
        stored_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        platform TEXT NOT NULL CHECK(platform IN ('web', 'fcm')),
        endpoint_or_token TEXT NOT NULL UNIQUE,
        subscription_json TEXT NOT NULL DEFAULT '{}',
        device_name TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        trigger_type TEXT NOT NULL DEFAULT 'reminder',
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_documents_expiry ON documents(expiry_date);
      CREATE INDEX IF NOT EXISTS idx_documents_member ON documents(family_member_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
    `);
  } else {
    console.log(`[DB] Using local SQLite (${config.dbPath})`);
    sqliteDb!.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        avatar_url TEXT DEFAULT '',
        role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin', 'member')),
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        last_login_at TEXT
      );

      CREATE TABLE IF NOT EXISTS family_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        relationship TEXT NOT NULL DEFAULT 'Self',
        date_of_birth TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
      );

      CREATE TABLE IF NOT EXISTS documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        family_member_id INTEGER NOT NULL,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        document_number TEXT DEFAULT '',
        issue_date TEXT DEFAULT '',
        expiry_date TEXT DEFAULT '',
        reminder_days_before INTEGER NOT NULL DEFAULT 30,
        custom_reminder_date TEXT DEFAULT '',
        last_reminded_at TEXT DEFAULT '',
        details_json TEXT NOT NULL DEFAULT '{}',
        notes TEXT DEFAULT '',
        created_by INTEGER,
        created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        FOREIGN KEY (family_member_id) REFERENCES family_members(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS document_attachments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        document_id INTEGER NOT NULL,
        original_name TEXT NOT NULL,
        stored_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        uploaded_by INTEGER,
        created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
        FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        platform TEXT NOT NULL CHECK(platform IN ('web', 'fcm')),
        endpoint_or_token TEXT NOT NULL UNIQUE,
        subscription_json TEXT NOT NULL DEFAULT '{}',
        device_name TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        document_id INTEGER,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        trigger_type TEXT NOT NULL DEFAULT 'reminder',
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_documents_expiry ON documents(expiry_date);
      CREATE INDEX IF NOT EXISTS idx_documents_member ON documents(family_member_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
    `);
  }

  const row = await dbGet<{ count: number | string }>('SELECT COUNT(*) as count FROM family_members');
  if (Number(row?.count ?? 0) === 0) {
    await dbRun('INSERT INTO family_members (name, relationship, notes) VALUES (?, ?, ?)', [
      'Primary Holder',
      'Self',
      'Default family profile',
    ]);
  }
}
