import React, { useEffect } from 'react';
import { Bell, X } from 'lucide-react';

/**
 * Admin-pushed notification.  Slides into the bottom-right.
 * Auto-dismisses after `ttl` ms (default 8 s) unless `sticky`.
 */
export default function NotificationToast({
    notification,
    onDismiss,
    ttl = 8000,
}) {
    useEffect(() => {
        if (!notification || notification.sticky) return undefined;
        const t = setTimeout(() => onDismiss?.(notification.id), ttl);
        return () => clearTimeout(t);
    }, [notification, ttl, onDismiss]);

    if (!notification) return null;

    return (
        <div
            data-testid={`launcher-toast-${notification.id}`}
            className="l-toast"
            style={{
                position: 'fixed',
                right: 32,
                bottom: 32,
                width: 380,
                padding: 18,
                paddingRight: 22,
                borderRadius: 16,
                background: 'rgba(11,15,26,0.94)',
                border: '1px solid rgba(255,255,255,0.12)',
                boxShadow:
                    '0 18px 60px -20px rgba(0,0,0,0.85), 0 0 38px -10px rgba(182,194,255,0.16)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 14,
                zIndex: 80,
            }}
        >
            <span
                className="flex items-center justify-center shrink-0"
                style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background:
                        'linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.04))',
                    border: '1px solid rgba(255,255,255,0.22)',
                    color: 'var(--l-fg-0)',
                }}
            >
                <Bell size={18} strokeWidth={1.7} />
            </span>
            <div className="flex-1 min-w-0">
                <div className="l-eyebrow" style={{ marginBottom: 4 }}>
                    {notification.kind || 'Update'}
                </div>
                <div
                    style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: 'var(--l-fg-0)',
                        marginBottom: 4,
                    }}
                >
                    {notification.title}
                </div>
                <div
                    style={{
                        fontSize: 13,
                        color: 'rgba(232,240,252,0.7)',
                        lineHeight: 1.5,
                    }}
                >
                    {notification.body}
                </div>
            </div>
            <button
                data-testid={`launcher-toast-dismiss-${notification.id}`}
                onClick={() => onDismiss?.(notification.id)}
                className="shrink-0"
                style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--l-fg-2)',
                    cursor: 'pointer',
                    padding: 4,
                    marginTop: -2,
                }}
                aria-label="Dismiss"
            >
                <X size={16} />
            </button>
        </div>
    );
}
