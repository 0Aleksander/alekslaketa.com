"""Writes every page in both languages from content.json, so the two never drift apart.
python3 src/build.py          write the pages
python3 src/build.py --check  fail if a committed page differs from its source"""
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(os.path.join(ROOT, 'src', 'content.json'), encoding='utf-8'))
SITE, CAL, MAIL = 'https://alekslaketa.com', 'https://cal.com/alekslaketa/15min', 'hello@alekslaketa.com'
SUB, LI, GH = 'https://alekslaketa.substack.com', 'https://www.linkedin.com/in/aleksander-laketa/', 'https://github.com/0Aleksander'
PATHS = {
    'home': {'en': '/en/', 'sl': '/sl/'},
    'archive': {'en': '/en/experiments/', 'sl': '/sl/poskusi/'},
    'office': {'en': '/en/experiments/ai-office/', 'sl': '/sl/poskusi/pisarna/'},
    'bread': {'en': '/en/experiments/bread/', 'sl': '/sl/poskusi/kruh/'},
    'oven': {'en': '/en/experiments/out-of-the-oven/', 'sl': '/sl/poskusi/iz-pecice/'},
}
MARK = '<svg viewBox="0 0 400 400" fill="currentColor" aria-hidden="true">' + open(os.path.join(ROOT, 'src/mark.txt')).read().strip() + '</svg>'
F = '/assets/fonts/'


