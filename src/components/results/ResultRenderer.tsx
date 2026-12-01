import React, { Suspense, lazy, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { DetailedCalculationResult } from '../../core/types';
import { TranslationDictionary } from '../../core/i18n/en';
import { CommonResultDetails } from './CommonResultDetails';
import { DeveloperResultView } from './DeveloperResultView';
import { ClientFileHasherWidget, ClientImageProcessorWidget } from './InteractiveUtilityWidgets';

const AudioStudioWidget = lazy(() =>
  import('./MediaAndDocWorkbenches').then((m) => ({ default: m.AudioStudioWidget }))
);
const VideoStudioWidget = lazy(() =>
  import('./MediaAndDocWorkbenches').then((m) => ({ default: m.VideoStudioWidget }))
);
const ImageStudioWidget = lazy(() =>
  import('./MediaAndDocWorkbenches').then((m) => ({ default: m.ImageStudioWidget }))
);
const PdfStudioWidget = lazy(() =>
  import('./MediaAndDocWorkbenches').then((m) => ({ default: m.PdfStudioWidget }))
);
const ImageAdvancedStudioWidget = lazy(() =>
  import('./ImageAdvancedStudios').then((m) => ({ default: m.ImageAdvancedStudioWidget }))
);
const PdfToImageWidget = lazy(() =>
  import('./PdfToImageAndDownloaderWidgets').then((m) => ({ default: m.PdfToImageWidget }))
);
const MediaDownloadWorkbench = lazy(() =>
  import('./PdfToImageAndDownloaderWidgets').then((m) => ({ default: m.MediaDownloadWorkbench }))
);
const LongVideoClipperWorkbench = lazy(() =>
  import('./LongVideoClipperWorkbench').then((m) => ({ default: m.LongVideoClipperWorkbench }))
);
const VideoEffectsAndConverterWorkbench = lazy(() =>
  import('./VideoEffectsAndConverterWorkbench').then((m) => ({ default: m.VideoEffectsAndConverterWorkbench }))
);
const VideoCreationAndRecorderWorkbench = lazy(() =>
  import('./VideoCreationAndRecorderWorkbench').then((m) => ({ default: m.VideoCreationAndRecorderWorkbench }))
);
const ExpandedUtilityStudioWidget = lazy(() =>
  import('./ExpandedUtilityWorkbenches').then((m) => ({ default: m.ExpandedUtilityStudioWidget }))
);
const OmniVideoDownloaderWorkbench = lazy(() =>
  import('./OmniVideoDownloaderWorkbench').then((m) => ({ default: m.OmniVideoDownloaderWorkbench }))
);
const OmniAudioStudioWorkbench = lazy(() =>
  import('./OmniAudioStudioWorkbench').then((m) => ({ default: m.OmniAudioStudioWorkbench }))
);
const OmniImageStudioWorkbench = lazy(() =>
  import('./OmniImageStudioWorkbench').then((m) => ({ default: m.OmniImageStudioWorkbench }))
);
const TypingMasterWorkbench = lazy(() =>
  import('./TypingMasterWorkbench').then((m) => ({ default: m.TypingMasterWorkbench }))
);
const YoutubeCreatorWorkbench = lazy(() =>
  import('./YoutubeCreatorWorkbench').then((m) => ({ default: m.YoutubeCreatorWorkbench }))
);
const PdfWordWorkbench = lazy(() =>
  import('./PdfWordWorkbench').then((m) => ({ default: m.PdfWordWorkbench }))
);
const WhatsappToolsWorkbench = lazy(() =>
  import('./WhatsappToolsWorkbench').then((m) => ({ default: m.WhatsappToolsWorkbench }))
);
const UsernameToolsWorkbench = lazy(() =>
  import('./UsernameToolsWorkbench').then((m) => ({ default: m.UsernameToolsWorkbench }))
);

export const InteractiveWorkbenchSlot: React.FC<{ result: DetailedCalculationResult }> = ({ result }) => {
  if (!result.interactiveWidget) return null;
  if (result.interactiveWidget === 'image-processor') return <ClientImageProcessorWidget />;
  if (result.interactiveWidget === 'file-hasher') return <ClientFileHasherWidget />;
  return (
    <Suspense
      fallback={
        <div className="mt-5 rounded-xl border border-slate-300 dark:border-zinc-800 p-4 text-xs font-medium text-slate-700 dark:text-zinc-300">
          Loading interactive browser workbench...
        </div>
      }
    >
      {result.interactiveWidget === 'audio-studio' && <AudioStudioWidget preset={result.interactivePreset} />}
      {result.interactiveWidget === 'video-studio' && <VideoStudioWidget preset={result.interactivePreset} />}
      {result.interactiveWidget === 'image-studio' && <ImageStudioWidget preset={result.interactivePreset} />}
      {result.interactiveWidget === 'image-advanced-studio' && (
        <ImageAdvancedStudioWidget preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'pdf-studio' && <PdfStudioWidget preset={result.interactivePreset} />}
      {result.interactiveWidget === 'pdf-to-image' && <PdfToImageWidget />}
      {result.interactiveWidget === 'media-downloader' && (
        <MediaDownloadWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'long-video-clipper' && (
        <LongVideoClipperWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'video-effects-converter' && (
        <VideoEffectsAndConverterWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'video-creation-studio' && (
        <VideoCreationAndRecorderWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'expanded-utility-studio' && (
        <ExpandedUtilityStudioWidget
          preset={result.interactivePreset}
          exportText={result.developerPayload?.formattedOutput}
        />
      )}
      {result.interactiveWidget === 'omni-video-downloader' && (
        <OmniVideoDownloaderWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'omni-audio-studio' && (
        <OmniAudioStudioWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'omni-image-studio' && (
        <OmniImageStudioWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'typing-master' && (
        <TypingMasterWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'youtube-studio' && (
        <YoutubeCreatorWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'pdf-word-studio' && (
        <PdfWordWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'whatsapp-studio' && (
        <WhatsappToolsWorkbench preset={result.interactivePreset} />
      )}
      {result.interactiveWidget === 'username-studio' && (
        <UsernameToolsWorkbench preset={result.interactivePreset} />
      )}
    </Suspense>
  );
};

interface ResultProps {
  result: DetailedCalculationResult;
  dict: TranslationDictionary;
}

const MetricGrid: React.FC<{ metrics: DetailedCalculationResult['secondaryMetrics'] }> = ({ metrics }) => (
  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
    {metrics.map((m) => (
      <div
        key={m.label}
        className={`p-3.5 rounded-lg border ${
          m.highlight
            ? 'border-[#4C95D5] dark:border-sky-700 bg-[#EAF5FA] dark:bg-sky-950/40'
            : 'border-[#B8D7EE] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-950/70'
        }`}
      >
        <div className="text-xs font-medium text-[#38678B] dark:text-slate-300">{m.label}</div>
        <div className="mt-1 font-mono text-sm sm:text-base font-bold text-[#232428] dark:text-white tabular-nums break-words">
          {m.value}
        </div>
      </div>
    ))}
  </div>
);

const PrimaryBanner: React.FC<{ primary: DetailedCalculationResult['primary'] }> = ({ primary }) => (
  <div className="rounded-xl bg-[#4C95D5] dark:bg-sky-700 text-[#FFFFFF] p-5 border border-[#38678B] dark:border-sky-600 shadow-xs">
    <div className="text-xs font-semibold text-[#EAF5FA]">{primary.label}</div>
    <div className="mt-1 text-2xl sm:text-3xl font-bold font-mono tracking-tight tabular-nums break-words">
      {primary.value}
    </div>
    {primary.subtitle && <p className="mt-1.5 text-xs sm:text-sm text-[#EAF5FA]">{primary.subtitle}</p>}
  </div>
);

// 1. Financial Result View
export const FinancialResultView: React.FC<ResultProps> = ({ result, dict }) => {
  const totalChart = (result.breakdownChart ?? []).reduce((s, item) => s + Math.max(0, item.value), 0);

  return (
    <div>
      <PrimaryBanner primary={result.primary} />
      <MetricGrid metrics={result.secondaryMetrics} />

      {result.breakdownChart && result.breakdownChart.length > 0 && totalChart > 0 && (
        <div className="mt-5 p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2.5">
            Principal vs. Interest / Cost Breakdown
          </div>
          <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
            {result.breakdownChart.map((item) => {
              const pct = Math.max(2, (item.value / totalChart) * 100);
              return (
                <div
                  key={item.label}
                  className={item.colorClass}
                  style={{ width: `${pct}%` }}
                  title={`${item.label}: ${item.formattedValue}`}
                />
              );
            })}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-4 text-xs">
            {result.breakdownChart.map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <span className={`inline-block w-2.5 h-2.5 rounded-xs ${item.colorClass}`} />
                <span className="text-slate-700 dark:text-slate-300">{item.label}:</span>
                <span className="font-mono font-semibold text-slate-950 dark:text-white tabular-nums">
                  {item.formattedValue} ({((item.value / totalChart) * 100).toFixed(1)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.scheduleTable && result.scheduleTable.rows.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-950 dark:text-white mb-2.5">
            {result.scheduleTable.title}
          </h3>
          <div className="overflow-x-auto border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                  {result.scheduleTable.columns.map((col, idx) => (
                    <th
                      key={col}
                      className={`py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap ${
                        idx > 0 ? 'text-right' : ''
                      }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.scheduleTable.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-2 px-3 whitespace-nowrap ${
                          cIdx > 0
                            ? 'text-right font-mono tabular-nums text-slate-950 dark:text-slate-100'
                            : 'font-medium text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CommonResultDetails result={result} dict={dict} />
    </div>
  );
};

// 2. Mathematics Result View
export const MathResultView: React.FC<ResultProps> = ({ result, dict }) => (
  <div>
    <PrimaryBanner primary={result.primary} />
    <MetricGrid metrics={result.secondaryMetrics} />
    <CommonResultDetails result={result} dict={dict} />
  </div>
);

// 3. Date and Time Result View
export const DateTimeResultView: React.FC<ResultProps> = ({ result, dict }) => (
  <div>
    <PrimaryBanner primary={result.primary} />
    <MetricGrid metrics={result.secondaryMetrics} />
    <CommonResultDetails result={result} dict={dict} />
  </div>
);

// 4. Health & Fitness Result View (shows WHO BMI Scale ONLY when result is BMI!)
export const HealthResultView: React.FC<ResultProps> = ({ result, dict }) => {
  const isBmiTool = /bmi|body mass index/i.test(result.primary.label);
  const bmiNum = Number(result.primary.value);
  const clampedPct = Number.isFinite(bmiNum) ? Math.min(100, Math.max(0, ((bmiNum - 12) / (42 - 12)) * 100)) : 35;

  return (
    <div>
      <PrimaryBanner primary={result.primary} />
      {isBmiTool && (
        <div className="mt-5 p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
            <span>WHO Adult BMI Scale</span>
            <span className="font-mono tabular-nums">Normal Band: 18.5 – 24.9</span>
          </div>
          <div className="relative h-4 rounded-full overflow-hidden flex">
            <div className="bg-sky-500" style={{ width: '21.6%' }} title="Underweight (<18.5)" />
            <div className="bg-emerald-500" style={{ width: '21.6%' }} title="Normal (18.5–24.9)" />
            <div className="bg-amber-500" style={{ width: '16.6%' }} title="Overweight (25–29.9)" />
            <div className="bg-rose-500" style={{ width: '40.2%' }} title="Obesity (30+)" />
          </div>
          <div className="relative h-3 mt-1">
            <div
              className="absolute -translate-x-1/2 top-0 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[8px] border-l-transparent border-r-transparent border-b-slate-950 dark:border-b-white"
              style={{ left: `${clampedPct}%` }}
            />
          </div>
          <div className="mt-2 grid grid-cols-4 text-[11px] font-medium text-slate-700 dark:text-slate-300">
            <span>Under (&lt;18.5)</span>
            <span>Normal (18.5–24.9)</span>
            <span>Over (25–29.9)</span>
            <span className="text-right">Obese (30+)</span>
          </div>
        </div>
      )}
      <MetricGrid metrics={result.secondaryMetrics} />
      <CommonResultDetails result={result} dict={dict} />
    </div>
  );
};

// 5. Unit Conversion Result View
export const UnitConversionResultView: React.FC<ResultProps> = ({ result, dict }) => (
  <div>
    <PrimaryBanner primary={result.primary} />
    <div className="mt-5">
      <h3 className="text-sm font-semibold text-slate-950 dark:text-white mb-2.5">
        Equivalent Conversions Across Units
      </h3>
      <div className="overflow-x-auto border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              <th className="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200">Unit</th>
              <th className="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200 text-right">Converted Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {result.secondaryMetrics.map((m) => (
              <tr
                key={m.label}
                className={m.highlight ? 'bg-blue-50 dark:bg-blue-950/40 font-semibold' : ''}
              >
                <td className="py-2.5 px-4 text-slate-800 dark:text-slate-200">{m.label}</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-950 dark:text-white">
                  {m.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    <CommonResultDetails result={result} dict={dict} />
  </div>
);

// 6. Statistics Result View
export const StatisticsResultView: React.FC<ResultProps> = ({ result, dict }) => (
  <div>
    <PrimaryBanner primary={result.primary} />
    <MetricGrid metrics={result.secondaryMetrics} />
    <CommonResultDetails result={result} dict={dict} />
  </div>
);

// 7. Text Utilities Result View
export const TextUtilityResultView: React.FC<ResultProps> = ({ result, dict }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {}
  };

  return (
    <div>
      <PrimaryBanner primary={result.primary} />
      <InteractiveWorkbenchSlot result={result} />
      <MetricGrid metrics={result.secondaryMetrics} />

      {result.textPayload?.variants && (
        <div className="mt-5 space-y-2">
          <h3 className="text-sm font-semibold text-slate-950 dark:text-white">Processed Output</h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900">
            {result.textPayload.variants.map((v) => (
              <div key={v.label} className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300">{v.label}</div>
                  <div className="font-mono text-sm text-slate-950 dark:text-white break-all whitespace-pre-wrap">{v.value}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(v.label, v.value)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 shrink-0"
                >
                  {copiedKey === v.label ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === v.label ? dict.tool.copied : dict.tool.copyValue}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.textPayload?.frequencies && result.textPayload.frequencies.length > 0 && (
        <div className="mt-5 p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-950 dark:text-white mb-2.5">Top Word Frequency</h3>
          <div className="space-y-2">
            {result.textPayload.frequencies.map((f) => (
              <div key={f.label} className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-mono text-slate-900 dark:text-slate-100">{f.label}</span>
                <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">{f.count}×</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <CommonResultDetails result={result} dict={dict} />
    </div>
  );
};

// 9. Image, Color & Media Utilities Result View
export const ImageUtilityResultView: React.FC<ResultProps> = ({ result, dict }) => (
  <div>
    <PrimaryBanner primary={result.primary} />

    {result.colorPayload && (
      <div className="mt-5 p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-xl border border-slate-400 dark:border-slate-600 shrink-0 shadow-inner"
            style={{ backgroundColor: result.colorPayload.hex }}
            aria-label={`Color preview ${result.colorPayload.hex}`}
          />
          <div className="font-mono text-xs space-y-1 text-slate-800 dark:text-slate-200">
            <div><strong className="text-slate-950 dark:text-white">HEX:</strong> {result.colorPayload.hex}</div>
            <div><strong className="text-slate-950 dark:text-white">RGB:</strong> {result.colorPayload.rgb}</div>
            <div><strong className="text-slate-950 dark:text-white">HSL:</strong> {result.colorPayload.hsl}</div>
          </div>
        </div>
        {result.colorPayload.swatches && result.colorPayload.swatches.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            {result.colorPayload.swatches.map((sw, idx) => (
              <div key={`${sw.label}-${idx}`} className="rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
                <div className="h-10 w-full" style={{ backgroundColor: sw.hex }} />
                <div className="p-1.5 text-[11px]">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">{sw.label}</div>
                  <div className="font-mono text-slate-700 dark:text-slate-300">{sw.hex}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )}

    <MetricGrid metrics={result.secondaryMetrics} />

    <InteractiveWorkbenchSlot result={result} />

    <CommonResultDetails result={result} dict={dict} />
  </div>
);

// 10. File & Storage Utilities Result View
export const FileUtilityResultView: React.FC<ResultProps> = ({ result, dict }) => (
  <div>
    <PrimaryBanner primary={result.primary} />
    <InteractiveWorkbenchSlot result={result} />
    <MetricGrid metrics={result.secondaryMetrics} />
    <CommonResultDetails result={result} dict={dict} />
  </div>
);

export const ResultRenderer: React.FC<ResultProps> = ({ result, dict }) => {
  switch (result.layoutCategory) {
    case 'financial':
      return <FinancialResultView result={result} dict={dict} />;
    case 'mathematics':
      return <MathResultView result={result} dict={dict} />;
    case 'date-time':
      return <DateTimeResultView result={result} dict={dict} />;
    case 'health-fitness':
      return <HealthResultView result={result} dict={dict} />;
    case 'unit-conversion':
      return <UnitConversionResultView result={result} dict={dict} />;
    case 'statistics':
      return <StatisticsResultView result={result} dict={dict} />;
    case 'text-utilities':
      return <TextUtilityResultView result={result} dict={dict} />;
    case 'developer-utilities':
      return <DeveloperResultView result={result} dict={dict} />;
    case 'image-utilities':
      return <ImageUtilityResultView result={result} dict={dict} />;
    case 'file-utilities':
      return <FileUtilityResultView result={result} dict={dict} />;
    default:
      return <MathResultView result={result} dict={dict} />;
  }
};
