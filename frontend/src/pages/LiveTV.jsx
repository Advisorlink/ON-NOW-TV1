import React, { useState } from 'react';
import { getCreds } from '@/lib/livetv';
import LiveTVLogin from '@/components/LiveTVLogin';
import LiveTVGuide from '@/components/LiveTVGuide';
import SideNav from '@/components/SideNav';

/**
 * Live TV route — shows login if no credentials are stored, otherwise
 * mounts the guide.  Both children are forced to remount on the
 * other's success so the TV box never tries to render the guide
 * with stale (cleared) creds, and the login screen always starts
 * blank after sign-out.
 */
export default function LiveTV() {
    const [tick, setTick] = useState(0);
    const creds = getCreds();
    return (
        <>
            <SideNav />
            {creds ? (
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
