import React, { useEffect, useState } from 'react';
import { Wifi, BatteryFull, Signal } from 'lucide-react';

/**
 * Top-right status cluster — clock, network, battery.
 * Polls the clock every 15 s (we don't need second-level precision
 * here, and a 1 s tick burns cycles on the HK1).
 */
export default function ClockStatusBar() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 15_000);
        return () => clearInterval(id);
    }, []);

    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const date = now.toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

    return (
        <div
            data-testid="launcher-clock"
            className="flex items-center"
            style={{ gap: 24 }}
        >
            <div className="flex items-center" style={{ gap: 10 }}>
                <Wifi size={16} strokeWidth={1.6} color="var(--l-fg-1)" />
                <span className="l-meta">5 GHz</span>
            </div>
            <div className="flex items-center" style={{ gap: 10 }}>
                <Signal size={16} strokeWidth={1.6} color="var(--l-fg-1)" />
                <span className="l-meta">Excellent</span>
            </div>
            <div className="flex items-center" style={{ gap: 10 }}>
                <BatteryFull size={18} strokeWidth={1.6} color="var(--l-fg-1)" />
                <span className="l-meta">100%</span>
            </div>
            <div
                className="flex items-baseline"
                style={{ gap: 12, marginLeft: 8 }}
            >
                <span
                    className="l-display"
                    style={{
                        fontSize: 38,
                        letterSpacing: '-0.02em',
                        color: 'var(--l-fg-0)',
                        fontVariantNumeric: 'tabular-nums',
                    }}
                >
                    {hh}
                    <span style={{ color: 'var(--l-ember)' }}>:</span>
                    {mm}
                </span>
            </div>
            <div className="l-meta" style={{ marginTop: 4 }}>
                {date}
            </div>
        </div>
    );
}
