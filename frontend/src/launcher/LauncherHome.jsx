import React, { useState, useCallback } from 'react';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import './launcher.css';
import HeroTile from './components/HeroTile';
import TileCard from './components/TileCard';
import ClockStatusBar from './components/ClockStatusBar';
import PromoBanner from './components/PromoBanner';
import NotificationToast from './components/NotificationToast';
import ApkUpdateModal from './components/ApkUpdateModal';
import {
    heroTile,
    secondaryTiles,
    promo,
    notifications as initialNotifications,
} from './data/mockTiles';

/**
 * OnNow Launcher — Android TV home screen replacement.
 *
 * Visual prototype: real components, real focus model, real motion,
 * mock data.  Wired to the existing spatial-focus hook so D-pad
 * navigation works straight away.
 *
 *   ┌───────────────────────────────────────────────────────────┐
 *   │  ONNOW                                  Wi-Fi · Bat · TIME │
 *   │                                                            │
 *   │  ┌─────────────────────────────────┐  ┌─────────────────┐  │
 *   │  │                                 │  │  YouTube         │  │
 *   │  │       ON NOW TV V2 (hero)       │  │                  │  │
 *   │  │                                 │  └─────────────────┘  │
 *   │  │                                 │  ┌─────────────────┐  │
 *   │  │  synopsis · [Open]  · Press OK  │  │  Music           │  │
 *   │  └─────────────────────────────────┘  └─────────────────┘  │
 *   │                                                            │
 *   │  ┌────────────┐  ┌────────────┐  ┌────────────┐            │
 *   │  │  Browser   │  │  All apps  │  │  Settings  │            │
 *   │  └────────────┘  └────────────┘  └────────────┘            │
 *   │                                                            │
 *   │  ┌──────────────  promo banner  ──────────────────────┐    │
 *   │  └────────────────────────────────────────────────────┘    │
 *   └────────────────────────────────────────────────────────────┘
 */
export default function LauncherHome() {
    useSpatialFocus();

    const [updateTile, setUpdateTile] = useState(null);
    const [toasts, setToasts] = useState(initialNotifications);

    const handleActivate = useCallback((tile) => {
        if (!tile) return;
        // Headline tile with an available update → modal
        if (
            tile.latestVersion &&
            tile.currentVersion &&
            tile.latestVersion !== tile.currentVersion
        ) {
            setUpdateTile(tile);
            return;
        }
        // Real launcher will call the Android host to start the
        // package.  In the web preview we just log it.
        // eslint-disable-next-line no-console
        console.log('[launcher] activate', tile.id, tile.targetPackage);
    }, []);

    const dismissToast = useCallback((id) => {
        setToasts((list) => list.filter((t) => t.id !== id));
    }, []);

    return (
        <div className="launcher-shell" data-testid="launcher-home">
            {/* ===== TOP BAR — brand + clock cluster ===== */}
            <header
                className="absolute top-0 left-0 right-0 flex items-center justify-between"
                style={{
                    padding: '38px 64px 0',
                    zIndex: 4,
                }}
            >
                <div className="flex items-center" style={{ gap: 14 }}>
                    <span
                        className="flex items-center justify-center"
                        style={{
                            width: 42,
                            height: 42,
                            borderRadius: 12,
                            background:
                                'linear-gradient(135deg, rgba(255,158,61,0.22), rgba(255,158,61,0.05))',
                            border: '1px solid rgba(255,158,61,0.4)',
                            color: 'var(--l-ember)',
                            fontFamily: 'Vesper Display, serif',
                            fontSize: 20,
                            letterSpacing: '-0.04em',
                        }}
                    >
                        ON
                    </span>
                    <div>
                        <div
                            className="l-display"
                            style={{
                                fontSize: 22,
                                lineHeight: 1,
                                color: 'var(--l-fg-0)',
                            }}
                        >
                            OnNow
                        </div>
                        <div
                            className="l-eyebrow"
                            style={{ marginTop: 4, fontSize: 9 }}
                        >
                            Launcher · v0.1
                        </div>
                    </div>
                </div>
                <ClockStatusBar />
            </header>

            {/* ===== MAIN GRID ===== */}
            <main
                style={{
                    paddingTop: 122,
                    paddingLeft: 64,
                    paddingRight: 64,
                    paddingBottom: 42,
                    height: '100dvh',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 24,
                }}
            >
                {/* Row 1 — hero + right secondaries (fixed height so the
                    page never overflows a 1080p TV). */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)',
                        gap: 24,
                        height: 470,
                    }}
                >
                    <HeroTile
                        tile={heroTile}
                        onActivate={handleActivate}
                        riseDelay={0}
                    />
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateRows: '1fr 1fr',
                            gap: 24,
                        }}
                    >
                        {secondaryTiles.slice(0, 2).map((t, i) => (
                            <TileCard
                                key={t.id}
                                tile={t}
                                onActivate={handleActivate}
                                riseDelay={80 + i * 70}
                            />
                        ))}
                    </div>
                </div>

                {/* Row 2 — additional secondaries */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: 24,
                        height: 200,
                    }}
                >
                    {secondaryTiles.slice(2).map((t, i) => (
                        <TileCard
                            key={t.id}
                            tile={t}
                            onActivate={handleActivate}
                            riseDelay={240 + i * 70}
                        />
                    ))}
                </div>

                {/* spacer pushes promo to bottom */}
                <div style={{ flex: 1 }} />

                {/* Row 3 — promo banner */}
                <PromoBanner
                    promo={promo}
                    onActivate={handleActivate}
                    riseDelay={460}
                />
            </main>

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
