/**
 * CLI login - quét QR để đăng nhập Zalo và lưu credentials
 * Chạy: npm run login
 */
import { ConfigManager } from '../config/ConfigManager.js';
import { ZaloClient } from '../zalo/ZaloClient.js';

async function login() {
  console.log('🔐 Onyx Zalo Bot — Đăng nhập Zalo');
  console.log('=====================================\n');

  const config = ConfigManager.load();
  const client = new ZaloClient(config);

  console.log('📱 Đang tạo QR...');
  await client.loginWithQR();

  console.log('\n✅ Đăng nhập thành công!');
  console.log(`   UID: ${client.uid}`);
  console.log('\n▶  Khởi động bot: npm start');
  process.exit(0);
}

login().catch((err) => {
  console.error('❌ Login error:', err.message);
  process.exit(1);
});
