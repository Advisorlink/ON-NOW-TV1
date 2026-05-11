import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';
import useSpatialFocus from '@/hooks/useSpatialFocus';
import SideNav from '@/components/SideNav';
import FullscreenButton from '@/components/FullscreenButton';
import * as img from '@/lib/img';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * /actor/:tmdbId — actor / actress detail page.
 *
 * Headshot + bio + filmography grid sorted newest-first.  Clicking
 * a credit resolves the TMDB id → IMDB id via the existing
 * /api/tmdb/imdb route and navigates into the standard Detail page.
 */
export default function Actor() {
    useSpatialFocus();
    const { tmdbId } = useParams();
    const navigate = useNavigate();
    const [person, setPerson] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancel = false;
        setLoading(true);
        (async () => {
            try {
                const res = await axios.get(`${API}/tmdb/person/${tmdbId}`, {
                    timeout: 12_000,
                });
                if (!cancel) setPerson(res.data?.data || null);
            } catch {
                if (!cancel) setPerson(null);
            } finally {
                if (!cancel) setLoading(false);
            }
        })();
        return () => {
            cancel = true;
        };
    }, [tmdbId]);

    const goToCredit = async (credit) => {
        try {
            const media = credit.type === 'series' ? 'tv' : 'movie';
            const res = await axios.get(
                `${API}/tmdb/imdb/${media}/${credit.tmdb_id}`,
                { timeout: 8_000 }
            );
            const imdb = res.data?.imdb_id;
            if (imdb) navigate(`/title/${credit.type}/${imdb}`);
        } catch {
            /* ignore */
        }
    };

    return (
        <div
            data-testid="actor-page"
            className="relative w-screen h-[100dvh] min-h-screen overflow-hidden"
            style={{ background: 'var(--vesper-bg-0)' }}
        >
            <SideNav />
            <FullscreenButton />

            <main className="absolute inset-0 overflow-y-auto">
                <div
                    style={{
                        paddingLeft: 'clamp(92px, 6.5vw, 132px)',
                        paddingRight: 'clamp(40px, 4.2vw, 80px)',
                        paddingTop: 'clamp(40px, 4vw, 64px)',
                        paddingBottom: 'clamp(60px, 6vw, 96px)',
                    }}
                >
                    <button
                        data-focusable="true"
                        data-focus-style="quiet"
                        data-initial-focus="true"
                        tabIndex={0}
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 rounded-full"
                        style={{
                            height: 40,
                            padding: '0 16px',
                            background: 'rgba(255,255,255,0.06)',
                            color: 'var(--vesper-text-2)',
                            border: '1px solid rgba(255,255,255,0.12)',
                            fontSize: 13,
                            marginBottom: 28,
                        }}
                    >
                        <ArrowLeft size={15} />
                        Back
                    </button>

                    {loading && (
                        <div
                            className="vesper-mono"
                            style={{
                                color: 'var(--vesper-text-3)',
                                letterSpacing: '0.22em',
                                fontSize: 12,
                                textTransform: 'uppercase',
                            }}
                        >
                            Loading filmography…
                        </div>
                    )}

                    {person && (
                        <>
                            <header
                                className="flex gap-8 flex-wrap"
                                style={{ marginBottom: 56 }}
                            >
                                {person.photo && (
                                    <img
                                        src={person.photo}
                                        alt={person.name}
                                        className="rounded-2xl object-cover"
                                        style={{
                                            width: 'clamp(180px, 14vw, 260px)',
                                            aspectRatio: '2 / 3',
                                            background: 'var(--vesper-bg-2)',
                                            border:
                                                '1px solid rgba(255,255,255,0.06)',
                                        }}
                                    />
                                )}
                                <div className="flex-1 min-w-[300px]">
                                    <div
                                        className="vesper-eyebrow"
                                        style={{ fontSize: 11, marginBottom: 10 }}
                                    >
                                        {person.known_for_department ||
                                            'Cast & Crew'}
                                    </div>
                                    <h1
                                        className="vesper-display"
                                        style={{
                                            fontSize:
                                                'clamp(40px, 4.4vw, 72px)',
                                            letterSpacing: '-0.035em',
                                            lineHeight: 0.95,
                                            marginBottom: 16,
                                        }}
                                    >
                                        {person.name}
                                    </h1>
                                    {(person.birthday ||
                                        person.place_of_birth) && (
                                        <div
                                            className="vesper-mono"
                                            style={{
                                                fontSize: 12,
                                                color: 'var(--vesper-text-3)',
                                                letterSpacing: '0.22em',
                                                textTransform: 'uppercase',
                                                marginBottom: 18,
                                            }}
                                        >
                                            {[
                                                person.birthday,
                                                person.place_of_birth,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </div>
                                    )}
                                    {person.biography && (
                                        <p
                                            style={{
                                                fontSize: 16,
                                                lineHeight: 1.65,
                                                color: 'var(--vesper-text-2)',
                                                maxWidth: '68ch',
                                                display: '-webkit-box',
                                                WebkitLineClamp: 8,
                                                WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden',
                                            }}
                                        >
                                            {person.biography}
                                        </p>
                                    )}
                                </div>
                            </header>

                            <h2
                                className="vesper-display"
                                style={{
                                    fontSize: 26,
                                    letterSpacing: '-0.02em',
                                    marginBottom: 24,
                                }}
                            >
                                Filmography ({person.credits?.length || 0})
                            </h2>

                            <div
                                className="grid"
                                style={{
                                    gridTemplateColumns:
                                        'repeat(auto-fill, minmax(clamp(140px, 10vw, 180px), 1fr))',
                                    gap: 'clamp(14px, 1.3vw, 22px)',
                                }}
                            >
                                {person.credits?.map((c) => (
                                    <button
                                        key={c.tmdb_id + (c.character || '')}
                                        data-focusable="true"
                                        data-focus-style="tile"
                                        tabIndex={0}
                                        onClick={() => goToCredit(c)}
                                        className="relative overflow-hidden rounded-xl text-left"
                                        style={{
                                            width: '100%',
                                            aspectRatio: '2 / 3',
                                            background: 'var(--vesper-bg-2)',
                                            border:
                                                '1px solid rgba(255,255,255,0.05)',
                                        }}
                                    >
                                        <img
                                            src={img.poster(c.poster)}
                                            alt={c.title}
                                            loading="lazy"
                                            decoding="async"
                                            className="absolute inset-0 w-full h-full object-cover"
                                        />
                                        <div
                                            className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none"
                                            style={{
                                                background:
                                                    'linear-gradient(180deg, rgba(6,8,15,0) 0%, rgba(6,8,15,0.95) 78%, var(--vesper-bg-0) 100%)',
                                            }}
                                        />
                                        <div className="absolute inset-x-0 bottom-0 p-3">
                                            <div
                                                className="font-sans"
                                                style={{
                                                    fontSize:
                                                        'clamp(12px, 0.85vw, 15px)',
                                                    fontWeight: 600,
                                                    lineHeight: 1.15,
                                                    color: 'var(--vesper-text)',
                                                    display: '-webkit-box',
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: 'vertical',
                                                    overflow: 'hidden',
                                                }}
                                            >
                                                {c.title}
                                            </div>
                                            {(c.year || c.character) && (
                                                <div
                                                    className="vesper-mono mt-1"
                                                    style={{
                                                        fontSize: 10,
                                                        letterSpacing: '0.16em',
                                                        textTransform:
                                                            'uppercase',
                                                        color: 'var(--vesper-text-3)',
                                                        whiteSpace: 'nowrap',
                                                        overflow: 'hidden',
                                                        textOverflow:
                                                            'ellipsis',
                                                    }}
                                                >
                                                    {c.year}
                                                    {c.character &&
                                                        ` · ${c.character}`}
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}
