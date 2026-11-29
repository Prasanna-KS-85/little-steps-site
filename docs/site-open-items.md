# Open items

Things the page does not claim because they are not verified yet, plus decisions that need the owner.
Each one names what would close it.

## Waiting on a check

1. **The privacy statement is a FAQ entry, with a modest check behind it.** The entry "Does Little
   Steps collect my data or use the internet?" (second in the FAQ in `index.html`) says only that Little
   Steps makes no network connections of its own, and that I read through the code and watched the app's
   connections for several minutes on macOS 27. Do not widen it (no "never", no audit claims) without a
   longer check. Where it lives and how to change it: `docs/privacy-section.html`.
2. **RESOLVED: the hero film carries a privacy line.** `little-steps-launch/renders/site-v4/` (32.3 s,
   970 frames, no audio) shows "No account. No tracking. Your day stays on your Mac." about 28 s in. The
   longer network check has been done: a code audit, plus 1-second `lsof` sampling of the running app
   (480 samples, zero connections). Limits: one macOS version, one session, and very short connections
   can be missed. The owner approved the public wording, and the film line claims less than the FAQ line.
3. **Rebuilding the hero.** `python3 tools/build_assets.py` copies the v4 loops and builds the posters
   and Open Graph image from `renders/site-v4/`. The companion clips are still cut from the v2 draft
   (`renders/drafts/v2/`).

## Needs the owner

4. **"Is it free?"** The page says "Yes. Little Steps is a free download." Nothing in the app or its
   docs gives a price; the answer follows from the download being a plain GitHub release link. Please
   confirm, or change the answer in `index.html`.
5. **RESOLVED: release asset name.** The public release
   [release-1.0.0](https://github.com/Prasanna-KS-85/little-steps-site/releases/tag/release-1.0.0) has one
   asset, `Little-Steps.dmg` (119,034,251 bytes, sha256 `eefecf6e…c3e35`, listed under "Checksum" in the
   release notes). `releases/latest/download/Little-Steps.dmg` redirects to it and ends HTTP 200 with that
   content-length (28 November 2026). The link keeps working only while each new release is the latest
   one and carries an asset with this exact name.
6. **Host and site address.** `og:image` is a relative URL (`og-image.jpg`), and most link previews
   need an absolute one, so set it once the domain is known. `404.html` uses root paths (`/assets/…`):
   these work on Vercel or a custom domain, but not on a GitHub Pages project path
   (`prasanna-ks-85.github.io/little-steps-site/`).
7. **Headers at the host.** The page sets a strict Content-Security-Policy in a `<meta>` tag (self
   only). `frame-ancestors` and other headers can only be set by the host; add them when deploying.
8. **RESOLVED: no-JS download state.** The Download links are plain `<a href>` elements in `index.html`
   (hero and Install step 1), so they work without JavaScript. `config.js` `download: 'live'` leaves them
   alone; `'soon'` makes the script swap them for a disabled "Coming soon" button, which then needs
   JavaScript (without it the links stay live). `owner` in `config.js` is no longer used to build the link.
9. **Release notes link is pinned to 1.0.0.** "Release notes and checksum" links to the `release-1.0.0`
   tag page, while the Download link follows "latest". When a newer release ships, update that link (in
   the hero and in Install step 1) and the "About 119 MB" text, or the notes and checksum will describe
   an older file than the one downloaded.

## Not verified, so worded carefully or left out

10. **Open Anyway steps on macOS 13 and 14.** The steps (click Done, grey button; Privacy & Security >
   Open Anyway; the "Open "Little Steps"?" dialog > Open Anyway, middle button; administrator name and
   password or Touch ID) are the order observed on macOS 27. The dialog wording and order on Ventura
   and Sonoma were not checked and may differ.
11. **Updating.** The page says "macOS may ask you to allow the new copy once." It is not tested
    whether a replaced, newly downloaded copy brings the Gatekeeper prompt back. That a replaced app
    keeps the data is verified: the data is in `userData`, outside the app bundle.
12. **The preferences file** `~/Library/Preferences/io.github.prasanna-ks-85.littlesteps.plist` comes
    from `docs/INSTALL.md` and exists on this Mac. The app's code does not create it by name (Electron
    and macOS write it under the bundle ID), so this is documented and observed, not traced in code.
13. **Download size** "About 119 MB" now matches the published release asset (119,034,251 bytes, 119.03 MB
    in decimal units, 113.5 MiB). Update it with each new release.
14. **The screenshots show a seeded demo session** (the launch repo's capture plan, a fixed date of
    Friday 27 November, made-up history). They are real captures of the packaged app, and the alt
    texts describe what is shown.
15. **The companion clips are not screen recordings.** They are cut from the launch film, which
    replays the app's behaviour data with the app's timing. The page says so under the clips.
16. **The "Windows (later)" answer** comes from the app repo's platform scope (CLAUDE.md, D-030: a
    deferred Windows track, nothing published before testing on real Windows). No date is given.

## Changed rules

1. **CHANGED BY THE OWNER, 2026-11-29: the site counts page views.** The earlier rule "no analytics" no
    longer holds for the website; it still holds for the app. The site now uses Vercel Web Analytics (page
    views only, no custom events, which Hobby does not include). The FAQ entry "Does the website track
    me?" says so. Checks and the exact CSP change: `docs/checks.md`. What is not known: Do Not Track is not
    covered by the docs, and the docs do not say how the daily hash is built. **Download counts are not read
    from this tool: read them from the GitHub release page** (the asset's download count). Visits and
    downloads are different numbers.
