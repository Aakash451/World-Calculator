import React, { useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { AlertCircle, Check, Copy, Download, FileText, Upload } from 'lucide-react';
import {
  buildDocxZipBytes,
  classifyPdfPageSize,
  parseDocxXmlToBlocks,
  readZipTextEntries,
} from '../../core/phase2/pdfWordHelpers';

const MAX_BYTES = 50 * 1024 * 1024;

function toWinAnsiSafe(text: string): string {
  return text.replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function downloadUint8(bytes: Uint8Array, filename: string, mime: string) {
  const safeCopy = new Uint8Array(bytes);
  const blob = new Blob([safeCopy], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function extractPdfTextPages(buffer: ArrayBuffer): Promise<{ pages: string[]; totalPages: number }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await task.promise;
  const pages: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const line = tc.items
      .map((item) => ('str' in item ? String(item.str) : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    pages.push(line);
  }
  return { pages, totalPages: pdf.numPages };
}

export const PdfWordWorkbench: React.FC<{ preset?: string }> = ({ preset }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [renderedImages, setRenderedImages] = useState<{ page: number; dataUrl: string }[]>([]);
  const [compressQuality, setCompressQuality] = useState<'compact' | 'medium' | 'high'>('medium');
  const [copied, setCopied] = useState(false);

  const mode = preset || 'word-to-pdf';
  const expectsDocx = mode === 'word-to-pdf' || mode === 'docx-viewer';

  const handleRun = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setRenderedImages([]);
    if (!selectedFile) {
      setErrorMsg(`Please pick a local ${expectsDocx ? '.docx Word' : '.pdf'} file first.`);
      return;
    }
    if (selectedFile.size > MAX_BYTES) {
      setErrorMsg('File exceeds 50 MiB browser safety limit.');
      return;
    }

    setBusy(true);
    try {
      const buf = await selectedFile.arrayBuffer();

      if (mode === 'word-to-pdf' || mode === 'docx-viewer') {
        const entries = await readZipTextEntries(new Uint8Array(buf));
        const docXml = entries.get('word/document.xml');
        if (!docXml) {
          throw new Error('Could not find word/document.xml. Ensure this is a valid .docx (not legacy binary .doc).');
        }
        const blocks = parseDocxXmlToBlocks(docXml);
        const plain = blocks.map((b) => b.text).join('\n\n') || '(Empty document)';
        const wordCount = plain.split(/\s+/).filter(Boolean).length;
        setPreviewText(plain);

        if (mode === 'docx-viewer') {
          setStatusMsg(`Loaded ${blocks.length} paragraph(s) · ${wordCount} words · Ready to inspect or export .txt.`);
          return;
        }

        const pdfDoc = await PDFDocument.create();
        const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        let page = pdfDoc.addPage([595.28, 841.89]); // A4
        let y = 795;

        for (const block of blocks) {
          const isH = block.kind === 'heading1' || block.kind === 'heading2';
          const fontSize = block.kind === 'heading1' ? 16 : block.kind === 'heading2' ? 13 : 11;
          const font = isH ? fontBold : fontRegular;
          const words = toWinAnsiSafe(block.text).split(/\s+/);
          let line = '';
          for (const w of words) {
            const candidate = line ? `${line} ${w}` : w;
            if (font.widthOfTextAtSize(candidate, fontSize) > 505) {
              if (y < 55) {
                page = pdfDoc.addPage([595.28, 841.89]);
                y = 795;
              }
              page.drawText(line, { x: 45, y, size: fontSize, font, color: rgb(0.14, 0.16, 0.18) });
              y -= fontSize + 5;
              line = w;
            } else {
              line = candidate;
            }
          }
          if (line) {
            if (y < 55) {
              page = pdfDoc.addPage([595.28, 841.89]);
              y = 795;
            }
            page.drawText(line, { x: 45, y, size: fontSize, font, color: rgb(0.14, 0.16, 0.18) });
            y -= fontSize + 10;
          }
        }

        const outPdf = await pdfDoc.save();
        const baseName = selectedFile.name.replace(/\.docx$/i, '');
        downloadUint8(outPdf, `${baseName}.pdf`, 'application/pdf');
        setStatusMsg(
          `Converted ${blocks.length} Word paragraphs into a ${pdfDoc.getPageCount()}-page A4 PDF (${Math.round(outPdf.length / 1024)} KB).`
        );
      } else if (mode === 'pdf-to-word') {
        const { pages, totalPages } = await extractPdfTextPages(buf);
        const joined = pages.map((p, i) => `Page ${i + 1}\n${p || '(No selectable text on page)'}`).join('\n\n');
        setPreviewText(joined);
        const docxBytes = buildDocxZipBytes(
          selectedFile.name.replace(/\.pdf$/i, ''),
          pages.flatMap((p, idx) => [`--- Page ${idx + 1} ---`, p || '(Scanned / No selectable text)'])
        );
        const outName = `${selectedFile.name.replace(/\.pdf$/i, '')}.docx`;
        downloadUint8(
          docxBytes,
          outName,
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        );
        setStatusMsg(
          `Exported ${totalPages} PDF page(s) to ${outName} (${Math.round(docxBytes.length / 1024)} KB).`
        );
      } else if (mode === 'pdf-to-text') {
        const { pages, totalPages } = await extractPdfTextPages(buf);
        const text = pages.map((p, i) => `=== Page ${i + 1} ===\n${p}`).join('\n\n');
        setPreviewText(text || 'No selectable text detected (file may contain scanned page images).');
        setStatusMsg(`Extracted text across ${totalPages} page(s).`);
      } else if (mode === 'pdf-compress') {
        const origKb = Math.max(1, Math.round(selectedFile.size / 1024));
        if (compressQuality === 'high') {
          const doc = await PDFDocument.load(buf, { ignoreEncryption: false });
          const out = await doc.save({ useObjectStreams: true });
          const newKb = Math.max(1, Math.round(out.length / 1024));
          downloadUint8(out, `${selectedFile.name.replace(/\.pdf$/i, '')}-compact.pdf`, 'application/pdf');
          setStatusMsg(
            `Lossless object-stream save: ${origKb} KB -> ${newKb} KB (${Math.max(0, Math.round(((origKb - newKb) / origKb) * 100))}% smaller).`
          );
        } else {
          const pdfjs = await import('pdfjs-dist');
          pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
          const src = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
          const outDoc = await PDFDocument.create();
          const jpegQ = compressQuality === 'compact' ? 0.55 : 0.74;
          const scale = compressQuality === 'compact' ? 1.1 : 1.35;

          for (let p = 1; p <= src.numPages; p++) {
            const pg = await src.getPage(p);
            const vp = pg.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(vp.width);
            canvas.height = Math.round(vp.height);
            const ctx = canvas.getContext('2d');
            if (!ctx) continue;
            await pg.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
            const jpgDataUrl = canvas.toDataURL('image/jpeg', jpegQ);
            const jpgBytes = Uint8Array.from(atob(jpgDataUrl.split(',')[1]), (c) => c.charCodeAt(0));
            const img = await outDoc.embedJpg(jpgBytes);
            const newPg = outDoc.addPage([vp.width / scale, vp.height / scale]);
            newPg.drawImage(img, { x: 0, y: 0, width: vp.width / scale, height: vp.height / scale });
          }
          const out = await outDoc.save({ useObjectStreams: true });
          const newKb = Math.max(1, Math.round(out.length / 1024));
          downloadUint8(out, `${selectedFile.name.replace(/\.pdf$/i, '')}-compressed.pdf`, 'application/pdf');
          setStatusMsg(
            `Compressed ${src.numPages} page(s): ${origKb} KB -> ${newKb} KB (${compressQuality} JPEG profile).`
          );
        }
      } else if (mode === 'pdf-metadata-view' || mode === 'pdf-page-count') {
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        const pages = doc.getPages();
        const sizeBreakdown = pages.slice(0, 25).map((p, idx) => {
          const { width, height } = p.getSize();
          return `Page ${idx + 1}: ${classifyPdfPageSize(width, height)}`;
        });
        const report = [
          `File Name: ${selectedFile.name}`,
          `File Size: ${(selectedFile.size / 1024).toFixed(1)} KB`,
          `Total Pages: ${pages.length}`,
          `Encrypted: ${doc.isEncrypted ? 'Yes' : 'No'}`,
          `Title: ${doc.getTitle() || '(Not set)'}`,
          `Author: ${doc.getAuthor() || '(Not set)'}`,
          `Creator: ${doc.getCreator() || '(Not set)'}`,
          `Producer: ${doc.getProducer() || '(Not set)'}`,
          '',
          'Page Dimensions:',
          ...sizeBreakdown,
          ...(pages.length > 25 ? [`...and ${pages.length - 25} more page(s)`] : []),
        ].join('\n');
        setPreviewText(report);
        setStatusMsg(`Inspected ${pages.length} page(s) successfully.`);
      } else if (mode === 'pdf-extract-images') {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const src = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
        const limit = Math.min(src.numPages, 12);
        const outs: { page: number; dataUrl: string }[] = [];
        for (let p = 1; p <= limit; p++) {
          const pg = await src.getPage(p);
          const vp = pg.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          await pg.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          outs.push({ page: p, dataUrl: canvas.toDataURL('image/png') });
        }
        setRenderedImages(outs);
        setStatusMsg(`Rendered ${outs.length} of ${src.numPages} page(s) to PNG.`);
      } else if (mode === 'pdf-lock-check') {
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        if (doc.isEncrypted) {
          setPreviewText(
            `Encryption Detected: This PDF is password/DRM encrypted.\nNote: Browser pdf-lib v1.17.1 inspects encryption state and scrubs metadata on unlocked PDFs, but cannot emit native AES-256 encrypted PDF headers locally without desktop cryptography.`
          );
          setStatusMsg('PDF is already encrypted/protected.');
        } else {
          doc.setTitle('');
          doc.setAuthor('');
          doc.setSubject('');
          doc.setKeywords([]);
          doc.setCreator('WORLD CALCULATOR');
          doc.setProducer('WORLD CALCULATOR');
          const cleanBytes = await doc.save({ useObjectStreams: true });
          downloadUint8(cleanBytes, `${selectedFile.name.replace(/\.pdf$/i, '')}-privacy-clean.pdf`, 'application/pdf');
          setPreviewText(
            `Status: Unlocked standard PDF.\nAction Taken: Stripped Author, Title, Subject, Keywords, and Producer tags before saving.\nTransparency Note: Browser pdf-lib v1.17.1 cannot natively password-lock with AES-256; use your OS Print-to-PDF or LibreOffice when password encryption is mandatory.`
          );
          setStatusMsg('Scrubbed hidden metadata and exported clean PDF.');
        }
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Unable to process file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 rounded-2xl border border-[#B8D7EE] dark:border-zinc-700 bg-[#FFFFFF] dark:bg-zinc-900 p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAF5FA] dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#EAF5FA] flex items-center justify-center">
            <FileText className="w-4 h-4 text-[#4C95D5]" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#38678B] dark:text-white">
              Real Browser Word &amp; PDF Workbench
            </h3>
            <p className="text-xs text-[#38678B]/80 dark:text-zinc-400">
              100% private client-side OOXML &amp; PDF processing — 0 bytes sent to external servers.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-[#4C95D5] bg-[#EAF5FA]/60 dark:bg-zinc-950 cursor-pointer hover:bg-[#EAF5FA]">
          <Upload className="w-4 h-4 text-[#4C95D5] shrink-0" />
          <span className="text-xs font-semibold text-[#38678B] dark:text-zinc-200 truncate">
            {selectedFile
              ? `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
              : expectsDocx
              ? 'Select local .docx Word document'
              : 'Select local .pdf document'}
          </span>
          <input
            type="file"
            accept={expectsDocx ? '.docx' : '.pdf,application/pdf'}
            onChange={(e) => {
              setSelectedFile(e.target.files?.[0] || null);
              setErrorMsg('');
              setStatusMsg('');
            }}
            className="sr-only"
          />
        </label>

        {mode === 'pdf-compress' && (
          <select
            value={compressQuality}
            onChange={(e) => setCompressQuality(e.target.value as 'compact' | 'medium' | 'high')}
            className="min-h-[44px] px-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 text-xs font-semibold text-[#38678B] dark:text-zinc-100"
          >
            <option value="high">Lossless Compact Streams</option>
            <option value="medium">Balanced Raster (Medium)</option>
            <option value="compact">Maximum Shrink (Small JPEG)</option>
          </select>
        )}

        <button
          type="button"
          onClick={handleRun}
          disabled={busy}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{busy ? 'Processing...' : 'Convert / Inspect'}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg border border-rose-300 bg-rose-50 text-rose-800 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-lg border border-[#4C95D5] bg-[#EAF5FA] text-[#38678B] text-xs font-semibold">
          {statusMsg}
        </div>
      )}

      {previewText && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#38678B] dark:text-zinc-200">Extracted Content / Report</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(previewText);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  } catch {}
                }}
                className="px-2.5 py-1 rounded border border-[#B8D7EE] bg-[#EAF5FA] text-xs font-semibold text-[#38678B] inline-flex items-center gap-1"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadUint8(
                    new TextEncoder().encode(previewText),
                    `${(selectedFile?.name || 'document').replace(/\.[^.]+$/, '')}.txt`,
                    'text/plain;charset=utf-8'
                  )
                }
                className="px-2.5 py-1 rounded bg-[#4C95D5] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                <span>Download .txt</span>
              </button>
            </div>
          </div>
          <pre className="p-3 rounded-lg border border-[#B8D7EE] bg-[#EAF5FA]/40 dark:bg-zinc-950 font-mono text-xs text-[#232428] dark:text-zinc-200 whitespace-pre-wrap max-h-64 overflow-y-auto">
            {previewText}
          </pre>
        </div>
      )}

      {renderedImages.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {renderedImages.map((img) => (
            <div key={img.page} className="rounded-xl border border-[#B8D7EE] bg-[#EAF5FA]/40 p-2 space-y-2">
              <img src={img.dataUrl} alt={`PDF page ${img.page}`} className="w-full rounded border border-[#B8D7EE]" />
              <a
                href={img.dataUrl}
                download={`page-${img.page}.png`}
                className="w-full py-1.5 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Page {img.page} PNG</span>
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
