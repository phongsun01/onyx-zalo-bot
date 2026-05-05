/**
 * ZaloClient - wrapper cho zca-js
 *
 * Login flow lấy từ: zalo-personal/src/zalo-client.ts
 *   (https://github.com/caochitam/zalo-personal)
 * imageMetadataGetter lấy từ: zalo-personal/src/zalo-client.ts
 * QR display lấy từ: zalo-personal/src/qr-display.ts
 * Credential store (0600) lấy từ: zalo-personal/src/credentials.ts
 *   (cũng giống zalo-agent-cli credential store pattern)
 */
import { Zalo, LoginQRCallbackEventType, ThreadType } from 'zca-js';
import * as fs from 'node:fs';
import sharp from 'sharp';
import QRCode from 'qrcode';
import { BotConfig } from '../config/types.js';
import {
  saveCredentials,
  loadCredentials,
  hasCredentials,
  deleteCredentials,
  type ZaloCredentials,
} from './credentials.js';

// ─── imageMetadataGetter from zalo-personal/src/zalo-client.ts ───────────────
async function imageMetadataGetter(filePath: string) {
  const data = await fs.promises.readFile(filePath);
  const metadata = await sharp(data).metadata();
  return {
    height: metadata.height || 0,
    width:  metadata.width  || 0,
    size:   metadata.size   || data.length,
  };
}

export class ZaloClient {
  private api!: any;
  private currentUid: string | null = null;
  private credentialsPath: string;

  constructor(private config: BotConfig) {
    // Resolve ~ in path
    this.credentialsPath = config.zalo.credentialsPath.replace(
      /^~/,
      process.env.HOME || process.env.USERPROFILE || ''
    );
  }

  // ─── Login with QR (from zalo-personal/src/zalo-client.ts) ────────────────
  async loginWithQR(): Promise<void> {
    console.log('📱 Đang tạo QR code để đăng nhập Zalo...');
    const zalo = new Zalo({ logging: false, imageMetadataGetter });

    this.api = await zalo.loginQR(undefined, async (event: any) => {
      if (event.type === LoginQRCallbackEventType.QRCodeGenerated) {
        // QR sẽ hiển thị tự động trong terminal qua zca-js
        console.log('📲 Mở Zalo app → Quét mã QR');
        
        if (event.data) {
          try {
            let qrBuffer: Buffer;
            if (typeof event.data === 'object' && event.data.image) {
              // Dữ liệu trả về từ zca-js đã có sẵn base64 image
              qrBuffer = Buffer.from(event.data.image, 'base64');
            } else {
              // Nếu là string, tự tạo file QR
              const qrStr = typeof event.data === 'string' ? event.data : JSON.stringify(event.data);
              qrBuffer = await QRCode.toBuffer(qrStr);
            }
            
            fs.writeFileSync('./qr.png', qrBuffer);
            console.log('✅ Đã lưu mã QR vào file: qr.png (trong thư mục bots/onyx-zalo-bot)');
          } catch (err) {
            console.error('❌ Lỗi lưu file QR:', err);
          }
        }
      }

      if (event.type === LoginQRCallbackEventType.GotLoginInfo && event.data) {
        // Lưu credentials với permission 0600 (từ zalo-personal pattern)
        const creds: ZaloCredentials = {
          imei:      event.data.imei,
          cookie:    event.data.cookie,
          userAgent: event.data.userAgent,
        };
        saveCredentials(creds, this.credentialsPath);
        console.log(`✅ Credentials đã lưu: ${this.credentialsPath}`);
      }
    });

    await this.fetchCurrentUid();
  }

  // ─── Login with saved credentials (from zalo-personal/src/zalo-client.ts) ──
  async loginWithCredentials(): Promise<void> {
    const creds = loadCredentials(this.credentialsPath);
    if (!creds) {
      throw new Error(`Không tìm thấy credentials tại: ${this.credentialsPath}\nChạy: npm run login`);
    }

    console.log(`📂 Đang đăng nhập bằng credentials có sẵn...`);
    const zalo = new Zalo({ logging: false, imageMetadataGetter });

    this.api = await zalo.login({
      imei:      creds.imei,
      cookie:    creds.cookie as any,
      userAgent: creds.userAgent,
      language:  creds.language,
    });

    await this.fetchCurrentUid();
    console.log(`✅ Đăng nhập thành công! UID: ${this.currentUid}`);
  }

  // ─── Auto login: dùng credentials nếu có, không thì QR ───────────────────
  async login(): Promise<void> {
    if (hasCredentials(this.credentialsPath)) {
      try {
        await this.loginWithCredentials();
        return;
      } catch (err) {
        console.warn(`⚠️ Credentials lỗi, cần login lại: ${err}`);
        deleteCredentials(this.credentialsPath);
      }
    }
    await this.loginWithQR();
  }

