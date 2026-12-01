import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, AlertCircle } from 'lucide-react';
import { DetailedCalculationResult } from '../../core/types';
import { TranslationDictionary } from '../../core/i18n/en';
import { CommonResultDetails } from './CommonResultDetails';
import { InteractiveWorkbenchSlot } from './ResultRenderer';

interface Props {
  result: DetailedCalculationResult;
  dict: TranslationDictionary;
}

export const DeveloperResultView: React.FC<Props> = ({ result, dict }) => {
  const [qrPngUrl, setQrPngUrl] = useState<string>('');
  const [qrSvgMarkup, setQrSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const qrPayload = result.qrPayload;
  const devPayload = result.developerPayload;

  useEffect(() => {
    let active = true;
    if (!qrPayload) {
      setQrPngUrl('');
      setQrSvgMarkup('');
      return;
    }

    const opts = {
      errorCorrectionLevel: qrPayload.errorCorrection,
      width: qrPayload.size,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    };

    Promise.all([
      QRCode.toDataURL(qrPayload.text, opts),
      QRCode.toString(qrPayload.text, { type: 'svg', errorCorrectionLevel: qrPayload.errorCorrection, margin: 2 }),
    ])
      .then(([png, svg]) => {
        if (!active) return;
        setQrPngUrl(png);
        setQrSvgMarkup(svg);
      })
      .catch(() => {
        if (!active) return;
        setQrPngUrl('');
        setQrSvgMarkup('');
      });

    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const downloadSvg = () => {
    if (!qrSvgMarkup) return;
    const blob = new Blob([qrSvgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'world-calculator-qr.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const isInvalid = devPayload && !devPayload.isValid;

  return (
    <div>
      <div
        className={`rounded-xl p-5 border ${
          isInvalid
            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
            : 'bg-[#4C95D5] border-[#38678B] text-[#FFFFFF]'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className={`text-xs font-semibold ${isInvalid ? 'text-rose-800 dark:text-rose-200' : 'text-[#EAF5FA]'}`}>
              {result.primary.label}
            </div>
            <div
              className={`mt-1 text-xl sm:text-2xl font-bold font-mono break-all tabular-nums ${
                isInvalid ? 'text-rose-900 dark:text-rose-100 flex items-center gap-2' : 'text-white'
              }`}
            >
              {isInvalid && <AlertCircle className="w-5 h-5 shrink-0" />}
              <span>{result.primary.value}</span>
            </div>
            {result.primary.subtitle && (
              <p className={`mt-1.5 text-xs font-medium ${isInvalid ? 'text-rose-800 dark:text-rose-200' : 'text-[#EAF5FA]'}`}>
                {result.primary.subtitle}
              </p>
            )}
          </div>
          {devPayload && devPayload.isValid && (
            <button
              type="button"
              onClick={() => handleCopy(devPayload.formattedOutput)}
              className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#FFFFFF] hover:bg-[#EAF5FA] border border-[#38678B] text-[#38678B] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-[#4C95D5]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? dict.tool.copied : dict.tool.copyValue}</span>
            </button>
          )}
        </div>
      </div>

      {qrPayload && (
        <div className="mt-5 flex flex-col sm:flex-row items-center gap-6 p-5 rounded-xl border border-[#B8D7EE] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900">
          <div className="bg-white p-3 rounded-lg border border-[#B8D7EE] shrink-0">
            {qrPngUrl ? (
              <img
                src={qrPngUrl}
                alt={`QR Code for ${qrPayload.text}`}
                width={Math.min(qrPayload.size, 220)}
                height={Math.min(qrPayload.size, 220)}
                className="block w-44 h-44 object-contain"
              />
            ) : (
              <div className="w-44 h-44 flex items-center justify-center text-xs font-medium text-[#38678B]">Generating QR...</div>
            )}
          </div>
          <div className="space-y-3 flex-1">
            <div className="text-sm font-semibold text-[#38678B] dark:text-white">Export Options</div>
            <p className="text-xs text-[#38678B]/85 dark:text-slate-300">
              Download as crisp raster PNG ({qrPayload.size}×{qrPayload.size}px) or lossless vector SVG for print.
            </p>
            <div className="flex flex-wrap gap-2.5">
              {qrPngUrl && (
                <a
                  href={qrPngUrl}
                  download="world-calculator-qr.png"
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PNG</span>
                </a>
              )}
              {qrSvgMarkup && (
                <button
                  type="button"
                  onClick={downloadSvg}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[#B8D7EE] dark:border-slate-700 bg-[#EAF5FA] dark:bg-slate-800 hover:bg-[#d7ebf6] dark:hover:bg-slate-700 text-[#38678B] dark:text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download SVG</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {devPayload && devPayload.isValid && devPayload.formattedOutput && !qrPayload && (
        <div className="mt-5">
          <div className="text-xs font-semibold text-[#38678B] dark:text-slate-200 mb-1.5">Formatted Output</div>
          <pre className="p-4 rounded-xl bg-[#EAF5FA] dark:bg-slate-950 text-[#232428] dark:text-slate-100 font-mono text-xs whitespace-pre-wrap break-words overflow-y-auto max-h-80 border border-[#B8D7EE] dark:border-slate-800">
            <code>{devPayload.formattedOutput}</code>
          </pre>
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {result.secondaryMetrics.map((m) => (
          <div
            key={m.label}
            className="p-3 rounded-lg border border-[#B8D7EE] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-950/70"
          >
            <div className="text-xs font-medium text-[#38678B] dark:text-slate-300">{m.label}</div>
            <div className="mt-1 font-mono text-sm font-bold text-[#232428] dark:text-white tabular-nums break-words">
              {m.value}
            </div>
          </div>
        ))}
      </div>

      <InteractiveWorkbenchSlot result={result} />

      <CommonResultDetails result={result} dict={dict} />
    </div>
  );
};
