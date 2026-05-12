import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
    RefreshCw,
    Star,
    Loader2,
    LogOut,
    Tv as TvIcon,
    Heart,
    Play,
    Search as SearchIcon,
    X as XIcon,
} from 'lucide-react';
import {
    getCreds,
    clearCreds,
    getLiveCategories,
    getLiveStreams,
    getShortEpg,
    decodeEpg,
    getStreamUrl,
    getFavorites,
    isFavorite,
    toggleFavorite,
    clearEpgCache,
    getFullEpg,
    getProgramBackdrop,
} from '@/lib/livetv';
import Host from '@/lib/host';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import LiveTVEpgPanel from './LiveTVEpgPanel';

const VIRTUAL_FAVORITES_ID = '__favorites__';
const VIRTUAL_ALL_ID = '__all__';

/**
 * TVMate-grade live TV guide.
 *
 *   ┌──── HERO (cinematic, full-width, video bleeds into gradient) ────┐
 *   │  live video  ▒▒▒▒▒  channel title · NOW PLAYING + progress  ★ ⟳  │
 *   └──────────────────────────────────────────────────────────────────┘
 *   ┌─── categories ──┬─── channels (two-line rows) ──┬─── EPG ────────┐
 *   │ Favorites       │  10  [logo]  CHANNEL          │ Today          │
 *   │ UK CHANNELS     │           Now: Program ⬛⬛⬜⬜  │ 18:00 · Show A │
 *   │ Sky Sports      │  11  [logo]  CHANNEL          │ 18:30 · Show B │
 *   │ ...             │           Now: Program ⬛⬛⬛⬜  │ ...            │
 *   └─────────────────┴───────────────────────────────┴────────────────┘
 *
 *   Pressing the "Full Guide" button → TiviMate-style horizontal grid
 *   overlay with NOW line, 24-h ruler, channels down the side.
 */
