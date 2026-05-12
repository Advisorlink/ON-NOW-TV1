import React, { useEffect, useState } from 'react';
import { Tv, Loader2, Lock, User } from 'lucide-react';
import { authenticate, saveCreds, getDefaults } from '@/lib/livetv';
import useSpatialFocus from '@/hooks/useSpatialFocus';

/**
 * Live TV credentials screen.  DNS is hidden — we only ask for
 * username + password.  On success we persist creds and the parent
 * page swaps in <LiveTVGuide />.  Form is pre-filled from
 * LIVETV_DEFAULT_USERNAME / LIVETV_DEFAULT_PASSWORD (backend/.env)
 * so re-installs don't require re-typing.
 */
export default function LiveTVLogin({ onAuthed }) {
    useSpatialFocus();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState(null);

    // Pre-fill once on mount (only if still empty — never overwrite
    // what the user is in the middle of typing).
    useEffect(() => {
        let cancel = false;
        (async () => {
            const d = await getDefaults();
            if (cancel || !d) return;
            setUsername((u) => u || d.username);
            setPassword((p) => p || d.password);
        })();
        return () => {
            cancel = true;
        };
    }, []);

    const submit = async (e) => {
        e?.preventDefault?.();
        if (!username.trim() || !password.trim()) {
            setErr('Username and password are required.');
            return;
        }
        setBusy(true);
        setErr(null);
        try {
            await authenticate(username.trim(), password.trim());
            saveCreds(username.trim(), password.trim());
            onAuthed?.();
        } catch (e2) {
            setErr(e2?.message || 'Authentication failed.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            data-testid="livetv-login"
            className="relative w-screen h-[100dvh] flex items-center justify-center"
            style={{
                background:
                    'radial-gradient(circle at 25% 30%, rgba(93,200,255,0.10) 0%, rgba(6,8,15,0) 55%), var(--vesper-bg-0)',
            }}
        >
            {/* Subtle grain overlay */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background:
                        'linear-gradient(180deg, rgba(6,8,15,0.0) 0%, rgba(6,8,15,0.6) 100%)',
                    mixBlendMode: 'multiply',
                }}
            />

            <form
                onSubmit={submit}
                className="vesper-glass relative rounded-3xl"
                style={{
                    padding: 'clamp(32px, 3vw, 56px)',
                    width: 'min(560px, 92vw)',
                    border: '1px solid rgba(93,200,255,0.18)',
                    boxShadow:
                        '0 32px 90px -20px rgba(0,0,0,0.6), 0 0 60px -20px rgba(93,200,255,0.30)',
                }}
            >
                {/* Brand */}
                <div className="flex items-center gap-3 mb-6">
                    <span
                        className="flex items-center justify-center rounded-2xl"
                        style={{
                            width: 52,
                            height: 52,
                            background:
                                'linear-gradient(135deg, rgba(93,200,255,0.18), rgba(93,200,255,0.04))',
                            border: '1px solid rgba(93,200,255,0.35)',
                            boxShadow: '0 0 24px rgba(93,200,255,0.25) inset',
                        }}
                    >
                        <Tv
                            size={26}
                            strokeWidth={1.6}
                            color="var(--vesper-blue-bright)"
                        />
                    </span>
                    <div>
                        <div
                            className="vesper-mono"
                            style={{
                                fontSize: 11,
                                letterSpacing: '0.24em',
                                textTransform: 'uppercase',
                                color: 'var(--vesper-blue)',
                            }}
                        >
                            On Now TV V2
                        </div>
                        <div
                            className="vesper-display"
                            style={{
                                fontSize: 28,
                                letterSpacing: '-0.03em',
                                lineHeight: 1.1,
                            }}
                        >
                            Live TV Sign-in
                        </div>
                    </div>
                </div>

                <p
                    style={{
                        fontSize: 14,
                        color: 'var(--vesper-text-2)',
                        lineHeight: 1.55,
                        marginBottom: 28,
                    }}
                >
                    Enter your subscription credentials to unlock live
                    channels, EPG, and favourites.
                </p>

                <Field
                    icon={User}
                    label="Username"
                    value={username}
                    onChange={setUsername}
                    placeholder="Your username"
                    testid="livetv-username"
                    autoFocus
                />
                <Field
                    icon={Lock}
                    label="Password"
                    type="password"
                    value={password}
                    onChange={setPassword}
                    placeholder="Your password"
                    testid="livetv-password"
                />

                {err && (
                    <div
                        data-testid="livetv-error"
                        className="vesper-mono mt-2"
                        style={{
                            color: '#ffb5b5',
                            fontSize: 13,
                            letterSpacing: '0.05em',
                            lineHeight: 1.5,
                        }}
                    >
                        {err}
                    </div>
                )}

                <button
                    data-testid="livetv-submit"
                    data-focusable="true"
                    data-focus-style="pill"
                    tabIndex={0}
                    type="submit"
                    disabled={busy}
                    className="mt-7 w-full flex items-center justify-center gap-2 rounded-full font-sans font-semibold"
                    style={{
                        height: 54,
                        fontSize: 16,
                        background: busy
                            ? 'rgba(93,200,255,0.30)'
                            : 'var(--vesper-blue)',
                        color: '#06121b',
                        boxShadow: busy
                            ? 'none'
                            : '0 14px 32px -10px rgba(93,200,255,0.55)',
                    }}
                >
                    {busy ? (
                        <>
                            <Loader2 className="vesper-spin" size={18} />
                            Verifying…
                        </>
                    ) : (
                        'Sign in'
                    )}
                </button>

                <div
                    className="vesper-mono mt-6 text-center"
                    style={{
                        fontSize: 10,
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase',
                        color: 'var(--vesper-text-3)',
                    }}
                >
                    Server pre-configured · Secure session
                </div>
            </form>
        </div>
    );
}

function Field({
    icon: Icon,
    label,
    value,
    onChange,
    type = 'text',
    placeholder,
    testid,
    autoFocus,
}) {
    return (
        <label
            className="block mb-5"
            style={{
                fontSize: 11,
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                color: 'var(--vesper-text-3)',
            }}
            data-testid={`${testid}-field`}
        >
            <span>{label}</span>
            <div
                className="relative mt-2"
                style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.10)',
                    borderRadius: 12,
                    transition: 'border-color 150ms ease',
                }}
            >
                <span
                    className="absolute left-4 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--vesper-text-3)' }}
                >
                    <Icon size={18} strokeWidth={1.7} />
                </span>
                <input
                    data-testid={testid}
                    data-focusable="true"
                    data-focus-style="pill"
                    autoFocus={autoFocus}
                    type={type}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full bg-transparent outline-none"
                    style={{
                        height: 50,
                        paddingLeft: 48,
                        paddingRight: 16,
                        fontSize: 15,
                        color: 'var(--vesper-text)',
                        letterSpacing: 'normal',
                        textTransform: 'none',
                    }}
                />
            </div>
        </label>
    );
}
