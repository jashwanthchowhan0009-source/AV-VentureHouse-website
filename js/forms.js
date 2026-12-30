// A&V Venture House — Pitch Us (deck upload), Contact, and TFM Community membership (₹999 via Razorpay)
import { sheet, membership, deck } from './config.js?v=9';
import { esc } from './site.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const safeUrl = (u) => (/^https:\/\//.test(String(u || '')) ? u : '');
const firstName = (n) => String(n || '').trim().split(/\s+/)[0];
const priceText = () => `₹${Number(membership.price || 0).toLocaleString('en-IN')}`;
const tick = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/* ── The sheet (same Apps Script backend as thefoundermafia.com) ── */
async function sendToSheet(payload, route = '') {
  const endpoint = safeUrl(sheet.endpoint);
  if (!endpoint) return { ok: false, offline: true };
  if (route) payload = { ...payload, action: route };
  let res;
  try {
    // text/plain keeps it a "simple" request — no CORS preflight, which Apps Script can't answer
    res = await fetch(endpoint, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
  } catch (err) { const e = new TypeError('Couldn’t reach us.'); e.detail = `network: ${err.message}`; throw e; }
  const text = await res.text();
  try { return JSON.parse(text); } catch {
    const e = new Error('Unexpected answer from the server.'); e.detail = `HTTP ${res.status}`; throw e;
  }
}

function validate(form) {
  let bad = null;
  for (const f of form.elements) {
    if (!f.name || f.closest('.hp') || f.type === 'file') continue;
    const ok = f.checkValidity() && (!f.required || f.value.trim() !== '');
    f.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (!ok && !bad) bad = f;
  }
  return bad;
}

function busy(btn, on) { btn.disabled = on; btn.classList.toggle('is-busy', on); }
function say(status, msg, err = false) { status.textContent = msg; status.classList.toggle('err', err); }
function remember(key, form, fields) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved) for (const k of fields) if (saved[k] && form.elements[k] && !form.elements[k].value) form.elements[k].value = saved[k];
  } catch {}
  return (d) => { try { localStorage.setItem(key, JSON.stringify(Object.fromEntries(fields.map((k) => [k, d[k] || ''])))); } catch {} };
}

