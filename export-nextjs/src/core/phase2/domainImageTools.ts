import { ToolDefinition } from '../types';
import { PairwiseHindiEntry } from './pairwiseConverters';
import { buildTool, fmtNum, validateNumbers } from './toolFactory';
import { compileCompactDomain } from './domainConstructionEng';

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) { const t = y; y = x % y; x = t; }
  return x || 1;
}

export function buildImageUtilityTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, PairwiseHindiEntry>;
} {
  // 2 interactive Canvas image widgets (tagged interactiveWidget: 'image-processor')
  const interactiveTools: ToolDefinition[] = [
    buildTool({
      id: 'client-image-compressor',
      name: 'Image Compressor & Quality Estimator (Client Canvas)',
      hiName: 'इमेज कंप्रेसर और क्वालिटी कैलकुलेटर',
      category: 'image-utilities',
      subcategory: 'Image Compression',
      resultLayout: 'image-utilities',
      shortDescription: 'Compress JPEG/WebP images directly in your browser using HTML5 Canvas with zero server uploads, plus size reduction math.',
      fullDescription: 'Select an image file on your device to resize and re-encode via HTML5 Canvas, or calculate uncompressed RGBA frame buffer size and compressed JPEG/WebP estimates.',
      purpose: 'Reduce image weight for fast websites, Cloudflare Pages, and mobile apps without uploading private photos.',
      whatIsItUsedFor: 'Optimizing hero banners, avatars, e-commerce thumbnails, and email attachments.',
      whyIsItUseful: 'Combines an interactive HTML5 Canvas compressor with exact memory/bandwidth math.',
      whoShouldUseIt: 'Web developers, bloggers, Android users, and UI designers.',
      howItWorks: 'Draws selected image onto an offscreen HTML5 Canvas at target dimensions and exports as JPEG/WebP.',
      howToUseIt: 'Click Calculate to preview bandwidth savings or upload a real photo in the interactive Canvas compressor card below.',
      formula: 'Raw MB = (W × H × 4) / 1,048,576; Compressed ≈ Raw × CompressionRatio',
      calculationExplanation: 'Uses 32-bit RGBA raster size and empirical quality scaling.',
      resultInterpretation: 'Keep web photos under 150 KB where possible.',
      inputs: [
        { name: 'width', label: 'Image Width (px)', type: 'number', defaultValue: 1920, min: 1, step: 1, required: true },
        { name: 'height', label: 'Image Height (px)', type: 'number', defaultValue: 1080, min: 1, step: 1, required: true },
        { name: 'quality', label: 'Target Quality (%)', type: 'number', defaultValue: 80, min: 10, max: 100, step: 1, required: true },
      ],
      outputDefinitions: [{ name: 'Estimated File Size', description: 'Approximate compressed JPEG/WebP payload.' }],
      validate: (inp) => validateNumbers(inp, [{ name: 'width', label: 'Width', gtZero: true }, { name: 'height', label: 'Height', gtZero: true }, { name: 'quality', label: 'Quality', min: 10, max: 100 }]),
      calculate: (inp) => {
        const w = Number(inp.width); const h = Number(inp.height); const q = Number(inp.quality);
        const mp = (w * h) / 1e6;
        const rawMb = (w * h * 4) / (1024 * 1024);
        const estKb = Math.max(4, mp * (0.045 * q + 18));
        return {
          layoutCategory: 'image-utilities',
          interactiveWidget: 'image-processor',
          primary: { label: 'Estimated WebP/JPEG Size', value: `${fmtNum(estKb, 1)} KB`, subtitle: `${mp.toFixed(2)} MP · Raw RGBA: ${rawMb.toFixed(2)} MB` },
          secondaryMetrics: [
            { label: 'Uncompressed RGBA', value: `${rawMb.toFixed(2)} MB`, highlight: true },
            { label: 'Megapixels', value: `${mp.toFixed(2)} MP` },
            { label: 'Est. Savings vs Raw', value: `${(100 - (estKb / (rawMb * 1024)) * 100).toFixed(1)}%` },
          ],
          formula: 'Raw MB = (W × H × 4 bytes) / 1024²',
          substitutedFormula: `(${w} × ${h} × 4) / 1,048,576`,
          steps: [{ step: 1, title: 'Pixel & Memory Count', expression: `${w} × ${h}`, result: `${mp.toFixed(2)} MP (${rawMb.toFixed(2)} MB raw)` }],
          intermediateValues: [{ label: 'Total Pixels', value: (w * h).toLocaleString('en-US') }],
          interpretation: 'Upload an image in the Canvas tool below to compress and download an actual file.',
          roundingNote: 'Actual compressed size depends on photo texture complexity.',
          assumptions: ['4 bytes/pixel (RGBA) for decoded display memory.'],
          limitations: ['Flat UI graphics compress far smaller than noisy photography.'],
        };
      },
      exampleInputs: [
        { title: 'Full HD Hero', inputs: { width: 1920, height: 1080, quality: 80 }, explanation: 'Standard 1080p hero image compression estimate.' },
        { title: 'Mobile Card Thumbnail', inputs: { width: 800, height: 600, quality: 75 }, explanation: 'Compact web card image size.' },
      ],
      benefits: ['Zero upload privacy', 'Real JPEG/WebP/PNG browser export', 'Instant dimension resizing'],
      applications: ['Web performance Core Web Vitals optimization'],
      limitations: ['Browser Canvas strips EXIF metadata during re-encoding.'],
      accuracyNotes: ['Decoded RAM footprint is exact; file size depends on scene entropy.'],
      commonMistakes: ['Serving 4000px camera originals inside 400px UI cards.'],
      faqs: [{ question: 'Are uploaded photos sent to a server?', answer: 'No—HTML5 Canvas compression runs 100% locally in browser memory.' }],
      relatedTools: ['image-format-converter', 'aspect-ratio-calculator'],
      keywords: ['image compressor', 'webp converter', 'resize image'],
    }),
    buildTool({
      id: 'image-format-converter',
      name: 'Image Resizer & PNG/JPEG/WebP Converter',
      hiName: 'इमेज रीसाइज़र और PNG/JPEG/WebP कन्वर्टर',
      category: 'image-utilities',
      subcategory: 'Image Processing',
      resultLayout: 'image-utilities',
      shortDescription: 'Calculate exact proportional resize dimensions and convert local PNG, JPEG, or WebP images using HTML5 Canvas.',
      fullDescription: 'Compute proportional new height from a target width and convert image formats directly inside the browser without external uploads.',
      purpose: 'Resize high-resolution assets cleanly while preserving aspect ratio.',
      whatIsItUsedFor: 'Creating responsive srcSet breakpoints and lightweight WebP exports.',
      whyIsItUseful: 'Eliminates distortion while enabling instant local PNG/JPEG/WebP export.',
      whoShouldUseIt: 'Frontend engineers, photographers, and content managers.',
      howItWorks: 'TargetHeight = round(TargetWidth × (OrigHeight / OrigWidth)).',
      howToUseIt: 'Enter original/target dimensions and optionally load a local image in the converter widget.',
      formula: 'New Height = Target Width × (OrigH / OrigW)',
      calculationExplanation: 'Locks aspect ratio to prevent stretching.',
      resultInterpretation: 'Use even dimensions when encoding video thumbnails.',
      inputs: [
        { name: 'origW', label: 'Original Width (px)', type: 'number', defaultValue: 4000, min: 1, step: 1, required: true },
        { name: 'origH', label: 'Original Height (px)', type: 'number', defaultValue: 3000, min: 1, step: 1, required: true },
        { name: 'targetW', label: 'Target Width (px)', type: 'number', defaultValue: 1200, min: 1, step: 1, required: true },
      ],
      outputDefinitions: [{ name: 'Target Resolution', description: 'Scaled pixel dimensions preserving aspect ratio.' }],
      validate: (inp) => validateNumbers(inp, [{ name: 'origW', label: 'OrigW', gtZero: true }, { name: 'origH', label: 'OrigH', gtZero: true }, { name: 'targetW', label: 'TargetW', gtZero: true }]),
      calculate: (inp) => {
        const ow = Number(inp.origW); const oh = Number(inp.origH); const tw = Number(inp.targetW);
        const th = Math.max(1, Math.round(tw * (oh / ow)));
        const d = gcd(ow, oh);
        return {
          layoutCategory: 'image-utilities',
          interactiveWidget: 'image-processor',
          primary: { label: 'Proportional New Size', value: `${tw} × ${th} px`, subtitle: `Aspect ${ow / d}:${oh / d} · Scale ${((tw / ow) * 100).toFixed(1)}%` },
          secondaryMetrics: [
            { label: 'Scale Factor', value: `${(tw / ow).toFixed(4)}×`, highlight: true },
            { label: 'Aspect Ratio', value: `${ow / d}:${oh / d}` },
            { label: 'Pixel Reduction', value: `${(100 - ((tw * th) / (ow * oh)) * 100).toFixed(1)}%` },
          ],
          formula: 'NewH = round(TargetW × OrigH / OrigW)',
          substitutedFormula: `round(${tw} × ${oh} / ${ow}) = ${th}`,
          steps: [{ step: 1, title: 'Scale Ratio', expression: `${tw} / ${ow}`, result: `${(tw / ow).toFixed(4)}×` }],
          intermediateValues: [{ label: 'New Pixel Count', value: (tw * th).toLocaleString('en-US') }],
          interpretation: 'Use the interactive Canvas exporter below to resize and convert your local image file.',
          roundingNote: 'Rounded to nearest integer pixel.',
          assumptions: ['Square pixels (1:1 PAR).'],
          limitations: ['Upscaling beyond original width reduces sharpness.'],
        };
      },
      exampleInputs: [
        { title: '4:3 Camera Photo', inputs: { origW: 4000, origH: 3000, targetW: 1200 }, explanation: 'Scales 4000×3000 down to 1200×900.' },
        { title: '16:9 Banner', inputs: { origW: 1920, origH: 1080, targetW: 960 }, explanation: 'Halves Full HD width to 960×540.' },
      ],
      benefits: ['Zero stretching', 'Supports WebP, JPEG & PNG export'],
      applications: ['Responsive srcSet image generation'],
      limitations: ['Animated GIFs flatten to single static frame on Canvas export.'],
      accuracyNotes: ['Exact integer pixel rounding.'],
      commonMistakes: ['Upscaling low-res logos as raster instead of SVG.'],
      faqs: [{ question: 'Which format is smallest for photos?', answer: 'WebP is typically 25–34% smaller than JPEG at equivalent visual quality.' }],
      relatedTools: ['client-image-compressor', 'aspect-ratio-calculator'],
      keywords: ['image resizer', 'png to webp', 'jpg converter'],
    }),
  ];

  const compact = compileCompactDomain(
    [
      {
        id: 'aspect-ratio-calculator', name: 'Aspect Ratio & Dimension Simplifier', hiName: 'आस्पेक्ट रेशियो (Aspect Ratio) कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Resolution & Aspect',
        desc: 'Simplify screen or photo dimensions (W × H) to exact reduced ratios (16:9, 4:3, 21:9) and megapixel counts.',
        hiDesc: 'स्क्रीन या फ़ोटो के आयामों का सरलतम आस्पेक्ट रेशियो और मेगापिक्सेल निकालें।',
        formula: 'Ratio = (W / GCD(W,H)) : (H / GCD(W,H))',
        inputs: [{ name: 'w', label: 'Width (px)', def: 1920, gtZero: true, int: true }, { name: 'h', label: 'Height (px)', def: 1080, gtZero: true, int: true }],
        run: (v) => {
          const g = gcd(v.w, v.h);
          const rw = v.w / g; const rh = v.h / g;
          return {
            label: 'Simplified Aspect Ratio', val: `${rw}:${rh}`, sub: `Decimal ratio: ${(v.w / v.h).toFixed(4)}:1 · ${((v.w * v.h) / 1e6).toFixed(2)} MP`,
            metrics: [['GCD Divisor', String(g)], ['Total Pixels', (v.w * v.h).toLocaleString('en-US')], ['Orientation', v.w > v.h ? 'Landscape' : v.w < v.h ? 'Portrait' : 'Square']],
            steps: [['Greatest Common Divisor', `gcd(${v.w}, ${v.h})`, String(g)], ['Divide Both Sides', `${v.w}/${g} : ${v.h}/${g}`, `${rw}:${rh}`]],
            note: 'Common standards: 16:9 (HD/4K), 4:3 (print/tablet), 9:16 (mobile video).',
          };
        },
        ex1: { w: 1920, h: 1080 }, ex2: { w: 3840, h: 2160 },
      },
      {
        id: 'ppi-dpi-screen-density', name: 'Screen PPI / Pixel Density Calculator', hiName: 'स्क्रीन PPI पिक्सेल डेंसिटी कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Display & Print DPI',
        desc: 'Compute Pixels Per Inch (PPI), dot pitch in mm, and total megapixels from screen resolution and diagonal inches.',
        hiDesc: 'स्क्रीन रेजोल्यूशन और इंच से सटीक PPI और डॉट पिच (mm) की गणना करें।',
        formula: 'PPI = √(W² + H²) / Diagonal(in)',
        inputs: [{ name: 'w', label: 'Width (px)', def: 2560, gtZero: true, int: true }, { name: 'h', label: 'Height (px)', def: 1440, gtZero: true, int: true }, { name: 'diag', label: 'Diagonal Size (in)', def: 27, gtZero: true }],
        run: (v) => {
          const diagPx = Math.hypot(v.w, v.h);
          const ppi = diagPx / v.diag;
          return {
            label: 'Pixel Density (PPI)', val: `${ppi.toFixed(1)} PPI`, sub: `Dot pitch: ${(25.4 / ppi).toFixed(4)} mm · ${(diagPx).toFixed(0)} px diagonal`,
            metrics: [['Diagonal Pixels', `${diagPx.toFixed(0)} px`], ['Dot Pitch', `${(25.4 / ppi).toFixed(4)} mm`], ['Pixels / in²', Math.round(ppi * ppi).toLocaleString('en-US')]],
            steps: [['Diagonal Pixels', `√(${v.w}²+${v.h}²)`, diagPx.toFixed(1)], ['Divide by Inches', `${diagPx.toFixed(1)} / ${v.diag}`, `${ppi.toFixed(1)} PPI`]],
            note: 'Apple Retina threshold is roughly >= 220 PPI at laptop viewing distance or >= 300 PPI for phones.',
          };
        },
        ex1: { w: 2560, h: 1440, diag: 27 }, ex2: { w: 2532, h: 1170, diag: 6.1 },
      },
      {
        id: 'print-pixels-to-inches-dpi', name: 'Print Size Calculator (Pixels ↔ Inches @ DPI)', hiName: 'प्रिंट साइज कैलकुलेटर (Pixels से Inches @ DPI)', cat: 'image-utilities', layout: 'image-utilities', sub: 'Display & Print DPI',
        desc: 'Determine maximum crisp physical print size in inches and centimeters for any pixel dimensions and target DPI.',
        hiDesc: 'पिक्सेल आयाम और DPI से अधिकतम स्पष्ट प्रिंट आकार (इंच और सेंटीमीटर) जानें।',
        formula: 'Print Inches = Pixels / DPI',
        inputs: [{ name: 'w', label: 'Width (px)', def: 3000, gtZero: true }, { name: 'h', label: 'Height (px)', def: 2400, gtZero: true }, { name: 'dpi', label: 'Print DPI', def: 300, gtZero: true }],
        run: (v) => {
          const inW = v.w / v.dpi; const inH = v.h / v.dpi;
          return {
            label: 'Max Crisp Print Size', val: `${inW.toFixed(2)}″ × ${inH.toFixed(2)}″`, sub: `${(inW * 2.54).toFixed(1)} × ${(inH * 2.54).toFixed(1)} cm @ ${v.dpi} DPI`,
            metrics: [['Centimeters', `${(inW * 2.54).toFixed(2)} × ${(inH * 2.54).toFixed(2)} cm`], ['Millimeters', `${(inW * 25.4).toFixed(0)} × ${(inH * 25.4).toFixed(0)} mm`]],
            steps: [['Divide Pixels by DPI', `${v.w}/${v.dpi} × ${v.h}/${v.dpi}`, `${inW.toFixed(2)}″ × ${inH.toFixed(2)}″`]],
            note: '300 DPI is standard for magazines/photos; 150 DPI is crisp for large wall posters.',
          };
        },
        ex1: { w: 3000, h: 2400, dpi: 300 }, ex2: { w: 6000, h: 4000, dpi: 300 },
      },
      {
        id: 'print-inches-to-pixels-dpi', name: 'Print Artwork Pixel Canvas Calculator', hiName: 'प्रिंट आर्टवर्क पिक्सेल कैनवास कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Display & Print DPI',
        desc: 'Calculate required canvas pixel dimensions when creating flyers, posters, or business cards at a given DPI.',
        hiDesc: 'फ़्लायर, पोस्टर या बिज़नेस कार्ड डिज़ाइन के लिए आवश्यक पिक्सेल आकार निकालें।',
        formula: 'Pixels = (Inches + 2 × Bleed) × DPI',
        inputs: [{ name: 'inW', label: 'Trim Width (in)', def: 8.5, gtZero: true }, { name: 'inH', label: 'Trim Height (in)', def: 11, gtZero: true }, { name: 'dpi', label: 'DPI', def: 300, gtZero: true }, { name: 'bleed', label: 'Bleed Margin (in)', def: 0.125, min: 0 }],
        run: (v) => {
          const pxW = Math.ceil((v.inW + 2 * v.bleed) * v.dpi);
          const pxH = Math.ceil((v.inH + 2 * v.bleed) * v.dpi);
          return {
            label: 'Required Pixel Canvas', val: `${pxW} × ${pxH} px`, sub: `Includes ${v.bleed}″ bleed on all 4 edges @ ${v.dpi} DPI`,
            metrics: [['Trim Only (px)', `${Math.round(v.inW * v.dpi)} × ${Math.round(v.inH * v.dpi)}`], ['Megapixels', `${((pxW * pxH) / 1e6).toFixed(2)} MP`]],
            steps: [['Add 2× Bleed & Scale', `(${v.inW}+2×${v.bleed})×${v.dpi}`, `${pxW} px wide`]],
            note: 'Standard commercial offset printing uses 0.125″ (3 mm) bleed.',
          };
        },
        ex1: { inW: 8.5, inH: 11, dpi: 300, bleed: 0.125 }, ex2: { inW: 3.5, inH: 2, dpi: 300, bleed: 0.125 },
      },
      {
        id: 'raw-uncompressed-image-size', name: 'Uncompressed Bitmap RAM Size Calculator', hiName: 'रॉ (Uncompressed) इमेज मेमोरी कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Image Memory & Bit Depth',
        desc: 'Calculate exact uncompressed memory footprint of raster frames across 8-bit, 24-bit RGB, 32-bit RGBA, or 48-bit RAW.',
        hiDesc: 'किसी भी बिट-डेप्थ के लिए रास्टर इमेज का वास्तविक RAM आकार निकालें।',
        formula: 'Bytes = (Width × Height × BitsPerPixel) / 8',
        inputs: [{ name: 'w', label: 'Width (px)', def: 3840, gtZero: true }, { name: 'h', label: 'Height (px)', def: 2160, gtZero: true }, { name: 'bpp', label: 'Bits per Pixel (8/24/32/48)', def: 32, gtZero: true }],
        run: (v) => {
          const bytes = (v.w * v.h * v.bpp) / 8;
          return {
            label: 'Uncompressed Frame Size', val: `${(bytes / (1024 * 1024)).toFixed(2)} MiB`, sub: `${(bytes / 1e6).toFixed(2)} MB decimal · ${(v.w * v.h / 1e6).toFixed(2)} MP`,
            metrics: [['Kilobytes (KiB)', (bytes / 1024).toFixed(1)], ['Exact Bytes', bytes.toLocaleString('en-US')]],
            steps: [['Multiply Bits & /8', `(${v.w}×${v.h}×${v.bpp})/8`, `${bytes.toLocaleString('en-US')} bytes`]],
            note: 'Even tiny JPEG downloads decompress into full RGBA memory in the GPU.',
          };
        },
        ex1: { w: 3840, h: 2160, bpp: 32 }, ex2: { w: 1920, h: 1080, bpp: 24 },
      },
      {
        id: 'video-bitrate-file-size', name: 'Video File Size from Bitrate Calculator', hiName: 'वीडियो बिटरेट से फ़ाइल साइज़ कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Video & Streaming',
        desc: 'Estimate MP4/MKV video file size from combined video + audio bitrate (Mbps/kbps) and recording duration.',
        hiDesc: 'वीडियो और ऑडियो बिटरेट तथा समय से कुल MP4 वीडियो फ़ाइल आकार जानें।',
        formula: 'Size (MB) = ((VideoMbps × 1000 + AudioKbps) × Seconds) / 8000',
        inputs: [{ name: 'vMbps', label: 'Video Bitrate (Mbps)', def: 8, gtZero: true }, { name: 'aKbps', label: 'Audio Bitrate (kbps)', def: 192, min: 0 }, { name: 'mins', label: 'Duration (minutes)', def: 15, gtZero: true }],
        run: (v) => {
          const totalKbps = v.vMbps * 1000 + v.aKbps;
          const secs = v.mins * 60;
          const mb = (totalKbps * secs) / 8000;
          return {
            label: 'Estimated Video File Size', val: mb >= 1000 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`, sub: `${totalKbps} kbps total · ${v.mins} min recording`,
            metrics: [['Size in MB', `${mb.toFixed(1)} MB`], ['Hourly Rate', `${((totalKbps * 3600) / 8e6).toFixed(2)} GB/hr`]],
            steps: [['Bitrate × Seconds / 8', `(${totalKbps} kbps × ${secs}s)/8000`, `${mb.toFixed(1)} MB`]],
            note: 'Constant bitrate (CBR) is exact; VBR depends on motion complexity.',
          };
        },
        ex1: { vMbps: 8, aKbps: 192, mins: 15 }, ex2: { vMbps: 25, aKbps: 320, mins: 60 },
      },
      {
        id: 'audio-wav-mp3-size-calculator', name: 'Audio Recording File Size (WAV & MP3)', hiName: 'ऑडियो फ़ाइल साइज़ (WAV / MP3) कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Audio & Podcasts',
        desc: 'Compare uncompressed PCM WAV size (sample rate, bit depth, channels) against compressed MP3/AAC podcast audio.',
        hiDesc: 'पॉडकास्ट या संगीत रिकॉर्डिंग के लिए WAV और MP3 फ़ाइल का आकार निकालें।',
        formula: 'WAV kbps = (SampleHz × BitDepth × Channels) / 1000',
        inputs: [{ name: 'hz', label: 'Sample Rate (Hz)', def: 44100, gtZero: true }, { name: 'bits', label: 'Bit Depth (16 or 24)', def: 16, gtZero: true }, { name: 'ch', label: 'Channels (1 or 2)', def: 2, min: 1, max: 8, int: true }, { name: 'mins', label: 'Duration (min)', def: 60, gtZero: true }],
        run: (v) => {
          const wavKbps = (v.hz * v.bits * v.ch) / 1000;
          const wavMb = (wavKbps * v.mins * 60) / 8000;
          const mp3Mb = (192 * v.mins * 60) / 8000;
          return {
            label: 'Uncompressed WAV Size', val: `${wavMb.toFixed(1)} MB`, sub: `${wavKbps.toFixed(0)} kbps PCM · 192k MP3 equiv: ${mp3Mb.toFixed(1)} MB`,
            metrics: [['PCM Bitrate', `${wavKbps.toFixed(0)} kbps`], ['192 kbps MP3', `${mp3Mb.toFixed(1)} MB`], ['Compression Ratio', `${(wavMb / mp3Mb).toFixed(1)}×`]],
            steps: [['Bitrate', `${v.hz}×${v.bits}×${v.ch}`, `${wavKbps} kbps`]],
            note: 'CD-quality stereo audio is 44.1 kHz, 16-bit, 2 channels (~10.1 MB/min).',
          };
        },
        ex1: { hz: 44100, bits: 16, ch: 2, mins: 60 }, ex2: { hz: 48000, bits: 24, ch: 2, mins: 10 },
      },
      {
        id: 'exposure-triangle-ev-calculator', name: 'Camera Exposure Value (EV₁₀₀) Calculator', hiName: 'कैमरा एक्सपोज़र मान (EV) कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Photography Optics',
        desc: 'Compute Photographic Exposure Value (EV at ISO 100) from lens aperture f-number, shutter speed, and ISO.',
        hiDesc: 'अपर्चर f-स्टॉप, शटर स्पीड और ISO से सटीक एक्सपोज़र मान (EV) की गणना करें।',
        formula: 'EV₁₀₀ = log₂(N² / t) − log₂(ISO / 100)',
        inputs: [{ name: 'fStop', label: 'Aperture (f-number)', def: 8, gtZero: true }, { name: 'shutterDenom', label: 'Shutter Speed 1/X sec (e.g. 125)', def: 125, gtZero: true }, { name: 'iso', label: 'ISO Sensitivity', def: 100, gtZero: true }],
        run: (v) => {
          const t = 1 / v.shutterDenom;
          const ev = Math.log2((v.fStop * v.fStop) / t);
          const ev100 = ev - Math.log2(v.iso / 100);
          return {
            label: 'Exposure Value (EV₁₀₀)', val: `EV ${ev100.toFixed(2)}`, sub: `Scene EV @ ISO ${v.iso}: ${ev.toFixed(2)} (Shutter ${(t * 1000).toFixed(1)} ms)`,
            metrics: [['EV @ Selected ISO', ev.toFixed(2)], ['EV₁₀₀ Equivalent', ev100.toFixed(2)], ['Sunny-16 Match', Math.abs(ev100 - 15) < 0.7 ? 'Daylight Sunny' : ev100 < 5 ? 'Low Light / Night' : 'Indoors / Shade']],
            steps: [['Compute Base EV', `log₂(${v.fStop}² / (1/${v.shutterDenom}))`, ev.toFixed(2)]],
            note: 'Bright direct sunlight at noon is roughly EV₁₀₀ 15 ("Sunny 16" rule).',
          };
        },
        ex1: { fStop: 8, shutterDenom: 125, iso: 100 }, ex2: { fStop: 16, shutterDenom: 100, iso: 100 },
      },
      {
        id: 'depth-of-field-hyperfocal', name: 'Depth of Field & Hyperfocal Distance', hiName: 'डेप्थ ऑफ फ़ील्ड और हाइपरफोकल दूरी कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Photography Optics',
        desc: 'Calculate hyperfocal distance, near focus limit, and far focus limit using thin-lens DoF optics.',
        hiDesc: 'फोकल लेंथ, अपर्चर और दूरी से शार्प फ़ोकस ज़ोन और हाइपरफोकल दूरी निकालें।',
        formula: 'H = f² / (N × c) + f',
        inputs: [{ name: 'focalMm', label: 'Focal Length (mm)', def: 50, gtZero: true }, { name: 'fStop', label: 'Aperture (f/)', def: 2.8, gtZero: true }, { name: 'distM', label: 'Subject Distance (m)', def: 3, gtZero: true }, { name: 'cocMm', label: 'Circle of Confusion (mm, FF=0.03)', def: 0.03, gtZero: true }],
        run: (v) => {
          const Hmm = (v.focalMm * v.focalMm) / (v.fStop * v.cocMm) + v.focalMm;
          const dMm = v.distM * 1000;
          const nearM = ((dMm * (Hmm - v.focalMm)) / (Hmm + dMm - 2 * v.focalMm)) / 1000;
          const farM = dMm >= Hmm ? Infinity : ((dMm * (Hmm - v.focalMm)) / (Hmm - dMm)) / 1000;
          return {
            label: 'Total Depth of Field', val: farM === Infinity ? `${(v.distM - nearM).toFixed(2)} m → ∞` : `${(farM - nearM).toFixed(2)} m`, sub: `Hyperfocal Distance: ${(Hmm / 1000).toFixed(2)} m`,
            metrics: [['Near Sharp Limit', `${nearM.toFixed(2)} m`], ['Far Sharp Limit', farM === Infinity ? 'Infinity (∞)' : `${farM.toFixed(2)} m`], ['Hyperfocal', `${(Hmm / 1000).toFixed(2)} m`]],
            steps: [['Hyperfocal H', `${v.focalMm}²/(${v.fStop}×${v.cocMm})`, `${(Hmm / 1000).toFixed(2)} m`]],
            note: 'Full-frame CoC ≈ 0.030 mm; APS-C CoC ≈ 0.019 mm.',
          };
        },
        ex1: { focalMm: 50, fStop: 2.8, distM: 3, cocMm: 0.03 }, ex2: { focalMm: 24, fStop: 8, distM: 4, cocMm: 0.03 },
      },
      {
        id: 'crop-factor-equivalent', name: 'Sensor Crop Factor Focal & Aperture Equivalent', hiName: 'कैमरा सेंसर क्रॉप फ़ैक्टर कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Photography Optics',
        desc: 'Convert APS-C, Micro Four Thirds, or 1-inch lens specs into 35mm full-frame field of view and DoF equivalents.',
        hiDesc: 'APS-C या MFT लेंस की फुल-फ़्रेम समतुल्य फोकल लेंथ और अपर्चर जानें।',
        formula: 'FF Focal = Focal × Crop; FF Aperture = f × Crop',
        inputs: [{ name: 'focal', label: 'Lens Focal Length (mm)', def: 35, gtZero: true }, { name: 'fStop', label: 'Lens Aperture (f/)', def: 1.8, gtZero: true }, { name: 'crop', label: 'Crop Factor (APS-C=1.5, MFT=2)', def: 1.5, gtZero: true }],
        run: (v) => {
          const eqF = v.focal * v.crop; const eqA = v.fStop * v.crop;
          const diagFoV = (2 * Math.atan(43.27 / (2 * eqF)) * 180) / Math.PI;
          return {
            label: 'Full-Frame Equivalent', val: `${eqF.toFixed(1)}mm f/${eqA.toFixed(1)}`, sub: `Diagonal Field of View: ${diagFoV.toFixed(1)}°`,
            metrics: [['FF Focal Length', `${eqF.toFixed(1)} mm`], ['FF DoF Aperture', `f/${eqA.toFixed(1)}`], ['Diagonal FoV', `${diagFoV.toFixed(1)}°`]],
            steps: [['Multiply by Crop', `${v.focal} × ${v.crop}`, `${eqF.toFixed(1)} mm`]],
            note: 'Exposure light gathering per mm² still depends on the physical f-stop.',
          };
        },
        ex1: { focal: 35, fStop: 1.8, crop: 1.5 }, ex2: { focal: 25, fStop: 1.4, crop: 2 },
      },
      {
        id: 'timelapse-interval-calculator', name: 'Timelapse Interval & Clip Duration', hiName: 'टाइमलैप्स शॉट्स और क्लिप अवधि कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Video & Streaming',
        desc: 'Compute required photos, shooting interval, and storage needed for smooth 24/30/60 fps timelapse videos.',
        hiDesc: 'स्मूद टाइमलैप्स वीडियो बनाने के लिए कुल फ़ोटो, अंतराल और स्टोरेज निकालें।',
        formula: 'Total Shots = OutputSec × FPS; Interval = EventSec / Total Shots',
        inputs: [{ name: 'eventMins', label: 'Real Event Duration (min)', def: 60, gtZero: true }, { name: 'clipSec', label: 'Final Clip Length (sec)', def: 15, gtZero: true }, { name: 'fps', label: 'Output Frame Rate (fps)', def: 30, gtZero: true }, { name: 'photoMb', label: 'Avg Photo Size (MB)', def: 12, gtZero: true }],
        run: (v) => {
          const shots = Math.ceil(v.clipSec * v.fps);
          const intervalSec = (v.eventMins * 60) / shots;
          const gb = (shots * v.photoMb) / 1024;
          return {
            label: 'Recommended Interval', val: `${intervalSec.toFixed(2)} sec/shot`, sub: `${shots} total frames · ${gb.toFixed(2)} GB storage`,
            metrics: [['Total Photos', String(shots)], ['Storage Needed', `${gb.toFixed(2)} GB`]],
            steps: [['Required Frames', `${v.clipSec}s × ${v.fps} fps`, String(shots)], ['Interval', `${v.eventMins * 60}s / ${shots}`, `${intervalSec.toFixed(2)} s`]],
            note: 'Ensure interval exceeds shutter speed + card write buffer time.',
          };
        },
        ex1: { eventMins: 60, clipSec: 15, fps: 30, photoMb: 12 }, ex2: { eventMins: 180, clipSec: 20, fps: 24, photoMb: 25 },
      },
      {
        id: 'youtube-thumbnail-safezone', name: 'Responsive SrcSet Breakpoint Generator', hiName: 'रिस्पॉन्सिव इमेज SrcSet ब्रेकपॉइंट कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Web Images',
        desc: 'Compute proportional widths and heights for 320w, 640w, 960w, 1280w, and 1920w responsive srcset variants.',
        hiDesc: 'रिस्पॉन्सिव वेबसाइट के लिए 320w से 1920w इमेज वेरिएंट आयाम निकालें।',
        formula: 'H_w = round(w × origH / origW)',
        inputs: [{ name: 'ow', label: 'Master Width (px)', def: 1920, gtZero: true }, { name: 'oh', label: 'Master Height (px)', def: 1080, gtZero: true }],
        run: (v) => {
          const bps = [320, 640, 960, 1280, 1920].filter((w) => w <= v.ow * 1.1);
          const list = bps.map((w) => `${w}×${Math.round((w * v.oh) / v.ow)} (${w}w)`).join(' · ');
          return {
            label: 'Responsive Variants', val: `${bps.length} Breakpoints`, sub: list,
            metrics: bps.slice(0, 3).map((w) => [`${w}w Variant`, `${w} × ${Math.round((w * v.oh) / v.ow)} px`]),
            steps: [['Scale Each Breakpoint', `h = round(w × ${v.oh}/${v.ow})`, list]],
            note: 'Match srcset widths with layout container CSS sizes.',
          };
        },
        ex1: { ow: 1920, oh: 1080 }, ex2: { ow: 1600, oh: 1200 },
      },
      {
        id: 'display-viewing-distance', name: 'Optimal TV / Monitor Viewing Distance', hiName: 'TV और मॉनिटर देखने की सही दूरी कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Display & Print DPI',
        desc: 'Calculate THX 40° cinema distance and Retina acuity distance for 1080p vs 4K screens.',
        hiDesc: 'स्क्रीन साइज के अनुसार 4K या 1080p TV देखने की आदर्श दूरी जानें।',
        formula: 'THX Distance ≈ Diagonal × 1.2; Retinal 4K ≈ Diagonal × 0.84',
        inputs: [{ name: 'diag', label: 'Screen Diagonal (inches)', def: 55, gtZero: true }],
        run: (v) => {
          const thxFt = (v.diag * 1.2) / 12;
          const max4kFt = (v.diag * 1.5) / 12;
          return {
            label: 'THX Cinema Sweet Spot', val: `${thxFt.toFixed(1)} ft (${(thxFt * 0.3048).toFixed(2)} m)`, sub: `Max 4K Detail Distance: ${max4kFt.toFixed(1)} ft`,
            metrics: [['Screen Width (16:9)', `${(v.diag * 0.8716).toFixed(1)} in`], ['4K Optimal Range', `${thxFt.toFixed(1)}–${max4kFt.toFixed(1)} ft`]],
            steps: [['THX 40° Multiplier', `${v.diag}″ × 1.2 / 12`, `${thxFt.toFixed(1)} ft`]],
            note: 'Closer than 4K max distance lets human eyes resolve full Ultra-HD detail.',
          };
        },
        ex1: { diag: 55 }, ex2: { diag: 65 },
      },
      {
        id: 'monitor-multi-screen-width', name: 'Dual/Triple Monitor Desk Width Calculator', hiName: 'मल्टी-मॉनिटर डेस्क चौड़ाई कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Display & Print DPI',
        desc: 'Calculate total physical horizontal width needed on your desk for 1, 2, or 3 angled 16:9 monitors.',
        hiDesc: 'दो या तीन मॉनिटर सेटअप के लिए डेस्क पर आवश्यक कुल चौड़ाई निकालें।',
        formula: 'Width16:9 = Diag × 0.8716 + Bezel',
        inputs: [{ name: 'diag', label: 'Monitor Diagonal (in)', def: 27, gtZero: true }, { name: 'count', label: 'Monitor Count', def: 2, min: 1, max: 4, int: true }, { name: 'bezelIn', label: 'Bezel Total/Screen (in)', def: 0.4, min: 0 }],
        run: (v) => {
          const single = v.diag * 0.8716 + v.bezelIn;
          const totalIn = single * v.count;
          return {
            label: 'Total Horizontal Span', val: `${totalIn.toFixed(1)} in (${(totalIn * 2.54).toFixed(0)} cm)`, sub: `Single monitor width: ${single.toFixed(1)} in`,
            metrics: [['Single Width', `${single.toFixed(1)} in`], ['Total Centimeters', `${(totalIn * 2.54).toFixed(1)} cm`]],
            steps: [['16:9 Trigonometry', `${v.diag} × 16/√337 + ${v.bezelIn}`, `${single.toFixed(1)} in`]],
            note: 'Angling side monitors inward reduces horizontal desk span slightly.',
          };
        },
        ex1: { diag: 27, count: 2, bezelIn: 0.4 }, ex2: { diag: 24, count: 3, bezelIn: 0.5 },
      },
      {
        id: 'frame-rate-motion-blur-shutter', name: '180° Shutter Rule Video Calculator', hiName: '180° शटर रूल वीडियो कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Video & Streaming',
        desc: 'Compute natural cinema motion blur shutter speed (1 / (2 × FPS)) and frame duration in milliseconds.',
        hiDesc: 'सिनेमैटिक मोशन ब्लर के लिए 180° नियम अनुसार सही शटर स्पीड निकालें।',
        formula: 'Shutter Speed = 1 / (2 × FrameRate)',
        inputs: [{ name: 'fps', label: 'Video Frame Rate (fps)', def: 24, gtZero: true }, { name: 'angle', label: 'Shutter Angle (degrees)', def: 180, gtZero: true, max: 360 }],
        run: (v) => {
          const denom = v.fps * (360 / v.angle);
          const frameMs = 1000 / v.fps;
          return {
            label: 'Recommended Shutter Speed', val: `1/${Math.round(denom)} sec`, sub: `Exact: 1/${denom.toFixed(1)}s · Frame interval: ${frameMs.toFixed(2)} ms`,
            metrics: [['Frame Interval', `${frameMs.toFixed(2)} ms`], ['Exposure Duration', `${(1000 / denom).toFixed(2)} ms`]],
            steps: [['180° Formula', `1 / (${v.fps} × 360/${v.angle})`, `1/${denom.toFixed(1)} s`]],
            note: 'At 24 fps, 1/48 s (or 1/50 s on DSLRs) yields classic film cadence.',
          };
        },
        ex1: { fps: 24, angle: 180 }, ex2: { fps: 60, angle: 180 },
      },
      {
        id: 'nd-filter-shutter-calculator', name: 'ND Filter Long-Exposure Shutter Calculator', hiName: 'ND फ़िल्टर शटर स्पीड कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Photography Optics',
        desc: 'Calculate compensated long-exposure shutter time when stacking 3-stop, 6-stop, or 10-stop Neutral Density filters.',
        hiDesc: 'कैमरा लेंस पर ND फ़िल्टर लगाने पर नया लॉन्ग-एक्सपोज़र शटर समय निकालें।',
        formula: 'New Exposure Time = BaseTime × 2^Stops',
        inputs: [{ name: 'baseDenom', label: 'Base Shutter 1/X sec', def: 125, gtZero: true }, { name: 'stops', label: 'ND Filter Stops (e.g. 6, 10)', def: 10, min: 1, max: 20 }],
        run: (v) => {
          const mult = Math.pow(2, v.stops);
          const newSec = (1 / v.baseDenom) * mult;
          return {
            label: 'Compensated Shutter Time', val: newSec >= 1 ? `${newSec.toFixed(2)} sec` : `1/${Math.round(1 / newSec)} sec`, sub: `Light reduction factor: ND${Math.round(mult)} (${v.stops} stops)`,
            metrics: [['ND Factor', `ND${Math.round(mult)}`], ['Optical Density', (v.stops * 0.3).toFixed(2)]],
            steps: [['Multiply by 2^Stops', `(1/${v.baseDenom}) × 2^${v.stops}`, `${newSec.toFixed(3)} sec`]],
            note: 'Switch camera to Bulb mode when compensated exposure exceeds 30 seconds.',
          };
        },
        ex1: { baseDenom: 125, stops: 10 }, ex2: { baseDenom: 60, stops: 6 },
      },
      {
        id: 'pixel-pitch-led-wall', name: 'LED Video Wall Resolution & Power Estimator', hiName: 'LED वीडियो वॉल रेजोल्यूशन कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Display & Print DPI',
        desc: 'Compute total pixel matrix and minimum viewing distance from LED wall dimensions and pixel pitch (mm).',
        hiDesc: 'LED वॉल की चौड़ाई, ऊंचाई और पिक्सेल पिच (mm) से कुल पिक्सेल और देखने की दूरी जानें।',
        formula: 'PixelsW = (Meters × 1000) / PitchMm',
        inputs: [{ name: 'wM', label: 'Wall Width (m)', def: 6, gtZero: true }, { name: 'hM', label: 'Wall Height (m)', def: 3.5, gtZero: true }, { name: 'pitchMm', label: 'Pixel Pitch (mm, e.g. 2.5, 3.9)', def: 2.5, gtZero: true }],
        run: (v) => {
          const pxW = Math.round((v.wM * 1000) / v.pitchMm);
          const pxH = Math.round((v.hM * 1000) / v.pitchMm);
          return {
            label: 'Total LED Pixel Matrix', val: `${pxW} × ${pxH} px`, sub: `${((pxW * pxH) / 1e6).toFixed(2)} MP · Min viewing distance ≈ ${v.pitchMm.toFixed(1)} m`,
            metrics: [['Area (m²)', (v.wM * v.hM).toFixed(2)], ['Total LEDs', (pxW * pxH).toLocaleString('en-US')]],
            steps: [['Divide mm by Pitch', `${v.wM * 1000} / ${v.pitchMm}`, `${pxW} px wide`]],
            note: 'Rule of thumb: minimum comfortable viewing distance in meters ≈ pitch in mm.',
          };
        },
        ex1: { wM: 6, hM: 3.5, pitchMm: 2.5 }, ex2: { wM: 4, hM: 2.5, pitchMm: 3.9 },
      },
      {
        id: 'golden-ratio-photo-crop', name: 'Golden Ratio (1.618:1) Crop Dimension Calculator', hiName: 'गोल्डन रेशियो (1.618) क्रॉप आयाम कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Resolution & Aspect',
        desc: 'Calculate Phi (1.618:1) harmonious composition widths/heights and focal guide grid coordinates.',
        hiDesc: 'फ़ोटोग्राफ़ी के लिए गोल्डन रेशियो (1.618) क्रॉप और ग्रिड लाइन निर्देशांक निकालें।',
        formula: 'Height = Width / 1.6180339; Phi Guide = 38.2% & 61.8%',
        inputs: [{ name: 'w', label: 'Target Width (px)', def: 1920, gtZero: true }],
        run: (v) => {
          const phi = 1.61803398875;
          const h = Math.round(v.w / phi);
          return {
            label: 'Golden Ratio Crop Size', val: `${v.w} × ${h} px`, sub: `Phi Grid X-lines: ${Math.round(v.w * 0.382)}px & ${Math.round(v.w * 0.618)}px`,
            metrics: [['Grid Y-Lines', `${Math.round(h * 0.382)}px, ${Math.round(h * 0.618)}px`], ['Ratio', '1.618 : 1']],
            steps: [['Divide by Phi', `${v.w} / 1.61803`, `${h} px`]],
            note: 'Place key horizon or focal subject along the 38.2% / 61.8% intersections.',
          };
        },
        ex1: { w: 1920 }, ex2: { w: 1200 },
      },
      {
        id: 'social-media-image-audit', name: 'Thumbnail Compression & Bytes/Pixel Audit', hiName: 'इमेज बाइट्स-प्रति-पिक्सेल (BPP) ऑडिट', cat: 'image-utilities', layout: 'image-utilities', sub: 'Image Compression',
        desc: 'Measure actual file Bits-Per-Pixel (BPP) to diagnose whether an exported web image is bloated or over-compressed.',
        hiDesc: 'वेब इमेज फ़ाइल के वास्तविक Bits-Per-Pixel से ऑप्टिमाइजेशन गुणवत्ता जांचें।',
        formula: 'BPP = (FileKB × 1024 × 8) / (Width × Height)',
        inputs: [{ name: 'w', label: 'Width (px)', def: 1200, gtZero: true }, { name: 'h', label: 'Height (px)', def: 800, gtZero: true }, { name: 'kb', label: 'File Size (KB)', def: 180, gtZero: true }],
        run: (v) => {
          const bpp = (v.kb * 1024 * 8) / (v.w * v.h);
          const verdict = bpp > 3 ? 'Heavy / Unoptimized' : bpp >= 0.7 ? 'Balanced Web Quality' : 'Aggressive Compression';
          return {
            label: 'Image Bits Per Pixel (BPP)', val: `${bpp.toFixed(3)} bpp`, sub: verdict,
            metrics: [['Optimization Status', verdict], ['Compression vs 24-bit', `${(24 / bpp).toFixed(1)} : 1`]],
            steps: [['Compute BPP', `(${v.kb}×8192)/(${v.w}×${v.h})`, `${bpp.toFixed(3)} bpp`]],
            note: 'Well-optimized WebP/JPEG web photos usually land between 0.8 and 2.2 bpp.',
          };
        },
        ex1: { w: 1200, h: 800, kb: 180 }, ex2: { w: 1920, h: 1080, kb: 950 },
      },
      {
        id: 'sprite-sheet-grid-planner', name: '2D Game Sprite Sheet Grid Calculator', hiName: '2D स्प्राइट शीट ग्रिड कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Web Images',
        desc: 'Calculate power-of-two texture atlas size (e.g., 512×512, 1024×1024) needed to pack N game sprite frames.',
        hiDesc: 'N गेम स्प्राइट फ़्रेम्स के लिए आवश्यक स्प्राइट शीट कैनवास आकार निकालें।',
        formula: 'Cols = ceil(√N); Atlas = Cols × FrameSize',
        inputs: [{ name: 'frames', label: 'Total Sprite Frames', def: 32, min: 1, int: true }, { name: 'fw', label: 'Frame Width (px)', def: 64, gtZero: true, int: true }, { name: 'fh', label: 'Frame Height (px)', def: 64, gtZero: true, int: true }],
        run: (v) => {
          const cols = Math.ceil(Math.sqrt(v.frames));
          const rows = Math.ceil(v.frames / cols);
          const w = cols * v.fw; const h = rows * v.fh;
          const pot = (n: number) => Math.pow(2, Math.ceil(Math.log2(n)));
          return {
            label: 'Exact Sprite Sheet Size', val: `${w} × ${h} px`, sub: `${cols} cols × ${rows} rows · Next POT: ${pot(w)} × ${pot(h)}`,
            metrics: [['Grid Layout', `${cols} × ${rows}`], ['Nearest Power-of-2', `${pot(w)} × ${pot(h)} px`]],
            steps: [['Compute Grid', `${cols} cols × ${rows} rows`, `${w} × ${h} px`]],
            note: 'Power-of-two atlases (512, 1024, 2048) improve GPU mipmap alignment.',
          };
        },
        ex1: { frames: 32, fw: 64, fh: 64 }, ex2: { frames: 16, fw: 128, fh: 128 },
      },
      {
        id: 'scanner-file-size-estimator', name: 'Document Scan File Size Estimator', hiName: 'दस्तावेज़ स्कैन फ़ाइल साइज़ कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Display & Print DPI',
        desc: 'Estimate storage required for multi-page batch scanning at 150, 300, or 600 DPI.',
        hiDesc: 'दस्तावेज़ स्कैनिंग बैच के लिए 150/300/600 DPI पर कुल स्टोरेज आवश्यकता जानें।',
        formula: 'RawPageMB = (W_in × H_in × DPI² × DepthBits) / (8 × 1024²)',
        inputs: [{ name: 'pages', label: 'Pages to Scan', def: 50, min: 1, int: true }, { name: 'dpi', label: 'Scan DPI', def: 300, gtZero: true }, { name: 'colorMode', label: 'Bits (1=B&W, 8=Gray, 24=Color)', def: 24, gtZero: true }],
        run: (v) => {
          const rawPageMb = (8.5 * 11 * v.dpi * v.dpi * v.colorMode) / (8 * 1024 * 1024);
          const totalRaw = rawPageMb * v.pages;
          const pdfEst = totalRaw * 0.08;
          return {
            label: 'Estimated Compressed PDF', val: `${pdfEst.toFixed(1)} MB`, sub: `Uncompressed TIFF batch: ${totalRaw.toFixed(0)} MB (${rawPageMb.toFixed(2)} MB/page)`,
            metrics: [['Raw Per Page', `${rawPageMb.toFixed(2)} MB`], ['Est. PDF/JPEG', `${pdfEst.toFixed(1)} MB`]],
            steps: [['Letter Page Pixels', `8.5×11×${v.dpi}²`, `${rawPageMb.toFixed(2)} MB/page`]],
            note: '300 DPI grayscale OCR scans typically produce compact archival PDFs.',
          };
        },
        ex1: { pages: 50, dpi: 300, colorMode: 24 }, ex2: { pages: 100, dpi: 300, colorMode: 8 },
      },
      {
        id: 'anamorphic-desqueeze-calculator', name: 'Anamorphic Cinema Lens Desqueeze Calculator', hiName: 'एनामॉर्फ़िक लेंस डेस्क्वीज़ कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Video & Streaming',
        desc: 'Compute post-desqueeze cinema width and aspect ratio for 1.33×, 1.5×, 1.8×, or 2× anamorphic lenses.',
        hiDesc: '1.33× से 2× एनामॉर्फ़िक लेंस फ़ुटेज के लिए सही डेस्क्वीज़ चौड़ाई और आस्पेक्ट रेशियो जानें।',
        formula: 'Desqueezed Width = SensorWidth × SqueezeFactor',
        inputs: [{ name: 'w', label: 'Recorded Width (px)', def: 3840, gtZero: true }, { name: 'h', label: 'Recorded Height (px)', def: 2160, gtZero: true }, { name: 'squeeze', label: 'Anamorphic Factor (e.g. 1.33, 2)', def: 1.33, gtZero: true }],
        run: (v) => {
          const newW = Math.round(v.w * v.squeeze);
          return {
            label: 'Desqueezed Cinema Frame', val: `${newW} × ${v.h} px`, sub: `CinemaScope Ratio: ${(newW / v.h).toFixed(2)}:1`,
            metrics: [['Output Aspect', `${(newW / v.h).toFixed(2)}:1`], ['Scale Multiplier', `${v.squeeze}×`]],
            steps: [['Multiply Width', `${v.w} × ${v.squeeze}`, `${newW} px`]],
            note: '16:9 × 1.33× closely yields classic 2.39:1 theatrical widescreen.',
          };
        },
        ex1: { w: 3840, h: 2160, squeeze: 1.33 }, ex2: { w: 2880, h: 2160, squeeze: 2 },
      },
      {
        id: 'blur-kernel-downscale-factor', name: 'HiDPI / Retina Asset Multiplier (@1x/@2x/@3x)', hiName: 'HiDPI / रेटिना इमेज मल्टीप्लायर (@1x/@2x/@3x)', cat: 'image-utilities', layout: 'image-utilities', sub: 'Web Images',
        desc: 'Generate @1x, @2x, and @3x export pixel dimensions for iOS, Android (mdpi–xxxhdpi), and Retina web assets.',
        hiDesc: 'iOS और Android (mdpi से xxxhdpi) के लिए @1x, @2x, @3x और @4x एसेट आयाम निकालें।',
        formula: 'ExportSize = BaseDP × ScaleMultiplier',
        inputs: [{ name: 'w', label: 'Base Width (dp/pt)', def: 48, gtZero: true }, { name: 'h', label: 'Base Height (dp/pt)', def: 48, gtZero: true }],
        run: (v) => ({
          label: 'HiDPI Asset Matrix', val: `@2x ${v.w * 2}×${v.h * 2} · @3x ${v.w * 3}×${v.h * 3}`, sub: `Android xxxhdpi (4×): ${v.w * 4} × ${v.h * 4} px`,
          metrics: [['hdpi (1.5×)', `${Math.round(v.w * 1.5)}×${Math.round(v.h * 1.5)}`], ['xhdpi (@2x)', `${v.w * 2}×${v.h * 2}`], ['xxhdpi (@3x)', `${v.w * 3}×${v.h * 3}`]],
          steps: [['Multiply Base DP', `${v.w}×${v.h} @ 2×, 3×, 4×`, `${v.w * 3}×${v.h * 3} px`]],
          note: 'Android adaptive icons recommend 108dp × 108dp base.',
        }),
        ex1: { w: 48, h: 48 }, ex2: { w: 320, h: 180 },
      },
      {
        id: 'slow-motion-recording-rate', name: 'Slow-Motion Playback Factor Calculator', hiName: 'स्लो-मोशन प्लेबैक फ़ैक्टर कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Video & Streaming',
        desc: 'Calculate slow-motion speed percentage and stretched clip length when conforming 60/120/240 fps footage onto a 24/30 fps timeline.',
        hiDesc: 'उच्च FPS फ़ुटेज को 24 या 30 fps टाइमलाइन पर धीमा करने की गति और नई क्लिप अवधि जानें।',
        formula: 'Speed % = (TimelineFPS / CaptureFPS) × 100',
        inputs: [{ name: 'capFps', label: 'Camera Capture FPS', def: 120, gtZero: true }, { name: 'outFps', label: 'Timeline FPS', def: 24, gtZero: true }, { name: 'recSec', label: 'Real Recording Time (sec)', def: 5, gtZero: true }],
        run: (v) => {
          const speedPct = (v.outFps / v.capFps) * 100;
          const outSec = v.recSec * (v.capFps / v.outFps);
          return {
            label: 'Slow-Motion Playback Speed', val: `${speedPct.toFixed(1)}% (${(v.capFps / v.outFps).toFixed(1)}× slower)`, sub: `${v.recSec}s real action becomes ${outSec.toFixed(1)}s smooth video`,
            metrics: [['Slowdown Factor', `${(v.capFps / v.outFps).toFixed(2)}×`], ['Final Clip Duration', `${outSec.toFixed(1)} sec`]],
            steps: [['Divide Frame Rates', `${v.outFps} / ${v.capFps}`, `${speedPct.toFixed(1)}%`]],
            note: '120 fps conformed to 24 fps delivers ultra-smooth 5× slow motion.',
          };
        },
        ex1: { capFps: 120, outFps: 24, recSec: 5 }, ex2: { capFps: 60, outFps: 30, recSec: 10 },
      },
      {
        id: 'pixel-art-upscale-integer', name: 'Integer Pixel-Art Scaler Calculator', hiName: 'पिक्सेल आर्ट पूर्णांक स्केल कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Web Images',
        desc: 'Compute largest clean integer scale factor (2×, 3×, 4×) to display retro pixel art inside a target screen without blur.',
        hiDesc: 'रेट्रो पिक्सेल आर्ट को बिना धुंधला हुए बड़े स्क्रीन पर दिखाने के लिए पूर्णांक स्केल गुणक निकालें।',
        formula: 'IntScale = floor(min(ScreenW / ArtW, ScreenH / ArtH))',
        inputs: [{ name: 'aw', label: 'Sprite/Canvas W (px)', def: 320, gtZero: true }, { name: 'ah', label: 'Sprite/Canvas H (px)', def: 180, gtZero: true }, { name: 'sw', label: 'Display W (px)', def: 1920, gtZero: true }, { name: 'sh', label: 'Display H (px)', def: 1080, gtZero: true }],
        run: (v) => {
          const scale = Math.max(1, Math.floor(Math.min(v.sw / v.aw, v.sh / v.ah)));
          return {
            label: 'Crisp Integer Scale', val: `${scale}× (${v.aw * scale} × ${v.ah * scale} px)`, sub: `Fill coverage: ${(((v.aw * scale * v.ah * scale) / (v.sw * v.sh)) * 100).toFixed(1)}%`,
            metrics: [['Scaled Width', `${v.aw * scale} px`], ['Scaled Height', `${v.ah * scale} px`]],
            steps: [['Floor Aspect Fit', `floor(min(${v.sw}/${v.aw}, ${v.sh}/${v.ah}))`, `${scale}×`]],
            note: 'Pair with CSS `image-rendering: pixelated;` for razor-sharp edges.',
          };
        },
        ex1: { aw: 320, ah: 180, sw: 1920, sh: 1080 }, ex2: { aw: 256, ah: 240, sw: 1920, sh: 1080 },
      },
      {
        id: 'gif-frame-delay-fps', name: 'Animated GIF Frame Delay (cs) ↔ FPS', hiName: 'एनिमेटेड GIF फ्रेम डिले और FPS कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Web Images',
        desc: 'Convert between desired FPS and 1/100th-second (centisecond) GIF frame delay ticks avoiding browser floor throttling.',
        hiDesc: 'GIF एनीमेशन के लिए लक्षित FPS और सेंटीसेकंड डिले की गणना करें।',
        formula: 'Delay (cs) = round(100 / FPS)',
        inputs: [{ name: 'fps', label: 'Target FPS', def: 15, gtZero: true, max: 50 }],
        run: (v) => {
          const cs = Math.max(2, Math.round(100 / v.fps));
          return {
            label: 'GIF Delay Setting', val: `${cs} centiseconds (${cs * 10} ms)`, sub: `Actual playback FPS: ${(100 / cs).toFixed(2)} fps`,
            metrics: [['Milliseconds / Frame', `${cs * 10} ms`], ['Safe Browser Rate', cs >= 2 ? 'Supported' : 'Throttled']],
            steps: [['Convert to 1/100s', `round(100 / ${v.fps})`, `${cs} cs`]],
            note: 'Browsers clamp GIF delays below 2 cs (20 ms) up to 100 ms.',
          };
        },
        ex1: { fps: 15 }, ex2: { fps: 20 },
      },
      {
        id: 'svg-circle-progress-dash', name: 'SVG Progress Ring stroke-dasharray Calculator', hiName: 'SVG प्रोग्रेस रिंग डैशअरे कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Web Images',
        desc: 'Compute exact circumference and stroke-dashoffset for animated circular SVG progress meters.',
        hiDesc: 'सर्कुलर SVG प्रोग्रेस रिंग के लिए सटीक परिधि और stroke-dashoffset निकालें।',
        formula: 'C = 2πR; offset = C × (1 − pct / 100)',
        inputs: [{ name: 'r', label: 'Circle Radius (px)', def: 45, gtZero: true }, { name: 'pct', label: 'Progress (%)', def: 75, min: 0, max: 100 }],
        run: (v) => {
          const c = 2 * Math.PI * v.r;
          const off = c * (1 - v.pct / 100);
          return {
            label: 'SVG stroke-dashoffset', val: off.toFixed(2), sub: `stroke-dasharray: ${c.toFixed(2)} (${v.pct}% filled)`,
            metrics: [['Circumference (dasharray)', c.toFixed(2)], ['Offset (dashoffset)', off.toFixed(2)]],
            steps: [['Circumference', `2π × ${v.r}`, c.toFixed(2)], ['Offset', `${c.toFixed(2)} × (1 - ${v.pct}/100)`, off.toFixed(2)]],
            note: 'Rotate SVG by -90deg so progress starts from 12 o’clock.',
          };
        },
        ex1: { r: 45, pct: 75 }, ex2: { r: 36, pct: 50 },
      },
      {
        id: 'favicon-icon-set-checklist', name: 'Favicon & Web App Icon Matrix Estimator', hiName: 'फ़ेविकॉन और PWA आइकन आकार मैट्रिक्स', cat: 'image-utilities', layout: 'image-utilities', sub: 'Web Images',
        desc: 'Calculate padding inset and safe maskable icon area (center 80% circle) for PWA 512×512 app icons.',
        hiDesc: 'PWA 512×512 मास्केबल आइकन के लिए सुरक्षित 80% केंद्र क्षेत्र और पैडिंग की गणना करें।',
        formula: 'Safe Diameter = 0.80 × IconSize; Padding = 0.10 × IconSize',
        inputs: [{ name: 'size', label: 'Master Icon Size (px)', def: 512, gtZero: true, int: true }],
        run: (v) => {
          const safe = Math.round(v.size * 0.8);
          const pad = Math.round(v.size * 0.1);
          return {
            label: 'Maskable Safe Zone Diameter', val: `${safe} × ${safe} px`, sub: `Outer safety margin: ${pad}px on all 4 edges (center 40% radius)`,
            metrics: [['Edge Margin (10%)', `${pad} px`], ['Recommended SVG', 'Scalable 1:1']],
            steps: [['W3C Maskable Spec', `0.80 × ${v.size}`, `${safe} px diameter`]],
            note: 'Keep logos strictly inside the inner 80% circle so Android adaptive masks never clip.',
          };
        },
        ex1: { size: 512 }, ex2: { size: 192 },
      },
      {
        id: 'pdf-page-aspect-scale', name: 'A-Series ISO Paper Scale (A4 ↔ A3 / A5)', hiName: 'ISO पेपर आकार स्केलर (A4 / A3 / A5)', cat: 'image-utilities', layout: 'image-utilities', sub: 'Display & Print DPI',
        desc: 'Compute exact millimeter dimensions and print enlargement percentages across ISO A0–A6 paper sizes (1:√2 ratio).',
        hiDesc: 'ISO A0–A6 कागज़ के मानक मिलीमीटर आकार और ज़ूम प्रतिशत की गणना करें।',
        formula: 'Width(A_n) ≈ floor(1000 / 2^((2n+1)/4))',
        inputs: [{ name: 'fromA', label: 'Source A-Size (0–6)', def: 4, min: 0, max: 6, int: true }, { name: 'toA', label: 'Target A-Size (0–6)', def: 3, min: 0, max: 6, int: true }],
        run: (v) => {
          const DIMS: Record<number, [number, number]> = { 0: [841, 1189], 1: [594, 841], 2: [420, 594], 3: [297, 420], 4: [210, 297], 5: [148, 210], 6: [105, 148] };
          const [w1, h1] = DIMS[v.fromA]; const [w2, h2] = DIMS[v.toA];
          const zoom = Math.pow(Math.SQRT2, v.fromA - v.toA) * 100;
          return {
            label: `A${v.fromA} → A${v.toA} Print Zoom`, val: `${zoom.toFixed(1)}%`, sub: `A${v.fromA}: ${w1}×${h1} mm → A${v.toA}: ${w2}×${h2} mm`,
            metrics: [[`A${v.toA} Dimensions`, `${w2} × ${h2} mm`], ['Area Factor', `${Math.pow(2, v.fromA - v.toA).toFixed(2)}×`]],
            steps: [['√2 Paper Scaling', `100 × (√2)^(${v.fromA}-${v.toA})`, `${zoom.toFixed(1)}%`]],
            note: 'Every step up (e.g. A4 to A3) doubles paper area with a 141.4% linear zoom.',
          };
        },
        ex1: { fromA: 4, toA: 3 }, ex2: { fromA: 3, toA: 4 },
      },
      {
        id: 'photo-collage-grid-dims', name: 'Photo Grid Tile Width & Gutter Calculator', hiName: 'फ़ोटो ग्रिड टाइल और गटर स्पेस कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Web Images',
        desc: 'Calculate exact square tile pixel dimensions for an N-column photo gallery inside any canvas width.',
        hiDesc: 'फोटो गैलरी ग्रिड के प्रत्येक वर्ग टाइल का सटीक पिक्सेल आकार निकालें।',
        formula: 'Tile = floor((CanvasW − (Cols + 1) × Gap) / Cols)',
        inputs: [{ name: 'canvasW', label: 'Canvas Width (px)', def: 1080, gtZero: true }, { name: 'cols', label: 'Grid Columns', def: 3, min: 1, max: 12, int: true }, { name: 'gap', label: 'Gap / Margin (px)', def: 12, min: 0 }],
        run: (v) => {
          const tile = Math.floor((v.canvasW - (v.cols + 1) * v.gap) / v.cols);
          return {
            label: 'Square Photo Tile Size', val: `${tile} × ${tile} px`, sub: `${v.cols} columns with ${v.gap}px outer & inner gaps`,
            metrics: [['Used Width', `${tile * v.cols + (v.cols + 1) * v.gap} px`], ['Megapixels / Tile', `${((tile * tile) / 1e6).toFixed(2)} MP`]],
            steps: [['Subtract Gaps & Divide', `(${v.canvasW} − ${v.cols + 1}×${v.gap})/${v.cols}`, `${tile} px`]],
            note: 'Ensures uniform padding on edges and between every photo.',
          };
        },
        ex1: { canvasW: 1080, cols: 3, gap: 12 }, ex2: { canvasW: 1200, cols: 4, gap: 16 },
      },
      {
        id: 'image-rotation-bounding-box', name: 'Rotated Image Bounding Box Calculator', hiName: 'रोटेटेड इमेज बाउंडिंग बॉक्स कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Resolution & Aspect',
        desc: 'Calculate new bounding canvas width & height when rotating a rectangle W × H by angle θ degrees.',
        hiDesc: 'किसी इमेज को θ डिग्री घुमाने पर नया बाउंडिंग बॉक्स आयाम (W × H) निकालें।',
        formula: 'W′ = |W·cosθ| + |H·sinθ|, H′ = |W·sinθ| + |H·cosθ|',
        inputs: [{ name: 'w', label: 'Original Width (px)', def: 1200, gtZero: true }, { name: 'h', label: 'Original Height (px)', def: 800, gtZero: true }, { name: 'deg', label: 'Rotation Angle (deg)', def: 30 }],
        run: (v) => {
          const rad = (v.deg * Math.PI) / 180;
          const nw = Math.ceil(Math.abs(v.w * Math.cos(rad)) + Math.abs(v.h * Math.sin(rad)));
          const nh = Math.ceil(Math.abs(v.w * Math.sin(rad)) + Math.abs(v.h * Math.cos(rad)));
          return {
            label: 'Bounding Canvas Needed', val: `${nw} × ${nh} px`, sub: `Rotated ${v.deg}° without corner clipping`,
            metrics: [['Width Gain', `+${nw - v.w} px`], ['Height Gain', `+${nh - v.h} px`]],
            steps: [['Trigonometric Bounds', `|${v.w}cos${v.deg}°|+|${v.h}sin${v.deg}°|`, `${nw} × ${nh} px`]],
            note: 'Used by graphics editors when expanding canvas to avoid corner crop.',
          };
        },
        ex1: { w: 1200, h: 800, deg: 30 }, ex2: { w: 1000, h: 1000, deg: 45 },
      },
      {
        id: 'streaming-upload-bandwidth-video', name: 'Live Stream Upload Bandwidth Recommender', hiName: 'लाइव स्ट्रीम अपलोड इंटरनेट स्पीड कैलकुलेटर', cat: 'image-utilities', layout: 'image-utilities', sub: 'Video & Streaming',
        desc: 'Determine safe required ISP upload bandwidth (with headroom) for stable 720p/1080p/4K live streaming.',
        hiDesc: 'स्थिर 720p/1080p/4K लाइव स्ट्रीमिंग के लिए आवश्यक इंटरनेट अपलोड स्पीड निकालें।',
        formula: 'Required Upload = (VideoMbps + AudioMbps) × SafetyFactor',
        inputs: [{ name: 'vMbps', label: 'Stream Video Bitrate (Mbps)', def: 6, gtZero: true }, { name: 'aKbps', label: 'Audio Bitrate (kbps)', def: 160, min: 32 }, { name: 'headroom', label: 'Headroom Multiplier', def: 1.5, min: 1 }],
        run: (v) => {
          const stream = v.vMbps + v.aKbps / 1000;
          const req = stream * v.headroom;
          return {
            label: 'Safe Minimum Upload Speed', val: `${req.toFixed(2)} Mbps`, sub: `Stream payload: ${stream.toFixed(2)} Mbps with ${((v.headroom - 1) * 100).toFixed(0)}% buffer`,
            metrics: [['Hourly Data Used', `${((stream * 3600) / 8).toFixed(0)} MB/hr`], ['Daily 4h Stream', `${(((stream * 3600 * 4) / 8) / 1024).toFixed(2)} GB`]],
            steps: [['Apply Safety Headroom', `${stream.toFixed(2)} × ${v.headroom}`, `${req.toFixed(2)} Mbps`]],
            note: 'Recommended minimum 1.5× headroom avoids dropped frames during network jitter.',
          };
        },
        ex1: { vMbps: 6, aKbps: 160, headroom: 1.5 }, ex2: { vMbps: 15, aKbps: 320, headroom: 1.5 },
      },
    ],
    ['client-image-compressor', 'aspect-ratio-calculator']
  );

  const tools = [...interactiveTools, ...compact.tools];
  const hiEntries: Record<string, PairwiseHindiEntry> = {
    'client-image-compressor': {
      name: 'इमेज कंप्रेसर और क्वालिटी कैलकुलेटर',
      shortDescription: 'ब्राउज़र में HTML5 कैनवास से फोटो कंप्रेस करें और आकार बचत की गणना करें।',
      whatIsThisTool: 'बिना सर्वर अपलोड के फोटो का आकार कम करने वाला सुरक्षित टूल।',
      howToUseIt: 'आयाम भरें या नीचे कैनवास कंप्रेसर में फ़ाइल चुनें।',
    },
    'image-format-converter': {
      name: 'इमेज रीसाइज़र और PNG/JPEG/WebP कन्वर्टर',
      shortDescription: 'सही अनुपात में इमेज का आकार बदलें और PNG, JPEG या WebP में निर्यात करें।',
      whatIsThisTool: 'लोकल HTML5 कैनवास इमेज फ़ॉर्मेटर और अनुपात कैलकुलेटर।',
      howToUseIt: 'लक्षित चौड़ाई भरें या स्थानीय फोटो चुनकर एक्सपोर्ट करें।',
    },
    ...compact.hiEntries,
  };

  return { tools, hiEntries };
}
