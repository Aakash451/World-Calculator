# World Calculator — Phase 2 (1,069+ Tools)

A fast, Android mobile-first global calculator and utility platform featuring **1,069 verified tools across 16 categories**, bilingual English/Hindi localization, chunked multi-sitemaps, client-side Canvas/Web Crypto utilities, an authenticated `/admin` management console, and a ₹0 Cloudflare Pages Next.js static-export package.

## Phase 2 Highlights

- **1,069 Verified Tools Across 16 Categories**: Mathematics & Geometry, Finance & Tax, Date & Time, Health & Fitness, Unit Converters, Statistics & Probability, Text Utilities, Developer & Web SEO, Image & Media Utilities, File & Storage Utilities, Engineering & Physics, Chemistry & Thermodynamics, Construction & DIY, Education & Academic, Color & CSS Design, and Everyday / Cooking / Environment.
- **Preserved Phase 1 Engine**: All 30 original Phase 1 tool IDs, slugs, calculations, and the zero-`eval()` recursive-descent math parser (`src/core/mathParser.ts`) remain 100% intact.
- **Browser-Local Privacy**: Client-side HTML5 Canvas image compression/conversion and Web Crypto SHA-256 / CRC32 file hashing execute entirely on your device with zero uploads.
- **Hindi Localization (`hi`) & RTL-Ready Architecture**: 100% UI chrome translation, 1,069/1,069 localized tool titles & summaries, strict `hreflang="hi"` emission only on localized pages, and RTL metadata scaffolding.
- **15 Information, Support & Legal Pages + HTML Sitemap**: `/about`, `/contact`, `/customer-care`, `/privacy`, `/terms`, `/disclaimer`, `/cookies`, `/accessibility`, `/faq`, `/sitemap`, `/suggest-tool`, `/report-problem`, `/how-to-use`, `/features`, `/why-choose-us`.
- **Report Submission & Authenticated Admin Console (`/admin`)**: Rate-limited `/api/report` persistence (`.data/wc-reports.json`) with optional SMTP relay and direct `mailto:aakashsuryavanshi860@gmail.com` fallback, plus scrypt/HMAC-Bearer-protected `/admin` CRUD, custom safe-parser expression tool creation, and multi-sitemap regeneration.

## Useful Commands

```bash
npm run dev               # Start Express + Vite dev server on port 3000
npm run start             # Start production Express server on port 3000
npm run build             # Build Vite production bundle
npm run lint              # Run TypeScript type check (tsc --noEmit)
npm test                  # Run full Vitest suite
npm run validate:registry # Validate all 1,069 tools, references, and worked examples
npm run generate:seo      # Regenerate robots.txt, multi-sitemaps, and CSV/JSON inventories
npm run package:zip       # Build Next.js static export (export-nextjs/) + public/world-calculator-phase2.zip
```

## Documentation Index

- `docs/ARCHITECTURE_AND_STATIC_EXPORT.md` — System architecture, Express preview vs. Cloudflare Pages static-export limitations, and scaling guide.
- `docs/ANDROID_GITHUB_UPLOAD.md` — Android phone workflow to upload to GitHub and deploy free (`₹0`) on Cloudflare Pages.
- `docs/PHASE1_COMPLETION_REPORT.md` — Historical Phase 1 record.
- `docs/PHASE2_COMPLETION_REPORT.md` — Phase 2 tool counts, verification summary, and production readiness checklist.
- `docs/tool-inventory.csv` & `docs/tool-inventory.json` — Complete machine-readable inventory of all 1,069 tools.
