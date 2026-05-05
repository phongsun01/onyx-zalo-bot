export interface BotConfig {
  // Onyx connection
  onyx: {
    url: string;           // http://localhost:3000
    apiKey: string;        // API key tạo trong Onyx Admin
    personaId: number;     // ID của Agent/Persona trong Onyx (0 = default)
  };

  // Zalo account
  zalo: {
    credentialsPath: string;  // ~/.onyx-zalo-bot/credentials/
    proxy?: string;            // optional: http://user:pass@host:port
  };

  // Access control (mượn concept từ zalo-personal)
  access: {
    dmPolicy: 'open' | 'allowlist' | 'pairing';
    groupPolicy: 'open' | 'allowlist' | 'denylist';
    allowFrom: string[];      // Tên hiển thị hoặc phone number
    denyFrom: string[];
    allowGroups: string[];    // Tên nhóm được phép
    denyGroups: string[];
    admins: string[];         // Danh sách ID hoặc tên quản trị viên
  };

  // Bot behavior
  behavior: {
    maxMessageLength: number;  // Tối đa ký tự 1 tin nhắn Zalo
    sessionTTLMinutes: number; // Onyx session tồn tại bao lâu
    typingIndicator: boolean;  // Gửi "đang nhập" khi xử lý
    mentionRequired: boolean;  // Trong nhóm: phải @mention bot mới reply
    mentionKeywords: string[]; // ["@bot", "@onyx", "@hỏi"]
    errorMessage: string;      // Tin nhắn khi có lỗi
    notFoundMessage: string;   // Khi Onyx không tìm thấy câu trả lời
  };
}
