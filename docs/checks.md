# Checks (27 November 2026, re-run after the poster, Privacy and owner fixes)

Run against `python3 -m http.server 8765 --bind 127.0.0.1`, using headless Google Chrome driven by
`tools/shoot.mjs` (DevTools protocol, a throwaway profile, cache disabled).

## Screenshots (full page)

- `docs/screens/home-390.png`, `home-768.png`, `home-1440.png`
- `docs/screens/404-390.png`, `404-1440.png`
- Hero only, as a visitor sees it 3 s after load (`--hero`): `hero-390.png` (the film playing),
  `hero-1440.png` (the poster; the film starts once you scroll it into view), and
  `hero-reduced-390.png`, `hero-reduced-1440.png` (reduced motion: the poster, nothing plays)

The hero posters are frame 66 of the film, after all three words of "Small steps count." have landed
(frame 60) and before the wave (70). The half-drawn "Small" in the first screenshots was the video's
own frame 0, because the screenshot script used to rewind the videos; it no longer does.

Live mode was checked in the first run (`download: 'live'` for one run, then restored), which showed
the "Download for Mac" link. The Privacy section is no longer in any shipped file: the served
`index.html` contains no "tracking" text (`docs/privacy-section.html` holds it).

## Every URL the page loads

At 390, 768 and 1440 px, after scrolling to the bottom so that every lazy image and video loads, the
union of all requests is below. **Every request goes to the page's own origin: zero third-party
hosts.**

```
/                                       /assets/img/companion-idle-poster.webp
/assets/css/site.css                    /assets/img/hero-poster-16x9.webp
/assets/css/tokens.css                  /assets/img/hero-poster-4x5.webp
/assets/fonts/Fraunces-Latin.woff2      /assets/img/history-after-400.webp
/assets/fonts/Nunito-Latin.woff2        /assets/img/step-journey-560.webp
/assets/icons/favicon-32.png            /assets/img/step-plan-560.webp
/assets/img/app-icon-96.webp            /assets/img/step-tick-560.webp
/assets/img/companion-butterfly-poster.webp   /assets/js/config.js
/assets/img/companion-doze-poster.webp        /assets/js/main.js
/assets/video/companion-butterfly.mp4   /assets/video/hero-16x9.mp4
/assets/video/companion-doze.mp4        /assets/video/hero-4x5.mp4
/assets/video/companion-idle.mp4
```

Chrome also reports three `data:image/svg+xml` entries. These are its built-in media-control icons
(the `controls` attribute is in the HTML for the no-JS case, and the script removes it), not network
requests. The `<meta>` Content-Security-Policy (`default-src 'self'`, `connect-src 'none'`) would block
any other origin anyway. The page sets no cookies and uses no storage or analytics.

With `prefers-reduced-motion: reduce`, **no video is requested at all** (390 and 1440 px). The
posters stay, and each video has a Play button.

## Page weight

File sizes of what is requested (KB, 1 KB = 1024 bytes). "Load" is before any scrolling, in a
900 px tall window; "scrolled" is after scrolling to the bottom.

| Width        | HTML | CSS  | JS  | Fonts | Images | Video  | Total    |
| ------------ | ---- | ---- | --- | ----- | ------ | ------ | -------- |
| 390 load     | 19.7 | 18.7 | 4.7 | 71.0  | 72.6   | 1119.5 | 1306     |
| 390 scrolled | 19.7 | 18.7 | 4.7 | 71.0  | 103.2  | 1183.5 | 1401     |
| 768 load     | 19.7 | 18.7 | 4.7 | 71.0  | 89.5   | 1307.5 | 1511     |
| 768 scrolled | 19.7 | 18.7 | 4.7 | 71.0  | 107.6  | 1371.5 | 1593     |
| 1440 load    | 19.7 | 18.7 | 4.7 | 71.0  | 89.5   | 0      | **204**  |
| 1440 scrolled| 19.7 | 18.7 | 4.7 | 71.0  | 107.6  | 1371.5 | 1593     |

- Each video has `preload="none"` and starts only when at least 35% of it is on screen (and the reader
  has not asked for reduced motion). At 1440 px the film sits just below that line, so the first load is
  204 KB. On phones and tablets the film is already on screen at load, so it starts right away.
