// Out of the oven. One pull-back: the engraved world is pinned inside the kitchen plate, so a
// single number (k, screen pixels per world unit) decides everything on screen.
// 0.00-0.05  the opening holds
// 0.05-0.30  the blue closes into a circle and the kitchen appears around it
// 0.05-0.80  the camera keeps backing away, out of the oven and across the room
// 0.72-0.79  the line arrives and stays
import { createStage, drive, opening, shards, clamp, lerp, range, smooth, COBALT, CREAM, BLACK } from './engine.js';

const $ = (s) => document.querySelector(s);
const section = $('.pull'), canvas = $('.pin canvas'), words = $('.words'), h1 = $('.line'), end = $('.endline');
const pieces = [...document.querySelectorAll('.pieces img')];
const piecesBox = $('.pieces');
const fallback = () => document.documentElement.classList.add('flat');
const R = 629, CX = 430, CY = 634;            // the round world, in its own units
const ROOM = { x: 578, y: 768, r: 101 };      // where it sits in the kitchen, in plate units

async function start() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stage = createStage(canvas); if (!stage) return fallback();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallback(); });
  const A = '/assets/home/', shape = matchMedia('(max-aspect-ratio: 105/100)');
  let world, room = null, oven = null, roomX = 0;
  const loadWorld = async () => { const s = shape.matches ? 'm' : 'd'; world = await stage.plate(`${A}world-${s}.webp`, [shape.matches ? 1120 : 1580, 1261], `${A}world-${s}-mask.webp`); };
  const loadRoom = async () => { const m = shape.matches, r = await stage.plate(`${A}room-${m ? 'm' : 'd'}.webp`, [m ? 1060 : 3382, 1715]); room = r; roomX = m ? 240 : 0; };
  await loadWorld();

  const redraw = drive(section, stage, (p, w, h) => {
    const o = opening(w, h), portrait = o.tall;
    // Where the camera ends up: the kitchen fills the width, or on a phone, the height.
    const top = h * (portrait ? 0.315 : 0.216);
    const K1 = portrait ? Math.max((h - top) / 1600, w / 1050) : Math.max((w * 1.105) / 3382, (h - top + 2) / 1715);
    const k1 = (K1 * ROOM.r) / R, x1 = portrait ? Math.max(w - 720 * K1, Math.min(w * 0.34, 336 * K1)) : ROOM.x * K1 - w * 0.006, y1 = top + ROOM.y * K1;
    const x0 = o.x + CX * o.k, y0 = o.y + CY * o.k;
    const t = range(p, 0.05, 0.8);
    const ease = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
    const z = lerp(t, ease, 0.72);
    const at = (k) => { const q = (k - k1) / (o.k - k1); return { k, x: lerp(x1, x0, q), y: lerp(y1, y0, q) }; };
    const c = at(o.k * Math.pow(k1 / o.k, z)), k = c.k;
    // The plate has a flat top edge. The circle must be closed before that edge comes into view.
    let ks = o.k;
    for (let i = 0; i < 40; i++) { const q = at(ks), y = q.y - CY * q.k; if (y > 0 && q.x + (865 - CX) * q.k < w) break; ks *= 0.985; }
    ks = Math.min(ks / 0.985, o.k * 0.97);
    const open = clamp((o.k - k) / (o.k - ks)), r = R / Math.max(open, 1e-4);
    const circle = open < 0.004 ? null : { x: c.x, y: c.y + (R - r) * k, r: Math.min(r * k, 1e5) };

    stage.clear(CREAM);
    if (room && oven && circle) {
      const K = (k * R) / ROOM.r;
      stage.draw(room, { x: c.x + (roomX - ROOM.x) * K, y: c.y - ROOM.y * K, k: K, ink: BLACK, paper: CREAM });
      const f = range(K, 0.95, 1.5); if (f > 0) stage.draw(oven, { x: c.x + (250 - ROOM.x) * K, y: c.y + (540 - ROOM.y) * K, k: K, ink: BLACK, paper: CREAM, fade: f });
    }
    stage.flat(world, COBALT, circle);
    stage.draw(world, { x: c.x - CX * k, y: c.y - CY * k, k, ink: COBALT, paper: CREAM, circle });
    if (circle) stage.ring(world, COBALT, circle, Math.max(1, 9 * k));

    // The words shrink a little faster than the world, so the whole line stays inside the blue.
    const g = k / o.k, hl = h1.offsetLeft, ht = h1.offsetTop, tuck = smooth(clamp(open * 1.15));
    const fit = (400 * o.k) / h1.offsetWidth;
    const ux0 = lerp(hl - x0, (-540) * o.k, tuck), ux = Math.max(ux0 * g, Math.min(hl, w * 0.045) - c.x) / g, uy = lerp(ht - y0, (-205) * o.k, tuck), us = lerp(1, Math.min(1, fit), tuck);
    h1.style.transform = `translate3d(${c.x + ux * g - hl}px,${c.y + uy * g - ht}px,0) scale(${g * us})`;
    words.style.clipPath = piecesBox.style.clipPath = circle ? `circle(${circle.r}px at ${circle.x}px ${circle.y}px)` : '';
    words.style.opacity = g < 0.12 ? '0' : '';
    for (const [i, q] of shards(pieces, w, h, portrait).entries()) {
      const f = Math.pow(g, q.depth);
      q.el.style.width = `${q.size}px`; q.el.style.opacity = String(range(f, 0.06, 0.2) * (portrait || i > 1 ? 1 - range(open, 0.08, 0.3) : 1));
      q.el.style.transform = `translate3d(${c.x + (q.x - x0) * f}px,${c.y + (q.y - y0) * f}px,0) scale(${f}) rotate(${q.rot + (1 - g) * 70 * (q.depth - 1)}deg)`;
      q.el.style.transformOrigin = '0 0';
    }
    const l = smooth(range(p, 0.72, 0.79)); end.style.opacity = String(l); end.style.transform = `translate3d(0,${(1 - l) * 14}px,0)`;
  });
  canvas.classList.add('on');
  shape.addEventListener('change', () => Promise.all([loadWorld(), loadRoom()]).then(redraw, fallback));   // phone turned sideways
  const [o] = await Promise.all([stage.plate(`${A}oven.webp`, [760, 460]), loadRoom()]); oven = o;
  // Draw both once off to the side, so the graphics card has them ready before they're needed.
  for (const q of [room, oven]) stage.draw(q, { x: 0, y: 0, k: 0.01, ink: COBALT, paper: COBALT });
  redraw();
}
start().catch((err) => { console.error(err); fallback(); });
