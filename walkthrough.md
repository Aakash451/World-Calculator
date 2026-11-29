# Security Summary

## Audit Scope & Threat Model
- **Target Platform**: World Calculator (`server.ts` Express API + React/Vite SPA + `export-nextjs/` Cloudflare Pages static export).
- **Primary Security Boundaries**:
  1. **Owner-Only Administrative Plane (`/admin`, `/api/admin/*`)**: Controls tool additions, edits, soft-archiving/restoring, category overrides, translation overrides, site SEO configuration, backup export/restore, problem inbox deletion, and audit logs.
  2. **Public Feedback Intake (`/api/report`)**: Accepts user-submitted feedback/bug reports with honeypot filtering, sliding-window rate limiting, and field sanitization (`aakashsuryavanshi860@gmail.com`).
  3. **Client Browser Sandbox**: Executes all mathematical expressions, audio synthesis, Canvas image/video rendering, `pdf-lib` PDF transformations, and Web Crypto SHA-256 file hashing locally without server upload.

## Implemented Controls & Mitigations
1. **Owner-Only RBAC & Session Revocation (`src/core/serverSecurity.ts`, `server.ts`)**:
   - Passcodes hashed via `crypto.scryptSync` (16-byte random salt, `timingSafeEqual` verification).
   - HMAC-SHA256 bearer tokens include `role: 'owner'`, unique `jti`, `iat`, and `exp`.
   - `POST /api/admin/logout` revokes active `jti` identifiers; password resets/changes and MFA toggles advance `revokedBeforeSec`, immediately invalidating older tokens.
2. **RFC 6238 TOTP Multi-Factor Authentication & Single-Use Recovery Codes**:
   - Pure Node `crypto` HMAC-SHA1 TOTP (`generateTotpSecret`, `buildTotpUri`, `verifyTotpCode` with ±1 step drift tolerance) paired with `qrcode` QR URI generation.
   - 8 cryptographically random recovery codes stored solely as SHA-256 hashes; consumed codes are burned permanently on use (`consumeRecoveryCode`), supporting both MFA recovery and verified password resets (`POST /api/admin/password/reset`).
3. **CSRF, Prototype Pollution, Headers & Media Safety**:
   - `isSameOriginRequest` blocks cross-origin state-changing `/api/*` requests.
   - `stripDangerousKeys` recursively removes `__proto__`, `constructor`, and `prototype` from JSON backup imports and payloads.
   - HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, CSP directives).
   - Strict `eval()` / `new Function()` prohibition preserved across the expression parser and custom formula runner.
   - Browser upload caps enforced (`25 MiB` media/PDF cap, `50 MiB` Web Crypto streaming hash cap) with `URL.revokeObjectURL` cleanup.
   - Audit logs store salted/truncated SHA-256 IP fingerprints (`maskIpForAudit`) rather than plaintext visitor IP addresses.

## Dependency Audit
- Executed `bun audit`: **0 known vulnerabilities across 270 checked packages**.

---

## PoC Verification

### 1. Automated Cryptographic & Auth Regression Suite (`src/core/serverSecurity.test.ts` + `src/core/smtpClient.test.ts`)
Verified 13 passing assertions covering:
- `scrypt` passcode verification rejects incorrect credentials with constant-time comparison.
- HMAC-SHA256 token verification rejects tampered signatures, enforces `owner` role, expires accurately, and honors `jti` token revocation after sign-out.
- RFC 6238 TOTP generates valid Base32 secrets/URIs, accepts current codes, and rejects out-of-window or invalid codes.
- Single-use recovery codes succeed once and reject immediate replay attempts.
- `stripDangerousKeys` strips nested prototype pollution payloads (`__proto__`, `constructor`, `prototype`).
- `resolveSafeChildPath` blocks directory traversal (`../`) escape attempts.
- `isSameOriginRequest` rejects mismatched cross-origin requests.

### 2. Automated Platform & Expansion Verification (`tests/phase3Expansion.test.ts`)
- Confirmed duplicate engine (`checkToolDuplicate`) blocks ID collisions, URL slug collisions, and region/language wrapper clones (`"Percentage Calculator Hindi 2026"` -> rejected).
- Confirmed binary PDF round-trip via `pdf-lib`, PCM16 WAV RIFF/WAVE generation, SRT/VTT shifting, 36 currencies, and 107 world languages with RTL metadata (`ar`, `ur`, `he`, `fa`, `dv`, `ku`, `ps`, `sd`, `ug`, `yi`).
