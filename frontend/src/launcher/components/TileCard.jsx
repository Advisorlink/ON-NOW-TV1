import React from 'react';
import TileLogo from './TileLogo';

/**
 * Apple-TV-class tile.
 *
 * Anatomy (bottom → top):
 *   1. real photographic backdrop (the same `bg` the hero uses)
 *   2. soft brand tint (mix-blend: soft-light, opacity 0.55) so a
 *      pink Music tile still reads as pink without losing the art
 *   3. dark bottom scrim for readability
 *   4. centred wordmark + (optional) gold VIP ribbon
 *   5. focused state lifts + draws a 3 px inner white frame,
 *      no neon halo
 *
 * Tiles are LANDSCAPE 16:10, roughly 320 × 200 px in the rail —
 * matches the proportions of Apple's content tiles.
 */
export default function TileCard({
    tile,
    onActivate,
    width = 320,
    height = 200,
    riseDelay = 0,
}) {
    if (!tile) return null;
    const brand = tile.brand || '#7C8CFF';
    const bg = tile.bg || tile.background;
    return (
        <button
            data-testid={`launcher-tile-${tile.id}`}
            data-focusable="true"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            className="l-tile l-rise"
            style={{
                width,
                height,
                animationDelay: `${riseDelay}ms`,
            }}
        >
            <div
                className="l-tile-art"
                style={{ backgroundImage: `url(${bg})` }}
                aria-hidden="true"
            />
            {/* Brand tint */}
            <div
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    inset: 0,
                    background: `linear-gradient(135deg, ${brand}40 0%, transparent 60%, ${brand}20 100%)`,
                    mixBlendMode: 'soft-light',
                }}
            />
            <div className="l-tile-scrim" aria-hidden="true" />

            {/* Centred wordmark */}
            <span
                className="absolute inset-0 flex items-center justify-center"
                style={{ padding: 20 }}
            >
                <TileLogo
                    kind={tile.logoKind}
                    brand={tile.brand}
                    compact
                />
            </span>

            {/* VIP foil ribbon */}
            {tile.vip && <VipRibbon />}

            {/* Update pill */}
            {tile.latestVersion &&
                tile.currentVersion &&
                tile.latestVersion !== tile.currentVersion && (
                    <span
                        style={{
                            position: 'absolute',
                            top: 12,
                            left: 12,
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: 'rgba(0,0,0,0.65)',
                            border: '1px solid rgba(255,255,255,0.22)',
                            fontSize: 9,
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            fontWeight: 700,
                            color: '#fff',
                            backdropFilter: 'blur(6px)',
                            WebkitBackdropFilter: 'blur(6px)',
                        }}
                    >
                        Update
                    </span>
                )}
        </button>
    );
}

function VipRibbon() {
    return (
        <span
            aria-hidden="true"
            style={{
                position: 'absolute',
                top: 0,
                right: 0,
                width: 78,
                height: 78,
                overflow: 'hidden',
                pointerEvents: 'none',
            }}
        >
            <span
                style={{
                    position: 'absolute',
                    top: 14,
                    right: -28,
                    transform: 'rotate(45deg)',
                    width: 120,
                    padding: '5px 0',
                    textAlign: 'center',
                    fontSize: 10,
                    fontWeight: 800,
                    letterSpacing: '0.32em',
                    color: '#1A0F00',
                    background:
                        'linear-gradient(135deg, #FFE38A 0%, #F5C047 35%, #D69826 55%, #F5C047 75%, #FFE38A 100%)',
                    boxShadow:
                        '0 6px 14px -4px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.35) inset',
                }}
            >
                VIP
            </span>
        </span>
    );
}