- Hero film: `hero-16x9.mp4` 1920x1080, 1.41 MB; `hero-4x5.mp4` 1080x1350, 1.48 MB (H.264, no audio,
  32.3 s, 970 frames). Only one of them loads, picked by width. The Video column in the table above
  is from before this swap and was not re-measured; see "Final hero film" below.
- Companion clips: idle 15 KB, butterfly 31 KB, doze 18 KB (480x480, no audio).
- The clip posters (about 9 KB each) load at page load, because `poster` is not lazy.
- Not requested by the page itself: `og-image.jpg` (52 KB, for link previews), the 2x image variants
  (used on high-density screens), the 180/192/512 icons.

## Contrast

`python3 tools/contrast.py` checks every text and UI colour pair against the app's tokens. All pass.
The lowest text pair is Text Brown on Pale Sage at 4.82:1; the lowest UI pair is the focus ring on Pale
Sage at 4.95:1.

## Accessibility notes

- Landmarks: skip link, `header`, `nav`, `main`, `footer`; one `h1`, with `h2` per section.
- Alt text on every screenshot describes what it shows. Videos have labels, and the hero film has a
  text description.
- Focus is visible everywhere (Forest Green, 2 px, offset 2 px, as in the app).
- Motion: nothing plays under reduced motion. Every moving video has a Pause button (WCAG 2.2.2), and
  sound is off until the reader turns it on.

## Wording and Privacy pass (28 November 2026)

- Served with `python3 -m http.server 8765 --bind 127.0.0.1`, headless Chrome via `tools/shoot.mjs`.
- Requests at 390, 768 and 1440 px: every request to `127.0.0.1:8765` (the page's own origin), none
  external (the only non-http entries are inline `data:` icons from the video controls).
- `python3 tools/contrast.py`: all pairs pass.
- "tracking" appears once in `index.html`, in the Privacy heading. The footer has no such text.
- Section crops: `home-install-{390,1440}.png`, `home-privacy-{390,1440}.png`, `home-footer-{390,1440}.png`
  (`--sections=install,privacy,footer`).
- Not checked: the Open Graph tags were not fetched from the live site, and the Feedback link was not
  clicked (no external requests).

## Privacy moved into the FAQ (28 November 2026)

- The standalone Privacy section, its styles (`.privacy-card`, `.section--follow`) and its comment are
  gone from the page. No `#privacy` link existed. The statement is now the second FAQ entry.
- Requests at 390, 768 and 1440 px (local server, headless Chrome): all to the page's own origin.
- `python3 tools/contrast.py`: all pairs pass.
- "tracking" appears once in `index.html`, inside that FAQ answer. Not found in CSS, JS or `404.html`.
- Screenshots: `docs/screens/home-faq-{390,1440}.png` (`--sections=faq`). The earlier
  `home-privacy-*.png` crops were removed because that section no longer exists.

## Final hero film, v4 loops (28 November 2026)

The hero is now the final render from `little-steps-launch/renders/site-v4/` (copied, not re-encoded;
that folder was only read). `tools/build_assets.py` copies the same files and builds the posters and
`og-image.jpg` from `poster-*.png`.

- Weights (limit 1.5 MB = 1,500,000 bytes, checked after copying): `hero-16x9.mp4` 1,409,732 bytes
  (1.41 MB), `hero-4x5.mp4` 1,477,810 bytes (1.48 MB). Both pass. Both are byte-identical to the source.
- `ffprobe`: H.264, 970 frames, 30 fps, 32.33 s, no audio stream (16:9 is 1920x1080, 4:5 is 1080x1350).
  In Chrome `webkitAudioDecodedByteCount` is 0.
- Posters: `hero-poster-16x9.webp` (1280x720, 72 KB), `hero-poster-4x5.webp` (720x900, 53 KB), from the
  v4 poster frame (frame 100: "64 to do. Your list grows. Your day shrinks. Start small."). The
  site uses WebP, so the supplied `.jpg`/`.png` posters are not copied into it. `og-image.jpg` is
  rebuilt from the 16:9 poster (1200x630, 123 KB).
- Removed: the old v2 hero loops and posters (replaced in place, same file names), the "Turn sound
  on" button (the loops have no audio), and the `controls` attribute (the script removed it anyway;
  the video is invisible without JavaScript). The Play/Pause button stays (WCAG 2.2.2).