/* ───────────────────────── Pitch Us: name, email, startup, deck ───────────────────────── */
const pitchForm = $('#pitchForm');
if (pitchForm) {
  const status = $('.form-status', pitchForm);
  const btn = $('button[type="submit"]', pitchForm);
  const drop = $('.drop', pitchForm);
  const input = $('input[type="file"]', pitchForm);
  const label = $('[data-file]', drop);
  const bar = $('.progress', pitchForm);
  const save = remember('av-pitch', pitchForm, ['name', 'email', 'startup']);
  const maxBytes = deck.maxMB * 1024 * 1024;
  const okExt = (f) => deck.types.includes('.' + (f.name.split('.').pop() || '').toLowerCase());
  const human = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  const showFile = () => {
    const f = input.files[0];
    drop.classList.toggle('has-file', !!f);
    drop.removeAttribute('aria-invalid');
    label.textContent = f ? `${f.name} · ${human(f.size)}` : 'Drop your pitch deck here, or tap to choose';
  };
  input.addEventListener('change', showFile);
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer?.files?.length) { input.files = e.dataTransfer.files; showFile(); } });

  pitchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = validate(pitchForm);
    const file = input.files[0];
    if (bad) { say(status, 'Fill in your name, a valid email and your startup name.', true); bad.focus(); return; }
    if (!file) { drop.setAttribute('aria-invalid', 'true'); say(status, 'Attach your pitch deck (PDF, PPT, PPTX or Keynote).', true); return; }
    if (!okExt(file)) { drop.setAttribute('aria-invalid', 'true'); say(status, 'That file type won’t open for us — send a PDF, PPT, PPTX or Keynote file.', true); return; }
    if (file.size > maxBytes) { drop.setAttribute('aria-invalid', 'true'); say(status, `Your deck is ${human(file.size)}. Keep it under ${deck.maxMB} MB — a PDF export usually does it.`, true); return; }
    const d = Object.fromEntries(new FormData(pitchForm));
    if (d.website) return; // spam trap
    save(d);
    busy(btn, true);
    say(status, 'Uploading your deck…');
    bar.classList.add('on');
    try {
      const { upload } = await import('../vendor/blob-client.js');
      const ext = file.name.split('.').pop().toLowerCase();
      const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'startup';
      const blob = await upload(`decks/${slug(d.startup)}-${slug(d.name)}.${ext}`, file, {
        access: 'public',
        handleUploadUrl: deck.uploadApi || '/api/upload',
        clientPayload: JSON.stringify({ startup: d.startup, email: d.email }),
        onUploadProgress: ({ percentage }) => { $('i', bar).style.width = `${percentage}%`; },
      });
      say(status, 'Deck uploaded. Saving your pitch…');
      const r = await sendToSheet({
        type: 'pitch', name: d.name, email: d.email, company: d.startup, stage: 'A&V · Pitch Us',
        story: `Pitch deck: ${blob.url}\nFile: ${file.name} (${human(file.size)})\nSent from A&V Venture House → Pitch Us`,
        page: location.pathname,
      });
      if (!r.ok) throw new Error(r.error || 'Could not save your pitch.');
      const card = pitchForm.parentElement;
      pitchForm.hidden = true;
      const done = document.createElement('div');
      done.className = 'done-card';
      done.innerHTML = `<div class="seal">${tick}</div>
        <p class="label no-line">Pitch received</p>
        <h3>We’ve got it, ${esc(firstName(d.name))}.</h3>
        <p>Your deck for <b>${esc(d.startup)}</b> is with the A&amp;V team. Pitch ID <code>${esc(r.id)}</code>.<br>We read every deck and reply on <b>${esc(d.email)}</b>.</p>
        <p class="fine">While you wait — join the TFM community below and you’re in the Ideathon too.</p>
        <div class="form-foot" style="justify-content:center"><a class="btn orange" href="#join">Join TFM · ${priceText()} <span class="arr">→</span></a><button class="linkish" type="button" data-again>Send another pitch</button></div>`;
      card.append(done);
      $('[data-again]', done).onclick = () => { done.remove(); pitchForm.reset(); showFile(); pitchForm.hidden = false; busy(btn, false); say(status, ''); bar.classList.remove('on'); $('i', bar).style.width = '0'; };
      done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    } catch (err) {
      console.warn('[av] pitch', err);
      const m = String(err?.message || '');
      say(status, /^Please/.test(m) ? m : /type|size|large/i.test(m) ? m : 'Couldn’t send your pitch right now. Check your connection and try again.', true);
      busy(btn, false);
      bar.classList.remove('on');
    }
  });
}

/* ───────────────────────── Contact ───────────────────────── */
const contactForm = $('#contactForm');
if (contactForm) {
  const status = $('.form-status', contactForm);
  const btn = $('button[type="submit"]', contactForm);
  const save = remember('av-contact', contactForm, ['name', 'email', 'phone', 'company']);
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = validate(contactForm);
    if (bad) { say(status, 'Fill in your name, a valid email and your message.', true); bad.focus(); return; }
    const d = Object.fromEntries(new FormData(contactForm));
    if (d.website) return;
    save(d);
    busy(btn, true); say(status, 'Sending…');
    try {
      const r = await sendToSheet({
        type: 'pitch', name: d.name, email: d.email, company: d.company || '', stage: `A&V · Contact · ${d.subject}`,
        story: `Subject: ${d.subject}\nPhone: ${d.phone || '—'}\n\n${d.message}`, page: location.pathname,
      });
      if (!r.ok) throw new Error(r.error || 'Could not send');
      contactForm.hidden = true;
      const done = document.createElement('div');
      done.className = 'done-card';
      done.innerHTML = `<div class="seal">${tick}</div><p class="label no-line">Message sent</p><h3>Thanks, ${esc(firstName(d.name))}.</h3><p>We’ll get back to you on <b>${esc(d.email)}</b>. Reference <code>${esc(r.id)}</code>.</p>`;
      contactForm.parentElement.append(done);
    } catch (err) {
      console.warn('[av] contact', err);
      say(status, String(err.message).startsWith('Please') ? err.message : 'Couldn’t send right now. Check your connection and try again.', true);
      busy(btn, false);
    }
  });
}

