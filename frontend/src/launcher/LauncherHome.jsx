import React, { useCallback, useEffect, useMemo, useState } from 'react';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import useFullscreen from '@/hooks/useFullscreen';
import Host from '@/lib/host';
import { Maximize2, Minimize2 } from 'lucide-react';
import './launcher.css';

import LauncherSideRail from './components/LauncherSideRail';
import LauncherHero from './components/LauncherHero';
import LauncherShelf from './components/LauncherShelf';
import ClockStatusBar from './components/ClockStatusBar';
import NotificationToast from './components/NotificationToast';
import ApkUpdateModal from './components/ApkUpdateModal';
import { fallbackTiles, notifications as initialNotifications } from './data/mockTiles';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api/launcher`;

/**
 * OnNow Launcher — V2-aligned layout.
 *
 *   ┌──────────────────────────────────────────────────────────┐
 *   │  ⌂                                                       │   ← side rail
 *   │  X     ┌─ Hero billboard (carousel, V2-style) ────────┐  │     (vertically
 *   │  ↻     │  FEATURED · STREAMING                        │  │     centred)
 *   │  🎨    │  ON NOW                                      │  │
 *   │  ⚙    │  TV V2                                       │  │
 *   │  ⏻    │  ▶ Open   ⓘ More Info   ＋ Favorite          │  │
 *   │        └─────────────────────────────────────────────┘  │
 *   │        Streaming      [tile][tile][tile][tile] ─→        │   ← V2 shelf
 *   │        Live TV        [tile][tile][tile][tile] ─→        │
 *   │        Tools          [tile][tile][tile][tile] ─→        │
 *   └──────────────────────────────────────────────────────────┘
 *
 * Tiles are grouped into shelves via their `row` field (defaults
 * to "Apps").  `featured: true` tiles flow into the hero carousel.
 */
export default function LauncherHome() {
    useSpatialFocus();
    const [tiles, setTiles] = useState(fallbackTiles);
    const [toasts, setToasts] = useState(initialNotifications);
    const [updateTile, setUpdateTile] = useState(null);

    // -------- fetch tiles from backend (with live refresh) --------
    //
    // The admin portal lives at /admin/launcher.  Edits there
    // update MongoDB but the launcher itself was caching the
    // first fetch forever — user kept asking "why doesn't my
    // change show up?".  We now refetch:
    //   • on mount
    //   • every 8 seconds while the tab is visible
    //   • whenever the tab regains visibility (alt-tab back)
    //   • whenever any window in the same browser broadcasts
    //     `onnow-launcher:tiles-updated` (admin emits this on save)
    const refetchTiles = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/tiles`, {
                cache: 'no-store',
            });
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

        // Edits should ONLY appear when explicitly saved.  We
        // refetch on:
        //   • mount
        //   • the launcher tab regaining visibility (alt-tab back)
        //   • a same-window CustomEvent from the admin portal
        //   • a cross-tab `storage` event (admin in another tab)
        // No polling — that's what made the user feel like the
        // launcher was "cycling" on its own.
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

    // -------- group into shelves + heroes --------
    //
    // • If the tile has `featured: true` → into hero carousel.
    //   (We default the first 3 tiles to featured when no tile is
    //   explicitly marked, so the hero never starts empty.)
    // • Otherwise stick it on its `row` (or "Apps" fallback).
    const { heroes, shelves } = useMemo(() => {
        const flagged = tiles.filter((t) => t.featured);
        const featured = flagged.length > 0 ? flagged : tiles.slice(0, 3);
        const heroSet = new Set(featured.map((t) => t.id));

        const rowMap = new Map();
        for (const t of tiles) {
            const row = (t.row || 'Apps').trim() || 'Apps';
            if (!rowMap.has(row)) rowMap.set(row, []);
            rowMap.get(row).push(t);
        }

        const shelfList = [];
        for (const [row, items] of rowMap.entries()) {
            // Featured tiles still appear on their shelf too — that
            // way the user can launch them from the row even while
            // they're cycling through the hero.
            shelfList.push({
                id: row.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                title: row,
                eyebrow: 'FOR YOU',
                tiles: items,
            });
        }

        return {
            heroes: featured.map((t) => ({
                ...t,
                eyebrow:
                    t.eyebrow || (t.row ? `FEATURED · ${t.row.toUpperCase()}` : 'FEATURED'),
                tags: t.synopsisHighlights || [],
            })),
            shelves: shelfList,
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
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
        // Try native bridge → launch by package name.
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
            /* fall through */
        }
        // eslint-disable-next-line no-console
        console.log('[launcher] activate', tile.id, tile.targetPackage);
    }, []);

    const handleFocus = useCallback(() => {
        // Hero carousel is on auto-rotate; tile focus no longer
        // controls hero backdrop (that would fight the rotation).
    }, []);

    const dismissToast = useCallback(
        (id) => setToasts((list) => list.filter((t) => t.id !== id)),
        []
    );

    // -------- rail actions --------
    const [themeIdx, setThemeIdx] = useState(0);
    const handleRailAction = useCallback(
        (action) => {
            if (action === 'theme') {
                setThemeIdx((i) => (i + 1) % 3);
            }
        },
        []
    );

    // Theme variants — small palette swing, keeps the same V2
    // visual language but lets the user change the background tint.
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

            {/* MAIN — hero locked at the top, shelves scroll under it */}
            <main
                data-testid="launcher-main"
                className="absolute inset-0 flex flex-col"
                style={{ paddingLeft: 76 }}
            >
                <div className="shrink-0">
                    <LauncherHero
                        heroes={heroes}
                        onLaunch={handleActivate}
                        onMoreInfo={handleActivate}
                    />
                </div>

                <div
                    data-testid="launcher-shelves-region"
                    className="flex-1 overflow-y-auto"
                    style={{ paddingTop: 26 }}
                >
                    {shelves.map((shelf) => (
                        <LauncherShelf
                            key={shelf.id}
                            shelf={shelf}
                            onActivate={handleActivate}
                            onFocus={handleFocus}
                        />
                    ))}

                    <footer
                        className="flex items-center justify-between"
                        style={{
                            paddingLeft: 'clamp(120px, 8vw, 160px)',
                            paddingRight: 'clamp(40px, 4.2vw, 80px)',
                            paddingTop: 'clamp(20px, 2vw, 32px)',
                            paddingBottom: 'clamp(24px, 2.5vw, 40px)',
                        }}
                    >
                        <div
                            className="vesper-mono"
                            style={{
                                fontSize: 11,
                                color: 'var(--vesper-text-3)',
                                letterSpacing: '0.22em',
                                textTransform: 'uppercase',
                            }}
                        >
                            ONNOW LAUNCHER · v1.0
                        </div>
                        <div
                            className="vesper-mono"
                            style={{
                                color: 'var(--vesper-text-3)',
                                fontSize: 11,
                                letterSpacing: '0.22em',
                                textTransform: 'uppercase',
                            }}
                        >
                            {tiles.length} app{tiles.length === 1 ? '' : 's'} configured
                        </div>
                    </footer>
                </div>
            </main>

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
