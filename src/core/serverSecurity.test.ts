import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SlidingRateLimiter,
  buildTotpUri,
  computeTotpCode,
  consumeRecoveryCode,
  createAdminSetupToken,
  generateRecoveryCodes,
  generateTotpSecret,
  getSecurityHeaders,
  hashPasscodeScrypt,
  hashRecoveryCodes,
  isPrivateOrLoopbackIp,
  isSameOriginRequest,
  maskIpForAudit,
  resolveSafeChildPath,
  sanitizeField,
  signAdminToken,
  stripDangerousKeys,
  validatePublicMediaUrl,
  verifyAdminToken,
  verifyPasscodeScrypt,
  verifySetupToken,
  verifyTotpCode,
} from './serverSecurity';

test('scrypt passcode verification rejects mismatches', () => {
  const hash = hashPasscodeScrypt('world-calc-admin-2026');
  assert.equal(verifyPasscodeScrypt('world-calc-admin-2026', hash), true);
  assert.equal(verifyPasscodeScrypt('wrong-passcode', hash), false);
});

test('HMAC bearer token supports owner role, expires cleanly, rejects tampering, and enforces jti revocation', () => {
  const secret = 'server-security-test-secret-key-2026';
  const revoked = new Set<string>();
  const validToken = signAdminToken(secret, 120, { role: 'owner', mfaVerified: true });
  const expiredToken = signAdminToken(secret, -5);
  const verified = verifyAdminToken(validToken, secret, (jti) => revoked.has(jti));
  assert.equal(verified?.role, 'owner');
  assert.equal(verified?.mfa, true);
  assert.ok(verified?.jti);
  assert.equal(verifyAdminToken(expiredToken, secret), null);
  assert.equal(verifyAdminToken(`${validToken}tamper`, secret), null);

  revoked.add(verified!.jti);
  assert.equal(verifyAdminToken(validToken, secret, (jti) => revoked.has(jti)), null);
});

test('createAdminSetupToken and verifySetupToken enforce length and constant-time match', () => {
  const tok = createAdminSetupToken();
  assert.equal(tok.length, 48);
  assert.equal(verifySetupToken(tok, tok), true);
  assert.equal(verifySetupToken(`${tok.slice(0, -1)}x`, tok), false);
  assert.equal(verifySetupToken('short', 'short'), false);
  assert.equal(verifySetupToken('', tok), false);
});

test('RFC 6238 TOTP MFA generates valid Base32 secret, URI, and rejects stale/invalid codes', () => {
  const secret = generateTotpSecret();
  assert.match(secret, /^[A-Z2-7]+$/);
  const uri = buildTotpUri(secret, 'owner@worldcalc');
  assert.match(uri, /^otpauth:\/\/totp\//);

  const now = 1_750_000_000_000;
  const code = computeTotpCode(secret, now);
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyTotpCode(code, secret, now), true);
  assert.equal(verifyTotpCode(code, secret, now + 30_000), true); // +1 window allowed
  assert.equal(verifyTotpCode(code, secret, now + 120_000), false); // outside ±1 window rejected
  assert.equal(verifyTotpCode('abc123', secret, now), false);
});

test('Recovery codes burn on single use and ignore invalid guesses', () => {
  const codes = generateRecoveryCodes(4);
  assert.equal(codes.length, 4);
  const hashed = hashRecoveryCodes(codes);

  const miss = consumeRecoveryCode('00000-00000', hashed);
  assert.equal(miss.matched, false);
  assert.equal(miss.remainingHashes.length, 4);

  const hit = consumeRecoveryCode(codes[1].toLowerCase(), hashed);
  assert.equal(hit.matched, true);
  assert.equal(hit.remainingHashes.length, 3);

  // Re-using the burned recovery code must fail
  const replay = consumeRecoveryCode(codes[1], hit.remainingHashes);
  assert.equal(replay.matched, false);
});

