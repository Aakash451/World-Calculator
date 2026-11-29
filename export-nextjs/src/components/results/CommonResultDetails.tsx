import React from 'react';
import { DetailedCalculationResult } from '../../core/types';
import { TranslationDictionary } from '../../core/i18n/en';

interface CommonResultDetailsProps {
  result: DetailedCalculationResult;
  dict: TranslationDictionary;
}

export const CommonResultDetails: React.FC<CommonResultDetailsProps> = ({ result, dict }) => {
  return (
    <div className="mt-6 space-y-6 border-t border-slate-200 dark:border-slate-800 pt-6">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
          {dict.tool.formulaHeading}
        </h3>
        <div className="rounded-lg bg-slate-100 dark:bg-slate-800/70 p-3.5 font-mono text-xs sm:text-sm text-slate-800 dark:text-slate-200 space-y-1.5 overflow-x-auto">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Formula: </span>
            <span>{result.formula}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Substituted: </span>
            <span className="text-blue-700 dark:text-blue-400">{result.substitutedFormula}</span>
          </div>
        </div>
      </div>

      {result.steps.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
            {dict.tool.stepsHeading}
          </h3>
          <ol className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            {result.steps.map((st) => (
              <li key={st.step} className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {String(st.step).padStart(2, '0')}.
                  </span>
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">{st.title}</div>
                    <div className="font-mono text-xs text-slate-600 dark:text-slate-400 break-all">{st.expression}</div>
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400 tabular-nums sm:text-right shrink-0">
                  {st.result}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {result.intermediateValues.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
            Intermediate Values &amp; Reference Data
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {result.intermediateValues.map((item) => (
              <div
                key={item.label}
                className="flex items-baseline justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800/80"
              >
                <dt className="text-slate-600 dark:text-slate-400">{item.label}</dt>
                <dd className="font-mono text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums text-right">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {dict.tool.interpretationHeading}
        </h3>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{result.interpretation}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          <strong className="font-medium text-slate-700 dark:text-slate-300">Rounding &amp; Precision:</strong>{' '}
          {result.roundingNote}
        </p>
      </div>

      {(result.assumptions.length > 0 || result.limitations.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-xs text-slate-600 dark:text-slate-400">
          {result.assumptions.length > 0 && (
            <div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">Assumptions</h4>
              <ul className="list-disc pl-4 space-y-1">
                {result.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}
          {result.limitations.length > 0 && (
            <div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">Limitations</h4>
              <ul className="list-disc pl-4 space-y-1">
                {result.limitations.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {result.disclaimer && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200">
          <strong className="font-semibold">Disclaimer:</strong> {result.disclaimer}
        </div>
      )}
    </div>
  );
};
