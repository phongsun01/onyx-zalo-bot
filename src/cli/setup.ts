import readline from 'node:readline';
import fs from 'node:fs';
import path from 'node:path';
import { ConfigManager } from '../config/ConfigManager.js';
import { DEFAULT_CONFIG, DEFAULT_CONFIG_PATH, DEFAULT_CREDENTIALS_PATH } from '../config/constants.js';
import { BotConfig } from '../config/types.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function ask(question: string, defaultVal = ''): Promise<string> {
  return new Promise((resolve) => {
    const hint = defaultVal ? ` (mặc định: ${defaultVal})` : '';
    rl.question(`${question}${hint}: `, (answer) => {
      resolve(answer.trim() || defaultVal);
    });
  });
}

async function setup() {
  console.log('\n🔧 Onyx Zalo Bot — Setup Wizard\n');
  ConfigManager.createDefaultDirs();

  const onyxUrl     = await ask('URL của Onyx', DEFAULT_CONFIG.onyx.url);
  const apiKey      = await ask('API Key của Onyx (tạo tại Admin → API Keys)');
  const personaIdS  = await ask('Persona ID (0 = default)', '0');
  const dmPolicy    = await ask('DM policy (open/allowlist/pairing)', 'allowlist') as BotConfig['access']['dmPolicy'];
  const groupPolicy = await ask('Group policy (open/allowlist/denylist)', 'allowlist') as BotConfig['access']['groupPolicy'];
  const allowFrom   = await ask('Danh sách được phép DM (tên hoặc SĐT, cách nhau bởi dấu phẩy)', '');
  const allowGroups = await ask('Danh sách nhóm được phép (tên nhóm, cách nhau bởi dấu phẩy)', '');
  const mentionKw   = await ask('Từ khóa @mention trong nhóm', '@bot,@onyx,@hỏi');

  const config: BotConfig = {
    onyx: {
      url: onyxUrl,
      apiKey,
      personaId: parseInt(personaIdS) || 0,
    },
    zalo: {
      credentialsPath: DEFAULT_CREDENTIALS_PATH,
    },
    access: {
      dmPolicy,
      groupPolicy,
      allowFrom: allowFrom ? allowFrom.split(',').map(s => s.trim()).filter(Boolean) : [],
      denyFrom: [],
      allowGroups: allowGroups ? allowGroups.split(',').map(s => s.trim()).filter(Boolean) : [],
      denyGroups: [],
      admins: [],
    },
    behavior: {
      ...DEFAULT_CONFIG.behavior,
      mentionKeywords: mentionKw.split(',').map(s => s.trim()).filter(Boolean),
    },
  };

  ConfigManager.save(config, DEFAULT_CONFIG_PATH);

  console.log('\n✅ Setup hoàn tất!');
  console.log('\n📋 Bước tiếp theo:');
  console.log('  1. npm run login   → Đăng nhập Zalo (quét QR)');
  console.log('  2. npm start       → Khởi động bot');

  rl.close();
}

setup().catch((err) => {
  console.error('❌ Setup error:', err);
  rl.close();
  process.exit(1);
});
