import React from 'react';
import { Play, Sparkles } from 'lucide-react';

/**
 * Featured hero — Apple-TV / Google-TV style, refined.
 *
 *   • Cinematic full-bleed art (cross-fades when featured tile changes)
 *   • Eyebrow line in the tile's accent colour
 *   • Big title with a subtle white→accent gradient (no flat purple)
 *   • Two-line synopsis, max 60 ch
 *   • CTA pill tinted with the tile's accent + soft glow
 */
export default function HeroTile({ tile, onActivate, style }) {
    if (!tile) return null;
    const accent = tile.ctaAccent || tile.brand || '#B6C2FF';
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
            {/* Cross-fading backdrop */}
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
                    padding: '0 64px 60px',
                    gap: 18,
                    maxWidth: 920,
                }}
            >
                <div className="flex items-center" style={{ gap: 10 }}>
                    <Sparkles size={14} strokeWidth={2} color={accent} />
                    <span
                        className="l-eyebrow"
                        style={{ color: accent }}
                    >
                        {tile.eyebrow || 'Featured'}
                    </span>
                    {tile.vip && (
                        <span
                            style={{
                                marginLeft: 6,
                                padding: '3px 9px',
                                borderRadius: 6,
                                fontSize: 9,
                                letterSpacing: '0.28em',
                                fontWeight: 800,
                                color: '#1A0F00',
                                background:
                                    'linear-gradient(135deg, #FFE38A 0%, #F5C047 35%, #D69826 55%, #F5C047 75%, #FFE38A 100%)',
                                boxShadow:
                                    '0 0 18px -4px rgba(245,192,71,0.55), 0 0 0 1px rgba(255,255,255,0.4) inset',
                            }}
                        >
                            VIP
                        </span>
                    )}
                </div>

                <h1
                    className="l-display l-hero-text"
                    style={{
                        fontSize: 'clamp(64px, 6.2vw, 104px)',
                        maxWidth: '14ch',
                        background: `linear-gradient(180deg, #ffffff 0%, #ffffff 50%, ${accent} 100%)`,
                        WebkitBackgroundClip: 'text',
                        backgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter:
                            'drop-shadow(0 8px 28px rgba(0,0,0,0.7)) drop-shadow(0 0 32px ' +
                            accent +
                            '40)',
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
                        textShadow: '0 2px 8px rgba(0,0,0,0.7)',
                    }}
                >
                    {tile.synopsis}
                </p>

                <div
                    className="flex items-center"
                    style={{ gap: 18, marginTop: 12 }}
                >
                    <span
                        className="l-cta"
                        style={{
                            background: `linear-gradient(135deg, ${accent} 0%, color-mix(in srgb, ${accent} 70%, white) 100%)`,
                            color: '#05070D',
                            boxShadow: `0 14px 38px -12px ${accent}80, 0 0 0 1px rgba(255,255,255,0.15) inset`,
                        }}
                    >
                        <Play size={15} fill="currentColor" />
                        {tile.cta || 'Open'}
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
