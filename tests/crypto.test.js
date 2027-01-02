import { describe, it, expect } from 'vitest';
import { b64 } from '../js/crypto.js';

describe('b64', () => {
  it('decodes base64 to Uint8Array', () => {
    const arr = b64('AQID');
    expect(arr).toBeInstanceOf(Uint8Array);
    expect(Array.from(arr)).toEqual([1, 2, 3]);
  });
});
