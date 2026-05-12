import React, { useEffect, useState } from 'react';

/**
 * Apple-TV glass clock pill — just "9:41 AM" sitting in a
 * frosted-glass capsule top-right.  Polls every 15 s.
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

    return (
        <div
            data-testid="launcher-clock"
            className="l-clock-pill l-fade l-meta"
        >
            <span style={{ fontWeight: 600 }}>{hh}</span>
            <span style={{ margin: '0 4px', opacity: 0.85 }}>:</span>
            <span style={{ fontWeight: 600 }}>{mm}</span>
            <span style={{ marginLeft: 6, fontWeight: 600, opacity: 0.85 }}>
                {mer}
            </span>
        </div>
    );
}
