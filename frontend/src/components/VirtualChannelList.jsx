import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { Star } from 'lucide-react';

/**
 * VirtualChannelList — TiviMate-grade windowed list.
 *
 * Strategy (mirrors Android's RecyclerView):
 *
 *   1. Fixed row height (ROW_H = 64 px).  Knowing each row's exact
 *      height up-front means we can compute scroll position from
 *      index without measuring the DOM.
 *
 *   2. Only ~14 rows live in the DOM at any moment (visible window
 *      + 2-row buffer top & bottom).  Even with 14 000 channels we
 *      never render more than ~14 <button> elements.  This is what
 *      makes TiviMate feel instant on the same HK1 hardware that
 *      our 50-row guide chokes on.
 *
 *   3. The outer container has `height: channels.length * ROW_H`
 *      so the scrollbar / fling physics still feel like a normal
 *      list.  Each row is `position: absolute; top: index * ROW_H`.
 *
 *   4. Focus is moved with `.focus({ preventScroll: true })` — we
 *      then manually scroll the outer container ONLY if the focused
 *      row would otherwise be off-screen.  No layout thrash, no
 *      compositor cascade.
 *
 *   5. Re-render trigger: scrollTop changes → recompute visible
 *      window.  We debounce that with `requestAnimationFrame` so
 *      fast key-spam doesn't queue dozens of re-renders.
 *
 *   6. Zero CSS transitions, zero will-change on rows.  The dense
 *      list has its own scoped style overrides further down.
 */

const ROW_H = 64;
const BUFFER = 3;

