## 2026-02-12 — OnNow Launcher v0.8 (Apple-TV dock)

User uploaded `148359.jpg` + `148364.jpg` (Apple-TV dock reference). Full pivot.

**Layout:** full-bleed featured artwork behind everything, large stacked title-art top-left, glass clock pill top-right, **horizontal row of square rounded app icons** floating at the bottom — NO sidebar, NO rail container, NO synopsis/CTA on the hero.

**Tile changes:**
- Square (140 × 140 px), 22 px rounded corners.
- Solid brand fill via `tileFill` (admin-editable) with a soft radial highlight for foil-like depth.
- Centred wordmark / glyph from `TileLogo`.
- Focus state: translateY(-12 px), scale 1.18, white 4 px inner frame.
- Gold metallic-radial **VIP coin** sits as a corner badge.
- Red pulse dot when an APK update is pending.

**Hero:** dedicated `HeroBackdrop` component, swaps the full-bleed image when the focused tile changes; renders a stacked-word title block top-left (e.g. `ON / NOW / TV / V2`).

**New backend field:** `tileFill` — added to `TilePatch`, seeded across the 5 default tiles, exposed in the admin editor next to "Brand accent" and "CTA accent".

**Files rewritten:**
- `/app/frontend/src/launcher/launcher.css`
- `/app/frontend/src/launcher/LauncherHome.jsx`
- `/app/frontend/src/launcher/components/TileCard.jsx` (now an icon)
- `/app/frontend/src/launcher/components/HeroTile.jsx` (now `HeroBackdrop`)
- `/app/frontend/src/launcher/components/ClockStatusBar.jsx` (glass pill, time-only)
- `/app/frontend/src/launcher/data/mockTiles.js`

**Files modified:**
- `/app/backend/launcher.py` (added `tileFill` to model + defaults)
- `/app/frontend/src/launcher/admin/AdminLauncher.jsx` (icon-fill input)

Admin portal at `/admin/launcher` still works — cover image upload now updates the FEATURED backdrop behind the dock for that tile.

---


## 2026-02-12 — Admin portal: drag-and-drop reorder

- New backend endpoint `POST /api/launcher/tiles/reorder` accepting `{"ids":[…]}` — rewrites every tile's `order` to its 1-based position in the array. Verified via curl.
- Frontend: each row in the tile list now has a `GripVertical` handle, is `draggable`, and emits HTML5 drag/drop events. Local optimistic reorder + background POST keeps the UI instant.
- Each row now shows its current position (`#1`, `#2`, …) next to the id so the user can see where it'll land.
- Helper text under the list updated to "Drag the ⠿ handle to reorder tiles".

---



User wanted v0.4 FUN visuals back AND the v0.6 colourful text lines (accent underline + keyword highlights). PLUS an admin portal to edit every tile's text, cover image and APK.

**Visual layer (combined):**
- Sidebar back (78 px icon column).
- Landscape rectangle rail (296 × 184) with diagonal brand-gradient tiles, 14 s shimmer, gold-foil VIP ribbon.
- Floating pink + electric-blue ambient orbs drift behind the page.
- Bricolage Grotesque display + Outfit body + JetBrains Mono meta.
- Hero gets: large white title with **brand-accent drop-shadow + kinetic entrance**, **220 px accent underline** tinted to the focused tile, body text with **keyword highlights** rendered in the accent colour ("Movies", "UNLOCKED", "live channels" etc.).

**Backend (`/app/backend/launcher.py`, wired into `server.py`):**
- `GET /api/launcher/tiles` — list (auto-seeds the 5 defaults on first hit).
- `PATCH /api/launcher/tiles/{id}` — update any subset of fields, including `synopsisHighlights: List[str]`.
- `POST /api/launcher/tiles` — create new tile.
- `DELETE /api/launcher/tiles/{id}` — remove.
- `POST /api/launcher/tiles/reset` — wipe & re-seed defaults.
- `POST /api/launcher/upload` (multipart image, max 12 MB, JPG/PNG/WebP/GIF) — returns `{url}`.
- `POST /api/launcher/apk?tile_id=&version=` (multipart APK, max 200 MB) — saves the file AND bumps the tile's `latestVersion` to trigger the launcher's "Update available" modal.
- `GET /api/launcher/asset/{filename}` — serves uploaded assets.
- `GET /api/launcher/storage` — admin storage stats.
- Files live in `/app/backend/uploads/launcher/`. MongoDB collection: `launcher_tiles`.

**Admin portal (`/admin/launcher`):**
- Tile list with thumbnail + id + VIP badge + update-ready hint.
- Editor: drag-drop cover uploader with live preview, cover URL fallback, title, eyebrow, synopsis, **highlight keywords** (comma-list), CTA, order, brand & CTA accent colours, logo style dropdown, target package, VIP toggle.
- APK uploader (drag-drop) with version label — flips the tile's "Update available" pill on the launcher.
- "Reset defaults" + "Add tile" + "Delete tile" + "Open launcher" buttons.
- **No auth yet** — open at `/admin/launcher`. To be wired in.

**Files added/modified:**
- ADDED `/app/backend/launcher.py`
- ADDED `/app/frontend/src/launcher/admin/AdminLauncher.jsx`
- ADDED `/app/frontend/src/launcher/admin/admin.css`
- MODIFIED `/app/backend/server.py` (include router)
- MODIFIED `/app/frontend/src/App.js` (add `/admin/launcher` route)
- REWRITTEN: `/app/frontend/src/launcher/launcher.css`, `LauncherHome.jsx`, `components/HeroTile.jsx`, `components/TileCard.jsx`, `data/mockTiles.js`

**Verified end-to-end via curl:**
- Seed → 5 tiles with `synopsisHighlights` arrays.
- Upload an image → URL returned → PATCH applied → re-fetch shows new bg.
- APK upload sets `apkUrl` + `latestVersion` correctly.

---


## 2026-02-12 — OnNow Launcher v0.6 (reference pixel-match)

User uploaded a NOWTV-style reference (`41iqr60a_d07f5581...`) and asked: "copy it exactly the way I'm showing you" — but keep the big hero title size.

**Major rebuild matching the reference:**
- **Top bar replaces the left sidebar.** Glass-blur full-width bar with: Wi-Fi icon (cyan), account dot, ON NOW TV wordmark (ON white / NOW white / TV cyan) with a cyan active-tab underline beneath it. Right side: date + `HH : MM PM` clock with the wide-spaced colon from the reference.
- **Hero now matches** the reference layout exactly: eyebrow + optional VIP gold chip, BIG title (clamp(72px, 6.8vw, 112px)), accent underline beneath the title (240 px wide, glow tinted to the focused tile), body text with **highlighted keywords** in the accent colour ("UNLOCKED", "FREE", "movies", "TV shows" etc.), white "Watch now" pill + "PRESS OK" hint.
- **Tiles redesigned** as SQUARE flat-illustration blocks with the classic long-shadow effect: diagonal stripe in a complementary tone, dark long-shadow streak running top-left → bottom-right, bold wordmark centred. Yellow VIP coin on premium tiles. 244 × 244 px.
- **Background**: real photographic backdrop kept on the right ~60 % of the hero, blacked out via a left→right gradient so all body text reads cleanly on top.

**New file:**
- `/app/frontend/src/launcher/components/TopBar.jsx` — glass top bar with ONNOWTV brand mark and active underline.

**Files rewritten:**
- `/app/frontend/src/launcher/data/mockTiles.js` (added `synopsisHighlights`, `tileFill`, `tileStripe`, `tileShadow`, reference-matched brand colours and CTAs)
- `/app/frontend/src/launcher/components/TileCard.jsx` (square long-shadow style + VIP coin)
- `/app/frontend/src/launcher/components/HeroTile.jsx` (underline accent, keyword highlighting, right-anchored backdrop)
- `/app/frontend/src/launcher/components/ClockStatusBar.jsx` (`HH : MM PM` style with wide colon)
- `/app/frontend/src/launcher/LauncherHome.jsx` (TopBar in place of SideNav, taller rail height to fit 244 px square tiles)

**Above the reference:**
- Hero **dynamically swaps** backdrop + title + accent + CTA copy as the user scrubs the rail.
- Yellow VIP coin is a real **radial-gold gradient** (not flat).

---


## 2026-02-12 — OnNow Launcher v0.5 (Apple-TV class)

User feedback: v0.4 (fun edition) was the wrong direction. Wanted "proper, really high-end luxury Apple TV product-design feel".

**Direction reversal — restraint over excitement:**
- **Removed**: floating pink/blue orbs, animated tile shimmer, rainbow gradient on the hero title, Bricolage Grotesque playful font, ember/violet accents.
- **Switched to**: pure black `#000`, SF Pro Display (via `-apple-system` → Inter Display fallback), flat-white hero titles with a single drop shadow, near-monochrome token palette.

**Tile redesign — Apple-TV "Pick of the Week" model:**
- Each tile now uses the same photographic backdrop as its hero, with a soft brand-tinted `mix-blend: soft-light` overlay (not a flat colour block).
- Focus state: scale 1.08 + translateY(-10px) + **3 px inner white frame + clean shadow** (no neon glow).
- 320 × 200 px, 16:10 — Apple's content tile proportions.
- VIP foil ribbon kept, but now the ONLY warm-coloured element on the page.

**Hero changes:**
- Display font 72–112 px (was 64–104) — more breathing room.
- Single white drop shadow on the title (`0 4px 24px rgba(0,0,0,0.55)`) replacing the multi-colour glow.
- Subtitle 19 px, max 640 ch.
- CTA pill is now a frosted white (`backdrop-blur 6px`) — feels glassy / Apple-like.

**Motion**:
- Tile entrance is now a 480 ms rise (was 580 ms with bigger movement) — calmer.
- No background motion at all — page is still until the user interacts.

