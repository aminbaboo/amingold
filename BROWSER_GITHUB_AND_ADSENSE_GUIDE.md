# AMIN GOLD Pro — Browser-Only GitHub, Cloudflare D1 & AdSense Setup Guide

## 1. Upload to GitHub in Your Browser (No Laptop Needed)
1. Sign in to **GitHub.com** and create a new repository (for example, `amin-gold-pro`).
2. Upload or create these files in your repository:
   - `package.json`
   - `wrangler.jsonc`
   - `schema.sql`
   - `src/index.ts`
   - `public/index.html`
   - `public/ads.txt`
   - `public/robots.txt`
   - `public/sitemap.xml`
   - `public/images/README.txt`

## 2. Connect GitHub to Cloudflare Workers + D1
1. In the **Cloudflare Dashboard**, create a **D1 SQL Database** named `amin-gold-db`, open its **Console** tab, and run `schema.sql`.
2. Copy your D1 `database_id` into `wrangler.jsonc` and commit that change on GitHub.
3. Go to **Workers & Pages -> Create application**, connect your GitHub repository, and deploy.
4. Under your Worker's **Settings -> Variables & Secrets**, add `ADMIN_PIN` (secret) so only you can update rates or add products.

## 3. Uploading Jewellery Photos
- **Option A (Cloudflare R2):** Create an R2 bucket, upload your `.jpg`/`.png` jewellery photos, enable public access, and paste each photo's URL into the **Image URL** box in the Admin form.
- **Option B (GitHub `/public/images`):** Upload photos into `public/images/` in GitHub and reference them as `/images/your-photo.jpg`.

## 4. Preparing for Google AdSense Approval
- Publish original, helpful pages and guides with clear navigation and visible **About**, **Contact**, and **Privacy Policy** sections linked in the header/footer.
- Ensure your site is live over HTTPS, accessible to crawlers, and on a custom domain or eligible setup you control.
- Once approved in AdSense, replace `pub-0000000000000000` in `public/ads.txt` and uncomment the AdSense script in `public/index.html` with your publisher ID (`ca-pub-...`).
