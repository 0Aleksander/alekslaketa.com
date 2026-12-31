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
    'pictures': {'en': '/en/pictures/', 'sl': '/sl/slike/'},
    'bread': {'en': '/en/experiments/bread/', 'sl': '/sl/poskusi/kruh/'},
}
MARK = '<svg viewBox="0 0 400 400" fill="currentColor" aria-hidden="true">' + open(os.path.join(ROOT, 'src/mark.txt')).read().strip() + '</svg>'
F = '/assets/fonts/'


class Page:
    def __init__(self, key, lang):
        self.key, self.l, self.o = key, lang, 'sl' if lang == 'en' else 'en'
        self.path, self.other = PATHS[key][lang], PATHS[key][self.o]

    # Words like e-pošta and 15-minute stay on one line.
    def t(self, k): return re.sub(r'(?<![\w-])(e-pošt\w*|15-minut\w*|AI-\w+|day-long)', r'<span class="nb">\1</span>', T[k][self.l]) if not k.startswith('g_') else T[k][self.l]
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
<a class="name" href="{self.to('home')}">{MARK}<span>Aleksander Laketa</span></a>
<nav aria-label="{self.t('nav_label')}">
<a class="wide" href="{self.to('home', 'how')}">{self.t('nav_how')}</a>
<a class="mid" href="{self.to('archive')}"{' aria-current="page"' if self.key == 'archive' else ''}>{self.t('nav_exp')}</a>
<a class="wide" href="{self.to('home', 'about')}">{self.t('nav_about')}</a>
<a class="go small" href="{CAL}">{self.t('nav_call')}</a>
</nav>
{self.lang()}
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
<ul><li><a href="{LI}">LinkedIn</a></li><li><a href="{GH}">GitHub</a></li><li><a href="{SUB}">Substack{' (v angleščini)' if self.l == 'sl' else ''}</a></li><li><a href="{self.to('archive')}">{self.t('nav_exp')}</a></li><li><a href="{self.to('pictures')}">{self.t('pic_nav')}</a></li><li>{self.lang()}</li></ul>
<p class="giant" aria-hidden="true">Laketa</p>
</footer>
</body>
</html>
'''

    def loaves(self):
        return f'<p class="four" role="img" aria-label="{self.plain("bread_third")}">' + ''.join(f'<img{" class=mine" if i == 2 else ""} src="/assets/home/loaf.webp" width="280" height="260" alt="" loading="lazy">' for i in range(4)) + '</p>'

    def home(self):
        t = self.t
        pre = '<link rel="preload" href="/assets/site/sky-m.webp" as="image" media="(max-aspect-ratio: 105/100)">\n<link rel="preload" href="/assets/site/sky-d.webp" as="image" media="(min-aspect-ratio: 105/100)">\n' + f'<link rel="preload" href="{F}pinyon-script-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="modulepreload" href="/assets/site/stage.js">\n<script type="module" src="/assets/site/film.js"></script>\n'
        job = lambda i: f'<div class="cap job j{i}"><img src="/assets/site/job-{i}.webp" width="640" height="640" loading="lazy" alt=""><div><h2>{t(f"j{i}")}</h2><p>{t(f"j{i}p")}</p></div></div>'
        step = lambda i: f'<li><h3>{t(f"w{i}")}</h3><p>{t(f"w{i}p")}</p></li>'
        peek = lambda key, img, w, h, q: f'<a href="{key}" aria-label="{self.plain(q)}"><img src="{img}" width="{w}" height="{h}" loading="lazy" alt=""></a>'
        return self.head(t('home_title'), self.plain('home_desc'), pre) + f'''<body class="home">
{self.top()}
<main id="main" tabindex="-1">
<section class="film" aria-label="{self.plain('film_label')}">
<div class="pin">
<div class="sky" aria-hidden="true"><picture><source media="(max-aspect-ratio: 105/100)" srcset="/assets/site/sky-m.webp" width="1000" height="1126"><img src="/assets/site/sky-d.webp" width="1500" height="1197" alt="" fetchpriority="high"></picture></div>
<canvas aria-hidden="true"></canvas>
<div class="shards" aria-hidden="true"><img src="/assets/home/shard-0.webp" width="420" height="420" alt=""><img src="/assets/home/shard-2.webp" width="420" height="420" alt=""><img src="/assets/home/shard-5.webp" width="420" height="420" alt=""></div>
<div class="say">
<h1>{t('h1')}</h1>
<p>{t('lead')}</p>
<p class="act"><a class="go" href="{CAL}">{t('cta')}</a><a href="{self.to('archive')}">{t('cta2')}</a></p>
</div>
<div class="caps">
<div class="cap f1"><h2>{t('f1')}</h2></div>
<div class="cap f2"><h2>{t('f2')}</h2><p>{t('f2p')}</p><picture><source media="(max-width: 899px)" srcset="/assets/site/kitchen-m.webp"><img src="/assets/site/kitchen-d.webp" width="3382" height="1715" loading="lazy" alt="{self.plain('film_alt')}"></picture></div>
{job(1)}
{job(2)}
{job(3)}
{job(4)}
</div>
</div>
</section>

