/* 解密逻辑：PBKDF2(SHA-256, 20万次) 派生密钥 + AES-256-GCM — 纯客户端 */
export const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function decrypt(blob, pw) {
  const km = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: b64(blob.salt), iterations: 200000, hash: 'SHA-256' },
    km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64(blob.iv) }, key, b64(blob.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

export async function loadData() {
  try {
    const r = await fetch('data.enc.json', { cache: 'no-cache' });
    if (r.ok) {
      const b = await r.json();
      try { localStorage.setItem('encCache', JSON.stringify(b)); } catch { /* intentional no-op */ }
      return b;
    }
  } catch (e) { /* 离线：走缓存 */ }
  const c = localStorage.getItem('encCache');
  return c ? JSON.parse(c) : null;
}

export async function tryUnlock(pw) {
  const blob = await loadData();
  if (!blob) throw new Error('nodata');
  const D = await decrypt(blob, pw);
  try { localStorage.setItem('pw', pw); } catch { /* intentional no-op */ }
  return { D, blob };
}
