/**
 * Detects the Android host environment (the WebView wrapper that
 * sideloads the app onto the HK1 box).  Exposes:
 *
 *   - `isAndroid`  — true when running inside the OnNowTV WebView
 *   - `isLowEnd`   — Android reports its memory class is small, OR
 *                    the device looks low-end via heuristic UA sniffing
 *   - `playVideo({url, title, type})` — hands a stream off to the
 *     system video player (VLC / MX Player / Kodi / etc.).  Returns
 *     true if it dispatched, false if no Android bridge is available
 *     (so the caller can fall back to the in-page <video>).
 */

const Host = (() => {
    // Look for the Android wrapper's JS interface under any of the
    // known names — different APK builds have used different
    // identifiers over time.  We accept ANY of them so libVLC
    // playback survives an APK rename / refactor.
    const w = typeof window !== 'undefined' ? window : null;
    const a =
        (w && w.OnNowTV) ||
        (w && w.OnNowLauncher) ||
        (w && w.AndroidHost) ||
        (w && w.VesperTV) ||
        null;
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';

    // Consider ourselves on the Android wrapper when ANY known
    // bridge method exists — not just `isAndroidHost`.  Older APKs
    // shipped without `isAndroidHost` but still had playInternal,
    // and we were incorrectly classifying them as "browser only".
    const isAndroid =
        !!a &&
        (typeof a.isAndroidHost === 'function' ||
            typeof a.playInternalRich === 'function' ||
            typeof a.playInternal === 'function' ||
            typeof a.playExternal === 'function' ||
            typeof a.playVideo === 'function' ||
            typeof a.launchApp === 'function');
    const isOnNowTV = /OnNowTV\//.test(ua) || /OnNowLauncher\//.test(ua);

    let lowEnd = false;
    if (isAndroid) {
        try {
            if (typeof a.deviceClass === 'function') {
                lowEnd = a.deviceClass() === 'low';
            }
        } catch {
            lowEnd = false;
        }
    } else {
        // Browser fallback heuristic — covers HK1-style cheap boxes
        // running TV browsers, Fire TV Silk, etc.
        const cores = navigator.hardwareConcurrency || 4;
        const mem = navigator.deviceMemory || 4;
        if (cores <= 2 || mem <= 2) lowEnd = true;
    }

    const playVideo = ({
        url,
        title,
        type,
        subtitleUrl,
        poster,
        backdrop,
        synopsis,
        year,
        rating,
        runtime,
        genres,
        startAtMs,
        cwId,
    } = {}) => {
        if (!url) return false;
        // Internal libVLC player (native, every codec, in-app).
        //
        // Order of attempts on the Android wrapper:
        //   1. playInternalRich with the FULL 13-arg signature
        //      (startAtMs + cwId — used by the latest APK build for
        //      Continue Watching resume).
        //   2. playInternalRich with the LEGACY 11-arg signature
        //      (older APKs that don't know about startAtMs).  Kotlin's
        //      @JavascriptInterface is strict about argument count —
        //      a 13-arg call to an 11-arg method throws, and without
        //      this retry the call silently falls through and the
        //      Play button does nothing.  This was the cause of
        //      "the libVLC player's gone completely" after the JS
        //      was updated faster than the APK.
        //   3. playInternal — the original 3-arg signature in case
        //      the APK is even older.
        if (isAndroid && typeof a.playInternalRich === 'function') {
            try {
                a.playInternalRich(
                    url,
                    title || '',
                    subtitleUrl || '',
                    poster || '',
                    backdrop || '',
                    synopsis || '',
                    year || '',
                    rating == null ? '' : String(rating),
                    runtime || '',
                    Array.isArray(genres) ? genres.join(' · ') : (genres || ''),
                    type || '',
                    typeof startAtMs === 'number' ? Math.floor(startAtMs) : 0,
                    cwId || ''
                );
                return true;
            } catch {
                // Older APK — retry with the 11-arg legacy signature.
                try {
                    a.playInternalRich(
                        url,
                        title || '',
                        subtitleUrl || '',
                        poster || '',
                        backdrop || '',
                        synopsis || '',
                        year || '',
                        rating == null ? '' : String(rating),
                        runtime || '',
                        Array.isArray(genres) ? genres.join(' · ') : (genres || ''),
                        type || ''
                    );
                    return true;
                } catch {
                    /* fall through to playInternal */
                }
            }
        }
        if (isAndroid && typeof a.playInternal === 'function') {
            try {
                a.playInternal(url, title || '', subtitleUrl || '');
                return true;
            } catch {
                return false;
            }
        }
        return false;
    };

    const playExternal = ({ url, title, type } = {}) => {
        if (!url) return false;
        if (isAndroid && typeof a.playExternal === 'function') {
            try {
                a.playExternal(url, title || '', mimeFor(url, type));
                return true;
            } catch {
                return false;
            }
        }
        // Older APK versions used `playVideo` as the external handoff
        if (isAndroid && typeof a.playVideo === 'function') {
            try {
                a.playVideo(url, title || '', mimeFor(url, type));
                return true;
            } catch {
                return false;
            }
        }
        return false;
    };

    return {
        isAndroid,
        isOnNowTV,
        isLowEnd: lowEnd,
        playVideo,    // legacy — now always returns false
        playExternal, // explicit "open in VLC" — opt-in only
        publicAsset,
    };
})();

