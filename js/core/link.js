// link.js — a small gift inside a web address: #<type><base64url(bytes + crc8)>. Owner: C carry.
// Whatever arrives is hostile: read() returns null for anything odd, and a Reader never throws and never reads past the end.
import { LINK, LINK_MAX } from '../contract.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VAL = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) VAL[ABC.charCodeAt(i)] = i;
const TYPES = new Set(Object.values(LINK));

export function b64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = bytes.length - i, v = bytes[i] << 16 | (bytes[i + 1] || 0) << 8 | (bytes[i + 2] || 0);
    s += ABC[v >> 18] + ABC[v >> 12 & 63] + (n > 1 ? ABC[v >> 6 & 63] : '') + (n > 2 ? ABC[v & 63] : '');
  }
  return s;
}
/** Strict: only the 64 letters, no padding, unused bits must be zero. Otherwise null. */
export function unb64(s) {
  const n = s.length, r = n % 4; if (r === 1) return null;
  const out = new Uint8Array(Math.floor(n * 3 / 4)); let acc = 0, bits = 0, o = 0;
  for (let i = 0; i < n; i++) {
    const c = s.charCodeAt(i), v = c < 128 ? VAL[c] : -1; if (v < 0) return null;
    acc = (acc << 6 | v) & 0xffffff; bits += 6;
    if (bits >= 8) { bits -= 8; out[o++] = acc >> bits & 255; }
  }
  return acc & (1 << bits) - 1 ? null : out;
}
/** CRC-8 (polynomial 0x07) over the type letter and the bytes. */
export function crc8(type, bytes) {
  let c = 0xff; const step = b => { c ^= b; for (let k = 0; k < 8; k++) c = c & 128 ? (c << 1 ^ 7) & 255 : c << 1; };
  step(type.charCodeAt(0) & 255); for (let i = 0; i < bytes.length; i++) step(bytes[i]);
  return c;
}

/** Address of this page without query and hash + the gift. Throws RangeError when the type is unknown or the address would pass LINK_MAX. */
export function make(type, bytes, base) {
  if (!TYPES.has(type)) throw new RangeError('link type');
  const u = new URL(base || location.href), data = new Uint8Array(bytes.length + 1);
  u.search = u.hash = ''; u.username = u.password = '';
  data.set(bytes); data[bytes.length] = crc8(type, bytes);
  const url = u.href.replace(/[?#]+$/, '') + '#' + type + b64(data);
  if (url.length > LINK_MAX) throw new RangeError('link too long: ' + url.length);
  return url;
}
/** '#…' -> {type, bytes} | null. Never throws. */
export function read(hash = globalThis.location ? location.hash : '') {
  if (typeof hash !== 'string' || hash.length < 4 || hash.length > LINK_MAX) return null;
  const s = hash[0] === '#' ? hash.slice(1) : hash, type = s[0];
  if (!TYPES.has(type)) return null;
  const data = unb64(s.slice(1)); if (!data || !data.length) return null;
  const bytes = data.slice(0, -1);
  return crc8(type, bytes) === data[data.length - 1] ? { type, bytes } : null;
}

/* ───────── byte helpers ───────── */
const clean = s => s.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff\ufffd]/g, '');   // no control and no direction-flipping characters
const cut = (s, max) => { const a = Array.from(s); return a.length > max ? a.slice(0, max).join('') : s; };
export class Writer {
  constructor() { this.a = []; }
  get length() { return this.a.length; }
  u8(v) { this.a.push(Math.max(0, Math.min(255, Math.round(v) || 0))); return this; }
  u16(v) { v = Math.max(0, Math.min(65535, Math.round(v) || 0)); this.a.push(v >> 8, v & 255); return this; }
  varint(v) { v = Math.max(0, Math.min(4294967295, Math.floor(v) || 0)); while (v > 127) { this.a.push(v % 128 | 128); v = Math.floor(v / 128); } this.a.push(v); return this; }
  bytes(b) { for (let i = 0; i < b.length; i++) this.a.push(b[i] & 255); return this; }
  /** At most `max` characters (code points); the length is written in bytes. */
  str(s, max = 80) { const b = new TextEncoder().encode(cut(clean(String(s)), max)); return this.varint(b.length).bytes(b); }
  done() { return Uint8Array.from(this.a); }
}
/** After a bad or missing value `ok` is false and everything that follows reads as 0 / ''. Check `ok` once at the end, and the ranges yourself. */
export class Reader {
  constructor(bytes) { this.b = bytes instanceof Uint8Array ? bytes : new Uint8Array(0); this.i = 0; this.ok = true; }
  get left() { return this.ok ? this.b.length - this.i : 0; }
  fail(v) { this.ok = false; return v; }
  u8() { return this.left > 0 ? this.b[this.i++] : this.fail(0); }
  u16() { return this.left > 1 ? this.b[this.i++] << 8 | this.b[this.i++] : this.fail(0); }
  varint() {
    let v = 0;
    for (let k = 0; k < 5; k++) { if (this.left < 1) return this.fail(0); const c = this.b[this.i++]; v += (c & 127) * 2 ** (7 * k); if (c < 128) return v > 4294967295 ? this.fail(0) : v; }
    return this.fail(0);
  }
  bytes(n) { if (!Number.isInteger(n) || n < 0 || n > this.left) return this.fail(new Uint8Array(0)); const r = this.b.slice(this.i, this.i + n); this.i += n; return r; }
  str(max = 80) {
    const n = this.varint(); if (!this.ok || n > max * 4 || n > this.left) return this.fail('');
    try { const s = clean(new TextDecoder('utf-8', { fatal: true }).decode(this.bytes(n))); return Array.from(s).length > max ? this.fail('') : s; } catch (e) { return this.fail(''); }
  }
}
