import React, { useCallback, useEffect, useState } from 'react';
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
  const [expression, setExpression] = useState<string>('125 * 8 + 45');
  const [displayResult, setDisplayResult] = useState<string>('1045');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [angleMode, setAngleMode] = useState<AngleMode>('deg');
  const [memory, setMemory] = useState<number>(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);

  const runEvaluate = useCallback(
    (exprToEval = expression, recordHistory = true) => {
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
    [expression, angleMode]
  );

  const appendToken = useCallback((token: string) => {
    setErrorMsg('');
    setExpression((prev) => (prev === '0' && /^[0-9]$/.test(token) ? token : prev + token));
  }, []);

  const handleBackspace = useCallback(() => {
    setErrorMsg('');
    setExpression((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  }, []);

  const handleClear = useCallback(() => {
    setErrorMsg('');
    setExpression('0');
    setDisplayResult('0');
  }, []);

  // Keyboard support when calculator input is focused or on key shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runEvaluate(expression, true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleClear();
    }
  };

  useEffect(() => {
    // Live preview calculation without mutating history when angleMode toggles
    if (expression.trim()) {
      const out = evaluateExpression(expression, { angleMode });
      if (out.ok) {
        setDisplayResult(out.formatted);
        setErrorMsg('');
      }
    }
  }, [angleMode]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const basicRows: { label: string; token?: string; action?: 'clear' | 'back' | 'eval'; variant?: 'op' | 'eq' | 'fn' }[][] = [
    [
      { label: '(', token: '(', variant: 'fn' },
      { label: ')', token: ')', variant: 'fn' },
      { label: '%', token: '%', variant: 'fn' },
      { label: 'AC', action: 'clear', variant: 'fn' },
    ],
    [
      { label: '7', token: '7' },
      { label: '8', token: '8' },
      { label: '9', token: '9' },
      { label: '÷', token: '/', variant: 'op' },
    ],
    [
      { label: '4', token: '4' },
      { label: '5', token: '5' },
      { label: '6', token: '6' },
      { label: '×', token: '*', variant: 'op' },
    ],
    [
      { label: '1', token: '1' },
      { label: '2', token: '2' },
      { label: '3', token: '3' },
      { label: '−', token: '-', variant: 'op' },
    ],
    [
      { label: '0', token: '0' },
      { label: '.', token: '.' },
      { label: '=', action: 'eval', variant: 'eq' },
      { label: '+', token: '+', variant: 'op' },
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
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs"
    >
      {/* Top control strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1" role="tablist" aria-label="Calculator Mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'basic'}
            onClick={() => setTab('basic')}
            className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'basic'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
              className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-semibold text-blue-700 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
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
            className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <History className="w-3.5 h-3.5" />
            <span>{history.length}</span>
          </button>
        </div>
      </div>

      {/* Display Screen */}
      <div className="mt-3 rounded-xl bg-slate-950 text-white p-4 border border-slate-800">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5">
          <span>
            {tab === 'scientific' ? `Mode: ${angleMode.toUpperCase()}` : 'Arithmetic'}
            {memory !== 0 ? ` · M=${memory}` : ''}
          </span>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className="text-slate-300 hover:text-white inline-flex items-center gap-1 px-1.5 py-0.5 rounded"
          >
            <Delete className="w-3.5 h-3.5" />
            <span>DEL</span>
          </button>
        </div>
        <label htmlFor="home-calc-input" className="sr-only">
          Calculator expression input
        </label>
        <input
          id="home-calc-input"
          type="text"
          value={expression}
          onChange={(e) => {
            setErrorMsg('');
            setExpression(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent text-right font-mono text-sm sm:text-base text-slate-300 focus:outline-none tabular-nums"
          placeholder="Enter expression..."
        />
        <div
          data-testid="home-calc-result"
          className="mt-1 text-right font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums break-all"
        >
          {errorMsg ? 'Error' : displayResult}
        </div>
        {errorMsg && <div className="mt-1 text-right text-xs text-rose-400">{errorMsg}</div>}
      </div>

      {/* Memory row */}
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {(['MC', 'MR', 'M+', 'M-'] as const).map((mKey) => (
          <button
            key={mKey}
            type="button"
            onClick={() => handleMemory(mKey)}
            className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-mono font-medium text-slate-700 dark:text-slate-300 transition-colors"
          >
            {mKey}
          </button>
        ))}
      </div>

      {/* Keypad */}
      <div className={`mt-2.5 grid gap-2 ${tab === 'scientific' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {tab === 'scientific' && (
          <div className="grid grid-cols-4 gap-1.5">
            {scientificKeys.map((k) => (
              <button
                key={k.label}
                type="button"
                onClick={() => appendToken(k.token)}
                className="min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 font-mono text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors"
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
              onClick={() => {
                if (btn.action === 'clear') handleClear();
                else if (btn.action === 'back') handleBackspace();
                else if (btn.action === 'eval') runEvaluate(expression, true);
                else if (btn.token) appendToken(btn.token);
              }}
              className={`min-h-[44px] rounded-lg font-mono text-base font-semibold transition-colors ${
                btn.variant === 'eq'
                  ? 'bg-blue-700 hover:bg-blue-800 text-white'
                  : btn.variant === 'op'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                  : btn.variant === 'fn'
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {btn.label}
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
