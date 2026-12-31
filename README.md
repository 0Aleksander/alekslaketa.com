# alekslaketa.com

My site: [alekslaketa.com](https://alekslaketa.com), in English at `/en/` and Slovenian at `/sl/`. Plain HTML, CSS and a little vanilla JavaScript. No framework, and nothing to build on Cloudflare.

## Layout

- `src/content.json`: every sentence on the site, English and Slovenian side by side. Edit words here.
- `src/build.py`: writes the pages in both languages, the 404 page and the sitemap. Run `python3 src/build.py` after an edit and commit the result. `--check` fails if a page is out of date.
- `en/`, `sl/`: the written pages. Home, experiments, the AI office, bread and the picture credits. Don't edit these by hand. Sections share the same ids in both languages, so switching language keeps your place.
- `assets/site/`: styles, the bread game, artwork, and the home page film (`film.js` decides what happens when, `stage.js` draws the engravings). Without WebGL or JavaScript, or with reduced motion, the film is a normal page with the same words. `assets/home/`: the original plates and older scripts.
- `src/og.html`: the share images. Screenshot each section at 1200 by 630.
- `_redirects`: `/` goes to `/en/`; older addresses go to where their subject lives now.
- `_headers`: security headers and caching.
- `*/obrtniki`, `*/saloni`, `*/trgovine`: example pages from the previous offer. They redirect to the home page and stay here for reference.

## Work on it

    python3 serve.py            # http://127.0.0.1:8791, with the live site's security rules and redirects
    python3 src/build.py --check
    node --test tests/          # the bread game's arithmetic

## Deploy

Hosted on Cloudflare Workers (static assets only, see `wrangler.jsonc`), git-connected. A push to `main` goes live within a minute. Every other pushed branch gets a preview URL. DNS, TLS and the `www` redirect also run through Cloudflare.