/* ───────────────────────── TFM Community membership (same flow as thefoundermafia.com/enter) ───────────────────────── */
function normalizeMobile(v) {
  let digits = String(v || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.length >= 8 && digits.length <= 15 ? digits : '';
}
const isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && innerWidth < 900);
const forgetSeat = () => { try { localStorage.removeItem('av-seat'); } catch {} };

const card = $('#bookingCard');
if (card) {
  $$('[data-price]').forEach((el) => { el.textContent = Number(membership.price).toLocaleString('en-IN'); });
  const form = $('#bookForm', card);
  const status = $('.form-status', form);
  const btn = $('button[type="submit"]', form);
  const save = remember('av-member', form, ['name', 'age', 'mobile', 'email', 'startup']);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = validate(form);
    if (bad) { say(status, 'Fill in your name, age, email and a valid mobile number.', true); bad.focus(); return; }
    const d = Object.fromEntries(new FormData(form));
    d.mobile = normalizeMobile(d.mobile);
    if (!d.mobile) { say(status, 'Enter a valid mobile number.', true); form.elements.mobile.focus(); return; }
    save(d);
    busy(btn, true); say(status, 'Holding your place…');
    try {
      const r = await sendToSheet({ type: 'booking', ...d, page: location.pathname });
      if (r.offline) { say(status, 'Registration opens in a few days.'); busy(btn, false); return; }
      if (!r.ok) throw new Error(r.error || 'Could not save');
      const done = $('.booked', card);
      $$('[data-out="name"]', done).forEach((el) => { el.textContent = firstName(d.name); });
      $$('[data-out="id"]', done).forEach((el) => { el.textContent = r.id; });
      form.hidden = true; done.hidden = false;
      try { localStorage.setItem('av-seat', JSON.stringify({ id: r.id, name: firstName(d.name) })); } catch {}
      seatState('held');
      startPayment(r.id);
    } catch (err) {
      console.warn('[av] membership', err);
      say(status, String(err.message || '').startsWith('Please') ? err.message : 'Couldn’t reach the registration desk. Check your connection and try again.', true);
      busy(btn, false);
    }
  });
  resumeSeat();
}

let checkoutLoading = null;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  checkoutLoading ??= new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'https://checkout.razorpay.com/v1/checkout.js'; tag.async = true;
    tag.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('checkout missing')));
    tag.onerror = () => { checkoutLoading = null; tag.remove(); reject(new Error('checkout blocked')); };
    document.head.append(tag);
  });
  return checkoutLoading;
}

