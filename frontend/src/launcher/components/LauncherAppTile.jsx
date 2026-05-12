import React from 'react';
import { Play } from 'lucide-react';
import TileLogo from './TileLogo';

/**
 * V2-style rectangular app tile.
 *
 *  Mirrors V2's "Continue watching" tile:
 *    • 16:9 aspect, clamp(280px, 22vw, 380px) wide
 *    • brand-coloured fill (no photo backdrop inside the tile)
 *    • centred wordmark glyph from <TileLogo>
 *    • bottom-left play badge + title label
 *    • focused: V2 "pill" scale + neon ring
 */
const LauncherAppTile = React.memo(function LauncherAppTile({
    tile,
    onActivate,
    onFocus,
}) {
    if (!tile) return null;
    const fill = tile.tileFill || tile.brand || '#0B1322';
    const hasUpdate =
        tile.latestVersion &&
        tile.currentVersion &&
        tile.latestVersion !== tile.currentVersion;

    return (
        <button
            data-testid={`launcher-app-tile-${tile.id}`}
            data-focusable="true"
            data-focus-style="tile"
            tabIndex={0}
            onClick={() => onActivate?.(tile)}
            onFocus={() => onFocus?.(tile)}
            className="group relative shrink-0 overflow-hidden text-left"
            style={{
                width: 'clamp(260px, 21vw, 360px)',
                aspectRatio: '16 / 9',
                borderRadius: 18,
                background: `radial-gradient(circle at 28% 22%, ${lighten(fill, 0.20)} 0%, ${fill} 55%, ${darken(fill, 0.22)} 100%)`,
                border: '1px solid rgba(255,255,255,0.06)',
            }}
        >
            {/* Glyph (wordmark / icon) — centred */}
            <span
                className="absolute inset-0 flex items-center justify-center"
                style={{ padding: 18 }}
            >
                <TileLogo kind={tile.logoKind} brand="#FFFFFF" compact />
            </span>

            {/* Bottom dark gradient for legibility */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background:
                        'linear-gradient(180deg, rgba(0,0,0,0) 38%, rgba(0,0,0,0.78) 100%)',
                }}
            />

            {/* Play badge bottom-left */}
            <div
                className="absolute"
                style={{
                    left: 14,
                    bottom: 18,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    background: 'rgba(11,19,34,0.7)',
                    border: '1px solid rgba(255,255,255,0.20)',
                    backdropFilter: 'blur(8px)',
                }}
            >
                <Play size={12} fill="#fff" color="#fff" style={{ marginLeft: 2 }} />
            </div>

            {/* Title label */}
            <div
                className="absolute"
                style={{
                    left: 56,
                    right: 14,
                    bottom: 22,
                }}
            >
                <div
                    style={{
                        fontSize: 'clamp(13px, 0.95vw, 16px)',
                        fontWeight: 700,
                        color: '#fff',
                        textShadow: '0 1px 4px rgba(0,0,0,0.55)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        letterSpacing: '-0.01em',
                    }}
                >
                    {tile.title}
                </div>
            </div>

            {tile.vip && (
                <span
                    className="l-vip"
                    style={{ top: 10, right: 10, position: 'absolute' }}
                >
                    VIP
                </span>
            )}

            {hasUpdate && (
                <span
                    style={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        width: 10,
                        height: 10,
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
});

export default LauncherAppTile;

/* ───────── colour helpers ───────── */
function parseHex(h) {
    const x = String(h || '#0B1322').replace('#', '');
    const full = x.length === 3 ? x.split('').map((c) => c + c).join('') : x;
    return {
        r: parseInt(full.slice(0, 2), 16) || 0,
        g: parseInt(full.slice(2, 4), 16) || 0,
        b: parseInt(full.slice(4, 6), 16) || 0,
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
