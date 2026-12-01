import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import QRCode from 'qrcode';
import {
  CATEGORIES,
  applyAdminOverrides,
  getAllTools,
  getCategoryBySlug,
  getToolByPath,
  validateRegistry,
} from './src/core/registry';
import {
  AdminToolOverride,
  AuditLogEntry,
  CategoryOverride,
  CustomExpressionToolSpec,
  OwnerSiteConfig,
  ProblemReport,
  TranslationOverrideEntry,
} from './src/core/types';
import {
  buildTotpUri,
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
  sanitizeField,
  signAdminToken,
  SlidingRateLimiter,
  stripDangerousKeys,
  validatePublicMediaUrl,
  verifyAdminToken,
  verifyEnvPasscode,
  verifyPasscodeScrypt,
  verifySetupToken,
  verifyTotpCode,
} from './src/core/serverSecurity';
import { analyzeInventoryAndDiscovery, checkToolDuplicate } from './src/core/discovery/toolDiscovery';
import { sendSmtpMail } from './src/core/smtpClient';
import { DEFAULT_PRODUCTION_SITE_URL, STATIC_PUBLIC_PATHS, generateMultiSitemaps, generateRobotsTxt, stripHiPrefix } from './src/core/seo';
import { runSeoAndInventoryGeneration } from './scripts/generate-seo-and-inventory';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, '.data');
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
const OVERRIDES_FILE = path.join(DATA_DIR, 'tool-overrides.json');
const REPORTS_FILE = path.join(DATA_DIR, 'wc-reports.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit-log.json');
const SITE_CONFIG_FILE = path.join(DATA_DIR, 'site-config.json');
const TARGET_CONTACT_EMAIL = 'aakashsuryavanshi860@gmail.com';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface StoredAdminAuth {
  hash?: string;
  createdAt?: string;
  updatedAt?: string;
  totpEnabled?: boolean;
  totpSecret?: string;
  totpPendingSecret?: string;
  recoveryCodeHashes?: string[];
  revokedBeforeSec?: number;
}

interface StoredOverridesPayload {
  overrides: Record<string, AdminToolOverride>;
  customTools: CustomExpressionToolSpec[];
}

interface StoredSiteExtension {
  siteConfig: OwnerSiteConfig;
  categoryOverrides: Record<string, CategoryOverride>;
  translations: TranslationOverrideEntry[];
}

const DEFAULT_SITE_CONFIG: OwnerSiteConfig = {
  siteName: 'WORLD CALCULATOR',
  defaultTitleSuffix: ' | WORLD CALCULATOR',
  defaultSeoDescription:
    'WORLD CALCULATOR offers 1,398+ free calculators, Typing Master, YouTube creator tools, Word & PDF converters, WhatsApp utilities, video & audio studios, and developer tools.',
  defaultCurrency: 'USD',
  defaultLanguage: 'en',
  maintenanceNotice: '',
  updatedAt: new Date(0).toISOString(),
};

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, data: unknown) {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function getEnvPasscode(): string | null {
  const raw = (process.env.ADMIN_PASSCODE ?? '').trim();
  if (!raw || raw === 'CHANGE_ME' || raw === 'MY_ADMIN_PASSCODE') return null;
  return raw;
}

function readAuth(): StoredAdminAuth {
  return readJsonFile<StoredAdminAuth>(AUTH_FILE, {});
}

function getAuthState(): {
  initialized: boolean;
  mode: 'env' | 'claim' | 'unclaimed';
  mfaEnabled: boolean;
  recoveryRemaining: number;
} {
  const stored = readAuth();
  const mfaEnabled = Boolean(stored.totpEnabled && stored.totpSecret);
  const recoveryRemaining = Array.isArray(stored.recoveryCodeHashes) ? stored.recoveryCodeHashes.length : 0;
  if (getEnvPasscode()) return { initialized: true, mode: 'env', mfaEnabled, recoveryRemaining };
  if (stored.hash) return { initialized: true, mode: 'claim', mfaEnabled, recoveryRemaining };
  return { initialized: false, mode: 'unclaimed', mfaEnabled: false, recoveryRemaining: 0 };
}

function readOverrides(): StoredOverridesPayload {
  return readJsonFile<StoredOverridesPayload>(OVERRIDES_FILE, { overrides: {}, customTools: [] });
}

function readReports(): ProblemReport[] {
  return readJsonFile<ProblemReport[]>(REPORTS_FILE, []);
}

function readSiteExtension(): StoredSiteExtension {
  const ext = readJsonFile<StoredSiteExtension>(SITE_CONFIG_FILE, {
    siteConfig: DEFAULT_SITE_CONFIG,
    categoryOverrides: {},
    translations: [],
  });
  if (!ext.siteConfig?.siteName || ext.siteConfig.siteName.toLowerCase().includes('omni tools pro')) {
    ext.siteConfig = {
      ...DEFAULT_SITE_CONFIG,
      ...ext.siteConfig,
      siteName: DEFAULT_SITE_CONFIG.siteName,
      defaultTitleSuffix: DEFAULT_SITE_CONFIG.defaultTitleSuffix,
    };
  }
  return ext;
}

function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'createdAt'>) {
  const logs = readJsonFile<AuditLogEntry[]>(AUDIT_FILE, []);
  logs.unshift({
    id: crypto.randomUUID(),
    ...entry,
    createdAt: new Date().toISOString(),
  });
  writeJsonFile(AUDIT_FILE, logs.slice(0, 300));
}

