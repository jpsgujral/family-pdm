import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import webpush from 'web-push';

dotenv.config();

const STORAGE_BASE = process.env.STORAGE_DIR ? path.resolve(process.env.STORAGE_DIR) : process.cwd();
const DATA_DIR = path.join(STORAGE_BASE, 'data');
const UPLOADS_DIR = path.join(STORAGE_BASE, 'uploads');
const KEYS_FILE = path.join(DATA_DIR, 'keys.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

interface PersistedKeys {
  jwtSecret: string;
  vapidPublicKey: string;
  vapidPrivateKey: string;
}

function loadOrCreateKeys(): PersistedKeys {
  if (fs.existsSync(KEYS_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf-8'));
      if (raw.jwtSecret && raw.vapidPublicKey && raw.vapidPrivateKey) {
        return raw;
      }
    } catch {
      // regenerate below
    }
  }
  const vapid = webpush.generateVAPIDKeys();
  const keys: PersistedKeys = {
    jwtSecret: crypto.randomBytes(48).toString('hex'),
    vapidPublicKey: vapid.publicKey,
    vapidPrivateKey: vapid.privateKey,
  };
  fs.writeFileSync(KEYS_FILE, JSON.stringify(keys, null, 2), 'utf-8');
  return keys;
}

const persisted = loadOrCreateKeys();

export const config = {
  port: Number(process.env.PORT || 4000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  allowDemoLogin: process.env.ALLOW_DEMO_LOGIN !== 'false',
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
  jwtSecret: process.env.JWT_SECRET || persisted.jwtSecret,
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY || persisted.vapidPublicKey,
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY || persisted.vapidPrivateKey,
  dataDir: DATA_DIR,
  uploadsDir: UPLOADS_DIR,
  dbPath: path.join(DATA_DIR, 'pdm.db'),
  databaseUrl: process.env.DATABASE_URL || '',
  r2AccountId: process.env.R2_ACCOUNT_ID || '',
  r2AccessKeyId: process.env.R2_ACCESS_KEY_ID || '',
  r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  r2BucketName: process.env.R2_BUCKET_NAME || 'family-pdm-vault',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};
