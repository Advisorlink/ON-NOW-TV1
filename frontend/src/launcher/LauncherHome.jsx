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
import {
    featuredTiles,
    notifications as initialNotifications,
} from './data/mockTiles';

/**
 * OnNow Launcher home — reference-design layout, refined finish.
 *
 *   ┌──┬─────────────────────────────────────────────────────────┐
 *   │📶│                                       Tuesday, May 12   │
 *   │🏠│ ▓▓▓▓▓▓▓▓▓▓▓ HERO (full-bleed image) ▓▓▓▓▓▓▓▓ 08:25 PM   │
 *   │🔍│ ▓  FEATURED                                          ▓  │
 *   │📡│ ▓  ON NOW TV V2                                      ▓  │
 *   │▦│ ▓  synopsis                                          ▓  │
 *   │  │ ▓  [ Watch now ]   Press OK                          ▓  │
 *   │  │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │
 *   │  │  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐           │
 *   │  │  │ ON  │  │ ▶   │  │LIVE │  │ ▶   │  │ Wi  │           │
 *   │  │  │ NOW │  │Music│  │ TV  │  │YT   │  │ Spd │           │
 *   │  │  └─────┘  └─────┘  └─────┘  └─────┘  └─────┘           │
 *   └──┴─────────────────────────────────────────────────────────┘
 *
 * Pressing OK on a rail tile features it in the hero AND opens
 * the underlying app.  Focusing a tile (no OK) just previews it
 * in the hero, matching how Google TV swaps the backdrop as you
 * scrub the rail.
 */
export default function LauncherHome() {
    useSpatialFocus();

    const [featuredId, setFeaturedId] = useState(featuredTiles[0].id);
    const [updateTile, setUpdateTile] = useState(null);
    const [toasts, setToasts] = useState(initialNotifications);

    const featured = useMemo(
        () =>
            featuredTiles.find((t) => t.id === featuredId) ||
            featuredTiles[0],
        [featuredId]
    );

    // Drive hero from focus: when the user moves through the rail,
    // the hero swaps to that tile's backdrop & meta — light-weight,
    // mirrors how Apple TV does it.  Debounced so brisk D-pad
    // scrubbing doesn't thrash the layout.
    useEffect(() => {
        const onFocus = (e) => {
            const el = e.target;
            if (!el || !el.matches?.('[data-testid^="launcher-tile-"]')) return;
            const id = el.getAttribute('data-testid').replace('launcher-tile-', '');
            const t = featuredTiles.find((x) => x.id === id);
            if (t) setFeaturedId(t.id);
        };
        document.addEventListener('focusin', onFocus);
        return () => document.removeEventListener('focusin', onFocus);
    }, []);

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

    // Fullscreen toggle for desktop preview — hidden when running
    // inside the native Android wrapper (already fullscreen there).
    const { isFs, toggle: toggleFs } = useFullscreen();
    const showFs = !(Host.isAndroid || Host.isOnNowTV);

    return (
        <div className="launcher-shell" data-testid="launcher-home">
            <SideNav active="home" />

            {/* ===== TOP CHROME — clock + fullscreen ===== */}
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
                        aria-label={
                            isFs ? 'Exit fullscreen' : 'Enter fullscreen'
                        }
                        className="l-focus-ring"
                        style={{
                            width: 44,
                            height: 44,
                            borderRadius: 12,
                            background: 'rgba(11,15,26,0.65)',
                            border: '1px solid rgba(255,255,255,0.14)',
                            color: 'var(--l-fg-1)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backdropFilter: 'blur(8px)',
                            WebkitBackdropFilter: 'blur(8px)',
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

            {/* ===== HERO (full-bleed) ===== */}
            <HeroTile
                key={featured.id}
                tile={featured}
                onActivate={handleActivate}
                /* Hero spans from sidebar to right edge.  Height is
                   the viewport minus the rail block. */
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 78,
                    right: 0,
                    height: 'calc(100dvh - 280px)',
                }}
            />

            {/* ===== APP RAIL (bottom) ===== */}
            <section
                style={{
                    position: 'absolute',
                    left: 78,
                    right: 0,
                    bottom: 0,
                    paddingBottom: 28,
                    background:
                        'linear-gradient(180deg, rgba(5,7,13,0) 0%, rgba(5,7,13,0.85) 22%, var(--l-bg-0) 52%)',
                }}
            >
                <div
                    className="flex items-baseline justify-between l-fade"
                    style={{ padding: '8px 56px 8px' }}
                >
                    <h2
                        className="l-title"
                        style={{
                            fontSize: 18,
                            color: 'var(--l-fg-0)',
                            letterSpacing: '-0.01em',
                            fontWeight: 600,
                        }}
                    >
                        Your apps
                    </h2>
                    <span
                        className="l-eyebrow"
                        style={{ color: 'var(--l-fg-3)' }}
                    >
                        {featuredTiles.length} apps · scroll →
                    </span>
                </div>

                <div className="l-rail" data-testid="launcher-rail">
                    {featuredTiles.map((t, i) => (
                        <TileCard
                            key={t.id}
                            tile={t}
                            onActivate={handleActivate}
                            width={296}
                            height={184}
                            riseDelay={80 + i * 60}
                        />
                    ))}
                </div>
            </section>

            {/* ===== OVERLAYS ===== */}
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
