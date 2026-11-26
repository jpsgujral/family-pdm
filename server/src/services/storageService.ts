import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Readable } from 'node:stream';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { config } from '../config.js';

const r2Configured = Boolean(
  config.r2AccountId &&
    config.r2AccessKeyId &&
    config.r2SecretAccessKey &&
    config.r2BucketName
);

const s3Client = r2Configured
  ? new S3Client({
      region: 'auto',
      endpoint: `https://${config.r2AccountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.r2AccessKeyId,
        secretAccessKey: config.r2SecretAccessKey,
      },
    })
  : null;

if (r2Configured) {
  console.log(`[Storage] Cloudflare R2 enabled (bucket: ${config.r2BucketName})`);
} else {
  console.log(`[Storage] Using local disk uploads (${config.uploadsDir})`);
}

export function isR2Enabled(): boolean {
  return r2Configured;
}

export async function saveUploadedFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<string> {
  const ext = path.extname(originalName);
  const storedName = `${Date.now()}-${crypto.randomUUID()}${ext}`;

  if (s3Client) {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: config.r2BucketName,
        Key: storedName,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    return storedName;
  }

  fs.writeFileSync(path.join(config.uploadsDir, storedName), buffer);
  return storedName;
}

export async function getFileStream(storedName: string): Promise<Readable | null> {
  if (s3Client) {
    try {
      const response = await s3Client.send(
        new GetObjectCommand({
          Bucket: config.r2BucketName,
          Key: storedName,
        })
      );
      if (response.Body) {
        return response.Body as Readable;
      }
    } catch {
      // Fallback to local disk in case the file was uploaded before R2 was enabled
    }
  }

  const localPath = path.join(config.uploadsDir, storedName);
  if (fs.existsSync(localPath)) {
    return fs.createReadStream(localPath);
  }
  return null;
}

export async function deleteStoredFile(storedName: string): Promise<void> {
  if (s3Client) {
    try {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: config.r2BucketName,
          Key: storedName,
        })
      );
    } catch (err) {
      console.warn('[Storage] R2 delete warning:', err);
    }
  }

  const localPath = path.join(config.uploadsDir, storedName);
  if (fs.existsSync(localPath)) {
    fs.unlinkSync(localPath);
  }
}