- Text: caption "32 seconds" (was 39), the hidden film description and the poster alt text now match
  the new film.
- `node --experimental-websocket tools/film-check.mjs http://127.0.0.1:8765/ docs/screens`, headless
  Chrome, a local server that supports HTTP Range requests (Python's `http.server` does not, and
  then seeking in a video fails), at 1440, 768 and 390 px:
  - Requests (on load and after scrolling to the film): all to `127.0.0.1:8765`, zero third-party.
    The 390 px load makes 18 requests, 768 px 17, 1440 px 19; the video is one of them. The only
    non-http entries are inline `data:` icons from the companion clips' controls.
  - Console: no errors, no failed requests, no exceptions at any width.
  - Attributes at run time: muted, loop, playsinline, `controls` false, plays by itself once the film
    is on screen, the right file per width (16:9 at 768 and 1440, 4:5 at 390).
  - Reduced motion: no hero video requested, the video stays paused at 0 s, the poster is shown.
  - JavaScript off: the poster loads (right shape per width) and the video is at opacity 0.
  - Loop: playing from 0.3 s before the end, the clip wraps from 32.29 s to the start by itself, keeps
    playing, and never fires `ended`. The last frame is the "Little Steps / Free for Mac." lockup and
    frame 0 is the "6 to do" card, so the restart is a hard cut, not a crossfade (seen in frames 940,
    969 and 0 pulled with `ffmpeg`).
  - Screenshots, film frame only: `docs/screens/film-{1440,768,390}-poster.png` (reduced motion,
    nothing playing), `-mid.png` (playing, paused at 16 s), `-nojs.png` (JavaScript off).
- Not run: Safari or Firefox, a real phone, the full-page screenshots and page-weight table above, and the
  live host (Range requests were checked only against the local test server).
- **The film now shows "No account. No tracking." on screen** (about 28 s into the loop, 4:5 and 16:9).
  `docs/site-open-items.md` says the privacy claim waits for a longer check and the FAQ answer is
  deliberately narrower. Decide before this ships; see the PR.

## Hero caption and "Watch with sound" (28 November 2026)

- Caption: "A tiny friend for your small wins." (was "The Little Steps film, 32 seconds."). The hidden
  film description now says the page shows a silent loop, that the button plays the whole film (about
  33 seconds) with its music and sounds, and that its last frame adds a credit line (checked on
  frame 33 s of the 16:9 file). The poster alt text is unchanged and still matches the poster.
- New: a "Watch with sound" button under the caption. It plays `assets/video/film-16x9.mp4` (768 px and up)
  or `film-4x5.mp4` (below 768 px) from 0 s, with sound. Both are copied byte for byte from
  `little-steps-launch/renders/site-v4/` (5,417,642 and 3,973,247 bytes; that folder was only read).
  `ffprobe`: H.264 + AAC, 33.33 s.
- The film is a second `<video id="film-video" preload="none">` with no `src` and no `<source>`. The
  script sets `src` on click, so nothing loads before it. While the film plays the loop is paused;
  controls are "Pause the film" / "Play the film" and "Back to the loop" (Escape does the same). When
  the film ends the page goes back to the silent loop by itself. A visually hidden `role="status"`
  `aria-live="polite"` line announces each change.
- Without JavaScript the button row is `display: none`: the poster is all there is.

### Run (Node test server with Range support, headless Chrome, `tools/sound-check.mjs`)

`node tools/serve.mjs` (127.0.0.1:8766) then, once per width,
`WIDTHS=<w> node --experimental-websocket tools/sound-check.mjs http://127.0.0.1:8766/ docs/screens`.
One Chrome per width because after JavaScript is switched off and on again the renderer hung when the
next width began in the same process (it hung every time; cause not investigated).

