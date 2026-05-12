import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, CalendarDays } from 'lucide-react';
import { getCreds, getFullEpg, decodeEpg } from '@/lib/livetv';

/**
 * Vertical EPG side panel for the focused channel.
 *
 * Fetches the full day's schedule the moment a channel becomes
 * focused, highlights the currently-airing program, and auto-scrolls
 * to make it the first visible row.  The whole panel is read-only
 * for now — reminders / catchup come later.
 */
export default function LiveTVEpgPanel({ channel }) {
    const [items, setItems] = useState(null); // null = loading, [] = none
    const listRef = useRef(null);

    useEffect(() => {
        let cancel = false;
        setItems(null);
        if (!channel?.stream_id) {
            setItems([]);
            return undefined;
        }
        const creds = getCreds();
        if (!creds) {
            setItems([]);
            return undefined;
        }
        (async () => {
            try {
                const raw = await getFullEpg(creds, channel.stream_id);
                const decoded = (raw || [])
                    .map(decodeEpg)
                    .filter(Boolean)
                    .sort((a, b) => a.start - b.start);
                if (!cancel) setItems(decoded);
            } catch {
                if (!cancel) setItems([]);
            }
        })();
        return () => {
            cancel = true;
        };
    }, [channel?.stream_id]);

    // Locate "now playing" + auto-scroll to it.
    const nowIndex = useMemo(() => {
        if (!items || items.length === 0) return -1;
        const now = Date.now();
        const i = items.findIndex((e) => e.start <= now && e.end >= now);
        if (i >= 0) return i;
        // Otherwise the first one in the future.
        return items.findIndex((e) => e.start > now);
    }, [items]);

    useEffect(() => {
        if (!listRef.current || nowIndex < 0) return;
        const scroller = listRef.current;
        const row = scroller.querySelector(`[data-epg-row="${nowIndex}"]`);
        if (row) {
            // Scope the scroll to THIS scroller — `scrollIntoView` walks
            // up the ancestor chain and would otherwise yank the whole
            // page sideways.
            const scrollerRect = scroller.getBoundingClientRect();
            const rowRect = row.getBoundingClientRect();
            scroller.scrollTop += rowRect.top - scrollerRect.top - 12;
        }
    }, [nowIndex, items]);

    const fmtTime = (ms) => {
        if (!ms) return '';
        const d = new Date(ms);
        return d.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const fmtDayLabel = (ms) => {
        if (!ms) return '';
        const d = new Date(ms);
        const today = new Date();
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        if (d.toDateString() === today.toDateString()) return 'Today';
        if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
        return d.toLocaleDateString([], { weekday: 'long' });
    };

    // Group items by calendar day for sticky day headers.
    const grouped = useMemo(() => {
        if (!items) return null;
        const out = [];
        let lastDate = null;
        items.forEach((it, i) => {
            const d = new Date(it.start).toDateString();
            if (d !== lastDate) {
                out.push({ type: 'day', label: fmtDayLabel(it.start) });
                lastDate = d;
            }
            out.push({ type: 'row', item: it, idx: i });
        });
        return out;
    }, [items]);

    return (
        <aside
            data-testid="livetv-epg-panel"
            className="relative h-full flex flex-col"
            style={{
                background:
                    'linear-gradient(180deg, rgba(16,22,34,0.95) 0%, rgba(10,14,22,0.98) 100%)',
                borderLeft: '1px solid rgba(255,255,255,0.08)',
            }}
        >
            <header
                className="flex items-center gap-2 px-5 py-4 shrink-0"
                style={{
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                    background: 'rgba(93,200,255,0.04)',
                }}
            >
                <CalendarDays
                    size={14}
                    strokeWidth={1.8}
                    color="var(--vesper-blue-bright)"
                />
                <span
                    className="vesper-mono"
                    style={{
                        fontSize: 10,
                        letterSpacing: '0.24em',
                        textTransform: 'uppercase',
                        color: 'var(--vesper-text)',
                    }}
                >
                    Guide
                    {channel?.name ? (
                        <span style={{ color: 'var(--vesper-text-2)' }}>
                            {' · '}
                            <span
                                style={{
                                    color: 'var(--vesper-text)',
                                    letterSpacing: '0.05em',
                                    textTransform: 'none',
                                }}
                            >
                                {channel.name}
                            </span>
                        </span>
                    ) : null}
                </span>
            </header>

            <div
                ref={listRef}
                className="flex-1 min-h-0 overflow-y-auto px-2 py-2"
            >
                {items === null ? (
                    <div
                        className="flex items-center gap-2 px-3 py-2"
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
                            Loading guide…
                        </span>
                    </div>
                ) : !grouped || grouped.length === 0 ? (
                    <div
                        className="vesper-mono px-3 py-4"
                        style={{
                            fontSize: 11,
                            color: 'var(--vesper-text-3)',
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            textAlign: 'center',
                        }}
                    >
                        {channel
                            ? 'No guide data for this channel'
                            : 'Focus a channel to see its guide'}
                    </div>
                ) : (
                    grouped.map((g, gi) =>
                        g.type === 'day' ? (
                            <div
                                key={`d${gi}`}
                                className="vesper-mono sticky top-0 z-10"
                                style={{
                                    fontSize: 10,
                                    letterSpacing: '0.24em',
                                    textTransform: 'uppercase',
                                    color: 'var(--vesper-blue-bright)',
                                    fontWeight: 700,
                                    padding: '14px 12px 8px 12px',
                                    background:
                                        'linear-gradient(180deg, rgba(16,22,34,0.98) 60%, rgba(16,22,34,0) 100%)',
                                }}
                            >
                                {g.label}
                            </div>
                        ) : (
                            <EpgRow
                                key={`r${g.idx}`}
                                index={g.idx}
                                item={g.item}
                                nowIndex={nowIndex}
                                fmtTime={fmtTime}
                            />
                        )
                    )
                )}
            </div>
        </aside>
    );
}

function EpgRow({ item, index, nowIndex, fmtTime }) {
    const isNow = index === nowIndex;
    const isPast = item.end < Date.now() && !isNow;
    const pct = isNow
        ? Math.min(
              100,
              Math.max(0, ((Date.now() - item.start) / item.duration) * 100)
          )
        : 0;
    return (
        <div
            data-epg-row={index}
            className="relative rounded-lg mb-1.5 px-3 py-2.5"
            style={{
                background: isNow
                    ? 'linear-gradient(90deg, rgba(93,200,255,0.22) 0%, rgba(93,200,255,0.06) 100%)'
                    : 'rgba(255,255,255,0.045)',
                border: isNow
                    ? '1px solid rgba(93,200,255,0.55)'
                    : '1px solid rgba(255,255,255,0.08)',
                opacity: isPast ? 0.55 : 1,
            }}
        >
            <div className="flex items-baseline gap-3">
                <span
                    className="vesper-mono shrink-0"
                    style={{
                        fontSize: 11,
                        letterSpacing: '0.1em',
                        color: isNow
                            ? 'var(--vesper-blue-bright)'
                            : 'var(--vesper-text-2)',
                        width: 44,
                        fontWeight: 600,
                    }}
                >
                    {fmtTime(item.start)}
                </span>
                <div className="flex-1 min-w-0">
                    <div
                        style={{
                            fontSize: 13,
                            fontWeight: isNow ? 700 : 600,
                            lineHeight: 1.3,
                            color: isNow
                                ? 'var(--vesper-text)'
                                : 'var(--vesper-text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        {item.title || '—'}
                    </div>
                    {isNow && (
                        <div
                            className="vesper-mono mt-1"
                            style={{
                                fontSize: 9,
                                letterSpacing: '0.24em',
                                textTransform: 'uppercase',
                                color: '#ff5470',
                                fontWeight: 800,
                            }}
                        >
                            ● On now
                        </div>
                    )}
                </div>
            </div>
            {isNow && (
                <div
                    className="relative mt-2 rounded-full overflow-hidden"
                    style={{
                        height: 2,
                        background: 'rgba(255,255,255,0.12)',
                    }}
                >
                    <div
                        className="absolute inset-y-0 left-0 rounded-full"
                        style={{
                            width: `${pct}%`,
                            background:
                                'linear-gradient(90deg, var(--vesper-blue) 0%, var(--vesper-blue-bright) 100%)',
                            boxShadow:
                                '0 0 8px rgba(93,200,255,0.65)',
                            transition: 'width 1s linear',
                        }}
                    />
                </div>
            )}
        </div>
    );
}