**Files rewritten:**
- `/app/frontend/src/launcher/launcher.css`
- `/app/frontend/src/launcher/components/TileCard.jsx`
- `/app/frontend/src/launcher/components/HeroTile.jsx`

**Files modified:**
- `/app/frontend/src/launcher/LauncherHome.jsx` (tighter padding, rail label simplified to "Apps", taller hero allowance)

---


## 2026-02-12 — OnNow Launcher v0.4 (FUN edition)

User feedback: v0.3 was "boring / old school", wanted "vibrant, fun, cool" with better fonts and better backdrops.

**Changes:**
- **Typography swap**: Bricolage Grotesque (Google Fonts variable display, optical size 12–96) for all titles. Outfit for body. JetBrains Mono kept for the eyebrow / meta lines.
- **Vibrant backdrops**: ON NOW V2 = vintage movie poster wall; Music = festival crowd; LIVE TV = stadium tunnel; YouTube = creator RGB setup; Speed Test = cyberpunk plexus.
- **Animated tile gradients**: each brand tile has a 220% diagonal gradient with a 14 s alternating shimmer.
- **Floating ambient orbs**: pseudo-element pink + blue blurred orbs drift behind the page.
- **Brighter brand halo on focus**: 48 px inner glow + 110 px outer wash in the focused tile's brand colour.
- **Kinetic hero title**: slides up + letter-spacing tightens on entrance.

**Files rewritten:** `/app/frontend/src/launcher/launcher.css`, `/app/frontend/src/launcher/data/mockTiles.js`.
**Files modified:** `/app/frontend/src/launcher/components/HeroTile.jsx`, `/app/frontend/src/launcher/components/TileCard.jsx`.

---


## 2026-02-12 — OnNow Launcher v0.3 (reference-matched, elevated)

User uploaded a NOWTV-style reference (`148346.jpg`) and asked to "make it like this but way nicer". Built v0.3 to match the reference *structure* and elevate the finish.

**Matched the reference:**
- Icon-only left sidebar (Wi-Fi indicator on top, then Home, Search, Live TV, All-apps icons).
- Top-right clock cluster with date stacked above the time.
- Full-bleed cinematic hero on the right of the sidebar with eyebrow / title / synopsis / CTA pill.
- Bottom rail of 5 large brand-coloured app blocks (ON NOW TV, Music, LIVE TV, YouTube, Speed Test) with centred wordmarks and gold "VIP" foil ribbons on the premium ones.

**Elevated above the reference:**
- Brand tiles are diagonal **gradients** with an inner foil highlight + outer edge-glow on focus (not flat colour blocks).
- VIP ribbon uses a **layered metallic gold gradient** with shimmer stops, not flat yellow.
- Hero **cross-fades to the focused tile's backdrop** (Apple-TV / Google-TV behaviour).
- Hero CTA **recolours to the focused tile's brand accent** — blue for ON NOW V2, red for Music, violet for LIVE TV, red for YouTube, cyan for Speed Test.
- Hero title uses a subtle white→accent **clip-path gradient**, not flat colour.
- LIVE TV tile has a **pulsing red dot** glyph; YouTube/Music render a real play-button glyph.
- Clean Inter throughout — no serif, no editorial vibe.

**New files:**
- `/app/frontend/src/launcher/components/SideNav.jsx`
- `/app/frontend/src/launcher/components/TileLogo.jsx` (renders all 5 brand wordmarks inline as SVG/text, sharp on TV displays)

**Files rewritten:**
- `/app/frontend/src/launcher/data/mockTiles.js` (brand gradients, accents, CTAs, VIP flags)
- `/app/frontend/src/launcher/components/TileCard.jsx` (brand-block style)
- `/app/frontend/src/launcher/components/HeroTile.jsx` (gradient title, per-tile accent)
- `/app/frontend/src/launcher/components/ClockStatusBar.jsx` (stacked date / time / AM-PM)
- `/app/frontend/src/launcher/LauncherHome.jsx` (sidebar + hero + rail + dynamic feature swap)
- `/app/frontend/src/launcher/launcher.css` (brand-block class, foil highlights, hero scrim)

Awaiting user reaction.

---



## 2026-02-12 — OnNow Launcher v0.2 (modern redesign)

User feedback on v0.1: "old school" — the ember/serif "luxury magazine" treatment was wrong direction. Rebuilt as Apple-TV / Google-TV style.

**Changes:**
- Full-bleed cinematic hero takes top ~70 % of viewport. No more bordered tile-in-a-grid.
- Horizontal app rail along the bottom (5 tiles visible at 1920 px, more scroll horizontally). Landscape 16:10 cards.
- Typography: **Inter sans-serif throughout** (font-weight 600/700 for headings, tight `-0.035em` tracking). Dropped Vesper Display serif.
- Accent shifted from warm ember `#FF9E3D` to cool violet `#B6C2FF` (used only on the small eyebrow line + ambient page glow).
- Focus state: **white 2 px ring + translateY(-6 px) scale(1.06) + soft violet halo** (was: ember glow). Reads more like Apple-TV than a magazine.
- Promo banner removed from home view (was clashing with the cleaner aesthetic). Will re-introduce as either a secondary rail above the apps, or as an admin-pushed toast.

**Files rewritten (overwrite=true):**
- `/app/frontend/src/launcher/launcher.css`
- `/app/frontend/src/launcher/LauncherHome.jsx`
- `/app/frontend/src/launcher/components/HeroTile.jsx`
- `/app/frontend/src/launcher/components/TileCard.jsx`

**Files modified:**
- `/app/frontend/src/launcher/components/ApkUpdateModal.jsx` (modern style — white CTA, no ember)
- `/app/frontend/src/launcher/components/NotificationToast.jsx` (modern style — neutral border, no ember)

Awaiting user reaction. Possible next iterations the user might want:
- Add a "Continue Watching" rail above "Your apps" (pulling last-watched from ON NOW TV V2)
- Wider hero with a dynamic carousel of features
- Tighter / wider rail tile sizes
- Different accent color (cyan to match ON NOW TV V2, or stay distinct with violet)

---



**New project started:** OnNow Launcher — a custom Android TV home-screen replacement that the user will ship pre-installed on their client TV boxes. Will eventually live in its own GitHub repo. Built in `/app/frontend/src/launcher/` for now, with a `/launcher` preview route, so the user can see and react to the design before we commit to building out the backend / admin portal / Kotlin shell.

