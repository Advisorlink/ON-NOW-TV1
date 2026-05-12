import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Loader2, AlertCircle } from 'lucide-react';

/**
 * In-page live video preview.  Plays the focused channel with audio.
 *
 * Strategy:
 *   1. Native HLS support (Safari / many Android WebViews) → just
 *      assign the .m3u8 URL to <video>.src.
 *   2. hls.js for desktop Chromium / Firefox.
 *
 * Re-tunes whenever `streamUrl` changes; aggressively destroys the
 * previous Hls instance to avoid leaks when the user surfs channels.
 */
export default function LiveTVPreview({ streamUrl, channelName, channelLogo }) {
    const videoRef = useRef(null);
    const hlsRef = useRef(null);
    const [state, setState] = useState('idle'); // idle | loading | playing | error

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !streamUrl) {
            setState('idle');
            return undefined;
        }

        let cancelled = false;
        setState('loading');

        // Tear down any prior hls.js instance.
        if (hlsRef.current) {
            try {
                hlsRef.current.destroy();
            } catch {
                /* ignore */
            }
            hlsRef.current = null;
        }

        const tryNative = video.canPlayType('application/vnd.apple.mpegurl');

        if (tryNative) {
            video.src = streamUrl;
            video.muted = false;
            video.volume = 1;
            const onPlay = () => !cancelled && setState('playing');
            const onErr = () => !cancelled && setState('error');
            video.addEventListener('playing', onPlay);
            video.addEventListener('error', onErr);
            video
                .play()
                .catch(() => {
                    // Autoplay-with-audio blocked → retry muted.
                    video.muted = true;
                    video.play().catch(() => !cancelled && setState('error'));
                });
            return () => {
                cancelled = true;
                video.removeEventListener('playing', onPlay);
                video.removeEventListener('error', onErr);
                try {
                    video.pause();
                    video.removeAttribute('src');
                    video.load();
                } catch {
                    /* ignore */
                }
            };
        }

        if (Hls.isSupported()) {
            const hls = new Hls({
                // Aggressive startup config — we want the live stream
                // playing as fast as humanly possible in WebView.
                lowLatencyMode: true,
                // Start at the lowest rendition so we don't wait for
                // 4 MB of 1080p key-frames before showing anything.
                // ABR will scale up within a couple of seconds.
                startLevel: 0,
                // Only buffer a few seconds at start; we're live so
                // we don't care about future content yet.
                maxBufferLength: 6,
                maxMaxBufferLength: 12,
                backBufferLength: 0,
                liveSyncDurationCount: 1,
                liveMaxLatencyDurationCount: 3,
                manifestLoadingTimeOut: 4000,
                manifestLoadingMaxRetry: 2,
                manifestLoadingRetryDelay: 250,
                fragLoadingTimeOut: 8000,
                fragLoadingMaxRetry: 4,
                fragLoadingRetryDelay: 250,
                // Skip costly progressive parsing when not needed.
                progressive: false,
                enableWorker: true,
                // Prefetch the first fragment as soon as the manifest
                // is parsed — biggest single perceived-perf win.
                startFragPrefetch: true,
                testBandwidth: false,
            });
            hls.loadSource(streamUrl);
            hls.attachMedia(video);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
                video.muted = false;
                video.volume = 1;
                video
                    .play()
                    .then(() => !cancelled && setState('playing'))
                    .catch(() => {
                        video.muted = true;
                        video
                            .play()
                            .then(() => !cancelled && setState('playing'))
                            .catch(() => !cancelled && setState('error'));
                    });
            });
            hls.on(Hls.Events.ERROR, (_e, data) => {
                if (data?.fatal) {
                    setState('error');
                }
            });
            hlsRef.current = hls;
            return () => {
                cancelled = true;
                try {
                    hls.destroy();
                } catch {
                    /* ignore */
                }
                hlsRef.current = null;
            };
        }

        setState('error');
        return undefined;
    }, [streamUrl]);

    return (
        <div
            data-testid="livetv-preview"
            className="relative w-full h-full overflow-hidden"
            style={{ background: '#000' }}
        >
            <video
                ref={videoRef}
                data-testid="livetv-preview-video"
                playsInline
                autoPlay
                className="absolute inset-0 w-full h-full object-cover"
                style={{ background: '#000' }}
            />

            {/* LIVE pill */}
            {state === 'playing' && (
                <div
                    className="absolute top-3 left-3 vesper-mono flex items-center gap-1.5 rounded-full"
                    style={{
                        background: 'rgba(255,40,60,0.92)',
                        color: '#fff',
                        padding: '4px 10px 4px 8px',
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase',
                        boxShadow: '0 6px 16px rgba(255,40,60,0.5)',
                    }}
                >
                    <span
                        className="inline-block rounded-full"
                        style={{
                            width: 6,
                            height: 6,
                            background: '#fff',
                            boxShadow: '0 0 8px #fff',
                            animation: 'vesper-pulse 1.6s ease-in-out infinite',
                        }}
                    />
                    Live
                </div>
            )}

            {(state === 'loading' || state === 'idle') && (
                <div
                    className="absolute inset-0 flex flex-col items-center justify-center gap-3"
                    style={{
                        color: 'var(--vesper-text-2)',
                        background:
                            'radial-gradient(circle at 50% 50%, rgba(93,200,255,0.12) 0%, rgba(0,0,0,0.96) 70%)',
                    }}
                >
                    {channelLogo ? (
                        <img
                            src={channelLogo}
                            alt=""
                            onError={(e) =>
                                (e.currentTarget.style.display = 'none')
                            }
                            style={{
                                maxWidth: 160,
                                maxHeight: 100,
                                objectFit: 'contain',
                                opacity: 0.9,
                                filter: 'drop-shadow(0 6px 24px rgba(0,0,0,0.6))',
                                animation: 'vesper-pulse 1.4s ease-in-out infinite',
                            }}
                        />
                    ) : (
                        <Loader2 className="vesper-spin" size={32} />
                    )}
                    <div
                        className="vesper-mono"
                        style={{
                            fontSize: 11,
                            letterSpacing: '0.24em',
                            textTransform: 'uppercase',
                            color: 'var(--vesper-text-3)',
                        }}
                    >
                        Tuning {channelName || 'channel'}…
                    </div>
                </div>
            )}

            {state === 'error' && (
                <div
                    className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
                    style={{ color: 'var(--vesper-text-2)' }}
                >
                    <AlertCircle size={28} color="#ffb5b5" />
                    <div style={{ fontSize: 14, lineHeight: 1.5, maxWidth: 280 }}>
                        Preview unavailable — press <strong>Enter</strong> to
                        open this channel in the native player.
                    </div>
                </div>
            )}
        </div>
    );
}
