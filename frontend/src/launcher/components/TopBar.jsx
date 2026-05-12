import React from 'react';
import { Wifi } from 'lucide-react';

/**
 * Top status / brand bar — replaces the left sidebar.
 *
 *   ┌─────────────────────────────────────────────────────────────┐
 *   │ [📶]    [●]   ON NOW TV   [●]                Tuesday, May 12 │
 *   │                ━━━━━━━━━                            08:25 PM │
 *   └─────────────────────────────────────────────────────────────┘
 *
 *   • Glass bar, full width, sits flush against the top edge
 *   • Wi-Fi icon, brand mark, an active-tab underline
 *   • Clock cluster on the right (date stacked above the time)
 */
export default function TopBar({ rightSlot }) {
    return (
        <header
            data-testid="launcher-topbar"
            className="l-fade"
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 76,
                padding: '0 56px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background:
                    'linear-gradient(180deg, rgba(8,8,12,0.85) 0%, rgba(8,8,12,0.5) 70%, rgba(8,8,12,0) 100%)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                zIndex: 8,
            }}
        >
            {/* LEFT — status + brand + active tab */}
            <div
                className="flex items-center"
                style={{ gap: 26, height: '100%' }}
            >
                <span
                    style={{
                        color: '#5DC8FF',
                        display: 'inline-flex',
                        alignItems: 'center',
                    }}
                >
                    <Wifi size={18} strokeWidth={2.2} />
                </span>
                <span
                    aria-hidden="true"
                    title="Account"
                    style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background:
                            'radial-gradient(circle at 30% 30%, #5DC8FF 0%, #1A4FA0 70%)',
                        boxShadow: '0 0 8px rgba(93,200,255,0.45)',
                        display: 'inline-block',
                    }}
                />

                <BrandMark active />
            </div>

            {/* RIGHT — clock + slot for FS toggle */}
            <div
                className="flex items-center"
                style={{ gap: 18, height: '100%' }}
            >
                {rightSlot}
            </div>
        </header>
    );
}

function BrandMark({ active }) {
    return (
        <div
            className="flex flex-col"
            style={{
                gap: 4,
                height: '100%',
                justifyContent: 'center',
                position: 'relative',
            }}
        >
            <div
                className="flex items-baseline"
                style={{ gap: 1 }}
            >
                <span
                    style={{
                        fontFamily:
                            "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter Tight', sans-serif",
                        fontSize: 19,
                        fontWeight: 800,
                        letterSpacing: '-0.02em',
                        color: '#FFFFFF',
                        lineHeight: 1,
                    }}
                >
                    ON&nbsp;
                </span>
                <span
                    style={{
                        fontFamily:
                            "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter Tight', sans-serif",
                        fontSize: 28,
                        fontWeight: 900,
                        letterSpacing: '-0.04em',
                        color: '#FFFFFF',
                        lineHeight: 1,
                    }}
                >
                    NOW
                </span>
                <span
                    style={{
                        fontFamily:
                            "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter Tight', sans-serif",
                        fontSize: 28,
                        fontWeight: 900,
                        letterSpacing: '-0.04em',
                        color: '#5DC8FF',
                        lineHeight: 1,
                    }}
                >
                    TV
                </span>
            </div>
            {active && (
                <span
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 12,
                        height: 3,
                        borderRadius: 999,
                        background: '#5DC8FF',
                        boxShadow: '0 0 8px rgba(93,200,255,0.6)',
                    }}
                />
            )}
        </div>
    );
}
