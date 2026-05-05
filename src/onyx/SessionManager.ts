import fs from 'node:fs';
import path from 'node:path';
import { OnyxAPIClient } from './OnyxAPIClient.js';
import { DEFAULT_SESSIONS_PATH } from '../config/constants.js';

interface Session {
  sessionId: string;
  createdAt: number;
  lastUsed: number;
}

export class SessionManager {
  private sessions: Map<string, Session> = new Map();
  private ttlMs: number;

  constructor(
    private onyxClient: OnyxAPIClient,
    ttlMinutes: number,
    private sessionPath = DEFAULT_SESSIONS_PATH
  ) {
    this.ttlMs = ttlMinutes * 60 * 1000;
    this.load();
  }

  async getOrCreate(userId: string): Promise<string> {
    const existing = this.sessions.get(userId);
    if (existing && !this.isExpired(existing)) {
      existing.lastUsed = Date.now();
      this.save();
      return existing.sessionId;
    }

    // Xóa session cũ nếu có
    if (existing) {
      await this.onyxClient.deleteSession(existing.sessionId).catch(() => {});
      this.sessions.delete(userId);
    }

    // Tạo session mới
    console.log(`[SessionManager] Creating new Onyx session for user: ${userId}`);
    const sessionId = await this.onyxClient.createSession();
    this.sessions.set(userId, {
      sessionId,
      createdAt: Date.now(),
      lastUsed: Date.now(),
    });
    this.save();
    return sessionId;
  }

  async reset(userId: string): Promise<void> {
    const existing = this.sessions.get(userId);
    if (existing) {
      await this.onyxClient.deleteSession(existing.sessionId).catch(() => {});
    }
    this.sessions.delete(userId);
    this.save();
    console.log(`[SessionManager] Reset session for user: ${userId}`);
  }

  private isExpired(session: Session): boolean {
    return Date.now() - session.lastUsed > this.ttlMs;
  }

  private load(): void {
    try {
      if (!fs.existsSync(this.sessionPath)) return;
      const data = JSON.parse(fs.readFileSync(this.sessionPath, 'utf8'));
      this.sessions = new Map(Object.entries(data));
      console.log(`[SessionManager] Loaded ${this.sessions.size} sessions`);
    } catch {
      this.sessions = new Map();
    }
  }

  private save(): void {
    try {
      fs.mkdirSync(path.dirname(this.sessionPath), { recursive: true });
      const obj = Object.fromEntries(this.sessions.entries());
      fs.writeFileSync(this.sessionPath, JSON.stringify(obj, null, 2));
    } catch (err) {
      console.error(`[SessionManager] Failed to save sessions: ${err}`);
    }
  }
}
