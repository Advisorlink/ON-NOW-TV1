import React from 'react';

/**
 * Rail card — Apple-TV-class app tile.
 *
 *   • 16:10 landscape, ~260 px wide
 *   • Full-bleed background art, gradient scrim
 *   • Title + tiny eyebrow at the bottom
 *   • Focus state: subtle lift (translateY -6 px) + white 2 px ring
 *     + scale 1.06 + soft halo
 */
export default function TileCard({ tile, onActivate, width = 260, riseDelay = 0 }) {
    if (!tile) return null;
    return (
        <button
            data-testid={`launcher-tile-${tile.id}`}
            data-focusable="true"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            className="l-card l-rise"
            style={{
                width,
                animationDelay: `${riseDelay}ms`,
            }}
        >
            <div
                className="l-card-art"
                style={{ backgroundImage: `url(${tile.background})` }}
                aria-hidden="true"
            />
            <div className="l-card-scrim" aria-hidden="true" />

            <div
                className="absolute inset-x-0 bottom-0 flex flex-col"
                style={{
                    padding: '0 16px 14px',
                    gap: 4,
                }}
            >
                {tile.eyebrow && (
                    <div
                        className="l-eyebrow"
                        style={{
                            fontSize: 9,
                            letterSpacing: '0.20em',
                            color: 'rgba(255,255,255,0.55)',
                        }}
                    >
                        {tile.eyebrow}
                    </div>
                )}
                <div
                    className="l-title"
                    style={{
                        fontSize: 19,
                        color: 'var(--l-fg-0)',
                        textShadow: '0 2px 8px rgba(0,0,0,0.65)',
                    }}
                >
                    {tile.title}
                </div>
            </div>

            {/* Update badge — top-right */}
            {tile.latestVersion &&
                tile.currentVersion &&
                tile.latestVersion !== tile.currentVersion && (
                    <span
                        style={{
                            position: 'absolute',
                            top: 10,
                            right: 10,
                            padding: '4px 9px',
                            borderRadius: 999,
                            background: 'rgba(5, 7, 13, 0.78)',
                            border: '1px solid rgba(255,255,255,0.22)',
                            fontSize: 9,
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            fontWeight: 700,
                            color: 'var(--l-fg-0)',
                        }}
                    >
                        Update
                    </span>
                )}
        </button>
    );
}
