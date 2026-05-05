import fs from 'node:fs';
import path from 'node:path';
import { BotConfig } from './types.js';
import { DEFAULT_CONFIG, DEFAULT_CONFIG_PATH, DEFAULT_CONFIG_DIR } from './constants.js';

export class ConfigManager {
  static load(configPath = DEFAULT_CONFIG_PATH): BotConfig {
    if (!fs.existsSync(configPath)) {
      console.error(`❌ Không tìm thấy config tại: ${configPath}`);
      console.error(`   Chạy: npm run setup`);
      process.exit(1);
    }
    try {
      const raw = fs.readFileSync(configPath, 'utf8');
      const parsed = JSON.parse(raw);
      // Deep merge đơn giản cho các object lồng nhau 1 cấp
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        onyx: { ...DEFAULT_CONFIG.onyx, ...parsed.onyx },
        zalo: { ...DEFAULT_CONFIG.zalo, ...parsed.zalo },
        access: { ...DEFAULT_CONFIG.access, ...parsed.access },
        behavior: { ...DEFAULT_CONFIG.behavior, ...parsed.behavior },
      };
    } catch (err) {
      console.error(`❌ Lỗi đọc config: ${err}`);
      process.exit(1);
    }
  }

  static save(config: BotConfig, configPath = DEFAULT_CONFIG_PATH): void {
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
    console.log(`✅ Config đã lưu: ${configPath}`);
  }

  static exists(configPath = DEFAULT_CONFIG_PATH): boolean {
    return fs.existsSync(configPath);
  }

  static createDefaultDirs(): void {
    const dirs = [DEFAULT_CONFIG_DIR, path.join(DEFAULT_CONFIG_DIR, 'credentials')];
    for (const dir of dirs) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}