/**
 * Resolve a public-folder asset URL (e.g. "networks/disney-plus.webp")
 * to something that works both in the hosted preview (http://) and
 * in the sideloaded APK (file:///android_asset/web/index.html).
 *
 * Under `file://` an absolute path like "/networks/x.webp" resolves
 * to the device root and 404s.  We resolve against `document.baseURI`
 * instead, which always points at the index.html the WebView loaded.
 */
function publicAsset(path) {
    if (!path) return path;
    const clean = path.startsWith('/') ? path.slice(1) : path;
    if (typeof window === 'undefined') return `/${clean}`;
    if (window.location.protocol === 'file:' && typeof document !== 'undefined') {
        try {
            return new URL(clean, document.baseURI).toString();
        } catch {
            return `./${clean}`;
        }
    }
    return `/${clean}`;
}

function mimeFor(url, type) {
    const u = (url || '').toLowerCase();
    if (u.includes('.m3u8')) return 'application/x-mpegurl';
    if (u.includes('.mpd')) return 'application/dash+xml';
    if (u.includes('.mkv')) return 'video/x-matroska';
    if (u.includes('.mp4')) return 'video/mp4';
    if (u.includes('.webm')) return 'video/webm';
    if (u.includes('.ts')) return 'video/mp2t';
    return type || 'video/*';
}

// Expose performance mode to CSS so we can switch off heavy effects.
if (typeof document !== 'undefined') {
    if (Host.isLowEnd) document.documentElement.classList.add('vesper-low-end');
    if (Host.isAndroid) document.documentElement.classList.add('vesper-host-android');
}

// Debug aid — accessible from `chrome://inspect` against the box.
// Tells us EXACTLY which bridge object & methods the wrapper APK
// has exposed.  When the user reports "libVLC isn't firing", we
// run `window.__OnNowDebug()` and immediately see whether the
// playInternal method is missing or the wrapper is just renamed.
if (typeof window !== 'undefined') {
    window.__OnNowDebug = () => {
        const sources = ['OnNowTV', 'OnNowLauncher', 'AndroidHost', 'VesperTV'];
        const report = { ua: navigator.userAgent };
        for (const name of sources) {
            const obj = window[name];
            if (obj) {
                report[name] = {};
                for (const k of [
                    'isAndroidHost',
                    'deviceClass',
                    'playInternalRich',
                    'playInternal',
                    'playExternal',
                    'playVideo',
                    'launchApp',
                ]) {
                    report[name][k] = typeof obj[k];
                }
            } else {
                report[name] = '(not present)';
            }
        }
        report.host = {
            isAndroid: Host.isAndroid,
            isOnNowTV: Host.isOnNowTV,
            isLowEnd: Host.isLowEnd,
        };
        // eslint-disable-next-line no-console
        console.log('[OnNow debug]', JSON.stringify(report, null, 2));
        return report;
    };
}

export default Host;