  // ─── Message listener ────────────────────────────────────────────────────
  onMessage(handler: (message: any) => Promise<void>): void {
    this.api.listener.on('message', async (msg: any) => {
      try {
        await handler(msg);
      } catch (err) {
        console.error('[ZaloClient] Message handler error:', err);
      }
    });

    this.api.listener.on('error', (err: any) => {
      console.error('❌ [ZaloClient] Listener bị lỗi mất kết nối:', err);
      process.exit(1); // Crash để run.bat tự động khởi động lại
    });

    this.api.listener.on('closed', () => {
      console.error('❌ [ZaloClient] Listener đã bị đóng kết nối.');
      process.exit(1); // Crash để run.bat tự động khởi động lại
    });

    this.api.listener.start();
    console.log('👂 Đang lắng nghe tin nhắn Zalo...');
  }

  // ─── Send Text/Typing ────────────────────────────────────────────────────
  async sendTyping(threadId: string, threadType: any): Promise<void> {
    try {
      if (this.api.sendTypingEvent) {
        await this.api.sendTypingEvent(threadId, threadType);
      }
    } catch (err) {
      console.warn('[ZaloClient] sendTyping failed:', err);
    }
  }

  // ─── Send text (with chunking and styling) ───────────────────────────────
  async sendText(threadId: string, threadType: any, text: string): Promise<void> {
    const maxLen = this.config.behavior.maxMessageLength;
    const chunks = this.chunkText(text, maxLen);

    for (let i = 0; i < chunks.length; i++) {
      const { msg, styles } = this.parseMarkdownToZaloStyle(chunks[i]);
      await this.api.sendMessage({ msg, styles }, threadId, threadType);
      if (chunks.length > 1 && i < chunks.length - 1) {
        await this.sleep(600); // Tránh spam - từ zalo-personal pattern
      }
    }
  }

  private parseMarkdownToZaloStyle(text: string): { msg: string, styles: any[] } {
    let msg = '';
    let styles: any[] = [];
    const regex = /(\*\*|\*)(.*?)\1/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const before = text.substring(lastIndex, match.index);
      msg += before;
      
      const stylePrefix = match[1];
      const content = match[2];
      const start = msg.length;
      const len = content.length;
      
      if (stylePrefix === '**') {
        styles.push({ start, len, st: 'b' }); // TextStyle.Bold
      } else if (stylePrefix === '*') {
        styles.push({ start, len, st: 'i' }); // TextStyle.Italic
      }
      
      msg += content;
      lastIndex = regex.lastIndex;
    }
    msg += text.substring(lastIndex);
    
    return { msg, styles };
  }

  // ─── Send image ──────────────────────────────────────────────────────────
  async sendImage(threadId: string, threadType: any, imagePath: string): Promise<void> {
    await this.api.sendMessage(
      { msg: '', attachments: [imagePath] },
      threadId,
      threadType
    );
  }

  // ─── Get friend list (dùng để load friendMap trong AccessControl) ────────
  async getFriendList(): Promise<any[]> {
    try {
      const result = await this.api.getFriendList();
      return (result as any)?.data || result || [];
    } catch (err) {
      console.warn('[ZaloClient] getFriendList failed:', err);
      return [];
    }
  }

  get rawApi(): any {
    return this.api;
  }

  get uid(): string | null {
    return this.currentUid;
  }

  // ─── Internals ───────────────────────────────────────────────────────────
  private async fetchCurrentUid(): Promise<void> {
    try {
      const raw = await this.api.fetchAccountInfo();
      const info = (raw as any)?.profile ?? raw;
      this.currentUid = info?.userId ?? null;
    } catch {
      // non-critical
    }
  }

  /**
   * Chunk text by newlines first, then by character limit.
   * Pattern từ zalo-personal send.ts
   */
  private chunkText(text: string, maxLen: number): string[] {
    if (text.length <= maxLen) return [text];

    const chunks: string[] = [];
    const lines = text.split('\n');
    let current = '';

    for (const line of lines) {
      const next = current ? current + '\n' + line : line;
      if (next.length > maxLen) {
        if (current) chunks.push(current.trim());
        // Nếu 1 dòng vẫn quá dài thì cắt thẳng
        if (line.length > maxLen) {
          for (let i = 0; i < line.length; i += maxLen) {
            chunks.push(line.slice(i, i + maxLen));
          }
          current = '';
        } else {
          current = line;
        }
      } else {
        current = next;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks.length ? chunks : [text.slice(0, maxLen)];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}
