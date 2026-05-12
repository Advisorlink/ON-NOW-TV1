import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, CalendarDays, Bell, BellRing, Check } from 'lucide-react';
import {
    getCreds,
    getFullEpg,
    decodeEpg,
    toggleReminder,
    isReminderSet,
    getReminders,
} from '@/lib/livetv';

/**
 * Vertical EPG side panel for the focused channel.
 *
 * Each row is now D-pad-focusable — pressing OK on a future program
 * sets a reminder (toggle).  The reminder is stored in localStorage
 * and fires a toast 1 min before air via the parent LiveTV page.
 */
export default function LiveTVEpgPanel({ channel }) {
    const [items, setItems] = useState(null);
    const [showingChannelId, setShowingChannelId] = useState(null);
    const [reminders, setReminders] = useState(() => getReminders());
    const listRef = useRef(null);

    useEffect(() => {
        let cancel = false;
        if (!channel?.stream_id) {
            setItems([]);
            setShowingChannelId(null);
            return undefined;
        }
        const creds = getCreds();
        if (!creds) {
            setItems([]);
            return undefined;
        }
        // Channel prop is ALREADY debounced upstream (via the parent's
        // `committedChannel` state) — no need to debounce again here.
        // Stale-while-revalidate: keep the previous channel's full
        // schedule visible while the new one loads, so the rail never
        // flashes empty mid-scroll.
        (async () => {
            try {
                const raw = await getFullEpg(creds, channel.stream_id);
                if (cancel) return;
                const decoded = (raw || [])
                    .map(decodeEpg)
                    .filter(Boolean)
                    .sort((a, b) => a.start - b.start);
                setItems(decoded);
                setShowingChannelId(channel.stream_id);
            } catch {
                if (!cancel) {
                    setItems([]);
                    setShowingChannelId(channel.stream_id);
                }
            }
        })();
        return () => {
            cancel = true;
        };
    }, [channel?.stream_id]);

    const nowIndex = useMemo(() => {
        if (!items || items.length === 0) return -1;
        const now = Date.now();
        const i = items.findIndex((e) => e.start <= now && e.end >= now);
        if (i >= 0) return i;
        return items.findIndex((e) => e.start > now);
    }, [items]);

    // First FUTURE program index — used as the entry-point row when
    // the user crosses into the EPG panel from the channel column.
    // Pressing OK there immediately sets a reminder (vs the NOW row
    // which can't be acted upon and would feel broken).
    const firstFutureIndex = useMemo(() => {
        if (!items || items.length === 0) return -1;
        const now = Date.now();
        return items.findIndex((e) => e.start > now);
    }, [items]);

    useEffect(() => {
        if (!listRef.current) return;
        // Prefer scrolling to the FIRST FUTURE row (the actionable
        // landing target).  If none, fall back to NOW.
        const targetIdx =
            firstFutureIndex >= 0 ? firstFutureIndex : nowIndex;
        if (targetIdx < 0) return;
        const scroller = listRef.current;
        const row = scroller.querySelector(`[data-epg-row="${targetIdx}"]`);
        if (row) {
            const scrollerRect = scroller.getBoundingClientRect();
            const rowRect = row.getBoundingClientRect();
            scroller.scrollTop += rowRect.top - scrollerRect.top - 12;
        }
    }, [nowIndex, firstFutureIndex, items]);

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

    // Pre-compute reminder Set ONCE per render so EpgRow doesn't
    // hit localStorage 60+ times per render.
    const reminderIds = useMemo(() => {
        const s = new Set();
        for (const r of reminders) s.add(r.id);
        return s;
    }, [reminders]);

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

    const handleRowClick = (item) => {
        // Only future programs can have reminders.
        if (!channel || item.start <= Date.now()) return;
        const next = toggleReminder(channel, item);
        setReminders(next);
    };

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
                                firstFutureIndex={firstFutureIndex}
                                fmtTime={fmtTime}
                                onSelect={() => handleRowClick(g.item)}
                                reminderSet={
                                    channel
                                        ? isReminderSet(
                                              channel.stream_id,
                                              g.item.start
                                          )
                                        : false
                                }
                                reminders={reminders}
                            />
                        )
                    )
                )}
            </div>
        </aside>
    );
}

function EpgRow({
    item,
    index,
    nowIndex,
    firstFutureIndex,
    fmtTime,
    onSelect,
    reminderSet,
}) {
    const isNow = index === nowIndex;
    const isPast = item.end < Date.now() && !isNow;
    const isFuture = item.start > Date.now();
    const isFirstFuture = index === firstFutureIndex;
    const pct = isNow
        ? Math.min(
              100,
              Math.max(0, ((Date.now() - item.start) / item.duration) * 100)
          )
        : 0;
    return (
        <button
            data-epg-row={index}
            data-testid={
                isFirstFuture
                    ? 'epg-row-future-first'
                    : `epg-row-${index}`
            }
            data-focusable="true"
            data-focus-style="pill"
            tabIndex={0}
            onClick={onSelect}
            disabled={isPast}
            className="w-full text-left relative rounded-lg mb-1.5 px-3 py-2.5"
            style={{
                background: isNow
                    ? 'linear-gradient(90deg, rgba(93,200,255,0.22) 0%, rgba(93,200,255,0.06) 100%)'
                    : reminderSet
                    ? 'linear-gradient(90deg, rgba(255,196,80,0.16) 0%, rgba(255,196,80,0.03) 100%)'
                    : 'rgba(255,255,255,0.045)',
                border: isNow
                    ? '1px solid rgba(93,200,255,0.55)'
                    : reminderSet
                    ? '1px solid rgba(255,196,80,0.5)'
                    : '1px solid rgba(255,255,255,0.08)',
                opacity: isPast ? 0.55 : 1,
                cursor: isFuture ? 'pointer' : 'default',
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
                            : reminderSet
                            ? '#ffd28a'
                            : 'var(--vesper-text-2)',
                        width: 44,
                        fontWeight: 600,
                    }}
                >
                    {fmtTime(item.start)}
                </span>
                <div className="flex-1 min-w-0">
                    <div
                        className="flex items-center gap-2"
                        style={{
                            fontSize: 13,
                            fontWeight: isNow ? 700 : 600,
                            lineHeight: 1.3,
                            color: 'var(--vesper-text)',
                        }}
                    >
                        <span
                            className="truncate"
                            style={{ flex: 1, minWidth: 0 }}
                        >
                            {item.title || '—'}
                        </span>
                        {reminderSet && (
                            <BellRing
                                size={12}
                                strokeWidth={2}
                                fill="currentColor"
                                color="#ffd28a"
                                style={{ flexShrink: 0 }}
                            />
                        )}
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
                    {isFuture && !reminderSet && (
                        <div
                            className="vesper-mono mt-1 flex items-center gap-1"
                            style={{
                                fontSize: 9,
                                letterSpacing: '0.2em',
                                textTransform: 'uppercase',
                                color: 'var(--vesper-text-3)',
                            }}
                        >
                            <Bell size={9} strokeWidth={2} /> OK to remind
                        </div>
                    )}
                    {isFuture && reminderSet && (
                        <div
                            className="vesper-mono mt-1 flex items-center gap-1"
                            style={{
                                fontSize: 9,
                                letterSpacing: '0.2em',
                                textTransform: 'uppercase',
                                color: '#ffd28a',
                                fontWeight: 700,
                            }}
                        >
                            <Check size={9} strokeWidth={2.5} /> Reminder set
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
                            boxShadow: '0 0 8px rgba(93,200,255,0.65)',
                            transition: 'width 1s linear',
                        }}
                    />
                </div>
            )}
        </button>
    );
}
