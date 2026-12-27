#!/usr/bin/env node
/* 自测：JS 语法、manifest 合法性、加密往返、错误口令拒绝、示例密文可解密 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? '✅' : '❌'} ${name}`); };

/* 1. index.html 内嵌 JS 语法 */
const html = readFileSync(join(root, 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
try { new Function(script.replace(/'use strict';/, '')); ok('index.html 内嵌 JS 语法', true); }
catch (e) { ok('index.html 内嵌 JS 语法: ' + e.message, false); }

/* 2. sw.js 与工具脚本语法 */
for (const f of ['sw.js', 'tools/encrypt-data.mjs']) {
  try { execFileSync('node', ['--check', join(root, f)]); ok(`${f} 语法`, true); }
  catch { ok(`${f} 语法`, false); }
}

/* 3. manifest 合法且含必需字段 */
try {
  const m = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  ok('manifest JSON 合法且字段齐全',
     !!(m.name && m.short_name && m.start_url && m.display && m.icons.length >= 2));
} catch { ok('manifest JSON 合法且字段齐全', false); }

/* 4. 示例数据合法 */
const example = readFileSync(join(root, 'data.example.json'), 'utf8');
try {
  const d = JSON.parse(example);
  ok('data.example.json 结构完整', !!(d.meta && d.exams && d.timetable && d.semesters && d.checklist));
} catch { ok('data.example.json 结构完整', false); }

/* 5. 加密工具往返：加密示例数据再解密，应与原文一致 */
const tmp = mkdtempSync(join(tmpdir(), 'schedule-test-'));
const encOut = join(tmp, 'data.enc.json');
const env = { ...process.env, SCHEDULE_PASSPHRASE: 'test-passphrase-123' };
execFileSync('node', [join(root, 'tools/encrypt-data.mjs'),
                      join(root, 'data.example.json'), encOut], { env });
const decrypted = execFileSync('node', [join(root, 'tools/encrypt-data.mjs'),
                                        '--decrypt', encOut], { env }).toString();
ok('加密工具往返加解密一致', JSON.parse(decrypted).meta.school === JSON.parse(example).meta.school);

/* 6. 错误口令必须被拒绝 */
let rejected = false;
try {
  execFileSync('node', [join(root, 'tools/encrypt-data.mjs'), '--decrypt', encOut],
               { env: { ...process.env, SCHEDULE_PASSPHRASE: 'wrong-password' }, stdio: 'pipe' });
} catch { rejected = true; }
ok('错误口令被拒绝', rejected);

/* 7. 仓库自带示例密文可用 demo1234 解密（与 README 一致） */
const demo = execFileSync('node', [join(root, 'tools/encrypt-data.mjs'), '--decrypt',
                                   join(root, 'data.enc.json')],
                          { env: { ...process.env, SCHEDULE_PASSPHRASE: 'demo1234' } }).toString();
ok('示例密文可用 demo1234 解密', JSON.parse(demo).meta.school === '示例大学');

/* 8. 浏览器端解密逻辑与工具互通（WebCrypto 模拟 index.html 的 decrypt） */
const blob = JSON.parse(readFileSync(join(root, 'data.enc.json'), 'utf8'));
const b64 = s => Uint8Array.from(Buffer.from(s, 'base64'));
const km = await crypto.subtle.importKey('raw', new TextEncoder().encode('demo1234'),
                                         'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt: b64(blob.salt), iterations: 200000, hash: 'SHA-256' },
  km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(blob.iv) }, key, b64(blob.ct));
ok('WebCrypto 可解密工具生成的密文',
   JSON.parse(new TextDecoder().decode(pt)).exams.length > 0);

console.log(`\n${pass} 通过, ${fail} 失败`);
process.exit(fail ? 1 : 0);
