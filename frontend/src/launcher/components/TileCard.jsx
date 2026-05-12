import React from 'react';
import TileLogo from './TileLogo';

/**
 * Rail tile — brand-coloured block, not a photo card.
 *
 *   • Diagonal brand gradient (top-left deep → bottom-right vibrant)
 *   • Centered wordmark / glyph rendered by <TileLogo>
 *   • Inner top highlight + outer edge-glow for foil finish
 *   • Optional gold "VIP" foil ribbon top-right
 *   • Focus: lift, white 2 px ring, slightly amplified brand glow
 */
export default function TileCard({
    tile,
    onActivate,
    width = 296,
    height = 184,
    riseDelay = 0,
    compactLogo = false,
}) {
    if (!tile) return null;
    const g = tile.gradient || ['#0B0F1A', '#141B2C', '#2A3550'];
    return (
        <button
            data-testid={`launcher-tile-${tile.id}`}
            data-focusable="true"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            className="l-card-brand l-rise"
            style={{
                width,
                height,
                /* Stagger entrance; shimmer starts immediately. The
                   combined animation declaration lives in launcher.css
                   under `.l-card-brand.l-rise`. */
                animationDelay: `${riseDelay}ms, 0ms`,
                /* Multi-stop diagonal gradient — the `l-tile-shimmer`
                   animation in launcher.css slides the 220% × 220%
                   background, producing a slow "alive" sheen. */
                background: `
                    linear-gradient(135deg, ${g[0]} 0%, ${g[1]} 40%, ${g[2]} 70%, ${g[1]} 100%)
                `,
                ['--l-card-glow']: tile.brand || '#C6B1FF',
            }}
        >
            {/* Inner top highlight — foil reflection */}
            <span
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 'inherit',
                    pointerEvents: 'none',
                    background: `
                        linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 24%),
                        radial-gradient(ellipse 80% 60% at 50% 110%, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 60%)
                    `,
                }}
            />

            {/* Subtle vignette so the logo pops */}
            <span
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 'inherit',
                    pointerEvents: 'none',
                    background:
                        'radial-gradient(ellipse 60% 60% at 50% 55%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.32) 100%)',
                }}
            />

            {/* Logo */}
            <span
                className="absolute inset-0 flex items-center justify-center"
                style={{ padding: 18 }}
            >
                <TileLogo
                    kind={tile.logoKind}
                    brand={tile.brand}
                    compact={compactLogo}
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
                            background: 'rgba(5,7,13,0.78)',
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
