import React, { useMemo, useState } from 'react';
import { AtSign, Check, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import {
  cleanUsernameHandle,
  convertUsernameCases,
  generateUsernamesByCategory,
  PLATFORM_USERNAME_RULES,
  SocialPlatformId,
  validateUsernameSyntax,
} from '../../core/phase2/usernameHelpers';

export const UsernameToolsWorkbench: React.FC<{ preset?: string }> = ({ preset }) => {
  const [keyword, setKeyword] = useState('WorldCalc');
  const [styleTag, setStyleTag] = useState('Studio');
  const [platform, setPlatform] = useState<SocialPlatformId>('instagram');
  const [seedOffset, setSeedOffset] = useState(0);
  const [copiedItem, setCopiedItem] = useState('');

  const generated = useMemo(
    () => generateUsernamesByCategory(preset || 'username-generator', keyword, styleTag, seedOffset),
    [preset, keyword, styleTag, seedOffset]
  );
  const syntax = useMemo(() => validateUsernameSyntax(keyword, platform), [keyword, platform]);
  const cleaned = useMemo(() => cleanUsernameHandle(keyword, platform), [keyword, platform]);
  const cases = useMemo(() => convertUsernameCases(keyword), [keyword]);

  const handleCopy = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedItem(val);
      setTimeout(() => setCopiedItem(''), 1500);
    } catch {}
  };

  return (
    <div className="mt-5 rounded-2xl border border-[#B8D7EE] dark:border-zinc-700 bg-[#FFFFFF] dark:bg-zinc-900 p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAF5FA] dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#EAF5FA] flex items-center justify-center">
            <AtSign className="w-4 h-4 text-[#4C95D5]" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#38678B] dark:text-white">
              Live Username, Rules &amp; Profile Lookup Workbench
            </h3>
            <p className="text-xs text-[#38678B]/80 dark:text-zinc-400">
              Generate clean handles, validate platform rules, and verify directly on official network URLs.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSeedOffset((s) => s + 1)}
          className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>New Variations</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Keyword / Draft Handle
          </label>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 text-sm text-[#232428] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Style / Niche Tag
          </label>
          <input
            type="text"
            value={styleTag}
            onChange={(e) => setStyleTag(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 text-sm text-[#232428] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Platform Ruleset
          </label>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as SocialPlatformId)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#EAF5FA]/60 dark:bg-zinc-950 text-xs font-semibold text-[#38678B] dark:text-zinc-100"
          >
            {Object.values(PLATFORM_USERNAME_RULES).map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({r.minLength}–{r.maxLength} chars)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Syntax & Official Lookup Bar */}
      <div className="rounded-xl border border-[#B8D7EE] bg-[#EAF5FA]/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 text-xs">
          <div className="font-bold text-[#38678B]">
            Syntax Check: {syntax.valid ? 'Compliant' : 'Needs Adjustment'} · Cleaned: <span className="font-mono">{cleaned}</span>
          </div>
          <div className="text-[#38678B]/85">
            {syntax.issues.length > 0 ? syntax.issues.join(' ') : PLATFORM_USERNAME_RULES[platform].ruleSummary}
          </div>
        </div>
        <a
          href={syntax.officialLookupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3.5 py-2 rounded-lg border border-[#4C95D5] bg-[#FFFFFF] hover:bg-[#EAF5FA] text-xs font-semibold text-[#38678B] inline-flex items-center gap-1.5 shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Check Profile on {PLATFORM_USERNAME_RULES[platform].label}</span>
        </a>
      </div>

      {/* Generated Handles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
        {generated.handles.map((h) => (
          <div
            key={h}
            className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950"
          >
            <span className="font-mono text-xs font-semibold text-[#232428] dark:text-zinc-100 truncate">{h}</span>
            <button
              type="button"
              onClick={() => handleCopy(h)}
              className="px-2.5 py-1 rounded bg-[#EAF5FA] hover:bg-[#4C95D5] hover:text-white text-[#38678B] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
            >
              {copiedItem === h ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedItem === h ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Case Variants */}
      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#EAF5FA]">
        {cases.slice(0, 5).map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => handleCopy(c.value)}
            className="px-2.5 py-1 rounded border border-[#B8D7EE] bg-[#EAF5FA]/40 hover:bg-[#EAF5FA] font-mono text-[11px] text-[#38678B]"
          >
            {c.label}: <strong>{c.value}</strong>
          </button>
        ))}
      </div>
    </div>
  );
};
