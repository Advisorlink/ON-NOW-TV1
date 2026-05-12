import React, { useEffect, useState } from 'react';

/**
 * Top-right clock cluster — date stacked above time, matching the
 * reference design.  Polls every 15 s.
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
                    letterSpacing: '0.02em',
                }}
            >
                {date}
            </span>
            <span
                className="l-title"
                style={{
                    fontSize: 30,
                    color: 'var(--l-fg-0)',
                    letterSpacing: '-0.02em',
                    fontVariantNumeric: 'tabular-nums',
                    lineHeight: 1,
                    fontWeight: 700,
                }}
            >
                {hh}
                <span style={{ color: 'var(--l-accent)' }}>:</span>
                {mm}
                <span
                    style={{
                        fontSize: 14,
                        marginLeft: 8,
                        color: 'rgba(255,255,255,0.55)',
                        fontWeight: 600,
                        letterSpacing: '0.08em',
                    }}
                >
                    {mer}
                </span>
            </span>
        </div>
    );
}
