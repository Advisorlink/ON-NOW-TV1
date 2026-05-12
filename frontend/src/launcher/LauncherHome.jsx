import React, { useCallback, useEffect, useMemo, useState } from 'react';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import useFullscreen from '@/hooks/useFullscreen';
import Host from '@/lib/host';
import { Maximize2, Minimize2 } from 'lucide-react';
import './launcher.css';

import LauncherSideRail from './components/LauncherSideRail';
import LauncherHero from './components/LauncherHero';
import LauncherAppRail from './components/LauncherAppRail';
import ClockStatusBar from './components/ClockStatusBar';
import NotificationToast from './components/NotificationToast';
import ApkUpdateModal from './components/ApkUpdateModal';
import { fallbackTiles, notifications as initialNotifications } from './data/mockTiles';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api/launcher`;

/**
 * OnNow Launcher — single-rail edition.
 *
 *   ┌──────────────────────────────────────────────────────────┐
 *   │  ⌂                                                       │   ← left rail
 *   │  X     ┌─ Hero billboard (static, V2-style) ───────────┐ │     (vertically
 *   │  ↻     │  FEATURED · …                                 │ │     centred)
 *   │  🎨    │  ON NOW TV V2                                 │ │
 *   │  ⚙    │  ▶ Open    ⓘ More Info    ＋ Favorite          │ │
 *   │  ⏻    └────────────────────────────────────────────────┘ │
 *   │                                                          │
 *   │        APPS                                              │
 *   │        [NOWTV] [Music] [LIVE TV] [YouTube] [Speed] →     │   ← single L↔R rail
 *   └──────────────────────────────────────────────────────────┘
 *
 *   • Hero NEVER auto-rotates.  Stays on the first `featured: true`
 *     tile until the admin saves a change.
 *   • There is NO vertical scroll.  All tiles fit in one horizontal
 *     rail that scrolls left↔right.
 *   • D-pad: hero buttons → first app tile.  Left/Right within the
 *     rail.  Up from rail → back to hero.
 */
export default function LauncherHome() {
    useSpatialFocus();
    const [tiles, setTiles] = useState(fallbackTiles);
    const [toasts, setToasts] = useState(initialNotifications);
    const [updateTile, setUpdateTile] = useState(null);

    const refetchTiles = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/tiles`, { cache: 'no-store' });
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data?.tiles) && data.tiles.length) {
                const resolved = data.tiles.map((t) => ({
                    ...t,
                    bg:
                        t.bg && t.bg.startsWith('/')
                            ? `${process.env.REACT_APP_BACKEND_URL}${t.bg}`
                            : t.bg,
                }));
                setTiles(resolved);
            }
        } catch (e) {
            // eslint-disable-next-line no-console
            console.warn('[launcher] tile refetch failed', e);
        }
    }, []);

    useEffect(() => {
        refetchTiles();
        const onVis = () => {
            if (document.visibilityState === 'visible') refetchTiles();
        };
        const onUpdate = () => refetchTiles();
        const onStorage = (e) => {
            if (e.key === 'onnow-launcher:tick') refetchTiles();
        };
        document.addEventListener('visibilitychange', onVis);
        window.addEventListener('focus', refetchTiles);
        window.addEventListener('onnow-launcher:tiles-updated', onUpdate);
        window.addEventListener('storage', onStorage);
        return () => {
            document.removeEventListener('visibilitychange', onVis);
            window.removeEventListener('focus', refetchTiles);
            window.removeEventListener('onnow-launcher:tiles-updated', onUpdate);
            window.removeEventListener('storage', onStorage);
        };
    }, [refetchTiles]);

    // Hero shows the first `featured: true` tile.  If none, falls
    // back to the first tile so the hero is never empty.
    const heroes = useMemo(() => {
        const featured = tiles.filter((t) => t.featured);
        if (featured.length > 0) {
            return featured.slice(0, 1).map((t) => ({
                ...t,
                eyebrow: t.eyebrow || 'FEATURED',
                tags: t.synopsisHighlights || [],
            }));
        }
        return tiles.slice(0, 1).map((t) => ({
            ...t,
            eyebrow: t.eyebrow || 'FEATURED',
            tags: t.synopsisHighlights || [],
        }));
    }, [tiles]);

    // Sorted tiles for the rail — exactly what `order` says.
    const railTiles = useMemo(() => {
        return [...tiles].sort(
            (a, b) => (a.order ?? 99) - (b.order ?? 99)
        );
    }, [tiles]);

    const handleActivate = useCallback((tile) => {
        if (!tile) return;
        const hasUpdate =
            tile.latestVersion &&
            tile.currentVersion &&
            tile.latestVersion !== tile.currentVersion;
        if (hasUpdate) {
            setUpdateTile(tile);
            return;
        }
        try {
            const bridge =
                (typeof window !== 'undefined' && window.OnNowLauncher) ||
                (typeof window !== 'undefined' && window.OnNowTV) ||
                null;
            if (bridge && typeof bridge.launchApp === 'function' && tile.targetPackage) {
                bridge.launchApp(tile.targetPackage);
                return;
            }
        } catch (_e) {
            /* ignore */
        }
        // eslint-disable-next-line no-console
        console.log('[launcher] activate', tile.id, tile.targetPackage);
    }, []);

    const handleFocus = useCallback(() => {
        /* hero is static — focus changes do not alter the hero */
    }, []);

    const dismissToast = useCallback(
        (id) => setToasts((list) => list.filter((t) => t.id !== id)),
        []
    );

    const [themeIdx, setThemeIdx] = useState(0);
    const handleRailAction = useCallback((action) => {
        if (action === 'theme') setThemeIdx((i) => (i + 1) % 3);
    }, []);
    const themeBg = ['#06080F', '#0A1828', '#13091F'][themeIdx % 3];

    const { isFs, toggle: toggleFs } = useFullscreen();
    const showFs = !(Host.isAndroid || Host.isOnNowTV);

    return (
        <div
            className="launcher-shell"
            data-testid="launcher-home"
            style={{ background: themeBg }}
        >
            <LauncherSideRail onAction={handleRailAction} />

            <ClockStatusBar />

            {showFs && (
                <button
                    data-testid="launcher-fullscreen"
                    onClick={toggleFs}
                    aria-label={isFs ? 'Exit fullscreen' : 'Enter fullscreen'}
                    data-focusable="true"
                    data-focus-style="quiet"
                    tabIndex={0}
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

            {/* MAIN — hero anchored to the top, single horizontal
                app rail PINNED to the bottom of the screen.  The
                empty space between is intentional — apple-TV style
                dock placement.  No vertical scroll. */}
            <main
                data-testid="launcher-main"
                className="absolute inset-0 flex flex-col justify-between overflow-hidden"
                style={{ paddingLeft: 76 }}
            >
                <div className="shrink-0">
                    <LauncherHero
                        heroes={heroes}
                        onLaunch={handleActivate}
                        onMoreInfo={handleActivate}
                    />
                </div>

                <div className="shrink-0">
                    <LauncherAppRail
                        tiles={railTiles}
                        onActivate={handleActivate}
                        onFocus={handleFocus}
                    />
                </div>
            </main>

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