class Page:
    def __init__(self, key, lang):
        self.key, self.l, self.o = key, lang, 'sl' if lang == 'en' else 'en'
        self.path, self.other = PATHS[key][lang], PATHS[key][self.o]

    # Words like e-pošta and 15-minute stay on one line.
    def t(self, k): return re.sub(r'(?<![\w-])(e-pošt\w*|15-minut\w*|CRM-\w+|day-long)', r'<span class="nb">\1</span>', T[k][self.l]) if not k.startswith('g_') else T[k][self.l]
    def plain(self, k): return html.escape(re.sub('<[^>]+>', '', self.t(k)), quote=True)
    def to(self, key, frag=''): return PATHS[key][self.l] + (f'#{frag}' if frag else '')

    def head(self, title, desc, extra=''):
        l, en, sl = self.l, PATHS[self.key]['en'], PATHS[self.key]['sl']
        person = {'@context': 'https://schema.org', '@type': 'Person', 'name': 'Aleksander Laketa', 'alternateName': 'Aleks Laketa', 'url': SITE + '/', 'email': MAIL, 'sameAs': [LI, GH, SUB], 'knowsLanguage': ['sl', 'en']}
        ld = f'<script type="application/ld+json">{json.dumps(person, ensure_ascii=False)}</script>\n' if self.key == 'home' else ''
        return f'''<!doctype html>
<html lang="{l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="author" content="Aleksander Laketa">
<meta name="theme-color" content="#162DE2">
<link rel="canonical" href="{SITE}{self.path}">
<link rel="alternate" hreflang="en" href="{SITE}{en}">
<link rel="alternate" hreflang="sl" href="{SITE}{sl}">
<link rel="alternate" hreflang="x-default" href="{SITE}{en}">
<link rel="icon" href="/assets/home/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="{F}libre-caslon-display-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{F}libre-caslon-text-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<meta property="og:type" content="{'website' if self.key == 'home' else 'article'}">
<meta property="og:site_name" content="Aleksander Laketa">
<meta property="og:locale" content="{'en_GB' if l == 'en' else 'sl_SI'}">
<meta property="og:locale:alternate" content="{'sl_SI' if l == 'en' else 'en_GB'}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{SITE}{self.path}">
<meta property="og:image" content="{SITE}/assets/site/og-{l}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{self.plain('og_alt')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/assets/site/site.css">
{ld}{extra}<script type="module" src="/assets/site/site.js"></script>
</head>
'''

    def lang(self):
        label, name = ('SL', 'Slovensko') if self.l == 'en' else ('EN', 'English')
        return f'<a class="lang" href="{self.other}" hreflang="{self.o}" lang="{self.o}" aria-label="{label}, {name}">{label}</a>'

    def top(self):
        return f'''<a class="skip" href="#main">{self.t('skip')}</a>
<header class="top">
<a class="name" href="{self.to('home')}">{MARK}Aleksander Laketa</a>
<nav aria-label="{self.t('nav_label')}">
<a href="{self.to('home', 'how')}">{self.t('nav_how')}</a>
<a href="{self.to('archive') if self.key != 'home' else '#experiments'}"{' aria-current="page"' if self.key == 'archive' else ''}>{self.t('nav_exp')}</a>
<a href="{self.to('home', 'about')}">{self.t('nav_about')}</a>
{self.lang()}
<a class="go small" href="{CAL}">{self.t('nav_call')}</a>
</nav>
</header>'''

    def close(self, art=False):
        pic = '<img class="heaven" src="/assets/home/heaven.webp" width="1216" height="1800" loading="lazy" alt="">' if art else ''
        return f'''<section class="close{' art' if art else ''}" id="call" aria-labelledby="call-h">
{pic}<div>
<h2 id="call-h">{self.t('close_h')}</h2>
<p>{self.t('close_p')}</p>
<p class="act"><a class="go" href="{CAL}">{self.t('cta')}</a></p>
<p>{self.t('close_mail')} <a href="mailto:{MAIL}">{MAIL}</a>.</p>
</div>
</section>
</main>
<footer>
<ul><li><a href="{LI}">LinkedIn</a></li><li><a href="{GH}">GitHub</a></li><li><a href="{SUB}">Substack{' (v angleščini)' if self.l == 'sl' else ''}</a></li><li><a href="{self.to('archive')}">{self.t('nav_exp')}</a></li><li>{self.lang()}</li></ul>
<p>{self.t('credits')}</p>
</footer>
</body>
</html>
'''

    def loaves(self):
        return f'<p class="four" role="img" aria-label="{self.plain("bread_third")}">' + ''.join(f'<img{" class=mine" if i == 2 else ""} src="/assets/home/loaf.webp" width="280" height="260" alt="" loading="lazy">' for i in range(4)) + '</p>'

    def home(self):
        t = self.t
        pre = '<link rel="preload" href="/assets/site/sky-m.webp" as="image" media="(max-aspect-ratio: 105/100), (max-width: 899px)">\n<link rel="preload" href="/assets/site/sky-d.webp" as="image" media="(min-aspect-ratio: 105/100) and (min-width: 900px)">\n' + f'<link rel="preload" href="{F}pinyon-script-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>\n'
        return self.head(t('home_title'), self.plain('home_desc'), pre) + f'''<body class="home">
{self.top()}
<main id="main" tabindex="-1">
<section class="hero" aria-labelledby="h1">
<div class="say">
<h1 id="h1">{t('h1')}</h1>
<p>{t('lead')}</p>
<p class="act"><a class="go" href="{CAL}">{t('cta')}</a><a href="#experiments">{t('cta2')}</a></p>
</div>
<div class="sky" aria-hidden="true"><picture><source media="(max-aspect-ratio: 105/100), (max-width: 899px)" srcset="/assets/site/sky-m.webp" width="1000" height="1126"><img src="/assets/site/sky-d.webp" width="1500" height="1197" alt="" fetchpriority="high"></picture></div>
<div class="shards" aria-hidden="true"><img src="/assets/home/shard-0.webp" width="420" height="420" alt=""><img src="/assets/home/shard-2.webp" width="420" height="420" alt=""></div>
</section>

<section class="how" id="how" aria-labelledby="how-h">
<div class="ask"><h2 id="how-h">{t('ex_h')}</h2>
<p>{t('ex_1')}</p></div>
<div class="path">
<svg class="wide" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true"><path class="fine" d="M-40,330 C70,40 230,30 360,190 S600,420 700,260 S900,-20 1040,60"/><path class="swell" d="M-40,330 C70,40 230,30 360,190 S600,420 700,260 S900,-20 1040,60" transform="translate(0 17)"/></svg>
<svg class="tall" viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true"><path class="fine" d="M-10,60 C120,120 110,260 50,340 S-20,560 55,680 S90,770 45,800"/><path class="swell" d="M-10,60 C120,120 110,260 50,340 S-20,560 55,680 S90,770 45,800" transform="translate(7 0)"/></svg>
<ol>
<li class="letter"><div><h3>{t('s1_h')}</h3><p class="quote">{t('s1_quote')}</p></div></li>
<li class="draft"><h3>{t('s2_h')}</h3>
<dl><div><dt>{t('s2_k1')}</dt><dd>{t('s2_v1')}</dd></div><div><dt>{t('s2_k2')}</dt><dd>{t('s2_v2')}</dd></div><div class="flag"><dt>{t('s2_k3')}</dt><dd>{t('s2_v3')}</dd></div></dl>
<p>{t('s2_wait')}</p></li>
<li class="check"><img src="/assets/site/check.webp" width="900" height="878" alt="" loading="lazy"><div><h3>{t('s3_h')}</h3><p>{t('s3_p')}</p></div></li>
</ol>
</div>
<div class="then"><p>{t('ex_2')}</p><p>{t('ex_note')} {t('ex_more')}</p></div>
</section>

<section class="about" id="about" aria-labelledby="about-h">
<figure><img src="/assets/site/aleks-1100.webp" srcset="/assets/site/aleks-640.webp 640w, /assets/site/aleks-1100.webp 1100w" sizes="(max-width: 820px) 90vw, 42vw" width="1100" height="1149" loading="lazy" alt="{self.plain('photo_alt')}"><figcaption>{t('photo_cap')}</figcaption></figure>
<div><h2 id="about-h" class="vh">{t('nav_about')}</h2><p>{t('about_full')}</p></div>
</section>

<section class="exp" id="experiments" aria-labelledby="exp-h">
<h2 id="exp-h">{t('exp_h')}</h2>
<article class="office">
<picture><source media="(max-width: 820px)" srcset="/assets/site/kitchen-m.webp" width="1000" height="506"><img src="/assets/site/kitchen.webp" width="1900" height="961" loading="lazy" alt="{self.plain('office_alt')}"></picture>
<div><h3><a href="{self.to('office')}">{t('office_t')}</a></h3><p>{t('office_s')}</p><p><a href="{self.to('office')}">{t('office_l')}</a></p></div>
</article>
<article class="bread">
<div><h3><a href="{self.to('bread')}">{t('bread_t')}</a></h3><p>{t('bread_s')}</p><p class="links"><a href="{self.to('bread')}">{t('bread_l')}</a><a href="{self.to('bread', 'game')}">{t('game_l')}</a></p></div>
{self.loaves()}
</article>
<p class="more"><a href="{self.to('archive', 'log-tool')}">{t('tool_t')}</a> <span>{t('tool_s')}</span></p>
<p class="more"><a href="{self.to('archive')}">{t('all_l')}</a></p>
</section>

''' + self.close(True)

    def sub(self, title, desc, h1, lead, art='', extra='', back=True):
        nav = f'<p class="back"><a href="{self.to("archive")}">{self.t("back")}</a></p>' if back else ''
        return self.head(title, desc, extra) + f'''<body class="sub">
{self.top()}
<main id="main" tabindex="-1">
<div class="open">
{nav}<h1>{h1}</h1>
<p>{lead}</p>
{art}</div>
'''

    def archive(self):
        t = self.t
        pic = lambda n, w, h, alt, m='': f'<picture><source media="(max-width: 820px)" srcset="/assets/home/{n}-m.webp">' + f'<img src="/assets/home/{m or n}.webp" width="{w}" height="{h}" loading="lazy" alt="{self.plain(alt)}"></picture>'
        return self.sub(t('arch_title'), self.plain('arch_desc'), t('exp_h'), t('arch_p'), back=False) + f'''<div class="two">
<article><img src="/assets/site/kitchen-m.webp" width="1000" height="506" alt=""><h2><a href="{self.to('office')}">{t('office_t')}</a></h2><p>{t('office_s')}</p><p><a href="{self.to('office')}">{t('office_l')}</a></p></article>
<article>{self.loaves()}<h2><a href="{self.to('bread')}">{t('bread_t')}</a></h2><p>{t('bread_s')}</p><p class="links"><a href="{self.to('bread')}">{t('bread_l')}</a><a href="{self.to('bread', 'game')}">{t('game_l')}</a></p></article>
</div>
<article class="note blue" id="log-tool">{pic('waiting', 1050, 1373, 'tool_alt')}<div><h2>{t('tool_t')}</h2><p>{t('tool_p1')}</p><p>{t('tool_p2')}</p></div></article>
<article class="note blue flip" id="boat">{pic('boat', 1400, 1085, 'boat_alt')}<div><h2>{t('boat_t')}</h2><p>{t('boat_p1')}</p><p>{t('boat_p2')}</p><p>{t('boat_p3')}</p></div></article>
<article class="bridge" id="bridge"><div><p class="tag">{t('bridge_tag')}</p><h2>{t('bridge_t')}</h2><p>{t('bridge_p1')}</p><p>{t('bridge_p2')}</p></div>{pic('bridge', 2313, 1835, 'bridge_alt', 'bridge-d')}</article>
<article class="ovenlink"><h2><a href="{self.to('oven')}">{t('oven_t')}</a></h2><p>{t('oven_s')}</p></article>
''' + self.close()

    def office(self):
        t = self.t
        art = '<picture><source media="(max-width: 820px)" srcset="/assets/site/kitchen-m.webp" width="1000" height="506">' + f'<img src="/assets/site/kitchen.webp" width="1900" height="961" alt="{self.plain("office_alt")}"></picture>\n'
        return self.sub(f"{self.plain('office_t')} — Aleksander Laketa", self.plain('office_desc'), t('office_t'), t('office_lead'), art) + f'''<div class="read">
<div class="versus"><p><b>140/140</b> {t('office_a')}</p><p><b><i>{t('office_q')}</i></b> {t('office_b')}</p></div>
<h2>{t('office_h1')}</h2><p>{t('office_p1')}</p><p>{t('office_p2')}</p>
<h2>{t('office_h2')}</h2><p>{t('office_p3')}</p><p>{t('office_p4')}</p>
<p class="end">{t('office_end')}</p>
<p class="by">{t('by')}</p>
</div>
''' + self.close()

    def bread(self):
        t = self.t
        keys = [k for k in T if k.startswith('g_')]
        data = json.dumps({k[2:]: t(k) for k in keys}, ensure_ascii=False)
        row = lambda k, n, v: f'<div><dt data-k="{n}">{t(k)}</dt><dd data-v="{n}">{v}</dd></div>'
        e = (lambda n: f'€{n}') if self.l == 'en' else (lambda n: f'{n} €')
        u = '8 loaves' if self.l == 'en' else '8 hlebcev'
        return self.sub(f"{self.plain('bread_t')} — Aleksander Laketa", self.plain('bread_desc'), t('bread_t'), t('bread_s'), self.loaves() + '\n') + f'''<div class="read">
<p>{t('bread_p1')}</p><p>{t('bread_p2')}</p>
<p><a href="{SUB}">{t('bread_sub')}</a></p>
<p class="by">{t('by')}</p>
</div>
<section class="game" id="game" aria-labelledby="game-h">
<canvas aria-hidden="true"></canvas>
<div>
<h2 id="game-h">{t('game_l')}</h2>
<p>{t('game_p')}</p>
<div class="play" hidden>
<label for="loaves">{t('g_label')}: <output for="loaves" id="count">80</output></label>
<input type="range" id="loaves" min="0" max="200" value="80" autocomplete="off">
<button class="go" type="button">{t('g_open')}</button>
</div>
<noscript><p>{t('g_nojs')}</p></noscript>
<p id="told" role="status">{t('g_example')}</p>
<dl class="sums">{row('g_start', 'start', e(200))}{row('g_cost', 'cost', e(80))}{row('g_sales', 'sales', e(144))}{row('g_left', 'left', u)}{row('g_profit', 'profit', e(64))}{row('g_close', 'close', e(264))}</dl>
</div>
<script type="application/json" id="words">{data}</script>
<script type="module" src="/assets/site/game.js"></script>
</section>
''' + self.close()

    def oven(self):
        t = self.t
        extra = '<link rel="stylesheet" href="/assets/site/oven.css">\n<noscript><style>.pull{height:auto!important}.pin{display:none!important}.still{display:block!important}</style></noscript>\n'
        return self.sub(f"{t('oven_t')} — Aleksander Laketa", self.plain('oven_s'), t('oven_t'), t('oven_s'), extra=extra) + f'''<section class="pull" aria-label="{self.plain('oven_alt')}">
<div class="pin" aria-hidden="true"><canvas></canvas><div class="words"><p class="line">{t('exp_h').replace(' <i>', ' <span>').replace('</i>', '</span>')}</p></div>
<div class="pieces"><img src="/assets/home/shard-0.webp" alt=""><img src="/assets/home/shard-3.webp" alt=""><img src="/assets/home/shard-2.webp" alt=""><img src="/assets/home/shard-5.webp" alt=""></div>
<p class="endline">{t('oven_end')}</p></div>
<div class="still"><p>{t('oven_end')}</p><img src="/assets/home/room-m.webp" width="1589" height="2571" alt="" loading="lazy"></div>
</section>
<script type="module" src="/assets/home/oven.js"></script>
''' + self.close()


