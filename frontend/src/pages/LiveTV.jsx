import React, { useEffect, useState } from 'react';
import { getCreds, saveCreds, getDefaults } from '@/lib/livetv';
import LiveTVLogin from '@/components/LiveTVLogin';
import LiveTVGuide from '@/components/LiveTVGuide';
import SideNav from '@/components/SideNav';
import { Loader2 } from 'lucide-react';

/**
 * Live TV route.
 *
 * Order of operations on mount:
 *   1. If localStorage already has saved credentials → guide.
 *   2. Else, ask backend for default creds (LIVETV_DEFAULT_USERNAME /
 *      LIVETV_DEFAULT_PASSWORD in backend/.env).  If present, save
 *      them and jump straight into the guide — the user never sees
 *      the login screen.
 *   3. Else, render the login screen for the user to type their own.
 */
export default function LiveTV() {
    const [tick, setTick] = useState(0);
    const [state, setState] = useState('boot'); // boot | login | guide

    useEffect(() => {
        let cancel = false;
        (async () => {
            if (getCreds()) {
                if (!cancel) setState('guide');
                return;
            }
            const d = await getDefaults();
            if (cancel) return;
            if (d?.username && d?.password) {
                saveCreds(d.username, d.password);
                setState('guide');
                return;
            }
            setState('login');
        })();
        return () => {
            cancel = true;
        };
    }, [tick]);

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
            {state === 'guide' ? (
                <LiveTVGuide
                    key={`guide-${tick}`}
                    onSignOut={() => setTick((t) => t + 1)}
                />
            ) : (
                <LiveTVLogin
                    key={`login-${tick}`}
                    onAuthed={() => setTick((t) => t + 1)}
                />
            )}
        </>
    );
}