async function trySendSmtpReport(report: ProblemReport): Promise<boolean> {
  const host = (process.env.SMTP_HOST ?? '').trim();
  const user = (process.env.SMTP_USER ?? '').trim();
  const pass = (process.env.SMTP_PASS ?? '').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  if (!host || !user || !pass) return false;

  const toEmail = (process.env.SMTP_TO ?? TARGET_CONTACT_EMAIL).trim();
  try {
    return await sendSmtpMail(
      {
        host,
        port,
        user,
        pass,
        to: toEmail,
        timeoutMs: 6000,
      },
      {
        subject: `[WORLD CALCULATOR ${report.type.toUpperCase()}] ${report.category}`,
        body: `Type: ${report.type}\nTool: ${report.toolName}\nURL: ${report.pageUrl}\nFrom: ${report.name} <${report.email}>\n\n${report.description}`,
      }
    );
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers across all routes (Googlebot-friendly & Vite/Canvas compatible)
  app.use((_req, res, next) => {
    const hdrs = getSecurityHeaders(isProd);
    for (const [k, v] of Object.entries(hdrs)) {
      res.setHeader(k, v);
    }
    next();
  });

  app.use(express.json({ limit: '512kb' }));

  const loginLimiter = new SlidingRateLimiter(8, 15 * 60 * 1000);
  const setupLimiter = new SlidingRateLimiter(5, 15 * 60 * 1000);
  const resetLimiter = new SlidingRateLimiter(5, 15 * 60 * 1000);
  const reportLimiter = new SlidingRateLimiter(12, 15 * 60 * 1000);
  const revokedJtis = new Set<string>();

  let activeSetupToken: string | null = null;
  const initialAuthState = getAuthState();
  if (!initialAuthState.initialized) {
    const envSetup = (process.env.ADMIN_SETUP_TOKEN ?? '').trim();
    if (envSetup && envSetup.length >= 12 && envSetup !== 'CHANGE_ME' && envSetup !== 'MY_ADMIN_SETUP_TOKEN') {
      activeSetupToken = envSetup;
      console.log('[WORLD CALCULATOR] Owner console unclaimed: ADMIN_SETUP_TOKEN from server environment is required for initial setup.');
    } else {
      activeSetupToken = createAdminSetupToken();
      console.log(`[WORLD CALCULATOR] Owner console unclaimed. One-time server setup token (console only): ${activeSetupToken}`);
    }
  }

  function getClientIp(req: express.Request): string {
    return String(req.ip || req.socket.remoteAddress || 'unknown');
  }

  function ipHash(req: express.Request): string {
    return maskIpForAudit(getClientIp(req), SESSION_SECRET);
  }

  // Same-Origin CSRF defense on mutating API calls
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    if (!isSameOriginRequest(req.headers.origin, req.headers.host)) {
      appendAuditLog({
        action: `csrf_blocked:${req.method}:${req.path}`,
        actorRole: 'public',
        ipHash: ipHash(req),
        detail: `Cross-origin mutation rejected`,
        status: 'denied',
      });
      res.status(403).json({ error: 'Cross-origin request rejected.' });
      return;
    }
    next();
  });

  function requireOwner(req: express.Request, res: express.Response, next: express.NextFunction) {
    const auth = req.headers.authorization || '';
    if (!auth.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Owner authentication required.' });
      return;
    }
    const token = auth.slice(7).trim();
    const verified = verifyAdminToken(token, SESSION_SECRET, (jti) => revokedJtis.has(jti));
    if (!verified) {
      res.status(401).json({ error: 'Session expired, revoked, or invalid token.' });
      return;
    }
    const stored = readAuth();
    if (stored.revokedBeforeSec && verified.iat < stored.revokedBeforeSec) {
      res.status(401).json({ error: 'Session invalidated after password or security rotation.' });
      return;
    }
    (req as express.Request & { ownerTokenPayload?: typeof verified }).ownerTokenPayload = verified;
    next();
  }

  // Preview & Cloud Run readiness health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'world-calculator', port: 3000 });
  });

  // Public override & site configuration endpoints (NEVER returns secrets)
  app.get('/api/tools/overrides', (_req, res) => {
    res.json(readOverrides());
  });

  app.get('/api/site/config', (_req, res) => {
    const ext = readSiteExtension();
    res.json({
      siteConfig: ext.siteConfig,
      categoryOverrides: ext.categoryOverrides,
      translations: ext.translations.filter((t) => t.reviewed),
    });
  });

  const mediaInspectLimiter = new SlidingRateLimiter(20, 15 * 60 * 1000);

  // SSRF-Hardened Metadata Probe for Authorized Public Media URLs (HEAD only, no body proxy)
  app.post('/api/media/inspect-url', async (req, res) => {
    const ip = getClientIp(req);
    const rate = mediaInspectLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many URL inspection requests. Wait a few minutes.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const rawUrl = sanitizeField(body.url || '', 1024);
    const check = validatePublicMediaUrl(rawUrl);
    if (!check.ok || !check.url || !check.hostname) {
      res.status(400).json({ error: check.error || 'Invalid public URL.' });
      return;
    }

    try {
      const resolved = await dns.lookup(check.hostname, { all: true });
      if (!resolved.length || resolved.some((r) => isPrivateOrLoopbackIp(r.address))) {
        res.status(403).json({ error: 'Resolved host points to a private or restricted IP range.' });
        return;
      }
    } catch {
      res.status(400).json({ error: 'Could not resolve public hostname via DNS.' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const upstream = await fetch(check.url, {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
        headers: { 'User-Agent': 'WorldCalculatorMediaInspector/1.0' },
      });
      const contentType = upstream.headers.get('content-type') || 'unknown';
      const contentLengthRaw = upstream.headers.get('content-length');
      const contentLength = contentLengthRaw ? Number(contentLengthRaw) : null;
      const acceptRanges = upstream.headers.get('accept-ranges') || 'none';
      const contentDisposition = upstream.headers.get('content-disposition') || '';
      const acao = upstream.headers.get('access-control-allow-origin') || '';
      res.json({
        ok: upstream.ok,
        status: upstream.status,
        contentType,
        contentLength: Number.isFinite(contentLength) ? contentLength : null,
        acceptRanges,
        contentDisposition,
        corsReadable: acao === '*' || acao.length > 0,
      });
    } catch {
      res.status(502).json({
        error: 'Remote server timed out or blocked automated HEAD inspection. If you own or have permission for a direct file URL, open or download it directly in your browser.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  // SSRF-Hardened Streaming Media Proxy for Authorized Public Direct Media URLs (supports full-length streams up to 250 MiB)
  const MAX_MEDIA_PROXY_BYTES = 250 * 1024 * 1024;
  app.get('/api/media/proxy-download', async (req, res) => {
    const ip = getClientIp(req);
    const rate = mediaInspectLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many media stream requests. Wait a few minutes.' });
      return;
    }

    const rawUrl = sanitizeField(typeof req.query.url === 'string' ? req.query.url : '', 1024);
    const check = validatePublicMediaUrl(rawUrl);
    if (!check.ok || !check.url || !check.hostname) {
      res.status(400).json({ error: check.error || 'Invalid public URL.' });
      return;
    }

    const verifyHostSafety = async (hostname: string): Promise<boolean> => {
      try {
        const resolved = await dns.lookup(hostname, { all: true });
        return resolved.length > 0 && !resolved.some((r) => isPrivateOrLoopbackIp(r.address));
      } catch {
        return false;
      }
    };

    if (!(await verifyHostSafety(check.hostname))) {
      res.status(403).json({ error: 'Resolved host points to a private, loopback, or unreachable address.' });
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120_000);
    req.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      let currentUrl = check.url;
      let upstream: Response | null = null;
      for (let hop = 0; hop < 3; hop += 1) {
        const resp = await fetch(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: { 'User-Agent': 'WorldCalculatorMediaProxy/1.0' },
        });
        if (resp.status >= 300 && resp.status < 400) {
          const loc = resp.headers.get('location');
          if (!loc) {
            res.status(502).json({ error: 'Upstream returned an incomplete redirect.' });
            return;
          }
          const nextResolvedUrl = new URL(loc, currentUrl).toString();
          const nextCheck = validatePublicMediaUrl(nextResolvedUrl);
          if (!nextCheck.ok || !nextCheck.url || !nextCheck.hostname || !(await verifyHostSafety(nextCheck.hostname))) {
            res.status(403).json({ error: 'Redirect target points to an invalid or restricted host.' });
            return;
          }
          currentUrl = nextCheck.url;
          continue;
        }
        upstream = resp;
        break;
      }

      if (!upstream) {
        res.status(502).json({ error: 'Too many redirects from upstream media server.' });
        return;
      }

      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 502).json({
          error: `Upstream returned HTTP ${upstream.status}. Protected or private platform streams cannot be fetched.`,
        });
        return;
      }

      const rawCt = (upstream.headers.get('content-type') || 'application/octet-stream').toLowerCase();
      const mimeOnly = rawCt.split(';')[0].trim();
      const allowedMime =
        mimeOnly.startsWith('video/') ||
        mimeOnly.startsWith('audio/') ||
        mimeOnly.startsWith('image/') ||
        mimeOnly === 'application/octet-stream' ||
        mimeOnly === 'binary/octet-stream';

      if (!allowedMime) {
        controller.abort();
        res.status(415).json({
          error: `URL returned "${mimeOnly}" instead of a direct video or audio stream. Webpage links (YouTube/Instagram/etc.) are not direct video files.`,
        });
        return;
      }

      const contentLenRaw = upstream.headers.get('content-length');
      const contentLen = contentLenRaw ? Number(contentLenRaw) : NaN;
      if (Number.isFinite(contentLen) && contentLen > MAX_MEDIA_PROXY_BYTES) {
        controller.abort();
        res.status(413).json({
          error: `File exceeds the 250 MiB proxy limit. Use Direct Link save or load the file locally in your browser.`,
        });
        return;
      }

      const urlObj = new URL(currentUrl);
      const safeName = (urlObj.pathname.split('/').pop() || 'worldcalc-media.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Type', mimeOnly);
      if (Number.isFinite(contentLen) && contentLen > 0) {
        res.setHeader('Content-Length', String(contentLen));
      }
      res.setHeader('Accept-Ranges', upstream.headers.get('accept-ranges') || 'none');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      res.setHeader('Cache-Control', 'no-store');

      const reader = upstream.body.getReader();
      let streamedBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          streamedBytes += value.byteLength;
          if (streamedBytes > MAX_MEDIA_PROXY_BYTES) {
            controller.abort();
            break;
          }
          res.write(Buffer.from(value));
        }
      }
      res.end();
    } catch (err) {
      if (!res.headersSent) {
        const msg = err instanceof Error && err.name === 'AbortError'
          ? 'Media stream aborted or timed out.'
          : 'Could not stream public media file from upstream host.';
        res.status(502).json({ error: msg });
      } else if (!res.writableEnded) {
        res.end();
      }
    } finally {
      clearTimeout(timeoutId);
    }
  });

  // Public Problem / Suggestion / Contact Submission
  app.post('/api/report', async (req, res) => {
    const ip = getClientIp(req);
    const rate = reportLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many submissions. Please wait a few minutes before retrying.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (String(body.website ?? '').trim().length > 0) {
      res.status(200).json({ ok: true, id: 'accepted', persisted: false, emailDelivered: false, targetEmail: TARGET_CONTACT_EMAIL });
      return;
    }

    const rawType = sanitizeField(body.type || 'problem', 20);
    const type: ProblemReport['type'] = rawType === 'contact' || rawType === 'suggest' ? rawType : 'problem';
    const category = sanitizeField(body.category || 'General Feedback', 80);
    const description = sanitizeField(body.description, 2500);
    const toolName = sanitizeField(body.toolName || '', 120);
    const pageUrl = sanitizeField(body.pageUrl || '/', 240);
    const name = sanitizeField(body.name || 'Anonymous Visitor', 80);
    const email = sanitizeField(body.email || '', 120);

    if (description.length < 10) {
      res.status(400).json({ error: 'Please provide at least 10 characters describing the issue or feedback.' });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address or leave email blank.' });
      return;
    }

    const report: ProblemReport = {
      id: crypto.randomUUID(),
      type,
      category,
      description,
      toolName,
      pageUrl,
      name,
      email,
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    const reports = readReports();
    reports.unshift(report);
    writeJsonFile(REPORTS_FILE, reports.slice(0, 500));

    const emailDelivered = await trySendSmtpReport(report);
    res.status(201).json({
      ok: true,
      id: report.id,
      persisted: true,
      emailDelivered,
      targetEmail: TARGET_CONTACT_EMAIL,
      note: emailDelivered
        ? `Delivered via configured SMTP relay to ${TARGET_CONTACT_EMAIL} and saved in owner inbox.`
        : `Saved in WORLD CALCULATOR Owner Inbox. Automatic SMTP relay is not configured on this runtime—use the mailto button to send directly from your email client to ${TARGET_CONTACT_EMAIL}.`,
    });
  });

  // Owner Auth Status, Initial Setup, Sign-In, MFA, Recovery Reset & Logout
  app.get('/api/admin/status', (_req, res) => {
    const state = getAuthState();
    res.json({ ...state, setupTokenRequired: !state.initialized });
  });

  app.post('/api/admin/setup', (req, res) => {
    const ip = getClientIp(req);
    const rate = setupLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many setup attempts. Wait 15 minutes before retrying.' });
      return;
    }

    const state = getAuthState();
    if (state.initialized) {
      res.status(409).json({ error: 'Owner console is already initialized. Please sign in.' });
      return;
    }

    if (!activeSetupToken) {
      res.status(403).json({ error: 'Initial setup token unavailable. Restart the server or set ADMIN_PASSCODE in server env.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const providedSetupToken = sanitizeField(body.setupToken, 256);
    if (!verifySetupToken(providedSetupToken, activeSetupToken)) {
      appendAuditLog({ action: 'owner_setup', actorRole: 'public', ipHash: ipHash(req), detail: 'Invalid setup token', status: 'denied' });
      res.status(403).json({ error: 'Invalid or missing server setup token. Check ADMIN_SETUP_TOKEN or the server boot console.' });
      return;
    }

    const passcode = sanitizeField(body.passcode, 128);
    if (passcode.length < 8) {
      res.status(400).json({ error: 'Owner passcode must be at least 8 characters.' });
      return;
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const hash = hashPasscodeScrypt(passcode);
    writeJsonFile(AUTH_FILE, {
      hash,
      recoveryCodeHashes: hashRecoveryCodes(recoveryCodes),
      totpEnabled: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } satisfies StoredAdminAuth);
    activeSetupToken = null;
    setupLimiter.reset(ip);
    const token = signAdminToken(SESSION_SECRET, 7200, { role: 'owner', mfaVerified: false });
    appendAuditLog({ action: 'owner_setup', actorRole: 'owner', ipHash: ipHash(req), detail: 'Owner console initialized with 8 recovery codes', status: 'ok' });
    res.status(201).json({ ok: true, token, expiresIn: 7200, mode: 'claim', recoveryCodes });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = getClientIp(req);
    const rate = loginLimiter.consume(ip);
    if (!rate.allowed) {
      appendAuditLog({ action: 'owner_login', actorRole: 'public', ipHash: ipHash(req), detail: 'Rate limit exceeded', status: 'denied' });
      res.status(429).json({ error: 'Too many failed login attempts. Try again in 15 minutes.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const passcode = sanitizeField(body.passcode, 128);
    const totpCode = sanitizeField(body.totpCode, 16);
    const recoveryCode = sanitizeField(body.recoveryCode, 40);
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPass = getEnvPasscode();
    const stored = readAuth();
    let valid = false;
    if (envPass) {
      valid = verifyEnvPasscode(passcode, envPass);
    } else {
      if (!stored.hash) {
        res.status(409).json({ error: 'Owner account not yet initialized.' });
        return;
      }
      valid = verifyPasscodeScrypt(passcode, stored.hash);
    }

    if (!valid) {
      appendAuditLog({ action: 'owner_login', actorRole: 'public', ipHash: ipHash(req), detail: 'Invalid passcode', status: 'denied' });
      res.status(401).json({ error: 'Invalid owner passcode.' });
      return;
    }

    let mfaVerified = false;
    if (stored.totpEnabled && stored.totpSecret) {
      if (totpCode && verifyTotpCode(totpCode, stored.totpSecret)) {
        mfaVerified = true;
      } else if (recoveryCode && Array.isArray(stored.recoveryCodeHashes)) {
        const consumed = consumeRecoveryCode(recoveryCode, stored.recoveryCodeHashes);
        if (consumed.matched) {
          stored.recoveryCodeHashes = consumed.remainingHashes;
          stored.updatedAt = new Date().toISOString();
          writeJsonFile(AUTH_FILE, stored);
          mfaVerified = true;
          appendAuditLog({ action: 'owner_recovery_login', actorRole: 'owner', ipHash: ipHash(req), detail: `Single-use recovery code burned (${consumed.remainingHashes.length} left)`, status: 'ok' });
        }
      }

      if (!mfaVerified) {
        res.status(401).json({
          mfaRequired: true,
          error: totpCode || recoveryCode ? 'Invalid 2FA authenticator or recovery code.' : 'Enter your 6-digit authenticator code or a single-use recovery code.',
        });
        return;
      }
    }

    loginLimiter.reset(ip);
    const token = signAdminToken(SESSION_SECRET, 7200, { role: 'owner', mfaVerified });
    appendAuditLog({ action: 'owner_login', actorRole: 'owner', ipHash: ipHash(req), detail: `Signed in${mfaVerified ? ' (MFA)' : ''}`, status: 'ok' });
    res.json({ ok: true, token, expiresIn: 7200, mfaEnabled: Boolean(stored.totpEnabled) });
  });

  app.post('/api/admin/logout', requireOwner, (req, res) => {
    const payload = (req as express.Request & { ownerTokenPayload?: { jti: string } }).ownerTokenPayload;
    if (payload?.jti) {
      revokedJtis.add(payload.jti);
    }
    appendAuditLog({ action: 'owner_logout', actorRole: 'owner', ipHash: ipHash(req), detail: 'Session token revoked cleanly', status: 'ok' });
    res.json({ ok: true });
  });

  app.post('/api/admin/password/reset', (req, res) => {
    const ip = getClientIp(req);
    const rate = resetLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many reset attempts. Try again in 15 minutes.' });
      return;
    }
    if (getEnvPasscode()) {
      res.status(409).json({ error: 'Server uses ADMIN_PASSCODE environment variable. Update ADMIN_PASSCODE on your host instead.' });
      return;
    }
    const stored = readAuth();
    if (!stored.hash || !Array.isArray(stored.recoveryCodeHashes) || stored.recoveryCodeHashes.length === 0) {
      res.status(400).json({ error: 'No recovery codes are enrolled on this server.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const recoveryCode = sanitizeField(body.recoveryCode, 40);
    const newPasscode = sanitizeField(body.newPasscode, 128);
    if (newPasscode.length < 8) {
      res.status(400).json({ error: 'New passcode must be at least 8 characters.' });
      return;
    }
    const consumed = consumeRecoveryCode(recoveryCode, stored.recoveryCodeHashes);
    if (!consumed.matched) {
      appendAuditLog({ action: 'owner_password_reset', actorRole: 'public', ipHash: ipHash(req), detail: 'Invalid recovery code attempt', status: 'denied' });
      res.status(403).json({ error: 'Invalid or already used recovery code.' });
      return;
    }

    stored.hash = hashPasscodeScrypt(newPasscode);
    stored.recoveryCodeHashes = consumed.remainingHashes;
    stored.revokedBeforeSec = Math.floor(Date.now() / 1000);
    stored.updatedAt = new Date().toISOString();
    writeJsonFile(AUTH_FILE, stored);
    resetLimiter.reset(ip);
    appendAuditLog({ action: 'owner_password_reset', actorRole: 'owner', ipHash: ipHash(req), detail: `Password rotated via recovery code (${consumed.remainingHashes.length} codes left)`, status: 'ok' });
    res.json({ ok: true, recoveryRemaining: consumed.remainingHashes.length });
  });

  app.post('/api/admin/password/change', requireOwner, (req, res) => {
    if (getEnvPasscode()) {
      res.status(409).json({ error: 'Server uses ADMIN_PASSCODE environment variable. Rotate it directly in environment secrets.' });
      return;
    }
    const stored = readAuth();
    const body = (req.body || {}) as Record<string, unknown>;
    const currentPasscode = sanitizeField(body.currentPasscode, 128);
    const newPasscode = sanitizeField(body.newPasscode, 128);
    if (!stored.hash || !verifyPasscodeScrypt(currentPasscode, stored.hash)) {
      res.status(403).json({ error: 'Current passcode is incorrect.' });
      return;
    }
    if (newPasscode.length < 8) {
      res.status(400).json({ error: 'New passcode must be at least 8 characters.' });
      return;
    }
    stored.hash = hashPasscodeScrypt(newPasscode);
    stored.revokedBeforeSec = Math.floor(Date.now() / 1000);
    stored.updatedAt = new Date().toISOString();
    writeJsonFile(AUTH_FILE, stored);
    const token = signAdminToken(SESSION_SECRET, 7200, { role: 'owner', mfaVerified: Boolean(stored.totpEnabled) });
    appendAuditLog({ action: 'owner_password_change', actorRole: 'owner', ipHash: ipHash(req), detail: 'Owner passcode rotated and prior tokens invalidated', status: 'ok' });
    res.json({ ok: true, token });
  });

  // TOTP Multi-Factor Enrollment & Recovery Code Management
  app.post('/api/admin/mfa/enroll', requireOwner, async (req, res) => {
    const stored = readAuth();
    const secret = generateTotpSecret();
    const otpauthUri = buildTotpUri(secret, 'owner@worldcalculator.app', 'WORLD CALCULATOR');
    stored.totpPendingSecret = secret;
    writeJsonFile(AUTH_FILE, stored);
    const qrDataUrl = await QRCode.toDataURL(otpauthUri, { width: 200, margin: 1 });
    appendAuditLog({ action: 'mfa_enroll_start', actorRole: 'owner', ipHash: ipHash(req), detail: 'Generated pending TOTP secret', status: 'ok' });
    res.json({ ok: true, secret, otpauthUri, qrDataUrl });
  });

  app.post('/api/admin/mfa/enable', requireOwner, (req, res) => {
    const stored = readAuth();
    const code = sanitizeField((req.body as Record<string, unknown>)?.totpCode, 16);
    if (!stored.totpPendingSecret) {
      res.status(400).json({ error: 'Start MFA enrollment first.' });
      return;
    }
    if (!verifyTotpCode(code, stored.totpPendingSecret)) {
      res.status(400).json({ error: 'Invalid 6-digit authenticator code. Check your device clock and try again.' });
      return;
    }
    stored.totpSecret = stored.totpPendingSecret;
    delete stored.totpPendingSecret;
    stored.totpEnabled = true;
    let newRecoveryCodes: string[] | undefined;
    if (!stored.recoveryCodeHashes || stored.recoveryCodeHashes.length === 0) {
      newRecoveryCodes = generateRecoveryCodes(8);
      stored.recoveryCodeHashes = hashRecoveryCodes(newRecoveryCodes);
    }
    stored.updatedAt = new Date().toISOString();
    writeJsonFile(AUTH_FILE, stored);
    appendAuditLog({ action: 'mfa_enabled', actorRole: 'owner', ipHash: ipHash(req), detail: 'TOTP 2FA enabled on owner account', status: 'ok' });
    res.json({ ok: true, mfaEnabled: true, recoveryCodes: newRecoveryCodes, recoveryRemaining: stored.recoveryCodeHashes.length });
  });

  app.post('/api/admin/mfa/disable', requireOwner, (req, res) => {
    const stored = readAuth();
    const body = (req.body || {}) as Record<string, unknown>;
    const code = sanitizeField(body.totpCode, 16);
    if (stored.totpEnabled && stored.totpSecret && !verifyTotpCode(code, stored.totpSecret)) {
      res.status(403).json({ error: 'Valid 6-digit authenticator code required to disable MFA.' });
      return;
    }
    stored.totpEnabled = false;
    delete stored.totpSecret;
    delete stored.totpPendingSecret;
    stored.updatedAt = new Date().toISOString();
    writeJsonFile(AUTH_FILE, stored);
    appendAuditLog({ action: 'mfa_disabled', actorRole: 'owner', ipHash: ipHash(req), detail: 'TOTP 2FA disabled', status: 'ok' });
    res.json({ ok: true, mfaEnabled: false });
  });

  app.post('/api/admin/recovery-codes/regenerate', requireOwner, (req, res) => {
    const stored = readAuth();
    const codes = generateRecoveryCodes(8);
    stored.recoveryCodeHashes = hashRecoveryCodes(codes);
    stored.updatedAt = new Date().toISOString();
    writeJsonFile(AUTH_FILE, stored);
    appendAuditLog({ action: 'recovery_codes_rotated', actorRole: 'owner', ipHash: ipHash(req), detail: 'Regenerated 8 single-use recovery codes', status: 'ok' });
    res.json({ ok: true, recoveryCodes: codes, recoveryRemaining: codes.length });
  });

  // Protected Owner Dashboard Endpoints
  app.get('/api/admin/overview', requireOwner, (_req, res) => {
    const data = readOverrides();
    const effective = applyAdminOverrides(getAllTools(), data.overrides, data.customTools);
    const reports = readReports();
    const validation = validateRegistry(effective);
    const inventorySummary = analyzeInventoryAndDiscovery(effective);
    const authState = getAuthState();
    const ext = readSiteExtension();
    const logs = readJsonFile<AuditLogEntry[]>(AUDIT_FILE, []);
    res.json({
      totalTools: effective.length,
      publishedTools: effective.filter((t) => t.status === 'published').length,
      draftTools: effective.filter((t) => t.status === 'draft').length,
      archivedTools: effective.filter((t) => t.status === 'archived').length,
      customToolsCount: data.customTools.length,
      overrideCount: Object.keys(data.overrides).length,
      openReportsCount: reports.filter((r) => r.status === 'open').length,
      totalReportsCount: reports.length,
      validationValid: validation.valid,
      validationErrorsCount: validation.errors.length,
      validationWarningsCount: validation.warnings.length,
      calculatorsCount: inventorySummary.calculatorsCount,
      nonCalculatorsCount: inventorySummary.nonCalculatorsCount,
      mfaEnabled: authState.mfaEnabled,
      recoveryRemaining: authState.recoveryRemaining,
      translationOverridesCount: ext.translations.length,
      auditEventsCount: logs.length,
    });
  });

  app.get('/api/admin/tools', requireOwner, (_req, res) => {
    res.json(readOverrides());
  });

  app.post('/api/admin/tools/check-duplicate', requireOwner, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const data = readOverrides();
    const effective = applyAdminOverrides(getAllTools(), data.overrides, data.customTools);
    const result = checkToolDuplicate(
      {
        id: sanitizeField(body.id, 100),
        slug: sanitizeField(body.slug, 100),
        name: sanitizeField(body.name, 140),
        shortDescription: sanitizeField(body.shortDescription, 320),
        formula: sanitizeField(body.formula, 240),
        category: body.category as CustomExpressionToolSpec['category'] | undefined,
      },
      effective
    );
    res.json(result);
  });

  app.put('/api/admin/tools/:id', requireOwner, (req, res) => {
    const id = sanitizeField(req.params.id, 100);
    const body = (req.body || {}) as Partial<AdminToolOverride>;
    const store = readOverrides();
    const prev = store.overrides[id] || { id, updatedAt: new Date().toISOString() };
    const status = body.status === 'draft' || body.status === 'archived' || body.status === 'published' ? body.status : prev.status;

    store.overrides[id] = {
      ...prev,
      id,
      ...(body.name !== undefined ? { name: sanitizeField(body.name, 140) } : {}),
      ...(body.shortDescription !== undefined ? { shortDescription: sanitizeField(body.shortDescription, 320) } : {}),
      ...(body.fullDescription !== undefined ? { fullDescription: sanitizeField(body.fullDescription, 2000) } : {}),
      ...(body.formula !== undefined ? { formula: sanitizeField(body.formula, 300) } : {}),
      ...(body.seoTitle !== undefined ? { seoTitle: sanitizeField(body.seoTitle, 90) } : {}),
      ...(body.seoDescription !== undefined ? { seoDescription: sanitizeField(body.seoDescription, 220) } : {}),
      ...(body.hiName !== undefined ? { hiName: sanitizeField(body.hiName, 160) } : {}),
      ...(body.hiShortDescription !== undefined ? { hiShortDescription: sanitizeField(body.hiShortDescription, 320) } : {}),
      ...(Array.isArray(body.faqs) ? {
        faqs: body.faqs.slice(0, 10).map((f) => ({
          question: sanitizeField(f.question, 220),
          answer: sanitizeField(f.answer, 600),
        })),
      } : {}),
      ...(body.deleted !== undefined ? { deleted: Boolean(body.deleted) } : {}),
      status,
      updatedAt: new Date().toISOString(),
    };

    writeJsonFile(OVERRIDES_FILE, store);
    appendAuditLog({ action: 'tool_update', actorRole: 'owner', ipHash: ipHash(req), detail: `Updated tool "${id}" (${status || 'unchanged'})`, status: 'ok' });
    res.json({ ok: true, override: store.overrides[id] });
  });

  app.delete('/api/admin/tools/:id/soft', requireOwner, (req, res) => {
    const id = sanitizeField(req.params.id, 100);
    const store = readOverrides();
    const prev = store.overrides[id] || { id, updatedAt: new Date().toISOString() };
    store.overrides[id] = { ...prev, id, deleted: true, status: 'archived', updatedAt: new Date().toISOString() };
    writeJsonFile(OVERRIDES_FILE, store);
    appendAuditLog({ action: 'tool_soft_delete', actorRole: 'owner', ipHash: ipHash(req), detail: `Soft-archived "${id}"`, status: 'ok' });
    res.json({ ok: true, override: store.overrides[id] });
  });

  app.post('/api/admin/tools/:id/restore', requireOwner, (req, res) => {
    const id = sanitizeField(req.params.id, 100);
    const store = readOverrides();
    const prev = store.overrides[id] || { id, updatedAt: new Date().toISOString() };
    store.overrides[id] = { ...prev, id, deleted: false, status: 'published', updatedAt: new Date().toISOString() };
    writeJsonFile(OVERRIDES_FILE, store);
    appendAuditLog({ action: 'tool_restore', actorRole: 'owner', ipHash: ipHash(req), detail: `Restored "${id}" to published`, status: 'ok' });
    res.json({ ok: true, override: store.overrides[id] });
  });

  app.post('/api/admin/tools/custom', requireOwner, (req, res) => {
    const body = (req.body || {}) as Partial<CustomExpressionToolSpec>;
    const rawId = sanitizeField(body.id || body.name || '', 80)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const name = sanitizeField(body.name, 120);
    const expression = sanitizeField(body.expression, 240);
    if (!rawId || !name || !expression) {
      res.status(400).json({ error: 'Name, ID/slug, and formula expression are required.' });
      return;
    }

    const store = readOverrides();
    const effective = applyAdminOverrides(getAllTools(), store.overrides, store.customTools);
    const dup = checkToolDuplicate(
      {
        id: rawId,
        slug: rawId,
        name,
        shortDescription: sanitizeField(body.shortDescription || '', 260),
        formula: expression,
        category: body.category || 'mathematics',
      },
      effective
    );
    if (dup.duplicate) {
      appendAuditLog({ action: 'custom_tool_duplicate_blocked', actorRole: 'owner', ipHash: ipHash(req), detail: `Blocked duplicate "${rawId}": ${dup.reason}`, status: 'denied' });
      res.status(409).json({ error: dup.reason || `Tool "${rawId}" duplicates an existing tool.` });
      return;
    }

    const newTool: CustomExpressionToolSpec = {
      id: rawId,
      name,
      category: body.category || 'mathematics',
      subcategory: sanitizeField(body.subcategory || 'Custom Formula', 60),
      shortDescription: sanitizeField(body.shortDescription || `Custom formula calculator: ${expression}`, 260),
      expression,
      varALabel: sanitizeField(body.varALabel || 'Value X', 40),
      varBLabel: sanitizeField(body.varBLabel || 'Value Y', 40),
      defaultA: Number.isFinite(Number(body.defaultA)) ? Number(body.defaultA) : 10,
      defaultB: Number.isFinite(Number(body.defaultB)) ? Number(body.defaultB) : 5,
      hiName: sanitizeField(body.hiName || '', 140),
      hiShortDescription: sanitizeField(body.hiShortDescription || '', 260),
      status: body.status === 'draft' ? 'draft' : 'published',
    };

    store.customTools.push(newTool);
    writeJsonFile(OVERRIDES_FILE, store);
    appendAuditLog({ action: 'custom_tool_created', actorRole: 'owner', ipHash: ipHash(req), detail: `Created custom tool "${rawId}"`, status: 'ok' });
    res.status(201).json({ ok: true, tool: newTool });
  });

  app.delete('/api/admin/tools/custom/:id', requireOwner, (req, res) => {
    const id = sanitizeField(req.params.id, 100);
    const store = readOverrides();
    store.customTools = store.customTools.filter((t) => t.id !== id);
    delete store.overrides[id];
    writeJsonFile(OVERRIDES_FILE, store);
    appendAuditLog({ action: 'custom_tool_deleted', actorRole: 'owner', ipHash: ipHash(req), detail: `Deleted custom tool "${id}"`, status: 'ok' });
    res.json({ ok: true });
  });

  // Owner Category, Website SEO Config & Translation Overrides
  app.put('/api/admin/config', requireOwner, (req, res) => {
    const body = (req.body || {}) as Partial<OwnerSiteConfig>;
    const ext = readSiteExtension();
    ext.siteConfig = {
      ...ext.siteConfig,
      ...(body.siteName !== undefined ? { siteName: sanitizeField(body.siteName, 80) || 'WORLD CALCULATOR' } : {}),
      ...(body.defaultTitleSuffix !== undefined ? { defaultTitleSuffix: sanitizeField(body.defaultTitleSuffix, 60) } : {}),
      ...(body.defaultSeoDescription !== undefined ? { defaultSeoDescription: sanitizeField(body.defaultSeoDescription, 240) } : {}),
      ...(body.defaultCurrency !== undefined ? { defaultCurrency: sanitizeField(body.defaultCurrency, 10).toUpperCase() || 'USD' } : {}),
      ...(body.defaultLanguage !== undefined ? { defaultLanguage: sanitizeField(body.defaultLanguage, 12).toLowerCase() || 'en' } : {}),
      ...(body.maintenanceNotice !== undefined ? { maintenanceNotice: sanitizeField(body.maintenanceNotice, 280) } : {}),
      updatedAt: new Date().toISOString(),
    };
    writeJsonFile(SITE_CONFIG_FILE, ext);
    appendAuditLog({ action: 'site_config_updated', actorRole: 'owner', ipHash: ipHash(req), detail: `Updated site config (${ext.siteConfig.defaultCurrency}/${ext.siteConfig.defaultLanguage})`, status: 'ok' });
    res.json({ ok: true, siteConfig: ext.siteConfig });
  });

  app.put('/api/admin/categories/:id', requireOwner, (req, res) => {
    const id = sanitizeField(req.params.id, 60) as CategoryOverride['id'];
    if (!CATEGORIES.some((c) => c.id === id)) {
      res.status(404).json({ error: 'Unknown category ID.' });
      return;
    }
    const body = (req.body || {}) as Partial<CategoryOverride>;
    const ext = readSiteExtension();
    const prev = ext.categoryOverrides[id] || { id, updatedAt: new Date().toISOString() };
    ext.categoryOverrides[id] = {
      ...prev,
      id,
      ...(body.name !== undefined ? { name: sanitizeField(body.name, 90) } : {}),
      ...(body.description !== undefined ? { description: sanitizeField(body.description, 320) } : {}),
      ...(body.hidden !== undefined ? { hidden: Boolean(body.hidden) } : {}),
      updatedAt: new Date().toISOString(),
    };
    writeJsonFile(SITE_CONFIG_FILE, ext);
    appendAuditLog({ action: 'category_updated', actorRole: 'owner', ipHash: ipHash(req), detail: `Updated category "${id}"`, status: 'ok' });
    res.json({ ok: true, categoryOverride: ext.categoryOverrides[id] });
  });

  app.get('/api/admin/translations', requireOwner, (_req, res) => {
    res.json({ translations: readSiteExtension().translations });
  });

  app.put('/api/admin/translations', requireOwner, (req, res) => {
    const body = (req.body || {}) as Partial<TranslationOverrideEntry>;
    const langCode = sanitizeField(body.langCode, 16).toLowerCase();
    const key = sanitizeField(body.key, 120);
    const value = sanitizeField(body.value, 600);
    if (!langCode || !key || !value) {
      res.status(400).json({ error: 'langCode, key, and value are required.' });
      return;
    }
    const ext = readSiteExtension();
    const entry: TranslationOverrideEntry = {
      langCode,
      key,
      value,
      reviewed: body.reviewed !== false,
      updatedAt: new Date().toISOString(),
    };
    const idx = ext.translations.findIndex((t) => t.langCode === langCode && t.key === key);
    if (idx >= 0) ext.translations[idx] = entry;
    else ext.translations.unshift(entry);
    writeJsonFile(SITE_CONFIG_FILE, ext);
    appendAuditLog({ action: 'translation_updated', actorRole: 'owner', ipHash: ipHash(req), detail: `Updated [${langCode}] ${key}`, status: 'ok' });
    res.json({ ok: true, translation: entry, translations: ext.translations });
  });

  app.delete('/api/admin/translations', requireOwner, (req, res) => {
    const body = (req.body || {}) as { langCode?: string; key?: string };
    const langCode = sanitizeField(body.langCode, 16).toLowerCase();
    const key = sanitizeField(body.key, 120);
    const ext = readSiteExtension();
    ext.translations = ext.translations.filter((t) => !(t.langCode === langCode && t.key === key));
    writeJsonFile(SITE_CONFIG_FILE, ext);
    res.json({ ok: true, translations: ext.translations });
  });

  // Reports Inbox & Privacy Deletion
  app.get('/api/admin/reports', requireOwner, (_req, res) => {
    res.json({ reports: readReports() });
  });

  app.patch('/api/admin/reports/:id', requireOwner, (req, res) => {
    const id = sanitizeField(req.params.id, 80);
    const status = (req.body as Record<string, unknown>)?.status;
    if (status !== 'open' && status !== 'reviewed' && status !== 'resolved') {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }
    const reports = readReports();
    const target = reports.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    target.status = status;
    writeJsonFile(REPORTS_FILE, reports);
    res.json({ ok: true, report: target });
  });

  app.delete('/api/admin/reports/:id', requireOwner, (req, res) => {
    const id = sanitizeField(req.params.id, 80);
    const reports = readReports();
    const filtered = reports.filter((r) => r.id !== id);
    if (filtered.length === reports.length) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    writeJsonFile(REPORTS_FILE, filtered);
    appendAuditLog({ action: 'report_deleted', actorRole: 'owner', ipHash: ipHash(req), detail: `Deleted report ${id}`, status: 'ok' });
    res.json({ ok: true });
  });

  // Security Audit Log & Owner Backup / Restore
  app.get('/api/admin/audit-logs', requireOwner, (_req, res) => {
    const logs = readJsonFile<AuditLogEntry[]>(AUDIT_FILE, []);
    res.json({ logs: logs.slice(0, 150) });
  });

  app.get('/api/admin/backup', requireOwner, (req, res) => {
    const overrides = readOverrides();
    const siteExt = readSiteExtension();
    const reports = readReports();
    const snapshot = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      overrides: overrides.overrides,
      customTools: overrides.customTools,
      siteConfig: siteExt.siteConfig,
      categoryOverrides: siteExt.categoryOverrides,
      translations: siteExt.translations,
      reports,
    };
    appendAuditLog({ action: 'backup_exported', actorRole: 'owner', ipHash: ipHash(req), detail: `Exported backup (${overrides.customTools.length} custom tools, ${reports.length} reports)`, status: 'ok' });
    res.json(snapshot);
  });

  app.post('/api/admin/backup/restore', requireOwner, (req, res) => {
    const raw = stripDangerousKeys(req.body) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object' || Number(raw.schemaVersion) !== 1) {
      res.status(400).json({ error: 'Invalid backup schema. Expected schemaVersion: 1 JSON snapshot.' });
      return;
    }

    const overrides: Record<string, AdminToolOverride> =
      raw.overrides && typeof raw.overrides === 'object' && !Array.isArray(raw.overrides)
        ? (raw.overrides as Record<string, AdminToolOverride>)
        : {};
    const customTools: CustomExpressionToolSpec[] = Array.isArray(raw.customTools)
      ? (raw.customTools as CustomExpressionToolSpec[]).slice(0, 500)
      : [];
    writeJsonFile(OVERRIDES_FILE, { overrides, customTools });

    const ext = readSiteExtension();
    const restoredExt: StoredSiteExtension = {
      siteConfig:
        raw.siteConfig && typeof raw.siteConfig === 'object'
          ? { ...DEFAULT_SITE_CONFIG, ...(raw.siteConfig as Partial<OwnerSiteConfig>), updatedAt: new Date().toISOString() }
          : ext.siteConfig,
      categoryOverrides:
        raw.categoryOverrides && typeof raw.categoryOverrides === 'object' && !Array.isArray(raw.categoryOverrides)
          ? (raw.categoryOverrides as Record<string, CategoryOverride>)
          : ext.categoryOverrides,
      translations: Array.isArray(raw.translations)
        ? (raw.translations as TranslationOverrideEntry[]).slice(0, 2000)
        : ext.translations,
    };
    writeJsonFile(SITE_CONFIG_FILE, restoredExt);

    if (Array.isArray(raw.reports)) {
      writeJsonFile(REPORTS_FILE, (raw.reports as ProblemReport[]).slice(0, 500));
    }

    appendAuditLog({
      action: 'backup_restored',
      actorRole: 'owner',
      ipHash: ipHash(req),
      detail: `Restored backup (${Object.keys(overrides).length} overrides, ${customTools.length} custom tools)`,
      status: 'ok',
    });
    res.json({ ok: true, restoredOverrides: Object.keys(overrides).length, restoredCustomTools: customTools.length });
  });

  app.post('/api/admin/validate', requireOwner, (_req, res) => {
    const data = readOverrides();
    const effective = applyAdminOverrides(getAllTools(), data.overrides, data.customTools);
    const report = validateRegistry(effective);
    res.json(report);
  });

  app.post('/api/admin/sitemap', requireOwner, (req, res) => {
    const result = runSeoAndInventoryGeneration(ROOT);
    appendAuditLog({ action: 'sitemap_regenerated', actorRole: 'owner', ipHash: ipHash(req), detail: `Regenerated sitemaps (${result.totalTools} tools)`, status: 'ok' });
    res.json({ ok: true, ...result });
  });

  // Dynamic Live-Domain Robots & Chunked Sitemaps (Google Search Console Ready, never hardcoded stale domain)
  function resolveLiveDomain(req: express.Request): string {
    const explicit = (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
    if (explicit) return explicit;
    const rawHost = String(req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    if (
      rawHost &&
      !rawHost.startsWith('localhost') &&
      !rawHost.startsWith('127.0.0.1') &&
      !rawHost.startsWith('0.0.0.0') &&
      !rawHost.includes('run.app')
    ) {
      const forwardedProto = String(req.get('x-forwarded-proto') || '').split(',')[0].trim();
      const rawProto =
        forwardedProto ||
        (rawHost.endsWith('.workers.dev') || rawHost.endsWith('.pages.dev')
          ? 'https'
          : req.protocol || 'https');
      return `${rawProto}://${rawHost}`;
    }
    const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (appUrl && !appUrl.includes('run.app') && !appUrl.includes('localhost')) return appUrl;
    return DEFAULT_PRODUCTION_SITE_URL;
  }

  const SITEMAP_LASTMOD = new Date().toISOString().slice(0, 10);

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain; charset=utf-8').send(generateRobotsTxt(resolveLiveDomain(req)));
  });

  app.get('/sitemap.xml', (req, res) => {
    const bundle = generateMultiSitemaps(resolveLiveDomain(req), SITEMAP_LASTMOD, 500);
    res.type('application/xml; charset=utf-8').send(bundle.sitemapAllXml);
  });

  app.get('/sitemap-index.xml', (req, res) => {
    const bundle = generateMultiSitemaps(resolveLiveDomain(req), SITEMAP_LASTMOD, 500);
    res.type('application/xml; charset=utf-8').send(bundle.sitemapIndexXml);
  });

  app.get('/sitemap-static.xml', (req, res) => {
    const bundle = generateMultiSitemaps(resolveLiveDomain(req), SITEMAP_LASTMOD, 500);
    res.type('application/xml; charset=utf-8').send(bundle.sitemapStaticXml);
  });

  app.get('/sitemap-categories.xml', (req, res) => {
    const bundle = generateMultiSitemaps(resolveLiveDomain(req), SITEMAP_LASTMOD, 500);
    res.type('application/xml; charset=utf-8').send(bundle.sitemapCategoriesXml);
  });

  app.get('/sitemap-tools-:chunk.xml', (req, res, next) => {
    const bundle = generateMultiSitemaps(resolveLiveDomain(req), SITEMAP_LASTMOD, 500);
    const hit = bundle.toolSitemaps.find((t) => t.filename === `sitemap-tools-${req.params.chunk}.xml`);
    if (!hit) {
      next();
      return;
    }
    res.type('application/xml; charset=utf-8').send(hit.xml);
  });

  app.get('/googlefcea08d8ad23b712.html', (_req, res) => {
    const pubFile = path.join(ROOT, 'public', 'googlefcea08d8ad23b712.html');
    if (fs.existsSync(pubFile)) {
      res.type('text/html; charset=utf-8').status(200).sendFile(pubFile);
      return;
    }
    res.type('text/html; charset=utf-8').status(200).send('google-site-verification: googlefcea08d8ad23b712.html\n');
  });

  app.get('/manifest.webmanifest', (_req, res) => {
    const pubManifest = path.join(ROOT, 'public', 'manifest.webmanifest');
    if (fs.existsSync(pubManifest)) {
      res.type('application/manifest+json; charset=utf-8').status(200).sendFile(pubManifest);
      return;
    }
    res.status(404).end();
  });

  // Frontend serving: Vite middleware in dev, dist/ in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT, 'dist');
    const staticRouteSet = new Set(STATIC_PUBLIC_PATHS);
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const cleanPath = stripHiPrefix(req.path || '/');
      const data = readOverrides();
      const effective = applyAdminOverrides(getAllTools(), data.overrides, data.customTools);
      const isKnownRoute =
        staticRouteSet.has(cleanPath) ||
        cleanPath === '/admin' ||
        (cleanPath.startsWith('/category/') && Boolean(getCategoryBySlug(cleanPath.slice('/category/'.length)))) ||
        Boolean(getToolByPath(cleanPath, effective));
      res.status(isKnownRoute ? 200 : 404).sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(3000, '0.0.0.0', () => {
    console.log('WORLD CALCULATOR server running on http://0.0.0.0:3000');
  });
}

startServer();
