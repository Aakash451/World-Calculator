import React, { useMemo, useState } from 'react';
import { Check, Copy, Youtube } from 'lucide-react';
import { runYoutubeCreatorUtility } from '../../core/phase2/youtubeCreatorHelpers';

const QUICK_YT_MODES: { id: string; label: string }[] = [
  { id: 'youtube-title-generator', label: 'Titles' },
  { id: 'youtube-description-generator', label: 'Description' },
  { id: 'youtube-hashtag-generator', label: 'Hashtags' },
  { id: 'youtube-tags-generator', label: 'Tags (500)' },
  { id: 'youtube-seo-checker', label: 'SEO Audit' },
  { id: 'youtube-chapters-timestamp-builder', label: 'Chapters' },
  { id: 'youtube-script-generator', label: 'Script' },
  { id: 'youtube-thumbnail-text-generator', label: 'Thumbnail Text' },
];

export const YoutubeCreatorWorkbench: React.FC<{ preset?: string }> = ({ preset }) => {
  const [activePreset, setActivePreset] = useState<string>(preset || 'youtube-title-generator');
  const [topic, setTopic] = useState<string>('Browser Video Editing & Audio Mastering');
  const [niche, setNiche] = useState<string>('Creator Tutorials');
  const [audience, setAudience] = useState<string>('YouTubers & Students');
  const [handle, setHandle] = useState<string>('@worldcalculator');
  const [secondaryText, setSecondaryText] = useState<string>(
    '00:00 Introduction\n01:20 Core Workflow\n03:45 Export & SEO Checklist'
  );
  const [copied, setCopied] = useState(false);

  const output = useMemo(
    () =>
      runYoutubeCreatorUtility(activePreset, {
        topic,
        niche,
        audience,
        handle,
        secondaryText,
      }),
    [activePreset, topic, niche, audience, handle, secondaryText]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(output.outputText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="mt-5 rounded-2xl border border-[#B8D7EE] dark:border-zinc-700 bg-[#FFFFFF] dark:bg-zinc-900 p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAF5FA] dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#EAF5FA] flex items-center justify-center">
            <Youtube className="w-4 h-4 text-[#4C95D5]" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#38678B] dark:text-white">
              Live YouTube Creator Workbench
            </h3>
            <p className="text-xs text-[#38678B]/80 dark:text-zinc-400">
              Instant real-time generation &amp; YouTube Studio policy character checks.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy Output'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_YT_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setActivePreset(m.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              activePreset === m.id
                ? 'bg-[#4C95D5] text-white border-[#4C95D5]'
                : 'bg-[#EAF5FA] text-[#38678B] border-[#B8D7EE] hover:bg-[#d7ebf6]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Video Topic / Title Draft ({topic.length}/100)
          </label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 text-sm text-[#232428] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Focus Niche / Keyword
          </label>
          <input
            type="text"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 text-sm text-[#232428] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Target Audience
          </label>
          <input
            type="text"
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 text-sm text-[#232428] dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Channel @Handle
          </label>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 text-sm text-[#232428] dark:text-white"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
          Draft Description / Timestamps / Transcript / Hashtags ({secondaryText.length}/5000)
        </label>
        <textarea
          rows={3}
          value={secondaryText}
          onChange={(e) => setSecondaryText(e.target.value)}
          className="w-full p-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 font-mono text-xs text-[#232428] dark:text-white"
        />
      </div>

      <div className="rounded-xl border border-[#B8D7EE] bg-[#EAF5FA] dark:bg-zinc-950 p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#38678B] dark:text-sky-300">{output.primary}</span>
          <div className="flex flex-wrap gap-2">
            {output.stats.map((st) => (
              <span key={st.label} className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#B8D7EE] text-[11px] font-mono text-[#38678B]">
                {st.label}: {st.value}
              </span>
            ))}
          </div>
        </div>
        <pre className="whitespace-pre-wrap break-words font-mono text-xs text-[#232428] dark:text-zinc-100 bg-[#FFFFFF] dark:bg-zinc-900 p-3 rounded-lg border border-[#B8D7EE] max-h-64 overflow-y-auto">
          {output.outputText}
        </pre>
      </div>
    </div>
  );
};
