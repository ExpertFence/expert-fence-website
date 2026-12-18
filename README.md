# Expert Fence Website

Static, multi-page marketing site for Expert Fence — plain HTML/CSS/JS, no build step required to serve.

## Pages

| File | Purpose |
|---|---|
| `index.html` / `expert-fence-mockup.html` | Home |
| `expert-fence-about.html` | About / company story / credentials |
| `expert-fence-residential.html` | Residential services + estimate form |
| `expert-fence-commercial.html` | Commercial services + bid request form |
| `expert-fence-gallery.html` | Filterable project gallery |
| `expert-fence-booking.html` | Site-visit scheduler |
| `expert-fence-materials.html` | Materials / online store |
| `expert-fence-legal.html` | Privacy, terms, licensing disclosures |

Images live in `assets/img/` (JPEG/WebP pairs with lazy-loading, generated from source photography).

## Marketing tags

Meta Pixel, Google Analytics 4 / Google Ads and the LinkedIn Insight Tag are loaded by
`assets/js/ef-analytics.js`. Paste each ID into the `TAGS` block at the top of that file; a blank ID
keeps that tag off. Form submissions fire `Lead` / `generate_lead`; phone and email clicks fire `Contact`.

Every page carries Open Graph and Twitter Card tags with `assets/img/og-share.jpg` (1200×630) as the
share image, so links preview correctly on Facebook, Instagram, LinkedIn and X.

## Forms

Every lead form posts to `/api/contact` (`api/contact.mjs`, a Vercel Function), which emails the submission
to expertfence@expertfence.com through Resend from website@notify.expertfence.com. It needs the`n`RESEND_API_KEY` environment variable in Vercel. Booking-page photos are sent as attachments. Material quote requests (Expert Fence Supply page) and online store orders ("NEW MATERIALS ORDER") go to sales@expertfence.com instead. The customer gets a copy of their submission (Spanish for /es/ pages).

## Build tooling

`build/` contains the Python scripts used to generate these pages (Pillow-based image processing, HTML templating). They read from source photography that isn't part of this repo, so they're kept for reference/history rather than being directly re-runnable as-is.

## Local development

No build step — open any `expert-fence-*.html` file directly in a browser, or serve the directory:

```bash
npx serve .
```

## Supply reviews

Customer reviews on Expert Fence Supply (`api/reviews.mjs`) go live as soon as the customer posts them
(reviews the spam check flags wait for approval). Manage them at `/expert-fence-supply.html/admin`
(sign-in link emailed to an admin address): hide, delete or reply as "Expert Fence ★".

## Supply delivery tracking

Private page at `/expert-fence-supply.html/tracking` (`supply-tracking.html` + `api/deliveries.mjs`, not linked
or indexed). Sign-in uses one shared username and password set in Vercel environment variables
`DELIVERY_USER` and `DELIVERY_PASS` (never in this repo). The office saves a delivery under its invoice number and
ticks "Authorize"; customers then track it by invoice number. When the truck leaves, paste the MyGeotab
asset-location sharing link into the delivery and the customer gets a "See truck live" button. Stored in the same
Upstash Redis as the lead tracker (`delivery:<invoice>`, sorted set `deliveries`).
