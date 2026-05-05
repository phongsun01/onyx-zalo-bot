import path from 'node:path';
import os from 'node:os';

export const DEFAULT_CONFIG_DIR = path.join(os.homedir(), '.onyx-zalo-bot');
export const DEFAULT_CONFIG_PATH = path.join(DEFAULT_CONFIG_DIR, 'config.json');
export const DEFAULT_CREDENTIALS_DIR = path.join(DEFAULT_CONFIG_DIR, 'credentials');
export const DEFAULT_CREDENTIALS_PATH = path.join(DEFAULT_CREDENTIALS_DIR, 'default.json');
export const DEFAULT_SESSIONS_PATH = path.join(DEFAULT_CONFIG_DIR, 'sessions.json');
export const DEFAULT_PAIRING_PATH = path.join(DEFAULT_CONFIG_DIR, 'pairing.json');

export const DEFAULT_CONFIG = {
  onyx: {
    url: 'http://localhost:3000',
    apiKey: '',
    personaId: 0,
  },
  zalo: {
    credentialsPath: DEFAULT_CREDENTIALS_PATH,
    proxy: undefined,
  },
  access: {
    dmPolicy: 'allowlist' as const,
    groupPolicy: 'allowlist' as const,
    allowFrom: [],
    denyFrom: [],
    allowGroups: [],
    denyGroups: [],
    admins: [],
  },
  behavior: {
    maxMessageLength: 2000,
    sessionTTLMinutes: 60,
    typingIndicator: false,
    mentionRequired: true,
    mentionKeywords: ['@bot', '@onyx', '@hỏi'],
    errorMessage: '❌ Có lỗi xảy ra, vui lòng thử lại sau.',
    notFoundMessage: '🤔 Tôi không tìm thấy thông tin liên quan. Hãy thử câu hỏi khác.',
  },
};
