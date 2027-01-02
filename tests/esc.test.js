import { describe, it, expect } from 'vitest';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

describe('esc', () => {
  it('escapes HTML special characters', () => {
    expect(esc('a <b> & "c\'')).toBe('a &lt;b&gt; &amp; &quot;c&#39;');
  });
  it('handles null/undefined', () => {
    expect(esc(null)).toBe('');
    expect(esc(undefined)).toBe('');
  });
});
