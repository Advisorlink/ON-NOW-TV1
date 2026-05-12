import React from 'react';
import { PlayCircle, Youtube, Wifi, Radio } from 'lucide-react';

/**
 * Brand-mark renderer for the launcher tiles.
 *
 * Each "kind" is a tiny, hand-tuned composition that reads as the
 * brand from across a room: clean wordmark + glyph, sized to its
 * tile.  Rendered as inline SVG/icons so they sharpen on the TV
 * panel and ignore image cache misses.
 *
 * Sizes are responsive to the tile; pass `compact` for the small
 * rail-tile presentation.
 */
export default function TileLogo({ kind, brand, compact = false }) {
    const scale = compact ? 0.78 : 1;
    if (kind === 'onnow') {
        return (
            <div
                className="flex flex-col items-center"
                style={{ gap: 2 * scale }}
            >
                <span
                    style={{
                        fontSize: 42 * scale,
                        fontWeight: 800,
                        letterSpacing: '-0.04em',
                        lineHeight: 0.95,
                        color: '#fff',
                        textShadow: '0 4px 14px rgba(0,0,0,0.7)',
                    }}
                >
                    NOW
                    <span style={{ color: brand || '#5DC8FF' }}>TV</span>
                </span>
                <span
                    style={{
                        fontSize: 10 * scale,
                        fontWeight: 700,
                        letterSpacing: '0.42em',
                        color: 'rgba(255,255,255,0.72)',
                        marginTop: 6 * scale,
                    }}
                >
                    ON · V2
                </span>
            </div>
        );
    }
    if (kind === 'music') {
        return (
            <div
                className="flex items-center"
                style={{ gap: 14 * scale }}
            >
                <span
                    className="flex items-center justify-center rounded-full"
                    style={{
                        width: 54 * scale,
                        height: 54 * scale,
                        background: '#fff',
                        color: '#FF2D55',
                        boxShadow:
                            '0 8px 24px -8px rgba(0,0,0,0.6), inset 0 -3px 8px rgba(0,0,0,0.08)',
                    }}
                >
                    <PlayCircle
                        size={36 * scale}
                        strokeWidth={0}
                        fill="currentColor"
                    />
                </span>
                <span
                    style={{
                        fontSize: 30 * scale,
                        fontWeight: 700,
                        color: '#fff',
                        letterSpacing: '-0.02em',
                        textShadow: '0 3px 10px rgba(0,0,0,0.5)',
                    }}
                >
                    Music
                </span>
            </div>
        );
    }
    if (kind === 'live') {
        return (
            <div
                className="flex items-center"
                style={{ gap: 10 * scale }}
            >
                <span
                    className="flex items-center justify-center rounded-full"
                    style={{
                        width: 28 * scale,
                        height: 28 * scale,
                        background: '#FF2D55',
                        boxShadow: '0 0 22px rgba(255,45,85,0.7)',
                        animation: 'l-pulse 1500ms ease-in-out infinite',
                    }}
                >
                    <Radio
                        size={16 * scale}
                        strokeWidth={2.4}
                        color="#fff"
                    />
                </span>
                <span
                    style={{
                        fontSize: 38 * scale,
                        fontWeight: 800,
                        letterSpacing: '0.04em',
                        color: '#fff',
                        textShadow: '0 4px 14px rgba(0,0,0,0.7)',
                    }}
                >
                    LIVE TV
                </span>
            </div>
        );
    }
    if (kind === 'youtube') {
        return (
            <div
                className="flex items-center"
                style={{ gap: 12 * scale }}
            >
                <span
                    className="flex items-center justify-center"
                    style={{
                        width: 56 * scale,
                        height: 40 * scale,
                        borderRadius: 12 * scale,
                        background: '#fff',
                        color: '#FF0033',
                        boxShadow:
                            '0 8px 24px -8px rgba(0,0,0,0.6), inset 0 -2px 6px rgba(0,0,0,0.08)',
                    }}
                >
                    <Youtube
                        size={28 * scale}
                        strokeWidth={0}
                        fill="currentColor"
                    />
                </span>
                <span
                    style={{
                        fontSize: 30 * scale,
                        fontWeight: 700,
                        color: '#fff',
                        letterSpacing: '-0.02em',
                        textShadow: '0 3px 10px rgba(0,0,0,0.5)',
                    }}
                >
                    YouTube
                </span>
            </div>
        );
    }
    if (kind === 'speedtest') {
        return (
            <div
                className="flex items-center"
                style={{ gap: 12 * scale }}
            >
                <Wifi
                    size={42 * scale}
                    strokeWidth={2.2}
                    color="#fff"
                    style={{
                        filter:
                            'drop-shadow(0 0 14px rgba(0,217,204,0.55))',
                    }}
                />
                <div
                    className="flex flex-col"
                    style={{ gap: 2 * scale }}
                >
                    <span
                        style={{
                            fontSize: 24 * scale,
                            fontWeight: 800,
                            color: '#fff',
                            letterSpacing: '-0.02em',
                            lineHeight: 1,
                        }}
                    >
                        Speed
                    </span>
                    <span
                        style={{
                            fontSize: 14 * scale,
                            fontWeight: 600,
                            color: '#7CF3E6',
                            letterSpacing: '0.16em',
                            textTransform: 'uppercase',
                            lineHeight: 1,
                        }}
                    >
                        Test
                    </span>
                </div>
            </div>
        );
    }
    return null;
}
