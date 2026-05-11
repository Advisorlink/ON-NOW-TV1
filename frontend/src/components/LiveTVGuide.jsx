import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    RefreshCw,
    Star,
    Loader2,
    LogOut,
    Tv as TvIcon,
    Heart,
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
} from '@/lib/livetv';
import Host from '@/lib/host';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import LiveTVPreview from './LiveTVPreview';

const VIRTUAL_FAVORITES_ID = '__favorites__';

/**
 * TVMate-style live TV guide.
 *   Left rail   = categories (Favorites pinned at top)
 *   Center      = channel list w/ EPG "now playing" + progress bar
 *   Top hero    = live preview of focused channel + Now/Next + actions
 *
 * D-pad navigation is handled by useSpatialFocus.  Pressing Enter on
 * a channel opens the libVLC native player full-screen.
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
    const [epgByCh, setEpgByCh] = useState({}); // stream_id → [decoded EPG]
    const [refreshing, setRefreshing] = useState(false);
    const [favs, setFavs] = useState(getFavorites());

    // --- load categories on mount ---
    const loadCats = async (force = false) => {
        setLoadingCats(true);
        setErr(null);
        try {
            const cats = await getLiveCategories(creds);
            setCategories(cats);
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

    // --- load channels when active category changes ---
    useEffect(() => {
        let cancel = false;
        (async () => {
            setLoadingChs(true);
            setChannels([]);
            try {
                if (activeCat === VIRTUAL_FAVORITES_ID) {
                    if (!cancel) setChannels(favs);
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

    // --- fetch EPG for focused channel ---
    useEffect(() => {
        if (!focusedChannel?.stream_id) return undefined;
        const sid = focusedChannel.stream_id;
        if (epgByCh[sid]) return undefined;
        let cancel = false;
        (async () => {
            try {
                const items = await getShortEpg(creds, sid, 4);
                if (cancel) return;
                const decoded = (items || [])
                    .map(decodeEpg)
                    .filter(Boolean);
                setEpgByCh((m) => ({ ...m, [sid]: decoded }));
            } catch {
                /* swallow — EPG is optional */
            }
        })();
        return () => {
            cancel = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [focusedChannel?.stream_id]);

    // --- preview stream URL ---
    const [previewUrl, setPreviewUrl] = useState(null);
    useEffect(() => {
        if (!focusedChannel?.stream_id) {
            setPreviewUrl(null);
            return;
        }
        const sid = focusedChannel.stream_id;
        // Debounce tuner switches so flipping fast through the list
        // doesn't spam the IPTV server.
        const t = setTimeout(async () => {
            const url = await getStreamUrl(creds, sid, 'm3u8');
            setPreviewUrl(url);
        }, 350);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [focusedChannel?.stream_id]);

    // --- handlers ---
    const playChannel = async (ch) => {
        if (!ch) return;
        // Native libVLC prefers .ts for raw MPEG-TS; HTML5 preview
        // path uses .m3u8.  Web fallback also uses .m3u8.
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
        // Web fallback: pop a new tab with the HLS URL.
        window.open(hlsUrl, '_blank', 'noopener,noreferrer');
    };

    const toggleFav = (ch) => {
        const next = toggleFavorite(ch);
        setFavs(next);
        if (activeCat === VIRTUAL_FAVORITES_ID) {
            setChannels(next);
        }
    };

    const refresh = async () => {
        setRefreshing(true);
        setEpgByCh({});
        try {
            await loadCats(true);
            if (activeCat === VIRTUAL_FAVORITES_ID) {
                setChannels(getFavorites());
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
        const list = focusedChannel?.stream_id
            ? epgByCh[focusedChannel.stream_id]
            : null;
        if (!list?.length) return null;
        const now = Date.now();
        return (
            list.find((e) => e.start <= now && e.end >= now) || list[0] || null
        );
    }, [epgByCh, focusedChannel?.stream_id]);

    const nextEpg = useMemo(() => {
        const list = focusedChannel?.stream_id
            ? epgByCh[focusedChannel.stream_id]
            : null;
        if (!list?.length) return null;
        const now = Date.now();
        const future = list.filter((e) => e.start > now);
        return future[0] || null;
    }, [epgByCh, focusedChannel?.stream_id]);

    return (
        <div
            data-testid="livetv-guide"
            className="relative w-screen h-[100dvh] overflow-hidden flex flex-col"
            style={{
                background: 'var(--vesper-bg-0)',
                paddingLeft: 76,
            }}
        >
            {/* === TOP HERO (live preview + meta + actions) === */}
            <header
                className="relative shrink-0 grid"
                style={{
                    height: 'clamp(280px, 32vh, 360px)',
                    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.1fr)',
                    gap: 0,
                    borderBottom: '1px solid rgba(255,255,255,0.06)',
                }}
            >
                {/* Preview pane */}
                <div className="relative">
                    {previewUrl ? (
                        <LiveTVPreview
                            streamUrl={previewUrl}
                            channelName={focusedChannel?.name}
                        />
                    ) : (
                        <div
                            className="w-full h-full flex flex-col items-center justify-center gap-3"
                            style={{ background: '#000' }}
                        >
                            <TvIcon
                                size={42}
                                strokeWidth={1.4}
                                color="rgba(255,255,255,0.15)"
                            />
                            <div
                                className="vesper-mono"
                                style={{
                                    fontSize: 11,
                                    letterSpacing: '0.24em',
                                    textTransform: 'uppercase',
                                    color: 'var(--vesper-text-3)',
                                }}
                            >
                                Select a channel to preview
                            </div>
                        </div>
                    )}
                </div>

                {/* Meta pane */}
                <div
                    className="relative flex flex-col p-7"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(13,18,28,0.96) 0%, rgba(8,11,18,0.98) 100%)',
                    }}
                >
                    <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="min-w-0">
                            <div
                                className="vesper-mono mb-1"
                                style={{
                                    fontSize: 10,
                                    letterSpacing: '0.24em',
                                    textTransform: 'uppercase',
                                    color: 'var(--vesper-blue)',
                                }}
                            >
                                Live TV
                            </div>
                            <h1
                                className="vesper-display"
                                style={{
                                    fontSize: 'clamp(28px, 2.4vw, 36px)',
                                    letterSpacing: '-0.025em',
                                    lineHeight: 1.1,
                                    color: 'var(--vesper-text)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                }}
                            >
                                {focusedChannel?.name || 'Select a channel'}
                            </h1>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <IconButton
                                testid="livetv-refresh"
                                onClick={refresh}
                                title="Refresh"
                                busy={refreshing}
                            >
                                <RefreshCw
                                    size={18}
                                    className={refreshing ? 'vesper-spin' : ''}
                                />
                            </IconButton>
                            <IconButton
                                testid="livetv-fav"
                                onClick={() =>
                                    focusedChannel && toggleFav(focusedChannel)
                                }
                                title="Toggle favourite"
                                disabled={!focusedChannel}
                                active={
                                    focusedChannel &&
                                    isFavorite(focusedChannel.stream_id)
                                }
                            >
                                <Star
                                    size={18}
                                    fill={
                                        focusedChannel &&
                                        isFavorite(focusedChannel.stream_id)
                                            ? 'currentColor'
                                            : 'none'
                                    }
                                />
                            </IconButton>
                            <IconButton
                                testid="livetv-signout"
                                onClick={signOut}
                                title="Sign out"
                            >
                                <LogOut size={18} />
                            </IconButton>
                        </div>
                    </div>

                    {/* Now / Next */}
                    <div className="flex-1 min-h-0 flex flex-col justify-end">
                        {currentEpg ? (
                            <NowNext
                                current={currentEpg}
                                next={nextEpg}
                            />
                        ) : (
                            <div
                                className="vesper-mono"
                                style={{
                                    fontSize: 12,
                                    letterSpacing: '0.18em',
                                    textTransform: 'uppercase',
                                    color: 'var(--vesper-text-3)',
                                }}
                            >
                                {focusedChannel
                                    ? 'No guide data for this channel'
                                    : 'Press → to browse channels'}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* === BODY (categories + channels) === */}
            <div
                className="flex-1 min-h-0 grid"
                style={{ gridTemplateColumns: '260px minmax(0,1fr)' }}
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
                        onClick={() => setActiveCat(VIRTUAL_FAVORITES_ID)}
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
                        <div className="flex items-center gap-2 px-3 mt-3" style={{ color: 'var(--vesper-text-3)' }}>
                            <Loader2 className="vesper-spin" size={14} />
                            <span className="vesper-mono" style={{ fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase' }}>
                                Loading…
                            </span>
                        </div>
                    ) : (
                        categories.map((c) => (
                            <CategoryItem
                                key={c.category_id}
                                testid={`cat-${c.category_id}`}
                                label={c.category_name}
                                active={activeCat === c.category_id}
                                onClick={() => setActiveCat(c.category_id)}
                            />
                        ))
                    )}
                </aside>

                {/* Channels list */}
                <section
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

                    {loadingChs ? (
                        <div
                            className="flex items-center gap-2 px-2 py-4"
                            style={{ color: 'var(--vesper-text-2)' }}
                        >
                            <Loader2 className="vesper-spin" size={16} />
                            <span className="vesper-mono" style={{ fontSize: 12, letterSpacing: '0.18em', textTransform: 'uppercase' }}>
                                Loading channels…
                            </span>
                        </div>
                    ) : channels.length === 0 ? (
                        <EmptyState favorites={activeCat === VIRTUAL_FAVORITES_ID} />
                    ) : (
                        <div className="flex flex-col gap-1.5">
                            {channels.map((ch, i) => (
                                <ChannelRow
                                    key={ch.stream_id}
                                    channel={ch}
                                    index={i}
                                    isFav={isFavorite(ch.stream_id)}
                                    onFocus={() => setFocusedChannel(ch)}
                                    onClick={() => playChannel(ch)}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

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

function ChannelRow({ channel, index, isFav, onFocus, onClick }) {
    return (
        <button
            data-testid={`channel-${channel.stream_id}`}
            data-focusable="true"
            data-focus-style="pill"
            tabIndex={0}
            onFocus={onFocus}
            onClick={onClick}
            className="w-full text-left flex items-center gap-4 rounded-xl"
            style={{
                padding: '10px 14px',
                background: 'rgba(13,18,28,0.6)',
                border: '1px solid rgba(255,255,255,0.04)',
            }}
        >
            <span
                className="vesper-mono shrink-0 text-right"
                style={{
                    width: 38,
                    fontSize: 12,
                    color: 'var(--vesper-text-3)',
                    letterSpacing: '0.1em',
                }}
            >
                {channel.num || index + 1}
            </span>

            <span
                className="rounded-md shrink-0 flex items-center justify-center overflow-hidden"
                style={{
                    width: 44,
                    height: 44,
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.06)',
                }}
            >
                {channel.stream_icon ? (
                    <img
                        src={channel.stream_icon}
                        alt=""
                        loading="lazy"
                        onError={(e) => (e.currentTarget.style.display = 'none')}
                        className="w-full h-full object-contain"
                    />
                ) : (
                    <TvIcon
                        size={18}
                        strokeWidth={1.5}
                        color="var(--vesper-text-3)"
                    />
                )}
            </span>

            <span
                className="flex-1 min-w-0"
                style={{ fontSize: 14, color: 'var(--vesper-text)' }}
            >
                <span
                    className="block truncate"
                    style={{ fontWeight: 500 }}
                >
                    {channel.name}
                </span>
            </span>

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
}

function NowNext({ current, next }) {
    const pct =
        current?.duration > 0
            ? Math.min(
                  100,
                  Math.max(
                      0,
                      ((Date.now() - current.start) / current.duration) * 100
                  )
              )
            : 0;
    const fmt = (ms) => {
        if (!ms) return '';
        const d = new Date(ms);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    return (
        <div data-testid="livetv-now-next">
            <div
                className="vesper-mono mb-2"
                style={{
                    fontSize: 10,
                    letterSpacing: '0.24em',
                    textTransform: 'uppercase',
                    color: 'var(--vesper-text-3)',
                }}
            >
                Now playing · {fmt(current.start)} → {fmt(current.end)}
            </div>
            <div
                style={{
                    fontSize: 18,
                    fontWeight: 600,
                    color: 'var(--vesper-text)',
                    lineHeight: 1.25,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                }}
            >
                {current.title || '—'}
            </div>
            {current.description && (
                <div
                    style={{
                        fontSize: 12,
                        lineHeight: 1.5,
                        marginTop: 6,
                        color: 'var(--vesper-text-2)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                    }}
                >
                    {current.description}
                </div>
            )}

            {/* progress bar */}
            <div
                className="relative mt-3 rounded-full overflow-hidden"
                style={{
                    height: 4,
                    background: 'rgba(255,255,255,0.08)',
                }}
            >
                <div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                        width: `${pct}%`,
                        background:
                            'linear-gradient(90deg, var(--vesper-blue) 0%, var(--vesper-blue-bright) 100%)',
                        boxShadow: '0 0 12px rgba(93,200,255,0.55)',
                        transition: 'width 1s linear',
                    }}
                />
            </div>

            {next && (
                <div
                    className="vesper-mono mt-3 truncate"
                    style={{
                        fontSize: 11,
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: 'var(--vesper-text-3)',
                    }}
                >
                    Up next · {fmt(next.start)} ·{' '}
                    <span
                        style={{
                            color: 'var(--vesper-text-2)',
                            letterSpacing: '0.05em',
                            textTransform: 'none',
                        }}
                    >
                        {next.title}
                    </span>
                </div>
            )}
        </div>
    );
}

function IconButton({ children, onClick, testid, title, disabled, active, busy }) {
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
                    : 'rgba(255,255,255,0.06)',
                color: active
                    ? 'var(--vesper-blue-bright)'
                    : 'var(--vesper-text-2)',
                border: active
                    ? '1px solid rgba(93,200,255,0.4)'
                    : '1px solid rgba(255,255,255,0.08)',
                opacity: disabled ? 0.4 : 1,
                cursor: disabled ? 'not-allowed' : 'pointer',
            }}
        >
            {children}
        </button>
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
                <Heart size={32} strokeWidth={1.4} color="rgba(255,255,255,0.18)" />
            ) : (
                <TvIcon size={32} strokeWidth={1.4} color="rgba(255,255,255,0.18)" />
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
