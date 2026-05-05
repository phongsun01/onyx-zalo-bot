import { AccessControl } from '../zalo/AccessControl.js';
import { ConfigManager } from '../config/ConfigManager.js';
import { BotConfig } from '../config/types.js';
import { ZaloClient } from '../zalo/ZaloClient.js';

export class CommandProcessor {
  constructor(
    private accessControl: AccessControl,
    private zaloClient: ZaloClient,
    private config: BotConfig
  ) {}

  async process(text: string, senderId: string, senderName: string, threadId: string, threadType: any): Promise<boolean> {
    const lowerText = text.toLowerCase().trim();

    // Chỉ xử lý các lệnh bắt đầu bằng /admin
    if (!lowerText.startsWith('/admin')) {
      return false;
    }

    // Kiểm tra quyền admin
    if (!this.accessControl.isAdmin(senderId, senderName)) {
      await this.zaloClient.sendText(threadId, threadType, '⛔ Bạn không có quyền chạy lệnh quản trị.');
      return true;
    }

    const args = text.split(' ').slice(1);
    const command = args[0]?.toLowerCase();

    switch (command) {
      case 'add':
        const userToAdd = args[1];
        if (!userToAdd) {
          await this.zaloClient.sendText(threadId, threadType, '👉 Sử dụng: /admin add [Tên/SĐT/ID]');
          return true;
        }
        if (this.accessControl.allowUser(userToAdd)) {
          ConfigManager.save(this.config);
          await this.zaloClient.sendText(threadId, threadType, `✅ Đã thêm "${userToAdd}" vào danh sách trắng.`);
        } else {
          await this.zaloClient.sendText(threadId, threadType, `ℹ️ "${userToAdd}" đã có trong danh sách.`);
        }
        break;

      case 'remove':
        const userToRemove = args[1];
        if (!userToRemove) {
          await this.zaloClient.sendText(threadId, threadType, '👉 Sử dụng: /admin remove [Tên/SĐT/ID]');
          return true;
        }
        if (this.accessControl.denyUser(userToRemove)) {
          ConfigManager.save(this.config);
          await this.zaloClient.sendText(threadId, threadType, `✅ Đã xóa "${userToRemove}" khỏi danh sách trắng.`);
        } else {
          await this.zaloClient.sendText(threadId, threadType, `ℹ️ không tìm thấy "${userToRemove}" trong danh sách.`);
        }
        break;

      case 'status':
        await this.zaloClient.sendText(threadId, threadType, this.accessControl.getStats());
        break;

      case 'help':
      default:
        const help = `🛠 *Lệnh Quản Trị*
• /admin add [User] - Thêm vào allowlist
• /admin remove [User] - Xóa khỏi allowlist
• /admin status - Xem thống kê cấu hình
• /admin help - Hiện trợ giúp này`;
        await this.zaloClient.sendText(threadId, threadType, help);
        break;
    }

    return true;
  }
}
