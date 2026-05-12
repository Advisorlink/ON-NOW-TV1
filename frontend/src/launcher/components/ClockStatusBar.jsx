import React, { useEffect, useState } from 'react';

/**
 * Top-right date / time cluster, styled to match the reference:
 *   "Tuesday, May 12"
 *   "08 : 25 PM"
 * The colon has noticeable side-space — that's the reference look.
 */
export default function ClockStatusBar() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 15_000);
        return () => clearInterval(id);
    }, []);

    let hh = now.getHours();
    const mer = hh >= 12 ? 'PM' : 'AM';
    hh = ((hh + 11) % 12) + 1;
    const mm = String(now.getMinutes()).padStart(2, '0');
    const hhPadded = String(hh).padStart(2, '0');
    const date = now.toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

    return (
        <div
            data-testid="launcher-clock"
            className="flex flex-col items-end"
            style={{ gap: 2 }}
        >
            <span
                className="l-meta"
                style={{
                    color: 'rgba(255,255,255,0.62)',
                    fontSize: 13,
                    fontWeight: 500,
                    letterSpacing: '0.01em',
                }}
            >
                {date}
            </span>
            <span
                style={{
                    fontFamily:
                        "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter Tight', sans-serif",
                    fontSize: 26,
                    color: '#FFFFFF',
                    fontWeight: 700,
                    letterSpacing: '-0.01em',
                    lineHeight: 1,
                    fontVariantNumeric: 'tabular-nums',
                }}
            >
                {hhPadded}
                <span
                    style={{
                        margin: '0 8px',
                        color: 'rgba(255,255,255,0.85)',
                    }}
                >
                    :
                </span>
                {mm}
                <span
                    style={{
                        fontSize: 14,
                        marginLeft: 10,
                        color: 'rgba(255,255,255,0.7)',
                        fontWeight: 600,
                        letterSpacing: '0.04em',
                    }}
                >
                    {mer}
                </span>
            </span>
        </div>
    );
}
