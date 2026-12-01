import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Keyboard, Pause, Play, RotateCcw, Sparkles, Timer } from 'lucide-react';
import {
  computeTypingMetrics,
  findKeyForChar,
  FINGER_ZONE_META,
  getDailyChallengeText,
  QWERTY_ROWS,
  TYPING_LESSONS,
  TypingModeId,
} from '../../core/phase2/typingMasterHelpers';

interface TypingBestRecord {
  bestNetWpm: number;
  bestAccuracy: number;
  sessionsCompleted: number;
}

const STORAGE_KEY = 'wc-typing-master-stats-v1';

function loadBestStats(): Record<string, TypingBestRecord> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TypingBestRecord>;
  } catch {
    return {};
  }
}

function saveBestStats(next: Record<string, TypingBestRecord>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

export const TypingMasterWorkbench: React.FC<{ preset?: string }> = ({ preset }) => {
  const initialMode = useMemo<TypingModeId>(() => {
    const match = TYPING_LESSONS.find((l) => l.id === preset);
    return match ? match.id : 'beginner';
  }, [preset]);

  const [mode, setMode] = useState<TypingModeId>(initialMode);
  const [durationSec, setDurationSec] = useState<number>(60);
  const [customText, setCustomText] = useState<string>(
    'Practice builds speed cleanly: type steady words, watch your finger placement, and keep accuracy high.'
  );
  const [typed, setTyped] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'finished'>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [bestMap, setBestMap] = useState<Record<string, TypingBestRecord>>(() =>
    typeof window !== 'undefined' ? loadBestStats() : {}
  );
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeLesson = useMemo(
    () => TYPING_LESSONS.find((l) => l.id === mode) || TYPING_LESSONS[1],
    [mode]
  );

  const targetText = useMemo(() => {
    if (mode === 'custom') return customText.trim() || TYPING_LESSONS[1].text;
    if (mode === 'daily-challenge') return getDailyChallengeText();
    return activeLesson.text;
  }, [mode, customText, activeLesson]);

  const elapsedSeconds = Math.max(1, durationSec - secondsLeft);
  const metrics = useMemo(
    () => computeTypingMetrics(targetText, typed, status === 'idle' ? 0 : elapsedSeconds),
    [targetText, typed, status, elapsedSeconds]
  );

  const recordSessionIfBest = useCallback(
    (finalTyped: string, finalElapsed: number) => {
      const m = computeTypingMetrics(targetText, finalTyped, Math.max(1, finalElapsed));
      setBestMap((prev) => {
        const cur = prev[mode] || { bestNetWpm: 0, bestAccuracy: 0, sessionsCompleted: 0 };
        const updated: Record<string, TypingBestRecord> = {
          ...prev,
          [mode]: {
            bestNetWpm: Math.max(cur.bestNetWpm, m.netWpm),
            bestAccuracy: Math.max(cur.bestAccuracy, m.accuracyPct),
            sessionsCompleted: cur.sessionsCompleted + 1,
          },
        };
        saveBestStats(updated);
        return updated;
      });
    },
    [mode, targetText]
  );

  useEffect(() => {
    if (status !== 'running') return;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setStatus('finished');
          recordSessionIfBest(typed, durationSec);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [status, durationSec, typed, recordSessionIfBest]);

  const resetSession = useCallback(
    (nextMode = mode, nextDur = durationSec) => {
      setMode(nextMode);
      setDurationSec(nextDur);
      setSecondsLeft(nextDur);
      setTyped('');
      setStatus('idle');
      window.setTimeout(() => inputRef.current?.focus(), 30);
    },
    [mode, durationSec]
  );

  const handleTypingChange = (nextVal: string) => {
    if (status === 'finished') return;
    if (status === 'idle' && nextVal.length > 0) {
      setStatus('running');
    } else if (status === 'paused' && nextVal.length !== typed.length) {
      setStatus('running');
    }
    const clamped = nextVal.slice(0, targetText.length);
    setTyped(clamped);

    if (clamped.length >= targetText.length && targetText.length > 0) {
      setStatus('finished');
      recordSessionIfBest(clamped, Math.max(1, durationSec - secondsLeft));
    }
  };

  const nextChar = targetText[typed.length] || '';
  const targetKeyInfo = useMemo(() => findKeyForChar(nextChar), [nextChar]);
  const fingerInfo = targetKeyInfo.key ? FINGER_ZONE_META[targetKeyInfo.key.finger] : null;
  const currentBest = bestMap[mode];

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      data-testid="typing-master-workbench"
      className="mt-5 rounded-2xl border border-[#B8D7EE] dark:border-zinc-700 bg-[#FFFFFF] dark:bg-zinc-900 p-4 sm:p-6 space-y-5 shadow-xs"
    >
      {/* Top Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAF5FA] dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EAF5FA] dark:bg-sky-950 flex items-center justify-center border border-[#4C95D5]/30">
            <Keyboard className="w-5 h-5 text-[#4C95D5]" />
          </div>
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#38678B] dark:text-white">
              Interactive Typing Master Studio
            </h3>
            <p className="text-xs text-[#38678B]/80 dark:text-zinc-400">
              {mode === 'custom' ? 'Custom Passage Drill' : activeLesson.tip}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentBest && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFF8E6] border border-[#F5B82E] text-xs font-semibold text-[#232428]">
              <Award className="w-3.5 h-3.5 text-[#F5B82E]" />
              <span>Best: {currentBest.bestNetWpm} WPM ({currentBest.bestAccuracy}%)</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setStatus((s) => (s === 'running' ? 'paused' : s === 'paused' ? 'running' : s))}
            disabled={status === 'idle' || status === 'finished'}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#4C95D5]/40 bg-[#EAF5FA] hover:bg-[#d8ecf6] disabled:opacity-50 text-xs font-semibold text-[#38678B] inline-flex items-center gap-1.5"
          >
            {status === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{status === 'paused' ? 'Resume' : 'Pause'}</span>
          </button>
          <button
            type="button"
            onClick={() => resetSession(mode, durationSec)}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Controls: Lesson Mode + Timed Test Duration */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-7">
          <label htmlFor="tm-lesson-select" className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Lesson / Practice Track
          </label>
          <select
            id="tm-lesson-select"
            value={mode}
            onChange={(e) => resetSession(e.target.value as TypingModeId, durationSec)}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#B8D7EE] dark:border-zinc-700 bg-[#EAF5FA]/60 dark:bg-zinc-950 text-sm font-medium text-[#38678B] dark:text-zinc-100"
          >
            {TYPING_LESSONS.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                [{lesson.level}] {lesson.title} ({lesson.language})
              </option>
            ))}
            <option value="custom">[Custom] Paste Your Own Practice Text</option>
          </select>
        </div>

        <div className="md:col-span-5">
          <span className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Timed Test Duration
          </span>
          <div className="grid grid-cols-5 gap-1.5">
            {[60, 120, 300, 600, 900].map((sec) => {
              const active = durationSec === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => resetSession(mode, sec)}
                  className={`min-h-[42px] rounded-lg text-xs font-mono font-bold border transition-colors ${
                    active
                      ? 'bg-[#4C95D5] text-white border-[#4C95D5]'
                      : 'bg-[#FFFFFF] dark:bg-zinc-950 text-[#38678B] dark:text-zinc-200 border-[#B8D7EE] dark:border-zinc-700 hover:bg-[#EAF5FA]'
                  }`}
                >
                  {sec / 60}m
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {mode === 'custom' && (
        <div>
          <label htmlFor="tm-custom-text" className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Custom Typing Passage
          </label>
          <textarea
            id="tm-custom-text"
            rows={2}
            value={customText}
            onChange={(e) => {
              setCustomText(e.target.value);
              setTyped('');
              setStatus('idle');
              setSecondsLeft(durationSec);
            }}
            className="w-full p-3 rounded-lg border border-[#B8D7EE] dark:border-zinc-700 bg-[#FFFFFF] dark:bg-zinc-950 text-sm text-[#38678B] dark:text-zinc-100"
          />
        </div>
      )}

      {/* Live Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="p-3 rounded-xl border border-[#B8D7EE] bg-[#EAF5FA] dark:bg-zinc-950">
          <div className="text-[11px] font-semibold text-[#38678B] dark:text-zinc-400">Net Speed</div>
          <div data-testid="tm-live-wpm" className="font-mono text-xl font-bold text-[#232428] dark:text-white tabular-nums">
            {metrics.netWpm} <span className="text-xs font-normal">WPM</span>
          </div>
        </div>
        <div className="p-3 rounded-xl border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950">
          <div className="text-[11px] font-semibold text-[#38678B] dark:text-zinc-400">Gross / CPM</div>
          <div className="font-mono text-xl font-bold text-[#38678B] dark:text-white tabular-nums">
            {metrics.grossWpm} <span className="text-xs font-normal">/ {metrics.cpm}</span>
          </div>
        </div>
        <div className="p-3 rounded-xl border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950">
          <div className="text-[11px] font-semibold text-[#38678B] dark:text-zinc-400">Accuracy</div>
          <div className="font-mono text-xl font-bold text-[#4C95D5] tabular-nums">{metrics.accuracyPct}%</div>
        </div>
        <div className="p-3 rounded-xl border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950">
          <div className="text-[11px] font-semibold text-[#38678B] dark:text-zinc-400">Errors</div>
          <div className="font-mono text-xl font-bold text-rose-600 tabular-nums">{metrics.errorChars}</div>
        </div>
        <div className="col-span-2 sm:col-span-1 p-3 rounded-xl border border-[#232428] bg-[#232428] text-white">
          <div className="text-[11px] font-semibold text-[#F5B82E] inline-flex items-center gap-1">
            <Timer className="w-3 h-3" />
            <span>Time Left</span>
          </div>
          <div className="font-mono text-xl font-bold tabular-nums">{formatClock(secondsLeft)}</div>
        </div>
      </div>

      {/* Live Highlighted Passage */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="rounded-xl border-2 border-[#4C95D5]/50 bg-[#EAF5FA]/45 dark:bg-zinc-950 p-4 sm:p-5 cursor-text"
      >
        <div className="flex items-center justify-between text-xs text-[#38678B] dark:text-zinc-400 mb-2">
          <span className="font-semibold">
            {status === 'idle'
              ? 'Click box below and start typing to begin timer'
              : status === 'paused'
              ? 'Paused — type to resume'
              : status === 'finished'
              ? 'Session complete!'
              : `Progress: ${metrics.completionPct}%`}
          </span>
          {fingerInfo && status !== 'finished' && (
            <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${fingerInfo.badgeClass}`}>
              Next: {nextChar === ' ' ? 'Space Bar' : `"${nextChar}"`} · {fingerInfo.label}
              {targetKeyInfo.needsShift ? ' + Shift' : ''}
            </span>
          )}
        </div>

        <p
          aria-label="Target typing passage"
          className="font-mono text-base sm:text-lg leading-relaxed tracking-wide select-none break-words"
        >
          {targetText.split('').map((ch, idx) => {
            const isTyped = idx < typed.length;
            const isCurrent = idx === typed.length && status !== 'finished';
            const correct = isTyped && typed[idx] === ch;
            return (
              <span
                key={idx}
                className={
                  isTyped
                    ? correct
                      ? 'text-emerald-700 bg-emerald-100/70 rounded-xs'
                      : 'text-rose-700 bg-rose-200/80 underline decoration-rose-600 rounded-xs'
                    : isCurrent
                    ? 'bg-[#4C95D5] text-white underline decoration-[#F5B82E] decoration-2 rounded-xs px-[1px]'
                    : 'text-[#38678B] dark:text-zinc-300'
                }
              >
                {ch}
              </span>
            );
          })}
        </p>

        <div className="mt-3">
          <label htmlFor="tm-live-input" className="sr-only">
            Type the passage here
          </label>
          <textarea
            ref={inputRef}
            id="tm-live-input"
            data-testid="tm-live-input"
            rows={2}
            value={typed}
            onChange={(e) => handleTypingChange(e.target.value)}
            disabled={status === 'finished'}
            placeholder="Start typing here..."
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            className="w-full p-3 rounded-lg border border-[#4C95D5] bg-[#FFFFFF] dark:bg-zinc-900 font-mono text-sm sm:text-base text-[#232428] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4C95D5]"
          />
        </div>
      </div>

      {/* Completion Summary Card */}
      {status === 'finished' && (
        <div className="rounded-xl border border-[#4C95D5] bg-[#EAF5FA] dark:bg-sky-950/30 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#38678B] dark:text-white">
              <CheckCircle2 className="w-5 h-5 text-[#4C95D5]" />
              <span>Session Finished — {metrics.netWpm} Net WPM at {metrics.accuracyPct}% Accuracy</span>
            </div>
            <button
              type="button"
              onClick={() => resetSession(mode, durationSec)}
              className="px-3.5 py-1.5 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs font-semibold"
            >
              Try Again
            </button>
          </div>
          {metrics.weakKeys.length > 0 && (
            <div className="text-xs text-[#38678B] dark:text-zinc-300 flex flex-wrap items-center gap-2">
              <span className="font-semibold">Keys to drill next:</span>
              {metrics.weakKeys.map((wk) => (
                <span key={wk.char} className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#F5B82E] font-mono text-[#232428]">
                  {wk.char} ({wk.misses}×)
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Visual Interactive QWERTY Keyboard with Finger Zones (touch-capable on mobile) */}
      <div className="rounded-xl border border-[#B8D7EE] bg-[#EAF5FA]/40 dark:bg-zinc-950 p-3 sm:p-4 space-y-2 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#38678B] dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#F5B82E]" />
            <span>Interactive QWERTY Keyboard &amp; Finger Placement Guide (Tap any key on touch devices)</span>
          </span>
          <span>Highlighted = Next Target Key</span>
        </div>

        <div className="w-full min-w-[420px] space-y-1.5">
          {QWERTY_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex items-center justify-center gap-1">
              {row.map((cap) => {
                const isTarget = targetKeyInfo.key?.id === cap.id;
                const isShiftTarget =
                  targetKeyInfo.needsShift && (cap.id === 'ShiftLeft' || cap.id === 'ShiftRight');
                const zone = FINGER_ZONE_META[cap.finger];
                const clickableChar = cap.chars[0];

                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => {
                      if (!clickableChar || status === 'finished') return;
                      if (cap.id === 'Backspace') {
                        handleTypingChange(typed.slice(0, -1));
                      } else if (cap.id !== 'Tab' && cap.id !== 'Enter') {
                        const charToAppend = nextChar && cap.chars.includes(nextChar) ? nextChar : clickableChar;
                        handleTypingChange(typed + charToAppend);
                      }
                    }}
                    className={`h-9 sm:h-10 px-1 sm:px-1.5 rounded-lg border font-mono text-[11px] font-bold transition-all flex flex-col items-center justify-center select-none ${
                      cap.widthClass || 'min-w-[24px] flex-1'
                    } ${
                      isTarget
                        ? `${zone.activeBg} border-[#232428] ring-2 ring-[#F5B82E] scale-[1.03]`
                        : isShiftTarget
                        ? 'bg-[#F5B82E] text-[#232428] border-[#232428]'
                        : 'bg-[#FFFFFF] dark:bg-zinc-900 text-[#38678B] dark:text-zinc-200 border-[#B8D7EE] dark:border-zinc-700 hover:bg-[#EAF5FA]'
                    }`}
                  >
                    {cap.shiftLabel && <span className="text-[9px] opacity-70 leading-none">{cap.shiftLabel}</span>}
                    <span className="leading-tight">{cap.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
