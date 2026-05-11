import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import * as img from '@/lib/img';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * "More like this" horizontal poster shelf for the Detail page.
 *
 * Queries `/api/tmdb/similar/<type>/<imdbId>` (a backend endpoint
 * that proxies TMDB's `/movie|tv/{id}/recommendations`).  Each
 * card resolves to an IMDB id on click via the existing
 * /api/tmdb/imdb/{type}/{tmdb_id} resolver before navigating into
 * the standard Detail route, so the rest of the app doesn't need
 * to grow a TMDB-id awareness.
 */
export default function SimilarShelf({ type, imdbId }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        let cancel = false;
        setLoading(true);
        setItems([]);
        (async () => {
            try {
                const res = await axios.get(
                    `${API}/tmdb/similar/${type}/${imdbId}`,
                    { timeout: 12_000 }
                );
                if (!cancel) {
                    setItems(res.data?.data || []);
                }
            } catch {
                /* silent — shelf just won't render */
            } finally {
                if (!cancel) setLoading(false);
            }
        })();
        return () => {
            cancel = true;
        };
    }, [type, imdbId]);

    if (loading || items.length === 0) return null;

    const goTo = async (item) => {
        // Backend can resolve TMDB → IMDB; navigate when ready.
        try {
            const media = item.type === 'series' ? 'tv' : 'movie';
            const res = await axios.get(
                `${API}/tmdb/imdb/${media}/${item.tmdb_id}`,
                { timeout: 8_000 }
            );
            const newImdb = res.data?.imdb_id;
            if (newImdb) navigate(`/title/${item.type}/${newImdb}`);
        } catch {
            /* ignore */
        }
    };

    return (
        <section
            className="mt-14"
            data-testid="detail-similar-shelf"
        >
            <h3
                className="vesper-display"
                style={{
                    fontSize: 22,
                    letterSpacing: '-0.02em',
                    marginBottom: 16,
                }}
            >
                More like this
            </h3>
            <div
                className="vesper-shelf flex overflow-x-auto"
                style={{
                    gap: 'clamp(12px, 1vw, 18px)',
                    paddingTop: 14,
                    paddingBottom: 14,
                    paddingLeft: 4,
                    paddingRight: 'clamp(40px, 4.2vw, 80px)',
                    scrollSnapType: 'x mandatory',
                }}
            >
                {items.map((it) => (
                    <button
                        key={it.tmdb_id}
                        data-testid={`similar-${it.tmdb_id}`}
                        data-focusable="true"
                        data-focus-style="tile"
                        tabIndex={0}
                        onClick={() => goTo(it)}
                        className="relative overflow-hidden rounded-xl text-left shrink-0"
                        style={{
                            width: 'clamp(130px, 9.5vw, 170px)',
                            aspectRatio: '2 / 3',
                            background: 'var(--vesper-bg-2)',
                            border: '1px solid rgba(255,255,255,0.05)',
                            scrollSnapAlign: 'start',
                        }}
                    >
                        {it.poster ? (
                            <img
                                src={img.poster(it.poster)}
                                alt={it.title}
                                loading="lazy"
                                decoding="async"
                                className="absolute inset-0 w-full h-full object-cover"
                            />
                        ) : (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span
                                    className="vesper-display"
                                    style={{
                                        fontSize: 56,
                                        color: 'rgba(93,200,255,0.18)',
                                    }}
                                >
                                    {(it.title || '?')[0]}
                                </span>
                            </div>
                        )}
                        <div
                            className="absolute inset-x-0 bottom-0 h-2/5 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(180deg, rgba(6,8,15,0) 0%, rgba(6,8,15,0.93) 78%, var(--vesper-bg-0) 100%)',
                            }}
                        />
                        <div className="absolute inset-x-0 bottom-0 p-3">
                            <div
                                className="font-sans"
                                style={{
                                    fontSize: 'clamp(13px, 0.95vw, 16px)',
                                    fontWeight: 600,
                                    lineHeight: 1.15,
                                    color: 'var(--vesper-text)',
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                }}
                            >
                                {it.title}
                            </div>
                            {(it.year || it.rating) && (
                                <div
                                    className="vesper-mono mt-1"
                                    style={{
                                        fontSize: 'clamp(9px, 0.6vw, 11px)',
                                        letterSpacing: '0.18em',
                                        textTransform: 'uppercase',
                                        color: 'var(--vesper-text-2)',
                                    }}
                                >
                                    {[it.year, it.rating && `★ ${it.rating}`]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </div>
                            )}
                        </div>
                    </button>
                ))}
            </div>
        </section>
    );
}
