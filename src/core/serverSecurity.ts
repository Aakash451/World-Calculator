import crypto from 'node:crypto';
import path from 'node:path';

export function sanitizeField(val: unknown, maxLen = 500): string {
  return String(val ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function hashPasscodeScrypt(passcode: string, salt = crypto.randomBytes(16).toString('hex')): string {
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscodeScrypt(passcode: string, stored: string): boolean {
  const [salt, hexHash] = stored.split(':');
  if (!salt || !hexHash) return false;
  try {
    const derived = crypto.scryptSync(passcode, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyEnvPasscode(entered: string, expectedEnv: string): boolean {
  const a = crypto.createHash('sha256').update(entered).digest();
  const b = crypto.createHash('sha256').update(expectedEnv).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createAdminSetupToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function verifySetupToken(entered: string, expected: string): boolean {
  if (!entered || !expected || entered.length < 12 || expected.length < 12) {
    return false;
  }
  const a = crypto.createHash('sha256').update(entered).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export type OwnerRole = 'owner' | 'admin';

export interface AdminTokenPayload {
  sub: 'owner' | 'admin';
  role: OwnerRole;
  jti: string;
  mfa: boolean;
  iat: number;
  exp: number;
}

export function signAdminToken(
  secret: string,
  ttlSeconds = 7200,
  options?: { role?: OwnerRole; mfaVerified?: boolean; jti?: string }
): string {
  const now = Math.floor(Date.now() / 1000);
  const role: OwnerRole = options?.role ?? 'owner';
  const payload: AdminTokenPayload = {
    sub: role,
    role,
    jti: options?.jti ?? crypto.randomBytes(16).toString('hex'),
    mfa: Boolean(options?.mfaVerified),
    iat: now,
    exp: now + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAdminToken(
  token: string,
  secret: string,
  isRevoked?: (jti: string) => boolean
): AdminTokenPayload | null {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  try {
    const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AdminTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if ((payload.role !== 'owner' && payload.role !== 'admin') || !payload.exp || payload.exp <= now || !payload.jti) {
      return null;
    }
    if (isRevoked && isRevoked(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// ============================================================================
// Pure RFC 6238 TOTP Multi-Factor Authentication (Zero Extra Dependencies)
// ============================================================================
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

export function base32Decode(str: string): Buffer {
  const cleaned = str.toUpperCase().replace(/[\s=]+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error('Invalid Base32 character in TOTP secret.');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

export function buildTotpUri(secret: string, accountLabel = 'owner@worldcalculator.app', issuer = 'WORLD CALCULATOR'): string {
  const label = encodeURIComponent(`${issuer}:${accountLabel}`);
  return `otpauth://totp/${label}?secret=${encodeURIComponent(secret)}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function computeTotpCode(secret: string, timestampMs = Date.now(), stepSeconds = 30): string {
  const key = base32Decode(secret);
  const counter = Math.floor(timestampMs / 1000 / stepSeconds);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter), 0);
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binCode % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(
  code: string,
  secret: string,
  timestampMs = Date.now(),
  windowSteps = 1,
  stepSeconds = 30
): boolean {
  const clean = sanitizeField(code, 16).replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean) || !secret) return false;
  try {
    const codeBuf = Buffer.from(clean);
    for (let w = -windowSteps; w <= windowSteps; w++) {
      const candidate = computeTotpCode(secret, timestampMs + w * stepSeconds * 1000, stepSeconds);
      const candBuf = Buffer.from(candidate);
      if (candBuf.length === codeBuf.length && crypto.timingSafeEqual(codeBuf, candBuf)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

// ============================================================================
// Single-Use Owner Recovery Codes
// ============================================================================
export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(5).toString('hex').toUpperCase();
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5, 10)}`);
  }
  return codes;
}

export function hashRecoveryCode(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return crypto.createHash('sha256').update(`wc-recovery:${normalized}`).digest('hex');
}

export function hashRecoveryCodes(codes: string[]): string[] {
  return codes.map(hashRecoveryCode);
}

export function consumeRecoveryCode(
  entered: string,
  storedHashes: string[]
): { matched: boolean; remainingHashes: string[] } {
  const clean = sanitizeField(entered, 40).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 8 || !Array.isArray(storedHashes) || storedHashes.length === 0) {
    return { matched: false, remainingHashes: storedHashes };
  }
  const targetHash = crypto.createHash('sha256').update(`wc-recovery:${clean}`).digest('hex');
  const targetBuf = Buffer.from(targetHash, 'hex');
  let matchIdx = -1;
  for (let i = 0; i < storedHashes.length; i++) {
    try {
      const candBuf = Buffer.from(storedHashes[i], 'hex');
      if (candBuf.length === targetBuf.length && crypto.timingSafeEqual(targetBuf, candBuf)) {
        matchIdx = i;
        break;
      }
    } catch {
      // ignore malformed hash entry
    }
  }
  if (matchIdx === -1) {
    return { matched: false, remainingHashes: storedHashes };
  }
  return {
    matched: true,
    remainingHashes: storedHashes.filter((_, idx) => idx !== matchIdx),
  };
}

// ============================================================================
// Security Audit, CSRF/Origin Guard, Path Confinement & Backup Sanitization
// ============================================================================
export function maskIpForAudit(ip: string, secretSalt: string): string {
  const clean = sanitizeField(ip || 'unknown', 64);
  return crypto.createHmac('sha256', secretSalt).update(clean).digest('hex').slice(0, 12);
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function stripDangerousKeys<T>(input: T): T {
  if (input === null || typeof input !== 'object') return input;
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  const safeObj: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    safeObj[k] = stripDangerousKeys(v);
  }
  return safeObj as T;
}

export function resolveSafeChildPath(baseDir: string, relativePath: string): string | null {
  const resolvedBase = path.resolve(baseDir);
  const candidate = path.resolve(resolvedBase, relativePath);
  if (candidate === resolvedBase || candidate.startsWith(resolvedBase + path.sep)) {
    return candidate;
  }
  return null;
}

export function isSameOriginRequest(originHeader: string | undefined, hostHeader: string | undefined): boolean {
  if (!originHeader) return true; // non-browser / direct curl / SSR calls without Origin header
  if (!hostHeader) return false;
  try {
    const parsed = new URL(originHeader);
    return parsed.host.toLowerCase() === hostHeader.toLowerCase();
  } catch {
    return false;
  }
}

export function getSecurityHeaders(isProd: boolean): Record<string, string> {
  const scriptSrc = isProd
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";
  const csp = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "connect-src 'self' https: ws: wss: blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'self' https://aistudio.google.com https://*.aistudio.google.com https://*.google.com https://*.googleusercontent.com",
  ].join('; ');

  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Content-Security-Policy': csp,
  };
}

export function isPrivateOrLoopbackIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!clean) return true;
  if (clean === '::1' || clean === '::' || clean === '0:0:0:0:0:0:0:1') return true;
  if (clean.startsWith('::ffff:')) {
    return isPrivateOrLoopbackIp(clean.slice(7));
  }
  if (/^(fc|fd)[0-9a-f]{2}:/i.test(clean) || /^fe[89ab][0-9a-f]:/i.test(clean)) {
    return true;
  }
  const v4 = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b, c, d] = [Number(v4[1]), Number(v4[2]), Number(v4[3]), Number(v4[4])];
    if ([a, b, c, d].some((n) => n < 0 || n > 255)) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }
  return false;
}

export function validatePublicMediaUrl(rawUrl: string): {
  ok: boolean;
  url?: string;
  hostname?: string;
  error?: string;
} {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { ok: false, error: 'Enter a valid public https:// or http:// URL.' };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid URL syntax. Start with https:// or http://' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only http:// and https:// public URLs are allowed.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    isPrivateOrLoopbackIp(host)
  ) {
    return { ok: false, error: 'Private, loopback, or internal network addresses are blocked for security.' };
  }
  return { ok: true, url: parsed.toString(), hostname: host };
}

export class SlidingRateLimiter {
  private hits = new Map<string, number[]>();

  constructor(private readonly maxAttempts: number, private readonly windowMs: number) {}

  consume(key: string, now = Date.now()): { allowed: boolean; remaining: number } {
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= this.maxAttempts) {
      this.hits.set(key, recent);
      return { allowed: false, remaining: 0 };
    }
    recent.push(now);
    this.hits.set(key, recent);
    return { allowed: true, remaining: Math.max(0, this.maxAttempts - recent.length) };
  }

  reset(key: string): void {
    this.hits.delete(key);
  }
}
