import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Info, Plus } from 'lucide-react';
import Host from '@/lib/host';

/**
 * Launcher hero billboard — mirrors V2's HeroBillboard component
 * 1:1 but the underlying record is an *app tile* (not a movie).
 *
 *   ┌──────────────────────────────────────────────────────────┐
 *   │ FEATURED · STREAMING                                     │
 *   │                                                          │
 *   │ ON NOW                                                   │
 *   │ TV V2                                                    │
 *   │                                                          │
 *   │ 14,000+ live channels · Movies · Shows                   │
 *   │                                                          │
 *   │ Your full catalogue, your full guide, every device.      │
 *   │                                                          │
 *   │ ▶ Open    ⓘ More Info    ＋ Favorite        ⬤ ⬤ ⬤ ⬤   │
 *   └──────────────────────────────────────────────────────────┘
 *
 * Auto-rotates through the heroes list every ~9.5 s (slower on
 * Android/low-end so the GPU spends less on crossfade frames).
 * Hovering / focusing the page DOES NOT pause rotation — it's a
 * launcher; the user is meant to glance at it.
 */
export default function LauncherHero({ heroes, onLaunch, onMoreInfo }) {
    const list = Array.isArray(heroes) ? heroes : [];
    const [idx, setIdx] = useState(0);
    const hero = list[idx] || list[0];

    useEffect(() => {
        setIdx(0);
    }, [list]);

    useEffect(() => {
        if (list.length <= 1) return undefined;
        const period = Host.isAndroid || Host.isLowEnd ? 14000 : 9500;
        const t = setInterval(() => setIdx((i) => (i + 1) % list.length), period);
        return () => clearInterval(t);
    }, [list.length]);

    const goLaunch = useCallback(() => {
        if (hero) onLaunch?.(hero);
    }, [hero, onLaunch]);

    const goInfo = useCallback(() => {
        if (hero) onMoreInfo?.(hero);
    }, [hero, onMoreInfo]);

    // Cache the previous index so the crossfade only animates the
    // two cards involved in the transition (cheap on the HK1's GPU).
    const prevIdxRef = useRef(0);
    useEffect(() => {
        prevIdxRef.current = idx;
    }, [idx]);

    if (!hero) return null;

    const meta = [
        hero.eyebrow,
        hero.subEyebrow,
        Array.isArray(hero.tags) && hero.tags.length
            ? hero.tags.slice(0, 3).join(' · ')
            : null,
    ].filter(Boolean);

    return (
        <section
            data-testid="launcher-hero"
            className="relative w-full overflow-hidden"
            style={{ height: 'clamp(380px, 58vh, 660px)' }}
        >
            {list.map((h, i) => (
                <div
                    key={h.id}
                    aria-hidden={i !== idx}
                    className="absolute inset-0"
                    style={{
                        opacity: i === idx ? 1 : 0,
                        transition: 'opacity 1000ms ease-out',
                    }}
                >
                    <div
                        className="absolute inset-0 bg-cover bg-center"
                        style={{
                            backgroundImage: h.bg ? `url(${h.bg})` : 'none',
                            backgroundColor: h.tileFill || '#0B1322',
                        }}
                    />
                </div>
            ))}

            {/* Bottom + left gradient overlays — copied from V2 */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: `linear-gradient(180deg,
                        rgba(6,8,15,0.55) 0%,
                        rgba(6,8,15,0) 28%,
                        rgba(6,8,15,0) 50%,
                        rgba(6,8,15,0.88) 88%,
                        var(--vesper-bg-0) 100%)`,
                }}
            />
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: `linear-gradient(90deg,
                        rgba(6,8,15,0.94) 0%,
                        rgba(6,8,15,0.55) 28%,
                        rgba(6,8,15,0.05) 60%,
                        rgba(6,8,15,0) 100%)`,
                }}
            />
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background:
                        'radial-gradient(ellipse 50% 60% at 80% 50%, rgba(93,200,255,0.10) 0%, transparent 70%)',
                }}
            />

            <div className="absolute inset-0 flex items-end">
                <div
                    key={hero.id}
                    className="relative z-10 max-w-[58vw] vesper-fade-up"
                    style={{
                        paddingLeft: 'clamp(120px, 8vw, 160px)',
                        paddingBottom: 'clamp(36px, 3.6vw, 72px)',
                    }}
                >
                    {meta[0] && (
                        <div className="vesper-eyebrow mb-3">{meta[0]}</div>
                    )}
                    <h1
                        data-testid="launcher-hero-title"
                        className="vesper-display"
                        style={{
                            fontSize: 'clamp(36px, 4.2vw, 64px)',
                            letterSpacing: '-0.035em',
                            lineHeight: 0.95,
                        }}
                    >
                        {hero.title}
                    </h1>

                    {meta.length > 1 && (
                        <div className="flex items-center gap-3 mt-3 vesper-meta flex-wrap">
                            {meta.slice(1).map((m, i) => (
                                <React.Fragment key={i}>
                                    {i > 0 && <Dot />}
                                    <span
                                        style={
                                            i === 0
                                                ? {
                                                      color: 'var(--vesper-blue)',
                                                      fontWeight: 500,
                                                  }
                                                : undefined
                                        }
                                    >
                                        {m}
                                    </span>
                                </React.Fragment>
                            ))}
                        </div>
                    )}

                    {hero.synopsis && (
                        <p
                            className="mt-3 max-w-[52ch]"
                            style={{
                                fontSize: 'clamp(13px, 1vw, 16px)',
                                lineHeight: 1.5,
                                fontWeight: 400,
                                color: 'var(--vesper-text-2)',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                            }}
                        >
                            {hero.synopsis}
                        </p>
                    )}

                    <div className="flex items-center gap-3 mt-5">
                        <button
                            data-testid="launcher-hero-play"
                            data-focusable="true"
                            data-focus-style="pill"
                            data-initial-focus="true"
                            tabIndex={0}
                            onClick={goLaunch}
                            className="flex items-center gap-2 rounded-full font-sans font-semibold"
                            style={{
                                height: 'clamp(44px, 3.6vw, 52px)',
                                paddingLeft: 'clamp(20px, 1.6vw, 26px)',
                                paddingRight: 'clamp(20px, 1.6vw, 26px)',
                                fontSize: 'clamp(14px, 1.05vw, 17px)',
                                background:
                                    'linear-gradient(180deg, #ffffff 0%, #d8e6ee 100%)',
                                color: '#06080f',
                            }}
                        >
                            <Play size={18} strokeWidth={2.5} fill="#06080f" />
                            {hero.cta || 'Open'}
                        </button>
                        <button
                            data-testid="launcher-hero-info"
                            data-focusable="true"
                            data-focus-style="pill"
                            tabIndex={0}
                            onClick={goInfo}
                            className="flex items-center gap-2 rounded-full font-sans font-medium"
                            style={{
                                height: 'clamp(44px, 3.6vw, 52px)',
                                paddingLeft: 'clamp(18px, 1.4vw, 22px)',
                                paddingRight: 'clamp(18px, 1.4vw, 22px)',
                                fontSize: 'clamp(14px, 1.05vw, 17px)',
                                background: 'rgba(255,255,255,0.08)',
                                color: 'var(--vesper-text)',
                                border: '1px solid rgba(255,255,255,0.16)',
                            }}
                        >
                            <Info size={16} strokeWidth={1.7} />
                            More Info
                        </button>
                        <button
                            data-testid="launcher-hero-fav"
                            data-focusable="true"
                            data-focus-style="pill"
                            tabIndex={0}
                            className="flex items-center gap-2 rounded-full font-sans font-medium"
                            style={{
                                height: 'clamp(44px, 3.6vw, 52px)',
                                paddingLeft: 'clamp(16px, 1.3vw, 20px)',
                                paddingRight: 'clamp(16px, 1.3vw, 20px)',
                                fontSize: 'clamp(14px, 1.05vw, 17px)',
                                background: 'transparent',
                                color: 'var(--vesper-text-2)',
                                border: '1px solid rgba(255,255,255,0.16)',
                            }}
                        >
                            <Plus size={16} strokeWidth={1.7} />
                            Favorite
                        </button>
                    </div>
                </div>
            </div>

            {/* Carousel pagination dots — exactly like V2 (bottom right) */}
            {list.length > 1 && (
                <div className="absolute bottom-10 right-12 flex items-center gap-2.5 z-10">
                    {list.map((_, i) => (
                        <span
                            key={i}
                            className="block transition-all duration-500"
                            style={{
                                width: i === idx ? 36 : 8,
                                height: 3,
                                borderRadius: 2,
                                background:
                                    i === idx
                                        ? 'var(--vesper-blue)'
                                        : 'rgba(255,255,255,0.22)',
                                boxShadow:
                                    i === idx
                                        ? '0 0 16px var(--vesper-blue-glow)'
                                        : 'none',
                            }}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}

const Dot = () => (
    <span
        className="inline-block w-1 h-1 rounded-full"
        style={{ background: 'rgba(255,255,255,0.32)' }}
    />
);
