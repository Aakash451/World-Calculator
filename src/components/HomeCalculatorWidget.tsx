import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, History, Trash2 } from 'lucide-react';
import { AngleMode, evaluateExpression } from '../core/mathParser';
import { TranslationDictionary } from '../core/i18n/en';

interface HistoryEntry {
  expression: string;
  result: string;
  mode: AngleMode;
}

interface HomeCalculatorWidgetProps {
  dict: TranslationDictionary;
}

export const HomeCalculatorWidget: React.FC<HomeCalculatorWidgetProps> = ({ dict }) => {
  const [tab, setTab] = useState<'basic' | 'scientific'>('basic');
  const [expression, setExpressionState] = useState<string>('');
  const expressionRef = useRef<string>('');
  const [displayResult, setDisplayResult] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [angleMode, setAngleMode] = useState<AngleMode>('deg');
  const [memory, setMemory] = useState<number>(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);

  const setExpression = useCallback((next: string | ((prev: string) => string)) => {
    const resolved = typeof next === 'function' ? next(expressionRef.current) : next;
    expressionRef.current = resolved;
    setExpressionState(resolved);
  }, []);

  const runEvaluate = useCallback(
    (exprToEval = expressionRef.current, recordHistory = true) => {
      if (!exprToEval.trim()) {
        setErrorMsg('');
        setDisplayResult('');
        return;
      }
      const outcome = evaluateExpression(exprToEval, { angleMode });
      if (!outcome.ok) {
        setErrorMsg(outcome.error);
        return;
      }
      setErrorMsg('');
      setDisplayResult(outcome.formatted);
      if (recordHistory) {
        setHistory((prev) => [{ expression: exprToEval, result: outcome.formatted, mode: angleMode }, ...prev].slice(0, 12));
      }
    },
    [angleMode]
  );

  const appendToken = useCallback(
    (token: string) => {
      setErrorMsg('');
      setExpression((prev) => prev + token);
    },
    [setExpression]
  );

  const handleBackspace = useCallback(() => {
    setErrorMsg('');
    setExpression((prev) => {
      const next = prev.length <= 1 ? '' : prev.slice(0, -1);
      if (!next) setDisplayResult('');
      return next;
    });
  }, [setExpression]);

  const handleClear = useCallback(() => {
    setErrorMsg('');
    setExpression('');
    setDisplayResult('');
  }, [setExpression]);

  // Keyboard support when calculator input is focused or on key shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runEvaluate(expressionRef.current, true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleClear();
    }
  };

  useEffect(() => {
    // Live preview calculation without mutating history when angleMode toggles
    if (expressionRef.current.trim()) {
      const out = evaluateExpression(expressionRef.current, { angleMode });
      if (out.ok) {
        setDisplayResult(out.formatted);
        setErrorMsg('');
      }
    } else {
      setDisplayResult('');
      setErrorMsg('');
    }
  }, [angleMode]);

  const handleMemory = (action: 'MC' | 'MR' | 'M+' | 'M-') => {
    if (action === 'MC') {
      setMemory(0);
    } else if (action === 'MR') {
      appendToken(String(memory));
    } else {
      const val = Number(displayResult);
      if (!Number.isNaN(val)) {
        setMemory((m) => (action === 'M+' ? m + val : m - val));
      }
    }
  };

  const basicRows: { label: string; ariaLabel?: string; testId?: string; token?: string; action?: 'clear' | 'back' | 'eval'; variant?: 'op' | 'eq' | 'fn' | 'danger' }[][] = [
    [
      { label: 'AC', ariaLabel: 'All Clear', testId: 'home-calc-clear', action: 'clear', variant: 'danger' },
      { label: '(', token: '(', variant: 'fn' },
      { label: ')', token: ')', variant: 'fn' },
      { label: '÷', ariaLabel: 'Divide', token: '/', variant: 'op' },
    ],
    [
      { label: '7', token: '7' },
      { label: '8', token: '8' },
      { label: '9', token: '9' },
      { label: '×', ariaLabel: 'Multiply', token: '*', variant: 'op' },
    ],
    [
      { label: '4', token: '4' },
      { label: '5', token: '5' },
      { label: '6', token: '6' },
      { label: '−', ariaLabel: 'Subtract', token: '-', variant: 'op' },
    ],
    [
      { label: '1', token: '1' },
      { label: '2', token: '2' },
      { label: '3', token: '3' },
      { label: '+', ariaLabel: 'Add', token: '+', variant: 'op' },
    ],
    [
      { label: '0', token: '0' },
      { label: '.', token: '.' },
      { label: '⌫', ariaLabel: 'Backspace', testId: 'home-calc-backspace', action: 'back', variant: 'fn' },
      { label: '=', ariaLabel: 'Equals', testId: 'home-calc-equals', action: 'eval', variant: 'eq' },
    ],
  ];

  const scientificKeys: { label: string; token: string }[] = [
    { label: 'sin', token: 'sin(' },
    { label: 'cos', token: 'cos(' },
    { label: 'tan', token: 'tan(' },
    { label: '√', token: 'sqrt(' },
    { label: 'asin', token: 'asin(' },
    { label: 'acos', token: 'acos(' },
    { label: 'atan', token: 'atan(' },
    { label: 'x²', token: '^2' },
    { label: 'log', token: 'log(' },
    { label: 'ln', token: 'ln(' },
    { label: 'xʸ', token: '^' },
    { label: 'n!', token: '!' },
    { label: 'π', token: 'pi' },
    { label: 'e', token: 'e' },
    { label: '1/x', token: '^(-1)' },
    { label: '|x|', token: 'abs(' },
  ];

  return (
    <section
      aria-label="Interactive Basic and Scientific Calculator"
      className="rounded-2xl border border-[#B8D7EE] dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#0d1017] p-4 sm:p-5 shadow-sm"
    >
      {/* Top control strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAF5FA] dark:border-zinc-800">
        <div className="inline-flex rounded-lg bg-[#EAF5FA] dark:bg-[#06070a] p-1 border border-[#B8D7EE] dark:border-zinc-800" role="tablist" aria-label="Calculator Mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'basic'}
            onClick={() => setTab('basic')}
            className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'basic'
                ? 'bg-[#4C95D5] text-white shadow-xs'
                : 'text-[#38678B] dark:text-zinc-400 hover:text-[#232428] dark:hover:text-white'
            }`}
          >
            {dict.home.basicTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'scientific'}
            onClick={() => setTab('scientific')}
            className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'scientific'
                ? 'bg-[#4C95D5] text-white shadow-xs'
                : 'text-[#38678B] dark:text-zinc-400 hover:text-[#232428] dark:hover:text-white'
            }`}
          >
            {dict.home.scientificTab}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'scientific' && (
            <button
              type="button"
              onClick={() => setAngleMode((m) => (m === 'deg' ? 'rad' : 'deg'))}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-[#F5B82E] bg-[#FFF8E6] dark:bg-zinc-900 text-xs font-mono font-bold text-[#232428] dark:text-sky-400 hover:bg-[#ffefc2] whitespace-nowrap shrink-0"
              aria-label={`Angle mode ${angleMode.toUpperCase()}, click to switch`}
            >
              {angleMode.toUpperCase()}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowHistory((h) => !h)}
            aria-expanded={showHistory}
            aria-label={dict.home.historyTitle}
            className="min-h-[36px] px-3 py-1 rounded-lg border border-[#B8D7EE] dark:border-zinc-700 bg-[#EAF5FA] dark:bg-zinc-900 text-xs font-semibold text-[#38678B] dark:text-zinc-200 hover:bg-[#d7ebf6] dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <History className="w-3.5 h-3.5 text-[#4C95D5]" />
            <span className="tabular-nums">{history.length}</span>
          </button>
        </div>
      </div>

      {/* High-Contrast Charcoal Display Screen (strictly blank until user types) */}
      <div dir="ltr" className="mt-3 rounded-xl bg-[#232428] text-white p-4 border border-[#38678B]/40 min-h-[112px] flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-mono text-[#EAF5FA]/75 mb-1.5">
          <span>
            {tab === 'scientific' ? `Mode: ${angleMode.toUpperCase()}` : 'Arithmetic'}
            {memory !== 0 ? ` · M=${memory}` : ''}
          </span>
          <span className="text-[11px] text-[#F5B82E] tabular-nums">Enter = Eval · Esc = Clear</span>
        </div>
        <label htmlFor="home-calc-input" className="sr-only">
          Calculator expression input
        </label>
        <input
          id="home-calc-input"
          type="text"
          value={expression}
          onChange={(e) => {
            const val = e.target.value;
            setErrorMsg('');
            setExpression(val);
            if (!val.trim()) setDisplayResult('');
          }}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent text-right font-mono text-sm sm:text-base font-medium text-white placeholder:text-zinc-400 focus:outline-none tabular-nums"
          placeholder=""
        />
        <div
          data-testid="home-calc-result"
          className="mt-1 min-h-[36px] text-right font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums break-all"
        >
          {errorMsg ? 'Error' : displayResult}
        </div>
        {errorMsg && <div className="mt-1 text-right text-xs font-medium text-[#F5B82E]">{errorMsg}</div>}
      </div>

      {/* Memory row + Quick % utility */}
      <div dir="ltr" className="mt-3 grid grid-cols-5 gap-1.5">
        {(['MC', 'MR', 'M+', 'M-'] as const).map((mKey) => (
          <button
            key={mKey}
            type="button"
            onClick={() => handleMemory(mKey)}
            className="min-h-[38px] rounded-lg border border-[#B8D7EE] dark:border-zinc-800 bg-[#EAF5FA] dark:bg-[#131722] hover:bg-[#d7ebf6] dark:hover:bg-[#1a2030] text-xs font-mono font-semibold text-[#38678B] dark:text-zinc-200 transition-colors"
          >
            {mKey}
          </button>
        ))}
        <button
          type="button"
          onClick={() => appendToken('%')}
          aria-label="Percent"
          className="min-h-[38px] rounded-lg border border-[#B8D7EE] dark:border-zinc-800 bg-[#EAF5FA] dark:bg-[#131722] hover:bg-[#d7ebf6] dark:hover:bg-[#1a2030] text-xs font-mono font-bold text-[#38678B] dark:text-zinc-200 transition-colors"
        >
          %
        </button>
      </div>

      {/* Keypad */}
      <div dir="ltr" className={`mt-2.5 grid gap-2 ${tab === 'scientific' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {tab === 'scientific' && (
          <div className="grid grid-cols-4 gap-1.5">
            {scientificKeys.map((k) => (
              <button
                key={k.label}
                type="button"
                onClick={() => appendToken(k.token)}
                className="min-h-[44px] rounded-lg border border-[#B8D7EE] dark:border-zinc-800 bg-[#EAF5FA]/70 dark:bg-[#131722] hover:bg-[#EAF5FA] dark:hover:bg-[#1a2030] font-mono text-xs sm:text-sm font-semibold text-[#38678B] dark:text-zinc-200 transition-colors"
              >
                {k.label}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-4 gap-1.5">
          {basicRows.flat().map((btn) => (
            <button
              key={btn.label}
              type="button"
              aria-label={btn.ariaLabel || btn.label}
              data-testid={btn.testId}
              onClick={() => {
                if (btn.action === 'clear') handleClear();
                else if (btn.action === 'back') handleBackspace();
                else if (btn.action === 'eval') runEvaluate(expressionRef.current, true);
                else if (btn.token) appendToken(btn.token);
              }}
              className={`min-h-[46px] rounded-lg font-mono text-base font-bold transition-colors inline-flex items-center justify-center ${
                btn.variant === 'eq'
                  ? 'bg-[#4C95D5] hover:bg-[#38678B] text-white shadow-xs'
                  : btn.variant === 'op'
                  ? 'bg-[#EAF5FA] dark:bg-sky-950/50 text-[#38678B] dark:text-sky-300 border border-[#4C95D5]/50 dark:border-sky-800/70 hover:bg-[#d7ebf6] dark:hover:bg-sky-900/50'
                  : btn.variant === 'danger'
                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-900/70 hover:bg-rose-100 dark:hover:bg-rose-900/60'
                  : btn.variant === 'fn'
                  ? 'bg-[#EAF5FA]/80 dark:bg-zinc-800 text-[#38678B] dark:text-zinc-100 border border-[#B8D7EE] dark:border-zinc-700 hover:bg-[#d7ebf6] dark:hover:bg-zinc-700'
                  : 'bg-[#FFFFFF] dark:bg-[#141824] border border-[#B8D7EE] dark:border-zinc-800 text-[#232428] dark:text-zinc-100 hover:bg-[#EAF5FA]/60 dark:hover:bg-[#1b2131] shadow-2xs'
              }`}
            >
              {btn.action === 'back' ? (
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <Delete className="w-4 h-4" />
                </span>
              ) : (
                btn.label
              )}
            </button>
          ))}
        </div>
      </div>

      {/* History Drawer */}
      {showHistory && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{dict.home.historyTitle}</span>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="text-xs text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>{dict.home.clearHistory}</span>
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{dict.home.noHistory}</p>
          ) : (
            <ul className="space-y-1.5 max-h-40 overflow-y-auto">
              {history.map((item, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => {
                      setExpression(item.expression);
                      setDisplayResult(item.result);
                      setAngleMode(item.mode);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-xs font-mono"
                  >
                    <span className="text-slate-600 dark:text-slate-400 truncate">{item.expression}</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                      = {item.result}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
