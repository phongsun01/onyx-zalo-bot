# Onyx Zalo Bot

> Zalo bot cho Onyx AI — tương đương Discord Bot, chạy trên Zalo Personal Account  
> Dựa trên [zca-js](https://github.com/RFS-ADRENO/zca-js)

---

## Yêu cầu
- Node.js >= 20
- Onyx AI đang chạy (local hoặc server)
- API Key từ Onyx Admin Panel
- Tài khoản Zalo riêng cho bot (khuyến nghị)

## Cài đặt nhanh

```bash
# 1. Cài dependencies
npm install

# 2. Build
npm run build

# 3. Cấu hình
npm run setup
# Wizard sẽ hỏi: Onyx URL, API Key, Persona ID, DM policy, danh sách được phép

# 4. Đăng nhập Zalo (quét QR)
npm run login

# 5. Chạy bot
npm start
```

## Cấu hình

Config lưu tại `~/.onyx-zalo-bot/config.json`. Xem `config.example.json` để tham khảo.

### dmPolicy
- `open` — Ai cũng được nhắn tin
- `allowlist` — Chỉ những người trong `allowFrom`
- `pairing` — Cần admin xác nhận

### groupPolicy
- `open` — Tất cả nhóm
- `allowlist` — Chỉ nhóm trong `allowGroups`
- `denylist` — Tất cả trừ nhóm trong `denyGroups`

## Lệnh trong chat

| Lệnh | Mô tả |
|---|---|
| `/reset` hoặc `/mới` | Bắt đầu conversation mới với Onyx |
| `/help` | Hiện hướng dẫn |
| `@bot câu hỏi` | Hỏi Onyx (trong nhóm) |

## Cấu trúc

```
src/
├── config/        # Types, constants, ConfigManager
├── zalo/          # ZaloClient (zca-js wrapper), AccessControl, credentials
├── onyx/          # OnyxAPIClient, SessionManager
├── bot/           # MessageHandler (orchestrator)
└── cli/           # setup.ts, login.ts
```

## Nguồn gốc code

| Phần | Nguồn |
|---|---|
| Credentials store (0600) | [zalo-personal/credentials.ts](https://github.com/caochitam/zalo-personal) |
| QR Login flow + imageMetadataGetter | [zalo-personal/zalo-client.ts](https://github.com/caochitam/zalo-personal) |
| Access control concept | [zalo-personal](https://github.com/caochitam/zalo-personal) |
| Credential store 0600 pattern | [zalo-agent-cli](https://github.com/PhucMPham/zalo-agent-cli) |
| OnyxAPIClient, SessionManager, MessageHandler | Viết mới |

## Lưu ý bảo mật

- Credentials Zalo lưu tại `~/.onyx-zalo-bot/credentials/default.json` với permission 0600
- API Key Onyx lưu trong config.json — **không commit lên git**
- Nên dùng tài khoản Zalo riêng cho bot, không dùng TK cá nhân
