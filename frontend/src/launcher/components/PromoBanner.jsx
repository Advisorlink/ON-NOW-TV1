import React from 'react';
import { ArrowRight } from 'lucide-react';

/**
 * Admin-managed promo banner.  Full-width strip near the bottom of
 * the home screen.  Designed to NOT look like advertising —
 * sponsored-content treatment: warm gradient, editorial typography,
 * clear "ad" eyebrow so customers can tell what it is.
 */
export default function PromoBanner({ promo, onActivate, riseDelay = 0 }) {
    if (!promo) return null;
    return (
        <a
            data-testid="launcher-promo"
            data-focusable="true"
            tabIndex={0}
            href={promo.href || '#'}
            onClick={(e) => {
                e.preventDefault();
                onActivate?.(promo);
            }}
            className="l-tile l-rise"
            style={{
                animationDelay: `${riseDelay}ms`,
                display: 'block',
                aspectRatio: 'unset',
                height: 148,
                borderRadius: 20,
                textDecoration: 'none',
                color: 'inherit',
                ['--l-ember']: promo.accent || '#FF9E3D',
            }}
        >
            <div
                className="l-tile-art"
                style={{
                    backgroundImage: `url(${promo.background})`,
                    filter: 'saturate(0.9) brightness(0.65)',
                }}
                aria-hidden="true"
            />
            {/* heavier scrim — the promo is text-led */}
            <div
                className="absolute inset-0"
                style={{
                    background: `
                        linear-gradient(90deg, rgba(6,8,15,0.92) 0%, rgba(6,8,15,0.6) 50%, rgba(6,8,15,0.15) 100%),
                        linear-gradient(180deg, rgba(6,8,15,0) 0%, rgba(6,8,15,0.55) 100%)
                    `,
                }}
                aria-hidden="true"
            />

            <div
                className="absolute inset-0 flex items-center justify-between"
                style={{ padding: '0 38px' }}
            >
                <div style={{ maxWidth: '60ch' }}>
                    <div
                        className="l-eyebrow flex items-center"
                        style={{
                            gap: 10,
                            color: promo.accent || 'var(--l-ember)',
                        }}
                    >
                        <span
                            style={{
                                width: 6,
                                height: 6,
                                borderRadius: 999,
                                background: 'currentColor',
                                boxShadow: '0 0 8px currentColor',
                            }}
                        />
                        {promo.eyebrow || 'Sponsored'}
                    </div>
                    <div
                        className="l-display"
                        style={{
                            fontSize: 'clamp(28px, 2.4vw, 36px)',
                            marginTop: 8,
                            color: 'var(--l-fg-0)',
                        }}
                    >
                        {promo.title}
                    </div>
                    {promo.body && (
                        <p
                            style={{
                                marginTop: 6,
                                fontSize: 14,
                                color: 'rgba(232,240,252,0.7)',
                                lineHeight: 1.5,
                            }}
                        >
                            {promo.body}
                        </p>
                    )}
                </div>

                {promo.cta && (
                    <div
                        className="flex items-center"
                        style={{
                            gap: 10,
                            padding: '14px 24px',
                            borderRadius: 999,
                            background: 'transparent',
                            border: '1px solid rgba(255,255,255,0.22)',
                            color: 'var(--l-fg-0)',
                            fontWeight: 600,
                            fontSize: 13,
                            letterSpacing: '0.04em',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {promo.cta}
                        <ArrowRight size={16} strokeWidth={2} />
                    </div>
                )}
            </div>
        </a>
    );
}
