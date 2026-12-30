// The bread stall. Slide to bake, open up, and a made-up crowd of 20 to 100 buys the pile loaf by loaf.
import { START, day, loaves as some, euro as cash } from './bread-math.js';
const $ = (s) => document.querySelector(s);
const box = $('.game'), cv = box.querySelector('canvas'), x = cv.getContext('2d');
const range = $('#loaves'), count = $('#count'), go = box.querySelector('.play .go'), told = $('#told');
const T = JSON.parse($('#words').textContent), lang = document.documentElement.lang, euro = (n) => cash(n, lang), hlebci = (n) => some(n, lang);
const MAX = 200, calm = matchMedia('(prefers-reduced-motion: reduce)');
const cell = (k) => box.querySelector(`[data-v="${k}"]`), nameOf = (k) => box.querySelector(`[data-k="${k}"]`);
const img = new Image(); img.src = '/assets/home/loaf.webp';
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

let W = 0, H = 0, L = 0, slots = [], pile = [], flying = [], mode = 'bake', raf = 0, last = 0;

function lay() {
  const d = Math.min(2, devicePixelRatio || 1); W = box.clientWidth; H = box.clientHeight;
  cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); x.imageSmoothingQuality = 'high';
  const small = innerWidth <= 820, left = small ? 8 : W * 0.5, width = small ? W - 16 : W * 0.48;
  L = small ? Math.min(44, width / 8.4) : Math.min(84, width / 9, H / 11);
  let dx, dy, mid = left + width / 2, all = [];
  // Shrink the loaves until a tapering heap has room for every one of them.
  for (; ; L *= 0.96) {
    dx = L * 0.74; dy = L * 0.285; all = []; const half = Math.floor((width - L) / dx / 2);
    for (let r = 0; r < 60; r++) for (let c = -half; c <= half; c++) {
      const off = c + (r % 2 ? 0.5 : 0); if (Math.abs(off) > half + 0.4 - r * 0.15 - rnd(r * 7 + c) * 0.5) continue;
      all.push({ r, off, key: r + Math.abs(off) * 1.7 + rnd(r * 31 + c) * 0.9 });
    }
    if (all.length >= MAX || L < 12) break;
  }
  all.sort((a, b) => a.key - b.key);
  slots = all.slice(0, MAX).map((s, i) => ({ r: s.r, x: mid + s.off * dx + (rnd(i) - 0.5) * L * 0.3, y: H - L * 0.2 - s.r * dy + (rnd(i + 41) - 0.5) * L * 0.12, a: 0.68 + (rnd(i + 99) - 0.5) * 0.62, f: rnd(i + 7) > 0.5 ? -1 : 1 }));
}
function loaf(px, py, a, f, o = 1) {
  x.save(); x.globalAlpha = o; x.translate(px, py); x.scale(f, 1); x.rotate(a); x.drawImage(img, -L * 0.43, -L * 0.4, L * 0.86, L * 0.8); x.restore();
}
function paint() {
  x.clearRect(0, 0, W, H);
  const now = pile.map((l, i) => ({ l, s: slots[i] })).filter((q) => q.s).sort((a, b) => a.s.r - b.s.r || a.s.x - b.s.x);
  for (const { l, s } of now) { const k = 1 - Math.pow(1 - l.t, 3); loaf(s.x, s.y - (1 - k) * L * 1.6, s.a - (1 - k) * 0.5, s.f, Math.min(1, Math.max(0, l.t * 3))); }
  for (const p of flying) loaf(p.x, p.y, p.a, p.f);
}
function tick(t) {
  raf = 0; const dt = Math.min(0.04, (t - last) / 1000 || 0.016); last = t; let busy = false;
  for (const l of pile) if (l.t < 1) { l.t = Math.min(1, l.t + dt * 4.5); busy = true; }
  for (const p of flying) { if ((p.wait -= dt) > 0) continue; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; }
  flying = flying.filter((p) => p.y < H + L && p.y > -L && p.x < W + L && p.x > -L);
  paint(); if (busy || flying.length) wake();
}
const wake = () => { if (!raf) { if (!last || performance.now() - last > 100) last = performance.now(); raf = requestAnimationFrame(tick); } };
function stock(n) {
  while (pile.length > n) pile.pop();
  while (pile.length < n) pile.push({ t: calm.matches ? 1 : -0.012 * Math.min(12, n - pile.length) });
  wake();
}
/** Take the top loaf off the pile. Sold ones sail off to the right; leftovers drop through the floor. */
function take(bin, wait = 0) {
  const s = slots[pile.length - 1]; pile.pop(); if (!s || calm.matches) return wake();
  const r = rnd(pile.length * 3 + 1) - 0.5;
  flying.push(bin ? { x: s.x, y: s.y, a: s.a, f: s.f, vx: r * 120, vy: -L * 2.4, g: H * 2.6, va: r * 6, wait }
    : { x: s.x, y: s.y, a: s.a, f: s.f, vx: W * (0.75 + r * 0.4), vy: -H * (0.62 + r * 0.3), g: H * 0.5, va: 2 + r * 3, wait: 0 });
  wake();
}
function sums(d) {
  cell('start').textContent = euro(START);
  cell('cost').textContent = euro(d.cost);
  const known = 'crowd' in d;
  cell('sales').textContent = known ? euro(d.sales) : '–'; cell('left').textContent = known ? hlebci(d.left) : '–';
  nameOf('profit').textContent = known && d.profit < 0 ? T.loss : T.profit;
  cell('profit').textContent = known ? euro(Math.abs(d.profit)) : '–'; cell('close').textContent = known ? euro(d.close) : '–';
}
function show() { const n = +range.value; count.textContent = n; range.setAttribute('aria-valuetext', hlebci(n)); }
function bake(quiet) {
  mode = 'bake'; flying = []; go.textContent = T.open; go.removeAttribute('aria-disabled'); range.disabled = false;
  stock(+range.value); show(); if (!quiet) told.textContent = ''; sums({ cost: day(+range.value, 0).cost });
}
const people = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return 20 + (a[0] % 81); };

