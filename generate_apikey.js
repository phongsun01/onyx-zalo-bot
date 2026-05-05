// Chạy script này để tạo API key cho Onyx Zalo Bot
// Usage: node generate_apikey.js
//
// Sau đó copy RAW_KEY vào config, và chạy SQL INSERT bên dưới

const crypto = require('crypto');
const fs = require('fs');

// Tạo key theo format Onyx: prefix "on_" + random
const rawKey = 'on_' + crypto.randomBytes(32).toString('base64url');
const hashed = crypto.createHash('sha256').update(rawKey).digest('hex');
const body = rawKey.slice(3); // bỏ "on_"
const display = 'on_' + body.slice(0, 4) + '****' + body.slice(-4);

const email = 'phongbvsn@gmail.com'; // đổi nếu cần

const sql = `
-- Chạy lệnh này trong psql để tạo API key:
-- docker exec -it onyx-relational_db-1 psql -U postgres -d postgres

INSERT INTO api_key (hashed_api_key, api_key_display, user_id, name, created_at)
SELECT
  '${hashed}',
  '${display}',
  id,
  'onyx-zalo-bot',
  NOW()
FROM public.user
WHERE email = '${email}';

-- Xác nhận:
SELECT id, api_key_display, name, created_at FROM api_key ORDER BY id DESC LIMIT 3;
`;

fs.writeFileSync('apikey_result.txt',
  `RAW_KEY=${rawKey}\nHASH=${hashed}\nDISPLAY=${display}\n\nSQL:\n${sql}`
);

// Cũng in ra màn hình
require('fs').appendFileSync('CON', `\n=== ONYX API KEY ===\nRAW_KEY: ${rawKey}\nDISPLAY: ${display}\n====================\n`);
