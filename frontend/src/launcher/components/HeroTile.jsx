import React from 'react';
import { Play, Sparkles } from 'lucide-react';

/**
 * Cinematic hero — vibrant base (v0.4) + reference-style polish (v0.6).
 *
 *   • Full-bleed photo backdrop with strong left-side blackout
 *   • Eyebrow + optional gold VIP chip
 *   • BIG title with brand-accent drop-shadow + kinetic entrance
 *   • Accent underline beneath the title (tinted to the focused tile)
 *   • Body copy with keyword highlights in the accent colour
 *   • White CTA pill + "Press OK" hint
 */
export default function HeroTile({ tile, onActivate, style }) {
    if (!tile) return null;
    const accent = tile.ctaAccent || tile.brand || '#C6B1FF';
    const bg = tile.bg || tile.background;
    const highlights = tile.synopsisHighlights || [];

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
                    padding: '0 64px 60px',
                    gap: 18,
                    maxWidth: 1020,
                }}
            >
                <div className="flex items-center" style={{ gap: 12 }}>
                    <Sparkles size={14} strokeWidth={2} color={accent} />
                    <span className="l-eyebrow" style={{ color: accent }}>
                        {tile.eyebrow || 'Featured'}
                    </span>
                    {tile.vip && (
                        <span
                            style={{
                                marginLeft: 4,
                                padding: '3px 9px',
                                borderRadius: 5,
                                fontSize: 9,
                                letterSpacing: '0.30em',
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

                {/* Title + accent underline */}
                <div>
                    <h1
                        className="l-display l-hero-text"
                        style={{
                            fontSize: 'clamp(64px, 6.2vw, 104px)',
                            maxWidth: '14ch',
                            color: '#FFFFFF',
                            filter:
                                'drop-shadow(0 8px 28px rgba(0,0,0,0.65)) drop-shadow(0 0 28px ' +
                                accent +
                                '40)',
                            marginBottom: 14,
                        }}
                    >
                        {tile.title}
                    </h1>
                    <span
                        aria-hidden="true"
                        style={{
                            display: 'block',
                            height: 4,
                            width: 220,
                            borderRadius: 999,
                            background: accent,
                            boxShadow: `0 0 18px ${accent}80`,
                        }}
                    />
                </div>

                <p
                    className="l-subtitle"
                    style={{
                        fontSize: 18,
                        color: 'rgba(255, 255, 255, 0.88)',
                        maxWidth: 620,
                        textShadow: '0 2px 10px rgba(0,0,0,0.65)',
                    }}
                >
                    {renderHighlighted(tile.synopsis, highlights, accent)}
                </p>

                <div
                    className="flex items-center"
                    style={{ gap: 22, marginTop: 12 }}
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
                            letterSpacing: '0.10em',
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

/**
 * Wrap each occurrence of a `highlights[]` keyword in the body
 * text with a bold accent-coloured span — matches the
 * "UNLOCKED / FREE / movies / live channels" treatment from the
 * reference design.
 */
function renderHighlighted(text, highlights, accent) {
    if (!text) return null;
    if (!highlights || !highlights.length) return text;
    const sorted = [...highlights].sort((a, b) => b.length - a.length);
    const escaped = sorted.map((s) =>
        s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    );
    const re = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = text.split(re);
    return parts.map((part, i) => {
        const isHl = highlights.some(
            (h) => h.toLowerCase() === part.toLowerCase()
        );
        if (!isHl) return <React.Fragment key={i}>{part}</React.Fragment>;
        return (
            <strong
                key={i}
                style={{
                    color: accent,
                    fontWeight: 700,
                    letterSpacing: '0.01em',
                }}
            >
                {part}
            </strong>
        );
    });
}
