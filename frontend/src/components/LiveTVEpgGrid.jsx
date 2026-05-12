import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Clock } from 'lucide-react';
import { getCreds, getFullEpg, decodeEpg } from '@/lib/livetv';
import useSpatialFocus from '@/hooks/useSpatialFocus';

/**
 * Full-screen TiviMate-style EPG grid.
 *
 * Layout:
 *   Top row    = time ruler (24 h, in 30-min increments)
 *   Left rail  = channel logos + names (sticky)
 *   Grid       = program ribbons coloured by time slot, "NOW" line
 *
 * Loads EPG for the visible channels in parallel, batched 4-at-a-
 * time so we don't hammer the provider.  Cached in livetv.js so
 * re-opening the grid is instant.
 */
const HOUR_PX = 240; // 30-min slot = 120px
const ROW_HEIGHT = 64;
const RAIL_WIDTH = 220;
const VISIBLE_CHANNELS_MAX = 60;

const CATS_RAIL_WIDTH = 200;

export default function LiveTVEpgGrid({
    channels,
    categories,
    activeCat,
    focusChannel,
    onPickChannel,
    onPickCategory,
    onClose,
}) {
    useSpatialFocus();
    const [epgByCh, setEpgByCh] = useState({});
    const [windowStart, setWindowStart] = useState(() => {
        const d = new Date();
        d.setMinutes(0, 0, 0);
        d.setHours(d.getHours() - 1); // start 1 h before now so "now" sits visually a bit in
        return d.getTime();
    });
    const gridScrollerRef = useRef(null);
    const railScrollerRef = useRef(null);

    // Slice to a reasonable number of channels (full lists can be
    // 500+ which is too many EPG fetches at once).
    const limitedChannels = useMemo(
        () => (channels || []).slice(0, VISIBLE_CHANNELS_MAX),
        [channels]
    );

    // Batch-fetch EPG for visible channels.  Cache hits (memory or
    // localStorage) resolve INSTANTLY in getFullEpg, so on second+
    // visits the grid populates without a network round-trip.  We
    // bump batch size aggressively for cold loads.
    useEffect(() => {
        const creds = getCreds();
        if (!creds || limitedChannels.length === 0) return undefined;
        let cancel = false;

        const queue = [...limitedChannels];
        const run = async () => {
            const next = queue.splice(0, 8);
            await Promise.all(
                next.map(async (ch) => {
                    if (cancel) return;
                    try {
                        const raw = await getFullEpg(creds, ch.stream_id);
                        if (cancel) return;
                        const decoded = (raw || [])
                            .map(decodeEpg)
                            .filter(Boolean)
                            .sort((a, b) => a.start - b.start);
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
            if (!cancel && queue.length) {
                setTimeout(run, 40);
            }
        };
        run();
        return () => {
            cancel = true;
        };
    }, [limitedChannels]);

    // Auto-scroll the grid horizontally so "now" is ~20% from the left.
    useEffect(() => {
        const el = gridScrollerRef.current;
        if (!el) return;
        const nowOffset = ((Date.now() - windowStart) / 3_600_000) * HOUR_PX;
        const target = nowOffset - el.clientWidth * 0.2;
        el.scrollTo({ left: Math.max(0, target), behavior: 'auto' });
    }, [windowStart, limitedChannels.length]);

    // Keep the channel rail synced vertically with the grid.
    const onGridScroll = () => {
        const g = gridScrollerRef.current;
        const r = railScrollerRef.current;
        if (g && r) r.scrollTop = g.scrollTop;
    };
    const onRailScroll = () => {
        const g = gridScrollerRef.current;
        const r = railScrollerRef.current;
        if (g && r) g.scrollTop = r.scrollTop;
    };

    // Escape / Backspace closes the overlay.
    useEffect(() => {
        const k = (e) => {
            if (e.key === 'Escape' || e.key === 'Backspace') {
                e.preventDefault();
                onClose?.();
            }
        };
        window.addEventListener('keydown', k);
        return () => window.removeEventListener('keydown', k);
    }, [onClose]);

    // 24 h time ruler starting at windowStart.
    const ruler = useMemo(() => {
        const slots = [];
        for (let i = 0; i < 48; i++) {
            const t = windowStart + i * 30 * 60_000;
            slots.push({ t, label: fmt(t) });
        }
        return slots;
    }, [windowStart]);

    const TOTAL_WIDTH = 48 * (HOUR_PX / 2);
    const nowLeft = ((Date.now() - windowStart) / 3_600_000) * HOUR_PX;

    return (
        <div
            data-testid="livetv-epg-grid"
            className="fixed inset-0 z-50 flex flex-col"
            style={{
                background: 'rgba(2, 4, 10, 0.96)',
                backdropFilter: 'blur(12px)',
            }}
        >
            {/* Header */}
            <header
                className="flex items-center justify-between px-7 py-5 shrink-0"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
            >
                <div className="flex items-center gap-3">
                    <Clock
                        size={18}
                        strokeWidth={1.6}
                        color="var(--vesper-blue-bright)"
                    />
                    <div>
                        <div
                            className="vesper-mono"
                            style={{
                                fontSize: 10,
                                letterSpacing: '0.24em',
                                textTransform: 'uppercase',
                                color: 'var(--vesper-blue)',
                            }}
                        >
                            Full Guide
                        </div>
                        <div
                            className="vesper-display"
                            style={{
                                fontSize: 22,
                                letterSpacing: '-0.02em',
                            }}
                        >
                            TV Programme Schedule
                        </div>
                    </div>
                </div>
                <button
                    data-testid="livetv-epg-grid-close"
                    data-focusable="true"
                    data-focus-style="pill"
                    data-initial-focus="true"
                    tabIndex={0}
                    onClick={onClose}
                    className="flex items-center gap-2 rounded-full"
                    style={{
                        height: 40,
                        padding: '0 16px',
                        background: 'rgba(255,255,255,0.10)',
                        color: 'var(--vesper-text)',
                        border: '1px solid rgba(255,255,255,0.16)',
                        fontSize: 13,
                    }}
                >
                    <X size={16} /> Close
                </button>
            </header>

            {/* Body */}
            <div
                className="flex-1 min-h-0 flex"
                style={{ position: 'relative' }}
            >
                {/* Categories rail — D-pad Left from the channel rail
                    naturally lands here.  Pressing OK swaps the
                    grid's channel set in place. */}
                {Array.isArray(categories) && categories.length > 0 && (
                    <div
                        data-testid="livetv-grid-categories"
                        className="overflow-y-auto shrink-0"
                        style={{
                            width: CATS_RAIL_WIDTH,
                            borderRight:
                                '1px solid rgba(255,255,255,0.06)',
                            background: 'rgba(8,11,18,0.85)',
                            padding: '10px 8px',
                        }}
                    >
                        <div
                            className="vesper-mono mb-2 px-3"
                            style={{
                                fontSize: 10,
                                letterSpacing: '0.22em',
                                textTransform: 'uppercase',
                                color: 'var(--vesper-text-3)',
                            }}
                        >
                            Categories
                        </div>
                        {categories.map((c) => {
                            const active = c.category_id === activeCat;
                            return (
                                <button
                                    key={c.category_id}
                                    data-testid={`grid-cat-${c.category_id}`}
                                    data-focusable="true"
                                    data-focus-style="nav"
                                    tabIndex={0}
                                    onClick={() =>
                                        onPickCategory?.(c.category_id)
                                    }
                                    className="w-full text-left rounded-lg relative"
                                    style={{
                                        padding: '8px 12px',
                                        fontSize: 12,
                                        color: active
                                            ? 'var(--vesper-text)'
                                            : 'var(--vesper-text-2)',
                                        background: active
                                            ? 'linear-gradient(90deg, rgba(93,200,255,0.18) 0%, rgba(93,200,255,0.04) 100%)'
                                            : 'transparent',
                                        borderLeft: active
                                            ? '3px solid var(--vesper-blue)'
                                            : '3px solid transparent',
                                        fontWeight: active ? 600 : 500,
                                        marginBottom: 2,
                                    }}
                                >
                                    <span className="block truncate">
                                        {cleanCatLabel(c.category_name)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Channel rail */}
                <div
                    ref={railScrollerRef}
                    onScroll={onRailScroll}
                    className="overflow-y-auto overflow-x-hidden shrink-0"
                    style={{
                        width: RAIL_WIDTH,
                        borderRight: '1px solid rgba(255,255,255,0.06)',
                        background: 'rgba(11,15,24,0.7)',
                    }}
                >
                    {/* Top spacer aligns with ruler */}
                    <div style={{ height: 40 }} />
                    {limitedChannels.map((ch) => (
                        <div
                            key={ch.stream_id}
                            data-testid={`epg-grid-channel-${ch.stream_id}`}
                            className="flex items-center gap-3 px-4"
                            style={{
                                height: ROW_HEIGHT,
                                borderBottom:
                                    '1px solid rgba(255,255,255,0.03)',
                                background:
                                    focusChannel?.stream_id === ch.stream_id
                                        ? 'rgba(93,200,255,0.06)'
                                        : 'transparent',
                            }}
                        >
                            <span
                                className="shrink-0 flex items-center justify-center rounded overflow-hidden"
                                style={{
                                    width: 36,
                                    height: 36,
                                    background: 'rgba(255,255,255,0.05)',
                                    border: '1px solid rgba(255,255,255,0.06)',
                                }}
                            >
                                {ch.stream_icon ? (
                                    <img
                                        src={ch.stream_icon}
                                        alt=""
                                        loading="lazy"
                                        onError={(e) =>
                                            (e.currentTarget.style.display =
                                                'none')
                                        }
                                        className="w-full h-full object-contain"
                                    />
                                ) : null}
                            </span>
                            <div className="min-w-0 flex-1">
                                <div
                                    className="truncate"
                                    style={{
                                        fontSize: 12,
                                        fontWeight: 500,
                                        color: 'var(--vesper-text)',
                                    }}
                                >
                                    {ch.name}
                                </div>
                                <div
                                    className="vesper-mono truncate"
                                    style={{
                                        fontSize: 10,
                                        letterSpacing: '0.1em',
                                        color: 'var(--vesper-text-3)',
                                    }}
                                >
                                    {ch.num || ''}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Grid */}
                <div
                    ref={gridScrollerRef}
                    onScroll={onGridScroll}
                    className="flex-1 overflow-auto relative"
                >
                    {/* Time ruler */}
                    <div
                        className="sticky top-0 z-10"
                        style={{
                            height: 40,
                            width: TOTAL_WIDTH,
                            background:
                                'linear-gradient(180deg, rgba(11,15,24,0.95) 0%, rgba(11,15,24,0.7) 100%)',
                            borderBottom:
                                '1px solid rgba(255,255,255,0.06)',
                            position: 'relative',
                        }}
                    >
                        {ruler.map((r) => (
                            <div
                                key={r.t}
                                className="vesper-mono absolute top-0 bottom-0 flex items-center"
                                style={{
                                    left:
                                        ((r.t - windowStart) / 3_600_000) *
                                        HOUR_PX,
                                    fontSize: 11,
                                    letterSpacing: '0.12em',
                                    color: 'var(--vesper-text-3)',
                                    paddingLeft: 6,
                                }}
                            >
                                {r.label}
                            </div>
                        ))}
                    </div>

                    {/* Rows */}
                    <div
                        style={{
                            position: 'relative',
                            width: TOTAL_WIDTH,
                        }}
                    >
                        {limitedChannels.map((ch) => {
                            const epg = epgByCh[ch.stream_id];
                            return (
                                <div
                                    key={ch.stream_id}
                                    style={{
                                        position: 'relative',
                                        height: ROW_HEIGHT,
                                        borderBottom:
                                            '1px solid rgba(255,255,255,0.03)',
                                    }}
                                >
                                    {epg === undefined ? (
                                        <div
                                            className="absolute inset-0 vesper-mono flex items-center px-3"
                                            style={{
                                                fontSize: 10,
                                                letterSpacing: '0.18em',
                                                color: 'var(--vesper-text-3)',
                                                textTransform: 'uppercase',
                                            }}
                                        >
                                            Loading…
                                        </div>
                                    ) : (
                                        epg.map((p, pi) => (
                                            <EpgBlock
                                                key={pi}
                                                program={p}
                                                windowStart={windowStart}
                                                channel={ch}
                                                onClick={() => onPickChannel?.(ch)}
                                                testid={`epg-block-${ch.stream_id}-${pi}`}
                                            />
                                        ))
                                    )}
                                </div>
                            );
                        })}

                        {/* NOW vertical line */}
                        {nowLeft >= 0 && nowLeft <= TOTAL_WIDTH && (
                            <div
                                className="absolute pointer-events-none"
                                style={{
                                    left: nowLeft,
                                    top: 0,
                                    bottom: 0,
                                    width: 2,
                                    background: '#ff3858',
                                    boxShadow:
                                        '0 0 12px rgba(255,56,88,0.7)',
                                    zIndex: 5,
                                }}
                            >
                                <div
                                    className="vesper-mono"
                                    style={{
                                        position: 'absolute',
                                        top: -4,
                                        left: -16,
                                        background: '#ff3858',
                                        color: '#fff',
                                        fontSize: 9,
                                        fontWeight: 700,
                                        letterSpacing: '0.18em',
                                        padding: '2px 6px',
                                        borderRadius: 999,
                                    }}
                                >
                                    NOW
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function EpgBlock({ program, windowStart, channel, onClick, testid }) {
    const left = ((program.start - windowStart) / 3_600_000) * HOUR_PX;
    const width = Math.max(
        24,
        (program.duration / 3_600_000) * HOUR_PX - 2
    );
    if (left + width < 0) return null; // wholly before view
    const isNow =
        program.start <= Date.now() && program.end >= Date.now();
    const isPast = program.end < Date.now();
    return (
        <button
            data-testid={testid}
            data-focusable="true"
            data-focus-style="pill"
            tabIndex={0}
            onClick={onClick}
            className="absolute rounded-md text-left"
            style={{
                left,
                top: 6,
                bottom: 6,
                width,
                background: isNow
                    ? 'linear-gradient(135deg, rgba(93,200,255,0.25) 0%, rgba(93,200,255,0.08) 100%)'
                    : 'rgba(255,255,255,0.04)',
                border: isNow
                    ? '1px solid rgba(93,200,255,0.55)'
                    : '1px solid rgba(255,255,255,0.06)',
                color: 'var(--vesper-text)',
                opacity: isPast ? 0.4 : 1,
                padding: '6px 10px',
                overflow: 'hidden',
                cursor: 'pointer',
            }}
        >
            <div
                style={{
                    fontSize: 11,
                    fontWeight: 600,
                    lineHeight: 1.2,
                    whiteSpace: 'nowrap',
                    textOverflow: 'ellipsis',
                    overflow: 'hidden',
                }}
            >
                {program.title || '—'}
            </div>
            <div
                className="vesper-mono"
                style={{
                    fontSize: 9,
                    letterSpacing: '0.1em',
                    color: 'var(--vesper-text-3)',
                    marginTop: 2,
                }}
            >
                {fmt(program.start)} – {fmt(program.end)}
            </div>
        </button>
    );
}

function fmt(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    return d.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
    });
}

function cleanCatLabel(s) {
    if (!s) return '';
    return s
        .replace(/^[=|\s_-]+/, '')
        .replace(/[=|\s_-]+$/, '')
        .trim();
}
