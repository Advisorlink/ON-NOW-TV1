import React from 'react';
import LauncherAppTile from './LauncherAppTile';

/**
 * V2-style horizontal app shelf for the Launcher.
 *
 * Header layout matches V2's Shelf component 1:1 — eyebrow +
 * H2 title on the left, count badge on the right, then a
 * horizontally-scrolling row of LauncherAppTile children.
 */
export default function LauncherShelf({ shelf, onActivate, onFocus }) {
    if (!shelf || !Array.isArray(shelf.tiles) || shelf.tiles.length === 0) {
        return null;
    }
    return (
        <section
            data-testid={`launcher-shelf-${shelf.id}`}
            className="relative w-full vesper-shelf-section"
            style={{
                paddingTop: 'clamp(14px, 1.4vw, 24px)',
                paddingBottom: 'clamp(14px, 1.4vw, 24px)',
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
                    {shelf.eyebrow && (
                        <span className="vesper-eyebrow truncate">
                            {shelf.eyebrow}
                        </span>
                    )}
                    <h2
                        className="vesper-display truncate"
                        style={{
                            fontSize: 'clamp(22px, 2.2vw, 34px)',
                            letterSpacing: '-0.025em',
                            color: 'var(--vesper-text)',
                        }}
                    >
                        {shelf.title}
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
                    {shelf.tiles.length} app{shelf.tiles.length === 1 ? '' : 's'}
                </span>
            </header>

            <div
                className="vesper-shelf flex"
                style={{
                    gap: 'clamp(14px, 1.25vw, 24px)',
                    paddingLeft: 'clamp(120px, 8vw, 160px)',
                    paddingRight: 'clamp(40px, 4.2vw, 80px)',
                    paddingTop: 'clamp(14px, 1.4vw, 22px)',
                    paddingBottom: 'clamp(14px, 1.4vw, 24px)',
                    overflowX: 'auto',
                    scrollbarWidth: 'none',
                }}
            >
                {shelf.tiles.map((tile) => (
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
