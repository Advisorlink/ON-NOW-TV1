import React, { useState, useCallback } from 'react';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import './launcher.css';
import HeroTile from './components/HeroTile';
import TileCard from './components/TileCard';
import ClockStatusBar from './components/ClockStatusBar';
import NotificationToast from './components/NotificationToast';
import ApkUpdateModal from './components/ApkUpdateModal';
import {
    heroTile,
    secondaryTiles,
    notifications as initialNotifications,
} from './data/mockTiles';

/**
 * OnNow Launcher home — Apple-TV / Google-TV style.
 *
 *   ┌────────────────────────────────────────────────────────────┐
 *   │  ONNOW                                  Wi-Fi · Bat · TIME │
 *   │                                                            │
 *   │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ HERO (full-bleed) ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
 *   │ ▓                                                       ▓ │
 *   │ ▓   FEATURED                                            ▓ │
 *   │ ▓   ON NOW TV V2                                        ▓ │
 *   │ ▓   synopsis goes here                                  ▓ │
 *   │ ▓   [ ▶ Open ]   Press OK                               ▓ │
 *   │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
 *   │                                                            │
 *   │  YOUR APPS                                                 │
 *   │  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌─────...    │
 *   │  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘ └─────...    │
 *   └────────────────────────────────────────────────────────────┘
 */
export default function LauncherHome() {
    useSpatialFocus();

    const [updateTile, setUpdateTile] = useState(null);
    const [toasts, setToasts] = useState(initialNotifications);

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
        // Native shell would start the package here.  Web preview: log.
        // eslint-disable-next-line no-console
        console.log('[launcher] activate', tile.id, tile.targetPackage);
    }, []);

    const dismissToast = useCallback((id) => {
        setToasts((list) => list.filter((t) => t.id !== id));
    }, []);

    // Hero is 64 % of viewport height — leaves room for the rail
    // below and a comfortable margin.  Rail itself is 280 px (card
    // 160 px tall + label + padding).
    const heroHeight = 'calc(100dvh - 320px)';

    return (
        <div className="launcher-shell" data-testid="launcher-home">
            {/* ===== TOP CHROME — brand + clock ===== */}
            <header
                className="absolute top-0 left-0 right-0 flex items-center justify-between l-fade"
                style={{
                    padding: '34px 64px 0',
                    zIndex: 4,
                }}
            >
                <div className="flex items-center" style={{ gap: 12 }}>
                    <span
                        className="flex items-center justify-center"
                        style={{
                            width: 40,
                            height: 40,
                            borderRadius: 11,
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.04))',
                            border: '1px solid rgba(255,255,255,0.18)',
                            color: 'var(--l-fg-0)',
                            fontWeight: 800,
                            fontSize: 14,
                            letterSpacing: '-0.02em',
                        }}
                    >
                        ON
                    </span>
                    <div>
                        <div
                            className="l-title"
                            style={{
                                fontSize: 19,
                                lineHeight: 1,
                                color: 'var(--l-fg-0)',
                                fontWeight: 700,
                            }}
                        >
                            OnNow
                        </div>
                        <div
                            className="l-eyebrow"
                            style={{
                                marginTop: 4,
                                fontSize: 9,
                                color: 'var(--l-fg-3)',
                            }}
                        >
                            Launcher · v0.2
                        </div>
                    </div>
                </div>
                <ClockStatusBar />
            </header>

            {/* ===== HERO (top 65 %) ===== */}
            <HeroTile
                tile={heroTile}
                onActivate={handleActivate}
                height={heroHeight}
            />

            {/* ===== APP RAIL (bottom 35 %) ===== */}
            <section
                style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    paddingBottom: 16,
                    background:
                        'linear-gradient(180deg, rgba(5,7,13,0) 0%, rgba(5,7,13,0.75) 18%, var(--l-bg-0) 50%)',
                }}
            >
                {/* Rail label */}
                <div
                    className="flex items-baseline justify-between l-fade"
                    style={{ padding: '8px 64px 0' }}
                >
                    <h2
                        className="l-title"
                        style={{
                            fontSize: 22,
                            color: 'var(--l-fg-0)',
                            letterSpacing: '-0.02em',
                        }}
                    >
                        Your apps
                    </h2>
                    <span
                        className="l-eyebrow"
                        style={{ color: 'var(--l-fg-3)' }}
                    >
                        {secondaryTiles.length} installed
                    </span>
                </div>

                {/* Rail */}
                <div className="l-rail" data-testid="launcher-rail">
                    {secondaryTiles.map((t, i) => (
                        <TileCard
                            key={t.id}
                            tile={t}
                            onActivate={handleActivate}
                            width={272}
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
