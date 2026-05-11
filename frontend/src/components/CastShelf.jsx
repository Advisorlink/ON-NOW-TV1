import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { User as UserIcon } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * Cast carousel for the Detail page.  Each card = circular actor
 * headshot + name + character.  Clicking navigates to /actor/:tmdbId
 * which renders that actor's filmography.
 *
 * Backed by /api/tmdb/cast/{type}/{imdbId} (12 cast max).
 */
export default function CastShelf({ type, imdbId }) {
    const navigate = useNavigate();
    const [cast, setCast] = useState([]);

    useEffect(() => {
        let cancel = false;
        setCast([]);
        (async () => {
            try {
                const res = await axios.get(
                    `${API}/tmdb/cast/${type}/${imdbId}`,
                    { timeout: 12_000 }
                );
                if (!cancel) setCast(res.data?.data || []);
            } catch {
                /* shelf simply won't render */
            }
        })();
        return () => {
            cancel = true;
        };
    }, [type, imdbId]);

    if (!cast.length) return null;

    return (
        <section className="mt-12" data-testid="detail-cast">
            <h3
                className="vesper-display"
                style={{
                    fontSize: 22,
                    letterSpacing: '-0.02em',
                    marginBottom: 14,
                }}
            >
                Cast
            </h3>
            <div
                className="vesper-shelf flex overflow-x-auto"
                style={{
                    gap: 'clamp(14px, 1.1vw, 24px)',
                    paddingTop: 16,
                    paddingBottom: 18,
                    paddingLeft: 4,
                    paddingRight: 'clamp(40px, 4.2vw, 80px)',
                }}
            >
                {cast.map((c) => (
                    <button
                        key={c.id}
                        data-testid={`cast-${c.id}`}
                        data-focusable="true"
                        data-focus-style="tile"
                        tabIndex={0}
                        onClick={() => navigate(`/actor/${c.id}`)}
                        className="text-center shrink-0"
                        style={{
                            width: 'clamp(110px, 8vw, 150px)',
                            background: 'transparent',
                            border: 'none',
                            padding: 0,
                            borderRadius: 14,
                        }}
                    >
                        <div
                            className="rounded-full overflow-hidden"
                            style={{
                                width: 'clamp(96px, 7.2vw, 130px)',
                                height: 'clamp(96px, 7.2vw, 130px)',
                                background: 'var(--vesper-bg-2)',
                                border: '1px solid rgba(255,255,255,0.08)',
                                margin: '0 auto 10px',
                                position: 'relative',
                            }}
                        >
                            {c.photo ? (
                                <img
                                    src={c.photo}
                                    alt={c.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                    <UserIcon
                                        size={36}
                                        strokeWidth={1.5}
                                        color="rgba(255,255,255,0.25)"
                                    />
                                </div>
                            )}
                        </div>
                        <div
                            className="font-sans"
                            style={{
                                fontSize: 13,
                                fontWeight: 600,
                                lineHeight: 1.2,
                                color: 'var(--vesper-text)',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                padding: '0 4px',
                            }}
                        >
                            {c.name}
                        </div>
                        {c.character && (
                            <div
                                className="vesper-mono"
                                style={{
                                    fontSize: 10,
                                    color: 'var(--vesper-text-3)',
                                    letterSpacing: '0.14em',
                                    textTransform: 'uppercase',
                                    marginTop: 4,
                                    display: '-webkit-box',
                                    WebkitLineClamp: 1,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                    padding: '0 4px',
                                }}
                            >
                                {c.character}
                            </div>
                        )}
                    </button>
                ))}
            </div>
        </section>
    );
}
