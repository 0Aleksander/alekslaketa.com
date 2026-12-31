// The front page film. Scrolling is the play button and scrolling back rewinds it.
// The engraved universe turns out to be a ball in one oven of a busy kitchen. The blue disc then leaves
// the oven and stops at the jobs where AI could help. At the dog it disappears.
// Everything reads one number, s: how many screens have been scrolled, eased a little.
// Without WebGL, without JavaScript or with reduced motion, the same words and pictures are a normal page.
import { createStage, clamp, lerp, range, smooth, COBALT, CREAM, BLACK } from './stage.js';

const $ = (q) => document.querySelector(q), root = document.documentElement;
const film = $('.film'), pin = $('.pin'), canvas = $('.pin canvas'), say = $('.say'), sky = $('.sky img'), top = $('.top');
const shards = [...document.querySelectorAll('.shards img')], caps = [...document.querySelectorAll('.cap')];

const R = 629, CX = 430, CY = 634;                       // the round world, in its own units
const PW = 3356, PH = 1715, OVEN = { x: 578, y: 768, r: 101 };   // the kitchen plate, and the world's place in it
const JOBS = [                                           // where the disc stops; `at` is its place across a wide screen
  { x: 300, y: 860, r: 350, at: 0.22, words: 'right' },
  { x: 1590, y: 450, r: 310, at: 0.72, words: 'left' },
  { x: 2130, y: 880, r: 400, at: 0.71, words: 'left' },
  { x: 3150, y: 1250, r: 230, at: 0.76, words: 'left', none: true },
];
// The same plate redrawn sharper around each stop: file, left, top, width, height on the plate.
const CLOSE = [['close-1', 0, 330, 1010, 1100], ['close-2', 1130, 0, 980, 930], ['close-3', 1550, 330, 1200, 1100], ['close-4', 2620, 840, 762, 875]];
// When things happen, in screens. Each caption: in from, in to, out from, out to.
const PULL = [1.25, 2.75];
const MOVE = [[3.45, 4.0], [4.75, 5.3], [6.05, 6.6], [7.35, 7.95]];
const WORDS = [[0.62, 0.85, 1.3, 1.5], [2.55, 2.75, 3.4, 3.55], [3.9, 4.05, 4.72, 4.85], [5.2, 5.35, 6.02, 6.15], [6.5, 6.65, 7.32, 7.45], [7.8, 7.95, 99, 100]];
const LENGTH = 8.2;

const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mixLog = (a, b, t) => a * Math.pow(b / a, t);

let plain = () => root.classList.remove('rolling');      // back to the ordinary page, whatever went wrong