| Check | 1440 | 768 | 390 |
| --- | --- | --- | --- |
| Requests on load | 16 | 17 | 15 |
| Film files requested on load, or after scrolling the film into view | 0 | 0 | 0 |
| File requested after the click | film-16x9.mp4 | film-16x9.mp4 | film-4x5.mp4 |
| Other requests after the click | favicon-32.png (own origin) | same | same |
| Third-party requests (load and click) | 0 | 0 | 0 |
| Console errors, exceptions, failed requests | 0 | 0 | 0 |
| JavaScript off: button hidden, poster shown | yes (16x9) | yes (16x9) | yes (4x5) |

- Before the click the film element has no `src`, no `<source>`, `preload="none"`, `networkState` 0.
- Keyboard only, real key events (Tab, Enter, Space, Escape): Tab reaches "Watch with sound" (7 tabs
  at 1440 and 768, 4 at 390, because the header nav is hidden there); Enter starts the film and moves
  focus to "Pause the film"; Space pauses ("The film is paused.") and resumes; Tab reaches "Back to
  the loop"; Enter returns, focus lands on "Watch with sound" and the loop plays again; Escape also
  returns. The focus ring was 2 px solid on all three buttons (`:focus-visible` matched).
- While the film plays: `muted` false, volume 1, the loop `paused` true, the status line reads
  "Playing the film with sound." At the end of the film (seeked to 0.6 s before the end): status
  "The film has ended. Back to the silent loop.", the loop plays, focus is on "Watch with sound".
- Reduced motion: on load the loop is paused and neither hero file nor film file is requested; a real
  click on "Watch with sound" plays the film; "Back to the loop" returns to the poster with the loop
  still paused.
- Range requests (Node server log): the browser asks `Range: bytes=0-` and gets `206` for the film
  at all three widths. By hand: `bytes=0-99` 206, `bytes=100-199` 206 with `Content-Range: bytes 100-199/3973247`,
  `bytes=99999999-` 416. No other range requests were needed; the end-of-film test seeked within the
  buffered data.
- Screenshots (film figure including caption and buttons): `docs/screens/sound-{1440,768,390}-loop.png`
  (silent loop, button shown), `-film.png` (film playing, at 8 s), `-nojs.png` (JavaScript off).
- Weight on load: no new request and no new media bytes at any width. The text files grew:
  HTML +957 B, JS +3,415 B, CSS +708 B (raw 5,080 B; gzip level 9: +1,221 B, 1.2 KB). So the page is
  not literally unchanged in weight: by about 1.2 KB compressed, and the film's 5.4 MB / 4.0 MB stays off
  the load path.
- Not run: Safari, Firefox, a real phone, audible playback (Chrome ran muted at the OS level, but the
  element was unmuted and decoded audio), the live host, and the full-page screenshots and page-weight
  table of the earlier sections.

## Download goes live (28 November 2026)

