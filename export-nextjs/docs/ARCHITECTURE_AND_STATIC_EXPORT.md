# World Calculator — Phase 2 Architecture & Static-Export Guide

## 1. Dual-Target Architecture

World Calculator cleanly separates pure client-side calculation modules (`src/core/*`) from runtime UI and server routes:

- **Central Tool Registry (`src/core/registry.ts` + `src/core/phase2/*`)**: Drives 1,069 tools across 16 categories with deterministic validation (`validateRegistry`), worked examples, related-tool linking, and search ranking.
- **Safe Expression Parser (`src/core/mathParser.ts`)**: Evaluates arithmetic, trigonometry (DEG/RAD), powers, roots, factorials, and custom Admin two-variable expressions (`createCustomExpressionTool`) via recursive-descent parsing without `eval()` or `new Function()`.
- **Multi-Sitemap SEO (`src/core/seo.ts` & `scripts/generate-seo-and-inventory.ts`)**:
  - `public/sitemap-index.xml` indexes `sitemap-static.xml`, `sitemap-categories.xml`, and chunked `sitemap-tools-*.xml` (`<= 500` URLs per chunk).
  - `public/robots.txt` explicitly blocks `/admin` and `/api/` from search engine indexing, while `/admin` emits `<meta name="robots" content="noindex, nofollow" />`.

## 2. Node/Express Preview vs. Cloudflare Pages Static Export (`₹0`)

| Feature | Node/Express Full-Stack (`server.ts`) | Cloudflare Pages Static Export (`export-nextjs/` / `dist/`) |
| :--- | :--- | :--- |
| All 1,069 Calculators & Converters | 100% Client-Side | 100% Client-Side |
| Canvas Image Compressor & Web Crypto File Hasher | 100% Client-Side | 100% Client-Side |
| Hindi Localization & Dark/Light Mode | `localStorage` (`wc-locale`, `wc-theme`) | `localStorage` (`wc-locale`, `wc-theme`) |
| Contact / Problem Reports (`/api/report`) | Saved to `.data/wc-reports.json` + optional SMTP (`587 STARTTLS` / `465 TLS`) | Shows `mailto:aakashsuryavanshi860@gmail.com` fallback |
| Admin Console (`/admin`) | Scrypt login + server-only `ADMIN_SETUP_TOKEN` / one-time console token + rate-limited setup/login + HMAC Bearer in memory + `.data/tool-overrides.json` | Displays Static-Export Limitation notice cleanly (no write API at edge) |

### How to Apply Admin Edits Permanently on Static Exports

When hosting on pure ₹0 Cloudflare Pages (`output: 'export'`):
1. Edit or add tools in `src/core/` (or export custom definitions) and commit to Git.
2. Run `npm run build` (which validates the registry, regenerates multi-sitemaps, and builds static HTML/JS).
3. Push to GitHub so Cloudflare Pages automatically redeploys globally at zero cost.