<section class="how" id="how" aria-labelledby="how-h">
<h2 id="how-h">{t('how_h')}</h2>
<ol>{step(1)}{step(2)}{step(3)}{step(4)}</ol>
<img src="/assets/site/peel.webp" width="1000" height="1000" loading="lazy" alt="">
</section>

<section class="about" id="about" aria-labelledby="about-h">
<figure><img src="/assets/site/aleks-wide-1400.webp" srcset="/assets/site/aleks-wide-800.webp 800w, /assets/site/aleks-wide-1400.webp 1400w" sizes="(max-width: 820px) 100vw, 54vw" width="1400" height="1291" loading="lazy" alt="{self.plain('c_me_alt')}"><figcaption>{t('photo_cap')}</figcaption></figure>
<div><h2 id="about-h">{t('about_h')}</h2><p>{t('about_1')}</p><p>{t('about_2')}</p><p>{t('about_3')}</p></div>
</section>

<section class="exp" id="experiments" aria-labelledby="exp-h">
<div><h2 id="exp-h">{t('exp_h')}</h2><p>{t('exp_home')}</p><p class="act"><a class="go" href="{self.to('archive')}">{t('exp_go')}</a></p></div>
<div class="peek">{peek(self.to('office'), '/assets/site/babel-m.webp', 640, 806, 'q_office')}{peek(self.to('bread'), '/assets/home/loaf.webp', 280, 260, 'q_bread')}{peek(self.to('archive', 'boat'), '/assets/site/boat-ink.webp', 1000, 775, 'q_boat')}{peek(self.to('archive', 'log-tool'), '/assets/site/waiting-ink.webp', 760, 994, 'q_tool')}</div>
</section>
<section class="next"><picture><source media="(max-width: 820px)" srcset="/assets/home/bridge-m.webp"><img src="/assets/home/bridge-d.webp" width="2313" height="1835" loading="lazy" alt="{self.plain('bridge_alt')}"></picture>
<div><h2><a href="{self.to('archive', 'bridge')}">{t('x_bridge')}</a></h2><p>{t('bridge_tag')}</p></div></section>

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
        def row(key, pic, id_='', href='', body=(), more='more'):
            q = f'<a href="{href}">{t("q_" + key)}</a>' if href else t('q_' + key)
            tail = f'<p class="go-on" aria-hidden="true">{t("more")}</p>' if href else f'<details><summary>{t(more)}</summary>{"".join(f"<p>{t(b)}</p>" for b in body)}</details>'
            return f'<article class="ask"{f" id={chr(34)}{id_}{chr(34)}" if id_ else ""}>{pic}<div><h2>{q}</h2><p class="verdict">{t("a_" + key)}</p><p>{t("p_" + key)}</p>{tail}</div></article>\n'
        img = lambda n, w, h, alt: f'<img src="/assets/site/{n}.webp" width="{w}" height="{h}" loading="lazy" alt="{self.plain(alt)}">'
        return self.sub(t('arch_title'), self.plain('arch_desc'), t('exp_h'), t('arch_p'), back=False) + '<div class="asks">\n' + (
            row('office', img('babel', 1100, 1386, 'office_alt').replace('loading="lazy"', 'srcset="/assets/site/babel-m.webp 640w, /assets/site/babel.webp 1100w" sizes="(max-width: 820px) 60vw, 34vw" fetchpriority="high"'), href=self.to('office'))
            + row('bread', self.loaves(), href=self.to('bread'))
            + row('boat', img('boat-ink', 1000, 775, 'boat_alt'), 'boat', body=('boat_p1', 'boat_p2', 'boat_p3'))
            + row('tool', img('waiting-ink', 760, 994, 'tool_alt'), 'log-tool', body=('tool_p1', 'tool_p2'))
            + row('bridge', img('bridge-ink', 1100, 873, 'bridge_alt'), 'bridge', body=('bridge_p1', 'bridge_p2'), more='more_plan')
        ) + '</div>\n' + self.close()

    def pictures(self):
        t, C, W = self.t, 'https://commons.wikimedia.org/wiki/File:', 'https://wellcomecollection.org/works/'
        plates = (
            ('sky', '/assets/site/whole-sky.webp', 900, 754, C + 'Flammarion.jpg'), ('kitchen', '/assets/site/whole-kitchen.webp', 1200, 644, W + 'x4gb84aq'),
            ('babel', '/assets/site/whole-babel.webp', 900, 1120, C + 'Confusion_of_Tongues_(89393754).jpg'), ('fish', '/assets/site/whole-fishermen.webp', 900, 520, W + 'm9ry2gsw'),
            ('old', '/assets/site/whole-old-man.webp', 800, 1259, W + 'guaymybm'), ('bridge', '/assets/site/whole-bridge.webp', 900, 997, C + 'Ludwig_Michalek_-_Gradnja_solkanskega_mostu.jpg'),
            ('loaf', '/assets/home/loaf.webp', 280, 260, 'https://archive.org/details/pompeiiitshistor00dyeriala'), ('me', '/assets/site/aleks-wide-800.webp', 800, 738, ''),
        )
        alts = {'babel': 'office_alt', 'fish': 'boat_alt', 'old': 'tool_alt', 'bridge': 'bridge_alt', 'kitchen': 'film_alt', 'me': 'c_me_alt'}
        one = lambda k, src, w, h, url: f'<figure class="p-{k}"><div><img src="{src}" width="{w}" height="{h}" loading="lazy" alt="{self.plain(alts.get(k, "c_" + k))}"></div><figcaption><h2>{t("c_" + k)}</h2><p>{t(f"c_{k}_by")}</p>' + (f'<p><a href="{url}" aria-label="{t("pic_src")}: {self.plain("c_" + k)}">{t("pic_src")}</a></p>' if url else '') + '</figcaption></figure>\n'
        return self.sub(t('pic_title'), self.plain('pic_desc'), t('pic_h'), t('pic_p'), back=False) + '<div class="plates">\n' + ''.join(one(*p) for p in plates) + '</div>\n' + self.close()

    def office(self):
        t = self.t
        art = '<picture><source media="(max-width: 820px)" srcset="/assets/site/babel-m.webp" width="640" height="806">' + f'<img src="/assets/site/babel.webp" width="1100" height="1386" alt="{self.plain("office_alt")}"></picture>\n'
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
<p><a href="{SUB}/p/i-sold-bread-against-three-ais-everybody">{t('bread_sub')}</a></p>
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
