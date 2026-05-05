import { ConfigManager } from './config/ConfigManager.js';
import { ZaloClient } from './zalo/ZaloClient.js';
import { AccessControl } from './zalo/AccessControl.js';
import { OnyxAPIClient } from './onyx/OnyxAPIClient.js';
import { SessionManager } from './onyx/SessionManager.js';
import { MessageHandler } from './bot/MessageHandler.js';

async function main() {
  console.log('🚀 Onyx Zalo Bot đang khởi động...');

  // 1. Load config
  const config = ConfigManager.load();
  console.log(`✅ Config loaded. Onyx: ${config.onyx.url}, DM policy: ${config.access.dmPolicy}`);

  // 2. Khởi tạo modules
  const zaloClient   = new ZaloClient(config);
  const onyxClient   = new OnyxAPIClient(config.onyx.url, config.onyx.apiKey, config.onyx.personaId);
  const sessionMgr   = new SessionManager(onyxClient, config.behavior.sessionTTLMinutes);
  const accessCtrl   = new AccessControl(config.access);
  const handler      = new MessageHandler(zaloClient, onyxClient, sessionMgr, accessCtrl, config);

  // 3. Login Zalo (dùng credentials nếu có, không thì QR)
  console.log('🔐 Đăng nhập Zalo...');
  await zaloClient.login();

  // 4. Load danh sách bạn bè để resolve tên → ID trong AccessControl
  const friends = await zaloClient.getFriendList();
  await accessCtrl.loadFriendsFromList(friends);

  // 5. Lắng nghe message
  zaloClient.onMessage(async (message: any) => {
    await handler.handle(message);
  });

  console.log('✅ Bot đang hoạt động! Nhấn Ctrl+C để dừng.');

  // Graceful shutdown
  process.on('SIGINT', () => { console.log('\n👋 Đang tắt bot...'); process.exit(0); });
  process.on('SIGTERM', () => { console.log('\n👋 SIGTERM received.'); process.exit(0); });

  // Global Error Handlers để tránh kẹt process
  process.on('uncaughtException', (err) => {
    console.error('❌ [Global] Uncaught Exception:', err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ [Global] Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
  });

  // Keep alive
  setInterval(() => {}, 60_000);
}

main().catch((err) => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
