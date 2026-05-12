import React, { useCallback, useEffect, useState } from 'react';
import {
    Home as HomeIcon,
    Trash2,
    RefreshCw,
    Palette,
    Settings as SettingsIcon,
    Power,
} from 'lucide-react';
import Host from '@/lib/host';

/**
 * Launcher side rail — slim, static, vertically centred on the
 * left edge of the screen (sits roughly half-way down the height
 * so it doesn't fight with the page title at the top).
 *
 *   • Does NOT pop out / expand
 *   • Pure D-pad navigation, six default actions
 *   • Buttons trigger native bridge calls when running inside
 *     the OnNow Launcher Android wrapper; in the browser they
 *     emit `window.postMessage` so the page (or dev tools) can
 *     observe the action.
 *
 *   ┌──┐
 *   │ ⌂│
 *   │ X│
 *   │ ↻│
 *   │ 🎨│
 *   │ ⚙│
 *   │ ⏻│
 *   └──┘
 */
const ACTIONS = [
    { id: 'home', label: 'Home', icon: HomeIcon, bridge: 'goHome' },
    { id: 'clear', label: 'Clear apps', icon: Trash2, bridge: 'killBackgroundApps' },
    { id: 'refresh', label: 'Refresh', icon: RefreshCw, bridge: 'reload' },
    { id: 'theme', label: 'Theme', icon: Palette, bridge: null }, // local toggle
    { id: 'settings', label: 'Settings', icon: SettingsIcon, bridge: 'openSettings' },
    { id: 'power', label: 'Power', icon: Power, bridge: 'showPowerMenu' },
];

export default function LauncherSideRail({ onAction }) {
    const [busy, setBusy] = useState(null);

    const fireBridge = useCallback((name) => {
        try {
            const bridge =
                (typeof window !== 'undefined' && window.OnNowLauncher) ||
                (typeof window !== 'undefined' && window.OnNowTV) ||
                null;
            if (bridge && typeof bridge[name] === 'function') {
                bridge[name]();
                return true;
            }
        } catch (_e) {
            /* ignore */
        }
        return false;
    }, []);

    const handle = useCallback(
        (act) => {
            setBusy(act.id);
            // Bubble the action to the page first — that's how
            // the launcher rotates the hero or flips the theme.
            onAction?.(act.id);

            if (act.id === 'refresh') {
                if (!fireBridge('reload')) {
                    setTimeout(() => window.location.reload(), 80);
                }
            } else if (act.bridge) {
                fireBridge(act.bridge);
            }
            // eslint-disable-next-line no-console
            console.log('[launcher] rail action', act.id);
            setTimeout(() => setBusy(null), 320);
        },
        [fireBridge, onAction]
    );

    // Lift focus out of the rail with Right arrow.  Native focus
    // travel handles Up/Down within the rail itself.
    useEffect(() => {
        const onKey = (e) => {
            if (e.key !== 'ArrowRight') return;
            const ae = document.activeElement;
            if (!ae?.closest?.('[data-testid="launcher-side-rail"]')) return;
            const heroBtn = document.querySelector(
                '[data-testid="launcher-hero-play"][data-focusable="true"]'
            );
            const firstTile = document.querySelector(
                '[data-testid^="launcher-app-tile-"][data-focusable="true"]'
            );
            const target = heroBtn || firstTile;
            if (target) {
                e.preventDefault();
                e.stopPropagation();
                ae.removeAttribute?.('data-focused');
                target.focus({ preventScroll: true });
                target.setAttribute('data-focused', 'true');
            }
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, []);

    return (
        <nav
            data-testid="launcher-side-rail"
            className="l-side-rail"
            aria-label="Launcher actions"
        >
            {ACTIONS.map((act) => {
                const Icon = act.icon;
                const isBusy = busy === act.id;
                return (
                    <button
                        key={act.id}
                        data-testid={`launcher-rail-${act.id}`}
                        data-focusable="true"
                        data-focus-style="quiet"
                        tabIndex={0}
                        onClick={() => handle(act)}
                        className="l-rail-btn"
                        aria-label={act.label}
                        title={act.label}
                    >
                        <Icon
                            size={20}
                            strokeWidth={1.8}
                            className={isBusy && act.id === 'refresh' ? 'vesper-spin' : ''}
                        />
                    </button>
                );
            })}

            {/* Footer hint — tiny build tag so user knows which
                build is on the box. */}
            <div className="l-rail-tag" aria-hidden="true">
                {Host.isAndroid ? 'TV' : 'WEB'}
            </div>
        </nav>
    );
}
