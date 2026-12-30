// One day at the stall. A loaf costs €1 to bake and sells for €2, and each person buys one.
export const START = 200, COST = 1, PRICE = 2;
export function day(baked, people) {
  const n = Math.min(START / COST, Math.max(0, Math.round(baked))), crowd = Math.max(0, Math.round(people));
  const sold = Math.min(n, crowd), cost = n * COST, sales = sold * PRICE;
  return { start: START, baked: n, crowd, sold, left: n - sold, missed: crowd - sold, cost, sales, profit: sales - cost, close: START - cost + sales };
}
/** "8 loaves" in English, and the right one of four forms in Slovenian (1 hlebec, 2 hlebca, 3 hlebci, 5 hlebcev). */
export function loaves(n, lang) {
  if (lang !== 'sl') return `${n} ${n === 1 ? 'loaf' : 'loaves'}`;
  const r = n % 100; return `${n} ${r === 1 ? 'hlebec' : r === 2 ? 'hlebca' : r === 3 || r === 4 ? 'hlebci' : 'hlebcev'}`;
}
export const euro = (n, lang) => { const s = n < 0 ? '−' : '', a = Math.abs(n); return lang === 'sl' ? `${s}${a} €` : `${s}€${a}`; };
