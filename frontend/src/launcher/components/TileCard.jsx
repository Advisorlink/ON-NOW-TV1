import React from 'react';
import TileLogo from './TileLogo';

/**
 * Vibrant rail tile — diagonal brand gradient with an animated
 * slow shimmer and a centred wordmark.  Focus state amplifies
 * the brand-coloured halo.  Optional gold foil VIP ribbon.
 *
 * Supports BOTH shapes from the admin portal:
 *   • `gradient: [deep, mid, bright]`  — explicit 3-stop ramp
 *   • single `brand: '#hex'`           — auto-derives a ramp
 */
export default function TileCard({
    tile,
    onActivate,
    width = 296,
    height = 184,
    riseDelay = 0,
}) {
    if (!tile) return null;
    const ramp = resolveRamp(tile);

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
                animationDelay: `${riseDelay}ms, 0ms`,
                background: `
                    linear-gradient(135deg, ${ramp[0]} 0%, ${ramp[1]} 40%, ${ramp[2]} 70%, ${ramp[1]} 100%)
                `,
                ['--l-card-glow']: tile.brand || '#C6B1FF',
            }}
        >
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

            <span
                className="absolute inset-0 flex items-center justify-center"
                style={{ padding: 18 }}
            >
                <TileLogo
                    kind={tile.logoKind}
                    brand={tile.brand}
                    compact
                />
            </span>

            {tile.vip && <VipRibbon />}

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
                            color: '#FFFFFF',
                        }}
                    >
                        Update
                    </span>
                )}
        </button>
    );
}

/**
 * Resolve a 3-stop gradient ramp from either an explicit
 * `gradient` array on the tile, or by deriving deep / mid / bright
 * stops from the single `brand` colour.  Keeps the admin portal
 * UX simple — they only have to pick ONE colour per tile.
 */
function resolveRamp(tile) {
    if (Array.isArray(tile.gradient) && tile.gradient.length >= 3) {
        return tile.gradient.slice(0, 3);
    }
    const brand = tile.brand || '#5DC8FF';
    const { r, g, b } = parseHex(brand);
    const deep = rgb(Math.round(r * 0.18), Math.round(g * 0.18), Math.round(b * 0.18));
    const mid = rgb(Math.round(r * 0.55), Math.round(g * 0.55), Math.round(b * 0.55));
    return [deep, mid, brand];
}
function parseHex(h) {
    const x = h.replace('#', '');
    const full = x.length === 3 ? x.split('').map((c) => c + c).join('') : x;
    return {
        r: parseInt(full.slice(0, 2), 16),
        g: parseInt(full.slice(2, 4), 16),
        b: parseInt(full.slice(4, 6), 16),
    };
}
function rgb(r, g, b) {
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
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
