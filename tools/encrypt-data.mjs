#!/usr/bin/env node
/**
 * 把你的日程数据加密成 data.enc.json（页面只解密这个密文文件）。
 *
 * 用法：
 *   node tools/encrypt-data.mjs data.json            # 加密，输出 data.enc.json
 *   node tools/encrypt-data.mjs data.json out.json   # 指定输出文件
 *   node tools/encrypt-data.mjs --decrypt data.enc.json   # 解密验证（打印明文）
 *
 * 口令来源（按优先级）：
 *   1. 环境变量 SCHEDULE_PASSPHRASE
 *   2. 交互输入（终端里手动敲）
 * 不要把口令写进任何会提交到 Git 的文件。
 *
 * 加密方案与 index.html 完全一致：
 *   PBKDF2(SHA-256, 200000 次, 随机 16 字节盐) 派生 256 位密钥
 *   AES-256-GCM(随机 12 字节 IV) 加密，密文尾部附 16 字节认证标签
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, pbkdf2Sync, createCipheriv, createDecipheriv } from 'node:crypto';
import { createInterface } from 'node:readline';

const ITERATIONS = 200000;

async function getPassphrase() {
  if (process.env.SCHEDULE_PASSPHRASE) return process.env.SCHEDULE_PASSPHRASE;
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  const pw = await new Promise(res => rl.question('请输入口令（不会保存到文件）: ', res));
  rl.close();
  if (!pw.trim()) { console.error('口令不能为空'); process.exit(1); }
  return pw.trim();
}

function encrypt(plainBuf, pw) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = pbkdf2Sync(pw, salt, ITERATIONS, 32, 'sha256');
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plainBuf), cipher.final(), cipher.getAuthTag()]);
  return {
    v: 1,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    ct: ct.toString('base64'),
    updated: new Date().toISOString().slice(0, 10),
  };
}

function decrypt(blob, pw) {
  const salt = Buffer.from(blob.salt, 'base64');
  const iv = Buffer.from(blob.iv, 'base64');
  const raw = Buffer.from(blob.ct, 'base64');
  const tag = raw.subarray(raw.length - 16);
  const ct = raw.subarray(0, raw.length - 16);
  const key = pbkdf2Sync(pw, salt, ITERATIONS, 32, 'sha256');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]);
}

const args = process.argv.slice(2);
const decryptMode = args[0] === '--decrypt';
const input = decryptMode ? args[1] : args[0];
const output = decryptMode ? null : (args[1] || 'data.enc.json');

if (!input) {
  console.error('用法: node tools/encrypt-data.mjs <data.json> [输出文件]');
  console.error('      node tools/encrypt-data.mjs --decrypt <data.enc.json>');
  process.exit(1);
}

const pw = await getPassphrase();

if (decryptMode) {
  const blob = JSON.parse(readFileSync(input, 'utf8'));
  try {
    process.stdout.write(decrypt(blob, pw).toString('utf8') + '\n');
  } catch {
    console.error('解密失败：口令不对，或文件已损坏');
    process.exit(1);
  }
} else {
  const plain = readFileSync(input);
  JSON.parse(plain.toString('utf8')); // 先校验是合法 JSON，避免加密了个坏文件
  const blob = encrypt(plain, pw);
  writeFileSync(output, JSON.stringify(blob));
  console.log(`已加密 ${input} -> ${output}（${blob.ct.length} 字符密文，更新日期 ${blob.updated}）`);
  console.log('把 data.enc.json 和 index.html 等文件一起部署即可；明文 data.json 不要上传。');
}
