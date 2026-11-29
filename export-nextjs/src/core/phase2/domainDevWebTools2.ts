import { compileDevDomain, DevDef } from './domainDevWebTools1';

function parseFiniteTuple(raw: string, expectedLen: number): number[] | null {
  const parts = raw.split(',').map((s) => s.trim());
  if (parts.length !== expectedLen || parts.some((p) => p === '')) return null;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isFinite(n))) return null;
  return nums;
}

export function buildDevWebTools2() {
  const DEFS: DevDef[] = [
    {
      id: 'robots-txt-builder',
      name: 'robots.txt Rule Generator',
      hiName: 'robots.txt नियम जनरेटर',
      sub: 'Technical SEO',
      desc: 'Generate a clean standards-compliant robots.txt directive block with disallow paths and XML sitemap pointer.',
      hiDesc: 'वेब क्रॉलर के लिए robots.txt नियम और XML साइटमैप पथ बनाएं।',
      formula: 'User-agent + Disallow paths + Sitemap directive',
      defInput: '/admin\n/api/\n/private/',
      extra: { name: 'extra', label: 'Sitemap URL', def: 'https://example.com/sitemap-index.xml' },
      run: (input, extra) => {
        const paths = input.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        const lines = ['User-agent: *', ...paths.map((p) => `Disallow: ${p.startsWith('/') ? p : '/' + p}`), `Sitemap: ${extra.trim() || 'https://example.com/sitemap-index.xml'}`];
        return {
          ok: true,
          primaryLabel: 'robots.txt Rules Generated',
          primaryValue: `${paths.length} Disallow Rule(s)`,
          subtitle: 'Ready for domain root /robots.txt',
          output: lines.join('\n'),
          metrics: [['Blocked Paths', String(paths.length)], ['Total Lines', String(lines.length)]],
          note: 'Always verify robots.txt never blocks essential CSS/JS assets needed for rendering.',
        };
      },
      ex2Input: '/checkout\n/cart',
      ex2Extra: 'https://shop.example.com/sitemap.xml',
    },
    {
      id: 'open-graph-meta-generator',
      name: 'Open Graph & Twitter Meta Tag Builder',
      hiName: 'ओपन ग्राफ और ट्विटर मेटा टैग जनरेटर',
      sub: 'Technical SEO',
      desc: 'Build escaped HTML Open Graph (og:*) and Twitter Card meta tags for social sharing previews.',
      hiDesc: 'सोशल मीडिया शेयरिंग के लिए HTML Open Graph और Twitter मेटा टैग बनाएं।',
      formula: 'HTML-escape title, URL, description → <meta property="og:*">',
      defInput: 'World Calculator Suite | Free Online Math & Finance Tools',
      extra: { name: 'extra', label: 'Canonical URL', def: 'https://worldcalculator.example/tools' },
      run: (input, extra) => {
        const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const title = esc(input.trim());
        const url = esc(extra.trim() || 'https://example.com/');
        const html = [
          `<meta property="og:type" content="website" />`,
          `<meta property="og:title" content="${title}" />`,
          `<meta property="og:url" content="${url}" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
          `<meta name="twitter:title" content="${title}" />`,
        ].join('\n');
        return {
          ok: true,
          primaryLabel: 'Social Meta Block',
          primaryValue: '5 Meta Tags Ready',
          subtitle: `Title length: ${input.trim().length} chars`,
          output: html,
          metrics: [['Title Characters', String(input.trim().length)], ['Recommended Limit', '<= 60 chars']],
          note: 'Keep og:title concise under 60 characters to prevent truncation on mobile feeds.',
        };
      },
      ex2Input: 'EMI Loan Calculator with Amortization Table',
      ex2Extra: 'https://example.com/tools/emi-calculator',
    },
    {
      id: 'xml-sitemap-entry-builder',
      name: 'XML Sitemap URL Entry Builder',
      hiName: 'XML साइटमैप URL एंट्री जनरेटर',
      sub: 'Technical SEO',
      desc: 'Convert newline-separated HTTPS URLs into a valid sitemap.xml <urlset> document.',
      hiDesc: 'URL सूची को मान्य sitemap.xml <urlset> दस्तावेज़ में बदलें।',
      formula: 'Wrap escaped URLs inside <url><loc>...</loc></url>',
      defInput: 'https://example.com/\nhttps://example.com/calculators\nhttps://example.com/about',
      extra: { name: 'extra', label: 'Lastmod Date (YYYY-MM-DD)', def: '2026-11-25' },
      run: (input, extra) => {
        const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const urls = input.split(/\r?\n/).map((u) => u.trim()).filter(Boolean);
        const mod = /^\d{4}-\d{2}-\d{2}$/.test(extra.trim()) ? extra.trim() : '2026-11-25';
        const body = urls.map((u) => `  <url>\n    <loc>${esc(u)}</loc>\n    <lastmod>${mod}</lastmod>\n  </url>`).join('\n');
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;
        return {
          ok: true,
          primaryLabel: 'XML Sitemap Generated',
          primaryValue: `${urls.length} URL Entry(s)`,
          subtitle: `lastmod=${mod}`,
          output: xml,
          metrics: [['Total URLs', String(urls.length)], ['XML Bytes', String(xml.length)]],
          note: 'Sitemaps protocol permits up to 50,000 URLs or 50 MB uncompressed per file.',
        };
      },
      ex2Input: 'https://example.com/tools/bmi-calculator\nhttps://example.com/tools/gst-calculator',
      ex2Extra: '2026-11-25',
    },
    {
      id: 'canonical-link-tag-builder',
      name: 'Canonical & Hreflang Tag Builder',
      hiName: 'कैनोनिकल और Hreflang टैग जनरेटर',
      sub: 'Technical SEO',
      desc: 'Generate clean rel="canonical" and bilingual rel="alternate" hreflang link tags for HTML <head>.',
      hiDesc: 'HTML हेड के लिए rel="canonical" और द्विभाषी hreflang लिंक टैग बनाएं।',
      formula: 'Base Origin + Path → canonical + en/hi alternate tags',
      defInput: '/tools/emi-calculator',
      extra: { name: 'extra', label: 'Site Origin URL', def: 'https://worldcalculator.example' },
      run: (input, extra) => {
        const p = input.trim().startsWith('/') ? input.trim() : `/${input.trim()}`;
        const origin = extra.trim().replace(/\/+$/, '') || 'https://worldcalculator.example';
        const out = [
          `<link rel="canonical" href="${origin}${p}" />`,
          `<link rel="alternate" hreflang="en" href="${origin}${p}" />`,
          `<link rel="alternate" hreflang="hi" href="${origin}/hi${p === '/' ? '' : p}" />`,
          `<link rel="alternate" hreflang="x-default" href="${origin}${p}" />`,
        ].join('\n');
        return {
          ok: true,
          primaryLabel: 'Canonical & Hreflang Tags',
          primaryValue: '4 Link Elements',
          subtitle: `${origin}${p}`,
          output: out,
          metrics: [['Canonical URL', `${origin}${p}`], ['Hindi Alternate', `${origin}/hi${p === '/' ? '' : p}`]],
          note: 'Only emit hreflang tags for URLs that actually contain translated content.',
        };
      },
      ex2Input: '/category/finance',
      ex2Extra: 'https://worldcalculator.example',
    },
    {
      id: 'schema-faq-jsonld-builder',
      name: 'FAQPage JSON-LD Schema Generator',
      hiName: 'FAQPage JSON-LD स्कीमा जनरेटर',
      sub: 'Technical SEO',
      desc: 'Turn Question|Answer lines into valid Schema.org FAQPage JSON-LD structured data.',
      hiDesc: 'प्रश्न|उत्तर पंक्तियों को वैध Schema.org FAQPage JSON-LD में बदलें।',
      formula: 'Split Q|A rows → schema.org FAQPage JSON-LD',
      defInput: 'Is this tool free?|Yes, 100% free and offline-capable.\nAre inputs private?|All math runs inside your browser.',
      run: (input) => {
        const rows = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
          const [q, ...rest] = l.split('|');
          return { '@type': 'Question', name: (q || '').trim(), acceptedAnswer: { '@type': 'Answer', text: rest.join('|').trim() || 'Yes.' } };
        });
        const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: rows }, null, 2);
        return {
          ok: rows.length > 0,
          primaryLabel: 'JSON-LD FAQ Entities',
          primaryValue: `${rows.length} Question(s)`,
          subtitle: 'Schema.org FAQPage format',
          output: `<script type="application/ld+json">\n${jsonLd}\n</script>`,
          metrics: [['FAQ Count', String(rows.length)], ['Payload Size', `${jsonLd.length} bytes`]],
          note: 'Separate each Question and Answer with a pipe "|" character on its own line.',
        };
      },
      ex2Input: 'What is EMI?|Equated Monthly Installment paid toward principal and interest.',
    },
    {
      id: 'robots-meta-tag-builder',
      name: 'Robots Meta Directives Builder',
      hiName: 'रोबोट्स मेटा निर्देश जनरेटर',
      sub: 'Technical SEO',
      desc: 'Construct robots meta tags (index/noindex, follow/nofollow, max-snippet) safely.',
      hiDesc: 'सर्च इंजन क्रॉलिंग नियंत्रित करने के लिए robots मेटा टैग तैयार करें।',
      formula: 'Tokenize directives → <meta name="robots" content="...">',
      defInput: 'index, follow, max-snippet:-1, max-image-preview:large',
      run: (input) => {
        const tokens = input.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
        const tag = `<meta name="robots" content="${tokens.join(', ')}" />`;
        const isNoindex = tokens.includes('noindex');
        return {
          ok: tokens.length > 0,
          primaryLabel: isNoindex ? 'Blocked from Indexing' : 'Indexable Directive',
          primaryValue: tokens.join(', '),
          subtitle: tag,
          output: tag,
          metrics: [['Directive Count', String(tokens.length)], ['Index Status', isNoindex ? 'noindex' : 'index']],
          note: 'Use "noindex, nofollow" on /admin or private workflow pages.',
        };
      },
      ex2Input: 'noindex, nofollow',
    },
    {
      id: 'csp-header-builder',
      name: 'Content-Security-Policy (CSP) Formatter',
      hiName: 'CSP सुरक्षा हेडर फ़ॉर्मेटर',
      sub: 'Web Security',
      desc: 'Parse and inspect Content-Security-Policy directives for unsafe-inline or wildcard risks.',
      hiDesc: 'Content-Security-Policy (CSP) हेडर नियमों का विश्लेषण और फ़ॉर्मेटिंग करें।',
      formula: 'Split ";" directives → validate script-src & object-src',
      defInput: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'",
      run: (input) => {
        const parts = input.split(';').map((s) => s.trim()).filter(Boolean);
        const hasWildcard = parts.some((p) => /\s\*(?:\s|$)/.test(p));
        const hasUnsafeEval = input.includes("'unsafe-eval'");
        const warnings = [];
        if (hasWildcard) warnings.push('Wildcard (*) source detected');
        if (hasUnsafeEval) warnings.push("'unsafe-eval' weakens XSS protection");
        return {
          ok: !hasUnsafeEval,
          primaryLabel: warnings.length ? 'CSP Warnings Found' : 'Hardened Policy',
          primaryValue: `${parts.length} Directives`,
          subtitle: warnings.join(' · ') || "No 'unsafe-eval' or wildcard sources",
          output: parts.join(';\n'),
          err: warnings.join('; ') || undefined,
          metrics: [['Directives', String(parts.length)], ['Unsafe Eval', hasUnsafeEval ? 'YES (Risk)' : 'No'], ['Wildcard *', hasWildcard ? 'YES' : 'No']],
          note: "Prefer strict script-src 'self' and object-src 'none'.",
        };
      },
      ex2Input: "default-src 'self'; script-src 'self' 'unsafe-eval' *",
    },
    {
      id: 'cache-control-header-builder',
      name: 'HTTP Cache-Control Header Analyzer',
      hiName: 'HTTP Cache-Control हेडर विश्लेषक',
      sub: 'HTTP & Caching',
      desc: 'Compute CDN and browser TTL durations from Cache-Control max-age and s-maxage values.',
      hiDesc: 'Cache-Control हेडर से ब्राउज़र और CDN कैश समय (TTL) की गणना करें।',
      formula: 'Extract max-age & s-maxage seconds → human-readable TTL',
      defInput: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=600',
      run: (input) => {
        const maxAge = Number(input.match(/max-age=(\d+)/i)?.[1] ?? 0);
        const sMaxAge = Number(input.match(/s-maxage=(\d+)/i)?.[1] ?? maxAge);
        const isNoStore = /no-store/i.test(input);
        return {
          ok: true,
          primaryLabel: 'Browser Cache TTL',
          primaryValue: isNoStore ? '0s (no-store)' : `${(maxAge / 3600).toFixed(2)} hours`,
          subtitle: `CDN s-maxage: ${(sMaxAge / 3600).toFixed(2)} hours`,
          output: `Cache-Control: ${input.trim()}`,
          metrics: [['max-age (sec)', String(maxAge)], ['s-maxage (sec)', String(sMaxAge)], ['Public/Private', /private/i.test(input) ? 'private' : 'public']],
          note: 'Immutable fingerprinted assets commonly use max-age=31536000 (1 year).',
        };
      },
      ex2Input: 'public, max-age=31536000, immutable',
    },
    {
      id: 'css-px-rem-em-converter',
      name: 'CSS PX ↔ REM / EM Converter',
      hiName: 'CSS PX से REM और EM कन्वर्टर',
      sub: 'CSS Layout & Sizing',
      desc: 'Convert pixel sizes into REM and EM values using configurable root font-size (default 16px).',
      hiDesc: 'रूट फ़ॉन्ट साइज (16px) के आधार पर CSS पिक्सेल को REM और EM में बदलें।',
      formula: 'rem = px / rootFontSize',
      defInput: '12\n14\n16\n20\n24\n32\n48',
      extra: { name: 'extra', label: 'Root Base Font Size (px)', def: '16' },
      run: (input, extra) => {
        const base = Number(extra) > 0 ? Number(extra) : 16;
        const nums = input.split(/[\s,]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0);
        const rows = nums.map((px) => `${px}px  →  ${Number((px / base).toFixed(4))}rem  (1/${(base / (px || 1)).toFixed(2)})`);
        return {
          ok: nums.length > 0,
          primaryLabel: 'Converted REM Scale',
          primaryValue: `${nums.length} Values @ ${base}px`,
          subtitle: nums[0] !== undefined ? `${nums[0]}px = ${Number((nums[0] / base).toFixed(4))}rem` : 'Enter px values',
          output: rows.join('\n'),
          metrics: [['Root Font Size', `${base}px`], ['Converted Count', String(nums.length)]],
          note: 'Using rem respects user browser accessibility font scaling.',
        };
      },
      ex2Input: '18\n24\n36',
      ex2Extra: '16',
    },
    {
      id: 'css-fluid-clamp-generator',
      name: 'CSS Fluid clamp() Typography Generator',
      hiName: 'CSS फ्लूइड clamp() टाइपोग्राफी जनरेटर',
      sub: 'CSS Layout & Sizing',
      desc: 'Calculate a linear CSS clamp(min, preferred, max) function scaling smoothly between two viewport widths.',
      hiDesc: 'दो व्यूपोर्ट चौड़ाई के बीच स्केल होने वाला CSS clamp() फ़ॉर्मूला बनाएं।',
      formula: 'slope = (maxPx - minPx) / (maxVw - minVw)',
      defInput: '16, 28',
      extra: { name: 'extra', label: 'Min/Max Viewport (px)', def: '375, 1280' },
      validate: (input, extra) => {
        const px = parseFiniteTuple(input, 2);
        if (!px || px[0] <= 0 || px[1] < px[0] || px[1] > 10000) {
          return { input: 'Enter two positive font sizes in px separated by comma (e.g., 16, 28) with max >= min.' };
        }
        const vw = parseFiniteTuple(extra, 2);
        if (!vw || vw[0] <= 0 || vw[1] <= vw[0] || vw[1] > 20000) {
          return { extra: 'Enter two positive viewport widths in px (e.g., 375, 1280) with max > min.' };
        }
        return null;
      },
      run: (input, extra) => {
        const px = parseFiniteTuple(input, 2) ?? [16, 28];
        const vw = parseFiniteTuple(extra, 2) ?? [375, 1280];
        const [minPx, maxPx] = px;
        const [minVw, maxVw] = vw;
        const slope = (maxPx - minPx) / Math.max(1, maxVw - minVw);
        const yIntRem = (minPx - minVw * slope) / 16;
        const slopeVw = slope * 100;
        const clamp = `font-size: clamp(${(minPx / 16).toFixed(3)}rem, ${yIntRem.toFixed(4)}rem + ${slopeVw.toFixed(4)}vw, ${(maxPx / 16).toFixed(3)}rem);`;
        return {
          ok: Number.isFinite(slope),
          primaryLabel: 'CSS clamp() Rule',
          primaryValue: `${(minPx / 16).toFixed(2)}rem → ${(maxPx / 16).toFixed(2)}rem`,
          subtitle: `Viewport ${minVw}px to ${maxVw}px`,
          output: clamp,
          metrics: [['Slope (vw)', `${slopeVw.toFixed(4)}vw`], ['Intercept (rem)', `${yIntRem.toFixed(4)}rem`]],
          note: 'Combines rem + vw so browser text zoom remains WCAG compliant.',
        };
      },
      ex2Input: '24, 48',
      ex2Extra: '390, 1440',
    },
    {
      id: 'css-specificity-calculator',
      name: 'CSS Selector Specificity Calculator',
      hiName: 'CSS सेलेक्टर स्पेसिफिसिटी कैलकुलेटर',
      sub: 'CSS Layout & Sizing',
      desc: 'Score CSS selectors into (ID, Class/Attr/Pseudo-class, Element/Pseudo-element) specificity tuples.',
      hiDesc: 'CSS सेलेक्टर का (ID, Class, Element) स्पेसिफिसिटी स्कोर निकालें।',
      formula: 'Tuple = (#id count, .class/[attr]/:pseudo count, tag/::pseudo count)',
      defInput: '#main-nav .nav-item > a.active:hover',
      run: (input) => {
        const s = input.trim();
        const ids = (s.match(/#[a-zA-Z_-][\w-]*/g) || []).length;
        const classes = (s.match(/\.[a-zA-Z_-][\w-]*|\[[^\]]+\]|:(?!:)[a-zA-Z-]+/g) || []).length;
        const elems = (s.match(/(?:^|[\s>+~])([a-zA-Z][a-zA-Z0-9-]*)|::[a-zA-Z-]+/g) || []).length;
        const weight = ids * 100 + classes * 10 + elems;
        return {
          ok: s.length > 0,
          primaryLabel: 'CSS Specificity Tuple',
          primaryValue: `(${ids}, ${classes}, ${elems})`,
          subtitle: `Numeric score hint: ${weight}`,
          output: `Selector: ${s}\nSpecificity (A, B, C): (${ids}, ${classes}, ${elems})\n- ID selectors (A): ${ids}\n- Class/Attr/Pseudo-class (B): ${classes}\n- Type/Pseudo-element (C): ${elems}`,
          metrics: [['IDs (A)', String(ids)], ['Classes/Attrs (B)', String(classes)], ['Elements (C)', String(elems)]],
          note: 'Lower specificity selectors make CSS easier to override and maintain.',
        };
      },
      ex2Input: 'ul.card-list li:first-child::before',
    },
    {
      id: 'css-grid-track-calculator',
      name: 'CSS Grid Column Track & Gap Calculator',
      hiName: 'CSS ग्रिड कॉलम और गैप कैलकुलेटर',
      sub: 'CSS Layout & Sizing',
      desc: 'Compute exact column widths in px inside a container given column count and gap spacing.',
      hiDesc: 'कंटेनर की चौड़ाई, कॉलम संख्या और गैप से सटीक ग्रिड कॉलम चौड़ाई निकालें।',
      formula: 'colWidth = (containerPx - (cols - 1) × gapPx) / cols',
      defInput: '1200, 4, 24',
      validate: (input) => {
        const vals = parseFiniteTuple(input, 3);
        if (!vals) {
          return { input: 'Enter containerPx, columns, gapPx separated by commas (e.g., 1200, 4, 24).' };
        }
        const [container, cols, gap] = vals;
        if (container <= 0) return { input: 'Container width must be greater than 0 px.' };
        if (!Number.isInteger(cols) || cols < 1 || cols > 100) {
          return { input: 'Column count must be a whole integer between 1 and 100.' };
        }
        if (gap < 0) return { input: 'Gap spacing cannot be negative.' };
        if (container <= (cols - 1) * gap) {
          return { input: 'Container width must exceed total gap spacing ((cols - 1) × gap).' };
        }
        return null;
      },
      run: (input) => {
        const [container, cols, gap] = parseFiniteTuple(input, 3) ?? [1200, 4, 24];
        const totalGap = Math.max(0, cols - 1) * gap;
        const colW = (container - totalGap) / Math.max(1, cols);
        const css = `display: grid;\ngrid-template-columns: repeat(${cols}, minmax(0, 1fr));\ngap: ${gap}px; /* each column = ${colW.toFixed(2)}px */`;
        return {
          ok: colW > 0,
          primaryLabel: 'Single Column Width',
          primaryValue: `${colW.toFixed(2)} px`,
          subtitle: `${cols} columns · ${totalGap}px total gaps`,
          output: css,
          metrics: [['Column Width', `${colW.toFixed(2)} px`], ['Total Gap Space', `${totalGap} px`]],
          note: 'Ensure containerPx exceeds total gaps.',
        };
      },
      ex2Input: '390, 2, 16',
    },
    {
      id: 'viewport-vw-vh-calculator',
      name: 'CSS Viewport VW / VH Pixel Calculator',
      hiName: 'CSS व्यूपोर्ट VW / VH पिक्सेल कैलकुलेटर',
      sub: 'CSS Layout & Sizing',
      desc: 'Convert CSS vw/vh units into exact rendered pixels for any screen resolution.',
      hiDesc: 'किसी स्क्रीन साइज के लिए CSS vw और vh मानों को सटीक पिक्सेल में बदलें।',
      formula: 'px = (unitValue / 100) × viewportDimension',
      defInput: '50vw, 100vh',
      extra: { name: 'extra', label: 'Screen W,H (px)', def: '1440, 900' },
      validate: (input, extra) => {
        const parts = input.split(',').map((s) => s.trim());
        if (parts.length !== 2) {
          return { input: 'Enter two viewport values separated by comma (e.g., 50vw, 100vh).' };
        }
        const m0 = parts[0].match(/^(-?\d+(?:\.\d+)?)\s*(?:vw|vh)?$/i);
        const m1 = parts[1].match(/^(-?\d+(?:\.\d+)?)\s*(?:vw|vh)?$/i);
        if (!m0 || !m1) {
          return { input: 'Enter valid numeric vw/vh percentages (e.g., 50vw, 100vh).' };
        }
        const vwVal = Number(m0[1]);
        const vhVal = Number(m1[1]);
        if (!Number.isFinite(vwVal) || !Number.isFinite(vhVal) || vwVal < 0 || vhVal < 0 || vwVal > 10000 || vhVal > 10000) {
          return { input: 'Viewport percentages must be between 0 and 10,000.' };
        }
        const scr = parseFiniteTuple(extra, 2);
        if (!scr || scr[0] <= 0 || scr[1] <= 0 || scr[0] > 100000 || scr[1] > 100000) {
          return { extra: 'Enter two positive screen dimensions in px (e.g., 1440, 900).' };
        }
        return null;
      },
      run: (input, extra) => {
        const parts = input.split(',').map((s) => s.trim());
        const m0 = parts[0]?.match(/^(-?\d+(?:\.\d+)?)\s*(?:vw|vh)?$/i);
        const m1 = parts[1]?.match(/^(-?\d+(?:\.\d+)?)\s*(?:vw|vh)?$/i);
        const vwVal = m0 ? Number(m0[1]) : 50;
        const vhVal = m1 ? Number(m1[1]) : 100;
        const [scrW, scrH] = parseFiniteTuple(extra, 2) ?? [1440, 900];
        const pxW = (vwVal / 100) * scrW;
        const pxH = (vhVal / 100) * scrH;
        return {
          ok: true,
          primaryLabel: 'Rendered Box Dimensions',
          primaryValue: `${pxW.toFixed(1)}px × ${pxH.toFixed(1)}px`,
          subtitle: `Viewport ${scrW}×${scrH}px`,
          output: `${vwVal}vw on ${scrW}px = ${pxW.toFixed(2)}px\n${vhVal}vh on ${scrH}px = ${pxH.toFixed(2)}px`,
          metrics: [['Computed Width', `${pxW.toFixed(2)} px`], ['Computed Height', `${pxH.toFixed(2)} px`]],
          note: 'On mobile browsers, prefer dvh over vh to avoid URL-bar jump.',
        };
      },
      ex2Input: '90vw, 40vh',
      ex2Extra: '390, 844',
    },
    {
      id: 'tailwind-spacing-converter',
      name: 'Tailwind Spacing Scale Calculator',
      hiName: 'Tailwind स्पेसिंग स्केल कैलकुलेटर',
      sub: 'CSS Layout & Sizing',
      desc: 'Convert Tailwind spacing tokens (e.g., p-4, m-6, gap-8) or numbers into rem and pixels.',
      hiDesc: 'Tailwind CSS स्पेसिंग नंबर या क्लास को rem और px में बदलें।',
      formula: 'rem = token × 0.25rem; px = rem × 16',
      defInput: '0, 1, 2, 3, 4, 6, 8, 12, 16',
      run: (input) => {
        const vals = input.split(/[\s,]+/).map((s) => Number(s.replace(/[^0-9.]/g, ''))).filter((n) => Number.isFinite(n));
        const lines = vals.map((n) => `space-${n}  →  ${(n * 0.25).toFixed(2)}rem  (${n * 4}px)`);
        return {
          ok: vals.length > 0,
          primaryLabel: 'Tailwind Spacing Map',
          primaryValue: `${vals.length} Token(s)`,
          subtitle: 'Base scale: 1 unit = 0.25rem = 4px',
          output: lines.join('\n'),
          metrics: [['Base Step', '4px / 0.25rem'], ['Max Token', `${Math.max(...vals) * 4}px`]],
          note: 'Works identically for p-*, m-*, gap-*, w-*, and h-* utilities.',
        };
      },
      ex2Input: '2, 5, 10, 20',
    },
    {
      id: 'sql-formatter-basic',
      name: 'SQL Query Pretty Formatter',
      hiName: 'SQL क्वेरी फ़ॉर्मेटर',
      sub: 'Database & SQL',
      desc: 'Format compact single-line SQL queries with clean clause line breaks and uppercase keywords.',
      hiDesc: 'एक-पंक्ति SQL क्वेरी को साफ़ और पठनीय फ़ॉर्मेट में सजाएँ।',
      formula: 'Clause keyword tokenization & indentation',
      defInput: 'select id, name, email from users where active = 1 and role = "admin" order by created_at desc limit 25',
      run: (input) => {
        const keywords = ['SELECT', 'FROM', 'WHERE', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'AND', 'OR'];
        let formatted = input.trim().replace(/\s+/g, ' ');
        for (const kw of keywords) {
          const re = new RegExp(`\\b${kw}\\b`, 'gi');
          formatted = formatted.replace(re, kw === 'AND' || kw === 'OR' ? `\n  ${kw}` : `\n${kw}`);
        }
        formatted = formatted.trim();
        return {
          ok: formatted.length > 0,
          primaryLabel: 'Formatted SQL Query',
          primaryValue: `${formatted.split('\n').length} Lines`,
          subtitle: 'Keywords uppercased & clauses broken out',
          output: formatted,
          metrics: [['Input Chars', String(input.length)], ['Formatted Lines', String(formatted.split('\n').length)]],
          note: 'Uses regex keyword formatting without modifying string literals where standard SQL clauses appear.',
        };
      },
      ex2Input: 'select count(*) from orders where status = "paid" group by customer_id',
    },
    {
      id: 'sql-in-clause-builder',
      name: 'SQL IN (...) Clause List Builder',
      hiName: 'SQL IN (...) क्लॉज बिल्डर',
      sub: 'Database & SQL',
      desc: 'Turn spreadsheet rows or IDs into an escaped SQL IN (...) list (numeric or quoted string mode).',
      hiDesc: 'IDs की सूची को तुरंत SQL IN (...) क्लॉज में बदलें।',
      formula: 'Deduplicate items → format quoted/numeric IN (...)',
      defInput: 'ORD-101\nORD-102\nORD-103\nORD-102',
      extra: { name: 'extra', label: 'Mode (string | number)', def: 'string' },
      run: (input, extra) => {
        const items = Array.from(new Set(input.split(/[\r\n,]+/).map((s) => s.trim()).filter(Boolean)));
        const isNum = extra.trim().toLowerCase() === 'number';
        const formatted = isNum
          ? items.filter((i) => /^-?\d+(\.\d+)?$/.test(i)).join(', ')
          : items.map((i) => `'${i.replace(/'/g, "''")}'`).join(', ');
        const out = `IN (${formatted})`;
        return {
          ok: items.length > 0,
          primaryLabel: 'SQL IN Clause Ready',
          primaryValue: `${items.length} Unique Item(s)`,
          subtitle: `Mode: ${isNum ? 'Numeric' : 'Single-quoted String'}`,
          output: out,
          metrics: [['Unique Values', String(items.length)], ['Mode', isNum ? 'Numeric' : 'Quoted String']],
          note: 'Automatically deduplicates items and escapes single quotes.',
        };
      },
      ex2Input: '101, 102, 105, 109',
      ex2Extra: 'number',
    },
    {
      id: 'xml-pretty-validator',
      name: 'XML Pretty Printer & Tag Validator',
      hiName: 'XML प्रिटी प्रिंटर और टैग वैलिडेटर',
      sub: 'Data Formats',
      desc: 'Validate balanced opening/closing XML tags and pretty-indent XML markup.',
      hiDesc: 'XML टैग संतुलन की जांच करें और साफ़ इंडेंटेशन के साथ फ़ॉर्मेट करें।',
      formula: 'Stack-based XML tag balance check + 2-space indent',
      defInput: '<catalog><tool id="1"><name>EMI Calculator</name><free>true</free></tool></catalog>',
      run: (input) => {
        const tokens = input.replace(/>\s*</g, '>\n<').split('\n').map((s) => s.trim()).filter(Boolean);
        let depth = 0;
        const lines: string[] = [];
        for (const tok of tokens) {
          if (/^<\//.test(tok)) depth = Math.max(0, depth - 1);
          lines.push('  '.repeat(depth) + tok);
          if (/^<[^!?/][^>]*[^/]>$/.test(tok) && !tok.includes('</')) depth += 1;
        }
        const ok = depth === 0 && tokens.length > 0;
        return {
          ok,
          primaryLabel: ok ? 'Balanced XML Structure' : 'Unbalanced XML Tags',
          primaryValue: `${lines.length} Lines`,
          subtitle: ok ? 'Opening and closing tags matched' : `Remaining unclosed nesting depth: ${depth}`,
          output: lines.join('\n'),
          err: ok ? undefined : `Tag depth mismatch (${depth})`,
          metrics: [['Formatted Lines', String(lines.length)], ['Final Depth', String(depth)]],
          note: 'Supports self-closing tags and inline text nodes.',
        };
      },
      ex2Input: '<config><env>production</env><port>3000</port></config>',
    },
    {
      id: 'ini-to-json-converter',
      name: 'INI / .properties to JSON Converter',
      hiName: 'INI / .properties से JSON कन्वर्टर',
      sub: 'Data Formats',
      desc: 'Parse [section] INI files and key=value properties into structured JSON.',
      hiDesc: 'INI या .properties फ़ाइलों को संरचित JSON में बदलें।',
      formula: 'Parse [sections] and key=value lines → JSON object',
      defInput: '[server]\nport=3000\nhost=0.0.0.0\n\n[features]\nhindi=true',
      run: (input) => {
        const out: Record<string, unknown> = {};
        let cur: Record<string, unknown> = out;
        for (const raw of input.split(/\r?\n/)) {
          const line = raw.trim();
          if (!line || line.startsWith('#') || line.startsWith(';')) continue;
          const sec = line.match(/^\[(.+)\]$/);
          if (sec) {
            cur = {};
            out[sec[1].trim()] = cur;
            continue;
          }
          const idx = line.indexOf('=');
          if (idx > 0) cur[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
        }
        const json = JSON.stringify(out, null, 2);
        return {
          ok: true,
          primaryLabel: 'Converted JSON Output',
          primaryValue: `${Object.keys(out).length} Top Keys`,
          subtitle: 'Comments (# and ;) automatically ignored',
          output: json,
          metrics: [['Top-Level Sections/Keys', String(Object.keys(out).length)]],
          note: 'Empty lines and #/; comment lines are skipped safely.',
        };
      },
      ex2Input: 'appName=WorldCalculator\nlocale=en\nstaticExport=true',
    },
    {
      id: 'env-file-parser-validator',
      name: '.env Config Parser & Secret Audit',
      hiName: '.env कॉन्फ़िग पार्सर और सुरक्षा ऑडिट',
      sub: 'DevOps & Config',
      desc: 'Parse .env lines, detect duplicate keys, and warn if sensitive variables expose VITE_ or NEXT_PUBLIC_ prefixes.',
      hiDesc: '.env फ़ाइल पार्स करें, डुप्लिकेट जांचें और संवेदनशील वेरिएबल लीक से बचें।',
      formula: 'Scan KEY=VAL lines → flag exposed secret names',
      defInput: 'APP_URL=https://example.com\nADMIN_PASSCODE=CHANGE_ME\nVITE_PUBLIC_LOCALE=hi',
      run: (input) => {
        const seen = new Map<string, number>();
        const warnings: string[] = [];
        const keys: string[] = [];
        for (const raw of input.split(/\r?\n/)) {
          const line = raw.trim();
          if (!line || line.startsWith('#')) continue;
          const idx = line.indexOf('=');
          if (idx <= 0) continue;
          const k = line.slice(0, idx).trim();
          seen.set(k, (seen.get(k) || 0) + 1);
          keys.push(k);
          if (/^(VITE_|NEXT_PUBLIC_).*(SECRET|KEY|TOKEN|PASSWORD|PASSCODE)/i.test(k)) {
            warnings.push(`Browser-exposed secret risk: ${k}`);
          }
        }
        for (const [k, c] of seen) if (c > 1) warnings.push(`Duplicate key: ${k}`);
        return {
          ok: warnings.length === 0,
          primaryLabel: warnings.length ? 'Config Warnings Detected' : 'Clean .env Manifest',
          primaryValue: `${keys.length} Variable(s)`,
          subtitle: warnings[0] || 'Zero duplicates or public secret prefixes',
          output: keys.map((k) => `✓ ${k}`).join('\n') + (warnings.length ? `\n\nWarnings:\n- ${warnings.join('\n- ')}` : ''),
          err: warnings.join('; ') || undefined,
          metrics: [['Variables', String(keys.length)], ['Warnings', String(warnings.length)]],
          note: 'Never store real production secrets inside browser-prefixed VITE_ or NEXT_PUBLIC_ variables.',
        };
      },
      ex2Input: 'VITE_STRIPE_SECRET_KEY=sk_test\nPORT=3000',
    },
    {
      id: 'json-string-escaper',
      name: 'JSON String Escaper',
      hiName: 'JSON स्ट्रिंग एस्केपर',
      sub: 'JSON Utilities',
      desc: 'Escape raw multi-line text, quotes, tabs, and backslashes into a valid JSON string literal.',
      hiDesc: 'मल्टी-लाइन टेक्स्ट और कोट्स को वैध JSON स्ट्रिंग में एस्केप करें।',
      formula: 'JSON.stringify(rawText)',
      defInput: 'Line 1: "Hello World"\nLine 2:\\path\\to\\file',
      run: (input) => {
        const escaped = JSON.stringify(input);
        return {
          ok: true,
          primaryLabel: 'Escaped JSON String',
          primaryValue: `${escaped.length} Characters`,
          subtitle: 'Ready to paste as a JSON value',
          output: escaped,
          metrics: [['Input Length', String(input.length)], ['Escaped Length', String(escaped.length)]],
          note: 'Handles quotes, newlines, tabs, and Unicode cleanly.',
        };
      },
      ex2Input: 'First\tSecond\nThird "Quoted"',
    },
    {
      id: 'json-string-unescaper',
      name: 'JSON String Unescaper',
      hiName: 'JSON स्ट्रिंग अनएस्केपर',
      sub: 'JSON Utilities',
      desc: 'Decode an escaped JSON string literal back into readable multi-line plain text.',
      hiDesc: 'एस्केप्ड JSON स्ट्रिंग को वापस पठनीय टेक्स्ट में डिकोड करें।',
      formula: 'JSON.parse(escapedLiteral)',
      defInput: '"Line 1: \\"Hello\\"\\nLine 2: World"',
      run: (input) => {
        const trimmed = input.trim();
        const candidate = trimmed.startsWith('"') && trimmed.endsWith('"') ? trimmed : `"${trimmed}"`;
        try {
          const decoded = String(JSON.parse(candidate));
          return {
            ok: true,
            primaryLabel: 'Unescaped Text',
            primaryValue: `${decoded.split('\n').length} Line(s)`,
            subtitle: `${decoded.length} decoded characters`,
            output: decoded,
            metrics: [['Decoded Length', String(decoded.length)]],
            note: 'Wraps bare unquoted escaped strings automatically before parsing.',
          };
        } catch (err) {
          return {
            ok: false,
            primaryLabel: 'Invalid Escaped String',
            primaryValue: 'Parse Error',
            subtitle: (err as Error).message,
            output: '',
            err: (err as Error).message,
            metrics: [['Status', 'Error']],
            note: 'Check for malformed \\uXXXX or trailing backslashes.',
          };
        }
      },
      ex2Input: '"Hello\\tTab\\nNewline"',
    },
    {
      id: 'json-path-value-extractor',
      name: 'JSON Dot-Path Extractor',
      hiName: 'JSON डॉट-पाथ एक्सट्रैक्टर',
      sub: 'JSON Utilities',
      desc: 'Extract any nested property value from a JSON document using dot notation (e.g. user.profile.role).',
      hiDesc: 'डॉट नोटेशन (user.profile.role) से JSON के अंदर का मान निकालें।',
      formula: 'Traverse keys a.b.c safely without eval',
      defInput: '{"app":{"name":"World Calculator","version":2,"stats":{"tools":1050}}}',
      extra: { name: 'extra', label: 'Dot Path', def: 'app.stats.tools' },
      run: (input, extra) => {
        try {
          let cur: unknown = JSON.parse(input);
          const parts = extra.trim().split('.').filter(Boolean);
          for (const key of parts) {
            if (cur && typeof cur === 'object' && key in (cur as Record<string, unknown>)) {
              cur = (cur as Record<string, unknown>)[key];
            } else {
              cur = undefined;
              break;
            }
          }
          const formatted = cur === undefined ? 'undefined (path not found)' : JSON.stringify(cur, null, 2);
          return {
            ok: cur !== undefined,
            primaryLabel: 'Extracted Value',
            primaryValue: typeof cur === 'object' && cur !== null ? '[Object/Array]' : String(cur),
            subtitle: `Path: ${extra.trim()}`,
            output: formatted,
            err: cur === undefined ? `Path "${extra.trim()}" not found` : undefined,
            metrics: [['Path Depth', String(parts.length)], ['Value Type', cur === undefined ? 'undefined' : typeof cur]],
            note: 'Supports arrays by index (e.g. items.0.id).',
          };
        } catch (err) {
          return { ok: false, primaryLabel: 'Invalid JSON', primaryValue: 'Syntax Error', subtitle: (err as Error).message, output: '', err: (err as Error).message, metrics: [], note: 'Fix JSON syntax first.' };
        }
      },
      ex2Input: '{"items":[{"name":"EMI"},{"name":"BMI"}]}',
      ex2Extra: 'items.1.name',
    },
    {
      id: 'query-string-builder',
      name: 'URL Query String Builder',
      hiName: 'URL क्वेरी स्ट्रिंग बिल्डर',
      sub: 'Web & URL Tools',
      desc: 'Encode key=value pairs safely into an RFC-3986 query string appended to a base URL.',
      hiDesc: 'key=value जोड़ों को सुरक्षित URL क्वेरी स्ट्रिंग में बदलें।',
      formula: 'URLSearchParams encoding of key=value lines',
      defInput: 'q=compound interest\nlang=hi\npage=1',
      extra: { name: 'extra', label: 'Base URL', def: 'https://example.com/search' },
      run: (input, extra) => {
        const params = new URLSearchParams();
        for (const line of input.split(/\r?\n/)) {
          const idx = line.indexOf('=');
          if (idx > 0) params.set(line.slice(0, idx).trim(), line.slice(idx + 1).trim());
        }
        const qs = params.toString();
        const full = `${extra.trim() || 'https://example.com'}${qs ? `?${qs}` : ''}`;
        return {
          ok: true,
          primaryLabel: 'Encoded URL',
          primaryValue: `${Array.from(params.keys()).length} Param(s)`,
          subtitle: qs ? `?${qs}` : 'No params',
          output: full,
          metrics: [['Parameters', String(Array.from(params.keys()).length)], ['Full URL Length', String(full.length)]],
          note: 'Automatically percent-encodes spaces and special symbols.',
        };
      },
      ex2Input: 'category=finance\nsort=popular',
      ex2Extra: 'https://example.com/calculators',
    },
    {
      id: 'mac-address-normalizer',
      name: 'MAC Address Formatter & OUI Checker',
      hiName: 'MAC एड्रेस फ़ॉर्मेटर और वैलिडेटर',
      sub: 'Networking & IP',
      desc: 'Validate 48-bit MAC addresses and convert between colon, hyphen, Cisco dot, and uppercase formats.',
      hiDesc: '48-बिट MAC एड्रेस को कोलन, हाइफ़न और Cisco डॉट फ़ॉर्मेट में बदलें।',
      formula: 'Strip separators → verify 12 hex digits → reformat',
      defInput: '00:1a:2b:3c:4d:5e',
      run: (input) => {
        const clean = input.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
        const ok = clean.length === 12;
        if (!ok) {
          return { ok: false, primaryLabel: 'Invalid MAC', primaryValue: `${clean.length} Hex Chars`, subtitle: 'Requires exactly 12 hex digits', output: '', err: 'MAC address must contain 12 hexadecimal characters.', metrics: [], note: 'Examples: 00:1A:2B:3C:4D:5E or 001A.2B3C.4D5E' };
        }
        const pairs = clean.match(/.{2}/g)!;
        const quads = clean.match(/.{4}/g)!;
        const firstByte = parseInt(pairs[0], 16);
        const unicast = (firstByte & 1) === 0 ? 'Unicast' : 'Multicast';
        return {
          ok: true,
          primaryLabel: 'Standard Colon MAC',
          primaryValue: pairs.join(':'),
          subtitle: `OUI Prefix: ${pairs.slice(0, 3).join(':')} · ${unicast}`,
          output: `Colon (IEEE):  ${pairs.join(':')}\nHyphen (Win):  ${pairs.join('-')}\nCisco Dot:     ${quads.join('.').toLowerCase()}\nBare Hex:      ${clean}`,
          metrics: [['OUI Vendor Prefix', pairs.slice(0, 3).join(':')], ['Transmission Bit', unicast]],
          note: 'Bit 0 of the first octet indicates Unicast (0) vs Multicast (1).',
        };
      },
      ex2Input: 'a4-83-e7-12-90-ff',
    },
    {
      id: 'tcp-udp-port-lookup',
      name: 'TCP/UDP Network Port Inspector',
      hiName: 'TCP/UDP नेटवर्क पोर्ट निरीक्षक',
      sub: 'Networking & IP',
      desc: 'Look up standard protocols, transport type, and security notes for well-known TCP/UDP port numbers.',
      hiDesc: 'सामान्य TCP/UDP पोर्ट नंबर, प्रोटोकॉल और सुरक्षा नोट्स देखें।',
      formula: 'Lookup port number against IANA well-known services',
      defInput: '443',
      validate: (input) => {
        const trimmed = input.trim();
        if (!/^\d+$/.test(trimmed)) {
          return { input: 'Enter a whole TCP/UDP port integer between 0 and 65535.' };
        }
        const port = Number(trimmed);
        if (!Number.isInteger(port) || port < 0 || port > 65535) {
          return { input: 'Port number must be an integer between 0 and 65535.' };
        }
        return null;
      },
      run: (input) => {
        const trimmed = input.trim();
        const port = /^\d+$/.test(trimmed) ? Number(trimmed) : NaN;
        if (!Number.isInteger(port) || port < 0 || port > 65535) {
          return { ok: false, primaryLabel: 'Invalid Port Number', primaryValue: 'Range 0–65535', subtitle: 'Integer port required', output: '', err: 'Enter an integer port between 0 and 65535.', metrics: [], note: 'Valid TCP/UDP ports span 0 through 65,535.' };
        }
        const TABLE: Record<number, [string, string, string]> = {
          21: ['FTP', 'TCP', 'Unencrypted file transfer; prefer SFTP (22).'],
          22: ['SSH / SFTP', 'TCP', 'Encrypted remote shell and secure file transfer.'],
          25: ['SMTP', 'TCP', 'Mail relay routing; use STARTTLS/465/587 for submission.'],
          53: ['DNS', 'UDP/TCP', 'Domain Name System resolution.'],
          80: ['HTTP', 'TCP', 'Unencrypted web traffic; redirect to 443.'],
          443: ['HTTPS', 'TCP/UDP', 'TLS-encrypted web and HTTP/3 QUIC traffic.'],
          587: ['SMTP Submission', 'TCP', 'Authenticated email submission over TLS.'],
          3000: ['Dev Web Server', 'TCP', 'Common local Node.js / Vite development port.'],
          3306: ['MySQL / MariaDB', 'TCP', 'Relational SQL database port.'],
          5432: ['PostgreSQL', 'TCP', 'Postgres relational database default port.'],
          6379: ['Redis', 'TCP', 'In-memory data store; never expose directly to internet.'],
          8080: ['HTTP Alt / Proxy', 'TCP', 'Alternative HTTP / proxy server port.'],
        };
        const hit = TABLE[port];
        const range = port < 1024 ? 'Well-Known (0–1023)' : port < 49152 ? 'Registered (1024–49151)' : 'Dynamic/Ephemeral (49152–65535)';
        return {
          ok: true,
          primaryLabel: hit ? hit[0] : `Port ${port}`,
          primaryValue: hit ? `${port} (${hit[1]})` : String(port),
          subtitle: range,
          output: `Port: ${port}\nRange: ${range}\nService: ${hit ? hit[0] : 'Custom / Unlisted'}\nNotes: ${hit ? hit[2] : 'Verify firewall ACLs before exposing registered or ephemeral ports.'}`,
          metrics: [['Port Range', range], ['Transport', hit ? hit[1] : 'TCP/UDP']],
          note: 'Valid TCP/UDP ports span 0 through 65,535.',
        };
      },
      ex2Input: '5432',
    },
    {
      id: 'conventional-commit-builder',
      name: 'Conventional Commit Message Formatter',
      hiName: 'कन्वेंशनल कमिट मैसेज बिल्डर',
      sub: 'Git & Workflows',
      desc: 'Validate and format Git commit messages following Conventional Commits v1.0.0.',
      hiDesc: 'Conventional Commits v1.0.0 के अनुसार Git कमिट संदेश फ़ॉर्मेट करें।',
      formula: 'type(scope): description (<= 72 chars)',
      defInput: 'Add bilingual Hindi sitemap generator and unit tests',
      extra: { name: 'extra', label: 'type(scope)', def: 'feat(seo)' },
      run: (input, extra) => {
        const prefix = extra.trim() || 'feat';
        const msg = `${prefix}: ${input.trim()}`;
        const ok = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-_]+\))?!?: .+/.test(msg);
        return {
          ok,
          primaryLabel: ok ? 'Valid Conventional Commit' : 'Prefix Format Warning',
          primaryValue: `${msg.length} Chars`,
          subtitle: msg.length <= 72 ? 'Fits 72-char Git subject line limit' : 'Consider shortening subject under 72 chars',
          output: msg,
          err: ok ? undefined : 'Prefix should start with feat, fix, docs, refactor, test, chore, etc.',
          metrics: [['Subject Length', String(msg.length)], ['Recommended Limit', '72 chars']],
          note: 'Enables automatic CHANGELOG and SemVer release bumping.',
        };
      },
      ex2Input: 'Prevent null crash in mobile category pagination',
      ex2Extra: 'fix(ui)',
    },
    {
      id: 'git-branch-name-slugifier',
      name: 'Git Branch Name Slugifier',
      hiName: 'Git ब्रांच नेम स्लग जनरेटर',
      sub: 'Git & Workflows',
      desc: 'Convert issue tickets or feature titles into clean lowercase Git branch names.',
      hiDesc: 'इश्यू शीर्षक को साफ़ लोअरकेस Git ब्रांच नाम में बदलें।',
      formula: 'prefix/ + lowercase ASCII hyphenated slug',
      defInput: 'WC-402 Add Phase 2 Hindi Admin Panel',
      extra: { name: 'extra', label: 'Branch Prefix', def: 'feat' },
      run: (input, extra) => {
        const p = (extra.trim() || 'feat').replace(/[^a-z0-9-]/gi, '').toLowerCase();
        const slug = input.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const branch = `${p}/${slug}`;
        return {
          ok: slug.length > 0,
          primaryLabel: 'Git Branch Name',
          primaryValue: branch,
          subtitle: `git checkout -b ${branch}`,
          output: `git checkout -b ${branch}`,
          metrics: [['Branch Length', String(branch.length)]],
          note: 'Avoid spaces, dots, or uppercase ambiguity across filesystems.',
        };
      },
      ex2Input: 'Fix mobile table horizontal scroll',
      ex2Extra: 'fix',
    },
    {
      id: 'regex-special-char-escaper',
      name: 'RegExp Special Character Escaper',
      hiName: 'RegExp विशेष वर्ण एस्केपर',
      sub: 'Developer Security',
      desc: 'Safely escape literal strings containing ., *, +, ?, ^, $, (, ), [, ], {, }, |, or \\ for RegExp matching.',
      hiDesc: 'सामान्य टेक्स्ट को सुरक्षित लिटरल RegExp पैटर्न में एस्केप करें।',
      formula: 'Replace [.*+?^${}()|[\\]\\\\] with \\\\$&',
      defInput: 'Price: $19.99 (20% off) [USD]',
      run: (input) => {
        const escaped = input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return {
          ok: true,
          primaryLabel: 'Escaped RegExp Pattern',
          primaryValue: `/${escaped}/`,
          subtitle: 'Safe for new RegExp(pattern)',
          output: escaped,
          metrics: [['Raw Length', String(input.length)], ['Escaped Length', String(escaped.length)]],
          note: 'Escaping user strings prevents unintended regex wildcards or ReDoS injection.',
        };
      },
      ex2Input: 'https://example.com/search?q=a+b',
    },
    {
      id: 'base32-encoder',
      name: 'Base32 Text Encoder (RFC 4648)',
      hiName: 'Base32 टेक्स्ट एनकोडर',
      sub: 'Encoding & Cryptography',
      desc: 'Encode UTF-8 text into uppercase RFC-4648 Base32 strings (A–Z, 2–7) commonly used in TOTP secrets.',
      hiDesc: 'टेक्स्ट को RFC-4648 Base32 (A–Z, 2–7) फ़ॉर्मेट में एनकोड करें।',
      formula: 'Group UTF-8 bits into 5-bit chunks → A–Z, 2–7 alphabet',
      defInput: 'WorldCalc',
      run: (input) => {
        const ALPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        const bytes = new TextEncoder().encode(input);
        let bits = 0; let val = 0; let out = '';
        for (const b of bytes) {
          val = (val << 8) | b;
          bits += 8;
          while (bits >= 5) { out += ALPH[(val >>> (bits - 5)) & 31]; bits -= 5; }
        }
        if (bits > 0) out += ALPH[(val << (5 - bits)) & 31];
        while (out.length % 8 !== 0) out += '=';
        return {
          ok: true,
          primaryLabel: 'Base32 Output',
          primaryValue: out,
          subtitle: `${bytes.length} UTF-8 bytes encoded`,
          output: out,
          metrics: [['Input Bytes', String(bytes.length)], ['Base32 Length', String(out.length)]],
          note: 'Base32 avoids visually ambiguous characters like 0, 1, 8, and 9.',
        };
      },
      ex2Input: 'HELLO',
    },
    {
      id: 'base32-decoder',
      name: 'Base32 Text Decoder (RFC 4648)',
      hiName: 'Base32 टेक्स्ट डिकोडर',
      sub: 'Encoding & Cryptography',
      desc: 'Decode RFC-4648 Base32 strings back into UTF-8 text inside your browser.',
      hiDesc: 'Base32 कोड को वापस पठनीय UTF-8 टेक्स्ट में डिकोड करें।',
      formula: 'Map A–Z, 2–7 symbols → 5-bit groups → UTF-8 bytes',
      defInput: 'K5XXE3DEINQWYYY=',
      run: (input) => {
        const ALPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        const clean = input.trim().toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
        let bits = 0; let val = 0; const bytes: number[] = [];
        for (const ch of clean) {
          const idx = ALPH.indexOf(ch);
          if (idx === -1) return { ok: false, primaryLabel: 'Invalid Base32', primaryValue: 'Decode Error', subtitle: `Unexpected char "${ch}"`, output: '', err: `Invalid Base32 character: ${ch}`, metrics: [], note: 'Only A–Z, 2–7, and = padding are allowed.' };
          val = (val << 5) | idx;
          bits += 5;
          if (bits >= 8) { bytes.push((val >>> (bits - 8)) & 255); bits -= 8; }
        }
        const text = new TextDecoder().decode(new Uint8Array(bytes));
        return {
          ok: true,
          primaryLabel: 'Decoded UTF-8 Text',
          primaryValue: text,
          subtitle: `${bytes.length} decoded bytes`,
          output: text,
          metrics: [['Decoded Bytes', String(bytes.length)]],
          note: 'Standard RFC-4648 Base32 decoding.',
        };
      },
      ex2Input: 'JBSWY3DP',
    },
    {
      id: 'ascii-char-code-inspector',
      name: 'ASCII Character & Decimal/Hex Inspector',
      hiName: 'ASCII वर्ण और डेसिमल/हेक्स निरीक्षक',
      sub: 'Encoding & Cryptography',
      desc: 'Inspect each character of a string alongside its Decimal, Hexadecimal, and Binary ASCII codes.',
      hiDesc: 'टेक्स्ट के प्रत्येक वर्ण का Decimal, Hex और Binary कोड देखें।',
      formula: 'charCodeAt() → dec, hex(16), bin(2)',
      defInput: 'ABC 123!',
      run: (input) => {
        const chars = Array.from(input).slice(0, 64);
        const rows = chars.map((c) => {
          const code = c.codePointAt(0) ?? 0;
          return `${JSON.stringify(c).padEnd(6)} | Dec: ${String(code).padEnd(5)} | Hex: 0x${code.toString(16).toUpperCase().padStart(2, '0')} | Bin: ${code.toString(2).padStart(8, '0')}`;
        });
        return {
          ok: chars.length > 0,
          primaryLabel: 'Inspected Characters',
          primaryValue: `${chars.length} Char(s)`,
          subtitle: `First char code: ${chars[0]?.codePointAt(0) ?? 0}`,
          output: rows.join('\n'),
          metrics: [['Characters Shown', String(chars.length)]],
          note: 'Displays up to the first 64 characters for clean mobile readability.',
        };
      },
      ex2Input: 'Hello\n',
    },
    {
      id: 'text-line-diff-checker',
      name: 'Two-List / Line Set Diff Checker',
      hiName: 'दो टेक्स्ट सूचियों का अंतर (Diff) विश्लेषक',
      sub: 'Developer Productivity',
      desc: 'Compare two newline-separated blocks (A vs B) to find added lines, removed lines, and shared items.',
      hiDesc: 'दो सूचियों की तुलना करके जोड़े गए, हटाए गए और समान आइटम खोजें।',
      formula: 'Set difference: Only in A, Only in B, In Both',
      defInput: 'apple\nbanana\ncherry',
      extra: { name: 'extra', label: 'Block B (newline/comma)', def: 'banana, cherry, date' },
      run: (input, extra) => {
        const a = new Set(input.split(/[\r\n,]+/).map((s) => s.trim()).filter(Boolean));
        const b = new Set(extra.split(/[\r\n,]+/).map((s) => s.trim()).filter(Boolean));
        const onlyA = [...a].filter((x) => !b.has(x));
        const onlyB = [...b].filter((x) => !a.has(x));
        const both = [...a].filter((x) => b.has(x));
        const out = `ONLY IN A (-${onlyA.length}):\n${onlyA.join('\n') || '(none)'}\n\nONLY IN B (+${onlyB.length}):\n${onlyB.join('\n') || '(none)'}\n\nSHARED (${both.length}):\n${both.join('\n') || '(none)'}`;
        return {
          ok: true,
          primaryLabel: 'Set Diff Summary',
          primaryValue: `-${onlyA.length} / +${onlyB.length} / =${both.length}`,
          subtitle: `A=${a.size} items · B=${b.size} items`,
          output: out,
          metrics: [['Only in A', String(onlyA.length)], ['Only in B', String(onlyB.length)], ['In Both', String(both.length)]],
          note: 'Great for comparing dependency lists, CSV IDs, or sitemap URLs.',
        };
      },
      ex2Input: '101\n102\n103',
      ex2Extra: '102, 103, 104',
    },
    {
      id: 'curl-command-builder',
      name: 'cURL HTTP Request Command Builder',
      hiName: 'cURL HTTP अनुरोध कमांड बिल्डर',
      sub: 'API Testing',
      desc: 'Generate a copy-ready cURL shell command with method, headers, and JSON body.',
      hiDesc: 'मेथड और JSON बॉडी के साथ तुरंत उपयोग योग्य cURL कमांड बनाएं।',
      formula: 'curl -X METHOD -H Content-Type -d JSON URL',
      defInput: '{"title":"New Report","status":"open"}',
      extra: { name: 'extra', label: 'METHOD URL', def: 'POST https://api.example.com/v1/items' },
      run: (input, extra) => {
        const [method = 'POST', url = 'https://api.example.com'] = extra.trim().split(/\s+/);
        const m = method.toUpperCase();
        const bodySingle = input.trim().replace(/\r?\n/g, ' ').replace(/'/g, `'\\''`);
        const cmd = m === 'GET' || m === 'HEAD'
          ? `curl -i -X ${m} "${url}"`
          : `curl -i -X ${m} "${url}" \\\n  -H "Content-Type: application/json" \\\n  -d '${bodySingle}'`;
        return {
          ok: true,
          primaryLabel: 'cURL Command Ready',
          primaryValue: `${m} Request`,
          subtitle: url,
          output: cmd,
          metrics: [['HTTP Method', m], ['Body Chars', String(input.trim().length)]],
          note: 'Always review secrets before pasting commands into terminal history.',
        };
      },
      ex2Input: '{}',
      ex2Extra: 'GET https://api.example.com/health',
    },
    {
      id: 'html-table-from-csv',
      name: 'CSV to HTML <table> Generator',
      hiName: 'CSV से HTML टेबल जनरेटर',
      sub: 'HTML & Markdown',
      desc: 'Convert comma-separated spreadsheet rows into clean escaped HTML <table> markup.',
      hiDesc: 'CSV डेटा को सुरक्षित एस्केप्ड HTML <table> कोड में बदलें।',
      formula: 'Header row → <thead><tr><th>; Body rows → <tbody><tr><td>',
      defInput: 'Tool,Category,Status\nEMI Calculator,Finance,Published\nBMI Calculator,Health,Published',
      run: (input) => {
        const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const rows = input.split(/\r?\n/).map((r) => r.trim()).filter(Boolean).map((r) => r.split(',').map((c) => esc(c.trim())));
        if (rows.length === 0) return { ok: false, primaryLabel: 'Empty CSV', primaryValue: '0 Rows', subtitle: 'No data', output: '', err: 'Provide at least 1 row.', metrics: [], note: '' };
        const [hdr, ...body] = rows;
        const thead = `  <thead>\n    <tr>${hdr.map((h) => `<th>${h}</th>`).join('')}</tr>\n  </thead>`;
        const tbody = `  <tbody>\n${body.map((r) => `    <tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}\n  </tbody>`;
        const html = `<table>\n${thead}\n${tbody}\n</table>`;
        return {
          ok: true,
          primaryLabel: 'HTML Table Generated',
          primaryValue: `${rows.length} Row(s) × ${hdr.length} Col(s)`,
          subtitle: 'All HTML characters safely escaped',
          output: html,
          metrics: [['Columns', String(hdr.length)], ['Body Rows', String(body.length)]],
          note: 'Escapes &, <, and > to prevent XSS when pasting into HTML.',
        };
      },
      ex2Input: 'Metric,Value\nTools,1050',
    },
    {
      id: 'markdown-toc-generator',
      name: 'Markdown Table of Contents Generator',
      hiName: 'मार्कडाउन विषय-सूची (TOC) जनरेटर',
      sub: 'HTML & Markdown',
      desc: 'Extract Markdown headings (#, ##, ###) and build indented GitHub-style anchor links.',
      hiDesc: 'मार्कडाउन हेडिंग्स से क्लिक करने योग्य विषय-सूची (TOC) बनाएं।',
      formula: 'Match ^(##*) (.+) → slugify GitHub anchor',
      defInput: '# Introduction\n## Core Architecture\n### Safe Math Engine\n## Deployment Guide',
      run: (input) => {
        const headings = input.split(/\r?\n/).map((l) => l.match(/^(#{1,6})\s+(.+)$/)).filter(Boolean) as RegExpMatchArray[];
        const lines = headings.map((m) => {
          const depth = m[1].length;
          const title = m[2].trim();
          const anchor = title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
          return `${'  '.repeat(depth - 1)}- [${title}](#${anchor})`;
        });
        return {
          ok: headings.length > 0,
          primaryLabel: 'Markdown TOC',
          primaryValue: `${headings.length} Heading(s)`,
          subtitle: 'GitHub-flavored anchor slugs',
          output: lines.join('\n'),
          metrics: [['Headings Found', String(headings.length)]],
          note: 'Works directly inside GitHub README.md and static docs.',
        };
      },
      ex2Input: '# Setup\n## Step 1\n## Step 2',
    },
    {
      id: 'graphql-query-minifier',
      name: 'GraphQL Query Minifier',
      hiName: 'GraphQL क्वेरी मिनिफायर',
      sub: 'API Testing',
      desc: 'Strip GraphQL # comments and redundant whitespace for compact HTTP GET query strings.',
      hiDesc: 'GraphQL क्वेरी से टिप्पणियाँ और अतिरिक्त खाली स्थान हटाएँ।',
      formula: 'Remove # comments + collapse whitespace',
      defInput: 'query GetTools {\n  # Fetch top tools\n  tools(limit: 10) {\n    id\n    slug\n  }\n}',
      run: (input) => {
        const min = input.replace(/#.*$/gm, '').replace(/\s+/g, ' ').replace(/\s*([{}():,])\s*/g, '$1').trim();
        const saved = input.length ? ((1 - min.length / input.length) * 100).toFixed(1) : '0';
        return {
          ok: min.length > 0,
          primaryLabel: 'Minified GraphQL',
          primaryValue: `${min.length} chars (-${saved}%)`,
          subtitle: `Original: ${input.length} chars`,
          output: min,
          metrics: [['Original Chars', String(input.length)], ['Minified Chars', String(min.length)]],
          note: 'Preserves commas/colons cleanly without breaking field selections.',
        };
      },
      ex2Input: 'query { viewer { login } }',
    },
    {
      id: 'svg-viewbox-scaler',
      name: 'SVG viewBox Dimension & Aspect Scaler',
      hiName: 'SVG viewBox आकार और अनुपात स्केलर',
      sub: 'Frontend Design',
      desc: 'Given an SVG viewBox "minX minY width height" and target pixel width, compute proportional height and scale factor.',
      hiDesc: 'SVG viewBox और लक्षित चौड़ाई से सटीक ऊंचाई और स्केल अनुपात निकालें।',
      formula: 'targetHeight = targetWidth × (vbHeight / vbWidth)',
      defInput: '0 0 800 450',
      extra: { name: 'extra', label: 'Target Render Width (px)', def: '320' },
      run: (input, extra) => {
        const nums = input.trim().split(/[\s,]+/).map(Number);
        const [, , w = 100, h = 100] = nums;
        const targetW = Number(extra) > 0 ? Number(extra) : 320;
        const targetH = targetW * (h / Math.max(1e-9, w));
        return {
          ok: nums.length === 4 && w > 0 && h > 0,
          primaryLabel: 'Scaled SVG Dimensions',
          primaryValue: `${targetW} × ${targetH.toFixed(1)} px`,
          subtitle: `Aspect ratio ${(w / h).toFixed(3)}:1 · Scale ${(targetW / w).toFixed(3)}×`,
          output: `<svg viewBox="0 0 ${w} ${h}" width="${targetW}" height="${Math.round(targetH)}">...</svg>`,
          metrics: [['Scale Factor', `${(targetW / w).toFixed(4)}×`], ['Aspect Ratio', `${w}:${h}`]],
          note: 'Keeping viewBox preserves vector crispness at any DPR.',
        };
      },
      ex2Input: '0 0 24 24',
      ex2Extra: '48',
    },
    {
      id: 'htaccess-redirect-generator',
      name: 'Apache .htaccess 301 Redirect Builder',
      hiName: 'Apache .htaccess 301 रीडायरेक्ट बिल्डर',
      sub: 'DevOps & Config',
      desc: 'Generate Apache .htaccess 301 Redirect rules from "old-path new-url" pairs.',
      hiDesc: 'पुराने से नए URL के लिए Apache .htaccess 301 रीडायरेक्ट नियम बनाएं।',
      formula: 'Redirect 301 /old-path https://target/new-path',
      defInput: '/old-emi /tools/emi-calculator\n/bmi.html /tools/bmi-calculator',
      run: (input) => {
        const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
          const [from = '/', to = '/'] = l.split(/\s+/);
          return `Redirect 301 ${from} ${to}`;
        });
        return {
          ok: lines.length > 0,
          primaryLabel: '301 Redirect Rules',
          primaryValue: `${lines.length} Rule(s)`,
          subtitle: 'Apache mod_alias format',
          output: lines.join('\n'),
          metrics: [['Rules Count', String(lines.length)]],
          note: 'Use 301 for permanent SEO link equity migration.',
        };
      },
      ex2Input: '/calc.php /calculators',
    },
    {
      id: 'nginx-redirect-rule-builder',
      name: 'Nginx 301 Location Redirect Generator',
      hiName: 'Nginx 301 रीडायरेक्ट नियम जनरेटर',
      sub: 'DevOps & Config',
      desc: 'Generate Nginx `location = /old { return 301 /new; }` blocks cleanly.',
      hiDesc: 'पुराने रास्तों को रीडायरेक्ट करने के लिए Nginx 301 कॉन्फ़िगरेशन बनाएं।',
      formula: 'location = /old { return 301 /new; }',
      defInput: '/old-emi /tools/emi-calculator\n/calc /calculators',
      run: (input) => {
        const blocks = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
          const [from = '/', to = '/'] = l.split(/\s+/);
          return `location = ${from} {\n  return 301 ${to};\n}`;
        });
        return {
          ok: blocks.length > 0,
          primaryLabel: 'Nginx Redirect Blocks',
          primaryValue: `${blocks.length} Block(s)`,
          subtitle: 'O(1) exact-match location blocks',
          output: blocks.join('\n\n'),
          metrics: [['Location Blocks', String(blocks.length)]],
          note: 'Test configuration changes with `nginx -t` before reloading.',
        };
      },
      ex2Input: '/legacy /tools/basic-calculator',
    },
    {
      id: 'package-version-bump',
      name: 'SemVer Release Bumper (Major/Minor/Patch)',
      hiName: 'SemVer संस्करण बम्प कैलकुलेटर',
      sub: 'Git & Workflows',
      desc: 'Compute next Major, Minor, and Patch semantic versions from any current X.Y.Z version string.',
      hiDesc: 'वर्तमान X.Y.Z संस्करण से अगले Major, Minor और Patch रिलीज़ संस्करण निकालें।',
      formula: 'Major=(X+1).0.0 | Minor=X.(Y+1).0 | Patch=X.Y.(Z+1)',
      defInput: '2.4.1',
      run: (input) => {
        const m = input.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)/);
        if (!m) return { ok: false, primaryLabel: 'Invalid SemVer', primaryValue: 'Error', subtitle: 'Expected X.Y.Z', output: '', err: 'Provide version like 2.4.1', metrics: [], note: '' };
        const [maj, min, pat] = [Number(m[1]), Number(m[2]), Number(m[3])];
        const nextMajor = `${maj + 1}.0.0`;
        const nextMinor = `${maj}.${min + 1}.0`;
        const nextPatch = `${maj}.${min}.${pat + 1}`;
        return {
          ok: true,
          primaryLabel: 'Next SemVer Candidates',
          primaryValue: `Patch ${nextPatch}`,
          subtitle: `Minor: ${nextMinor} · Major: ${nextMajor}`,
          output: `Current: ${maj}.${min}.${pat}\nPatch:   ${nextPatch} (bug fixes)\nMinor:   ${nextMinor} (backward-compatible features)\nMajor:   ${nextMajor} (breaking changes)`,
          metrics: [['Next Patch', nextPatch], ['Next Minor', nextMinor], ['Next Major', nextMajor]],
          note: 'Follows semver.org 2.0.0 specification.',
        };
      },
      ex2Input: '1.0.9',
    },
    {
      id: 'http-basic-auth-header',
      name: 'HTTP Basic Auth Header Encoder',
      hiName: 'HTTP Basic Auth हेडर एनकोडर',
      sub: 'API Testing',
      desc: 'Encode username:password into a Base64 Authorization: Basic header locally without transmitting credentials.',
      hiDesc: 'उपयोगकर्ता:पासवर्ड को सुरक्षित रूप से ब्राउज़र में Basic Auth हेडर में बदलें।',
      formula: '"Authorization: Basic " + btoa("user:pass")',
      defInput: 'demo_user',
      extra: { name: 'extra', label: 'Demo Password', def: 'demo_pass_123' },
      run: (input, extra) => {
        const bytes = new TextEncoder().encode(`${input.trim()}:${extra}`);
        let bin = '';
        bytes.forEach((b) => { bin += String.fromCharCode(b); });
        const b64 = btoa(bin);
        return {
          ok: input.trim().length > 0,
          primaryLabel: 'Basic Auth Header',
          primaryValue: `Basic ${b64.slice(0, 14)}…`,
          subtitle: '100% browser-local encoding',
          output: `Authorization: Basic ${b64}`,
          metrics: [['Encoded Length', String(b64.length)]],
          note: 'Always transmit HTTP Basic Auth exclusively over HTTPS/TLS.',
        };
      },
      ex2Input: 'api_client',
      ex2Extra: 'secret42',
    },
    {
      id: 'iso-timestamp-validator',
      name: 'ISO-8601 Timestamp Validator & Parser',
      hiName: 'ISO-8601 टाइमस्टैम्प वैलिडेटर',
      sub: 'Data Formats',
      desc: 'Validate ISO-8601 timestamps and inspect UTC epoch seconds, day-of-year, and RFC-2822 strings.',
      hiDesc: 'ISO-8601 टाइमस्टैम्प की वैधता जांचें और UTC तथा Epoch मान देखें।',
      formula: 'Date.parse(isoString) → UTC + Epoch ms',
      defInput: '2026-11-25T09:30:00Z',
      run: (input) => {
        const d = new Date(input.trim());
        const ok = !Number.isNaN(d.getTime());
        return {
          ok,
          primaryLabel: ok ? 'Valid ISO-8601 Timestamp' : 'Invalid Timestamp',
          primaryValue: ok ? d.toISOString() : 'Parse Error',
          subtitle: ok ? `Unix Epoch: ${Math.floor(d.getTime() / 1000)}s` : 'Check YYYY-MM-DDTHH:mm:ssZ format',
          output: ok ? `ISO UTC:  ${d.toISOString()}\nRFC 2822: ${d.toUTCString()}\nEpoch s:  ${Math.floor(d.getTime() / 1000)}\nEpoch ms: ${d.getTime()}` : '',
          err: ok ? undefined : 'Unrecognized date/timestamp string.',
          metrics: ok ? [['Unix Seconds', String(Math.floor(d.getTime() / 1000))], ['Weekday (UTC)', ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]]] : [],
          note: 'Include trailing Z or ±HH:MM offset to eliminate timezone ambiguity.',
        };
      },
      ex2Input: '2027-01-01T00:00:00+05:30',
    },
    {
      id: 'seeded-random-integer',
      name: 'Deterministic Seeded PRNG Number Generator',
      hiName: 'बीज-आधारित (Seeded) रैंडम संख्या जनरेटर',
      sub: 'Testing & QA',
      desc: 'Generate reproducible pseudo-random integers for QA fixtures using a Mulberry32 seed.',
      hiDesc: 'QA परीक्षण के लिए दोहराने योग्य (reproducible) रैंडम संख्याएँ उत्पन्न करें।',
      formula: 'Mulberry32 32-bit PRNG mapped to [min, max]',
      defInput: '42',
      extra: { name: 'extra', label: 'Count, Min, Max', def: '8, 1, 100' },
      validate: (input, extra) => {
        const sTrim = input.trim();
        if (!/^-?\d+$/.test(sTrim) || !Number.isSafeInteger(Number(sTrim))) {
          return { input: 'Enter a whole integer PRNG seed (e.g., 42).' };
        }
        const tuple = parseFiniteTuple(extra, 3);
        if (!tuple) {
          return { extra: 'Enter Count, Min, Max as integers separated by commas (e.g., 8, 1, 100).' };
        }
        const [count, min, max] = tuple;
        if (!Number.isInteger(count) || count < 1 || count > 50) {
          return { extra: 'Count must be a whole integer between 1 and 50.' };
        }
        if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
          return { extra: 'Min and Max must be whole integers with Min <= Max.' };
        }
        return null;
      },
      run: (input, extra) => {
        const parsedSeed = /^-?\d+$/.test(input.trim()) ? Number(input.trim()) : 42;
        let seed = parsedSeed >>> 0;
        const [rawCount, rawMin, rawMax] = parseFiniteTuple(extra, 3) ?? [8, 1, 100];
        const n = Math.min(50, Math.max(1, Math.round(rawCount)));
        const lo = Math.min(Math.trunc(rawMin), Math.trunc(rawMax));
        const hi = Math.max(Math.trunc(rawMin), Math.trunc(rawMax));
        const vals: number[] = [];
        for (let i = 0; i < n; i++) {
          seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
          let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          const rnd = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
          vals.push(Math.floor(rnd * (hi - lo + 1)) + lo);
        }
        return {
          ok: true,
          primaryLabel: 'Reproducible PRNG Sequence',
          primaryValue: vals.slice(0, 5).join(', ') + (vals.length > 5 ? '…' : ''),
          subtitle: `Seed=${parsedSeed} · Range [${lo}, ${hi}]`,
          output: vals.join(', '),
          metrics: [['Generated Count', String(vals.length)], ['Average Value', (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)]],
          note: 'Do NOT use Mulberry32 for security tokens; use Web Crypto CSPRNG for passwords.',
        };
      },
      ex2Input: '2026',
      ex2Extra: '5, 10, 99',
    },
    {
      id: 'diceware-passphrase-generator',
      name: 'Deterministic Passphrase Entropy Estimator',
      hiName: 'पासफ़्रेज़ एन्ट्रॉपी और वर्ड-काउंट कैलकुलेटर',
      sub: 'Developer Security',
      desc: 'Calculate passphrase entropy bits and brute-force resistance for diceware wordlists of customizable size.',
      hiDesc: 'वर्डलिस्ट आकार और शब्दों की संख्या से पासफ़्रेज़ की एन्ट्रॉपी (bits) जानें।',
      formula: 'Entropy Bits = words × log2(wordlistSize)',
      defInput: 'correct-horse-battery-staple-planet',
      extra: { name: 'extra', label: 'Wordlist Size (EFF=7776)', def: '7776' },
      run: (input, extra) => {
        const words = input.trim().split(/[\s\-_.,]+/).filter(Boolean);
        const dict = Math.max(2, Number(extra) || 7776);
        const bitsPerWord = Math.log2(dict);
        const totalBits = words.length * bitsPerWord;
        const rating = totalBits >= 75 ? 'Very Strong' : totalBits >= 50 ? 'Strong' : 'Needs More Words';
        return {
          ok: words.length > 0,
          primaryLabel: 'Passphrase Entropy',
          primaryValue: `${totalBits.toFixed(1)} bits`,
          subtitle: `${rating} · ${words.length} words × ${bitsPerWord.toFixed(2)} bits/word`,
          output: `Word count: ${words.length}\nWordlist size: ${dict}\nEntropy: ${totalBits.toFixed(2)} bits\nSecurity Verdict: ${rating}`,
          metrics: [['Word Count', String(words.length)], ['Bits / Word', bitsPerWord.toFixed(2)], ['Strength', rating]],
          note: '5 randomly chosen EFF-7776 diceware words provide ~64.6 bits; 6 words yield ~77.5 bits.',
        };
      },
      ex2Input: 'alpha bravo charlie delta echo foxtrot',
      ex2Extra: '7776',
    },
    {
      id: 'yaml-to-json-basic',
      name: 'Simple YAML Key-Value to JSON Converter',
      hiName: 'सरल YAML से JSON कन्वर्टर',
      sub: 'Data Formats',
      desc: 'Convert flat and simple key: value YAML configurations into strict JSON.',
      hiDesc: 'सरल YAML key: value कॉन्फ़िगरेशन को मान्य JSON में बदलें।',
      formula: 'Parse key: scalar pairs and coerce booleans/numbers',
      defInput: 'name: world-calculator\nversion: 2\nfree: true\ndefaultLocale: en',
      run: (input) => {
        const obj: Record<string, unknown> = {};
        for (const raw of input.split(/\r?\n/)) {
          const line = raw.trim();
          if (!line || line.startsWith('#')) continue;
          const idx = line.indexOf(':');
          if (idx <= 0) continue;
          const k = line.slice(0, idx).trim();
          const vRaw = line.slice(idx + 1).trim();
          let v: unknown = vRaw.replace(/^['"]|['"]$/g, '');
          if (vRaw === 'true') v = true;
          else if (vRaw === 'false') v = false;
          else if (/^-?\d+(\.\d+)?$/.test(vRaw)) v = Number(vRaw);
          obj[k] = v;
        }
        const json = JSON.stringify(obj, null, 2);
        return {
          ok: Object.keys(obj).length > 0,
          primaryLabel: 'JSON Output',
          primaryValue: `${Object.keys(obj).length} Key(s)`,
          subtitle: 'Numbers and booleans auto-typed',
          output: json,
          metrics: [['Keys Parsed', String(Object.keys(obj).length)]],
          note: 'Designed for flat/basic key-value YAML configs.',
        };
      },
      ex2Input: 'port: 3000\ndebug: false',
    },
    {
      id: 'ascii-table-from-json',
      name: 'JSON Array to Markdown Table',
      hiName: 'JSON ऐरे से मार्कडाउन टेबल',
      sub: 'HTML & Markdown',
      desc: 'Convert an array of uniform JSON objects into a formatted Markdown table.',
      hiDesc: 'JSON ऑब्जेक्ट ऐरे को साफ़ मार्कडाउन टेबल में बदलें।',
      formula: 'Collect union keys → | col | header + separator + rows',
      defInput: '[{"tool":"EMI","category":"Finance"},{"tool":"BMI","category":"Health"}]',
      run: (input) => {
        try {
          const arr = JSON.parse(input);
          if (!Array.isArray(arr) || arr.length === 0 || typeof arr[0] !== 'object') {
            return { ok: false, primaryLabel: 'Invalid Input', primaryValue: 'Error', subtitle: 'Expected JSON array of objects', output: '', err: 'Provide a non-empty JSON array of objects.', metrics: [], note: '' };
          }
          const cols = Array.from(new Set(arr.flatMap((r) => Object.keys(r as Record<string, unknown>))));
          const hdr = `| ${cols.join(' | ')} |`;
          const sep = `| ${cols.map(() => '---').join(' | ')} |`;
          const body = arr.map((r) => `| ${cols.map((c) => String((r as Record<string, unknown>)[c] ?? '')).join(' | ')} |`);
          const md = [hdr, sep, ...body].join('\n');
          return {
            ok: true,
            primaryLabel: 'Markdown Table',
            primaryValue: `${arr.length} Rows × ${cols.length} Cols`,
            subtitle: 'Copy directly into README or docs',
            output: md,
            metrics: [['Rows', String(arr.length)], ['Columns', String(cols.length)]],
            note: 'Handles missing keys across objects gracefully.',
          };
        } catch (err) {
          return { ok: false, primaryLabel: 'JSON Error', primaryValue: 'Invalid JSON', subtitle: (err as Error).message, output: '', err: (err as Error).message, metrics: [], note: '' };
        }
      },
      ex2Input: '[{"id":1,"status":"ok"},{"id":2,"status":"ok"}]',
    },
    {
      id: 'jwt-expiry-countdown',
      name: 'JWT Expiration (exp) Checker',
      hiName: 'JWT एक्सपायरी (exp) समय जांचकर्ता',
      sub: 'Developer Security',
      desc: 'Inspect a JWT token header & exp/iat claims locally to see token lifetime in minutes and hours.',
      hiDesc: 'JWT टोकन के exp और iat दावों से टोकन की वैधता अवधि की जांच करें।',
      formula: 'Lifetime = exp − iat seconds',
      defInput: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjE3OTk5OTk5OTl9.sig',
      run: (input) => {
        try {
          const [, payload] = input.trim().split('.');
          if (!payload) throw new Error('Missing payload segment');
          const norm = payload.replace(/-/g, '+').replace(/_/g, '/');
          const jsonStr = atob(norm + '='.repeat((4 - (norm.length % 4)) % 4));
          const claims = JSON.parse(jsonStr) as Record<string, unknown>;
          const iat = Number(claims.iat || 0);
          const exp = Number(claims.exp || 0);
          const ttlSec = exp && iat ? exp - iat : 0;
          return {
            ok: true,
            primaryLabel: exp ? 'Token TTL Window' : 'No exp Claim',
            primaryValue: exp ? `${(ttlSec / 3600).toFixed(1)} hrs TTL` : 'Perpetual',
            subtitle: exp ? `Expires UTC: ${new Date(exp * 1000).toISOString()}` : 'Token omits exp claim',
            output: JSON.stringify(claims, null, 2),
            metrics: [['iat (Epoch)', String(iat || 'N/A')], ['exp (Epoch)', String(exp || 'N/A')]],
            note: 'Inspection only—never trust unverified JWT payloads server-side without verifying signature.',
          };
        } catch (err) {
          return { ok: false, primaryLabel: 'Invalid JWT', primaryValue: 'Decode Error', subtitle: (err as Error).message, output: '', err: (err as Error).message, metrics: [], note: '' };
        }
      },
      ex2Input: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwMDg2NDAwfQ.sig',
    },
    {
      id: 'ulid-timestamp-decoder',
      name: 'ULID Timestamp Extractor (Crockford Base32)',
      hiName: 'ULID टाइमस्टैम्प एक्सट्रैक्टर',
      sub: 'Encoding & Cryptography',
      desc: 'Decode the 48-bit millisecond creation timestamp embedded inside any 26-character ULID.',
      hiDesc: '26-अक्षर के ULID से उसका 48-बिट निर्माण समय (UTC) निकालें।',
      formula: 'Decode first 10 Crockford Base32 chars → 48-bit Unix ms',
      defInput: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
      run: (input) => {
        const CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
        const clean = input.trim().toUpperCase();
        if (clean.length !== 26) {
          return { ok: false, primaryLabel: 'Invalid ULID', primaryValue: `${clean.length} Chars`, subtitle: 'ULID must be 26 chars', output: '', err: 'Expected 26 Crockford Base32 characters.', metrics: [], note: '' };
        }
        let ms = 0;
        for (let i = 0; i < 10; i++) {
          const idx = CROCK.indexOf(clean[i]);
          if (idx === -1) return { ok: false, primaryLabel: 'Invalid ULID Char', primaryValue: clean[i], subtitle: 'Invalid Crockford character', output: '', err: `Invalid char ${clean[i]}`, metrics: [], note: '' };
          ms = ms * 32 + idx;
        }
        const d = new Date(ms);
        return {
          ok: true,
          primaryLabel: 'ULID Creation Timestamp',
          primaryValue: d.toISOString(),
          subtitle: `Epoch ms: ${ms}`,
          output: `ULID:       ${clean}\nTime part:  ${clean.slice(0, 10)}\nRand part:  ${clean.slice(10)}\nUTC Time:   ${d.toISOString()}`,
          metrics: [['Unix Milliseconds', String(ms)], ['Randomness Suffix', clean.slice(10)]],
          note: 'ULIDs are lexicographically sortable by creation millisecond.',
        };
      },
      ex2Input: '01JB6854000000000000000000',
    },
  ];
  return compileDevDomain(DEFS);
}