function seatState(state, info = {}) {
  const done = $('.booked', card);
  const name = $('[data-out="name"]', done)?.textContent || '';
  const paid = state === 'paid';
  done.dataset.state = state;
  $$('.booked-steps li', done).forEach((li, i) => { li.classList.toggle('is-done', i === 0 || paid); li.classList.toggle('is-now', (i === 1 && !paid) || (i === 2 && paid)); });
  $$('.book-steps li', card).forEach((li, i) => { li.classList.toggle('is-done', i === 0 || (paid && i === 1)); li.classList.toggle('is-now', paid ? i === 2 : i === 1); });
  $('[data-out="state"]', done).textContent = paid ? 'Membership confirmed' : 'Place held';
  $('[data-out="headline"]', done).innerHTML = paid ? `Your membership is confirmed, <span data-out="name">${esc(name)}</span>.` : `You’re on the list, <span data-out="name">${esc(name)}</span>.`;
  const button = (text, isBusy = false) => `<button class="btn orange${isBusy ? ' is-busy' : ''}" type="button" data-pay ${isBusy ? 'disabled' : ''}>${text} <span class="arr">→</span></button>`;
  const msg = {
    held: ['Opening secure payment…', button('Opening payment…', true)],
    opening: ['Opening secure payment…', button('Opening payment…', true)],
    open: ['Finish the payment in the Razorpay window.', button('Payment window open…', true)],
    verifying: ['Confirming your payment…', button('Confirming…', true)],
    dismissed: ['Payment not completed. Your place is still held — pay to confirm your membership.', button(`Pay ${priceText()} to confirm`)],
    failed: [info.message || 'The payment didn’t go through. Try again, or pick another method.', button(`Try again · ${priceText()}`)],
    blocked: ['The payment window couldn’t load. Turn off any ad-blocker for this site and try again.', button(`Pay ${priceText()} to confirm`)],
    error: [info.message || 'We couldn’t start the payment. Please try again.', button(`Pay ${priceText()} to confirm`)],
    pending: [info.message || 'We couldn’t confirm the payment yet. If money was deducted, it’s recorded automatically within 10 minutes — keep your membership ID.', button('Check again')],
    paid: [`Paid ${priceText()}${info.paymentId ? ` · Payment ID ${esc(info.paymentId)}` : ''}`, ''],
  }[state];
  const payState = $('#payState', done);
  payState.textContent = msg[0];
  if (info.detail) { const s = document.createElement('small'); s.className = 'err-detail'; s.textContent = `Details: ${info.detail}`; payState.append(s); }
  $('#payRow', done).innerHTML = msg[1];
  if (paid) $('#confirmState', done).textContent = 'We’ll email the date and venue to every confirmed member.';
}

async function startPayment(bookingId) {
  const done = $('.booked', card);
  done.onclick = (e) => { if (e.target.closest('[data-pay]')) startPayment(bookingId); };
  seatState('opening');
  try {
    const [Razorpay, order] = await Promise.all([loadCheckout().catch(() => null), sendToSheet({ booking_id: bookingId }, 'create-order')]);
    if (order.paid) { seatState('paid'); showTicket({ id: bookingId, name: $('[data-out="name"]', done)?.textContent }); forgetSeat(); return; }
    if (!order.ok) { const e = new Error(order.error || 'Could not start the payment.'); e.detail = `server: ${order.error || ''}`; throw e; }
    if (!Razorpay) { seatState('blocked'); return; }
    const rzp = new Razorpay({
      key: order.key_id, amount: order.amount, currency: order.currency, order_id: order.order_id,
      name: 'The Founder Mafia',
      description: `TFM Community membership · ${bookingId}`,
      image: new URL('/img/tfm-badge-red.png', location.href).href,
      prefill: order.prefill, notes: { booking_id: bookingId, source: 'A&V Venture House · Pitch Us' },
      theme: { color: '#93032e' },
      retry: { enabled: true },
      hidden: { contact: true, email: true }, readonly: { contact: true, email: true },
      config: {
        display: isPhone()
          ? { blocks: { apps: { name: 'Pay with your UPI app', instruments: [{ method: 'upi', flows: ['intent'] }] }, qr: { name: 'Or scan the UPI QR', instruments: [{ method: 'upi', flows: ['qr'] }] } }, sequence: ['block.apps', 'block.qr'], preferences: { show_default_blocks: false } }
          : { blocks: { qr: { name: 'Scan & pay with any UPI app', instruments: [{ method: 'upi', flows: ['qr'] }] } }, sequence: ['block.qr'], preferences: { show_default_blocks: false } },
      },
      modal: { confirm_close: true, ondismiss: () => { if (done.dataset.state === 'open') seatState('dismissed'); } },
      handler: async (resp) => {
        seatState('verifying');
        try {
          const v = await sendToSheet({ booking_id: bookingId, ...resp }, 'verify-payment');
          if (v.ok) {
            seatState('paid', { paymentId: v.payment_id });
            showTicket({ id: bookingId, name: order.prefill?.name || $('[data-out="name"]', done)?.textContent, paymentId: v.payment_id, paidAt: new Date().toISOString() });
            forgetSeat();
          } else seatState('pending', { message: v.error ? `${v.error} If money was deducted, it’s recorded automatically within 10 minutes.` : undefined });
        } catch { seatState('pending'); }
      },
    });
    rzp.on('payment.failed', (resp) => { const why = resp?.error?.description; seatState('failed', { message: why ? `Payment failed: ${why}` : undefined }); });
    seatState('open');
    rzp.open();
  } catch (err) {
    console.warn('[av] payment', err);
    const m = String(err?.message || '');
    const message = /^Please fill in/.test(m) ? 'Online payment is being switched on. Your place is held — please try again in a little while.'
      : err instanceof TypeError ? 'Couldn’t reach the payment desk. Check your connection and try again.'
      : /^(This|Booking|Could|Payment)/.test(m) ? m : undefined;
    seatState('error', { message, detail: err?.detail || m.slice(0, 160) });
  }
}

