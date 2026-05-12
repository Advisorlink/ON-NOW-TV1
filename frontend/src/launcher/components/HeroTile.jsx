import React from 'react';
import { Play, Sparkles } from 'lucide-react';

/**
 * Featured hero — Apple-TV / Google-TV style.
 *
 * Edge-to-edge cinematic backdrop, big bold title set in clean
 * sans-serif, short synopsis, single "Open" pill CTA.  Designed
 * to fill ~60 % of a 1080p screen so the focused state is huge
 * and impossible to miss from across a living room.
 */
export default function HeroTile({ tile, onActivate, height }) {
    if (!tile) return null;
    return (
        <button
            data-testid={`launcher-tile-${tile.id}`}
            data-focusable="true"
            data-initial-focus="true"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            className="l-hero l-fade"
            style={{ height }}
        >
            <div
                className="l-hero-art"
                style={{ backgroundImage: `url(${tile.background})` }}
                aria-hidden="true"
            />
            <div className="l-hero-scrim" aria-hidden="true" />

            {/* Bottom-left meta column */}
            <div
                className="absolute inset-x-0 bottom-0 flex flex-col"
                style={{
                    padding: '0 64px 56px',
                    gap: 18,
                    maxWidth: 920,
                }}
            >
                <div className="flex items-center" style={{ gap: 10 }}>
                    <Sparkles
                        size={14}
                        strokeWidth={2}
                        color="var(--l-accent)"
                    />
                    <span
                        className="l-eyebrow"
                        style={{ color: 'var(--l-accent)' }}
                    >
                        {tile.eyebrow || 'Featured'}
                    </span>
                    {tile.badge && (
                        <span
                            style={{
                                marginLeft: 8,
                                padding: '4px 10px',
                                borderRadius: 999,
                                background: 'rgba(255,255,255,0.10)',
                                border: '1px solid rgba(255,255,255,0.18)',
                                fontSize: 10,
                                letterSpacing: '0.16em',
                                textTransform: 'uppercase',
                                fontWeight: 600,
                                color: 'var(--l-fg-0)',
                            }}
                        >
                            <span
                                className="l-pulse"
                                style={{
                                    display: 'inline-block',
                                    width: 6,
                                    height: 6,
                                    borderRadius: 999,
                                    background: 'var(--l-accent)',
                                    marginRight: 6,
                                    verticalAlign: 'middle',
                                }}
                            />
                            {tile.badge}
                        </span>
                    )}
                </div>

                <h1
                    className="l-title"
                    style={{
                        fontSize: 'clamp(56px, 5.6vw, 88px)',
                        color: 'var(--l-fg-0)',
                        textShadow:
                            '0 8px 28px rgba(0,0,0,0.7), 0 1px 0 rgba(0,0,0,0.5)',
                        maxWidth: '14ch',
                    }}
                >
                    {tile.title}
                </h1>

                <p
                    className="l-subtitle"
                    style={{
                        fontSize: 18,
                        color: 'rgba(232, 240, 252, 0.92)',
                        maxWidth: 620,
                        textShadow: '0 2px 8px rgba(0,0,0,0.65)',
                    }}
                >
                    {tile.synopsis}
                </p>

                <div
                    className="flex items-center"
                    style={{ gap: 18, marginTop: 12 }}
                >
                    <span className="l-cta">
                        <Play size={15} fill="currentColor" />
                        Open
                    </span>
                    <span
                        className="l-meta"
                        style={{
                            color: 'rgba(232,240,252,0.55)',
                            fontSize: 12,
                            letterSpacing: '0.12em',
                            textTransform: 'uppercase',
                            fontWeight: 500,
                        }}
                    >
                        Press OK
                    </span>
                </div>
            </div>
        </button>
    );
}
