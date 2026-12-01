import React from 'react';
import { DetailedCalculationResult } from '../../core/types';
import { TranslationDictionary } from '../../core/i18n/en';

interface CommonResultDetailsProps {
  result: DetailedCalculationResult;
  dict: TranslationDictionary;
}

export const CommonResultDetails: React.FC<CommonResultDetailsProps> = ({ result, dict }) => {
  return (
    <div className="mt-6 space-y-6 border-t border-[#4C95D5]/25 dark:border-slate-700 pt-6">
      <div>
        <h3 className="text-sm font-semibold text-[#38678B] dark:text-white mb-2">
          {dict.tool.formulaHeading}
        </h3>
        <div className="rounded-lg border border-[#4C95D5]/30 dark:border-slate-700 bg-[#EAF5FA] dark:bg-slate-950 p-3.5 font-mono text-xs sm:text-sm text-[#38678B] dark:text-slate-100 space-y-1.5 overflow-x-auto">
          <div>
            <span className="text-[#38678B]/80 dark:text-slate-300 font-semibold">Formula: </span>
            <span>{result.formula}</span>
          </div>
          <div>
            <span className="text-[#38678B]/80 dark:text-slate-300 font-semibold">Substituted: </span>
            <span className="text-[#4C95D5] font-semibold">{result.substitutedFormula}</span>
          </div>
        </div>
      </div>

      {result.steps.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[#38678B] dark:text-white mb-2.5">
            {dict.tool.stepsHeading}
          </h3>
          <ol className="divide-y divide-[#4C95D5]/15 dark:divide-slate-800 border border-[#4C95D5]/30 dark:border-slate-700 rounded-lg bg-[#FFFFFF] dark:bg-slate-900">
            {result.steps.map((st) => (
              <li key={st.step} className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#4C95D5] mt-0.5 tabular-nums">
                    {String(st.step).padStart(2, '0')}.
                  </span>
                  <div>
                    <div className="font-semibold text-[#38678B] dark:text-white">{st.title}</div>
                    <div className="font-mono text-xs text-[#38678B]/80 dark:text-slate-300 break-all">{st.expression}</div>
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold text-[#4C95D5] tabular-nums sm:text-right shrink-0">
                  {st.result}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {result.intermediateValues.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[#38678B] dark:text-white mb-2">
            Intermediate Values &amp; Reference Data
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {result.intermediateValues.map((item) => (
              <div
                key={item.label}
                className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#4C95D5]/15 dark:border-slate-800"
              >
                <dt className="text-[#38678B]/85 dark:text-slate-300">{item.label}</dt>
                <dd className="font-mono text-xs sm:text-sm font-semibold text-[#38678B] dark:text-white tabular-nums text-right">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#38678B] dark:text-white">
          {dict.tool.interpretationHeading}
        </h3>
        <p className="text-sm leading-relaxed text-[#38678B]/90 dark:text-slate-200">{result.interpretation}</p>
        <p className="text-xs text-[#38678B]/85 dark:text-slate-300">
          <strong className="font-semibold text-[#38678B] dark:text-white">Rounding &amp; Precision:</strong>{' '}
          {result.roundingNote}
        </p>
      </div>

      {(result.assumptions.length > 0 || result.limitations.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-xs text-[#38678B]/85 dark:text-slate-300">
          {result.assumptions.length > 0 && (
            <div>
              <h4 className="font-semibold text-[#38678B] dark:text-white mb-1.5">Assumptions</h4>
              <ul className="list-disc pl-4 space-y-1">
                {result.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}
          {result.limitations.length > 0 && (
            <div>
              <h4 className="font-semibold text-[#38678B] dark:text-white mb-1.5">Limitations</h4>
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
        <div className="rounded-lg border border-[#F5B82E] dark:border-amber-700 bg-[#EAF5FA] dark:bg-amber-950/40 p-3.5 text-xs font-medium text-[#38678B] dark:text-amber-100">
          <strong className="font-bold">Disclaimer:</strong> {result.disclaimer}
        </div>
      )}
    </div>
  );
};
