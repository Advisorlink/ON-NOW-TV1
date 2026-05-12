import React from 'react';
import { ChevronRight } from 'lucide-react';

/**
 * The headline tile.  Larger than the secondaries, fuller meta block,
 * dedicated "press OK" hint.  Used for ON NOW TV V2 — the launcher's
 * flagship destination.
 */
export default function HeroTile({ tile, onActivate, riseDelay = 0 }) {
    if (!tile) return null;

    return (
        <button
            data-testid={`launcher-tile-${tile.id}`}
            data-focusable="true"
            data-initial-focus="true"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            className="l-tile l-tile-hero l-rise"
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

            {/* top-right "update available" pill */}
            {tile.badge && (
                <div
                    className="absolute top-6 right-6 flex items-center"
                    style={{
                        gap: 8,
                        padding: '8px 14px',
                        borderRadius: 999,
                        background: 'rgba(6,8,15,0.65)',
                        border: '1px solid rgba(255,158,61,0.45)',
                        color: 'var(--l-ember)',
                        fontSize: 10,
                        letterSpacing: '0.24em',
                        textTransform: 'uppercase',
                        fontFamily: 'Vesper Mono, monospace',
                    }}
                >
                    <span
                        className="l-pulse"
                        style={{
                            width: 6,
                            height: 6,
                            borderRadius: 999,
                            background: 'var(--l-ember)',
                            boxShadow: '0 0 8px var(--l-ember)',
                        }}
                    />
                    {tile.badge}
                </div>
            )}

            {/* Meta block — bottom-left */}
            <div
                className="absolute inset-x-0 bottom-0 flex flex-col"
                style={{
                    padding: '0 48px 44px',
                    gap: 14,
                }}
            >
                {tile.eyebrow && (
                    <div className="l-eyebrow">{tile.eyebrow}</div>
                )}
                <div
                    className="l-display"
                    style={{
                        fontSize: 'clamp(48px, 5.2vw, 78px)',
                        color: 'var(--l-fg-0)',
                        textShadow:
                            '0 6px 22px rgba(0,0,0,0.6), 0 1px 0 rgba(0,0,0,0.5)',
                        maxWidth: '14ch',
                    }}
                >
                    {tile.title}
                </div>
                <p
                    style={{
                        fontSize: 17,
                        lineHeight: 1.55,
                        color: 'rgba(232, 240, 252, 0.86)',
                        maxWidth: 580,
                        textShadow: '0 2px 6px rgba(0,0,0,0.6)',
                    }}
                >
                    {tile.synopsis}
                </p>

                <div
                    className="flex items-center"
                    style={{ gap: 14, marginTop: 6 }}
                >
                    <span
                        className="flex items-center"
                        style={{
                            gap: 10,
                            padding: '11px 22px',
                            borderRadius: 999,
                            background: 'rgba(255,255,255,0.96)',
                            color: 'var(--l-bg-0)',
                            fontWeight: 600,
                            fontSize: 14,
                            letterSpacing: '0.02em',
                        }}
                    >
                        Open
                        <ChevronRight size={16} strokeWidth={2.4} />
                    </span>
                    <span
                        className="l-meta"
                        style={{ color: 'rgba(232,240,252,0.5)' }}
                    >
                        Press OK
                    </span>
                </div>
            </div>
        </button>
    );
}