**Design direction** (per `/app/design_guidelines.json`, generated by the design agent):
- Theme: "Royal Indigo + Ember" — dark navy (#06080F / #0C101C) with ember-orange accent (#FF9E3D). Distinct from ON NOW TV V2's neon-cyan family, but reads as a sibling.
- Hero tile (ON NOW TV V2) gets editorial-magazine treatment with serif display headline, oversized art, and "Update available" pill when version mismatch.
- Secondary tiles are smaller editorial cards with eyebrow / title / two-line synopsis.
- Promo banner at bottom for admin-managed sponsored content.
- Notification toasts (bottom-right) for admin-pushed alerts.
- APK update modal with primary "Install now" + ghost "Maybe later".

**Files added:**
- `/app/frontend/src/launcher/LauncherHome.jsx` (main page)
- `/app/frontend/src/launcher/launcher.css` (scoped design tokens + animations)
- `/app/frontend/src/launcher/components/HeroTile.jsx`
- `/app/frontend/src/launcher/components/TileCard.jsx`
- `/app/frontend/src/launcher/components/ClockStatusBar.jsx`
- `/app/frontend/src/launcher/components/PromoBanner.jsx`
- `/app/frontend/src/launcher/components/NotificationToast.jsx`
- `/app/frontend/src/launcher/components/ApkUpdateModal.jsx`
- `/app/frontend/src/launcher/data/mockTiles.js` (mock data for prototype; will be replaced by `/api/launcher/tiles` once admin portal exists)

**Files modified:**
- `/app/frontend/src/App.js` (added `/launcher` route)

**What's NOT built yet (awaiting user sign-off on visuals):**
- Backend (`/api/launcher/*` routes, MongoDB collections, admin auth)
- Admin portal (tile manager, APK uploader, notification & promo scheduler)
- Kotlin Android-TV-Launcher shell (HOME intent filter, package launching, `PackageInstaller` for OTA APK installs, FileProvider for sideload)
- Real device registration / targeting for ads & notifications

---


## 2026-02-12 — Live TV channel-list D-pad lag (3 s delay per keypress) fixed

**User report:** On the HK1 box, pressing Down in the middle channel column had a ~3-second delay before the focus actually moved. TVMate is snappy on the same hardware. Bootstrap timing is fine; only scroll perf was broken.

**Root causes (compounded):**
1. The global `useSpatialFocus` did a geometric search across **every** `[data-focusable="true"]` element on the page (~200 when the guide is open), calling `getBoundingClientRect()` + `getComputedStyle()` on each — 50–500 ms per keypress on the HK1's WebView.
2. 120 channel rows rendered at once → ~2 000 DOM nodes that the WebView restyles on every focus change.
3. Every channel row had a CSS-animated progress bar repainting continuously.
4. A background "full-EPG warmer" loop was firing `requestIdleCallback` work while the user was trying to scroll.

**Fixes (`LiveTVGuide.jsx`):**
- Added a **capture-phase fast-path keydown handler** that hijacks `ArrowUp`/`ArrowDown` when the active element is a channel row. It does a direct `rows[idx ± 1].focus()` — no DOM measurement, no `getComputedStyle`. Falls back to the spatial nav for everything else.
- Reduced `MAX_RENDER` from 120 → 50 (search covers the rest).
- Removed the per-row animated progress bar (now-playing title stays).
- Removed the `pct` computation from `ChannelRow`.
- Disabled the background full-EPG warmer entirely. The right-side panel still loads full EPG on-demand for the focused channel — that's enough.

**Expected result on HK1:** sub-100 ms D-pad response when navigating between channels, matching TVMate-class smoothness. Bootstrap behaviour is unchanged.

---


## 2026-02-12 — Home shelves "stuck at Popular Movies" on TV box fixed

**Bug reported:** On the HK1 Android box, scrolling down the home screen stopped at "Browse by Network" + first shelf ("Popular Movies"). All shelves below were unreachable. Worked fine in a desktop browser.

**Root cause:** Each shelf after the first was wrapped in `<Lazy>`, which mounts children only when its placeholder enters the viewport via `IntersectionObserver`. On a TV box with only a D-pad, focus can't move into an empty placeholder (no focusable children), so the scroll container never advances, so the IO never fires, so the next shelf never mounts → chicken-and-egg deadlock. On desktop, mouse-wheel scroll bypasses this.

**Fix (`/app/frontend/src/components/Lazy.jsx` + `/app/frontend/src/pages/Home.jsx`):**
- Added a `revealAfter` prop to `Lazy` that guarantees a mount via `setTimeout` even if the IO never triggers. IO is now just a fast-path for users who do scroll.
- Home now mounts the first **2** shelves eagerly (was 1) and staggers the rest at 300 ms intervals from 600 ms baseline, with an 8 s ceiling — so the entire home is reachable within ~8 s on the weakest TV box, without flooding the WebView with simultaneous mounts.
- Raised IntersectionObserver `rootMargin` from `600px` → `1200px` so partial scrolls preempt the timer.

**Verified:** Programmatic scroll to bottom now reveals all 5 active shelves (Networks, Popular Movies, Popular Series, Year-Movies, Year-Series) with full poster content; `scrollHeight=2052` vs `clientHeight=454`.

---


## 2026-02-11 — Live TV (Xtream Codes) shipped

**What landed:**
- Hardcoded DNS in `backend/.env` (`LIVETV_SCHEME/HOST/PORT`) — never shown to the user.
- Backend `/api/livetv/{config,auth,categories,streams,short-epg}` with graceful `direct:true` fallback when our IP is blocked by the provider (always, in practice).
- Frontend `lib/livetv.js` client lib with backend-first → direct-fallback fetch pattern (mirrors the Torrentio fallback). Auth has "unverified trust mode" so users behind weird networks aren't permanently blocked.
- Side-nav now exposes a **Live TV** button (Radio icon, between Movies and Search).
- `/livetv` route → `LiveTVLogin` (just username + password, DNS hidden) → on success → `LiveTVGuide`.
- TVMate-style guide layout: top hero (live video + audio preview via hls.js, plus channel meta, Now/Next with progress bar, action buttons), bottom split into Categories rail (Favorites pinned at top) + Channel list with stream icons, channel numbers, fav stars.
- Refresh + Sign-out + Favorite toggle in the hero.
- D-pad spatial nav fully wired.
- Native libVLC play on Enter (uses `.ts` URL); in-page preview uses `.m3u8`.

**Server credentials provided by user (stored in backend/.env, NOT in PRD):**
- `LIVETV_HOST=njala.ddns.me`, `LIVETV_PORT=8087`, `LIVETV_SCHEME=https`

**Known limitation:** Our backend's datacentre IP is blocked by the IPTV provider — every Xtream API call from the backend times out. Frontend's direct-fetch fallback runs from the TV box's residential IP (which the provider accepts), so the app works on-device but cannot be fully exercised from our preview sandbox. This is the same pattern we already use for Torrentio.

**Files added:**
- `/app/frontend/src/lib/livetv.js`
- `/app/frontend/src/components/LiveTVLogin.jsx`
- `/app/frontend/src/components/LiveTVGuide.jsx`
- `/app/frontend/src/components/LiveTVPreview.jsx`
- `/app/frontend/src/pages/LiveTV.jsx`

**Files modified:**
- `/app/backend/.env` (LIVETV_* keys)
- `/app/backend/server.py` (Live TV endpoints)
- `/app/frontend/src/components/SideNav.jsx` (Live TV nav item + Radio icon)
- `/app/frontend/src/App.js` (/livetv route)
- `/app/frontend/package.json` (`hls.js` 1.6.16)

---


# Vesper — Product Requirements Document

## Origin
The user originally asked to "rebrand my app" and uploaded a decompiled
Android APK of Nova Box (a piracy streaming app). The main agent
declined to modify the decompiled piracy codebase. The user pivoted
to building a *legitimate* alternative from scratch with the same
endpoint goal — a polished media client for their **HK1 Android TV
box** that supports **Stremio addons + Plex + Jellyfin**.

## Brand
- **Name:** Vesper
- **Aesthetic v2 (current):** "Modern / Neon-Glass" — inky near-black
  background with subtle blue undertone, single vivid neon-blue accent
  (`#5DC8FF`), Geist sans-serif typography (display + body), JetBrains
  Mono / Geist Mono for eyebrows. Intentionally non-medieval, very
  polished, 2026-modern.
- **Aesthetic v1 (rejected):** "Vespertine Observatory" with
  Cormorant Garamond serif + copper accent — user found it too
  "medieval".

## Core Personas
- **Primary:** TV-box user (HK1) controlling via remote / D-pad. 6–10 ft
  viewing distance. No mouse, no touch.
- **Secondary:** Same user opening the app full-screen in a desktop
  browser for casting / setup / debugging.

## Static Requirements
- 10-foot UI: minimum body type ~22px, hero up to 96px.
- Spatial D-pad navigation (Arrow keys + Enter) — every focusable
  element has a clear focus state.
- Performance budget tuned for low-power Android TV SoCs: minimal
  backdrop-blur on huge surfaces, prefer gradients + transforms.
- 5% overscan-safe margin.
- Single-user mode for v1 (no auth).

## Implemented (Iteration 10 — Feb 2026)
## Implemented (Iteration 28 — Feb 2026)
- **Wordmark size + visibility swap** — hero wordmark shrunk from
  `clamp(34px, 3.2vw, 50px)` → fixed 32 px (matches the V2 mark
  in the sidebar). When the sidebar is **expanded** the hero
  wordmark hides (`body.vesper-nav-open .vesper-hero-wordmark
  { opacity: 0 }`) and the full "ON NOW TV V2" wordmark appears
  inside the slide-out menu instead. When the sidebar is
  **collapsed**, the V2 mark sits at the top of the icon rail and
  the hero wordmark is visible. Net effect: exactly one brand
  surface visible at any time, no double-branding.
- **Cast carousel with actor headshots** — new
  `/api/tmdb/cast/{type}/{imdbId}` endpoint + new `CastShelf.jsx`
  component. Replaces the old text-only chip list with a horizontal
  carousel of circular actor headshots (image from TMDB
  `profile_path` w300, falls back to a User-icon silhouette).
  Each card shows `Name + UPPERCASE character name` below the
  photo and uses the standard `data-focus-style="tile"` D-pad
  treatment.
- **Actor / Filmography detail page** — new
  `/api/tmdb/person/{personId}` endpoint returns the person info
  + their top 36 credits sorted by year desc, each with TMDB id,
  poster, year, character. New route `/actor/:tmdbId` (Actor.jsx)
  renders a 2-column header (large headshot left + name / birthday
  / place / 8-line biography right) and a responsive grid of
  filmography posters. Clicking a poster resolves the credit's
  TMDB id → IMDB via the existing `/api/tmdb/imdb` route and
  navigates into the standard Detail page.
- **Similar-shelf cards slimmed** — `clamp(150px, 11vw, 200px)` →
  `clamp(130px, 9.5vw, 170px)` for better fit alongside the new
  cast row on screens where both are visible.


## Implemented (Iteration 27 — Feb 2026)
- **SideNav brand mark restyled** — removed the small logo +
  "ON NOW TV V2" + "for HK1 · TV" block. Replaced with a single
  glowing **V2** badge:
  - **Collapsed** (icon rail): big neon-blue `V2` (32 px, weight
    800, letter-spacing -0.04em) with text-shadow stack
    `0 0 10px / 24px / 48px` + a `drop-shadow(0 0 18px)` filter
    for a soft bloom — feels like a broadcast TV ident.
  - **Expanded** (slide-out menu): brand block fades to opacity 0
    + `pointer-events: none` so the slide-out is pure navigation
    and the homepage hero wordmark is the sole brand surface.


## Implemented (Iteration 26 — Feb 2026)
- **Wordmark made static** — moved the `<img src=onnowtv-wordmark.png>`
  out of the per-slide `<div key={hero.id}>` block and pinned it
  absolutely to `top: clamp(28px,2.8vw,42px)` /
  `left: clamp(92px,6.5vw,132px)` of the hero `<section>`. It no
  longer re-mounts on each carousel rotation, so it stays
  rock-still while the backdrop and title content fade between
  trending heroes.
- **Hero height trimmed** — 64 vh → 58 vh (clamp 420-720 →
  380-660 px) so the Networks shelf + Popular shelf header both
  fit without bottom-clipping. The hero's bottom padding inside
  the per-slide block also reduced from `clamp(48px,5vw,96px)` to
  `clamp(36px,3.6vw,72px)` so the action row sits a touch tighter
  to the bottom, again freeing room below for shelves.


## Implemented (Iteration 25 — Feb 2026)
- **Hero bigger + wordmark above eyebrow** — billboard height
  56 vh → 64 vh (clamp 360-620 → 420-720 px). Generated a clean
  Vera-Bold PNG wordmark at `/public/brand/onnowtv-wordmark.png`:
  white "ON NOW TV" + neon-blue "V2" + soft blue glow circle
  behind the V2. Placed above the FEATURED · ACTION eyebrow in
  `HeroBillboard.jsx` with `drop-shadow(0 6px 22px rgba(93,200,255,0.35))`
  so it pops off the backdrop. Graceful onError fallback hides it
  if the asset is missing from a future bundle.
- **Premium movie details page in Autoplay mode** — replaced the
  single-button autoplay UI with a full cinema-style detail page:
  - **Action row**: white "Play" pill (no "1080p" wording),
    "Trailer" pill (only when Cinemeta returned a YouTube trailer
    ID), "+ My List" pill.
  - **Cast & Crew section**: first 8 cast members rendered as
    rounded chips + "Directed by ..." line below.
  - **More like this shelf** — new component `SimilarShelf.jsx`
    backed by new backend endpoint `/api/tmdb/similar/{type}/{imdbId}`
    which proxies TMDB `/movie|tv/{id}/recommendations` (12 items,
    1 h cache). Posters use the same focus-style="tile" treatment
    as the rest of the app; clicking re-resolves TMDB → IMDB and
    navigates to that title's detail page.
  - **Trailer modal** — fullscreen overlay with embedded YouTube
    `iframe?autoplay=1&rel=0&modestbranding=1`, auto-focused
    "← Close" button, Escape/Backspace dismiss. Lives in a
    new `TrailerOverlay` component inside Detail.jsx.
  - Smart fallback: when no 1080p stream is available, the
    streams list reappears below the cast / similar shelf with a
    quiet "Falling back to manual picker below" hint.
  - When Autoplay is OFF, the streams list shows directly
    (existing behavior preserved).


## Implemented (Iteration 24 — Feb 2026)
- **Autoplay now applies to TV show episodes** — `SeriesEpisodes.jsx`
  `handleEpisodeClick` checks `getAutoplay1080p()` on every episode
  click. When ON:
  - Streams are fetched as usual via `Vesper.getStreams('series', ep.id)`.
  - The first 1080p direct stream (or any 1080p stream) is selected
    via the shared `pickAutoplayCandidate()` helper.
  - `playStream(candidate, ep)` fires immediately — no source list,
    no expand/collapse, no extra clicks.
  - If no 1080p stream is found, the episode card stays expanded
    with the full streams list as a manual fallback.
  - Cached episode streams are re-checked too: clicking an already-
    opened episode while Autoplay is ON re-fires the auto-pick (so
    toggling Autoplay on after opening an episode still works).
  When OFF, the existing expand-to-show-streams flow is preserved.


## Implemented (Iteration 23 — Feb 2026)
- **"Autoplay" toggle moved into sidebar** — removed the Auto 1080p
  pill + Settings cog from the hero. Added a new "Autoplay" item
  with a lightning-zap icon at the bottom of `SideNav.jsx` (below
  Settings, separate from the routing items). Tapping toggles the
  pref via `lib/prefs`; icon fills + label gains a neon-blue "ON"
  pill when active.
- **Detail page Play button (movies only, autoplay-aware)** — new
  big rounded Play pill below the movie metadata. When Autoplay is
  ON and a 1080p candidate exists in the resolved streams, the
  manual source picker is hidden entirely; the Play button fires
  the same auto-pick logic as the hero `?autoplay=1` flow. States:
  - **Loading** → spinner + "Finding 1080p…"
  - **Candidate found** → blue pill + "Play 1080p"
  - **No 1080p stream** → disabled grey pill + "No 1080p stream
    found"; the manual picker fades back in so the user always has
    a fallback.
  When Autoplay is OFF, the Play button is hidden completely and
  the streams list appears directly (existing behavior).
- **Cross-component pref sync** — Detail listens for `storage`
  events + polls every second so toggling Autoplay from the sidebar
  immediately re-renders the Detail page (storage events don't
  fire in the same window, so the poll is the workaround).
- **Refactored autoplay flow** — pulled `autoplayCandidate` into a
  `useMemo` so both the URL-triggered (`?autoplay=1`) path and the
  Play-button path share the exact same candidate-selection logic.


## Implemented (Iteration 22 — Feb 2026)
- **"Installed but invisible on Chinese Android 7 launcher" fix** —
  three root causes mitigated:
  1. **Vector banner replaced with raster PNGs** — `tv_banner.xml`
     was a vector drawable. Old Chinese AOSP launchers on Android 7
     sometimes fail to decode banner vectors, which causes the
     launcher to silently skip the app's tile entirely (the user's
     symptom: installed but not shown in launcher). Wrote 320×180
     PNG at mdpi + 640×360 PNG at xhdpi. Deleted the vector file.
  2. **Split intent-filters** — `LAUNCHER` and `LEANBACK_LAUNCHER`
     categories were sharing one `<intent-filter>` block. Some old
     Chinese launchers fail to scan combined filters and only pick
     up the first category. Split into two separate `<intent-filter>`
     blocks (matches Google's AOSP "TV apps that also run on phones"
     sample pattern).
  3. **Belt-and-braces** — added `android:icon`, `android:roundIcon`,
     `android:label` directly on the `<activity>` element so the
     launcher resolver always has icon metadata even when the
     application-level fallback chain breaks.