function open() {
  const d = day(+range.value, people());
  mode = 'open'; range.disabled = true; go.setAttribute('aria-disabled', 'true'); go.textContent = T.busy;
  const done = () => {
    mode = 'shut'; range.disabled = false; go.removeAttribute('aria-disabled'); go.textContent = T.again;
    const line = d.baked === 0 ? T.r_empty : d.left ? T.r_left : d.missed ? T.r_short : T.r_exact;
    told.textContent = line.replace('{crowd}', d.crowd).replace('{left}', hlebci(d.left)).replace('{missed}', d.missed); sums(d);
  };
  if (calm.matches) { stock(0); return done(); }
  let i = 0; const pace = Math.max(30, Math.min(80, 3600 / d.crowd));
  const next = () => {
    i++; if (pile.length && i <= d.sold) take(false);
    cell('sales').textContent = euro(Math.min(i, d.sold) * 2);
    if (i < d.crowd) return setTimeout(next, pace);
    setTimeout(() => { const m = pile.length; for (let k = 0; k < m; k++) take(true, (k / m) * 0.5); setTimeout(done, m ? 900 : 200); }, 400);
  };
  setTimeout(next, 200);
}
range.addEventListener('input', () => { if (mode === 'shut') return bake(); if (mode === 'bake') { stock(+range.value); show(); told.textContent = ''; sums({ cost: +range.value }); } });
go.addEventListener('click', () => { if (mode === 'bake') open(); else if (mode === 'shut') bake(); });
// The controls only appear once everything they need is here. Until then the written example stands in.
img.decode().then(() => {
  box.querySelector('.play').hidden = false; lay(); show(); range.value = 80; show();
  new ResizeObserver(() => { if (box.clientWidth !== W || box.clientHeight !== H) { lay(); paint(); } }).observe(box);
  new IntersectionObserver((e, o) => { if (e.some((q) => q.isIntersecting)) { o.disconnect(); stock(+range.value); } }, { threshold: 0.15 }).observe(box);
}, () => {});
