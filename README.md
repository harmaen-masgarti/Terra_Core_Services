# Terra Core Technical Services — Company Website

**Live Preview:** https://terra-core-technical-services.vercel.app

Complete, responsive, static company website built strictly around the official **Terra Core Technical Services** logo colour palette (deep navy `#00305E` / `#014B88` and brushed metallic steel `#787A80` / `#C0C2C6` on white `#FFFFFF`).

## Project Structure

```text
website/
├── build.mjs               # Zero-dependency static site builder (src -> dist)
├── serve.mjs               # Local preview server with simulated POST /contact.php
├── package.json            # npm run build | npm run serve | npm start
├── src/
│   ├── site.config.json    # Single source of truth for brand, phone, WhatsApp, email, address & socials
│   ├── partials/           # Shared layout, header/SVG sprite, and footer/lightbox
│   ├── pages/              # index, about, services, projects, contact, thank-you, 404
│   ├── assets/
│   │   ├── css/styles.css  # Brand design system & responsive layouts
│   │   ├── js/             # main.js, projects-data.js (119 projects), projects.js
│   │   └── img/            # Official logo crops, favicons, OG image & optimised WebP photography
│   └── static/             # contact.php, .htaccess, robots.txt, site.webmanifest
└── dist/                   # Ready-to-upload production build
```

## Local Preview & Build

Requires **Node.js 18+** (no `npm install` needed — zero third-party build dependencies).

```powershell
cd website
npm run build   # Builds ./dist from ./src
npm run serve   # Starts local preview server at http://localhost:8080
# or run both in one step:
npm start
```

## Updating Company Details

Edit `src/site.config.json` to update the company name, domain, phone/WhatsApp number, email addresses, office hours, Google Maps query, or social links, then run:

```powershell
npm run build
```

Every HTML page, `sitemap.xml`, `robots.txt`, `site.webmanifest`, `assets/js/config.js`, and `contact.php` updates automatically.

## Deployment (Namecheap / cPanel Shared Hosting)

1. Run `npm run build` inside `website/`.
2. Upload the **contents** of `website/dist/` into `public_html/` on your Namecheap / cPanel host (including the hidden `.htaccess` file for HTTPS redirect, caching headers, and 404 handling).
3. Enable SSL (AutoSSL / Let's Encrypt) in cPanel.
4. Test the enquiry form on `contact.html` — `contact.php` emails submissions to `formRecipient` defined in `src/site.config.json` and redirects to `thank-you.html`.
   - *Note*: If deploying to a static-only host without PHP (such as Netlify, Vercel, or Cloudflare Pages), connect the `.enquiry-form` action to your preferred form endpoint (e.g., Formspree or Netlify Forms); otherwise the built-in client fallback offers a one-click pre-filled WhatsApp submission.