function showTicket(t) {
  const when = t.paidAt ? new Date(t.paidAt) : new Date();
  const d = {
    name: (t.name || '').trim() || 'Founder', id: t.id, paymentId: t.paymentId || '',
    issued: when.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
    event: membership.event, date: membership.date, venue: membership.venue, price: priceText(),
  };
  try { localStorage.setItem('av-ticket', JSON.stringify(t)); } catch {}
  $$('.book-steps li', card).forEach((li) => { li.className = 'is-done'; });
  $('.booked', card).hidden = true;
  $('#bookForm', card).hidden = true;
  $('.e-ticket-wrap', card)?.remove();
  const wrap = document.createElement('div');
  wrap.className = 'e-ticket-wrap';
  wrap.innerHTML = `
    <p><b>Your membership is confirmed.</b> Screenshot this pass — show it at the door.</p>
    <article class="e-ticket" aria-label="Your membership pass">
      <div class="e-ticket-main">
        <header><span class="mk"><img src="/img/tfm-badge-red.png" alt=""></span><div><b>The Founder Mafia</b><span>Admit one founder</span></div></header>
        <p class="ev">${esc(d.event)}</p>
        <p class="nm">${esc(d.name)}</p>
        <dl>
          <div><dt>Membership ID</dt><dd>${esc(d.id)}</dd></div>
          <div><dt>Paid</dt><dd>${esc(d.price)}</dd></div>
          <div><dt>Date</dt><dd>${esc(d.date)}</dd></div>
          <div><dt>Venue</dt><dd>${esc(d.venue)}</dd></div>
          ${d.paymentId ? `<div class="wide"><dt>Payment ID</dt><dd>${esc(d.paymentId)}</dd></div>` : ''}
          <div class="wide"><dt>Issued</dt><dd>${esc(d.issued)}</dd></div>
        </dl>
        <span class="stamp">Confirmed</span>
      </div>
      <div class="e-ticket-stub" aria-hidden="true"><span>${esc(d.id)}</span></div>
    </article>
    <div class="form-foot"><button class="btn orange" type="button" data-save-ticket>Save pass as image <span class="arr">↓</span></button><button class="linkish" type="button" data-new>Register another member</button></div>`;
  card.append(wrap);
  $('[data-save-ticket]', wrap).onclick = () => saveTicket(d);
  $('[data-new]', wrap).onclick = () => {
    try { localStorage.removeItem('av-ticket'); } catch {}
    wrap.remove();
    const form = $('#bookForm', card); form.hidden = false; form.reset();
    busy($('button[type="submit"]', form), false); $('.form-status', form).textContent = '';
    $$('.book-steps li', card).forEach((li, i) => { li.className = i === 0 ? 'is-now' : ''; });
  };
}

