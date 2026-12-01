import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  Globe2,
  Inbox,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import {
  AdminToolOverride,
  AuditLogEntry,
  CategoryOverride,
  CustomExpressionToolSpec,
  OwnerSiteConfig,
  ProblemReport,
  PublicationStatus,
  ToolCategoryId,
  ToolDefinition,
  TranslationOverrideEntry,
} from '../core/types';
import { CATEGORIES, searchTools } from '../core/registry';
import { useSeoHead } from '../hooks/useSeoHead';

interface AdminPageProps {
  allTools: ToolDefinition[];
  overridesMap: Record<string, AdminToolOverride>;
  customTools: CustomExpressionToolSpec[];
  onOverridesUpdated: () => Promise<void>;
  navigate: (path: string) => void;
}

interface OverviewStats {
  totalTools: number;
  publishedTools: number;
  draftTools: number;
  archivedTools: number;
  customToolsCount: number;
  overrideCount: number;
  openReportsCount: number;
  totalReportsCount: number;
  validationValid: boolean;
  validationErrorsCount: number;
  validationWarningsCount: number;
  calculatorsCount?: number;
  nonCalculatorsCount?: number;
  mfaEnabled?: boolean;
  recoveryRemaining?: number;
  translationOverridesCount?: number;
  auditEventsCount?: number;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  allTools,
  overridesMap,
  customTools,
  onOverridesUpdated,
  navigate,
}) => {
  useSeoHead({
    title: 'Owner Console | WORLD CALCULATOR',
    description: 'Owner-only WORLD CALCULATOR tool management, MFA security, localization overrides, backups, and report inbox.',
    canonicalPath: '/admin',
    noIndex: true,
  });

  // Security: Bearer token held strictly in volatile React tab state (never localStorage/sessionStorage)
  const [token, setToken] = useState<string>('');
  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'env' | 'claim' | 'offline'>('loading');
  const [mfaRequiredOnLogin, setMfaRequiredOnLogin] = useState(false);
  const [showRecoveryReset, setShowRecoveryReset] = useState(false);
  const [setupToken, setSetupToken] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [oneTimeRecoveryCodes, setOneTimeRecoveryCodes] = useState<string[] | null>(null);

  const [tab, setTab] = useState<'overview' | 'tools' | 'localization' | 'security' | 'reports'>('overview');
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [reports, setReports] = useState<ProblemReport[]>([]);
  const [reportFilter, setReportFilter] = useState<'all' | 'open' | 'reviewed' | 'resolved'>('all');
  const [actionNotice, setActionNotice] = useState('');

  // Tools Manager State
  const [toolSearch, setToolSearch] = useState('');
  const [editingTool, setEditingTool] = useState<ToolDefinition | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    shortDescription: '',
    formula: '',
    seoTitle: '',
    seoDescription: '',
    hiName: '',
    hiShortDescription: '',
    status: 'published' as PublicationStatus,
  });

  // Custom Expression Tool Builder + Duplicate Check
  const [showCreate, setShowCreate] = useState(false);
  const [dupStatusMsg, setDupStatusMsg] = useState('');
  const [newTool, setNewTool] = useState<CustomExpressionToolSpec>({
    id: '',
    name: '',
    category: 'mathematics',
    subcategory: 'Custom Formula',
    shortDescription: '',
    expression: 'x * y / 100',
    varALabel: 'Base Value (x)',
    varBLabel: 'Rate / Multiplier (y)',
    defaultA: 1000,
    defaultB: 15,
    hiName: '',
    hiShortDescription: '',
    status: 'published',
  });

  // Category & Site Config & Translation Overrides
  const [siteConfig, setSiteConfig] = useState<OwnerSiteConfig>({
    siteName: 'WORLD CALCULATOR',
    defaultTitleSuffix: ' | WORLD CALCULATOR',
    defaultSeoDescription: '',
    defaultCurrency: 'USD',
    defaultLanguage: 'en',
    maintenanceNotice: '',
    updatedAt: '',
  });
  const [catOverrideId, setCatOverrideId] = useState<ToolCategoryId>('mathematics');
  const [catOverrideName, setCatOverrideName] = useState('');
  const [catOverrideDesc, setCatOverrideDesc] = useState('');
  const [catOverrideHidden, setCatOverrideHidden] = useState(false);
  const [catOverridesMap, setCatOverridesMap] = useState<Record<string, CategoryOverride>>({});
  const [translations, setTranslations] = useState<TranslationOverrideEntry[]>([]);
  const [newTransLang, setNewTransLang] = useState('es');
  const [newTransKey, setNewTransKey] = useState('nav.home');
  const [newTransVal, setNewTransVal] = useState('Inicio');

  // Security, MFA & Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [mfaEnrollData, setMfaEnrollData] = useState<{ secret: string; otpauthUri: string; qrDataUrl: string } | null>(null);
  const [mfaVerifyInput, setMfaVerifyInput] = useState('');
  const [mfaDisableCode, setMfaDisableCode] = useState('');
  const [currPassInput, setCurrPassInput] = useState('');
  const [nextPassInput, setNextPassInput] = useState('');

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { initialized: boolean; mode: 'env' | 'claim' | 'unclaimed'; mfaEnabled?: boolean }) => {
        setAuthMode(data.initialized ? data.mode : 'unclaimed');
        if (data.mfaEnabled) setMfaRequiredOnLogin(true);
      })
      .catch(() => {
        setAuthMode('offline');
      });
  }, []);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadDashboardData = useCallback(async (activeToken: string) => {
    const hdrs = { Authorization: `Bearer ${activeToken}` };
    const [ovResp, repResp, cfgResp, transResp, auditResp] = await Promise.all([
      fetch('/api/admin/overview', { headers: hdrs }),
      fetch('/api/admin/reports', { headers: hdrs }),
      fetch('/api/site/config'),
      fetch('/api/admin/translations', { headers: hdrs }),
      fetch('/api/admin/audit-logs', { headers: hdrs }),
    ]);
    if (ovResp.status === 401 || repResp.status === 401) {
      setToken('');
      setAuthError('Session expired or revoked. Please sign in again.');
      return;
    }
    if (ovResp.ok) setOverview((await ovResp.json()) as OverviewStats);
    if (repResp.ok) {
      const data = (await repResp.json()) as { reports: ProblemReport[] };
      setReports(data.reports || []);
    }
    if (cfgResp.ok) {
      const cfg = (await cfgResp.json()) as {
        siteConfig?: OwnerSiteConfig;
        categoryOverrides?: Record<string, CategoryOverride>;
      };
      if (cfg.siteConfig) setSiteConfig(cfg.siteConfig);
      if (cfg.categoryOverrides) setCatOverridesMap(cfg.categoryOverrides);
    }
    if (transResp.ok) {
      const td = (await transResp.json()) as { translations: TranslationOverrideEntry[] };
      setTranslations(td.translations || []);
    }
    if (auditResp.ok) {
      const ad = (await auditResp.json()) as { logs: AuditLogEntry[] };
      setAuditLogs(ad.logs || []);
    }
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    if (authMode === 'unclaimed') {
      if (setupToken.trim().length < 12) {
        setAuthError('Server setup token is required (minimum 12 characters from ADMIN_SETUP_TOKEN or server startup log).');
        return;
      }
      if (passcode.length < 8) {
        setAuthError('Passcode must be at least 8 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passcodes do not match.');
        return;
      }
    }
    setAuthBusy(true);
    try {
      const endpoint = authMode === 'unclaimed' ? '/api/admin/setup' : '/api/admin/login';
      const payload =
        authMode === 'unclaimed'
          ? { setupToken: setupToken.trim(), passcode }
          : {
              passcode,
              ...(totpCode.trim() ? { totpCode: totpCode.trim() } : {}),
              ...(recoveryCodeInput.trim() ? { recoveryCode: recoveryCodeInput.trim() } : {}),
            };
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
        mfaRequired?: boolean;
        recoveryCodes?: string[];
      };
      if (data.mfaRequired) {
        setMfaRequiredOnLogin(true);
      }
      if (!resp.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      if (Array.isArray(data.recoveryCodes)) {
        setOneTimeRecoveryCodes(data.recoveryCodes);
      }
      setSetupToken('');
      setPasscode('');
      setConfirmPasscode('');
      setTotpCode('');
      setRecoveryCodeInput('');
      setAuthMode('claim');
      setToken(data.token);
      await loadDashboardData(data.token);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRecoveryResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthBusy(true);
    try {
      const resp = await fetch('/api/admin/password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recoveryCode: recoveryCodeInput.trim(), newPasscode: resetNewPass }),
      });
      const data = (await resp.json().catch(() => ({}))) as { error?: string; recoveryRemaining?: number };
      if (!resp.ok) {
        setAuthError(data.error || 'Could not reset passcode.');
        return;
      }
      setRecoveryCodeInput('');
      setResetNewPass('');
      setShowRecoveryReset(false);
      setAuthSuccess(`Passcode rotated cleanly (${data.recoveryRemaining ?? 0} recovery code(s) remaining). Sign in with your new passcode.`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', headers: authHeaders() });
    } catch {
      // ignore network race on logout
    }
    setToken('');
    setOneTimeRecoveryCodes(null);
    setMfaEnrollData(null);
  };

  const handleStartEdit = (tool: ToolDefinition) => {
    const ov = overridesMap[tool.id];
    setEditingTool(tool);
    setEditForm({
      name: ov?.name || tool.name,
      shortDescription: ov?.shortDescription || tool.shortDescription,
      formula: ov?.formula || tool.formula,
      seoTitle: ov?.seoTitle || tool.seoTitle,
      seoDescription: ov?.seoDescription || tool.seoDescription,
      hiName: ov?.hiName || '',
      hiShortDescription: ov?.hiShortDescription || '',
      status: tool.status,
    });
  };

  const handleSaveToolEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTool) return;
    const resp = await fetch(`/api/admin/tools/${encodeURIComponent(editingTool.id)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(editForm),
    });
    if (resp.ok) {
      setActionNotice(`Updated "${editForm.name}" cleanly.`);
      setEditingTool(null);
      await onOverridesUpdated();
      await loadDashboardData(token);
    } else {
      const err = (await resp.json().catch(() => ({}))) as { error?: string };
      setActionNotice(err.error || 'Failed to update tool.');
    }
  };

  const handleQuickStatus = async (tool: ToolDefinition, nextStatus: PublicationStatus) => {
    const resp = await fetch(`/api/admin/tools/${encodeURIComponent(tool.id)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ status: nextStatus, deleted: false }),
    });
    if (resp.ok) {
      setActionNotice(`Set "${tool.name}" status to ${nextStatus}.`);
      await onOverridesUpdated();
      await loadDashboardData(token);
    }
  };

  const handleSoftDeleteTool = async (tool: ToolDefinition) => {
    const resp = await fetch(`/api/admin/tools/${encodeURIComponent(tool.id)}/soft`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (resp.ok) {
      setActionNotice(`Soft-archived "${tool.name}" (reversible via Restore).`);
      await onOverridesUpdated();
      await loadDashboardData(token);
    }
  };

  const handleRestoreTool = async (tool: ToolDefinition) => {
    const resp = await fetch(`/api/admin/tools/${encodeURIComponent(tool.id)}/restore`, {
      method: 'POST',
      headers: authHeaders(),
    });
    if (resp.ok) {
      setActionNotice(`Restored "${tool.name}" to published.`);
      await onOverridesUpdated();
      await loadDashboardData(token);
    }
  };

  const handleCheckDuplicate = async () => {
    setDupStatusMsg('');
    const resp = await fetch('/api/admin/tools/check-duplicate', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        id: newTool.id,
        slug: newTool.id,
        name: newTool.name,
        shortDescription: newTool.shortDescription,
        formula: newTool.expression,
        category: newTool.category,
      }),
    });
    if (resp.ok) {
      const d = (await resp.json()) as { duplicate: boolean; reason?: string; similarityScore: number };
      setDupStatusMsg(
        d.duplicate
          ? `DUPLICATE BLOCKED: ${d.reason}`
          : `UNIQUE CHECK PASSED (max similarity ${(d.similarityScore * 100).toFixed(0)}%). Safe to create.`
      );
    }
  };

  const handleCreateCustomTool = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/tools/custom', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(newTool),
    });
    const data = (await resp.json().catch(() => ({}))) as { error?: string; tool?: CustomExpressionToolSpec };
    if (resp.ok && data.tool) {
      setActionNotice(`Created custom formula tool "/tools/${data.tool.id}".`);
      setShowCreate(false);
      setDupStatusMsg('');
      setNewTool({ ...newTool, id: '', name: '', shortDescription: '' });
      await onOverridesUpdated();
      await loadDashboardData(token);
    } else {
      setActionNotice(data.error || 'Could not create custom tool.');
    }
  };

  const handleDeleteCustomTool = async (id: string) => {
    const resp = await fetch(`/api/admin/tools/custom/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (resp.ok) {
      setActionNotice(`Deleted custom tool "${id}".`);
      await onOverridesUpdated();
      await loadDashboardData(token);
    }
  };

  const handleReportStatus = async (id: string, status: ProblemReport['status']) => {
    const resp = await fetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (resp.ok) {
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      setActionNotice(`Report marked ${status}.`);
      await loadDashboardData(token);
    }
  };

  const handleDeleteReport = async (id: string) => {
    const resp = await fetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (resp.ok) {
      setReports((prev) => prev.filter((r) => r.id !== id));
      setActionNotice('Report permanently deleted.');
      await loadDashboardData(token);
    }
  };

  const handleValidate = async () => {
    const resp = await fetch('/api/admin/validate', { method: 'POST', headers: authHeaders() });
    if (resp.ok) {
      const data = (await resp.json()) as { valid: boolean; totalTools: number; errors: string[]; warnings: string[] };
      setActionNotice(
        data.valid
          ? `Registry validation PASSED across ${data.totalTools} tools (0 errors, ${data.warnings.length} warnings).`
          : `Validation found ${data.errors.length} error(s): ${data.errors[0]}`
      );
      await loadDashboardData(token);
    }
  };

  const handleRegenerateSitemap = async () => {
    const resp = await fetch('/api/admin/sitemap', { method: 'POST', headers: authHeaders() });
    if (resp.ok) {
      const data = (await resp.json()) as { publishedTools?: number; chunkFiles?: number };
      setActionNotice(
        `Multi-sitemap regenerated (${data.publishedTools ?? allTools.length} tools across ${data.chunkFiles ?? 3} chunk files).`
      );
      await loadDashboardData(token);
    }
  };

  const handleExportBackup = async () => {
    const resp = await fetch('/api/admin/backup', { headers: { Authorization: `Bearer ${token}` } });
    if (!resp.ok) return;
    const blob = new Blob([await resp.text()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `world-calculator-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setActionNotice('Downloaded JSON configuration & reports backup (credentials excluded for safety).');
  };

  const handleRestoreBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const resp = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(parsed),
      });
      const data = (await resp.json().catch(() => ({}))) as { error?: string; restoredOverrides?: number; restoredCustomTools?: number };
      if (!resp.ok) {
        setActionNotice(data.error || 'Backup restore failed.');
        return;
      }
      setActionNotice(`Restored ${data.restoredOverrides ?? 0} tool overrides and ${data.restoredCustomTools ?? 0} custom tools.`);
      await onOverridesUpdated();
      await loadDashboardData(token);
    } catch {
      setActionNotice('Invalid JSON backup file.');
    }
  };

  const handleSaveSiteConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/config', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(siteConfig),
    });
    if (resp.ok) {
      setActionNotice('Saved site SEO, default currency, and default language settings.');
      await loadDashboardData(token);
    }
  };

  const handleSaveCategoryOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch(`/api/admin/categories/${encodeURIComponent(catOverrideId)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({
        ...(catOverrideName.trim() ? { name: catOverrideName.trim() } : {}),
        ...(catOverrideDesc.trim() ? { description: catOverrideDesc.trim() } : {}),
        hidden: catOverrideHidden,
      }),
    });
    if (resp.ok) {
      setActionNotice(`Updated category override for "${catOverrideId}".`);
      await loadDashboardData(token);
    }
  };

  const handleSaveTranslation = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/translations', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ langCode: newTransLang, key: newTransKey, value: newTransVal, reviewed: true }),
    });
    if (resp.ok) {
      const d = (await resp.json()) as { translations: TranslationOverrideEntry[] };
      setTranslations(d.translations || []);
      setActionNotice(`Saved reviewed translation [${newTransLang}] ${newTransKey}.`);
    }
  };

  const handleDeleteTranslation = async (langCode: string, key: string) => {
    const resp = await fetch('/api/admin/translations', {
      method: 'DELETE',
      headers: authHeaders(),
      body: JSON.stringify({ langCode, key }),
    });
    if (resp.ok) {
      const d = (await resp.json()) as { translations: TranslationOverrideEntry[] };
      setTranslations(d.translations || []);
    }
  };

  const handleStartMfaEnroll = async () => {
    const resp = await fetch('/api/admin/mfa/enroll', { method: 'POST', headers: authHeaders() });
    if (resp.ok) {
      const d = (await resp.json()) as { secret: string; otpauthUri: string; qrDataUrl: string };
      setMfaEnrollData(d);
    }
  };

  const handleEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/mfa/enable', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ totpCode: mfaVerifyInput }),
    });
    const d = (await resp.json().catch(() => ({}))) as { error?: string; recoveryCodes?: string[] };
    if (!resp.ok) {
      setActionNotice(d.error || 'Could not enable TOTP MFA.');
      return;
    }
    setMfaEnrollData(null);
    setMfaVerifyInput('');
    if (Array.isArray(d.recoveryCodes)) setOneTimeRecoveryCodes(d.recoveryCodes);
    setActionNotice('TOTP Two-Factor Authentication is now ENABLED on your Owner account.');
    await loadDashboardData(token);
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/mfa/disable', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ totpCode: mfaDisableCode }),
    });
    const d = (await resp.json().catch(() => ({}))) as { error?: string };
    if (!resp.ok) {
      setActionNotice(d.error || 'Failed to disable MFA.');
      return;
    }
    setMfaDisableCode('');
    setActionNotice('TOTP MFA disabled.');
    await loadDashboardData(token);
  };

  const handleRegenerateRecoveryCodes = async () => {
    const resp = await fetch('/api/admin/recovery-codes/regenerate', { method: 'POST', headers: authHeaders() });
    if (resp.ok) {
      const d = (await resp.json()) as { recoveryCodes?: string[] };
      if (Array.isArray(d.recoveryCodes)) setOneTimeRecoveryCodes(d.recoveryCodes);
      setActionNotice('Generated 8 new single-use recovery codes (old codes invalidated).');
      await loadDashboardData(token);
    }
  };

  const handleChangePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/password/change', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ currentPasscode: currPassInput, newPasscode: nextPassInput }),
    });
    const d = (await resp.json().catch(() => ({}))) as { error?: string; token?: string };
    if (!resp.ok) {
      setActionNotice(d.error || 'Could not change passcode.');
      return;
    }
    if (d.token) setToken(d.token);
    setCurrPassInput('');
    setNextPassInput('');
    setActionNotice('Owner passcode updated and previous tokens invalidated.');
  };

  const filteredTools = (toolSearch.trim() ? searchTools(toolSearch, allTools) : allTools).slice(0, 50);
  const customIdSet = new Set(customTools.map((c) => c.id));
  const filteredReports = reports.filter((r) => reportFilter === 'all' || r.status === reportFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 text-xs sm:text-sm text-blue-950 dark:text-blue-200 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
        <div>
          <strong>Owner-Only Control &amp; Zero-Cost Persistence:</strong> Only the authenticated website owner can manage tools, categories, translations, SEO config, MFA, backups, or reports. On Express hosts, state saves to <code className="font-mono">.data/</code>. On static Cloudflare Pages, export your JSON backup or commit registry edits via Git.
        </div>
      </div>

      {authMode === 'offline' ? (
        <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-bold">Static Export Mode Detected</h1>
          <p className="text-sm text-slate-700 dark:text-slate-300 max-w-xl mx-auto">
            The <code className="font-mono">/api/admin/*</code> Express endpoints are unavailable on static-only hosts. Run <code className="font-mono">npm run dev</code> locally or deploy the Node server to sign into the Owner Console.
          </p>
        </div>
      ) : !token ? (
        <div className="max-w-md mx-auto rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-6 h-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {authMode === 'unclaimed'
                ? 'Owner Account Setup'
                : showRecoveryReset
                  ? 'Reset Owner Passcode'
                  : 'Owner Console Sign-In'}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {authMode === 'unclaimed'
              ? 'Initial setup requires your server-side setup token (ADMIN_SETUP_TOKEN or the one-time token printed in your Node server console) and creates 8 recovery codes.'
              : showRecoveryReset
                ? 'Consume one of your 8 single-use recovery codes to rotate your owner passcode and invalidate prior sessions.'
                : 'Owner access only. Session tokens are signed with HMAC-SHA256 + jti revocation and kept strictly in browser memory.'}
          </p>

          {authError && (
            <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}
          {authSuccess && (
            <div role="status" className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
              {authSuccess}
            </div>
          )}

          {showRecoveryReset ? (
            <form onSubmit={handleRecoveryResetSubmit} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="reset-rec-code" className="block text-sm font-medium">Single-Use Recovery Code</label>
                <input
                  id="reset-rec-code"
                  required
                  value={recoveryCodeInput}
                  onChange={(e) => setRecoveryCodeInput(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-mono uppercase"
                  placeholder="XXXXX-XXXXX"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="reset-new-pass" className="block text-sm font-medium">New Owner Passcode (8+ chars)</label>
                <input
                  id="reset-new-pass"
                  type="password"
                  required
                  minLength={8}
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
              >
                {authBusy ? 'Rotating Passcode...' : 'Reset Owner Passcode'}
              </button>
              <button
                type="button"
                onClick={() => setShowRecoveryReset(false)}
                className="w-full text-xs text-blue-700 dark:text-blue-400 underline"
              >
                Back to Sign-In
              </button>
            </form>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'unclaimed' && (
                <div className="space-y-1">
                  <label htmlFor="admin-setup-token" className="block text-sm font-medium">Server Setup Token</label>
                  <input
                    id="admin-setup-token"
                    type="password"
                    required
                    value={setupToken}
                    onChange={(e) => setSetupToken(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-mono"
                    placeholder="From ADMIN_SETUP_TOKEN or server console"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="admin-passcode" className="block text-sm font-medium">Owner Passcode</label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                  placeholder="Minimum 8 characters"
                />
              </div>

              {authMode === 'unclaimed' && (
                <div className="space-y-1">
                  <label htmlFor="admin-passcode-confirm" className="block text-sm font-medium">Confirm Passcode</label>
                  <input
                    id="admin-passcode-confirm"
                    type="password"
                    required
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                  />
                </div>
              )}

              {authMode !== 'unclaimed' && mfaRequiredOnLogin && (
                <div className="space-y-3 pt-2 border-t border-slate-300 dark:border-slate-700">
                  <div className="space-y-1">
                    <label htmlFor="admin-totp" className="block text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                      6-Digit Authenticator Code (TOTP)
                    </label>
                    <input
                      id="admin-totp"
                      inputMode="numeric"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-mono"
                      placeholder="123456"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="admin-rec-login" className="block text-xs text-slate-700 dark:text-slate-300">
                      Or use a Single-Use Recovery Code
                    </label>
                    <input
                      id="admin-rec-login"
                      value={recoveryCodeInput}
                      onChange={(e) => setRecoveryCodeInput(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-xs font-mono uppercase"
                      placeholder="XXXXX-XXXXX"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy || authMode === 'loading'}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold"
              >
                {authBusy ? 'Verifying...' : authMode === 'unclaimed' ? 'Initialize Owner Console' : 'Sign In as Owner'}
              </button>

              {authMode === 'claim' && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setShowRecoveryReset(true);
                  }}
                  className="w-full text-xs text-slate-700 dark:text-slate-300 hover:text-blue-700 underline"
                >
                  Forgot passcode? Reset with a single-use recovery code
                </button>
              )}
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-300 dark:border-slate-700 pb-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                WORLD CALCULATOR Owner Console
              </h1>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                Manage {allTools.length.toLocaleString('en-US')} tools, duplicate safeguards, 105-language overrides, TOTP MFA, backups &amp; reports.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-2 self-start hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out &amp; Revoke Token</span>
            </button>
          </div>

          {oneTimeRecoveryCodes && (
            <div className="rounded-2xl border-2 border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-amber-950 dark:text-amber-200">
                  Save Your Single-Use Owner Recovery Codes Now (Shown Once)
                </h2>
                <button type="button" onClick={() => setOneTimeRecoveryCodes(null)} className="text-xs underline">
                  I Saved Them
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                {oneTimeRecoveryCodes.map((c) => (
                  <div key={c} className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-center font-semibold">
                    {c}
                  </div>
                ))}
              </div>
            </div>
          )}

          {actionNotice && (
            <div role="status" className="p-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{actionNotice}</span>
              </div>
              <button type="button" onClick={() => setActionNotice('')} className="text-xs underline">
                Dismiss
              </button>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2" role="tablist">
            {[
              { id: 'overview', label: 'Overview, SEO & Backups', icon: FileCheck2 },
              { id: 'tools', label: `Tools & Categories (${allTools.length})`, icon: Wrench },
              { id: 'localization', label: 'Translations & Site Config', icon: Globe2 },
              { id: 'security', label: 'MFA & Audit Logs', icon: Lock },
              { id: 'reports', label: `Reports (${reports.filter((r) => r.status === 'open').length} open)`, icon: Inbox },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                    tab === t.id
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'overview' && (
            !overview ? (
              <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                Loading owner overview metrics...
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    ['Published Tools', overview.publishedTools],
                    ['Calculators / Utilities', `${overview.calculatorsCount ?? '-'} / ${overview.nonCalculatorsCount ?? '-'}`],
                    ['Open Reports', overview.openReportsCount],
                    ['Owner 2FA Status', overview.mfaEnabled ? 'ENABLED' : 'OPTIONAL (OFF)'],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
                      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
                      <div className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                        {typeof val === 'number' ? val.toLocaleString('en-US') : val}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
                    <h2 className="font-display text-lg font-bold">Registry Validation &amp; Multi-Sitemap Controls</h2>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      Validation status:{' '}
                      <strong className={overview.validationValid ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700'}>
                        {overview.validationValid ? 'VALID' : `${overview.validationErrorsCount} ERROR(S)`}
                      </strong>{' '}
                      · {overview.overrideCount} tool override(s) · {overview.customToolsCount} custom tool(s).
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleValidate}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                      >
                        <FileCheck2 className="w-4 h-4" />
                        <span>Run Registry Validation</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRegenerateSitemap}
                        className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span>Regenerate Multi-Sitemaps</span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
                    <h2 className="font-display text-lg font-bold">Owner Backup &amp; Safe Recovery</h2>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      Export tool overrides, custom formulas, site SEO config, category metadata, reviewed translations, and reports cleanly (credentials excluded).
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleExportBackup}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download JSON Backup</span>
                      </button>
                      <label className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Restore From JSON</span>
                        <input
                          type="file"
                          accept="application/json,.json"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleRestoreBackup(f);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )
          )}

          {tab === 'tools' && (
            <div className="space-y-6">
              {/* Category Overrides Box */}
              <form onSubmit={handleSaveCategoryOverride} className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
                <h2 className="font-display text-base font-bold">Category Metadata Override</h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <select
                    aria-label="Select category to override"
                    value={catOverrideId}
                    onChange={(e) => {
                      const id = e.target.value as ToolCategoryId;
                      setCatOverrideId(id);
                      const existing = catOverridesMap[id];
                      const def = CATEGORIES.find((c) => c.id === id);
                      setCatOverrideName(existing?.name || def?.name || '');
                      setCatOverrideDesc(existing?.description || def?.description || '');
                      setCatOverrideHidden(Boolean(existing?.hidden));
                    }}
                    className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input
                    value={catOverrideName}
                    onChange={(e) => setCatOverrideName(e.target.value)}
                    placeholder="Custom Category Title"
                    className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
                  />
                  <input
                    value={catOverrideDesc}
                    onChange={(e) => setCatOverrideDesc(e.target.value)}
                    placeholder="Custom Category Description"
                    className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={catOverrideHidden} onChange={(e) => setCatOverrideHidden(e.target.checked)} />
                      <span>Hide</span>
                    </label>
                    <button type="submit" className="min-h-[40px] px-4 rounded-lg bg-blue-700 text-white font-semibold">
                      Save Category
                    </button>
                  </div>
                </div>
              </form>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <input
                  type="search"
                  value={toolSearch}
                  onChange={(e) => setToolSearch(e.target.value)}
                  placeholder="Search tools by name, slug, or keyword..."
                  aria-label="Search tools in owner console"
                  className="w-full sm:w-96 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowCreate((v) => !v)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showCreate ? 'Close Builder' : 'Add Custom Expression Tool'}</span>
                </button>
              </div>

              {showCreate && (
                <form
                  onSubmit={handleCreateCustomTool}
                  className="rounded-2xl border border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-bold">Create Safe Two-Variable Expression Tool (Duplicate-Guarded)</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="nt-name" className="text-xs font-medium block">Tool Name *</label>
                      <input
                        id="nt-name"
                        required
                        value={newTool.name}
                        onChange={(e) =>
                          setNewTool({
                            ...newTool,
                            name: e.target.value,
                            id: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                          })
                        }
                        className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="nt-id" className="text-xs font-medium block">Slug / ID *</label>
                      <input
                        id="nt-id"
                        required
                        value={newTool.id}
                        onChange={(e) => setNewTool({ ...newTool, id: e.target.value })}
                        className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="nt-cat" className="text-xs font-medium block">Category</label>
                      <select
                        id="nt-cat"
                        value={newTool.category}
                        onChange={(e) => setNewTool({ ...newTool, category: e.target.value as ToolCategoryId })}
                        className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="nt-expr" className="text-xs font-medium block">Formula Expression (in x, y) *</label>
                      <input
                        id="nt-expr"
                        required
                        value={newTool.expression}
                        onChange={(e) => setNewTool({ ...newTool, expression: e.target.value })}
                        className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="nt-desc" className="text-xs font-medium block">Short Description</label>
                      <input
                        id="nt-desc"
                        value={newTool.shortDescription}
                        onChange={(e) => setNewTool({ ...newTool, shortDescription: e.target.value })}
                        className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                      />
                    </div>
                  </div>
                  {dupStatusMsg && (
                    <div className="text-xs p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-medium">{dupStatusMsg}</div>
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleCheckDuplicate}
                      className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                    >
                      Run Duplicate Check First
                    </button>
                    <button type="submit" className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                      Create &amp; Publish Tool
                    </button>
                  </div>
                </form>
              )}

              {editingTool && (
                <form onSubmit={handleSaveToolEdit} className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">Editing: {editingTool.id}</h2>
                    <button type="button" onClick={() => setEditingTool(null)} className="text-xs underline">Cancel</button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="English Title" className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm" />
                    <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as PublicationStatus })} className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm">
                      <option value="published">published</option>
                      <option value="draft">draft</option>
                      <option value="archived">archived</option>
                    </select>
                    <input value={editForm.hiName} onChange={(e) => setEditForm({ ...editForm, hiName: e.target.value })} placeholder="Hindi Title Override" className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm" />
                    <input value={editForm.seoTitle} onChange={(e) => setEditForm({ ...editForm, seoTitle: e.target.value })} placeholder="SEO Title" className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm" />
                  </div>
                  <input value={editForm.shortDescription} onChange={(e) => setEditForm({ ...editForm, shortDescription: e.target.value })} placeholder="Short Description" className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm" />
                  <button type="submit" className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                    Save Override
                  </button>
                </form>
              )}

              <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                      <th className="py-3 px-4">Tool</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredTools.map((tool) => {
                      const isSoftDeleted = Boolean(overridesMap[tool.id]?.deleted);
                      return (
                        <tr key={tool.id} className={isSoftDeleted ? 'opacity-60' : ''}>
                          <td className="py-3 px-4">
                            <a
                              href={tool.canonicalUrl}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(tool.canonicalUrl);
                              }}
                              className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              {tool.name}
                            </a>
                            <div className="font-mono text-[11px] text-slate-500">{tool.slug}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{tool.category}</td>
                          <td className="py-3 px-4">
                            <select
                              aria-label={`Publication status for ${tool.name}`}
                              value={tool.status}
                              onChange={(e) => handleQuickStatus(tool, e.target.value as PublicationStatus)}
                              className="min-h-[34px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                            >
                              <option value="published">published</option>
                              <option value="draft">draft</option>
                              <option value="archived">archived</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(tool)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-blue-600"
                            >
                              Edit
                            </button>
                            {tool.status === 'archived' || isSoftDeleted ? (
                              <button
                                type="button"
                                onClick={() => handleRestoreTool(tool)}
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Restore
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSoftDeleteTool(tool)}
                                className="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs font-semibold"
                              >
                                Archive
                              </button>
                            )}
                            {customIdSet.has(tool.id) && (
                              <button
                                type="button"
                                aria-label={`Delete custom tool ${tool.name}`}
                                onClick={() => handleDeleteCustomTool(tool.id)}
                                className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'localization' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveSiteConfig} className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
                <h2 className="font-display text-lg font-bold">Global Website, SEO &amp; Regional Defaults</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block font-medium mb-1">Site Brand Name</label>
                    <input value={siteConfig.siteName} onChange={(e) => setSiteConfig({ ...siteConfig, siteName: e.target.value })} className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400" />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">SEO Title Suffix</label>
                    <input value={siteConfig.defaultTitleSuffix} onChange={(e) => setSiteConfig({ ...siteConfig, defaultTitleSuffix: e.target.value })} className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400" />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Default Currency ISO</label>
                    <input value={siteConfig.defaultCurrency} onChange={(e) => setSiteConfig({ ...siteConfig, defaultCurrency: e.target.value.toUpperCase() })} className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 font-mono" />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Default Language Code</label>
                    <input value={siteConfig.defaultLanguage} onChange={(e) => setSiteConfig({ ...siteConfig, defaultLanguage: e.target.value.toLowerCase() })} className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 font-mono" />
                  </div>
                </div>
                <div className="text-xs">
                  <label className="block font-medium mb-1">Default Meta Description</label>
                  <input value={siteConfig.defaultSeoDescription} onChange={(e) => setSiteConfig({ ...siteConfig, defaultSeoDescription: e.target.value })} className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400" />
                </div>
                <button type="submit" className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                  Save Website Configuration
                </button>
              </form>

              <form onSubmit={handleSaveTranslation} className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
                <h2 className="font-display text-lg font-bold">Owner Translation Review &amp; UI String Overrides</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <input value={newTransLang} onChange={(e) => setNewTransLang(e.target.value)} placeholder="Language ISO (e.g., hi, es, ar)" className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 font-mono" />
                  <input value={newTransKey} onChange={(e) => setNewTransKey(e.target.value)} placeholder="Key (e.g., nav.home, hero.title)" className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 font-mono" />
                  <input value={newTransVal} onChange={(e) => setNewTransVal(e.target.value)} placeholder="Reviewed Translation Text" className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400" />
                </div>
                <button type="submit" className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                  Approve &amp; Save Translation Override
                </button>

                {translations.length > 0 && (
                  <div className="overflow-x-auto border border-slate-300 dark:border-slate-700 rounded-xl mt-3">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-300 dark:border-slate-700">
                          <th className="p-2.5">Lang</th>
                          <th className="p-2.5">Key</th>
                          <th className="p-2.5">Value</th>
                          <th className="p-2.5 text-right">Remove</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {translations.map((tr) => (
                          <tr key={`${tr.langCode}-${tr.key}`}>
                            <td className="p-2.5 font-mono">{tr.langCode}</td>
                            <td className="p-2.5 font-mono">{tr.key}</td>
                            <td className="p-2.5">{tr.value}</td>
                            <td className="p-2.5 text-right">
                              <button type="button" onClick={() => handleDeleteTranslation(tr.langCode, tr.key)} className="text-rose-600 underline">Delete</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </form>
            </div>
          )}

          {tab === 'security' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* MFA Box */}
                <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                    <h2 className="font-display text-lg font-bold">Two-Factor Authentication (TOTP MFA)</h2>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Status: <strong>{overview?.mfaEnabled ? 'ENABLED (Protected by Authenticator App)' : 'Not Enabled'}</strong> · Single-use recovery codes left: <strong>{overview?.recoveryRemaining ?? 0}</strong>.
                  </p>

                  {!overview?.mfaEnabled ? (
                    !mfaEnrollData ? (
                      <button type="button" onClick={handleStartMfaEnroll} className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                        Set Up Authenticator (2FA)
                      </button>
                    ) : (
                      <form onSubmit={handleEnableMfa} className="space-y-3 border-t border-slate-300 dark:border-slate-700 pt-3">
                        <div className="flex flex-col sm:flex-row gap-4 items-center">
                          <img src={mfaEnrollData.qrDataUrl} alt="TOTP QR Code" className="w-36 h-36 rounded-lg border border-slate-200" />
                          <div className="text-xs space-y-2">
                            <div>Scan with Google Authenticator, 1Password, or Aegis, or enter Base32 secret manually:</div>
                            <div className="font-mono p-2 rounded bg-slate-100 dark:bg-slate-800 break-all">{mfaEnrollData.secret}</div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <input
                            required
                            inputMode="numeric"
                            value={mfaVerifyInput}
                            onChange={(e) => setMfaVerifyInput(e.target.value)}
                            placeholder="Enter 6-digit code to activate"
                            className="flex-1 min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-mono"
                          />
                          <button type="submit" className="min-h-[40px] px-4 rounded-xl bg-emerald-700 text-white text-xs font-semibold">
                            Verify &amp; Enable
                          </button>
                        </div>
                      </form>
                    )
                  ) : (
                    <form onSubmit={handleDisableMfa} className="flex gap-2">
                      <input
                        required
                        inputMode="numeric"
                        value={mfaDisableCode}
                        onChange={(e) => setMfaDisableCode(e.target.value)}
                        placeholder="6-digit code to disable MFA"
                        className="flex-1 min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-xs font-mono"
                      />
                      <button type="submit" className="min-h-[40px] px-4 rounded-xl border border-rose-300 text-rose-700 text-xs font-semibold">
                        Disable MFA
                      </button>
                    </form>
                  )}

                  <div className="pt-2 border-t border-slate-300 dark:border-slate-700">
                    <button type="button" onClick={handleRegenerateRecoveryCodes} className="text-xs text-blue-700 dark:text-blue-400 underline font-medium">
                      Regenerate 8 Single-Use Recovery Codes
                    </button>
                  </div>
                </div>

                {/* Change Passcode Box */}
                <form onSubmit={handleChangePasscode} className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold">Rotate Owner Passcode</h2>
                  <div className="space-y-2 text-xs">
                    <input type="password" required value={currPassInput} onChange={(e) => setCurrPassInput(e.target.value)} placeholder="Current Passcode" className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400" />
                    <input type="password" required minLength={8} value={nextPassInput} onChange={(e) => setNextPassInput(e.target.value)} placeholder="New Passcode (min 8 chars)" className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400" />
                  </div>
                  <button type="submit" className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                    Update Owner Passcode
                  </button>
                </form>
              </div>

              {/* Security Audit Log */}
              <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-3">
                <h2 className="font-display text-lg font-bold">Security Audit Trail (Latest {auditLogs.length} Events)</h2>
                <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-300 dark:border-slate-700 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-300 dark:border-slate-700">
                        <th className="p-2.5">Timestamp</th>
                        <th className="p-2.5">Action</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">IP Hash</th>
                        <th className="p-2.5">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="p-2.5 font-mono whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                          <td className="p-2.5 font-mono">{log.action}</td>
                          <td className="p-2.5 font-semibold">{log.status}</td>
                          <td className="p-2.5 font-mono">{log.ipHash}</td>
                          <td className="p-2.5">{log.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['all', 'open', 'reviewed', 'resolved'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReportFilter(st)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold capitalize ${
                      reportFilter === st
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredReports.length === 0 ? (
                <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                  No problem reports or contact submissions in this filter yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReports.map((rep) => (
                    <div key={rep.id} className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-mono text-slate-500">
                          [{rep.type.toUpperCase()}] {rep.category} · {new Date(rep.createdAt).toLocaleString()}
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Status for report ${rep.id}`}
                            value={rep.status}
                            onChange={(e) => handleReportStatus(rep.id, e.target.value as ProblemReport['status'])}
                            className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                          >
                            <option value="open">open</option>
                            <option value="reviewed">reviewed</option>
                            <option value="resolved">resolved</option>
                          </select>
                          <button
                            type="button"
                            aria-label={`Delete report ${rep.id}`}
                            onClick={() => handleDeleteReport(rep.id)}
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200">{rep.description}</p>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-4">
                        <span>From: {rep.name} {rep.email ? `(${rep.email})` : ''}</span>
                        {rep.toolName && <span>Tool: {rep.toolName}</span>}
                        {rep.pageUrl && <span className="font-mono">URL: {rep.pageUrl}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
