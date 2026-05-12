import React, { useEffect, useRef, useState } from 'react';
import { Tv, Loader2, Check } from 'lucide-react';
import {
    getCreds,
    getLiveCategories,
    getLiveStreams,
    getFullEpg,
    setCachedCategories,
    setCachedStreams,
} from '@/lib/livetv';

const KEY_BOOTSTRAPPED = 'onnowtv-livetv-bootstrap-v1';

export function isBootstrapped() {
    try {
        return localStorage.getItem(KEY_BOOTSTRAPPED) === '1';
    } catch {
        return false;
    }
}

export function markBootstrapped() {
    try {
        localStorage.setItem(KEY_BOOTSTRAPPED, '1');
    } catch {
        /* ignore */
    }
}

/**
 * First-launch bootstrap loader.
 *
 * Pre-fetches everything that's expensive on the first cold open
 * (categories + full channel catalogue) so subsequent sessions are
 * instant.  Mirrors TVMate's "loading… please wait" first-run
 * behaviour.  EPG is intentionally NOT bulk-fetched here — it would
 * be tens of megabytes for 14k channels.  EPG is fetched per-channel
 * on-demand with a 30 min disk cache; that's already snappy.
 */
export default function LiveTVBootstrap({ onDone }) {
    const [stage, setStage] = useState('connecting');
    const [stats, setStats] = useState({ cats: 0, channels: 0, epg: 0 });
    const [error, setError] = useState(null);
    const ranRef = useRef(false);

    useEffect(() => {
        if (ranRef.current) return undefined;
        ranRef.current = true;
        let cancel = false;

        (async () => {
            const creds = getCreds();
            if (!creds) {
                setError('No credentials found. Please sign in again.');
                return;
            }

            try {
                setStage('categories');
                const cats = await getLiveCategories(creds);
                if (cancel) return;
                setCachedCategories(cats);
                setStats((s) => ({ ...s, cats: cats.length }));

                setStage('channels');
                const all = await getLiveStreams(creds, null);
                if (cancel) return;
                setCachedStreams('__all__', all);
                setStats((s) => ({ ...s, channels: all.length }));

                // Index the all-channels list by category_id so that
                // when the user opens a specific category, it pops
                // up from cache instantly without another API call.
                const byCategory = new Map();
                for (const ch of all) {
                    const cid = String(ch.category_id || '');
                    if (!cid) continue;
                    if (!byCategory.has(cid)) byCategory.set(cid, []);
                    byCategory.get(cid).push(ch);
                }
                setStage('indexing');
                let written = 0;
                for (const [cid, list] of byCategory.entries()) {
                    if (cancel) return;
                    setCachedStreams(cid, list);
                    written++;
                    if (written % 25 === 0) {
                        // Yield to the browser so the loading screen
                        // can repaint and the TV box doesn't appear
                        // to freeze during the localStorage writes.
                        await new Promise((r) => setTimeout(r, 0));
                    }
                }

                // Pre-warm full EPG for the top 100 channels — but
                // cap the total bytes written so we never starve
                // future reminders / favourites of localStorage
                // quota (typically 5 MB on Android WebView).
                setStage('epg');
                const epgQueue = all.slice(0, 100);
                const EPG_BYTE_BUDGET = 2_000_000; // ~2 MB max
                let epgBytes = 0;
                let epgDone = 0;
                while (epgQueue.length) {
                    if (cancel) return;
                    if (epgBytes >= EPG_BYTE_BUDGET) break;
                    const batch = epgQueue.splice(0, 5);
                    await Promise.all(
                        batch.map(async (ch) => {
                            try {
                                const list = await getFullEpg(
                                    creds,
                                    ch.stream_id
                                );
                                // Rough size accounting so we stop
                                // early once we've used our budget.
                                epgBytes += JSON.stringify(list).length;
                            } catch {
                                /* ignore — individual failures are fine */
                            }
                        })
                    );
                    epgDone += batch.length;
                    setStats((s) => ({ ...s, epg: epgDone }));
                    await new Promise((r) => setTimeout(r, 30));
                }

                setStage('done');
                markBootstrapped();
                // tiny "all done" beat before jumping in
                setTimeout(() => {
                    if (!cancel) onDone?.();
                }, 600);
            } catch (e) {
                if (!cancel) setError(e?.message || 'Setup failed.');
            }
        })();

        return () => {
            cancel = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div
            data-testid="livetv-bootstrap"
            className="fixed inset-0 z-40 flex items-center justify-center"
            style={{
                background:
                    'radial-gradient(circle at 30% 30%, rgba(93,200,255,0.10) 0%, rgba(6,8,15,0) 60%), var(--vesper-bg-0)',
            }}
        >
            <div
                className="vesper-glass rounded-3xl flex flex-col items-center text-center"
                style={{
                    width: 'min(560px, 92vw)',
                    padding: 'clamp(36px, 4vw, 64px)',
                    border: '1px solid rgba(93,200,255,0.18)',
                    boxShadow:
                        '0 32px 90px -20px rgba(0,0,0,0.6), 0 0 60px -20px rgba(93,200,255,0.30)',
                }}
            >
                <span
                    className="flex items-center justify-center rounded-2xl mb-5"
                    style={{
                        width: 64,
                        height: 64,
                        background:
                            'linear-gradient(135deg, rgba(93,200,255,0.18), rgba(93,200,255,0.04))',
                        border: '1px solid rgba(93,200,255,0.35)',
                        boxShadow: '0 0 32px rgba(93,200,255,0.30) inset',
                    }}
                >
                    <Tv size={28} strokeWidth={1.6} color="var(--vesper-blue-bright)" />
                </span>

                <div
                    className="vesper-mono mb-2"
                    style={{
                        fontSize: 11,
                        letterSpacing: '0.28em',
                        textTransform: 'uppercase',
                        color: 'var(--vesper-blue)',
                    }}
                >
                    Setting up Live TV
                </div>
                <h1
                    className="vesper-display"
                    style={{
                        fontSize: 'clamp(26px, 2.6vw, 36px)',
                        letterSpacing: '-0.025em',
                        lineHeight: 1.1,
                        marginBottom: 12,
                    }}
                >
                    {stageTitle(stage)}
                </h1>
                <p
                    style={{
                        fontSize: 14,
                        color: 'var(--vesper-text-2)',
                        lineHeight: 1.55,
                        maxWidth: 360,
                        marginBottom: 28,
                    }}
                >
                    Pre-loading channels and the TV guide. This takes a
                    minute or two on the first launch — after that
                    everything will be instant.
                </p>

                <div className="w-full flex flex-col gap-3 mb-4">
                    <Step
                        label="Loading categories"
                        active={stage === 'categories'}
                        done={
                            stage === 'channels' ||
                            stage === 'indexing' ||
                            stage === 'epg' ||
                            stage === 'done'
                        }
                        count={stats.cats}
                        countLabel="categories"
                    />
                    <Step
                        label="Loading channels"
                        active={stage === 'channels'}
                        done={
                            stage === 'indexing' ||
                            stage === 'epg' ||
                            stage === 'done'
                        }
                        count={stats.channels}
                        countLabel="channels"
                    />
                    <Step
                        label="Building the offline cache"
                        active={stage === 'indexing'}
                        done={stage === 'epg' || stage === 'done'}
                    />
                    <Step
                        label="Pre-loading TV guide"
                        active={stage === 'epg'}
                        done={stage === 'done'}
                        count={stats.epg}
                        countLabel="channels"
                    />
                </div>

                {error ? (
                    <div
                        data-testid="livetv-bootstrap-error"
                        style={{
                            fontSize: 13,
                            color: '#ffb5b5',
                            lineHeight: 1.5,
                            maxWidth: 360,
                        }}
                    >
                        {error}
                    </div>
                ) : (
                    <div
                        className="vesper-mono"
                        style={{
                            fontSize: 10,
                            letterSpacing: '0.22em',
                            textTransform: 'uppercase',
                            color: 'var(--vesper-text-3)',
                        }}
                    >
                        Please leave this open · {stageDescription(stage)}
                    </div>
                )}
            </div>
        </div>
    );
}

function Step({ label, active, done, count, countLabel }) {
    return (
        <div
            className="flex items-center gap-3 rounded-xl"
            style={{
                padding: '12px 16px',
                background: active
                    ? 'rgba(93,200,255,0.10)'
                    : done
                    ? 'rgba(60,180,120,0.06)'
                    : 'rgba(255,255,255,0.03)',
                border: active
                    ? '1px solid rgba(93,200,255,0.32)'
                    : '1px solid rgba(255,255,255,0.06)',
                transition: 'background 250ms ease',
            }}
        >
            <span
                className="flex items-center justify-center rounded-full shrink-0"
                style={{
                    width: 28,
                    height: 28,
                    background: done
                        ? 'rgba(80,200,140,0.18)'
                        : 'rgba(255,255,255,0.06)',
                    color: done
                        ? '#7ee0a8'
                        : active
                        ? 'var(--vesper-blue-bright)'
                        : 'var(--vesper-text-3)',
                }}
            >
                {done ? (
                    <Check size={14} strokeWidth={2.4} />
                ) : active ? (
                    <Loader2 className="vesper-spin" size={14} />
                ) : (
                    <span
                        style={{
                            width: 6,
                            height: 6,
                            borderRadius: 999,
                            background: 'currentColor',
                        }}
                    />
                )}
            </span>
            <span
                className="flex-1 text-left"
                style={{
                    fontSize: 13,
                    fontWeight: active || done ? 600 : 500,
                    color: active || done
                        ? 'var(--vesper-text)'
                        : 'var(--vesper-text-2)',
                }}
            >
                {label}
            </span>
            {typeof count === 'number' && count > 0 && (
                <span
                    className="vesper-mono shrink-0"
                    style={{
                        fontSize: 10,
                        letterSpacing: '0.16em',
                        color: 'var(--vesper-text-3)',
                    }}
                >
                    {count.toLocaleString()} {countLabel}
                </span>
            )}
        </div>
    );
}

function stageTitle(s) {
    if (s === 'connecting') return 'Connecting…';
    if (s === 'categories') return 'Loading categories';
    if (s === 'channels') return 'Loading channels';
    if (s === 'indexing') return 'Building cache';
    if (s === 'epg') return 'Loading TV guide';
    if (s === 'done') return 'All set!';
    return 'Working…';
}

function stageDescription(s) {
    if (s === 'connecting') return 'Reaching provider';
    if (s === 'categories') return 'Fetching channel groups';
    if (s === 'channels') return 'Downloading the full catalogue';
    if (s === 'indexing') return 'Saving for offline';
    if (s === 'epg') return 'Caching schedules for popular channels';
    if (s === 'done') return 'Opening guide';
    return '';
}
