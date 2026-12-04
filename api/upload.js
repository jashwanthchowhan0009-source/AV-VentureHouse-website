// Issues short-lived upload tokens so the browser can send a pitch deck straight to Vercel Blob.
// Needs BLOB_READ_WRITE_TOKEN (added automatically when the Blob store is connected to the project).
import { handleUpload } from '@vercel/blob/client';

const MAX_BYTES = 25 * 1024 * 1024;
const TYPES = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.apple.keynote',
  'application/x-iwork-keynote-sffkey',
  'application/octet-stream',
];

export default async function handler(req, res) {
  // allow the site to be hosted on another domain (e.g. Hostinger) and still upload decks here
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^decks\/[a-z0-9-]{1,90}\.(pdf|ppt|pptx|key)$/.test(pathname)) throw new Error('Only pitch decks (PDF, PPT, PPTX, Keynote) can be uploaded.');
        return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true };
      },
    });
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Upload failed' });
  }
}
