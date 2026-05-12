import React, { useEffect, useState } from 'react';
import {
    getCreds,
    saveCreds,
    getDefaults,
    pruneReminders,
} from '@/lib/livetv';
import LiveTVLogin from '@/components/LiveTVLogin';
import LiveTVGuide from '@/components/LiveTVGuide';
import LiveTVBootstrap, {
    isBootstrapped,
} from '@/components/LiveTVBootstrap';
import SideNav from '@/components/SideNav';
import { Loader2, BellRing } from 'lucide-react';

/**
 * Live TV route.
 *
 * State machine (in this order):
 *   1) boot       — figure out if creds exist + if we've bootstrapped
 *   2) login      — credentials screen (when no creds + no defaults)
 *   3) bootstrap  — first-launch loader that pre-fetches everything
 *   4) guide      — the actual app
 */
export default function LiveTV() {
    const [tick, setTick] = useState(0);
    const [state, setState] = useState('boot');
    const [toast, setToast] = useState(null);

    useEffect(() => {
        let cancel = false;
        (async () => {
            if (getCreds()) {
                if (!cancel) {
                    setState(isBootstrapped() ? 'guide' : 'bootstrap');
                }
                return;
            }
            const d = await getDefaults();
            if (cancel) return;
            if (d?.username && d?.password) {
                saveCreds(d.username, d.password);
                setState(isBootstrapped() ? 'guide' : 'bootstrap');
                return;
            }
            setState('login');
        })();
        return () => {
            cancel = true;
        };
    }, [tick]);

    // Reminder tick: every 20 s, look for reminders whose start is
    // within the next 90 s.  Show a toast.
    useEffect(() => {
        const fired = new Set();
        const ti = setInterval(() => {
            const list = pruneReminders();
            const now = Date.now();
            const due = list.find(
                (r) =>
                    !fired.has(r.id) &&
                    r.start > now &&
                    r.start - now <= 90_000
            );
            if (due) {
                fired.add(due.id);
                setToast({
                    id: due.id,
                    title: due.title,
                    channelName: due.channelName,
                    start: due.start,
                });
                setTimeout(() => {
                    setToast((t) => (t && t.id === due.id ? null : t));
                }, 10_000);
            }
        }, 20_000);
        return () => clearInterval(ti);
    }, []);

    if (state === 'boot') {
        return (
            <>
                <SideNav />
                <div
                    className="w-screen h-[100dvh] flex items-center justify-center"
                    style={{ background: 'var(--vesper-bg-0)' }}
                >
                    <Loader2
                        className="vesper-spin"
                        size={28}
                        color="var(--vesper-blue)"
                    />
                </div>
            </>
        );
    }

    return (
        <>
            <SideNav />
            {state === 'guide' && (
                <LiveTVGuide
                    key={`guide-${tick}`}
                    onSignOut={() => setTick((t) => t + 1)}
                />
            )}
            {state === 'bootstrap' && (
                <LiveTVBootstrap
                    onDone={() => setState('guide')}
                />
            )}
            {state === 'login' && (
                <LiveTVLogin
                    key={`login-${tick}`}
                    onAuthed={() => setTick((t) => t + 1)}
                />
            )}

            {toast && (
                <div
                    data-testid="livetv-reminder-toast"
                    className="fixed z-50 rounded-xl shadow-2xl"
                    style={{
                        bottom: 32,
                        right: 32,
                        padding: '14px 18px 14px 14px',
                        background: 'rgba(15, 20, 32, 0.96)',
                        border: '1px solid rgba(255,196,80,0.55)',
                        boxShadow:
                            '0 24px 60px -10px rgba(0,0,0,0.6), 0 0 30px -10px rgba(255,196,80,0.45)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        maxWidth: 360,
                    }}
                >
                    <span
                        className="flex items-center justify-center rounded-full shrink-0"
                        style={{
                            width: 40,
                            height: 40,
                            background: 'rgba(255,196,80,0.18)',
                            color: '#ffd28a',
                        }}
                    >
                        <BellRing size={18} strokeWidth={2} />
                    </span>
                    <div className="min-w-0">
                        <div
                            className="vesper-mono"
                            style={{
                                fontSize: 10,
                                letterSpacing: '0.24em',
                                textTransform: 'uppercase',
                                color: '#ffd28a',
                                fontWeight: 700,
                                marginBottom: 3,
                            }}
                        >
                            Starting soon
                        </div>
                        <div
                            style={{
                                fontSize: 15,
                                fontWeight: 600,
                                color: 'var(--vesper-text)',
                                lineHeight: 1.25,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                            }}
                        >
                            {toast.title}
                        </div>
                        <div
                            className="truncate"
                            style={{
                                fontSize: 12,
                                color: 'var(--vesper-text-2)',
                                marginTop: 2,
                            }}
                        >
                            {toast.channelName} ·{' '}
                            {new Date(toast.start).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
