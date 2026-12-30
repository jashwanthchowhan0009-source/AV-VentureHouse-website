// A&V Venture House — shared behaviour for every page
import { contact, socials, company } from './config.js?v=9';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ── Preloader: full intro on the first page of a visit, skipped after ── */
(function preload() {
  const root = document.documentElement;
  let seen = false;
  try { seen = sessionStorage.getItem('av-seen') === '1'; sessionStorage.setItem('av-seen', '1'); } catch {}
  if (seen || reduce) { root.classList.add('no-preload', 'is-loaded'); return; }
  const start = performance.now();
  const finish = () => {
    const wait = Math.max(0, 1900 - (performance.now() - start));
    setTimeout(() => root.classList.add('is-loaded'), wait);
  };
  Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]).then(finish);
})();

/* ── Smooth scroll ── */
let lenis = null;
if (!reduce) {
  import('../vendor/lenis.js').then(({ default: Lenis }) => {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95, smoothWheel: true, anchors: { offset: -90 } });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }).catch(() => {});
}
export const scrollToEl = (el) => { if (!el) return; lenis ? lenis.scrollTo(el, { offset: -100, duration: 1.2 }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };

/* ── Header: hide on the way down, back on the way up ── */
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  document.body.classList.toggle('is-hidden-bar', y > 300 && y > lastY && !document.body.classList.contains('menu-open'));
  lastY = y;
}, { passive: true });

/* ── Mobile menu ── */
const menuBtn = $('.menu-btn');
menuBtn?.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  menuBtn.setAttribute('aria-expanded', String(open));
  $('.menu-btn b').textContent = open ? 'Close' : 'Menu';
  if (lenis) open ? lenis.stop() : lenis.start();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) menuBtn.click(); });

/* ── Split headings into words for the rise-in ── */
$$('.split').forEach((el) => {
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('i'); inner.style.setProperty('--i', i++); inner.textContent = part;
          w.append(inner); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('w')) walk(n);
    });
  };
  walk(el);
});

/* ── Reveal on scroll ── */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
$$('.rv, .split, .tiles').forEach((el) => io.observe(el));
$$('.tiles span').forEach((s, i) => s.style.setProperty('--i', i));

/* ── Scrubbed tagline: words light up as you scroll ── */
$$('.scrub').forEach((el) => {
  const words = [];
  const walk = (node, hl) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.append(document.createTextNode(' ')); return; }
          const s = document.createElement('span'); s.className = 'sw' + (hl ? ' hl' : ''); s.textContent = p; words.push(s); frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n, hl || n.tagName === 'EM');
    });
  };
  walk(el, false);
  const paint = () => {
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
    const lit = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('lit', i < lit));
  };
  if (reduce) { words.forEach((w) => w.classList.add('lit')); return; }
  addEventListener('scroll', paint, { passive: true }); paint();
});

/* ── Hero floats follow the pointer a little ── */
const floats = $$('[data-depth]');
if (floats.length && fine && !reduce) {
  let tx = 0, ty = 0, cx = 0, cy = 0;
  addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  const tick = () => {
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    const sy = scrollY;
    floats.forEach((f) => { const d = +f.dataset.depth; f.style.transform = `translate3d(${cx * d * 60}px, ${cy * d * 60 - sy * d * 0.25}px, 0)`; });
    requestAnimationFrame(tick);
  };
  tick();
}

/* ── The pull cord: pull it down far enough and it takes you to Pitch Us ── */
$$('.pull').forEach((pull) => {
  const tag = $('.tag', pull);
  const base = parseFloat(getComputedStyle(pull).getPropertyValue('--len')) || 150;
  let startY = 0, len = base, drag = false, raf = 0;
  const set = (v) => { pull.style.setProperty('--len', `${v}px`); };
  const threshold = 120;
  tag.addEventListener('pointerdown', (e) => { drag = true; startY = e.clientY; pull.classList.add('dragging'); tag.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); });
  tag.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = Math.max(0, e.clientY - startY);
    len = base + dy * 0.75;
    set(len);
    pull.classList.toggle('ready', dy * 0.75 > threshold);
  });
  const release = () => {
    if (!drag) return;
    drag = false; pull.classList.remove('dragging');
    const go = pull.classList.contains('ready');
    // spring back
    let v = 0, x = len;
    const step = () => {
      v = (v + (base - x) * 0.18) * 0.78; x += v; set(x);
      if (Math.abs(v) > 0.2 || Math.abs(base - x) > 0.5) raf = requestAnimationFrame(step); else set(base);
    };
    step();
    pull.classList.remove('ready');
    if (go) setTimeout(() => { location.href = pull.dataset.href || '/pitch.html'; }, 380);
  };
  tag.addEventListener('pointerup', release);
  tag.addEventListener('pointercancel', release);
  tag.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); location.href = pull.dataset.href || '/pitch.html'; } });
});

/* ── Card rail: drag to scroll + arrows ── */
$$('[data-rail]').forEach((wrap) => {
  const rail = $('.rail', wrap);
  const card = () => ($('.roll', rail)?.offsetWidth || 300) + 22;
  $('[data-prev]', wrap)?.addEventListener('click', () => rail.scrollBy({ left: -card(), behavior: 'smooth' }));
  $('[data-next]', wrap)?.addEventListener('click', () => rail.scrollBy({ left: card(), behavior: 'smooth' }));
  if (!fine) return;
  let down = false, sx = 0, sl = 0, moved = false;
  rail.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; });
  addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; rail.classList.add('dragging'); } rail.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { if (!down) return; down = false; rail.classList.remove('dragging'); });
  rail.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
});

/* ── Cursor dot ── */
if (fine && !reduce) {
  const dot = document.createElement('div'); dot.className = 'cursor'; dot.setAttribute('aria-hidden', 'true'); document.body.append(dot);
  let x = 0, y = 0, dx = 0, dy = 0;
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; dot.classList.add('on'); }, { passive: true });
  document.addEventListener('pointerleave', () => dot.classList.remove('on'));
  addEventListener('pointerover', (e) => dot.classList.toggle('big', !!e.target.closest('a, button, .tag, .drop, .roll, summary')));
  const loop = () => { dx += (x - dx) * 0.22; dy += (y - dy) * 0.22; dot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`; requestAnimationFrame(loop); };
  loop();
}

/* ── Footer + contact details from config ── */
const icons = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9L15.5 12z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.3l-7.2 8.2L22.4 21h-6.6l-5.2-6.8L4.7 21H1.4l7.7-8.8L1 3h6.8l4.7 6.2zm-1.2 16h1.8L7.5 4.9H5.6z"/></svg>',
};
$$('[data-socials]').forEach((el) => {
  el.innerHTML = Object.entries(socials).filter(([, u]) => /^https?:\/\//.test(u)).map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${k}">${icons[k] || ''}</a>`).join('');
  if (!el.innerHTML) el.hidden = true;
});
$$('[data-c]').forEach((el) => {
  const k = el.dataset.c; const v = contact[k];
  if (!v) { if (el.hasAttribute('data-hide-empty')) el.hidden = true; return; }
  const out = $('[data-v]', el) || el;
  out.textContent = v;
  if (el.tagName === 'A') el.href = k === 'email' ? `mailto:${v}` : k === 'phone' ? `tel:${v.replace(/[^\d+]/g, '')}` : v;
});
$$('[data-year]').forEach((el) => { el.textContent = `© ${new Date().getFullYear()} ${company} All rights reserved.`; });
$$('[data-top]').forEach((b) => b.addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 1.4 }) : scrollTo({ top: 0, behavior: 'smooth' }))));
