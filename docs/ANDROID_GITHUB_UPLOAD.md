# Android Phone to GitHub & Cloudflare Pages Deployment Guide (₹0 Budget)

This workflow lets you maintain and deploy World Calculator directly from an Android mobile device at ₹0 monthly cost.

## Option A: Deploy Directly via Cloudflare Pages + GitHub (Recommended)

1. Download the ready-to-deploy Next.js static export package from `/about` or `/world-calculator-phase2.zip` (`export-nextjs/` inside the repository).
2. Extract the archive on your Android phone (using ZArchiver or Files by Google) or push the repository from Termux / GitHub Mobile.
3. Verify `.data/`, `node_modules/`, and `.env` secrets are excluded (already listed in `.gitignore`).
4. In GitHub, create or update your repository and upload/commit the project files.
5. Sign in to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
6. Configure build settings for `export-nextjs/`:
   - **Framework preset**: `Next.js (Static HTML Export)`
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
   - **Environment variables (optional)**: `NEXT_PUBLIC_SITE_URL=https://your-domain.pages.dev`
7. Deploy. Cloudflare serves all 1,069+ static tool pages, sitemaps (`sitemap-index.xml`), and client utilities globally on its free tier (`₹0`).

## Option B: Full-Stack Node Runtime (For Dynamic `/admin` & `/api/report`)

If you want server-side `/admin` overrides and `.data/wc-reports.json` persistence online:
1. Deploy the root project on any Node.js host running `npm run build && npm run start` on port `3000`.
2. Set `ADMIN_PASSCODE` in host secrets (never commit real passcodes to Git).
3. Optionally configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_TO=aakashsuryavanshi860@gmail.com` for outbound email forwarding.