def not_found():
    p = Page('home', 'en')
    en, sl = (lambda k: T[k]['en']), (lambda k: T[k]['sl'])
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found · Te strani ni · Aleksander Laketa</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#162DE2">
<link rel="icon" href="/assets/home/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site/site.css">
</head>
<body class="lost">
<main class="close art">
<img class="heaven" src="/assets/home/heaven.webp" width="1216" height="1800" alt="">
<div>
<h1>{en('nf_t')}</h1>
<p>{en('nf_p')}</p>
<p class="act"><a class="go" href="/en/">{en('nf_l')}</a><a href="{CAL}">{en('nav_call')}</a></p>
<div lang="sl"><p>{sl('nf_t').replace('<i>', '').replace('</i>', '')} {sl('nf_p')}</p>
<p class="act"><a href="/sl/" hreflang="sl">{sl('nf_l')}</a></p></div>
</div>
</main>
</body>
</html>
'''


def sitemap():
    s = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    for p in PATHS.values():
        alt = ''.join(f'    <xhtml:link rel="alternate" hreflang="{h}" href="{SITE}{p[l]}"/>\n' for h, l in (('sl', 'sl'), ('en', 'en'), ('x-default', 'en')))
        for l in ('en', 'sl'): s += f'  <url>\n    <loc>{SITE}{p[l]}</loc>\n{alt}  </url>\n'
    return s + '</urlset>\n'


out = {'404.html': not_found(), 'sitemap.xml': sitemap()}
for key in PATHS:
    for lang in ('en', 'sl'):
        p = Page(key, lang); out[p.path.strip('/') + '/index.html'] = getattr(p, key)()
missing = [k for k, v in T.items() if not v['en'] or not v['sl']]
if missing: print('No Slovenian yet:', *missing); sys.exit(1)
stale = []
for name, text in out.items():
    f = os.path.join(ROOT, name)
    old = open(f, encoding='utf-8').read() if os.path.exists(f) else None
    if old != text:
        stale.append(name)
        if '--check' not in sys.argv: os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w', encoding='utf-8').write(text)
print(('Out of date: ' if '--check' in sys.argv else 'Wrote: ') + ', '.join(stale) if stale else 'All pages up to date.')
sys.exit(1 if stale and '--check' in sys.argv else 0)
