import React from 'react';
import {
    Home,
    Search,
    Radio,
    LayoutGrid,
    Wifi,
} from 'lucide-react';

/**
 * Vertical icon-only sidebar — minimal, sober, sits flush against
 * the left edge of the screen.  Used for the few "OS-level" entry
 * points (home, search, live TV, all apps).  All real app launches
 * happen through the hero + tile rail.
 *
 * The Wi-Fi icon at the top is a status indicator, NOT focusable.
 */
export default function SideNav({ active = 'home' }) {
    const items = [
        { id: 'home', icon: Home, label: 'Home' },
        { id: 'search', icon: Search, label: 'Search' },
        { id: 'live', icon: Radio, label: 'Live TV' },
        { id: 'apps', icon: LayoutGrid, label: 'All apps' },
    ];
    return (
        <aside
            data-testid="launcher-sidenav"
            className="l-fade"
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                bottom: 0,
                width: 78,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                paddingTop: 34,
                paddingBottom: 34,
                background:
                    'linear-gradient(180deg, rgba(11,15,26,0.92) 0%, rgba(5,7,13,0.72) 100%)',
                borderRight: '1px solid rgba(255,255,255,0.06)',
                zIndex: 5,
            }}
        >
            <span
                aria-hidden="true"
                title="Connected"
                style={{
                    width: 36,
                    height: 36,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 10,
                    color: 'var(--l-accent)',
                    marginBottom: 30,
                }}
            >
                <Wifi size={18} strokeWidth={2} />
            </span>

            <div
                className="flex flex-col items-center"
                style={{ gap: 14 }}
            >
                {items.map((it) => (
                    <NavItem
                        key={it.id}
                        active={active === it.id}
                        Icon={it.icon}
                        label={it.label}
                    />
                ))}
            </div>
        </aside>
    );
}

function NavItem({ Icon, label, active }) {
    return (
        <button
            data-testid={`launcher-nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
            data-focusable="true"
            tabIndex={0}
            title={label}
            className="l-focus-ring"
            style={{
                width: 46,
                height: 46,
                borderRadius: 12,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: active
                    ? 'linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.04))'
                    : 'transparent',
                border: active
                    ? '1px solid rgba(255,255,255,0.18)'
                    : '1px solid transparent',
                color: active ? 'var(--l-fg-0)' : 'var(--l-fg-2)',
                cursor: 'pointer',
            }}
        >
            <Icon size={20} strokeWidth={1.8} />
        </button>
    );
}
