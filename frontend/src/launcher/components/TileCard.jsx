import React from 'react';

/**
 * Secondary tile — used for YouTube, Music, Browser, etc.
 * Same anatomy as the hero but compact: smaller type, no CTA pill.
 */
export default function TileCard({ tile, onActivate, riseDelay = 0 }) {
    if (!tile) return null;
    return (
        <button
            data-testid={`launcher-tile-${tile.id}`}
            data-focusable="true"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            className="l-tile l-rise"
            style={{
                animationDelay: `${riseDelay}ms`,
                height: '100%',
                ['--l-ember']: tile.accent || '#FF9E3D',
            }}
        >
            <div
                className="l-tile-art"
                style={{ backgroundImage: `url(${tile.background})` }}
                aria-hidden="true"
            />
            <div className="l-tile-scrim" aria-hidden="true" />

            <div
                className="absolute inset-x-0 bottom-0 flex flex-col"
                style={{
                    padding: '0 22px 22px',
                    gap: 8,
                }}
            >
                {tile.eyebrow && (
                    <div
                        className="l-eyebrow"
                        style={{
                            fontSize: 9,
                            letterSpacing: '0.28em',
                            color: tile.accent || 'var(--l-ember)',
                        }}
                    >
                        {tile.eyebrow}
                    </div>
                )}
                <div
                    className="l-display"
                    style={{
                        fontSize: 'clamp(22px, 1.8vw, 30px)',
                        color: 'var(--l-fg-0)',
                        textShadow: '0 3px 12px rgba(0,0,0,0.65)',
                    }}
                >
                    {tile.title}
                </div>
                <p
                    style={{
                        fontSize: 12.5,
                        lineHeight: 1.45,
                        color: 'rgba(232, 240, 252, 0.7)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textShadow: '0 1px 4px rgba(0,0,0,0.6)',
                    }}
                >
                    {tile.synopsis}
                </p>
            </div>
        </button>
    );
}
