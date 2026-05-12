import React from 'react';
import LauncherAppTile from './LauncherAppTile';

/**
 * Single horizontal app rail — the ONLY scroll axis on the
 * launcher is left↔right.  No vertical stack of shelves, no
 * sub-sections.  Every configured tile (sorted by `order`)
 * lives in this one row.
 *
 *   ┌─────────────────────────────────────────────────────────┐
 *   │ APPS                                       ◀ 6 apps     │
 *   │                                                          │
 *   │  [NOWTV] [Music] [LIVE TV] [YouTube] [Speed]  →          │
 *   └─────────────────────────────────────────────────────────┘
 */
export default function LauncherAppRail({ tiles, onActivate, onFocus }) {
    if (!Array.isArray(tiles) || tiles.length === 0) return null;
    return (
        <section
            data-testid="launcher-app-rail"
            className="relative w-full"
            style={{
                paddingTop: 'clamp(14px, 1.4vw, 24px)',
                /* User wants the dock ~1 inch above the screen edge.
                   ~80 px at 1080 p / 96 dpi.  Replace the previous
                   tiny 20-32 px paddingBottom with a real dock
                   margin so the tiles land at the bottom of the
                   screen on the HK1's display. */
                paddingBottom: 'clamp(56px, 5vh, 88px)',
            }}
        >
            <header
                className="flex items-end justify-between mb-3"
                style={{
                    paddingLeft: 'clamp(120px, 8vw, 160px)',
                    paddingRight: 'clamp(40px, 4.2vw, 80px)',
                }}
            >
                <div className="flex items-baseline gap-4 min-w-0">
                    <span className="vesper-eyebrow truncate">For you</span>
                    <h2
                        className="vesper-display truncate"
                        style={{
                            fontSize: 'clamp(22px, 2.2vw, 34px)',
                            letterSpacing: '-0.025em',
                            color: 'var(--vesper-text)',
                        }}
                    >
                        Apps
                    </h2>
                </div>
                <span
                    className="vesper-mono shrink-0"
                    style={{
                        color: 'var(--vesper-text-3)',
                        fontSize: 'clamp(9px, 0.62vw, 11px)',
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase',
                    }}
                >
                    {tiles.length} app{tiles.length === 1 ? '' : 's'}
                </span>
            </header>

            <div
                data-testid="launcher-rail-track"
                className="flex"
                style={{
                    gap: 'clamp(14px, 1.25vw, 24px)',
                    paddingLeft: 'clamp(120px, 8vw, 160px)',
                    paddingRight: 'clamp(40px, 4.2vw, 80px)',
                    paddingTop: 'clamp(14px, 1.4vw, 22px)',
                    paddingBottom: 'clamp(14px, 1.4vw, 24px)',
                    overflowX: 'auto',
                    overflowY: 'hidden',
                    scrollbarWidth: 'none',
                    WebkitOverflowScrolling: 'touch',
                }}
            >
                {tiles.map((tile) => (
                    <LauncherAppTile
                        key={tile.id}
                        tile={tile}
                        onActivate={onActivate}
                        onFocus={onFocus}
                    />
                ))}
            </div>
        </section>
    );
}
