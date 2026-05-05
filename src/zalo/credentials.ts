/**
 * Credentials manager - lấy từ zalo-personal/src/credentials.ts
 * Source: https://github.com/caochitam/zalo-personal
 */
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';

const CREDENTIALS_DIR = join(homedir(), '.onyx-zalo-bot', 'credentials');
const CREDENTIALS_PATH = join(CREDENTIALS_DIR, 'default.json');

export type ZaloCredentials = {
  imei: string;
  cookie: unknown;
  userAgent: string;
  language?: string;
};

export function saveCredentials(data: ZaloCredentials, path = CREDENTIALS_PATH): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2), { encoding: 'utf-8', mode: 0o600 });
}

export function loadCredentials(path = CREDENTIALS_PATH): ZaloCredentials | null {
  if (!existsSync(path)) return null;
  try {
    const raw = readFileSync(path, 'utf-8');
    return JSON.parse(raw) as ZaloCredentials;
  } catch {
    return null;
  }
}

export function deleteCredentials(path = CREDENTIALS_PATH): void {
  if (existsSync(path)) unlinkSync(path);
}

export function hasCredentials(path = CREDENTIALS_PATH): boolean {
  return existsSync(path);
}

export function refreshCredentials(freshCookies: unknown, path = CREDENTIALS_PATH): void {
  const existing = loadCredentials(path);
  if (!existing) return;
  existing.cookie = freshCookies;
  saveCredentials(existing, path);
}
