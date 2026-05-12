import React from 'react';
import TileLogo from './TileLogo';

/**
 * Apple-TV dock app icon.
 *
 *   • Square, 140 × 140, 22 px rounded corners
 *   • Solid brand-coloured fill (no photo backdrop on the icon)
 *   • Centred wordmark / glyph from <TileLogo>
 *   • Focused: lift 12 px + scale 1.18 + thick white inner frame
 *   • Optional gold VIP coin sat in the corner
 *
 * The `featured` photographic artwork lives ONLY in the hero
 * behind the dock — icons themselves stay clean.
 */
export default function TileCard({
    tile,
    onActivate,
    onFocus,
    size = 140,
    riseDelay = 0,
}) {
    if (!tile) return null;

    // Apple-TV icons use a single flat brand colour (or a tight
    // 2-stop gradient for added depth).  We let the admin portal
    // pick `tileFill` for a flat colour, OR fall back to a soft
    // gradient derived from `brand`.
    const fill =
        tile.tileFill ||
        tile.brand ||
        '#5DC8FF';

    return (
        <button
            data-testid={`launcher-tile-${tile.id}`}
            data-focusable="true"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            onFocus={() => onFocus?.(tile)}
            className="l-icon l-rise"
            style={{
                width: size,
                height: size,
                animationDelay: `${riseDelay}ms`,
                background: `radial-gradient(circle at 28% 22%, ${lighten(fill, 0.18)} 0%, ${fill} 55%, ${darken(fill, 0.20)} 100%)`,
            }}
        >
            <span
                className="absolute inset-0 flex items-center justify-center"
                style={{ padding: 14 }}
            >
                <TileLogo
                    kind={tile.logoKind}
                    brand="#FFFFFF"
                    compact
                />
            </span>

            {tile.vip && <span className="l-vip">VIP</span>}

            {tile.latestVersion &&
                tile.currentVersion &&
                tile.latestVersion !== tile.currentVersion && (
                    <span
                        style={{
                            position: 'absolute',
                            top: 8,
                            left: 8,
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            background: '#FF3D3D',
                            boxShadow:
                                '0 0 0 2px rgba(0,0,0,0.4), 0 0 8px rgba(255,61,61,0.8)',
                            animation: 'l-pulse 1500ms ease-in-out infinite',
                        }}
                    />
                )}
        </button>
    );
}

/* ───────── colour helpers ───────── */
function parseHex(h) {
    const x = h.replace('#', '');
    const full = x.length === 3 ? x.split('').map((c) => c + c).join('') : x;
    return {
        r: parseInt(full.slice(0, 2), 16),
        g: parseInt(full.slice(2, 4), 16),
        b: parseInt(full.slice(4, 6), 16),
    };
}
function toHex(r, g, b) {
    return `#${[r, g, b]
        .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
        .join('')}`;
}
function lighten(hex, amount) {
    const { r, g, b } = parseHex(hex);
    return toHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
}
function darken(hex, amount) {
    const { r, g, b } = parseHex(hex);
    return toHex(r * (1 - amount), g * (1 - amount), b * (1 - amount));
}
