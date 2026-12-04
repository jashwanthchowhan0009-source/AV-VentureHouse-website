# A&V Venture House — website

Static site (no build step) + one Vercel serverless route for pitch-deck uploads.

| Page | File |
|---|---|
| Home | `index.html` |
| About Us | `about.html` |
| Contact | `contact.html` |
| Pitch Us | `pitch.html` — deck upload + TFM Community membership (₹999, Razorpay) |

Palette from the logo: Navy `#192C3A` · Orange `#F9A843` · Cream `#F7F0E4`. Fonts: Anton + Outfit (self-hosted, SIL OFL).

## Edit content

- **`js/config.js`** — email, phone, WhatsApp, office address, social links, membership price/date/venue. Empty values are hidden on the site.
- Page copy lives in the HTML files.

## Where submissions go

All forms post to the same Google Apps Script as thefoundermafia.com (`TFMpodcasting/backend/apps-script.gs`), so everything lands in one Google Sheet:

- **Pitch Us → deck**: the deck is uploaded to Vercel Blob (`/api/upload`), then a row goes to **Guest pitches** with stage `A&V · Pitch Us` and the deck link.
- **Contact**: a row in **Guest pitches** with stage `A&V · Contact · <subject>`.
- **TFM membership**: a row in **Seat bookings**, paid via Razorpay through the same backend.

## Files

```
css/site.css      all styles
js/site.js        preloader, nav, scroll effects, pull cord, sliders
js/forms.js       pitch upload, contact form, membership + Razorpay
js/config.js      the details you edit
api/upload.js     issues upload tokens for Vercel Blob (needs BLOB_READ_WRITE_TOKEN)
vendor/           Lenis smooth scroll (MIT), Vercel Blob browser client (Apache-2.0)
```

## Run locally

```bash
python3 -m http.server 8000   # pages work; deck upload needs Vercel (`vercel dev`)
```

## Deploy

Vercel, framework preset **Other**, no build command. Connect a Blob store to the project so `BLOB_READ_WRITE_TOKEN` is set.
