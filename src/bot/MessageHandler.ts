import { ThreadType } from 'zca-js';
import { ZaloClient } from '../zalo/ZaloClient.js';
import { OnyxAPIClient } from '../onyx/OnyxAPIClient.js';
import { SessionManager } from '../onyx/SessionManager.js';
import { AccessControl } from '../zalo/AccessControl.js';
import { BotConfig } from '../config/types.js';
import { CommandProcessor } from './CommandProcessor.js';

export class MessageHandler {
  private commandProcessor: CommandProcessor;

  constructor(
    private zaloClient: ZaloClient,
    private onyxClient: OnyxAPIClient,
    private sessionManager: SessionManager,
    private accessControl: AccessControl,
    private config: BotConfig
  ) {
    this.commandProcessor = new CommandProcessor(accessControl, zaloClient, config);
  }

  async handle(message: any): Promise<void> {
    // Bỏ qua tin nhắn của chính bot
    if (message.isSelf) return;

    const isText = typeof message.data?.content === 'string';
    if (!isText) return;

    const text: string = message.data.content.trim();
    if (!text) return;

    const senderId: string = String(message.data?.uidFrom || message.data?.senderId || '');
    const senderName: string = message.data?.dName || message.data?.displayName || senderId;
    const threadId: string = String(message.threadId || message.data?.groupId || senderId);
    const threadType = message.type;
    const isGroup = threadType === ThreadType.Group;

    console.log(`[MessageHandler] ${isGroup ? 'Group' : 'DM'} from ${senderName}(${senderId}): ${text.slice(0, 50)}`);

    // --- Lọc tin nhắn vô nghĩa (Spam Filter) ---
    if (this.isSpam(text)) {
      console.log(`[MessageHandler] Filtered spam/short message from ${senderName}`);
      return;
    }

    // --- Xử lý lệnh Admin ---
    const isCommand = await this.commandProcessor.process(text, senderId, senderName, threadId, threadType);
    if (isCommand) return;

    // --- Kiểm tra access control ---
    if (isGroup) {
      const groupName = message.data?.groupName || threadId;

      if (this.config.behavior.mentionRequired) {
        const mentioned = this.config.behavior.mentionKeywords.some((kw) =>
          text.toLowerCase().includes(kw.toLowerCase())
        );
        if (!mentioned) return; // Silent - không reply trong nhóm nếu không @mention
      }

      if (!this.accessControl.isAllowedGroup(threadId, groupName, senderId, senderName)) {
        console.log(`[MessageHandler] Group access denied: ${groupName}`);
        return;
      }
    } else {
      if (!this.accessControl.isAllowedDM(senderId, senderName)) {
        if (this.config.access.dmPolicy === 'pairing') {
          await this.zaloClient.sendText(
            threadId,
            threadType,
            '👋 Xin chào! Bot cần được kết nối trước. Admin sẽ xác nhận yêu cầu của bạn.'
          );
        }
        console.log(`[MessageHandler] DM access denied: ${senderName}(${senderId})`);
        return;
      }
    }

    // --- Command handling ---
    const lowerText = text.toLowerCase();

    if (lowerText === '/reset' || lowerText === '/mới' || lowerText === '/moi') {
      await this.sessionManager.reset(senderId);
      await this.zaloClient.sendText(threadId, threadType, '✅ Đã bắt đầu cuộc trò chuyện mới!');
      return;
    }

    if (lowerText === '/help' || lowerText === '/trợgiúp' || lowerText === '/trogiup') {
      await this.zaloClient.sendText(threadId, threadType, this.helpText());
      return;
    }

    // --- Gọi Onyx ---
    try {
      const sessionId = await this.sessionManager.getOrCreate(senderId);
      let cleanText = this.removeMentionKeywords(text);
      
      // Strip markdown headers (#, ##, ###) for Zalo compatibility (xóa các dấu #)
      cleanText = cleanText.replace(/^\s*[#]+\s*/gm, '');

      if (!cleanText) return;

      if (this.config.behavior.typingIndicator) {
        // Gửi typing event 1 lần duy nhất để tránh bị máy chủ Zalo khóa kết nối vì spam liên tục
        await this.zaloClient.sendTyping(threadId, threadType);
      }

      console.log(`[MessageHandler] Sending to Onyx: "${cleanText.slice(0, 80)}..."`);
      const answer = await this.onyxClient.sendMessage(sessionId, cleanText);

      if (!answer) {
        await this.zaloClient.sendText(threadId, threadType, this.config.behavior.notFoundMessage);
        return;
      }

      // Chuyển markdown headers thành text thường (xóa dấu #) theo đúng yêu cầu
      const finalAnswer = answer.replace(/^\s*[#]+\s*/gm, '');

      console.log(`[MessageHandler] Onyx replied (${finalAnswer.length} chars)`);
      await this.zaloClient.sendText(threadId, threadType, finalAnswer);
    } catch (err: any) {
      console.error('[MessageHandler] Onyx error:', err.message);
      await this.zaloClient.sendText(threadId, threadType, this.config.behavior.errorMessage);
    }
  }

  private isSpam(text: string): boolean {
    // 1. Chỉ chứa emoji (Regex này bao quát hầu hết emoji thông dụng)
    const emojiRegex = /^[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E6}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE0F}]+$/u;
    if (emojiRegex.test(text.replace(/\s/g, ''))) return true;

    // 2. Quá ngắn (ít hơn 2 ký tự và không phải là lệnh)
    if (text.length < 2 && !text.startsWith('/')) return true;

    // 3. Tin nhắn rác lặp lại (có thể mở rộng thêm logic lặp lại ở đây)
    
    return false;
  }

  private removeMentionKeywords(text: string): string {
    let result = text;
    for (const kw of this.config.behavior.mentionKeywords) {
      result = result.replace(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '').trim();
    }
    return result.trim();
  }

  private helpText(): string {
    const keywords = this.config.behavior.mentionKeywords.join(' hoặc ');
    return `🤖 *Onyx Zalo Bot*

📌 *Cách dùng:*
• Nhắn tin câu hỏi để tra cứu tài liệu nội bộ
• Trong nhóm: ${keywords} + câu hỏi

🔧 *Lệnh:*
• /reset hoặc /mới — Bắt đầu cuộc hội thoại mới
• /help — Hiện trợ giúp này

💡 Bot được kết nối với hệ thống tài liệu nội bộ qua Onyx AI.`;
  }
}
