import { createHash, randomBytes } from 'crypto';
import { writeFileSync } from 'fs';

const k = 'on_' + randomBytes(32).toString('base64url');
const h = createHash('sha256').update(k).digest('hex');
const b = k.slice(3);
const d = 'on_' + b.slice(0, 4) + '****' + b.slice(-4);

writeFileSync('apikey_result.txt', `KEY=${k}\nHASH=${h}\nDISP=${d}\n`);
