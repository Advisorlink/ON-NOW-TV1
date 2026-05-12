import React, { useEffect, useRef } from 'react';
import { Download } from 'lucide-react';

/**
 * "Update available" modal — shown when the tile's
 * latestVersion > currentVersion.  Two CTAs:
 *   • Install now (primary, ember)
 *   • Later        (ghost)
 *
 * D-pad friendly: Install is auto-focused on open.
 */
export default function ApkUpdateModal({ tile, onInstall, onLater }) {
    const installRef = useRef(null);
    useEffect(() => {
        if (!tile) return;
        // Focus the primary CTA after a beat (modal entrance has
        // a tiny scale-in that we don't want to fight).
        const t = setTimeout(() => installRef.current?.focus(), 80);
        return () => clearTimeout(t);
    }, [tile]);

    if (!tile) return null;

    return (
        <div
            data-testid="launcher-update-modal"
            className="l-modal-bg"
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(2, 4, 10, 0.78)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                zIndex: 90,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 48,
            }}
        >
            <div
                className="l-modal-card"
                style={{
                    width: 'min(560px, 100%)',
                    padding: '44px 48px 36px',
                    borderRadius: 24,
                    background:
                        'linear-gradient(180deg, rgba(20,27,44,1) 0%, rgba(12,16,28,1) 100%)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    boxShadow:
                        '0 40px 120px -30px rgba(0,0,0,0.9), 0 0 80px -30px rgba(255,158,61,0.25)',
                    textAlign: 'center',
                    position: 'relative',
                }}
            >
                <span
                    className="flex items-center justify-center"
                    style={{
                        width: 64,
                        height: 64,
                        borderRadius: 18,
                        margin: '0 auto 22px',
                        background:
                            'linear-gradient(135deg, rgba(255,158,61,0.22), rgba(255,158,61,0.05))',
                        border: '1px solid rgba(255,158,61,0.4)',
                        boxShadow: '0 0 32px rgba(255,158,61,0.30) inset',
                        color: 'var(--l-ember)',
                    }}
                >
                    <Download size={28} strokeWidth={1.6} />
                </span>

                <div className="l-eyebrow" style={{ marginBottom: 10 }}>
                    Update available
                </div>
                <h2
                    className="l-display"
                    style={{
                        fontSize: 32,
                        marginBottom: 10,
                        color: 'var(--l-fg-0)',
                    }}
                >
                    {tile.title}
                </h2>
                <div
                    style={{
                        fontSize: 14,
                        color: 'var(--l-fg-1)',
                        lineHeight: 1.55,
                        marginBottom: 6,
                    }}
                >
                    A new version is ready to install.
                </div>
                <div
                    className="l-meta flex items-center justify-center"
                    style={{ gap: 14, marginBottom: 28 }}
                >
                    <span>v{tile.currentVersion}</span>
                    <span style={{ color: 'var(--l-ember)' }}>→</span>
                    <span style={{ color: 'var(--l-fg-0)' }}>
                        v{tile.latestVersion}
                    </span>
                    <span style={{ color: 'var(--l-fg-3)' }}>·</span>
                    <span>24 MB</span>
                </div>

                <div
                    className="flex items-center justify-center"
                    style={{ gap: 14 }}
                >
                    <button
                        ref={installRef}
                        data-testid="launcher-update-install"
                        data-focusable="true"
                        tabIndex={0}
                        onClick={() => onInstall?.(tile)}
                        className="l-focus-ring"
                        style={{
                            padding: '14px 30px',
                            borderRadius: 999,
                            background: 'var(--l-ember)',
                            color: '#1A0E00',
                            fontWeight: 700,
                            fontSize: 14,
                            letterSpacing: '0.02em',
                            border: '1px solid transparent',
                            cursor: 'pointer',
                        }}
                    >
                        Install now
                    </button>
                    <button
                        data-testid="launcher-update-later"
                        data-focusable="true"
                        tabIndex={0}
                        onClick={onLater}
                        className="l-focus-ring"
                        style={{
                            padding: '14px 30px',
                            borderRadius: 999,
                            background: 'transparent',
                            color: 'var(--l-fg-1)',
                            fontWeight: 600,
                            fontSize: 14,
                            letterSpacing: '0.02em',
                            border: '1px solid rgba(255,255,255,0.18)',
                            cursor: 'pointer',
                        }}
                    >
                        Maybe later
                    </button>
                </div>

                <div
                    className="l-meta"
                    style={{
                        marginTop: 22,
                        color: 'var(--l-fg-3)',
                        fontSize: 11,
                    }}
                >
                    Installs over the existing app · keeps your settings
                </div>
            </div>
        </div>
    );
}
