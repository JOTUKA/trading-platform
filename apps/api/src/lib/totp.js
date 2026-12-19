import crypto from "crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function newSecret() {
  let bits = "";
  for (const b of crypto.randomBytes(20)) bits += b.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}

function b32decode(s) {
  let bits = "";
  for (const c of s) bits += B32.indexOf(c).toString(2).padStart(5, "0");
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function hotp(secret, counter) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", b32decode(secret)).update(buf).digest();
  const o = h[19] & 0xf;
  const code = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(code % 1_000_000).padStart(6, "0");
}

// Returns the matching 30-second step number, or null
export function verifyTotp(secret, token) {
  const t = String(token || "");
  if (!/^\d{6}$/.test(t)) return null;
  const step = Math.floor(Date.now() / 30000);
  for (const w of [-1, 0, 1]) {
    if (crypto.timingSafeEqual(Buffer.from(hotp(secret, step + w)), Buffer.from(t))) return step + w;
  }
  return null;
}

export function keyUri(issuer, email, secret) {
  const i = encodeURIComponent(issuer);
  return `otpauth://totp/${i}:${encodeURIComponent(email)}?secret=${secret}&issuer=${i}&algorithm=SHA1&digits=6&period=30`;
}