`config.js` is now `download: 'live'`. The two Download buttons (hero, Install step 1) are plain
`<a href>` links in `index.html`; the script no longer builds them. Release:
[release-1.0.0](https://github.com/Prasanna-KS-85/little-steps-site/releases/tag/release-1.0.0), one asset
`Little-Steps.dmg`, 119,034,251 bytes, sha256 `eefecf6e55050e87819c7991ecea8676d149686a54a057102ac7a346e14c3e35`
(the release notes list it under "Checksum").

Copy changes: hero note "Free for Mac · Apple silicon (M1 or newer) · macOS 13 Ventura or later" (Apple
silicon was "Apple Silicon Mac", "Free for Mac" was only in the film), the "Tested on macOS 27…" note kept,
a quiet line "About 119 MB · Release notes and checksum" under it, and the same notes link under the Install
button ("M1 or later" there is now "M1 or newer"). Nothing else on the page said "soon": no footer, FAQ,
Open Graph or meta text mentioned it.

### Run (`node tools/serve.mjs`, then `WIDTHS=<w> node --experimental-websocket tools/download-check.mjs http://127.0.0.1:8766/ docs/screens`, headless Chrome, one per width)

| Check | 1440 | 768 | 390 |
| --- | --- | --- | --- |
| Both Download hrefs equal the expected URL exactly | yes | yes | yes |
| Requests on load (to the page's own origin) | 16 | 21 | 16 |
| Third-party requests | 0 | 0 | 0 |
| Console errors, exceptions, failed requests | 0 | 0 | 0 |
| Horizontal scroll | none | none | none |
| Tab reaches hero button (real key events); `:focus-visible` matches; ring | 6 tabs, 2 px solid Forest Green, offset 2 px | same | 3 tabs, same |
| JavaScript off: both links present, real `<a>`, correct href, visible | yes | yes | yes |
| Footer feedback link, real click | lands on `github.com/Prasanna-KS-85/little-steps-site/issues` ("Issues · Prasanna-KS-85/little-steps-site") | same | same |

- The request count at load varies between runs (16 to 21): the hero loop may or may not have started
  within the 2.5 s wait. The table is the last run; every run had zero third-party requests.
- `curl -sIL https://github.com/Prasanna-KS-85/little-steps-site/releases/latest/download/Little-Steps.dmg`:
  302 to `…/releases/download/release-1.0.0/Little-Steps.dmg`, 302 to `release-assets.githubusercontent.com`,
  then **HTTP/2 200, content-length 119034251**. The release-notes page and the Issues page also end 200.
- `gh release view release-1.0.0`: asset digest `sha256:eefecf6e…c3e35`, size 119034251, not a draft or
  prerelease.
- `python3 tools/contrast.py`: all pairs pass.
- Screenshots: `docs/screens/download-hero-{1440,768,390}.png` (top of the page with the live button),
  `download-install-*.png` (Install step 1), `download-focus-*.png` (keyboard focus on the hero button),
  `download-hero-nojs-*.png` (JavaScript off).
- The download itself is a normal click-through navigation to github.com; the page makes no request for it.
  The Content-Security-Policy does not restrict link navigation, so it is unaffected.
- Not run: clicking Download and opening the downloaded `.dmg` (headless Chrome would save a 119 MB file; the
  link was checked with curl and by its href instead), the `'soon'` fallback in the script (only read, not
  executed), Safari, Firefox, a real phone, and the hosted site (checked on the local server only).

## Tested-on line: macOS 26 and 27 (28 November 2026)

**Owner-reported, not run here.** On 2026-11-28 the owner installed and ran the live download on a second
Apple silicon MacBook Air with macOS 26.2 (Tahoe), and the checksum matched
`eefecf6e55050e87819c7991ecea8676d149686a54a057102ac7a346e14c3e35`. Earlier tests were on macOS 27.0.1.

- Hero note now reads "Tested on macOS 26 and 27 (Apple silicon). Built for macOS 13 or later." (`index.html`).
  The release-1.0.0 notes carry the same line; only that line changed, the asset is untouched (one asset,
  119,034,251 bytes).
- Left as is on purpose: the FAQ privacy sentence ("…watched the app's connections for several minutes on
  macOS 27"), `docs/privacy-section.html` and `docs/site-open-items.md`, because that connection check was
  done on macOS 27 only.
- Nothing in `config.js`, the meta description or the Open Graph text mentions the tested-on version.
- Page check run here (`tools/download-check.mjs`, local server, headless Chrome, 390 and 1440 px): no console
  errors or failed requests, zero requests outside the page's own origin, no horizontal scroll, both Download
  hrefs unchanged. The hero screenshots `docs/screens/download-hero-{390,1440}.png` (and the focus and no-JS
  ones the script also rewrites) were retaken and show the new note.

## Contact line in the hero note and a FAQ entry (28 November 2026)

- Hero note card (`index.html`, `assets/css/site.css`): a second line "Got a question or some feedback? Say hi:" with two
  small pill links, **LinkedIn** (`https://www.linkedin.com/in/prasanna-kumar-k-s/`) and **Instagram**
  (`https://www.instagram.com/prasanna__85/`). Both open in a new tab with `rel="noopener noreferrer"` and the
  accessible names "Message Prasanna on LinkedIn (opens in a new tab)" and "… on Instagram (opens in a new tab)".
  No icons, no email address anywhere. The pill type is 14 px, the note text 15 px.
- FAQ: new last entry "How can I ask a question or send feedback?" (LinkedIn and Instagram links as above, and the
  GitHub Issues link, same target as the footer link). The footer feedback link is unchanged.
- Layout: from 768 px the note card is 44 rem wide instead of 30 rem, so the note text stays at two lines and the new
  line fits without a taller hero. The Download button did not move (same top and left at 1440, 768 and 390 px).

Run with `node tools/serve.mjs 8766 &` then `WIDTHS=<w> node --experimental-websocket tools/contact-check.mjs http://127.0.0.1:8766/ docs/screens`
(headless Chrome, real Tab key events; the links are never clicked, they leave the site).

| Check | 1440 px | 768 px | 390 px |
|---|---|---|---|
| Hero section height, before → after | 1551.2 → 1555.0 px (+3.8) | 1247.6 → 1251.3 px (+3.7) | 1387.9 → 1436.6 px (+48.7: the line wraps on a phone, allowed) |
| Download button top / left, before → after | 555 / 618.2, unchanged | 456.8 / 282.2, unchanged | 482.9 / 93.2, unchanged |
| All four contact links (2 hero, 2 FAQ): href exact, `target`, `rel`, accessible name | yes | yes | yes |
| JavaScript off: the same four links present, correct, visible | yes | yes | yes |
| Requests on load / outside the page's own origin | 16 / 0 | 18 / 0 | 16 / 0 |
| Console errors, exceptions, failed requests | 0 | 0 | 0 |
| Horizontal scroll | none | none | none |
| Tab order in the hero | … Download, Release notes, LinkedIn, Instagram, Play the film … | same | same (no nav links on a phone) |
| Focus ring on each pill (`:focus-visible` matches) | 2 px solid Forest Green, offset 2 px | same | same |

- Screenshots: `docs/screens/contact-hero-{1440,768,390}.png` (hero with the note), `contact-faq-{1440,768,390}.png`
  (the new FAQ entry; the FAQ is a plain list, so every entry is always open), `contact-focus-{linkedin,instagram}-{1440,768,390}.png`
  (keyboard focus on each pill).
- `python3 tools/contrast.py`: all pairs pass. Pill text, Forest Green `#526b55` on Warm Cream `#f7f4ec` (the pill
  background), is **5.32:1** (WCAG AA needs 4.5:1). The note text it sits beside, Text Brown on Soft Ivory, is 5.59:1.
  The pill's hairline border is decoration; the ring on focus is 5.32:1 against the page (needs 3:1).
- Not run: clicking the links (they leave the site), Safari, Firefox, a real phone, a screen reader, and the hosted
  site (local server only). The older `download-hero-*.png` screenshots still show the hero without the contact line.

## Vercel Web Analytics (page views only), 29 November 2026

The owner decided on 2026-11-29 to count visits, which **changes the earlier rule "no analytics"**. Everything else
stays: every request must still go to the page's own origin.

**What the docs say** (vercel.com/docs/analytics, quickstart, package, privacy-policy, limits-and-pricing; read the same day):
no cookies; visitors are told apart by a hash that resets daily; stored per view are time, URL, referrer, country,
region, city, OS, browser and device type; bots are filtered by user agent. **Not in the docs:** Do Not Track (no
mention anywhere), localStorage. The plain-HTML snippet in the docs gives the script path only as `/<unique-path>/script.js`,
so the path was not taken from the docs: it is the one the dashboard's `inject()` uses, read from the `@vercel/analytics`
2.0.1 source (`/_vercel/insights/script.js`; the script itself posts to `/_vercel/insights/view`). Hobby plan: 50,000
events a month (page views count), 1 month of reporting, **no custom events**. None are used.

**What was added** (`index.html` only): the `window.va` queue line, `<script defer src="/_vercel/insights/script.js">`.
No npm package, no custom events, no debug script from `cdn.vercel-insights.com`.
**CSP change (the only one):** `script-src 'self'` → `script-src 'self' 'sha256-6+AmyFiEFMAU4fbYkttRRlWQ23FuyaT1Cx9YOz4CSCw='`
(the hash of the inline queue line, so no `'unsafe-inline'`), and `connect-src 'none'` → `connect-src 'self'` (the
beacon is a same-origin POST). `404.html` is unchanged and has no analytics.

Checked with `node --experimental-websocket tools/analytics-check.mjs <preview url> <share url>` (headless Chrome, a
fresh profile per run) on the Vercel preview of the `analytics` branch:

| Check | Result |
|---|---|
| `GET /_vercel/insights/script.js` | 200, `application/javascript; charset=utf-8` |
| Beacon | `POST /_vercel/insights/view`, 200, same origin. Body: page URL, script version, empty referrer |
| Hosts contacted | 1 (the preview's own origin). Zero third-party |
| Set-Cookie headers, `document.cookie`, new cookies | none, empty, none (the only cookie is Vercel's own `_vercel_jwt` access cookie for the protected preview, present before the page loaded) |
| localStorage, sessionStorage keys, before and after load | none, none |
| Console errors, warnings, exceptions | 0 |
| Page and film | same title, 8 FAQ entries (7 before the new one), Download link, 5 videos requested as before; `tools/film-check.mjs` (local) unchanged: plays, wraps, reduced motion no video, no-JS poster |
| JavaScript off | page text, FAQ, Download link all present; the analytics script never runs |

- **Headless Chrome is ignored by the script** (it returns early when `navigator.webdriver` is set or the user agent
  contains "Headless"), so a plain headless run sends **no beacon**. The beacon was seen in a second run with
  `navigator.webdriver` forced false and the user agent without "Headless". That is a test aid, not what visitors do.
- The script writes `localStorage` key `__va_attribution` only for its identify/group calls, which this page never makes,
  and sets a cookie only if `enableCookie` is called, which it is not. Neither appeared.
- Locally (`tools/serve.mjs`) `/_vercel/insights/script.js` is a 404 (it exists only on Vercel), so the film check shows
  that one console message there. The preview shows none.
- Not checked: Do Not Track and Global Privacy Control behaviour (the docs are silent), the production domain, Safari
  and Firefox, ad blockers (which will hide some visits), and what Vercel's servers log.

## Companion section: six clips (29 November 2026)

Three clips added to "Meet the companion": **Hello!** (wave), **A little walk**, **A little sip**. Order is now Just being
there, Hello!, A little walk, A little sip, A butterfly visit, A little doze. The three existing titles and captions, the
section intro and the footer line are unchanged. New captions, as given: "Click him and he waves.", "Every few minutes he
wanders about a bit.", "Now and then he takes a sip from his flask."

- **Assets** (`tools/build_assets.py`, new `extra_loops()`): the three mp4 files are copied byte for byte from
  `~/little-steps-launch/renders/site-companion/` (480 x 480, H.264, no audio, 120 / 360 / 240 frames; sizes 18,744 /
  52,042 / 27,752 B), and the three 480 x 480 PNG posters are converted to WebP at quality 82 with the same `save_webp`
  call as the existing ones (8,486 / 8,778 / 8,588 B). The source folder was only read. After a full run of the script
  the SHA-256 of **all 34 other files under `assets/`, plus `og-image.jpg` and `favicon.ico`, is unchanged**, including the six
  existing companion files.
- **Markup**: same `li > figure.loop > .loop-frame > video + button` structure, `preload="none"`, `poster`, `width`/`height`,
  the same `data-loop` mechanism. Accessible names of the Pause buttons come from `data-loop` ("Pause the wave loop",
  "... walk loop", "... sip loop"; the existing "idle", "butterfly", "doze"), so all six are distinct. Video labels
  (alt text): wave "The companion smiles with its eyes closed and waves one hand"; walk "The companion wanders a few small
  steps and comes back to where it stood"; sip "The companion lifts a small flask to its mouth and takes a sip". They were
  written after looking at frames of each clip.
- **Layout** (`assets/css/site.css`, `.loops`): 1 column below 640 px (the existing clip-beside-caption phone layout),
  2 columns from 640 px (3 rows), 3 columns from 960 px (2 rows). Gaps are unchanged (24 px between columns, 24 px between
  rows from 640 px; 32 px in the phone list).

Run with `node tools/serve.mjs 8766 &` then `WIDTHS=<w> node --experimental-websocket tools/companion-check.mjs http://127.0.0.1:8766/ docs/screens`
(headless Chrome, a fresh profile per width, cache off, real Tab/Enter/Space key events). The same script was run on
`main` (second server, port 8767) for the "before" numbers.

| Check | 1440 px | 768 px | 390 px |
|---|---|---|---|
| Layout: columns x rows | 3 x 2 | 2 x 3 | 1 x 6 |
| Clip frame size (before) | 325.3 px (325.3) | 333.6 px (214.4: 3 columns before) | 147 px (147) |
| Gaps column / row | 24 / 24 px | 24 / 24 px | n/a / 32 px |
| Horizontal scroll | none | none | none |
| Hosts contacted (all requests, video included) | 1 (the page's own origin) | 1 | 1 |
| Console errors / exceptions / failed requests | only the local 404, see below | same | same |
| Tab reaches all 6 Pause buttons in page order | yes | yes | yes |
| Enter pauses (name becomes "Play ..."), Space plays again | 6 of 6 | 6 of 6 | 6 of 6 |
| Mouse click pauses and plays again | 6 of 6 | 6 of 6 | 6 of 6 |
| Focus ring (`:focus-visible` matches) | 2 px solid Forest Green, offset 2 px | same | same |
| Reduced motion: clips requested / playing | 0 / 0, six posters, all buttons "Play" | same | same |
| JavaScript off: clips requested, posters visible | 0, six of six | same | same |

Width boundaries (layout and click test only): 639 px 1 column, 640 px 2 columns, 959 px 2 columns, 960 px 3 columns; no
horizontal scroll at any of them.

**Requests** (the full list at load is the previous list plus the three new posters, nothing else):

```
on load (no scrolling), 1440 px, 21 requests            added by this change
/  tokens.css  site.css  Fraunces  Nunito  config.js  main.js  favicon-32.png  app-icon-96.webp
sprout-36.png  hero-poster-16x9.webp  step-plan-560.webp  /_vercel/insights/script.js (404 locally, see below)
companion-idle-poster.webp  companion-butterfly-poster.webp  companion-doze-poster.webp
companion-wave-poster.webp  companion-walk-poster.webp  companion-sip-poster.webp   <- 3 new posters
after scrolling to the section, 1440 px (3 clips in view): + companion-idle.mp4, companion-wave.mp4, companion-walk.mp4
390 and 768 px (4 clips in view): + companion-sip.mp4;  butterfly and doze load only when they come into view
```

The posters are requested on load (as the existing three always were: the `poster` attribute is not lazy). **No clip is
requested on load, and a clip is requested only when at least 35% of it is on screen** (the existing observer, unchanged).

**Added weight** (body bytes, no compression, local server; the hero film is not counted: still downloading when sampled,
identical on both sides):

| | On load | After scrolling to the section | After every clip has played |
|---|---|---|---|
| Three new posters | +25.2 KB | +25.2 KB | +25.2 KB |
| HTML (new markup, +2.3 KB) and CSS (+0.2 KB) | +2.5 KB | +2.5 KB | +2.5 KB |
| Clips fetched | 0 | `main` fetched idle, butterfly, doze (64.0 KB) once the section was in view. Now 1440 px: idle, wave, walk (83.6 KB, +19.6 KB); 390 and 768 px: idle, wave, walk, sip (110.7 KB, +46.7 KB). The rest wait until they are on screen | wave 18.3 + walk 50.8 + sip 27.1 = +96.2 KB |
| **Total** | **+27.7 KB** (277.3 vs 249.6 KB at 1440; the same +27.7 at 390 and 768) | measured: 1440 px +47.3 KB, 768 px +74.4 KB, 390 px +74.4 KB | about +124 KB |

Load weight grew by the three posters (25.2 KB) plus 2.5 KB of HTML and CSS; nothing else. (Vercel compresses HTML and CSS.)

Screenshots of the section: `docs/screens/companion-1440.png`, `companion-768.png`, `companion-390.png`.

- **The one console message** is `GET /_vercel/insights/script.js` returning 404. It exists only on Vercel (Web Analytics,
  added 29 November) and `tools/serve.mjs` cannot serve it. It appears identically on `main`, so it is not new; the
  Vercel preview of this branch is where it should not appear (see the PR).
- Not run: Safari, Firefox, a real phone, VoiceOver, 1024 and 1920 px, the hosted site. The Pause button names and video labels were checked in the
  DOM, not read aloud by a screen reader.
