# Part 3 — Google Indexing, Legal Pages, Cloudflare Deployment & Owner Backup Guide

## 1. Comprehensive Legal & Governance Pages (11 Routes)
All legal pages are accessible in both English (`/...`) and Hindi (`/hi/...`), listed in the HTML sitemap (`/sitemap`), included in XML sitemaps, and linked in the footer:
- `/privacy` — Privacy Policy (client-local execution, `localStorage` disclosures, voluntary inbox deletion)
- `/terms` — Terms of Use (`₹0` license, prohibited abuse, `[Owner Jurisdiction]` placeholders)
- `/disclaimer` — Financial, Engineering, Health & Currency Formatting Disclaimers
- `/cookies` — Cookie & Local Storage Policy (zero ad trackers; volatile token handling)
- `/accessibility` — WCAG 2.1 AA Accessibility Statement (`44px` touch targets, RTL support, `aakashsuryavanshi860@gmail.com`)
- `/copyright-dmca` — Copyright, User-Owned Media Boundary, and DMCA Takedown Contact
- `/acceptable-use` — Acceptable Use Policy (strictly zero DRM circumvention or scraping)
- `/security-policy` — Defense-in-Depth Architecture & Responsible Vulnerability Disclosure
- `/tool-guidelines` — Browser Memory Caps (`25 MiB` media / `50 MiB` Web Crypto hash) & Provenance Rules
- `/content-removal` — Content, Translation & Feedback Removal Request Process
- `/disclosures` — Zero-Cost Model, Deterministic Local Utilities, Translation Fallback & Currency Disclosures

> **Owner Action Required Before Commercial Launch**: Replace `[Owner Name / Legal Entity, Registered Address & Jurisdiction]` placeholders inside `src/pages/StaticPages.tsx` with your legal entity name and jurisdiction. Contact email `aakashsuryavanshi860@gmail.com` is configured consistently across forms and policy pages.

## 2. Google Search Console & Indexing Readiness
1. **Crawlable Static Architecture (`export-nextjs/out/`)**:
   - Every tool (`1,123` EN + `1,123` HI), every category (`16` EN + `16` HI), and all `23` static/legal routes (`EN` + `HI`) are pre-rendered as static HTML files with self-referencing `<link rel="canonical">`, `hreflang="en"` / `hreflang="hi"` / `hreflang="x-default"` alternates, and Schema.org JSON-LD (`WebApplication`, `BreadcrumbList`, `FAQPage`).
   - `/admin` and `/api/` are explicitly disallowed in `public/robots.txt` and excluded from sitemaps.
2. **XML Sitemap Structure (`public/`)**:
   - `sitemap-index.xml` indexes `sitemap-static.xml`, `sitemap-categories.xml`, and 3 chunked tool sitemaps (`sitemap-tools-1.xml`, `sitemap-tools-2.xml`, `sitemap-tools-3.xml`, `<= 500` URLs per file).
3. **Submitting to Google Search Console (`₹0`)**:
   - Set `NEXT_PUBLIC_SITE_URL="https://your-custom-domain.com"` before running `npm run build` inside `export-nextjs/`.
   - Deploy `export-nextjs/out/` to **Cloudflare Pages** (`wrangler.toml` included).
   - Verify domain ownership via DNS TXT record in Google Search Console, then submit `https://your-custom-domain.com/sitemap-index.xml`.
   - Use **URL Inspection** on representative pages (`/`, `/calculators`, `/tools/emi-calculator`, `/tools/pdf-merger-organizer`, `/hi/tools/emi-calculator`, `/privacy`) to confirm live fetch + canonicals. (Note: indexing depends on Google crawl schedules and site authority; technical signals cannot force instant ranking.)

## 3. Owner Backup & Recovery Workflow
1. **Live Server Backups**:
   - Sign in at `/admin` -> **Overview, SEO & Backups** tab -> click **Download Full JSON Backup** (`GET /api/admin/backup`).
   - Stores tool overrides, custom tools, category overrides, site SEO/currency/language defaults, translation overrides, problem reports, and audit logs.
   - Restore safely anytime via **Restore from JSON Backup** (`POST /api/admin/backup/restore`), which strips prototype-pollution keys and validates every field.
2. **Account Recovery**:
   - Save your **8 single-use recovery codes** shown once upon initial Owner setup (or regenerated in the **MFA & Audit Logs** tab) in a secure offline password manager.
   - If you forget your Owner passcode or lose your authenticator phone, use the **Recovery Code Password Reset** form directly on `/admin` (`POST /api/admin/password/reset`).
