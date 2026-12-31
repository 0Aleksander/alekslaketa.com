// Four small things, and the site works without either of them.
// 1. Switching language keeps your place, because sections have the same ids in both languages.
const here = () => { for (const a of document.querySelectorAll('a.lang')) a.href = a.href.split('#')[0] + location.hash; };
addEventListener('hashchange', here); here();
// 2. Links to sections of the old home pages lead to where those things live now.
if (document.body.classList.contains('home')) {
  const sl = document.documentElement.lang === 'sl', archive = sl ? '/sl/poskusi/' : '/en/experiments/';
  const moved = { boat: '#boat', waiting: '#log-tool', bridge: '#bridge', guess: '', bread: sl ? 'kruh/#game' : 'bread/#game' }, renamed = { who: 'about', me: 'about', 'o-meni': 'about', zakaj: 'about', last: 'call', kontakt: 'call', primer: 'how', kako: 'how', kaj: 'how' };
  const old = location.hash.slice(1);
  if (Object.hasOwn(moved, old)) location.replace(archive + moved[old]); else if (Object.hasOwn(renamed, old)) location.replace('#' + renamed[old]);
}
// 3. A link to one experiment opens its story.
const open = () => { const d = location.hash.length > 1 && document.getElementById(location.hash.slice(1))?.querySelector('details'); if (d) d.open = true; };
addEventListener('hashchange', open); open();
// 4. Pictures turn blue under a mouse. On a touch screen they do it as they pass the middle.
if (matchMedia('(hover: none)').matches) {
  const see = new IntersectionObserver((all) => { for (const e of all) e.target.classList.toggle('on', e.isIntersecting); }, { rootMargin: '-48% 0px -48% 0px' });
  for (const e of document.querySelectorAll('.ask, .peek, .plates div')) see.observe(e);
}