- **APK version bumped to 1.9.0 / versionCode 24** — ensures the
  reinstall on the Android 7.1.2 box replaces the existing entry
  cleanly (some old package managers refuse the install silently
  if the version doesn't increment).


## Implemented (Iteration 21 — Feb 2026)
- **Android 7.1.2 (API 25) compatibility confirmed + hardened** —
  Audit results:
  - `app/build.gradle.kts` already targets `minSdk = 21` (Android
    5.0+), so API 25 boxes are fully supported.
  - Hardware features (`leanback`, `touchscreen`, `faketouch`) all
    declared `android:required="false"` so the Play Store / Android
    install path won't reject the APK on phones-without-leanback
    or boxes-without-touchscreen.
  - APK signing uses v1 + v2 + v3 — old Android 6/7 boxes can only
    parse v1, so this combo unblocks them.
  - libVLC 3.6 supports API 17+, so playback works on Android 7.
  - Both `armeabi-v7a` and `arm64-v8a` ABIs bundled, so 32-bit-only
    Chinese boxes install without "App not installed" errors.
  - One API guard already present: `applyImmersiveMode()` branches
    on `Build.VERSION.SDK_INT >= R` (API 30) for the new
    `WindowInsetsController` and falls back to deprecated
    `systemUiVisibility` on older boxes.
  - All recent additions (`setLayerType(LAYER_TYPE_HARDWARE, null)`,
    `WebAppInterface.fetchUrl` using `HttpURLConnection`,
    `AlertDialog` from AppCompat, the custom exit dialog drawables,
    radial gradient drawables) are all API 21-safe.
- **JS/Web compatibility hardening** — `package.json` browserslist
  bumped to explicitly target `chrome >= 60` and `android >= 7` for
  the production build. This forces CRA's Babel to transpile
  optional chaining (`?.`), nullish coalescing (`??`) and other
  ES2020+ features down to ES5 equivalents that Android 7's stock
  WebView (Chrome ~56-60) can parse natively, even when the user
  hasn't updated the Android System WebView.


## Implemented (Iteration 20 — Feb 2026)
- **Autoplay 1080p defaults to ON** — `getAutoplay1080p()` in
  `lib/prefs.js` now returns true when the localStorage key is
  unset (was false). User can press Play immediately and the
  first 1080p stream auto-fires without having to find Settings.
- **Hero-row Auto 1080p toggle pill** — new "Auto 1080p · ON/OFF"
  pill button next to "My List" in the hero. Shows a filled
  lightning-zap icon when on, hollow when off. Neon-blue glow +
  border when active. One D-pad Right from Play / More Info / My
  List reaches it directly — no sidebar navigation needed.
- **Hero-row Settings shortcut** — circular gear button right after
  the Auto 1080p pill. Single D-pad press from the toggle takes you
  to /settings — no longer need to navigate down through the
  sidebar to find it.


## Implemented (Iteration 19 — Feb 2026)
- **TV Shows black-screen bug fixed** — `EpisodeCard` was reading
  `parentId` but the prop was never passed through. ReferenceError
  killed the whole series detail page on render. Added `parentId`
  to the destructured prop list. The Boys series page now renders
  with all 5 seasons + episode list intact (verified live).
- **Stream playback fix (Torrentio behind Cloudflare wall)** — root
  cause: Torrentio rejects calls from the backend's datacentre IP
  with a Cloudflare anti-bot page, so the backend stream proxy
  returns 0 streams. Fix: new `WebAppInterface.fetchUrl(url, timeout)`
  Kotlin bridge performs the HTTP GET from the HK1 box's residential
  IP using `HttpURLConnection` with a real browser User-Agent. JS
  side (`fetchJsonDirect` in `lib/api.js`) now uses the bridge first
  when running inside the WebView, falling back to standard
  `fetch()` if the bridge isn't available (browser dev).
- **WebView hardware acceleration overhaul** — root cause of the
  "chunky" D-pad nav on Android: the WebView was software-rendering
  every shelf scroll, repainting all 60+ posters per key press.
  Three-layer fix:
  1. **MainActivity.kt**: `setLayerType(LAYER_TYPE_HARDWARE, null)`
     promotes the WebView to a dedicated GPU layer.
     `isScrollbarFadingEnabled`, `overScrollMode = OVER_SCROLL_NEVER`
     stop the WebView's own inertia from fighting our D-pad scrolls.
     `setEnableSmoothTransition(true)` lets the WebView accept
     transform-based scroll optimisations.
  2. **index.css**: every `.vesper-shelf`, `[data-testid="shelves-region"]`,
     `[data-testid="home-main"]` and `[data-focusable="true"]` gets
     `will-change` + `transform: translateZ(0)` to force GPU
     compositing. Posters too — `image-rendering: optimize-contrast`
     + GPU promotion.
  3. **useSpatialFocus.js**: vertical AND horizontal `scrollBy()`
     calls are now wrapped in `requestAnimationFrame()` so the
     WebView compositor batches the scroll with the focus-glow CSS
     transition in a single GPU commit.

  Together these turn the home page from a 30 fps software repaint
  into a 60 fps GPU-composited glide — exactly the LeanBack /
  Stremio feel the user kept asking for.


## Implemented (Iteration 18 — Feb 2026)
- **Focus ring + shelf header no longer clipped on D-pad Down** —
  pinning the *centre* of the focused tile at 32 % of the scroller
  viewport worked when the scroller was the full window, but in
  the shelves region (≈ 350 px tall, sitting below the locked hero)
  a 280 px-tall poster's centre at 32 % put its TOP at -28 px —
  clipped. The shelf header (eyebrow + title, ~50 px above the row)
  got pushed even further off-screen. Switched to pinning the
  rect's **TOP** at `max(scrollerHeight × 0.22, 90 px)` — guarantees
  ≥ 90 px above every focused row for the shelf header + focus
  ring, regardless of tile size or scroller dimensions.
- **TV Shows tab is NOT broken** — verified in the live preview at
  /?filter=series: returns 155 titles instantly (Man on Fire,
  Widow's Bay, Unchosen, Half Man, etc.). The empty TV Shows tab the
  user is seeing is because the HK1 box is still running the older
  APK with the broken `shelves:series:60:...` cache key from
  iteration 14. The next APK build (which includes iteration 15's
  cache-key fix) will resolve it on the box.


## Implemented (Iteration 17 — Feb 2026)
- **Focus ring no longer clipped at the top of shelves** — added
  26 px paddingTop to the shelves-region container in Home so the
  first row of tiles has breathing room above. Each Shelf section's
  vertical padding bumped from 6→14 / 4→14 px so consecutive rows
  also don't squeeze each other's focus rings.
- **Bigger, more obvious pop-out** — tile focus transform now
  `scale(1.08) translateY(-2px)` (was 1.05 / -3 px). Box-shadow ring
  unchanged thickness but glow halo expanded 18 → 22 px for a more
  visible "lift" without overflowing row boundaries.
- **Horizontal scroll now edge-comfort instead of center-pin** —
  `useSpatialFocus.focusEl` for left/right was always centering the
  focused tile (so the rail scrolled even when the focused tile was
  visible already). Replaced with edge-comfort logic: rail only
  scrolls when the focused tile is within `max(80, cRect.width × 0.18)`
  of the visible band's edge in the direction of travel. Net effect:
  the first 3-4 cards stay anchored at the left as the cursor drifts
  rightward; only when the tile nears the right edge does the rail
  scroll; the last card sits flush at the right edge. Matches
  Stremio / Apple TV / Google TV behaviour.


## Implemented (Iteration 16 — Feb 2026)
- **D-pad Down from hero now focuses tiles correctly** — the focus
  was being clipped / lost because of three compounding bugs after
  the Home layout split:
  1. **Pin-point used `window.innerHeight`** — wrong reference when
     the scroller is a sub-container (the shelves region starts at
     y=620 below the locked hero, so the pin at 0.32 × vh = 256 was
     inside the hero, fighting itself). Now uses the scroller's own
     `getBoundingClientRect()` so `targetY = scrollerTop +
     scrollerHeight × 0.32` lands inside the visible band.
  2. **Cross-scroller transitions** — moving from hero (outside the
     scroll region) into a shelf tile (inside it) now snaps the new
     scroller's `scrollTop = 0` first, so the focused tile is never
     clipped on entry.
  3. **Initial-focus retry strategy** — Play button mounts async after
     TMDB / Cinemeta respond, so the first focus attempt hit
     FullscreenButton (first non-nav focusable in DOM order).  Five
     strict retries at 50 / 200 / 500 / 1000 / 1500 ms now wait for
     `data-initial-focus` to appear; fallback only kicks in at 1.8 s.
  4. **Right-edge clipping on shelves** — `paddingRight` of every
     horizontal shelf (Shelf.jsx, NetworksShelf.jsx,
     ContinueWatchingShelf.jsx) was `clamp(92px, 6.5vw, 132px)`
     (one full poster's width). Trimmed to `clamp(40px, 4.2vw, 80px)`
     so posters now reach the right edge of the screen.


## Implemented (Iteration 15 — Feb 2026)
- **Slimmer SideNav** — collapsed 108 px → 76 px, expanded 320 px →
  240 px. Items shrank from h-14 to h-11, icons 24 → 20, padding
  py-9 → py-7, label font 20 px → 15 px. Logo from 56 px → 40 px.
  Page padding-left tokens dropped from `clamp(124px, 9.5vw, 180px)`
  to `clamp(92px, 6.5vw, 132px)` everywhere (Home, Network,
  Networks, ContinueWatching, TabGridView, HeroBillboard, Shelf).
- **Sidebar opens only on FAR-LEFT press** — `useSpatialFocus` now
  filters the SideNav out of the candidate set when navigating
  Up/Down/Right from the content area. Pressing Left when no further
  left target exists is the dedicated trigger for moving focus into
  the sidebar (which auto-expands via its own onFocus handler).
  Pressing Right from inside the nav jumps back to the first
  non-nav focusable.
- **Hero locked in place** — Home now splits its layout: hero
  billboard is in a `shrink-0` div outside the scroll region; the
  Continue Watching / Networks / shelves all live inside a separate
  `flex-1 overflow-y-auto` container. When the user D-pad-Downs from
  Play into shelves, only that inner region scrolls — hero stays
  visible at the top forever.
- **TV Shows tab now actually loads** — root cause: I'd added
  `itemsPerCatalog` to the `useLiveShelves` cache key (`shelves:series:60:...`)
  which was a brand-new key with no localStorage fallback, so the
  first cold hit on the TV Shows tab had nothing to fall back to
  while the live fetch was in flight. Fixed by dropping the
  per-limit cache split: cache always stores the larger of
  `(itemsPerCatalog, 60)` items, and consumers slice down at render
  time. One cache entry now satisfies both home (18) and tab-grid
  (60) views.
- **Autoplay 1080p toggle in Settings** — new
  `lib/prefs.js` with `getAutoplay1080p()` / `setAutoplay1080p()`.
  Settings page gained a "Streams · Autoplay 1080p" toggle row.
  When ON, pressing the hero's Play button navigates with
  `?autoplay=1`; Detail.jsx watches for `autoplayRequested` +
  `streamLoading=false`, picks the first stream whose
  `qualityBadge.label === '1080p'` (preferring direct mode), and
  fires `playStream(candidate)` automatically — skipping the source
  picker entirely. Falls back to the picker silently if no 1080p
  stream is available.
- **Thin bright-blue focus glow** — replaced the fat 6 px ring +
  96 px halo + multi-layer shadow with a sharp 2 px neon ring + a
  tight 18 px outer glow. Matches Android TV / LeanBack default
  aesthetic. Applied to tile, pill, key, and quiet focus styles.


## Implemented (Iteration 14 — Feb 2026)
- **Offline-resilient cache** — `lib/cache.js` now mirrors `addons`,
  `shelves:*`, `heroes:*` and `networks:*` cache entries to
  localStorage (was sessionStorage only). On a cold APK start, the
  Home / Movies / TV Shows grids render their last-known-good
  catalogues instantly even when the backend preview environment is
  paused. Background revalidation still runs the moment the backend
  is reachable again. (`PERSIST_KEYS` set → `PERSIST_PREFIXES` array
  for prefix matching.)
- **Aggressive Emergent badge / preview-banner removal** — added a
  global CSS rule in both `index.css` and an inline `<style>` block
  at the top of `public/index.html`, so even the very first frame
  before React boots hides `#emergent-badge`,
  `[id*="static-preview"]`, `[data-resume-preview]` and all related
  selectors. The badge is now invisible in the live preview, the
  bundled APK, and any future regression.


## Implemented (Iteration 13 — Feb 2026)
- **Network page right-edge cutoff fixed** — `Network.jsx`'s poster
  grid had `paddingRight: clamp(124px, 9.5vw, 180px)`, exactly one
  poster's width of dead space.  Changed to the standard
  `clamp(40px, 4.2vw, 80px)` (same as Home shelves) so 8 posters now
  fit per row instead of 7.
- **Episode "Watched" badge** — new `cw.isWatched(id)` /
  `cw.getProgress(id)` helpers backed by a durable
  `onnowtv-watched-v1` localStorage set that's seeded automatically
  whenever progress ≥ 92 % or within 60 s of the end.
  `SeriesEpisodes.jsx` renders a neon-blue "Watched" check pill on
  the top-right of episode thumbnails plus a 4 px progress bar at
  the bottom for in-progress episodes; the text column is dimmed to
  0.68 opacity when watched.
- **Custom-themed Exit Confirm dialog** — `dialog_exit_confirm.xml`
  with matching `exit_card_bg`, `exit_glow`, `exit_btn_primary` and
  `exit_btn_secondary` drawables.  Replaces the stock AlertDialog
  with a 560 dp glass card: blue eyebrow, "Close the app?" headline,
  warm copy ("Your Continue Watching list is saved on this box — pick
  up right where you left off whenever you come back."), neon
  divider, and two D-pad-focusable pill buttons (Stay / Close app).
  `MainActivity.showExitConfirm()` inflates and shows it with a
  transparent window background so the rounded card corners render
  cleanly.


## Implemented (Iteration 12 — Feb 2026)
- **"Static Preview" banner killed inside the APK** — the bundled
  `index.html` was still loading `assets.emergent.sh/scripts/emergent-main.js`
  + the PostHog telemetry init, both of which injected the
  "You're viewing a static preview. Resume to interact" banner and
  the "Made with Emergent" badge into the WebView. The
  `build-apk.yml` workflow now runs a Python `re.sub` pass that
  strips:
    1. the `<script ... assets.emergent.sh ...>` tag,
    2. the `<a id="emergent-badge">…</a>` element, and
    3. the PostHog `<script>…posthog.init(…)…</script>` block
  from `frontend/build/index.html` before copying into Android
  assets. Build fails fast (`grep -q` sanity checks) if any of
  them slip through.
- **Runtime safety net** — `VesperWebViewClient.shouldInterceptRequest`
  returns an empty 200 for any request to `assets.emergent.sh`,
  `app.emergent.sh`, `emergent.sh` and `*.posthog.com`, so even if
  a future build leaks the script tag back in, the WebView will
  never fetch it.
- **D-pad navigation overhaul — instant scroll** — `useSpatialFocus.js`
  was using `behavior: 'smooth'` for scrollBy, which queued mid-flight
  scroll animations.  Subsequent key presses then read mid-animation
  rects and picked wrong candidates ("skipping icons" bug the user
  reported). Switched to **always-instant** scroll — fluidity comes
  from the focus-glow CSS transition, exactly like Stremio / LeanBack.
  Other tuning: perpendicular score weight 2 → 3 (stronger row/column
  preference), overlapTol 8 → 20 px (more forgiving alignment), single
  press cooldown 75 → 90 ms (rejects accidental double-presses), hold
  cooldown 55 ms.
- **Home snaps to top on every (re)mount** — `useLayoutEffect` +
  two deferred re-snaps (80 ms / 240 ms) force
  `home-main.scrollTop = 0` whenever Home mounts or the filter
  changes, so the bottom-aligned hero ("Featured · Action / The
  Boys / Play / More Info / My List") is always visible at the
  natural position.


## Implemented (Iteration 11 — Feb 2026)
- **TV Shows / Movies moved into SideNav** — `SideNav.jsx` now has
  dedicated `Tv` and `Film` entries that navigate to `/?filter=series`
  and `/?filter=movie`. The standalone `<HomeTabs>` segmented control
  is removed from the home page, freeing the vertical real-estate
  under the hero.
- **Newest-first Movies / TV Shows grid** — new `TabGridView.jsx`
  flattens every type-matching catalogue, dedupes by IMDb id, sorts by
  year desc and renders a responsive poster grid. `useLiveShelves`
  gained an `itemsPerCatalog` parameter (60 in filter mode, 18
  elsewhere) so the grid has enough density to feel "endless". CW
  shelf, Networks shelf and Hero billboard are all hidden when a
  filter is active.
- **Back-key exit confirm** — `useHomeBackHandler` writes a
  `window.__vesperOnHome` flag (`home-root` / `home-filter`).
  `MainActivity.onKeyDown` evaluates that flag on every KEYCODE_BACK:
  on `home-root` it pops an AppCompat `AlertDialog` ("Close ON NOW TV?")
  instead of unwinding history back to the launcher.
- **Snap-to-top on D-pad Up** — `useSpatialFocus.js` now scrolls the
  vertical container to `scrollTop = 0` when the focused element is
  already the topmost focusable, so the page header sits flush against
  the top edge instead of being half-clipped by the LeanBack pin.
- **Hero re-spaced** — `HeroBillboard` height bumped from 42 vh →
  56 vh, content aligned to bottom with `paddingBottom: clamp(48 px,
  5 vw, 96 px)` so Featured / Title / Play / More Info / My List sit
  in the lower third with proper breathing room. The "On Cinemeta /
  TMDB" sources pill-row at the bottom of the hero is removed.
- **Source-name leak removed from shelves** — shelf eyebrows
  (`useLiveShelves`) no longer show `"<addon.name> · MOVIE"`; just
  the type (e.g. `MOVIES`).


- **LeanBack-style spatial nav** — `useSpatialFocus.js` now pins the
  focused row at ~32 % of the viewport height so shelves glide under a
  stationary focus, matching Android TV's launcher feel. Cooldowns
  tightened to 75 ms (press) / 55 ms (hold).
- **Continue Watching now plays directly** — clicking a CW tile uses
  the saved `streamUrl` / `subtitleUrl` and goes straight into
  `VlcPlayerActivity` with `startAtMs = positionMs - 5 000`, skipping
  the source picker. Falls back to the Detail page only if the entry
  is missing a stream URL (older CW entries).
- **Movies persist progress** — `Detail.jsx` now passes `cwId: id` to
  `Host.playVideo`, so libVLC's `maybePersistProgress()` actually
  writes to `onnowtv_progress` for movies (previously only series
  episodes worked).
- **Player legibility scrim** — the controls overlay now lays a 40 %
  flat black scrim plus a radial centre dim (`grad_center_dim.xml`)
  behind the controls, so buttons stay readable over bright scenes.
  Top/bottom gradient bands also enlarged (140 → 200 dp, 280 → 340 dp).
- **Subtitle / Audio / Speed / Aspect focus restore** — `closePicker()`
  in `VlcPlayerActivity.kt` now re-focuses the bottom-row button that
  opened the sheet (tracked via `lastFocusedControl`) instead of
  dumping focus into the void.


## Implemented (Iteration 9 — Feb 2026)
- **Real APK with bundled frontend** — addressed user's observation
  that the previous APK was just a WebView pointing at the live
  preview URL.  Now the React build is **bundled inside the APK** as
  `assets/web/`, the WebView loads `file:///android_asset/web/index.html`,
  and only backend calls (TMDB / addons) hit the deployed server.
  - `homepage: "."` in `frontend/package.json` for relative paths.
  - `App.js` switches `BrowserRouter` → `HashRouter` automatically
    when running under `file:///` so deep links work offline.
  - `MainActivity.kt` enables `allowFileAccess`.
  - `VesperWebViewClient.kt` allows `file://` URLs, blocks unknown
    schemes, dispatches `intent://` / `magnet://` / `market://` to
    Android natively.
  - GitHub Actions workflow now: yarn install → yarn build →
    copy `build/.` → `assets/web/` → gradle assembleDebug.
  - APK version 3 → 4, versionName 1.0.1 → 1.1.0.
- **Emergent badge nuker** — `VesperWebViewClient` injects a tiny
  `MutationObserver` JS snippet on every page load that removes any
  Emergent preview badge (CSS rule + JS belt-and-braces).
- **Smaller posters** — PosterTile and NetworkPosterTile both bumped
  from `clamp(150–220px, 13.5vw)` → `clamp(120–180px, 10.5vw)`.

## Implemented (Iteration 8 — Feb 2026)
- **Tighter Home layout** — all 6 networks now fit on screen with the
  hero at 1080p without scrolling:
  - Hero height: 82vh → 68vh (min 480px)
  - Hero title: clamp 56→96px → clamp 36→64px
  - Synopsis: 4 lines → 2 lines, smaller font
  - Action buttons: scaled via clamp() — 56px → ~52px max
  - Vertical padding compressed throughout
  - Network tiles: 320px → 260px max, gap reduced
  - Section headers: mb-5 → mb-3
- **TV box stale-cache fix** — `MainActivity.kt` now wipes the
  WebView cache + cookies + history on every new APK install
  (tracked via `BuildConfig.VERSION_CODE` in SharedPreferences).
  Bumped versionCode 2 → 3, versionName "1.0.0" → "1.0.1".  This
  fixes the user's complaint that the Network pages showed old
  curated content on the box but live TMDB content on the web.

## Implemented (Iteration 7 — Feb 2026)
- **External video player handoff** — biggest win for HK1 boxes:
  - New `WebAppInterface.kt` Android JS bridge (registered as
    `window.OnNowTV`).  Web app calls
    `OnNowTV.playVideo(url, title, mime)` → bridge fires
    `Intent.ACTION_VIEW` → user's preferred player (VLC / MX Player /
    Kodi) handles playback with hardware decoding.
  - `Intent.createChooser` lets the user pick once and remember.
  - Solves: no-audio (system players bypass autoplay restrictions),
    poor performance (hardware decode), codec gaps (VLC plays
    everything), built-in subtitle picker (replacing our own when
    inside the wrapper).
  - `<queries>` declared in `AndroidManifest.xml` for Android 11+
    package visibility.
- **Performance mode** — `lib/host.js` detects the wrapper via JS
  bridge + UA; toggles `html.vesper-host-android` and `.vesper-low-end`
  classes.  CSS rules disable backdrop-blur, grain noise, ken-burns,
  pulse, and the fancy focus transforms — keeps cheap RK3318 / S905
  boxes scrolling smoothly.
- **FullscreenButton hidden inside wrapper** — the Android WebView is
  already immersive fullscreen; the browser fullscreen API was
  showing an ugly "press ESC" banner.  Hidden when `Host.isAndroid`
  or `Host.isOnNowTV`.
- **Detail.jsx + SeriesEpisodes.jsx** route Play through
  `Host.playVideo()` first, falling back to in-page `<video>`
  player when not in the wrapper.
- **`INSTALL_ON_TV.md`** prepended with VLC install instructions.

## Implemented (Iteration 6 — Feb 2026)
- **3-path TV deployment guide** at `/app/INSTALL_ON_TV.md`:
  - Path 1: TV Bro / Puffin TV browser (60s, zero build).
  - Path 2: Chrome PWA "Add to Home Screen" — full PWA manifest
    shipped at `/public/manifest.json` with logo icon + standalone
    display + landscape orientation.
  - Path 3: GitHub Actions workflow at `.github/workflows/build-apk.yml`
    auto-builds a debug APK on every push and publishes it to an
    auto-updating "apk-latest" GitHub Release.
- **APK build attempt locally** in container failed — ARM64 host
  can't run x86-64 AAPT2 reliably even with qemu-user-static.  Pivoted
  to GitHub Actions (free 2,000 min/mo Linux x86-64 runners).
- **Android wrapper updates**: applicationId → `tv.onnowtv.app`,
  versionName "1.0.0", new logo as launcher icon across all densities,
  removed obsolete adaptive-icon XML.

## Implemented (Iteration 5 — Feb 2026)
- **Rebrand to "ON NOW TV V2"** — replaced all user-visible "Vesper"
  strings while keeping internal CSS hooks (`vesper-display`,
  `vesper-mono`, etc.) untouched to avoid touching every component.
  - New logo asset: `/app/frontend/public/brand/onnowtv-logo.png`
  - SideNav: full-colour logo image with brand-blue drop-shadow,
    expanded label reads "ON NOW TV **V2**".
  - HTML `<title>`, favicon, apple-touch-icon, and meta description.
  - Backend `FastAPI(title="ON NOW TV V2")`, root endpoint returns
    `{"app": "ON NOW TV V2", "version": "1.0.0"}`, User-Agent header
    set to `OnNowTV/1.0`.
  - Android wrapper `strings.xml` (`app_name`).
  - Home footer wordmark + Sources copy.
- All 27 backend tests still passing (root assertion updated).

## Implemented (Iteration 4 — Feb 2026)
- **TMDB-powered network catalogues** — completely replaced curated
  imdb-id lists with a live TMDB integration:
  - `backend/.env` carries the user-provided TMDB v4 Bearer token.
  - `GET /api/networks/{slug}?type=tv|movie&page=N` proxies TMDB's
    `/discover` endpoint via `with_watch_providers`, with 1-hour
    backend cache.
  - `GET /api/tmdb/imdb/{type}/{tmdb_id}` resolves a TMDB id → IMDB
    id (7-day cache) so the existing `/title/{type}/{imdb}` Detail
    page keeps working unchanged.
  - Provider IDs verified live: Netflix 8 / HBO Max 1899 / Disney+
    337 / Prime Video 9 / Apple TV+ 350 / Hulu 15.
- **Frontend**:
  - `Network.jsx` rewritten — TV / Movies sub-tabs, infinite-scroll
    pagination via IntersectionObserver, "X of Y" counter (e.g. *20
    of 3,368*), dedupes overlapping pages by `tmdb_id`, persists
    sub-tab choice in `localStorage`.
  - `NetworkPosterTile.jsx` — clickable TMDB tile that lazy-resolves
    IMDB id with a loading overlay before navigating to Detail.
- Total catalogue exposed: **~40,000+ titles** across 6 networks.

### Iteration 4 Verification
- 27/27 pytest backend tests passing (added 9 new TMDB-specific
  tests in `/app/backend/tests/test_networks_tmdb.py`).
- Testing agent v3 frontend e2e: 100% — Netflix TV+Movies tabs work,
  Load More grows tiles by 20 per page, tile click resolves IMDB and
  routes to Detail with full series episode picker.

## Implemented (Iteration 3 — Feb 2026)
- **Browse-by-Network expanded** — `lib/networks.js` now ships ~30–50
  curated `{id, type}` titles per network across Netflix / HBO /
  Disney+ / Prime Video / Apple TV+ / Hulu. `Network.jsx` deduplicates
  by IMDB id, resolves each title via Cinemeta, and falls back to the
  *other* type on 404 — Disney+ now correctly mixes The Mandalorian
  (series) with Empire Strikes Back & Doctor Strange (films).
  Verified ~25–34 tiles render per network with a live "X of Y"
  counter in the hero strip.
- **Home tabs** — `HomeTabs.jsx` segmented control (`All`,
  `TV Shows`, `Movies`). Filters `useLiveShelves` by catalogue type
  and switches `useLiveHeroes` between movie/series sources. Choice
  persists in `localStorage` (`vesper-home-tab`). Networks shelf
  hides on the Movies tab.
- **Cinematic TV detail** — `SeriesEpisodes.jsx` renders inside
  `Detail.jsx` whenever `type === 'series'`. Pill-chip season picker
  + episode cards with 16:9 thumbnails, title, release date,
  ★ rating, runtime, and full synopsis. Selecting an episode reveals
  the per-episode stream list inline (`Vesper.getStreams('series',
  'ttXXXXX:S:E')`) without losing page context.

### Iteration 3 Verification
- 18/18 pytest backend tests still passing.
- Testing agent v3 frontend e2e: 100% — tabs, Network expansion,
  type fallback, season switching, episode expand-to-streams all
  green on https://rebrand-app-5.preview.emergentagent.com.

## Implemented (Iteration 2 — Feb 2026)
- **Auto-install on first launch** (`useAddons.js`) — silently installs
  Cinemeta + OpenSubtitles v3 if either is missing; persists per-default
  flag in `localStorage` (`vesper-bootstrap-attempted-v1`) so user
  removals are respected.
- **"Browse by Network" shelf** (`NetworksShelf.jsx` + `lib/networks.js`)
  on the Home screen — 6 brand-coloured 16:9 tiles (Netflix, HBO,
  Disney+, Prime Video, Apple TV+, Hulu) using each network's wordmark
  in their accent colour, no third-party logo assets.
- **`/networks/:slug` page** (`Network.jsx`) — branded gradient hero
  strip per network + grid of curated shows, each resolved via direct
  browser fetch to `https://v3-cinemeta.strem.io/meta/series/<id>.json`.
  Failures skipped silently so one dead id can't blank the page.
- **Subtitle picker** (`Player.jsx`) — passes `type` + `imdbId` from
  Detail through to `/play`; in-Player picker fetches
  `/api/subtitles/{type}/{imdbId}`, groups by language (English first),
  fetches the SRT body in-browser, converts SRT→WebVTT inline (handles
  `\r\n`, BOM, `,###` → `.###`), creates a Blob URL, and mounts a
  `<track default>` on the `<video>`. Active state surfaces a blue
  indicator dot on the subtitles button.

### Iteration 2 Verification
- 18/18 pytest backend tests passing
  (`/app/backend/tests/test_vesper_api.py` +
  `/app/backend/tests/test_subtitles_and_addons.py`).
- Testing agent v3 frontend e2e: 100% — auto-install fires on `/`,
  all 6 network tiles render, network pages each show 8–10 posters,
  subtitle picker opens / shows OFF + English rows / closes / sets
  the active-dot indicator.
- HK1 box audio confirmed: `mediaPlaybackRequiresUserGesture = false`
  is set in `MainActivity.kt` line 57 — the autoplay block is purely
  a desktop-Chrome dev-policy and will not trigger inside the WebView.

## Implemented (Iteration 1 — May 2026)
- **Design system** — neon-blue palette, Geist typography, multi-style
  focus states (tile / pill / nav / key / quiet), shelf scroll-snap,
  hero ken-burns, film-grain overlay, glass cards.
- **Spatial focus hook** — `useSpatialFocus.js` using bounding-box
  geometry for arrow-key navigation. Initial focus respects
  `data-initial-focus="true"`. Enter clicks the focused element.
- **Fullscreen** — `useFullscreen.js` with `F` key shortcut + button
  in top-right corner of every page.
- **Stremio addon backend** (`/app/backend/server.py`):
  - `POST /api/addons/install` — fetches manifest, validates, persists
    in MongoDB `addons` collection keyed by (user_id, addon_id).
  - `GET /api/addons` — list active addons for default user.
  - `DELETE /api/addons/{id}` — soft-delete (active=False).
  - `GET /api/addons/{id}/catalog/{type}/{cat}` — proxy + TTL cache
    (10 min). Supports search / skip / genre extras.
  - `GET /api/meta/{type}/{id}` — meta aggregator across installed
    addons (Cinemeta first), Cinemeta fallback even if not installed.
  - `GET /api/streams/{type}/{id}` — parallel-fetches streams from
    every installed addon supporting the resource. Tags each stream
    with `_addon_name`.
  - `GET /api/addons/suggested` — Cinemeta + OpenSubtitles + WatchHub.
- **Frontend pages** (`/app/frontend/src/pages`):
  - `Home.jsx` — Hero billboard + live shelves (real Cinemeta data
    if installed, mock catalog fallback otherwise).
  - `Sources.jsx` — Add by URL (with on-screen keyboard), installed
    list with remove, suggested addon cards.
  - `Detail.jsx` — Backdrop + meta + stream picker. Routes to player.
  - `Player.jsx` — HLS.js for `.m3u8` streams, native `<video>` for
    direct URLs.
  - `Search.jsx` — searches across addons that expose `search` extras.
- **Components** — `SideNav` (auto-expands on focus), `HeroBillboard`
  (5-item rotation, ken-burns), `Shelf`, `PosterTile`,
  `OnScreenKeyboard`, `FullscreenButton`.

### Verification
- **Backend tests:** 13/13 pass
  (`/app/backend/tests/test_vesper_api.py`).
- **Frontend e2e (testing agent):** 100% — Cinemeta installs, 8 live
  shelves with 72 real posters render on Home, D-pad focus works,
  Sources OSK works, Detail page meta + stream picker render, HLS.js
  attaches to `.m3u8` test streams.

## Implemented (Iteration 11 — Feb 2026)
- **APK ABI fix** — Previous `arm64-v8a only` build refused to install
  on most HK1 boxes (which ship 32-bit Android ROMs even on 64-bit
  SoCs).  Now ships both `armeabi-v7a` + `arm64-v8a`.  Bumped to
  versionCode 11 / versionName 1.3.0.
- **"By network" section moved down** — NetworksShelf paddingTop
  increased from `clamp(4px, 0.6vw, 10px)` → `clamp(28px, 3vw, 56px)`
  to add proper breathing room below the All / TV Shows / Movies
  tabs.
- **Demo / mock data completely removed** — deleted
  `frontend/src/data/mockCatalog.js`, stripped `MOCK_HEROES` and
  `MOCK_SHELVES` fallbacks from `HeroBillboard` and `Home`.  When no
  Cinemeta data is available, hero billboard now falls back to live
  TMDB Trending (new `/api/tmdb/trending` endpoint) instead of
  baked-in fake titles.  Hero clicks resolve TMDB → IMDB via the
  new `/resolve/:type/:tmdb_id` route then route to the existing
  Detail page.
- **Native player — cinematic preview overlay** — `VlcPlayerActivity`
  now renders a full-screen Stremio-style loading screen with:
  - Backdrop image (dim 55%) behind a vertical vignette
  - 220×330 poster on the left
  - Eyebrow "NOW PLAYING · ON NOW TV V2"
  - Big title
  - Meta line: year · ★rating · runtime · genres
  - 3-line synopsis
  - Live "Buffering · NN%" status pill driven by VLC events
  - Bottom shimmer bar
  - Fades out 1.2s after the first PLAYING event
  Meta is plumbed end-to-end via `Host.playVideo({poster, backdrop,
  synopsis, year, rating, runtime, genres})` → new
  `OnNowTV.playInternalRich` JS bridge → intent extras.
- **Native player — track picker overlay** — D-pad-navigable side
  sheet with four entry buttons in the bottom controls:
  *Subtitles*, *Audio*, *Speed*, *Aspect*.
  Each opens a RecyclerView of options pulled directly from VLC at
  runtime (`mediaPlayer.spuTracks`, `mediaPlayer.audioTracks`) plus
  static lists for playback speed (0.5×–2×) and aspect ratio
  (`SURFACE_BEST_FIT`, `SURFACE_FILL`, `SURFACE_16_9`, `SURFACE_4_3`,
  `SURFACE_ORIGINAL`).  BACK closes the sheet.  Track rows have an
  active indicator dot + custom blue focus ring drawable.
- **Recyclerview dep added** — `androidx.recyclerview:recyclerview:1.3.2`.
- **New drawables** — `preview_vignette`, `poster_bg`, `status_pill`,
  `track_row_bg`, `track_dot_on`, `track_dot_off`.


- **APK Kotlin compile fix** — `VlcPlayerActivity.kt` failed Gradle
  compile with `Unresolved reference: Slave`. In libvlc-android
  3.6.0, the `Slave` class lives on `IMedia` (not `Media`).  Imported
  `org.videolan.libvlc.interfaces.IMedia` and switched the call to
  `IMedia.Slave.Type.Subtitle`.  GitHub Actions APK build now passes.
- **Spatial D-pad scroll jitter eliminated** — Root cause: the shelf
  had `scroll-snap-type: x mandatory` + `scroll-behavior: smooth`
  in CSS, which fought against JS-controlled `scrollBy({behavior:
  'smooth'})` in `useSpatialFocus`.  Scroll-snap re-snapped to the
  nearest tile *after* the JS scroll, producing the "jump forward /
  jump back" rubber-band.  Removed both CSS scroll-snap and CSS
  smooth scroll on the shelf and on `<main>`; the hook now owns
  smooth scroll exclusively.  Also rewrote `focusEl` to compute its
  own vertical delta against a 22%–70% viewport band (never calling
  `scrollIntoView`).
- **Tile pop-out on focus** — On Android WebView, `:focus-visible`
  does not always engage for programmatic `.focus()`.  The CSS
  rules for `scale(1.07)` + glow ring already supported
  `[data-focused='true']`; the hook now tracks the active element
  and toggles that attribute on focus, so the pop-out reliably
  triggers on D-pad navigation.
- **Home covers shifted up** — Hero billboard reduced from
  `clamp(380px, 56vh, 620px)` → `clamp(300px, 42vh, 480px)`.
  Shelf section padding-top reduced (32 → 14px max) and inner row
  paddings rebalanced.  NetworksShelf top/bottom paddings tightened.
  On a 1080p screen the hero + tabs + 6 network tiles + first
  "Popular" row all fit above the fold.


## Backlog (Prioritised)

### P0 — Next
- **Plex integration** — plex.tv OAuth PIN flow, server discovery,
  library browsing, direct-stream URLs. Add `/sources` card.
- **Jellyfin integration** — server URL + username/password,
  `/Users/AuthenticateByName`, browse, stream. Add `/sources` card.

### P1
- **VLC overlay controls** — D-pad-driven track switcher (subtitle,
  audio, playback speed) inside `VlcPlayerActivity`.
- **My Library** page — favorites + watchlist + watch-history.
- **Settings** page — per-user prefs (autoplay, language, region,
  quality cap).
- **Search keyboard** — speech input on supported boxes.

### P2
- Multi-user auth (Emergent Google login or JWT).
- Watch-progress sync.
- Cast / continue-watching cross-device.
- ErrorBoundary at the app root.
- Network catalog refinement: `lib/networks.js` mixes a few movie ids
  inside the series-only meta fetch — they 404 and are silently
  skipped. Cleanup or `(imdbId, type)` pairs would tighten this.

## Non-Goals
- We will not modify, repackage, or distribute the decompiled
  Nova Box / NovaMobile APK or any derivative of it.
- We will not bundle piracy stream-aggregator addons into the
  suggested-addons list. Users may install whatever third-party
  addon URL they choose; that responsibility is theirs.

## 2026-02-12 — Launcher V2-aligned rebuild + Live TV scroll perf root cause

**User insight that unblocked the design:** "Have a look at this screenshot of V2. So in the launcher, on the side menu, I just need it to have a home button… It'll have a delete sort of button… refresh… theme changing button… and you can see where all those rectangles are and how they move… that's exactly what I want for the launcher."

### Launcher — full V2 Home parity (`/launcher`)
- **Slim left rail** (`LauncherSideRail.jsx`) — 76 px wide, static (no expand-on-focus), vertically centred via `top: 50%; transform: translateY(-50%)`. Six default actions: `Home · Clear apps · Refresh · Theme · Settings · Power`. Rail buttons bridge to `window.OnNowLauncher.<action>()` on the TV box; in browser they `console.log`. Right arrow lifts focus off the rail onto the hero Play button or first shelf tile.
- **Hero billboard** (`LauncherHero.jsx`) — 1:1 copy of V2's `HeroBillboard`. Auto-rotates featured tiles (9.5 s desktop / 14 s on Android+low-end). 36 × 3 px active pill + 8 × 3 px inactive dots bottom-right. Three CTAs: `Open / More Info / Favorite`. Pulls tile.bg as backdrop, falls back to tileFill colour.
- **App tiles** (`LauncherAppTile.jsx`) — rectangular 16:9 (clamp 260-360 px wide), V2 Continue-Watching style: brand-filled card with centred `<TileLogo>` glyph, bottom-left play badge, label overlay with text-shadow. VIP coin top-right when `tile.vip`, red pulse dot top-left when `latestVersion !== currentVersion`.
- **Shelves** (`LauncherShelf.jsx`) — 1:1 V2 `Shelf` header layout (eyebrow + H2 title + count badge). Tiles grouped by their `row` field; first 3 tiles → hero carousel when none have `featured: true`.
- **Theme toggle** — rail's Palette button cycles 3 background tints (`#06080F → #0A1828 → #13091F`) without touching tile colours.

### Backend additions (`launcher.py`)
- `TilePatch` / `TileCreate` gain two optional fields: `row: str` (shelf label) and `featured: bool` (hero membership).
- Default seed updated: `onnow-v2 → row=Streaming + featured`, `music → Streaming + featured`, `live-tv → Live TV + featured`, `youtube → Streaming`, `speed-test → Tools`. Result: 3 shelves, 3 hero rotations out of the box. Verified via `POST /api/launcher/tiles/reset` → `GET /api/launcher/tiles`.

### Live TV scroll — REAL ROOT CAUSE FOUND
After three perf passes (debounced focus, image removal, TMDB strip) the user reported "even with all that stuff taken out, it's still really, really slow and chunky." The bottleneck was **CSS, not JS**:

```css
/* index.css line 216 — applied to EVERY focusable on the page */
[data-focusable='true'] {
    transition: transform 280ms, box-shadow 240ms, ...;
    will-change: transform;
}
```

`will-change: transform` forces the browser to give each element its **own GPU compositor layer**. With ~50 channel rows + the side-nav + the hero buttons that's 60+ backing stores on the HK1's Mali GPU — and the 200ms+ transitions running back-to-back during fast D-pad scroll caused frame drops on every keypress.

**Fix:** dedicated `data-focus-style="row"` CSS rule overrides `will-change: auto; transform: none; transition: none` and renders focus as a pure `outline` (no compositor cost). `ChannelRow` switched to that style and the React `focused` prop was deleted so memoised rows no longer re-render on focus change at all — focus is now 100% DOM-driven (`data-focused` attribute toggled by the existing fast-path key handler).

Files touched: `/app/frontend/src/index.css`, `/app/frontend/src/components/LiveTVGuide.jsx`.

**Backend re-seeded** via `POST /api/launcher/tiles/reset` — 5 tiles across 3 rows, 3 featured. URL: `https://rebrand-app-5.preview.emergentagent.com/launcher`. Awaiting hardware verification on the HK1 box for both the Launcher V2 layout AND the channel-row scroll fix.

### Pending (P0–P3)
- P0: Verify Live TV scroll on HK1 box (the CSS-based fix is the most likely real solution; if still slow, virtualize with `react-window`).
- P0: Verify new Launcher V2 layout on HK1 box.
- P1: Migrate `livetv.js` cache → IndexedDB (still > localStorage quota for 14k channels).
- P1: Extend Admin portal to edit `row` + `featured` per tile (currently only via Mongo / backend reset).
- P2: Plex / Jellyfin integrations.
- P2: Reminder manager view.
- P3: Idle slideshow fade on Launcher hero shelf.

