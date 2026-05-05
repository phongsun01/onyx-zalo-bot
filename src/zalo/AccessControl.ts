import fs from 'node:fs';
import path from 'node:path';
import { BotConfig } from '../config/types.js';
import { DEFAULT_PAIRING_PATH } from '../config/constants.js';

export class AccessControl {
  private friendMap: Map<string, string> = new Map(); // name/phone → ID

  constructor(private config: BotConfig['access']) {}

  async loadFriendsFromList(friends: any[]): Promise<void> {
    for (const f of friends) {
      const uid = f.userId || f.uid || f.id;
      if (f.displayName && uid) this.friendMap.set(f.displayName, uid);
      if (f.phoneNumber && uid) this.friendMap.set(f.phoneNumber, uid);
      if (f.zaloName && uid)    this.friendMap.set(f.zaloName, uid);
    }
    console.log(`[AccessControl] Loaded ${this.friendMap.size} friends`);
  }

  /** @deprecated Use loadFriendsFromList instead */
  async loadFriends(api: any): Promise<void> {
    try {
      const result = await api.getFriendList();
      const friends = (result as any)?.data || result || [];
      await this.loadFriendsFromList(friends);
    } catch (err) {
      console.warn(`[AccessControl] Could not load friends list: ${err}`);
    }
  }

  isAllowedDM(senderId: string, senderName: string): boolean {
    switch (this.config.dmPolicy) {
      case 'open':
        return !this.isDenied(senderId, senderName);
      case 'allowlist':
        return this.isAllowed(senderId, senderName) && !this.isDenied(senderId, senderName);
      case 'pairing':
        return this.isPaired(senderId);
      default:
        return false;
    }
  }

  isAllowedGroup(
    groupId: string,
    groupName: string,
    senderId: string,
    senderName: string
  ): boolean {
    if (this.config.groupPolicy === 'denylist' && this.isDeniedGroup(groupId, groupName)) {
      return false;
    }
    if (this.config.groupPolicy === 'allowlist' && !this.isAllowedGroupCheck(groupId, groupName)) {
      return false;
    }
    return !this.isDenied(senderId, senderName);
  }

  isAdmin(senderId: string, senderName: string): boolean {
    return this.config.admins.some(
      (a) => this.resolve(a) === senderId || a === senderName || a === senderId
    );
  }

  allowUser(nameOrPhoneOrId: string): boolean {
    if (!this.config.allowFrom.includes(nameOrPhoneOrId)) {
      this.config.allowFrom.push(nameOrPhoneOrId);
      return true;
    }
    return false;
  }

  denyUser(nameOrPhoneOrId: string): boolean {
    const originalLength = this.config.allowFrom.length;
    this.config.allowFrom = this.config.allowFrom.filter((a) => a !== nameOrPhoneOrId);
    return this.config.allowFrom.length < originalLength;
  }

  getStats(): string {
    return `📋 *Thống kê quyền truy cập*
• DM Policy: ${this.config.dmPolicy}
• Group Policy: ${this.config.groupPolicy}
• Allowlist: ${this.config.allowFrom.length} người
• Admins: ${this.config.admins.length} người
• Groups: ${this.config.allowGroups.length} nhóm`;
  }

  addPairing(userId: string): void {
    const paired = this.loadPaired();
    if (!paired.includes(userId)) {
      paired.push(userId);
      fs.writeFileSync(DEFAULT_PAIRING_PATH, JSON.stringify(paired, null, 2));
      console.log(`[AccessControl] Paired userId: ${userId}`);
    }
  }

  private resolve(nameOrPhone: string): string {
    return this.friendMap.get(nameOrPhone) || nameOrPhone;
  }

  private isAllowed(id: string, name: string): boolean {
    return this.config.allowFrom.some(
      (a) => this.resolve(a) === id || a === name || a === id
    );
  }

  private isDenied(id: string, name: string): boolean {
    return this.config.denyFrom.some(
      (d) => this.resolve(d) === id || d === name || d === id
    );
  }

  private isPaired(userId: string): boolean {
    try {
      const paired = this.loadPaired();
      return paired.includes(userId);
    } catch {
      return false;
    }
  }

  private loadPaired(): string[] {
    try {
      if (!fs.existsSync(DEFAULT_PAIRING_PATH)) return [];
      return JSON.parse(fs.readFileSync(DEFAULT_PAIRING_PATH, 'utf8')) as string[];
    } catch {
      return [];
    }
  }

  private isDeniedGroup(id: string, name: string): boolean {
    return this.config.denyGroups.some((g) => g === id || g === name);
  }

  private isAllowedGroupCheck(id: string, name: string): boolean {
    return this.config.allowGroups.some((g) => g === id || g === name);
  }
}