export default function VirtualChannelList({
    channels,
    favIds,
    nowEpgByCh,
    onChannelFocus,
    onChannelClick,
    initialFocusIndex = 0,
}) {
    const containerRef = useRef(null);
    const [scrollTop, setScrollTop] = useState(0);
    const [viewportH, setViewportH] = useState(720);
    const [focusIdx, setFocusIdx] = useState(initialFocusIndex);
    // Track an internal "render" counter so we can force a window
    // recompute without depending on scrollTop diff.
    const rafRef = useRef(0);
    const tickRef = useRef(0);

    // ------- viewport measurement -------
    useLayoutEffect(() => {
        if (!containerRef.current) return undefined;
        const el = containerRef.current;
        setViewportH(el.clientHeight || 720);
        const ro = new ResizeObserver(() => {
            setViewportH(el.clientHeight || 720);
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // ------- scroll handler (rAF-debounced) -------
    const onScroll = useCallback((e) => {
        const target = e.currentTarget;
        if (rafRef.current) return;
        rafRef.current = requestAnimationFrame(() => {
            rafRef.current = 0;
            setScrollTop(target.scrollTop);
            tickRef.current++;
        });
    }, []);

    useEffect(() => {
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, []);

    // ------- visible window calculation -------
    const total = channels.length;
    const visibleCount = Math.ceil(viewportH / ROW_H) + 1;
    let firstIdx = Math.max(0, Math.floor(scrollTop / ROW_H) - BUFFER);
    let lastIdx = Math.min(total, firstIdx + visibleCount + BUFFER * 2);
    // Always include the focused row in the render window so a
    // focused-but-offscreen row never disappears from the DOM
    // (would lose focus on Android WebView).
    if (focusIdx < firstIdx) {
        firstIdx = Math.max(0, focusIdx - BUFFER);
        lastIdx = Math.min(total, firstIdx + visibleCount + BUFFER * 2);
    } else if (focusIdx >= lastIdx) {
        lastIdx = Math.min(total, focusIdx + BUFFER + 1);
        firstIdx = Math.max(0, lastIdx - visibleCount - BUFFER * 2);
    }

    const window = useMemo(
        () => channels.slice(firstIdx, lastIdx).map((ch, i) => ({ ch, idx: firstIdx + i })),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [channels, firstIdx, lastIdx]
    );

    // ------- keydown — pure index math, no spatial scan -------
    //
    // We bind to the CONTAINER, not to each row, so navigation is
    // O(1) regardless of channel count.  Focus shifts via row index
    // arithmetic; we scroll the container ONLY when needed.
    const handleKeyDown = useCallback(
        (e) => {
            const ae = document.activeElement;
            if (!ae?.matches?.('[data-vrow="1"]')) return;
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;

            const curIdxAttr = ae.getAttribute('data-idx');
            const curIdx = curIdxAttr ? parseInt(curIdxAttr, 10) : focusIdx;
            const dir = e.key === 'ArrowDown' ? 1 : -1;
            const nextIdx = curIdx + dir;

            if (nextIdx < 0 || nextIdx >= total) {
                // ArrowUp at top: let the SearchBar handler take over.
                return;
            }
            e.preventDefault();
            e.stopPropagation();

            setFocusIdx(nextIdx);
            // Try to focus the row if it's already in the DOM.
            const el = containerRef.current?.querySelector(
                `[data-vrow="1"][data-idx="${nextIdx}"]`
            );
            if (el) {
                ae.removeAttribute('data-focused');
                el.focus({ preventScroll: true });
                el.setAttribute('data-focused', 'true');
            }
            // Scroll if needed.
            const container = containerRef.current;
            if (container) {
                const rowTop = nextIdx * ROW_H;
                const rowBot = rowTop + ROW_H;
                if (rowBot > container.scrollTop + container.clientHeight - 8) {
                    container.scrollTop =
                        rowBot - container.clientHeight + 8;
                } else if (rowTop < container.scrollTop + 8) {
                    container.scrollTop = Math.max(0, rowTop - 8);
                }
            }
            // Notify parent so EPG side panel updates (debounced).
            onChannelFocus?.(channels[nextIdx]);
        },
        [channels, focusIdx, onChannelFocus, total]
    );

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return undefined;
        container.addEventListener('keydown', handleKeyDown, true);
        return () => container.removeEventListener('keydown', handleKeyDown, true);
    }, [handleKeyDown]);

    // ------- focus on mount + when channel list changes -------
    useEffect(() => {
        if (total === 0) return;
        const safeIdx = Math.min(focusIdx, total - 1);
        // After the next render, focus the row.
        const id = requestAnimationFrame(() => {
            const el = containerRef.current?.querySelector(
                `[data-vrow="1"][data-idx="${safeIdx}"]`
            );
            if (el && document.activeElement !== el) {
                el.focus({ preventScroll: true });
                el.setAttribute('data-focused', 'true');
            }
        });
        return () => cancelAnimationFrame(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [total]);

    // Reset focus to 0 if the channel list changes (different category)
    const prevTotal = useRef(total);
    useEffect(() => {
        if (prevTotal.current !== total) {
            prevTotal.current = total;
            setFocusIdx(0);
            const container = containerRef.current;
            if (container) container.scrollTop = 0;
        }
    }, [total]);

    return (
        <div
            ref={containerRef}
            onScroll={onScroll}
            data-testid="livetv-virtual-list"
            className="vlist-scroll"
        >
            <div
                style={{
                    position: 'relative',
                    height: total * ROW_H,
                    width: '100%',
                }}
            >
                {window.map(({ ch, idx }) => (
                    <VirtualRow
                        key={ch.stream_id}
                        idx={idx}
                        channel={ch}
                        isFav={favIds.has(String(ch.stream_id))}
                        nowEpg={nowEpgByCh.get(ch.stream_id)}
                        onFocus={onChannelFocus}
                        onClick={onChannelClick}
                    />
                ))}
            </div>
        </div>
    );
}

/* ------------------------- ROW ------------------------- */
const VirtualRow = React.memo(function VirtualRow({
    idx,
    channel,
    isFav,
    nowEpg,
    onFocus,
    onClick,
}) {
    const top = idx * ROW_H;
    return (
        <button
            data-testid={`channel-${channel.stream_id}`}
            data-vrow="1"
            data-idx={idx}
            data-focusable="true"
            data-focus-style="row"
            tabIndex={0}
            onFocus={() => onFocus?.(channel)}
            onClick={() => onClick?.(channel)}
            className="vlist-row"
            style={{ top, height: ROW_H }}
        >
            <span className="vlist-num">{channel.num || idx + 1}</span>
            <div className="vlist-meta">
                <div className="vlist-title">{channel.name}</div>
                {nowEpg ? (
                    <div className="vlist-now">
                        <span className="vlist-now-tag">NOW</span>
                        {nowEpg.title}
                    </div>
                ) : (
                    <div className="vlist-now vlist-now-empty">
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
