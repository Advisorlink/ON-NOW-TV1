import React from 'react';
import { Play } from 'lucide-react';

/**
 * Apple-TV-class hero.  Single beautiful cinematic image, white
 * type, breathing space.  No gradients on text, no neon glows.
 */
export default function HeroTile({ tile, onActivate, style }) {
    if (!tile) return null;
    const bg = tile.bg || tile.background;
    return (
        <button
            data-testid={`launcher-hero-${tile.id}`}
            data-focusable="true"
            data-initial-focus="true"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            className="l-hero l-fade"
            style={style}
        >
            <div
                className="l-hero-art"
                key={bg}
                style={{
                    backgroundImage: `url(${bg})`,
                    animation: 'l-bg-fade 700ms ease-out both',
                }}
                aria-hidden="true"
            />
            <div className="l-hero-scrim" aria-hidden="true" />

            <div
                className="absolute inset-x-0 bottom-0 flex flex-col"
                style={{
                    padding: '0 80px 72px',
                    gap: 18,
                    maxWidth: 1100,
                }}
            >
                <div className="flex items-center" style={{ gap: 12 }}>
                    <span
                        className="l-eyebrow"
                        style={{ color: 'rgba(255,255,255,0.68)' }}
                    >
                        {tile.eyebrow || 'Featured'}
                    </span>
                    {tile.vip && (
                        <span
                            style={{
                                padding: '3px 9px',
                                borderRadius: 5,
                                fontSize: 9,
                                letterSpacing: '0.30em',
                                fontWeight: 800,
                                color: '#1A0F00',
                                background:
                                    'linear-gradient(135deg, #FFE38A 0%, #F5C047 35%, #D69826 55%, #F5C047 75%, #FFE38A 100%)',
                            }}
                        >
                            VIP
                        </span>
                    )}
                </div>

                <h1
                    className="l-display"
                    style={{
                        fontSize: 'clamp(72px, 6.8vw, 112px)',
                        maxWidth: '14ch',
                        color: '#FFFFFF',
                        textShadow: '0 4px 24px rgba(0,0,0,0.55)',
                    }}
                >
                    {tile.title}
                </h1>

                <p
                    className="l-subtitle"
                    style={{
                        fontSize: 19,
                        color: 'rgba(255, 255, 255, 0.86)',
                        maxWidth: 640,
                        textShadow: '0 2px 10px rgba(0,0,0,0.6)',
                    }}
                >
                    {tile.synopsis}
                </p>

                <div
                    className="flex items-center"
                    style={{ gap: 22, marginTop: 14 }}
                >
                    <span className="l-cta">
                        <Play size={15} fill="currentColor" />
                        {tile.cta || 'Open'}
                    </span>
                    <span
                        className="l-meta"
                        style={{
                            color: 'rgba(255,255,255,0.5)',
                            fontSize: 12,
                            letterSpacing: '0.06em',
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
