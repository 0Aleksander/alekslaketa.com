// Two small things, and the site works without either of them.
// 1. Switching language keeps your place, because sections have the same ids in both languages.
const here = () => { for (const a of document.querySelectorAll('a.lang')) a.href = a.href.split('#')[0] + location.hash; };
addEventListener('hashchange', here); here();
// 2. Links to sections of the old home pages lead to where those things live now.
if (document.body.classList.contains('home')) {
  const sl = document.documentElement.lang === 'sl', archive = sl ? '/sl/poskusi/' : '/en/experiments/';
  const moved = { boat: '#boat', waiting: '#log-tool', bridge: '#bridge', guess: '', bread: sl ? 'kruh/#game' : 'bread/#game' }, renamed = { who: 'about', me: 'about', 'o-meni': 'about', zakaj: 'about', last: 'call', kontakt: 'call', primer: 'how', kako: 'how', kaj: 'how' };
  const old = location.hash.slice(1);
  if (old in moved) location.replace(archive + moved[old]); else if (old in renamed) location.replace('#' + renamed[old]);
}
