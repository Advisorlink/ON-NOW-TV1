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
                    width: 'min(520px, 100%)',
                    padding: '40px 44px 32px',
                    borderRadius: 20,
                    background:
                        'linear-gradient(180deg, rgba(20,27,44,1) 0%, rgba(11,15,26,1) 100%)',
                    border: '1px solid rgba(255,255,255,0.10)',
                    boxShadow:
                        '0 40px 120px -30px rgba(0,0,0,0.9), 0 0 80px -30px rgba(182,194,255,0.20)',
                    textAlign: 'center',
                    position: 'relative',
                }}
            >
                <span
                    className="flex items-center justify-center"
                    style={{
                        width: 56,
                        height: 56,
                        borderRadius: 16,
                        margin: '0 auto 20px',
                        background:
                            'linear-gradient(135deg, rgba(255,255,255,0.18), rgba(255,255,255,0.04))',
                        border: '1px solid rgba(255,255,255,0.22)',
                        color: 'var(--l-fg-0)',
                    }}
                >
                    <Download size={24} strokeWidth={1.8} />
                </span>

                <div
                    className="l-eyebrow"
                    style={{ marginBottom: 8, color: 'var(--l-fg-2)' }}
                >
                    Update available
                </div>
                <h2
                    className="l-title"
                    style={{
                        fontSize: 26,
                        marginBottom: 8,
                        color: 'var(--l-fg-0)',
                        fontWeight: 700,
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
                    style={{
                        gap: 12,
                        marginBottom: 26,
                        fontSize: 12,
                        color: 'var(--l-fg-2)',
                    }}
                >
                    <span>v{tile.currentVersion}</span>
                    <span style={{ color: 'var(--l-accent)' }}>→</span>
                    <span style={{ color: 'var(--l-fg-0)', fontWeight: 600 }}>
                        v{tile.latestVersion}
                    </span>
                    <span style={{ color: 'var(--l-fg-3)' }}>·</span>
                    <span>24 MB</span>
                </div>

                <div
                    className="flex items-center justify-center"
                    style={{ gap: 12 }}
                >
                    <button
                        ref={installRef}
                        data-testid="launcher-update-install"
                        data-focusable="true"
                        tabIndex={0}
                        onClick={() => onInstall?.(tile)}
                        className="l-focus-ring"
                        style={{
                            padding: '13px 28px',
                            borderRadius: 999,
                            background: '#fff',
                            color: '#05070D',
                            fontWeight: 700,
                            fontSize: 14,
                            letterSpacing: '-0.01em',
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
                            padding: '13px 28px',
                            borderRadius: 999,
                            background: 'transparent',
                            color: 'var(--l-fg-1)',
                            fontWeight: 600,
                            fontSize: 14,
                            letterSpacing: '-0.01em',
                            border: '1px solid rgba(255,255,255,0.20)',
                            cursor: 'pointer',
                        }}
                    >
                        Maybe later
                    </button>
                </div>

                <div
                    className="l-meta"
                    style={{
                        marginTop: 20,
                        color: 'var(--l-fg-3)',
                        fontSize: 11,
                        fontWeight: 500,
                    }}
                >
                    Installs over the existing app · keeps your settings
                </div>
            </div>
        </div>
    );
}
