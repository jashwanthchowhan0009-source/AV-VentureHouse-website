// ─────────────────────────────────────────────────────────────
//  A&V Venture House — edit this file to update contact details and links.
//  Empty values are hidden on the site (or show "Sharing soon").
// ─────────────────────────────────────────────────────────────

export const contact = {
  email: '',     // e.g. 'hello@avventurehouse.com'
  phone: '+91 96666 06975',
  whatsapp: '',  // e.g. 'https://wa.me/919876543210'
  address: '825 Premier Colony Ground, Lodha Signet 1, Kalyan, Thane, Maharashtra, India – 421204',
  hours: 'Mon – Sat · 10 AM – 7 PM IST',
};

export const socials = {
  instagram: 'https://www.instagram.com/avventurehouse/',
  linkedin: 'https://www.linkedin.com/company/145560164/',
  youtube: '',
  x: 'https://x.com/AVventurehouse',
};

export const company = 'A&V Venture House Pvt. Ltd.';
export const tfmUrl = 'https://thefoundermafia.com';

// Pitches, contact messages and TFM memberships all land in the same Google Sheet as
// thefoundermafia.com (backend: TFMpodcasting/backend/apps-script.gs).
// Pitches go to the "Guest pitches" tab with stage "A&V · Pitch Us"; contact messages with stage "A&V · Contact".
// Memberships go to "Seat bookings" and are paid with Razorpay through the same backend.
export const sheet = {
  endpoint: 'https://script.google.com/macros/s/AKfycbygL9iljUvXrUfY-F9o8Pf0MDRqX66mnPdTqQgSqCdcSrW7AZUYcLc_uE56tBk_RbpaAw/exec',
};

// TFM Community membership + Ideathon (same as thefoundermafia.com/enter)
export const membership = {
  price: 999,
  event: 'TFM Community membership + Ideathon',
  date: 'To be announced',
  venue: 'To be announced',
};

// Pitch decks are uploaded to Vercel Blob through /api/upload, then the link is saved with the pitch.
export const deck = {
  // Upload route lives on the Vercel deployment, so the site can be hosted anywhere (Vercel, Hostinger…)
  uploadApi: 'https://av-venture.vercel.app/api/upload',
  maxMB: 25,
  types: ['.pdf', '.ppt', '.pptx', '.key'],
};
