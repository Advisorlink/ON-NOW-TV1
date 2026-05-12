import React, { useState, useCallback, useEffect, useMemo } from 'react';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import useFullscreen from '@/hooks/useFullscreen';
import Host from '@/lib/host';
import { Maximize2, Minimize2 } from 'lucide-react';
import './launcher.css';
import HeroBackdrop from './components/HeroTile';
import TileCard from './components/TileCard';
import ClockStatusBar from './components/ClockStatusBar';
import NotificationToast from './components/NotificationToast';
import ApkUpdateModal from './components/ApkUpdateModal';
import { fallbackTiles, notifications as initialNotifications } from './data/mockTiles';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api/launcher`;

/**
 * Apple-TV dock launcher.
 *
 *   ╔═══════════════════════════════════════════════════╗
 *   ║                                       ┌─────────┐ ║
 *   ║  ON NOW                               │ 9:41 AM │ ║
 *   ║  TV V2                                └─────────┘ ║
 *   ║                                                   ║
 *   ║               (full-bleed artwork)                ║
 *   ║                                                   ║
 *   ║                                                   ║
 *   ║      ╔══╗ ╔══╗ ╔══╗ ╔══╗ ╔══╗ ╔══╗              ║
 *   ║      ║TV║ ║♪ ║ ║● ║ ║▶ ║ ║ ⚙║ ║Sp║              ║
 *   ║      ╚══╝ ╚══╝ ╚══╝ ╚══╝ ╚══╝ ╚══╝              ║
 *   ╚═══════════════════════════════════════════════════╝
 *
 * Backdrop swaps when the user moves focus across the dock.
 */
export default function LauncherHome() {
    useSpatialFocus();

    const [tiles, setTiles] = useState(fallbackTiles);
    const [featuredId, setFeaturedId] = useState(fallbackTiles[0].id);
    const [updateTile, setUpdateTile] = useState(null);
    const [toasts, setToasts] = useState(initialNotifications);
    // 'solid'  — blue shelf (image #2 reference)
    // 'glass'  — frosted shelf (image #1 reference)
    const [shelfStyle, setShelfStyle] = useState('solid');
    const [shelfColor, setShelfColor] = useState('#0E3380');

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch(`${API_BASE}/settings`, { cache: 'no-store' });
                if (!res.ok) return;
                const data = await res.json();
                if (cancelled) return;
                if (data?.shelfStyle) setShelfStyle(data.shelfStyle);
                if (data?.shelfColor) setShelfColor(data.shelfColor);
            } catch (_e) {
                /* keep defaults */
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch(`${API_BASE}/tiles`, { cache: 'no-store' });
                if (!res.ok) throw new Error(`status ${res.status}`);
                const data = await res.json();
                if (cancelled) return;
                if (Array.isArray(data?.tiles) && data.tiles.length) {
                    const resolved = data.tiles.map((t) => ({
                        ...t,
                        bg:
                            t.bg && t.bg.startsWith('/')
                                ? `${process.env.REACT_APP_BACKEND_URL}${t.bg}`
                                : t.bg,
                    }));
                    setTiles(resolved);
                    setFeaturedId(resolved[0].id);
                }
            } catch (e) {
                // eslint-disable-next-line no-console
                console.warn('[launcher] tile fetch failed, using fallback', e);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const featured = useMemo(
        () => tiles.find((t) => t.id === featuredId) || tiles[0],
        [tiles, featuredId]
    );

    const handleActivate = useCallback((tile) => {
        if (!tile) return;
        if (
            tile.latestVersion &&
            tile.currentVersion &&
            tile.latestVersion !== tile.currentVersion
        ) {
            setUpdateTile(tile);
            return;
        }
        // eslint-disable-next-line no-console
        console.log('[launcher] activate', tile.id, tile.targetPackage);
    }, []);

    const handleTileFocus = useCallback((tile) => {
        if (tile?.id) setFeaturedId(tile.id);
    }, []);

    const dismissToast = useCallback((id) => {
        setToasts((list) => list.filter((t) => t.id !== id));
    }, []);

    const { isFs, toggle: toggleFs } = useFullscreen();
    const showFs = !(Host.isAndroid || Host.isOnNowTV);

    return (
        <div className="launcher-shell" data-testid="launcher-home">
            <HeroBackdrop tile={featured} />

            <ClockStatusBar />

            {showFs && (
                <button
                    data-testid="launcher-fullscreen"
                    onClick={toggleFs}
                    aria-label={isFs ? 'Exit fullscreen' : 'Enter fullscreen'}
                    className="l-focus-ring"
                    style={{
                        position: 'absolute',
                        top: 36,
                        right: 168,
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: 'rgba(255,255,255,0.10)',
                        border: '1px solid rgba(255,255,255,0.18)',
                        backdropFilter: 'blur(18px)',
                        WebkitBackdropFilter: 'blur(18px)',
                        color: '#FFFFFF',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        zIndex: 10,
                    }}
                >
                    {isFs ? (
                        <Minimize2 size={16} strokeWidth={1.8} />
                    ) : (
                        <Maximize2 size={16} strokeWidth={1.8} />
                    )}
                </button>
            )}

            {/* ===== BOTTOM SHELF + DOCK ===== */}
            <section
                className={`l-shelf ${shelfStyle === 'glass' ? 'l-shelf-glass' : 'l-shelf-solid'}`}
                data-testid="launcher-shelf"
                style={
                    shelfStyle === 'solid'
                        ? {
                              background: `linear-gradient(180deg, ${lighten(shelfColor, 0.18)} 0%, ${shelfColor} 60%, ${darken(shelfColor, 0.20)} 100%)`,
                          }
                        : undefined
                }
            >
                <div className="l-dock-inner" data-testid="launcher-dock">
                    {tiles.map((t, i) => (
                        <TileCard
                            key={t.id}
                            tile={t}
                            onActivate={handleActivate}
                            onFocus={handleTileFocus}
                            width={188}
                            height={116}
                            riseDelay={120 + i * 70}
                        />
                    ))}
                </div>
            </section>

            {/* OVERLAYS */}
            {toasts.map((n) => (
                <NotificationToast
                    key={n.id}
                    notification={n}
                    onDismiss={dismissToast}
                />
            ))}

            {updateTile && (
                <ApkUpdateModal
                    tile={updateTile}
                    onInstall={(t) => {
                        // eslint-disable-next-line no-console
                        console.log('[launcher] install', t.id);
                        setUpdateTile(null);
                    }}
                    onLater={() => setUpdateTile(null)}
                />
            )}
        </div>
    );
}

/* ───────── colour helpers (small, local copy) ───────── */
function parseHex(h) {
    const x = String(h || '#0E3380').replace('#', '');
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