export default function LiveTVGuide({ onSignOut }) {
    useSpatialFocus();

    const [creds] = useState(() => getCreds());
    const [categories, setCategories] = useState([]);
    const [activeCat, setActiveCat] = useState(VIRTUAL_FAVORITES_ID);
    const [channels, setChannels] = useState([]);
    const [loadingCats, setLoadingCats] = useState(true);
    const [loadingChs, setLoadingChs] = useState(false);
    const [err, setErr] = useState(null);
    const [focusedChannel, setFocusedChannel] = useState(null);
    const [epgByCh, setEpgByCh] = useState({}); // stream_id → [decoded short epg]
    const [refreshing, setRefreshing] = useState(false);
    const [favs, setFavs] = useState(getFavorites());
    const [searchQ, setSearchQ] = useState('');
    // Full catalogue used ONLY for the search bar (global search
    // across every category).  Loaded once in the background on
    // mount; never directly browsed in the UI.
    const [allChannels, setAllChannels] = useState([]);
    // The channel that is CURRENTLY PLAYING in the hero preview.
    // Stays null until the user explicitly clicks a channel — that
    // way scrolling through 100 channels never spawns 100 live HLS
    // sessions and the UI feels light on low-end TV boxes.
    const [playingChannel, setPlayingChannel] = useState(null);

    // Refs used to programmatically move D-pad focus between the
    // three columns (categories → channels → EPG).
    const channelsRef = useRef(null);
    const epgRef = useRef(null);
    // Set to true when the user presses Enter on a category — once
    // the channel list re-renders we move focus to the first row.
    const pendingChannelFocusRef = useRef(false);

    const handlePickCategory = (catId) => {
        setActiveCat(catId);
        pendingChannelFocusRef.current = true;
        // Drop any preview from the previous category — its channel
        // is no longer in the visible list.
        setPlayingChannel(null);
    };

    // After channels finish loading following an Enter on a category,
    // jump focus to the first CHANNEL ROW (NOT the search bar).
    useEffect(() => {
        if (!pendingChannelFocusRef.current) return;
        if (loadingChs) return;
        if (!channels.length) {
            pendingChannelFocusRef.current = false;
            return;
        }
        const t = setTimeout(() => {
            const first = channelsRef.current?.querySelector(
                '[data-testid^="channel-"][data-focusable="true"]'
            );
            if (first) {
                first.focus({ preventScroll: true });
                first.setAttribute('data-focused', 'true');
                channelsRef.current.scrollTop = 0;
            }
            pendingChannelFocusRef.current = false;
        }, 30);
        return () => clearTimeout(t);
    }, [channels, loadingChs]);

    // Single unified handler for Right / Left so the two columnar
    // hops don't accidentally fire twice on the same keypress.  A
    // previous version registered them as separate listeners — both
    // ran for the same Right, so Right-from-Category moved focus to
    // a channel, then the SAME event also moved that focus on into
    // the EPG row.  Now we evaluate exactly one hop per keypress.
    //
    // We ALSO hijack Up/Down INSIDE the channel list with a direct
    // next-sibling / previous-sibling jump.  The default geometric
    // spatial-nav inspects every focusable on the page (~200 of
    // them when the guide is open) — calling getBoundingClientRect
    // and getComputedStyle on each — which costs 50–500 ms per
    // keypress on the HK1's WebView and was the root cause of the
    // "3-second delay when I press down" report.  Bypassing it for
    // channel-row → channel-row hops drops that to <10 ms.
    useEffect(() => {
        const onKey = (e) => {
            const ae = document.activeElement;
            if (!ae) return;
            const cats = document.querySelector(
                '[data-testid="livetv-categories"]'
            );
            const channelsEl = channelsRef.current;
            const epgEl = epgRef.current;
            if (!cats || !channelsEl || !epgEl) return;

            const inCats = cats.contains(ae);
            const inChannels = channelsEl.contains(ae);
            const inEpg = epgEl.contains(ae);

            // -------- FAST-PATH: Up / Down inside the channel list --------
            // Only runs when the active element is an actual channel
            // row (data-testid starts with "channel-") — leaves the
            // SearchBar's own ArrowDown / ArrowUp handlers alone.
            if (
                inChannels &&
                (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
                ae.matches('[data-testid^="channel-"][data-focusable="true"]')
            ) {
                const rows = channelsEl.querySelectorAll(
                    '[data-testid^="channel-"][data-focusable="true"]'
                );
                let idx = -1;
                for (let i = 0; i < rows.length; i++) {
                    if (rows[i] === ae) {
                        idx = i;
                        break;
                    }
                }
                if (idx === -1) return;

                if (e.key === 'ArrowDown') {
                    const next = rows[idx + 1];
                    if (next) {
                        e.preventDefault();
                        e.stopPropagation();
                        // Clear the old data-focused so the visual
                        // highlight follows the real focus.
                        ae.removeAttribute('data-focused');
                        next.focus({ preventScroll: true });
                        next.setAttribute('data-focused', 'true');
                        // Cheap edge-of-viewport scroll: only nudge
                        // if the next row is below the visible area.
                        const cr = channelsEl.getBoundingClientRect();
                        const nr = next.getBoundingClientRect();
                        if (nr.bottom > cr.bottom - 8) {
                            channelsEl.scrollTop +=
                                nr.bottom - (cr.bottom - 8);
                        }
                    }
                    return;
                }
                // ArrowUp
                if (idx === 0) {
                    // Top of the list → jump to the search bar.
                    const search = channelsEl.querySelector(
                        '[data-testid="livetv-search-input"]'
                    );
                    if (search) {
                        e.preventDefault();
                        e.stopPropagation();
                        ae.removeAttribute('data-focused');
                        search.focus({ preventScroll: true });
                        search.setAttribute('data-focused', 'true');
                        channelsEl.scrollTop = 0;
                    }
                    return;
                }
                const prev = rows[idx - 1];
                if (prev) {
                    e.preventDefault();
                    e.stopPropagation();
                    ae.removeAttribute('data-focused');
                    prev.focus({ preventScroll: true });
                    prev.setAttribute('data-focused', 'true');
                    const cr = channelsEl.getBoundingClientRect();
                    const pr = prev.getBoundingClientRect();
                    if (pr.top < cr.top + 8) {
                        channelsEl.scrollTop -= cr.top + 8 - pr.top;
                    }
                }
                return;
            }

            if (e.key === 'ArrowRight') {
                if (inCats) {
                    const first = channelsEl.querySelector(
                        '[data-testid^="channel-"][data-focusable="true"]'
                    );
                    if (first) {
                        e.preventDefault();
                        e.stopPropagation();
                        first.focus({ preventScroll: true });
                        first.setAttribute('data-focused', 'true');
                    }
                } else if (inChannels) {
                    // Land on the first FUTURE program (the one users
                    // can actually set reminders on) — not the NOW
                    // row which can't be acted upon.
                    const target =
                        epgEl.querySelector(
                            '[data-testid="epg-row-future-first"]'
                        ) ||
                        epgEl.querySelector(
                            '[data-focusable="true"]:not([disabled])'
                        );
                    if (target) {
                        e.preventDefault();
                        e.stopPropagation();
                        target.focus({ preventScroll: true });
                        target.setAttribute('data-focused', 'true');
                    }
                }
                return;
            }

            if (e.key === 'ArrowLeft') {
                if (inEpg) {
                    const target =
                        channelsEl.querySelector(
                            `[data-testid="channel-${focusedChannel?.stream_id}"]`
                        ) ||
                        channelsEl.querySelector(
                            '[data-testid^="channel-"][data-focusable="true"]'
                        );
                    if (target) {
                        e.preventDefault();
                        e.stopPropagation();
                        target.focus({ preventScroll: true });
                        target.setAttribute('data-focused', 'true');
                    }
                } else if (inChannels) {
                    // Channel → category rail (return to the active
                    // category so the user is back where they came
                    // from, not at the top of the list).
                    const activeCatEl = cats.querySelector(
                        `[data-testid="cat-${activeCat}"]`
                    );
                    const target =
                        activeCatEl ||
                        cats.querySelector('[data-focusable="true"]');
                    if (target) {
                        e.preventDefault();
                        e.stopPropagation();
                        target.focus({ preventScroll: true });
                        target.setAttribute('data-focused', 'true');
                    }
                }
            }
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [focusedChannel?.stream_id, activeCat]);

    // --- load categories on mount ---
    const loadCats = async () => {
        setLoadingCats(true);
        setErr(null);
        try {
            const cats = await getLiveCategories(creds);
            setCategories(cats);
            // If we landed on Favorites but there are none, jump to
            // the first real category so the user sees content
            // immediately on first launch.
            if (
                activeCat === VIRTUAL_FAVORITES_ID &&
                favs.length === 0 &&
                cats.length > 0
            ) {
                setActiveCat(cats[0].category_id);
            }
        } catch (e) {
            setErr(e?.message || 'Could not load categories');
        } finally {
            setLoadingCats(false);
        }
    };

    useEffect(() => {
        loadCats();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Background prefetch of the FULL channel catalogue for global
    // search.  Fires once on mount; result is cached for 6 h on disk
    // by `getLiveStreams`, so a re-mount is instant.  This list is
    // never rendered as a category — only used to power the search
    // bar across every category at once.
    useEffect(() => {
        let cancel = false;
        (async () => {
            try {
                const list = await getLiveStreams(creds, null);
                if (!cancel) setAllChannels(list);
            } catch {
                /* swallow — search just stays scoped to active category */
            }
        })();
        return () => {
            cancel = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // BACKGROUND EPG warmer intentionally disabled.  On the HK1 box
    // the constant requestIdleCallback churn (even at idle priority)
    // competes with input handling and caused 2–3 s D-pad lag in the
    // channel list.  Full EPG is fetched on-demand by the right-side
    // panel for whichever channel is currently focused — that single
    // fetch is enough; pre-warming dozens of channels in the
    // background was net-negative.

    // --- load channels when active category changes ---
    useEffect(() => {
        let cancel = false;
        (async () => {
            setLoadingChs(true);
            setChannels([]);
            try {
                if (activeCat === VIRTUAL_FAVORITES_ID) {
                    if (!cancel) setChannels(favs);
                } else if (activeCat === VIRTUAL_ALL_ID) {
                    // "All Channels" — fetch the entire catalogue
                    // (Xtream returns every channel when no
                    // category_id is supplied).
                    const list = await getLiveStreams(creds, null);
                    if (!cancel) setChannels(list);
                } else {
                    const list = await getLiveStreams(creds, activeCat);
                    if (!cancel) setChannels(list);
                }
            } catch (e) {
                if (!cancel)
                    setErr(e?.message || 'Could not load channels');
            } finally {
                if (!cancel) setLoadingChs(false);
            }
        })();
        return () => {
            cancel = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeCat, favs]);

    // Auto-focus the first channel when the channel list changes so
    // the hero preview starts streaming immediately.
    useEffect(() => {
        if (channels.length > 0) {
            if (
                !focusedChannel ||
                !channels.find(
                    (c) => c.stream_id === focusedChannel.stream_id
                )
            ) {
                setFocusedChannel(channels[0]);
            }
        } else {
            setFocusedChannel(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [channels]);

    // Batched short-EPG fetch for VISIBLE channels — just enough so
    // the two-line row shows a "now playing" line.  Capped at 30
    // channels so we don't waste cycles on rows the user will
    // never see.  Full EPG pre-warm is a separate background loop
    // (see below) so this doesn't fight it for bandwidth.
    useEffect(() => {
        if (channels.length === 0) return undefined;
        let cancel = false;
        const queue = [...channels].slice(0, 30);
        const run = async () => {
            const batch = queue.splice(0, 6);
            await Promise.all(
                batch.map(async (ch) => {
                    if (cancel) return;
                    if (epgByCh[ch.stream_id]) return;
                    try {
                        const items = await getShortEpg(creds, ch.stream_id, 2);
                        if (cancel) return;
                        const decoded = (items || [])
                            .map(decodeEpg)
                            .filter(Boolean);
                        setEpgByCh((m) => ({
                            ...m,
                            [ch.stream_id]: decoded,
                        }));
                    } catch {
                        if (cancel) return;
                        setEpgByCh((m) => ({ ...m, [ch.stream_id]: [] }));
                    }
                })
            );
            if (!cancel && queue.length) setTimeout(run, 150);
        };
        run();

        return () => {
            cancel = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [channels]);

    // --- preview stream URL ---
    // The hero no longer plays HLS in-page (too slow on the HK1).
    // Clicking a channel goes straight to libVLC fullscreen.  We
    // still keep `playingChannel` state so the hero knows which
    // channel was last opened (for the backdrop/EPG continuity).
    const previewUrl = null;
    void playingChannel;  // intentional: state kept for future use

    // PRE-WARM: as soon as the user focuses (not clicks) a channel,
    // quietly resolve its HLS URL and ping `getHost()` so the
    // moment they hit OK the only work left is the libVLC launch.
    useEffect(() => {
        if (!focusedChannel?.stream_id) return undefined;
        let cancelled = false;
        const t = setTimeout(async () => {
            if (cancelled) return;
            try {
                await getStreamUrl(creds, focusedChannel.stream_id, 'ts');
            } catch {
                /* ignore */
            }
        }, 250);
        return () => {
            cancelled = true;
            clearTimeout(t);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [focusedChannel?.stream_id]);

    // Stop the preview when the user navigates AWAY from this page
    // entirely (component unmount handles it via cleanup above).

    // --- handlers ---
    //
    // Single-tap fast play: pressing OK on a channel goes STRAIGHT
    // into the native libVLC player in "live" mode — no in-page HLS
    // preview, no two-stage click.  That's the only way to match
    // TVMate-grade tune-in speed: the JS/WebView HLS pipeline is
    // inherently slower than libVLC native.
    const playChannel = async (ch) => {
        if (!ch) return;
        // Track this channel as the "playing" one so the hero shows
        // the right backdrop / EPG even though the actual playback
        // is happening in a separate fullscreen Activity.
        setPlayingChannel(ch);
        const tsUrl = await getStreamUrl(creds, ch.stream_id, 'ts');
        const hlsUrl = await getStreamUrl(creds, ch.stream_id, 'm3u8');
        if (
            Host.playVideo({
                url: tsUrl,
                title: ch.name,
                type: 'live',
                poster: ch.stream_icon || '',
                backdrop: ch.stream_icon || '',
                isLive: true,
            })
        ) {
            return;
        }
        // Web fallback (browser test only) — open the HLS stream in
        // a new tab so devs without the APK can still verify.
        window.open(hlsUrl, '_blank', 'noopener,noreferrer');
    };

    // Stable handler refs so React.memo on ChannelRow actually
    // skips re-renders.  Without these every list re-render would
    // hand each row a NEW function reference, defeating memoisation
    // and tanking the TV box's scroll perf.
    const playChannelRef = useRef(playChannel);
    playChannelRef.current = playChannel;

    // ── Debounced focus commit ─────────────────────────────────
    // The categories column and EPG side panel feel snappy because
    // they DON'T trigger React state on every keystroke.  The
    // channel column, however, was calling `setFocusedChannel(ch)`
    // on every row's `onFocus`, which re-rendered LiveTVGuide AND
    // (props changing) all 50 ChannelRows on every D-pad press.
    //
    // We now mirror the EPG-panel pattern: keep the visual focus
    // ring purely in the DOM (via `data-focused`, set by the
    // fast-path key handler) and ONLY push `focusedChannel` into
    // React state ~140 ms after the user stops scrolling.  No
    // re-render mid-scroll → instant arrow response on the HK1.
    const focusCommitTimerRef = useRef(null);
    const onChannelFocus = useCallback((ch) => {
        if (focusCommitTimerRef.current) {
            clearTimeout(focusCommitTimerRef.current);
        }
        focusCommitTimerRef.current = setTimeout(() => {
            setFocusedChannel(ch);
            focusCommitTimerRef.current = null;
        }, 140);
    }, []);
    useEffect(() => {
        return () => {
            if (focusCommitTimerRef.current) {
                clearTimeout(focusCommitTimerRef.current);
            }
        };
    }, []);

    const onChannelClick = useCallback((ch) => {
        // Click → commit immediately, no debounce, then play.
        if (focusCommitTimerRef.current) {
            clearTimeout(focusCommitTimerRef.current);
            focusCommitTimerRef.current = null;
        }
        setFocusedChannel(ch);
        playChannelRef.current(ch);
    }, []);

    // "Committed" channel — debounced behind focusedChannel.
    // Everything EXPENSIVE (hero re-render, TMDB backdrop fetch,
    // full-EPG side-panel fetch & render) reads from this state
    // instead of focusedChannel.  Now that `focusedChannel` itself
    // is debounced 140 ms (see onChannelFocus above), this only
    // needs to ride out the cleanup tail — 100 ms is plenty.
    const [committedChannel, setCommittedChannel] = useState(null);
    useEffect(() => {
        if (!focusedChannel) {
            setCommittedChannel(null);
            return undefined;
        }
        const t = setTimeout(
            () => setCommittedChannel(focusedChannel),
            100
        );
        return () => clearTimeout(t);
    }, [focusedChannel?.stream_id]); // eslint-disable-line react-hooks/exhaustive-deps

    const toggleFav = (ch) => {
        const next = toggleFavorite(ch);
        setFavs(next);
        if (activeCat === VIRTUAL_FAVORITES_ID) setChannels(next);
    };

    const refresh = async () => {
        setRefreshing(true);
        setEpgByCh({});
        clearEpgCache();
        try {
            await loadCats();
            if (activeCat === VIRTUAL_FAVORITES_ID) {
                setChannels(getFavorites());
            } else if (activeCat === VIRTUAL_ALL_ID) {
                const list = await getLiveStreams(creds, null);
                setChannels(list);
            } else {
                const list = await getLiveStreams(creds, activeCat);
                setChannels(list);
            }
        } finally {
            setRefreshing(false);
        }
    };

    const signOut = () => {
        clearCreds();
        onSignOut?.();
    };

    const currentEpg = useMemo(() => {
        const list = committedChannel?.stream_id
            ? epgByCh[committedChannel.stream_id]
            : null;
        if (!list?.length) return null;
        const now = Date.now();
        return (
            list.find((e) => e.start <= now && e.end >= now) || list[0] || null
        );
    }, [epgByCh, committedChannel?.stream_id]);

    const nextEpg = useMemo(() => {
        const list = committedChannel?.stream_id
            ? epgByCh[committedChannel.stream_id]
            : null;
        if (!list?.length) return null;
        const now = Date.now();
        return list.find((e) => e.start > now) || null;
    }, [epgByCh, committedChannel?.stream_id]);

    // Filtered channels.
    //   • With no search query → just the currently-active category
    //   • With a query → search across EVERY channel in the catalogue
    //     (loaded in the background above) so the user can find any
    //     channel without first picking the right category
    //
    // Render is hard-capped to MAX_RENDER (50) — even 120 rows
    // overwhelms the HK1's WebView during D-pad navigation (style
    // recalc on every focus change scales with DOM size).  Users
    // almost never want to arrow past 50 — search exists for the rest.
    const MAX_RENDER = 50;
    const visibleChannels = useMemo(() => {
        const q = searchQ.trim().toLowerCase();
        if (!q) {
            return channels.slice(0, MAX_RENDER);
        }
        const pool = allChannels.length > 0 ? allChannels : channels;
        const filtered = [];
        for (const c of pool) {
            if ((c.name || '').toLowerCase().includes(q)) {
                filtered.push(c);
                if (filtered.length >= MAX_RENDER) break;
            }
        }
        return filtered;
    }, [channels, allChannels, searchQ]);

    // Pre-compute per-row props ONCE per parent render so memoised
    // ChannelRow children don't re-render unnecessarily.
    //   • now-EPG lookup
    //   • favourite-status lookup  (reading localStorage in every row
    //     was the single biggest cause of "chunky middle column" on
    //     the HK1 — 200 rows × localStorage.getItem per keypress.)
    const favIds = useMemo(() => {
        const s = new Set();
        for (const f of favs) s.add(String(f.stream_id));
        return s;
    }, [favs]);
    const nowEpgByCh = useMemo(() => {
        const now = Date.now();
        const out = new Map();
        for (const ch of visibleChannels) {
            const list = epgByCh[ch.stream_id];
            if (!list || !list.length) continue;
            const cur = list.find((e) => e.start <= now && e.end >= now);
            if (cur) out.set(ch.stream_id, cur);
        }
        return out;
    }, [visibleChannels, epgByCh]);

    // Cheap counters for the search badge — total matches & total
    // available, computed without producing a giant array we'd then
    // render.
    const searchStats = useMemo(() => {
        const q = searchQ.trim().toLowerCase();
        if (!q) {
            return {
                total: channels.length,
                matches: channels.length,
            };
        }
        const pool = allChannels.length > 0 ? allChannels : channels;
        let count = 0;
        for (const c of pool) {
            if ((c.name || '').toLowerCase().includes(q)) count++;
        }
        return { total: pool.length, matches: count };
    }, [channels, allChannels, searchQ]);

    // Fan-art backdrop for the hero — TMDB lookup based on the
    // currently-airing program title.  Debounced so flipping
    // through channels doesn't spam TMDB.
    const [backdropUrl, setBackdropUrl] = useState(null);
    useEffect(() => {
        if (!currentEpg?.title) {
            setBackdropUrl(null);
            return undefined;
        }
        let cancel = false;
        const t = setTimeout(async () => {
            const url = await getProgramBackdrop(currentEpg.title);
            if (!cancel) setBackdropUrl(url);
        }, 350);
        return () => {
            cancel = true;
            clearTimeout(t);
        };
    }, [currentEpg?.title]);

    return (
        <div
            data-testid="livetv-guide"
            className="relative w-screen h-[100dvh] overflow-hidden flex flex-col"
            style={{
                background: 'var(--vesper-bg-0)',
                paddingLeft: 76,
            }}
        >
            {/* ===== CINEMATIC HERO (full-width, video bleeds into gradient) ===== */}
            <Hero
                channel={committedChannel}
                playingChannel={playingChannel}
                previewUrl={previewUrl}
                currentEpg={currentEpg}
                nextEpg={nextEpg}
                backdropUrl={backdropUrl}
                refreshing={refreshing}
                onRefresh={refresh}
                onSignOut={signOut}
                onToggleFav={() =>
                    focusedChannel && toggleFav(focusedChannel)
                }
                onPlay={async () => {
                    if (!focusedChannel) return;
                    // Hero "Watch full-screen" button: always goes
                    // straight to libVLC native, regardless of
                    // whether the preview is currently playing.
                    const ch = focusedChannel;
                    const tsUrl = await getStreamUrl(
                        creds,
                        ch.stream_id,
                        'ts'
                    );
                    const hlsUrl = await getStreamUrl(
                        creds,
                        ch.stream_id,
                        'm3u8'
                    );
                    if (
                        !Host.playVideo({
                            url: tsUrl,
                            title: ch.name,
                            type: 'live',
                            poster: ch.stream_icon || '',
                            backdrop: ch.stream_icon || '',
                            isLive: true,
                        })
                    ) {
                        window.open(
                            hlsUrl,
                            '_blank',
                            'noopener,noreferrer'
                        );
                    }
                }}
            />

            {/* ===== BODY (categories | channels | EPG panel) ===== */}
            <div
                className="flex-1 min-h-0 grid"
                style={{
                    gridTemplateColumns: '260px minmax(0,1fr) 340px',
                }}
            >
                {/* Categories rail */}
                <aside
                    data-testid="livetv-categories"
                    className="relative overflow-y-auto"
                    style={{
                        borderRight: '1px solid rgba(255,255,255,0.05)',
                        background:
                            'linear-gradient(180deg, rgba(10,14,26,0.4) 0%, rgba(6,8,15,0) 100%)',
                        padding: '18px 12px',
                    }}
                >
                    <div
                        className="vesper-mono mb-3 px-3"
                        style={{
                            fontSize: 10,
                            letterSpacing: '0.24em',
                            textTransform: 'uppercase',
                            color: 'var(--vesper-text-3)',
                        }}
                    >
                        Categories
                    </div>
                    <CategoryItem
                        testid={`cat-${VIRTUAL_FAVORITES_ID}`}
                        label="Favorites"
                        count={favs.length}
                        active={activeCat === VIRTUAL_FAVORITES_ID}
                        onClick={() => handlePickCategory(VIRTUAL_FAVORITES_ID)}
                        icon={
                            <Heart
                                size={14}
                                strokeWidth={1.8}
                                fill="currentColor"
                            />
                        }
                        pinned
                    />

                    {loadingCats ? (
                        <RailLoading />
                    ) : (
                        categories.map((c) => (
                            <CategoryItem
                                key={c.category_id}
                                testid={`cat-${c.category_id}`}
                                label={cleanCategoryName(c.category_name)}
                                active={activeCat === c.category_id}
                                onClick={() => handlePickCategory(c.category_id)}
                            />
                        ))
                    )}
                </aside>

                {/* Channels list */}
                <section
                    ref={channelsRef}
                    data-testid="livetv-channels"
                    className="relative overflow-y-auto"
                    style={{ padding: '14px 18px 80px' }}
                >
                    {err && (
                        <div
                            className="vesper-glass rounded-xl px-5 py-4 mb-3"
                            style={{
                                fontSize: 14,
                                color: '#ffb5b5',
                                borderColor: 'rgba(255,120,120,0.25)',
                            }}
                            data-testid="livetv-error-banner"
                        >
                            {err}
                        </div>
                    )}

                    <SearchBar
                        value={searchQ}
                        onChange={setSearchQ}
                        resultCount={searchStats.matches}
                        totalCount={searchStats.total}
                        global={!!searchQ.trim()}
                    />

                    {loadingChs ? (
                        <RailLoading label="Loading channels…" />
                    ) : visibleChannels.length === 0 ? (
                        searchQ ? (
                            <NoSearchResults query={searchQ} />
                        ) : (
                            <EmptyState
                                favorites={activeCat === VIRTUAL_FAVORITES_ID}
                            />
                        )
                    ) : (
                        <div className="flex flex-col gap-1.5">
                            {visibleChannels.map((ch, i) => (
                                <ChannelRow
                                    key={ch.stream_id}
                                    channel={ch}
                                    index={i}
                                    isFav={favIds.has(String(ch.stream_id))}
                                    nowEpg={nowEpgByCh.get(ch.stream_id)}
                                    focused={
                                        focusedChannel?.stream_id ===
                                        ch.stream_id
                                    }
                                    onFocus={onChannelFocus}
                                    onClick={onChannelClick}
                                />
                            ))}
                        </div>
                    )}
                </section>

                {/* EPG side panel — full day for focused channel */}
                <div ref={epgRef} className="h-full overflow-hidden">
                    <LiveTVEpgPanel channel={committedChannel} />
                </div>
            </div>
        </div>
    );
}

// ---------- HERO ----------

function Hero({
    channel,
    playingChannel,
    previewUrl,
    currentEpg,
    nextEpg,
    backdropUrl,
    refreshing,
    onRefresh,
    onSignOut,
    onToggleFav,
    onPlay,
}) {
    const fav = channel && isFavorite(channel.stream_id);
    const isPreviewing =
        playingChannel &&
        channel &&
        String(playingChannel.stream_id) === String(channel.stream_id);
    const fmt = (ms) => {
        if (!ms) return '';
        const d = new Date(ms);
        return d.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
        });
    };
    const pct =
        currentEpg?.duration > 0
            ? Math.min(
                  100,
                  Math.max(
                      0,
                      ((Date.now() - currentEpg.start) /
                          currentEpg.duration) *
                          100
                  )
              )
            : 0;

    return (
        <header
            className="relative shrink-0 overflow-hidden"
            style={{
                height: 'clamp(320px, 38vh, 420px)',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
            }}
        >
            {/* The hero NEVER plays HLS in-page anymore — clicking
                a channel goes straight to native libVLC fullscreen,
                which starts in well under a second on the HK1.  This
                back-layer is purely the channel's TMDB fan-art +
                logo, used as a "browsing" canvas. */}
            <div className="absolute inset-0">
                <div
                    className="w-full h-full relative overflow-hidden"
                    style={{
                        background:
                            'radial-gradient(circle at 30% 40%, rgba(93,200,255,0.10) 0%, rgba(6,8,15,0) 60%), #000',
                    }}
                >
                    {/* TMDB fan-art for the currently-airing
                        program — fades in once available and
                        sits BEHIND the centred channel logo */}
                    {backdropUrl && (
                        <img
                            key={backdropUrl}
                            src={backdropUrl}
                            alt=""
                            onError={(e) =>
                                (e.currentTarget.style.display = 'none')
                            }
                            className="absolute inset-0 w-full h-full object-cover"
                            style={{
                                opacity: 0.45,
                                filter: 'saturate(1.05)',
                                animation:
                                    'livetv-bd-fade 600ms ease-out both',
                            }}
                        />
                    )}
                    {/* Centred channel logo on top */}
                    {channel?.stream_icon ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <img
                                src={channel.stream_icon}
                                alt=""
                                onError={(e) =>
                                    (e.currentTarget.style.display = 'none')
                                }
                                style={{
                                    maxWidth: 200,
                                    maxHeight: 140,
                                    objectFit: 'contain',
                                    opacity: backdropUrl ? 0.85 : 0.5,
                                    filter:
                                        'drop-shadow(0 8px 36px rgba(0,0,0,0.65)) drop-shadow(0 0 24px rgba(93,200,255,0.35))',
                                }}
                            />
                        </div>
                    ) : (
                        !backdropUrl && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <TvIcon
                                    size={48}
                                    strokeWidth={1.4}
                                    color="rgba(255,255,255,0.16)"
                                />
                            </div>
                        )
                    )}
                </div>
            </div>

            {/* Bleeding gradient — video tapers into the page background
                from left to right and into the meta block at the bottom */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: `
                        linear-gradient(90deg, rgba(6,8,15,0.92) 0%, rgba(6,8,15,0.30) 50%, rgba(6,8,15,0) 100%),
                        linear-gradient(180deg, rgba(6,8,15,0) 30%, rgba(6,8,15,0.85) 75%, var(--vesper-bg-0) 100%)
                    `,
                }}
            />

            {/* Top-right action cluster */}
            <div className="absolute top-5 right-7 z-20 flex items-center gap-2">
                <IconButton
                    testid="livetv-fav"
                    onClick={onToggleFav}
                    title="Favourite"
                    active={fav}
                    disabled={!channel}
                >
                    <Star
                        size={18}
                        fill={fav ? 'currentColor' : 'none'}
                    />
                </IconButton>
                <IconButton
                    testid="livetv-refresh"
                    onClick={onRefresh}
                    title="Refresh"
                    busy={refreshing}
                >
                    <RefreshCw
                        size={18}
                        className={refreshing ? 'vesper-spin' : ''}
                    />
                </IconButton>
                <IconButton
                    testid="livetv-signout"
                    onClick={onSignOut}
                    title="Sign out"
                >
                    <LogOut size={18} />
                </IconButton>
            </div>

            {/* Meta block — bottom-left */}
            <div
                className="absolute bottom-0 left-0 right-0 px-9 pb-7 z-10"
                style={{ paddingTop: 32 }}
            >
                <div className="max-w-[60ch]">
                    <div
                        className="vesper-mono mb-1.5"
                        style={{
                            fontSize: 10,
                            letterSpacing: '0.28em',
                            textTransform: 'uppercase',
                            color: 'var(--vesper-blue)',
                        }}
                    >
                        Live TV{channel?.num ? ` · CH ${channel.num}` : ''}
                    </div>
                    <h1
                        className="vesper-display"
                        style={{
                            fontSize: 'clamp(32px, 3vw, 46px)',
                            letterSpacing: '-0.025em',
                            lineHeight: 1.05,
                            color: 'var(--vesper-text)',
                            textShadow:
                                '0 4px 16px rgba(0,0,0,0.55), 0 1px 0 rgba(0,0,0,0.5)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        {channel?.name || 'Select a channel'}
                    </h1>

                    {currentEpg ? (
                        <div className="mt-3">
                            <div
                                className="flex items-baseline gap-3"
                                style={{
                                    fontSize: 17,
                                    fontWeight: 600,
                                    color: 'var(--vesper-text)',
                                    lineHeight: 1.25,
                                    textShadow:
                                        '0 2px 8px rgba(0,0,0,0.6)',
                                }}
                            >
                                <span
                                    className="vesper-mono shrink-0"
                                    style={{
                                        fontSize: 11,
                                        letterSpacing: '0.18em',
                                        color: 'var(--vesper-blue-bright)',
                                        textTransform: 'uppercase',
                                    }}
                                >
                                    NOW · {fmt(currentEpg.start)}
                                </span>
                                <span
                                    style={{
                                        overflow: 'hidden',
                                        whiteSpace: 'nowrap',
                                        textOverflow: 'ellipsis',
                                    }}
                                >
                                    {currentEpg.title}
                                </span>
                            </div>
                            {currentEpg.description && (
                                <p
                                    style={{
                                        fontSize: 13,
                                        lineHeight: 1.55,
                                        marginTop: 6,
                                        color: 'rgba(220,235,250,0.88)',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden',
                                        textShadow:
                                            '0 1px 4px rgba(0,0,0,0.65)',
                                        maxWidth: '54ch',
                                    }}
                                >
                                    {currentEpg.description}
                                </p>
                            )}
                            {/* progress */}
                            <div
                                className="relative mt-3 rounded-full overflow-hidden"
                                style={{
                                    height: 3,
                                    background: 'rgba(255,255,255,0.12)',
                                    maxWidth: 360,
                                }}
                            >
                                <div
                                    className="absolute inset-y-0 left-0 rounded-full"
                                    style={{
                                        width: `${pct}%`,
                                        background:
                                            'linear-gradient(90deg, var(--vesper-blue) 0%, var(--vesper-blue-bright) 100%)',
                                        boxShadow:
                                            '0 0 12px rgba(93,200,255,0.55)',
                                        transition: 'width 1s linear',
                                    }}
                                />
                            </div>
                            {nextEpg && (
                                <div
                                    className="vesper-mono mt-2 truncate"
                                    style={{
                                        fontSize: 11,
                                        letterSpacing: '0.16em',
                                        textTransform: 'uppercase',
                                        color: 'var(--vesper-text-3)',
                                        maxWidth: 360,
                                    }}
                                >
                                    Up next · {fmt(nextEpg.start)} ·{' '}
                                    <span
                                        style={{
                                            color: 'var(--vesper-text-2)',
                                            letterSpacing: '0.05em',
                                            textTransform: 'none',
                                        }}
                                    >
                                        {nextEpg.title}
                                    </span>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div
                            className="vesper-mono mt-3"
                            style={{
                                fontSize: 12,
                                letterSpacing: '0.18em',
                                textTransform: 'uppercase',
                                color: 'var(--vesper-text-3)',
                            }}
                        >
                            {channel
                                ? 'No guide data for this channel'
                                : 'Press → to browse channels'}
                        </div>
                    )}

                    {/* CTA row */}
                    <div className="mt-5 flex items-center gap-3 flex-wrap">
                        <button
                            data-testid="livetv-hero-play"
                            data-focusable="true"
                            data-focus-style="pill"
                            tabIndex={0}
                            onClick={onPlay}
                            disabled={!channel}
                            className="flex items-center gap-2 rounded-full font-sans font-semibold"
                            style={{
                                height: 46,
                                paddingLeft: 22,
                                paddingRight: 26,
                                fontSize: 14,
                                background: channel
                                    ? '#fff'
                                    : 'rgba(255,255,255,0.08)',
                                color: channel
                                    ? 'var(--vesper-bg-0)'
                                    : 'var(--vesper-text-3)',
                                cursor: channel ? 'pointer' : 'not-allowed',
                            }}
                        >
                            <Play size={16} fill="currentColor" /> Watch
                            full-screen
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}

// ---------- ChannelRow (two-line, progress bar) ----------

const ChannelRow = React.memo(function ChannelRow({
    channel,
    index,
    isFav,
    nowEpg,
    focused,
    onFocus,
    onClick,
}) {
    return (
        <button
            data-testid={`channel-${channel.stream_id}`}
            data-focusable="true"
            data-focus-style="pill"
            tabIndex={0}
            onFocus={() => onFocus(channel)}
            onClick={() => onClick(channel)}
            className="w-full text-left flex items-center gap-4 rounded-xl relative"
            style={{
                padding: '12px 16px',
                background: focused
                    ? 'linear-gradient(90deg, rgba(93,200,255,0.10) 0%, rgba(93,200,255,0.02) 100%)'
                    : 'rgba(13,18,28,0.6)',
                border: focused
                    ? '1px solid rgba(93,200,255,0.35)'
                    : '1px solid rgba(255,255,255,0.04)',
            }}
        >
            <span
                className="vesper-mono shrink-0 text-right"
                style={{
                    width: 36,
                    fontSize: 12,
                    color: focused
                        ? 'var(--vesper-blue-bright)'
                        : 'var(--vesper-text-3)',
                    letterSpacing: '0.1em',
                }}
            >
                {channel.num || index + 1}
            </span>

            <span
                className="rounded-md shrink-0 flex items-center justify-center overflow-hidden"
                style={{
                    width: 52,
                    height: 52,
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.06)',
                }}
            >
                {channel.stream_icon ? (
                    /*
                     * Logo rendered as a CSS background, NOT an <img>.
                     * On Android WebView every <img> is its own
                     * compositor layer, and 50 of them in the visible
                     * channel list meant ~50 paint hits on every D-pad
                     * press — the main source of scroll lag.  Using a
                     * background-image:
                     *   • keeps the row to a single layer,
                     *   • lets us pick a cheap image-rendering hint
                     *     (the logos are 30-40 px on screen — bilinear
                     *      filtering buys us almost no visual quality
                     *      and a LOT of CPU on the HK1),
                     *   • is auto-cached by the WebView like an <img>.
                     */
                    <span
                        aria-hidden="true"
                        style={{
                            width: '100%',
                            height: '100%',
                            backgroundImage: `url(${channel.stream_icon})`,
                            backgroundSize: 'contain',
                            backgroundRepeat: 'no-repeat',
                            backgroundPosition: 'center',
                            imageRendering: 'optimizeSpeed',
                            padding: 4,
                            boxSizing: 'border-box',
                        }}
                    />
                ) : (
                    <TvIcon
                        size={20}
                        strokeWidth={1.5}
                        color="var(--vesper-text-3)"
                    />
                )}
            </span>

            <div className="flex-1 min-w-0">
                <div
                    className="truncate"
                    style={{
                        fontSize: 14,
                        fontWeight: 500,
                        color: 'var(--vesper-text)',
                    }}
                >
                    {channel.name}
                </div>
                {nowEpg ? (
                    <div
                        className="truncate mt-0.5"
                        style={{
                            fontSize: 12,
                            color: 'var(--vesper-text-3)',
                            fontWeight: 500,
                        }}
                    >
                        <span
                            className="vesper-mono"
                            style={{
                                fontSize: 10,
                                letterSpacing: '0.16em',
                                color: '#ff3858',
                                fontWeight: 700,
                                marginRight: 8,
                            }}
                        >
                            NOW
                        </span>
                        {nowEpg.title}
                    </div>
                ) : (
                    <div
                        className="vesper-mono mt-0.5"
                        style={{
                            fontSize: 10,
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            color: 'var(--vesper-text-3)',
                        }}
                    >
                        No guide data
                    </div>
                )}
            </div>

            {isFav && (
                <Star
                    size={14}
                    fill="currentColor"
                    color="var(--vesper-blue)"
                    style={{ flexShrink: 0 }}
                />
            )}
        </button>
    );
});

// ---------- Sub-components ----------

function CategoryItem({ label, count, active, onClick, icon, testid, pinned }) {
    return (
        <button
            data-testid={testid}
            data-focusable="true"
            data-focus-style="nav"
            tabIndex={0}
            onClick={onClick}
            className="w-full text-left flex items-center gap-3 rounded-lg relative"
            style={{
                padding: '10px 14px',
                fontSize: 13,
                color: active
                    ? 'var(--vesper-text)'
                    : 'var(--vesper-text-2)',
                background: active
                    ? 'linear-gradient(90deg, rgba(93,200,255,0.16) 0%, rgba(93,200,255,0.02) 100%)'
                    : 'transparent',
                borderLeft: active
                    ? '3px solid var(--vesper-blue)'
                    : '3px solid transparent',
                marginBottom: pinned ? 8 : 0,
            }}
        >
            {icon && (
                <span
                    style={{
                        color: active
                            ? 'var(--vesper-blue-bright)'
                            : 'var(--vesper-text-3)',
                        display: 'inline-flex',
                    }}
                >
                    {icon}
                </span>
            )}
            <span
                className="flex-1 truncate"
                style={{ fontWeight: active ? 600 : 500 }}
            >
                {label}
            </span>
            {typeof count === 'number' && (
                <span
                    className="vesper-mono shrink-0"
                    style={{
                        fontSize: 10,
                        letterSpacing: '0.1em',
                        color: 'var(--vesper-text-3)',
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: 'rgba(255,255,255,0.05)',
                    }}
                >
                    {count}
                </span>
            )}
        </button>
    );
}

function IconButton({
    children,
    onClick,
    testid,
    title,
    disabled,
    active,
    busy,
}) {
    return (
        <button
            data-testid={testid}
            data-focusable="true"
            data-focus-style="quiet"
            tabIndex={0}
            onClick={onClick}
            disabled={disabled || busy}
            title={title}
            className="flex items-center justify-center rounded-full"
            style={{
                width: 38,
                height: 38,
                background: active
                    ? 'rgba(93,200,255,0.18)'
                    : 'rgba(0,0,0,0.42)',
                color: active
                    ? 'var(--vesper-blue-bright)'
                    : 'var(--vesper-text)',
                border: active
                    ? '1px solid rgba(93,200,255,0.4)'
                    : '1px solid rgba(255,255,255,0.10)',
                backdropFilter: 'blur(6px)',
                opacity: disabled ? 0.4 : 1,
                cursor: disabled ? 'not-allowed' : 'pointer',
            }}
        >
            {children}
        </button>
    );
}

function RailLoading({ label = 'Loading…' }) {
    return (
        <div
            className="flex items-center gap-2 px-3 mt-2"
            style={{ color: 'var(--vesper-text-3)' }}
        >
            <Loader2 className="vesper-spin" size={14} />
            <span
                className="vesper-mono"
                style={{
                    fontSize: 11,
                    letterSpacing: '0.18em',
                    textTransform: 'uppercase',
                }}
            >
                {label}
            </span>
        </div>
    );
}
function EmptyState({ favorites }) {
    return (
        <div
            className="flex flex-col items-center justify-center text-center mt-12"
            style={{ color: 'var(--vesper-text-3)' }}
            data-testid="livetv-empty"
        >
            {favorites ? (
                <Heart
                    size={32}
                    strokeWidth={1.4}
                    color="rgba(255,255,255,0.18)"
                />
            ) : (
                <TvIcon
                    size={32}
                    strokeWidth={1.4}
                    color="rgba(255,255,255,0.18)"
                />
            )}
            <div
                className="vesper-mono mt-3"
                style={{
                    fontSize: 11,
                    letterSpacing: '0.24em',
                    textTransform: 'uppercase',
                }}
            >
                {favorites
                    ? 'No favourites yet — press ★ on a channel to add'
                    : 'No channels in this category'}
            </div>
        </div>
    );
}

function SearchBar({ value, onChange, resultCount, totalCount, global }) {
    const inputRef = useRef(null);
    const hasQuery = value && value.trim().length > 0;
    return (
        <div
            data-testid="livetv-search"
            className="rounded-xl mb-3 relative flex items-center"
            style={{
                background: 'rgba(13,18,28,0.7)',
                border: '1px solid rgba(255,255,255,0.08)',
                padding: '6px 10px 6px 14px',
                height: 44,
            }}
        >
            <SearchIcon
                size={16}
                strokeWidth={1.7}
                color={hasQuery ? 'var(--vesper-blue-bright)' : 'var(--vesper-text-3)'}
                className="shrink-0"
            />
            <input
                ref={inputRef}
                data-testid="livetv-search-input"
                data-focusable="true"
                data-focus-style="quiet"
                tabIndex={0}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                        e.preventDefault();
                        e.stopPropagation();
                        e.currentTarget.blur();
                        return;
                    }
                    if (e.key === 'ArrowDown') {
                        // Drop focus into the FIRST channel row directly.
                        // We must blur the input first AND swallow the
                        // event before window-level spatial nav runs —
                        // otherwise it walks "down" from the input
                        // geometrically, which on a non-existent target
                        // is then treated as "leave content", opening
                        // the side nav.
                        e.preventDefault();
                        e.stopPropagation();
                        const channelsSection = document.querySelector(
                            '[data-testid="livetv-channels"]'
                        );
                        const firstChannel = channelsSection?.querySelector(
                            '[data-testid^="channel-"][data-focusable="true"]'
                        );
                        if (firstChannel) {
                            e.currentTarget.blur();
                            firstChannel.focus({ preventScroll: true });
                            firstChannel.setAttribute('data-focused', 'true');
                        }
                        return;
                    }
                    if (e.key === 'ArrowUp') {
                        // Up from search → categories (first one).
                        e.preventDefault();
                        e.stopPropagation();
                        const firstCat = document.querySelector(
                            '[data-testid="livetv-categories"] [data-focusable="true"]'
                        );
                        if (firstCat) {
                            e.currentTarget.blur();
                            firstCat.focus({ preventScroll: true });
                            firstCat.setAttribute('data-focused', 'true');
                        }
                        return;
                    }
                    if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
                        // Left at the START of the input → categories.
                        e.preventDefault();
                        e.stopPropagation();
                        const activeCat = document.querySelector(
                            '[data-testid="livetv-categories"] [data-focused="true"]'
                        );
                        const target =
                            activeCat ||
                            document.querySelector(
                                '[data-testid="livetv-categories"] [data-focusable="true"]'
                            );
                        if (target) {
                            e.currentTarget.blur();
                            target.focus({ preventScroll: true });
                            target.setAttribute('data-focused', 'true');
                        }
                    }
                    // ArrowRight & ArrowLeft mid-text are NATIVE input
                    // cursor movement — don't intercept.
                }}
                placeholder={
                    global
                        ? 'Searching all channels…'
                        : 'Search channels — type to search every category'
                }
                className="flex-1 bg-transparent outline-none px-3"
                style={{
                    fontSize: 13,
                    color: 'var(--vesper-text)',
                    letterSpacing: 'normal',
                }}
            />
            {hasQuery ? (
                <button
                    data-testid="livetv-search-clear"
                    data-focusable="true"
                    data-focus-style="quiet"
                    tabIndex={0}
                    onClick={() => {
                        onChange('');
                        inputRef.current?.focus();
                    }}
                    className="flex items-center gap-1.5 rounded-full px-2 py-1 shrink-0"
                    style={{
                        background: 'rgba(255,255,255,0.06)',
                        color: 'var(--vesper-text-2)',
                        fontSize: 11,
                    }}
                    title="Clear search"
                >
                    <span
                        className="vesper-mono"
                        style={{
                            letterSpacing: '0.16em',
                            textTransform: 'uppercase',
                        }}
                    >
                        {resultCount}/{totalCount}
                    </span>
                    <XIcon size={12} />
                </button>
            ) : (
                totalCount > 0 && (
                    <span
                        className="vesper-mono px-2 shrink-0"
                        style={{
                            fontSize: 11,
                            letterSpacing: '0.16em',
                            textTransform: 'uppercase',
                            color: 'var(--vesper-text-3)',
                        }}
                    >
                        {totalCount} channels
                    </span>
                )
            )}
        </div>
    );
}

function NoSearchResults({ query }) {
    return (
        <div
            data-testid="livetv-no-results"
            className="flex flex-col items-center justify-center text-center mt-12 px-6"
            style={{ color: 'var(--vesper-text-3)' }}
        >
            <SearchIcon
                size={32}
                strokeWidth={1.4}
                color="rgba(255,255,255,0.18)"
            />
            <div
                className="vesper-mono mt-3"
                style={{
                    fontSize: 11,
                    letterSpacing: '0.22em',
                    textTransform: 'uppercase',
                }}
            >
                No channels match
            </div>
            <div
                className="mt-1"
                style={{
                    fontSize: 13,
                    color: 'var(--vesper-text-2)',
                }}
            >
                &ldquo;{query}&rdquo;
            </div>
        </div>
    );
}

// Many Xtream providers wrap category labels in === or |||.  Strip
// the decorative noise so the rail stays readable.
function cleanCategoryName(s) {
    if (!s) return '';
    return s
        .replace(/^[=|\s_-]+/, '')
        .replace(/[=|\s_-]+$/, '')
        .trim();
}
