import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Play, AlertCircle } from 'lucide-react';
import { DetailedCalculationResult, ToolDefinition, ToolInputs } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { localizeValidationError } from '../core/i18n';
import { getCurrencySpec, WORLD_CURRENCIES } from '../core/localization/currencies';
import { ResultRenderer } from './results/ResultRenderer';

interface ToolRunnerProps {
  tool: ToolDefinition;
  dict: TranslationDictionary;
  currencyCode?: string;
  currencyUserSelected?: boolean;
}

function buildDefaults(tool: ToolDefinition, currencyCode?: string, currencyUserSelected?: boolean): ToolInputs {
  const out: ToolInputs = {};
  for (const field of tool.inputs) {
    if (field.name === 'currency' && currencyUserSelected && currencyCode) {
      out[field.name] = getCurrencySpec(currencyCode).symbol;
    } else {
      out[field.name] = field.defaultValue;
    }
  }
  return out;
}

export const ToolRunner: React.FC<ToolRunnerProps> = ({ tool, dict, currencyCode, currencyUserSelected }) => {
  const initialDefaults = useMemo(
    () => buildDefaults(tool, currencyCode, currencyUserSelected),
    [tool, currencyCode, currencyUserSelected]
  );
  const [inputs, setInputs] = useState<ToolInputs>(initialDefaults);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [result, setResult] = useState<DetailedCalculationResult | null>(() => {
    const v = tool.validate(initialDefaults);
    return v.valid ? tool.calculate(initialDefaults) : null;
  });

  useEffect(() => {
    const defaults = buildDefaults(tool, currencyCode, currencyUserSelected);
    setInputs(defaults);
    setErrors({});
    const v = tool.validate(defaults);
    setResult(v.valid ? tool.calculate(defaults) : null);
  }, [tool]);

  useEffect(() => {
    if (!currencyUserSelected || !currencyCode) return;
    if (!tool.inputs.some((f) => f.name === 'currency')) return;
    const targetSymbol = getCurrencySpec(currencyCode).symbol;
    setInputs((prev) => {
      if (prev.currency === targetSymbol) return prev;
      const next = { ...prev, currency: targetSymbol };
      const v = tool.validate(next);
      if (v.valid) setResult(tool.calculate(next));
      return next;
    });
  }, [currencyCode, currencyUserSelected, tool]);

  const handleFieldChange = (name: string, value: string | number | boolean) => {
    setInputs((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = tool.validate(inputs);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setResult(tool.calculate(inputs));
  };

  const handleReset = () => {
    const defaults = buildDefaults(tool, currencyCode, currencyUserSelected);
    setInputs(defaults);
    setErrors({});
    const v = tool.validate(defaults);
    setResult(v.valid ? tool.calculate(defaults) : null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Interactive Inputs Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="lg:col-span-5 min-w-0 rounded-2xl border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#4C95D5]/20 dark:border-slate-800">
          <h2 className="text-base font-semibold text-[#38678B] dark:text-white">
            {dict.tool.inputsHeading}
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[38px] px-3 py-1 rounded-lg border border-[#4C95D5]/35 dark:border-slate-600 bg-[#EAF5FA] dark:bg-slate-800 text-xs font-semibold text-[#38678B] dark:text-slate-100 hover:bg-[#4C95D5] hover:text-white dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{dict.tool.reset}</span>
          </button>
        </div>

        <div className="space-y-4">
          {tool.inputs.map((field) => {
            const val = inputs[field.name] ?? field.defaultValue;
            const err = localizeValidationError(errors[field.name], dict.locale);
            const inputId = `field-${tool.id}-${field.name}`;

            if (field.type === 'checkbox') {
              return (
                <div key={field.name} className="space-y-1">
                  <label htmlFor={inputId} className="flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                      className="w-4 h-4 rounded border-[#4C95D5]/50 text-[#4C95D5] focus:ring-[#4C95D5]"
                    />
                    <span className="text-sm font-medium text-[#38678B] dark:text-slate-100">{field.label}</span>
                  </label>
                  {err && (
                    <p className="text-xs font-medium text-rose-700 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{err}</span>
                    </p>
                  )}
                </div>
              );
            }

            const resolvedOptions =
              field.name === 'currency'
                ? WORLD_CURRENCIES.map((c) => ({
                    value: c.symbol,
                    label: `${c.code} (${c.symbol.trim()}) — ${c.name}`,
                  }))
                : (field.options ?? []);

            return (
              <div key={field.name} className="space-y-1.5">
                <label htmlFor={inputId} className="block text-sm font-semibold text-[#38678B] dark:text-slate-100">
                  {field.label}
                  {field.unit ? <span className="text-xs font-medium text-[#38678B]/75 dark:text-slate-300 ml-1">({field.unit})</span> : null}
                </label>

                {field.type === 'select' ? (
                  <>
                    <select
                      id={inputId}
                      value={String(val)}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#4C95D5]/35 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-950 text-sm font-medium text-[#38678B] dark:text-slate-100"
                    >
                      {resolvedOptions.map((opt) => (
                        <option key={`${opt.value}-${opt.label}`} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {field.name === 'currency' && (
                      <p className="text-[11px] font-medium text-[#38678B]/80 dark:text-slate-300">
                        {dict.locale === 'hi'
                          ? 'सभी 36 विश्व मुद्राएँ उपलब्ध हैं (केवल प्रदर्शन प्रतीक; लाइव FX विनिमय दर लागू नहीं होती)।'
                          : 'Supports all 36 world currencies (symbol formatting only — numerical inputs are not FX-converted).'}
                      </p>
                    )}
                  </>
                ) : field.type === 'textarea' ? (
                  <textarea
                    id={inputId}
                    rows={4}
                    value={String(val)}
                    placeholder={field.placeholder}
                    onChange={(e) => handleFieldChange(field.name, e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#4C95D5]/35 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-950 font-mono text-xs sm:text-sm text-[#38678B] dark:text-slate-100 placeholder:text-[#38678B]/55 dark:placeholder:text-slate-400"
                  />
                ) : (
                  <input
                    id={inputId}
                    type={field.type === 'expression' ? 'text' : field.type}
                    value={String(val)}
                    placeholder={field.placeholder}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    onChange={(e) => handleFieldChange(field.name, e.target.value)}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg border bg-[#FFFFFF] dark:bg-slate-950 dark:[color-scheme:dark] text-sm text-[#38678B] dark:text-slate-100 placeholder:text-[#38678B]/55 dark:placeholder:text-slate-400 tabular-nums ${
                      field.type === 'expression' ? 'font-mono' : ''
                    } ${err ? 'border-rose-600' : 'border-[#4C95D5]/35 dark:border-slate-700'}`}
                  />
                )}

                {field.helpText && <p className="text-xs font-medium text-[#38678B]/80 dark:text-slate-300">{field.helpText}</p>}
                {err && (
                  <p role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{err}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#4C95D5] hover:bg-[#38678B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
        >
          <Play className="w-4 h-4" />
          <span>{dict.tool.calculate}</span>
        </button>
      </form>

      {/* Right: Category-Specific Detailed Results */}
      <div className="lg:col-span-7 min-w-0 rounded-2xl border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
        <div className="pb-3 mb-4 border-b border-[#4C95D5]/20 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#38678B] dark:text-white">
            {dict.tool.resultsHeading}
          </h2>
          <span className="text-xs font-medium text-[#4C95D5] dark:text-slate-300 font-mono">{tool.subcategory}</span>
        </div>

        {result ? (
          <ResultRenderer result={result} dict={dict} />
        ) : (
          <div className="py-10 text-center text-sm font-medium text-[#38678B] dark:text-slate-300">
            {dict.locale === 'hi'
              ? `परिणाम देखने के लिए ऊपर दिए गए मान सुधारें और "${dict.tool.calculate}" पर क्लिक करें।`
              : `Adjust inputs and click ${dict.tool.calculate} to view results.`}
          </div>
        )}
      </div>
    </div>
  );
};
