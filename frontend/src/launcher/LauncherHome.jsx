import React, { useState, useCallback, useEffect, useMemo } from 'react';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import useFullscreen from '@/hooks/useFullscreen';
import Host from '@/lib/host';
import { Maximize2, Minimize2 } from 'lucide-react';
import './launcher.css';
import HeroTile from './components/HeroTile';
import TileCard from './components/TileCard';
import ClockStatusBar from './components/ClockStatusBar';
import NotificationToast from './components/NotificationToast';
import ApkUpdateModal from './components/ApkUpdateModal';
import SideNav from './components/SideNav';
import { fallbackTiles, notifications as initialNotifications } from './data/mockTiles';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api/launcher`;

/**
 * OnNow Launcher home (v0.5 restored) — Apple-TV class.
 * Tiles are fetched from /api/launcher/tiles and editable from the
 * admin portal at /admin/launcher.  If the API is unreachable the
 * shipped fallbackTiles array is used so the preview never breaks.
 */
export default function LauncherHome() {
    useSpatialFocus();

    const [tiles, setTiles] = useState(fallbackTiles);
    const [featuredId, setFeaturedId] = useState(fallbackTiles[0].id);
    const [updateTile, setUpdateTile] = useState(null);
    const [toasts, setToasts] = useState(initialNotifications);

    // Fetch latest tile config — used by the admin portal to push
    // background / text changes without a redeploy.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch(`${API_BASE}/tiles`, { cache: 'no-store' });
                if (!res.ok) throw new Error(`status ${res.status}`);
                const data = await res.json();
                if (cancelled) return;
                if (Array.isArray(data?.tiles) && data.tiles.length) {
                    // Resolve relative `/api/launcher/asset/...` URLs
                    // to absolute against the backend host so the
                    // images load both in the preview and on the
                    // Android wrapper.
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

    useEffect(() => {
        const onFocus = (e) => {
            const el = e.target;
            if (!el || !el.matches?.('[data-testid^="launcher-tile-"]')) return;
            const id = el.getAttribute('data-testid').replace('launcher-tile-', '');
            const t = tiles.find((x) => x.id === id);
            if (t) setFeaturedId(t.id);
        };
        document.addEventListener('focusin', onFocus);
        return () => document.removeEventListener('focusin', onFocus);
    }, [tiles]);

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

    const dismissToast = useCallback((id) => {
        setToasts((list) => list.filter((t) => t.id !== id));
    }, []);

    const { isFs, toggle: toggleFs } = useFullscreen();
    const showFs = !(Host.isAndroid || Host.isOnNowTV);

    return (
        <div className="launcher-shell" data-testid="launcher-home">
            <SideNav active="home" />

            {/* TOP CHROME — clock + fullscreen */}
            <header
                className="flex items-center l-fade"
                style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    padding: '28px 36px 0',
                    gap: 20,
                    zIndex: 6,
                }}
            >
                <ClockStatusBar />
                {showFs && (
                    <button
                        data-testid="launcher-fullscreen"
                        onClick={toggleFs}
                        aria-label={isFs ? 'Exit fullscreen' : 'Enter fullscreen'}
                        className="l-focus-ring"
                        style={{
                            width: 44,
                            height: 44,
                            borderRadius: 12,
                            background: 'rgba(11,15,26,0.65)',
                            border: '1px solid rgba(255,255,255,0.14)',
                            color: '#FFFFFF',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            marginTop: 6,
                        }}
                    >
                        {isFs ? (
                            <Minimize2 size={18} strokeWidth={1.7} />
                        ) : (
                            <Maximize2 size={18} strokeWidth={1.7} />
                        )}
                    </button>
                )}
            </header>

            <HeroTile
                key={featured?.id}
                tile={featured}
                onActivate={handleActivate}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 78,
                    right: 0,
                    height: 'calc(100dvh - 304px)',
                }}
            />

            <section
                style={{
                    position: 'absolute',
                    left: 78,
                    right: 0,
                    bottom: 0,
                    paddingBottom: 32,
                    background:
                        'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.85) 28%, var(--l-bg-0) 60%)',
                }}
            >
                <div
                    className="flex items-baseline justify-between l-fade"
                    style={{ padding: '12px 56px 4px' }}
                >
                    <h2
                        className="l-title"
                        style={{
                            fontSize: 22,
                            color: 'var(--l-fg-0)',
                            fontWeight: 700,
                            letterSpacing: '-0.025em',
                        }}
                    >
                        Apps
                    </h2>
                </div>

                <div className="l-rail" data-testid="launcher-rail">
                    {tiles.map((t, i) => (
                        <TileCard
                            key={t.id}
                            tile={t}
                            onActivate={handleActivate}
                            width={320}
                            height={200}
                            riseDelay={60 + i * 50}
                        />
                    ))}
                </div>
            </section>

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