test('stripDangerousKeys removes __proto__/constructor/prototype recursively', () => {
  const raw = JSON.parse('{"name":"ok","__proto__":{"polluted":true},"nested":{"constructor":{"x":1},"val":42}}');
  const cleaned = stripDangerousKeys(raw) as Record<string, unknown>;
  assert.equal(Object.prototype.hasOwnProperty.call(cleaned, '__proto__'), false);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal((cleaned.nested as Record<string, unknown>).val, 42);
  assert.equal(Object.prototype.hasOwnProperty.call(cleaned.nested as object, 'constructor'), false);
});

test('resolveSafeChildPath prevents directory traversal', () => {
  assert.ok(resolveSafeChildPath('/app/data', 'backup.json'));
  assert.equal(resolveSafeChildPath('/app/data', '../secret.json'), null);
  assert.equal(resolveSafeChildPath('/app/data', '/etc/passwd'), null);
});

test('isSameOriginRequest and security headers behave securely while allowing AI Studio preview framing', () => {
  assert.equal(isSameOriginRequest('https://worldcalc.pages.dev', 'worldcalc.pages.dev'), true);
  assert.equal(isSameOriginRequest('https://evil.example', 'worldcalc.pages.dev'), false);
  assert.equal(isSameOriginRequest(undefined, 'worldcalc.pages.dev'), true);
  const hdrs = getSecurityHeaders(true);
  assert.equal(hdrs['X-Content-Type-Options'], 'nosniff');
  assert.equal(hdrs['X-Frame-Options'], undefined);
  assert.match(hdrs['Content-Security-Policy'], /object-src 'none'/);
  assert.match(hdrs['Content-Security-Policy'], /frame-ancestors 'self' https:\/\/aistudio\.google\.com/);
  assert.equal(maskIpForAudit('192.168.1.5', 'salt-1').length, 12);
});

test('sanitizeField strips control characters and respects bounds', () => {
  assert.equal(sanitizeField('  abc\x00\x1fdef  ', 5), 'abcde');
});

test('SlidingRateLimiter blocks bursts above limit and resets after window', () => {
  const rl = new SlidingRateLimiter(2, 10_000);
  assert.equal(rl.consume('ip1', 1000).allowed, true);
  assert.equal(rl.consume('ip1', 2000).allowed, true);
  assert.equal(rl.consume('ip1', 3000).allowed, false);
  assert.equal(rl.consume('ip1', 15000).allowed, true);
});

test('SSRF guards block private/loopback/metadata IPs and non-http schemes while permitting public media URLs', () => {
  assert.equal(isPrivateOrLoopbackIp('127.0.0.1'), true);
  assert.equal(isPrivateOrLoopbackIp('10.0.0.5'), true);
  assert.equal(isPrivateOrLoopbackIp('169.254.169.254'), true);
  assert.equal(isPrivateOrLoopbackIp('172.16.0.1'), true);
  assert.equal(isPrivateOrLoopbackIp('192.168.1.1'), true);
  assert.equal(isPrivateOrLoopbackIp('::1'), true);
  assert.equal(isPrivateOrLoopbackIp('fc00::1'), true);
  assert.equal(isPrivateOrLoopbackIp('93.184.216.34'), false);

  assert.equal(validatePublicMediaUrl('http://localhost:3000/secret').ok, false);
  assert.equal(validatePublicMediaUrl('file:///etc/passwd').ok, false);
  assert.equal(validatePublicMediaUrl('http://169.254.169.254/latest/meta-data/').ok, false);
  const okRes = validatePublicMediaUrl('https://upload.wikimedia.org/wikipedia/commons/4/47/PNG_transparency_demonstration_1.png');
  assert.equal(okRes.ok, true);
  assert.match(getSecurityHeaders(false)['Permissions-Policy'], /microphone=\(self\)/);
  assert.match(getSecurityHeaders(false)['Permissions-Policy'], /camera=\(self\)/);
  assert.match(getSecurityHeaders(false)['Permissions-Policy'], /display-capture=\(self\)/);
});