async function saveTicket(d) {
  try { await document.fonts.ready; } catch {}
  const W = 1080, H = 1600, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#93032e'); bg.addColorStop(1, '#5c0117'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const x = 70, y = 110, w = W - 140, h = H - 220;
  g.fillStyle = '#f5ebd0'; g.beginPath(); g.roundRect(x, y, w, h, 36); g.fill();
  const rows = [['MEMBERSHIP ID', d.id], ['PAID', d.price], ['DATE', d.date], ['VENUE', d.venue]];
  if (d.paymentId) rows.push(['PAYMENT ID', d.paymentId]);
  rows.push(['ISSUED', d.issued]);
  const py = y + 500 + rows.length * 98 + 20;
  g.fillStyle = '#7f011f'; [[x, py], [x + w, py]].forEach(([cx, cy]) => { g.beginPath(); g.arc(cx, cy, 34, 0, Math.PI * 2); g.fill(); });
  g.strokeStyle = 'rgba(21,21,21,.35)'; g.setLineDash([16, 14]); g.lineWidth = 4; g.beginPath(); g.moveTo(x + 50, py); g.lineTo(x + w - 50, py); g.stroke(); g.setLineDash([]);
  const logo = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = '/img/tfm-badge-red.png'; });
  if (logo) { g.save(); g.beginPath(); g.roundRect(x + 60, y + 60, 123, 120, 24); g.clip(); g.drawImage(logo, x + 60, y + 60, 123, 120); g.restore(); }
  const T = (text, tx, ty, font, color, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(text, tx, ty); };
  T('THE FOUNDER MAFIA', x + 210, y + 118, '400 54px Anton, sans-serif', '#93032e');
  T('ADMIT ONE FOUNDER · VIA A&V VENTURE HOUSE', x + 210, y + 162, '700 22px Outfit, sans-serif', '#151515');
  T(d.event.toUpperCase(), x + 60, y + 290, '700 28px Outfit, sans-serif', '#5d6b77');
  let size = 100; g.font = `400 ${size}px Anton, sans-serif`;
  while (g.measureText(d.name.toUpperCase()).width > w - 120 && size > 48) { size -= 4; g.font = `400 ${size}px Anton, sans-serif`; }
  T(d.name.toUpperCase(), x + 60, y + 400, `400 ${size}px Anton, sans-serif`, '#93032e');
  rows.forEach(([k, v], i) => { const ry = y + 500 + i * 98; T(k, x + 60, ry, '700 22px Outfit, sans-serif', 'rgba(21,21,21,.55)'); T(v, x + 60, ry + 44, '700 36px Outfit, sans-serif', '#151515'); });
  g.save(); g.translate(x + w - 220, y + 560); g.rotate(-0.2); g.strokeStyle = '#93032e'; g.lineWidth = 7; g.beginPath(); g.roundRect(-170, -56, 340, 112, 16); g.stroke();
  T('CONFIRMED', 0, 22, '400 62px Anton, sans-serif', '#93032e', 'center'); g.restore();
  T('Show this pass at the door.', W / 2, py + 100, '600 36px Outfit, sans-serif', '#151515', 'center');
  T('thefoundermafia.com', W / 2, py + 160, '700 28px Outfit, sans-serif', '#93032e', 'center');
  c.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `TFM-pass-${d.id}.png`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
}

function resumeSeat() {
  let ticket = null;
  try { ticket = JSON.parse(localStorage.getItem('av-ticket') || 'null'); } catch {}
  if (ticket?.id) { showTicket(ticket); return; }
  let seat = null;
  try { seat = JSON.parse(localStorage.getItem('av-seat') || 'null'); } catch {}
  if (!seat?.id) return;
  const done = $('.booked', card);
  $$('[data-out="name"]', done).forEach((el) => { el.textContent = seat.name || ''; });
  $$('[data-out="id"]', done).forEach((el) => { el.textContent = seat.id; });
  $('#bookForm', card).hidden = true; done.hidden = false;
  done.onclick = (e) => { if (e.target.closest('[data-pay]')) startPayment(seat.id); };
  seatState('dismissed');
  const another = document.createElement('button');
  another.type = 'button'; another.className = 'linkish'; another.textContent = 'Register someone else';
  another.onclick = () => { forgetSeat(); done.hidden = true; another.remove(); $('#bookForm', card).hidden = false; $$('.book-steps li', card).forEach((li, i) => { li.className = i === 0 ? 'is-now' : ''; }); };
  done.append(another);
}