async function start() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stage = createStage(canvas); if (!stage) return;
  let dead = false;
  const flat = plain = () => { dead = true; root.classList.remove('rolling'); film.style.height = ''; pin.style.background = ''; sky.style.opacity = ''; top.classList.remove('bar'); say.removeAttribute('style'); for (const c of [...caps, ...shards]) c.removeAttribute('style'); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); flat(); });
  root.classList.add('rolling'); film.style.height = `${(LENGTH + 1) * 100}svh`;
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();

  const A = '/assets/home/', shape = matchMedia('(max-aspect-ratio: 105/100)');
  let world = null, room = null, oven = null, o = null, W = 0, H = 0, tall = false, bar = 64, under = 0;
  const loadWorld = async () => { const m = shape.matches, n = m ? 'm' : 'd'; world = await stage.plate(`/assets/site/world-${n}.webp`, [m ? 1120 : 1580, 1261], `${A}world-${n}-mask.webp`); };
  const measure = () => {
    ({ w: W, h: H } = stage.resize()); tall = shape.matches; bar = top.offsetHeight;
    under = Math.max(...[...caps[1].children].map((e) => e.offsetTop + e.offsetHeight));       // where the words above the kitchen end
    const keep = say.style.transform; say.style.transform = '';
    const b = sky.getBoundingClientRect(), p = pin.getBoundingClientRect(), k = b.height / 1261; say.style.transform = keep;
    o = { x: b.left - p.left, y: b.top - p.top, k };
    for (const e of shards) { e.style.transform = ''; const q = e.getBoundingClientRect(); e.c = [q.left - p.left, q.top - p.top]; }
  };

  // The kitchen as a whole: drawn across the width, with room above it for the words.
  const whole = () => { const y = tall ? Math.max(H * 0.4, under + 18) : Math.max(H * 0.3, under + 18), K = tall ? Math.max((H - y) / 1600, W / 1500) : Math.max(W / PW, (H - y) / PH); return { K, x: tall ? clamp(W * 0.36 - OVEN.x * K, W - PW * K, 0) : (W - PW * K) * 0.25, y }; };
  const close = (j) => {
    const rad = tall ? Math.min(W * 0.43, H * 0.215) : Math.min(H * 0.36, W * 0.225), K = Math.max(rad / (tall && j.none ? 215 : j.r), tall ? 0 : W * 0.62 / PW);
    const sx = tall ? W * 0.5 : W * j.at, sy = tall ? bar + rad + H * 0.025 : bar + (H - bar) * 0.5;
    return { K, x: clamp(sx - j.x * K, W - PW * K, 0), y: clamp(sy - j.y * K, H * (tall ? 0.6 : 1) - PH * K, bar) };
  };
  const between = (a, b, t) => {                         // zooms evenly and keeps the middle of the picture steady
    const lift = 1 - (tall ? 0.1 : 0.22) * (a === first ? 0 : 1) * Math.sin(Math.PI * t), K = mixLog(a.K, b.K, t) * lift, mx = W / 2, my = H * (tall ? 0.33 : 0.52);
    const u = lerp((mx - a.x) / a.K, (mx - b.x) / b.K, t), v = lerp((my - a.y) / a.K, (my - b.y) / b.K, t);
    return { K, x: clamp(mx - u * K, Math.min(0, W - PW * K), 0), y: Math.min(my - v * K, Math.max(bar, lerp(a.y, b.y, t))) };
  };

  let first = null, mx = 0, my = 0, px = 0, py = 0;                    // a mouse can nudge the disc around
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; ask(); }, { passive: true });

  function render(s) {
    const cov = whole(), k1 = (cov.K * OVEN.r) / R, x1 = cov.x + OVEN.x * cov.K, y1 = cov.y + OVEN.y * cov.K;
    const x0 = o.x + CX * o.k, y0 = o.y + CY * o.k;
    const t = range(s, ...PULL), z = lerp(t, t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), 0.8);
    const at = (k) => { const q = (k - k1) / (o.k - k1); return { k, x: lerp(x1, x0, q), y: lerp(y1, y0, q) }; };
    const c = at(o.k * Math.pow(k1 / o.k, z)), k = c.k, g = k / o.k;

    stage.clear(CREAM);
    if (t < 1) {
      // The blue closes into a circle before the plate's own edges can show.
      let ks = o.k;
      for (let i = 0; i < 60; i++) { const q = at(ks); if (q.y - CY * q.k > 0 && q.x + (865 - CX) * q.k < W) break; ks *= 0.985; }
      ks = Math.min(ks / 0.985, o.k * 0.97);
      const open = clamp((o.k - k) / (o.k - ks)), r = R / Math.max(open, 1e-4);
      const circle = open < 0.004 ? null : { x: c.x, y: c.y + (R - r) * k, r: Math.min(r * k, 1e5) };
      if (room && oven && circle) kitchen({ K: (k * R) / OVEN.r, x: c.x - (OVEN.x * k * R) / OVEN.r, y: c.y - (OVEN.y * k * R) / OVEN.r }, null);
      stage.flat(world, COBALT, circle);
      stage.draw(world, { x: c.x - CX * k, y: c.y - CY * k, k, ink: COBALT, paper: CREAM, circle });
      if (circle) stage.ring(world, COBALT, circle, Math.max(1, 9 * k));
    } else if (room && oven) {
      let i = 0; while (i < MOVE.length - 1 && s >= MOVE[i + 1][0]) i++;
      const j = JOBS[i], was = i ? JOBS[i - 1] : null, m = inOut(range(s, ...MOVE[i])), from = was ? close(was) : (first = cov);
      const cam = between(from, close(j), m);
      const side = m > 0.5 ? j.words : was ? was.words : j.words;
      const amount = was && was.words === j.words ? 1 : was ? Math.abs(2 * m - 1) : range(m, 0.35, 1);
      const bare = tall ? { axis: 'y', from: H * 0.645, to: H * 0.47, amount: was ? 1 : range(m, 0.02, 0.3) } : side === 'left' ? { axis: 'x', from: W * 0.43, to: W * 0.62, amount } : { axis: 'x', from: W * 0.57, to: W * 0.38, amount };
      kitchen(cam, bare);
      const d = inOut(range(s, MOVE[i][0] + 0.04, MOVE[i][1] + 0.06)), a = was || OVEN;
      const gone = j.none ? 1 - smooth(range(s, MOVE[i][0] + 0.3, MOVE[i][1] + 0.05)) : 1;
      const nudge = was || d > 0 ? d * 0.3 * j.r * cam.K : 0;
      const disc = { x: cam.x + lerp(a.x, j.x, d) * cam.K + px * nudge, y: cam.y + lerp(a.y, j.y, d) * cam.K + py * nudge, r: lerp(a.r, j.r, d) * cam.K * gone };
      if (disc.r > 1) {
        stage.flat(world, CREAM, disc); stage.draw(room, { x: cam.x, y: cam.y, k: cam.K, ink: COBALT, paper: CREAM, circle: disc }); sharpen(cam, { ink: COBALT, circle: disc });
        const left = was ? 0 : 1 - range(m, 0, 0.3);     // the universe, on its way out of the disc
        if (left > 0) { const kk = disc.r / R; if (left === 1) stage.flat(world, COBALT, disc); stage.draw(world, { x: disc.x - CX * kk, y: disc.y - CY * kk, k: kk, ink: COBALT, paper: CREAM, circle: disc, fade: left }); }
        stage.ring(world, COBALT, disc, left === 1 ? Math.max(1, 9 * k1) : Math.max(2, disc.r * 0.018));
      }
    } else { stage.flat(world, CREAM, null); }          // the kitchen is still on its way; the words can be read

    words(s);
    // The loose pieces of sky fall towards the universe.
    shards.forEach((e, i) => { const f = Math.pow(g, 1.5 + i * 0.5), up = -Math.min(s, 1.4) * H * [0.02, 0.19, 0.06][i];
      e.style.transform = `translate3d(${c.x + (e.c[0] - x0) * f - e.c[0]}px,${c.y + (e.c[1] - y0) * f - e.c[1] + up}px,0) scale(${f}) rotate(${(1 - g) * 70 + s * 14 * (i + 1)}deg)`; e.style.opacity = String(range(f, 0.35, 0.7)); });
  }
  function words(s) {
    const away = range(s, 0.1, 0.55);
    say.style.transform = `translate3d(0,${-away * H * 0.12}px,0)`; say.style.opacity = String(1 - smooth(away)); say.style.visibility = away >= 1 ? 'hidden' : '';
    caps.forEach((e, i) => { const [a, b, y, q] = WORDS[i], v = smooth(range(s, a, b)), out = smooth(range(s, y, q));
      e.style.opacity = String(v * (1 - out)); e.style.visibility = v * (1 - out) > 0.002 ? 'visible' : 'hidden'; e.style.transform = `translate3d(0,${(1 - v) * 46 - out * 34}px,0)`; });
    top.classList.toggle('bar', s > PULL[0] - 0.05);
  }
  // Until the first picture is ready the words already follow the scroll, on plain colour.
  function early(s) { words(s); const v = 1 - range(s, 1.3, 1.9); sky.style.opacity = String(v); pin.style.background = v > 0 ? '' : '#F5EFE0'; for (const e of shards) e.style.opacity = String(1 - range(s, 0.3, 0.9)); }
  function kitchen(cam, bare) {
    stage.draw(room, { x: cam.x, y: cam.y, k: cam.K, ink: BLACK, paper: CREAM, bare });
    const f = range(cam.K, 0.95, 1.5); if (f > 0) stage.draw(oven, { x: cam.x + 250 * cam.K, y: cam.y + 540 * cam.K, k: cam.K, ink: BLACK, paper: CREAM, fade: f, bare });
    sharpen(cam, { ink: BLACK, bare });
  }
  function sharpen(cam, how) {
    const f = range(cam.K * Math.min(2, devicePixelRatio || 1), 0.62, 0.8); if (f <= 0) return;
    for (const c of CLOSE) if (c.plate) stage.draw(c.plate, { x: cam.x + c[1] * cam.K, y: cam.y + c[2] * cam.K, k: cam.K, paper: CREAM, fade: f, ...how });
  }

  let s = 0, raf = 0, then = 0, dirty = true;
  const goal = () => clamp(-film.getBoundingClientRect().top / Math.max(1, pin.clientHeight), 0, LENGTH);
  function tick(now) {
    raf = 0; if (dead) return;
    const g = goal(), dt = Math.min(400, now - (then || now - 16)); then = now;
    const q = 1 - Math.exp(-dt / 110); s = Math.abs(g - s) < 0.0006 || Math.abs(g - s) > 3 ? g : lerp(s, g, q);
    px = lerp(px, mx, q * 0.6); py = lerp(py, my, q * 0.6);
    const moving = s !== g || Math.abs(px - mx) + Math.abs(py - my) > 0.002;
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) measure();
    if (film.getBoundingClientRect().bottom > -50 || dirty) (world ? render : early)(s); else top.classList.add('bar');
    dirty = false; if (moving) ask(); else then = 0;
  }
  function ask() { if (!raf) raf = requestAnimationFrame(tick); }
  const redraw = () => { dirty = true; measure(); ask(); };
  const turned = () => {                                 // a turned phone stays on the same picture
    if (dead) return; const h = H, keep = s; redraw();
    if (h && h !== H && keep > 0.05 && keep < LENGTH) scrollTo({ top: film.offsetTop + keep * H, behavior: 'instant' });
  };

  measure(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', turned); ask();
  await loadWorld(); if (dead) return;
  await document.fonts.ready; if (dead) return; sky.style.opacity = ''; pin.style.background = ''; measure(); s = goal(); render(s); canvas.classList.add('on');
  shape.addEventListener('change', () => loadWorld().then(redraw, flat));
  const small = matchMedia('(max-width: 899px)').matches;
  [oven, room] = await Promise.all([stage.plate('/assets/site/oven.webp', [760, 460]), stage.plate(`/assets/site/kitchen-${small ? 'm' : 'd'}.webp`, [3382, PH])]);
  for (const q of [room, oven]) stage.draw(q, { x: 0, y: 0, k: 0.01, ink: COBALT, paper: COBALT });   // warm up the graphics card
  redraw();
  // Then the close-ups, one at a time so scrolling never waits for them. The dog needs his most.
  for (const c of small ? [CLOSE[3]] : CLOSE) { try { const p = await stage.plate(`/assets/site/${c[0]}.webp`, [c[3], c[4]]); stage.draw(p, { x: 0, y: 0, k: 0.01, ink: COBALT, paper: COBALT }); c.plate = p; redraw(); } catch { /* the ordinary plate is still there */ } }
}
start().catch((err) => { console.error(err); plain(); });
