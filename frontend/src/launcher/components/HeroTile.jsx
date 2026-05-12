import React from 'react';

/**
 * Apple-TV style full-bleed featured backdrop with a title-art
 * block in the top-left corner.  Pure presentation — no focusable
 * elements live here.  The user interacts with the dock icons.
 *
 * When no featured tile has a backdrop image, this renders an
 * empty dark scrim so the dock floats on solid black (matches the
 * "settings focused" Apple-TV state).
 */
export default function HeroBackdrop({ tile, fallback }) {
    const bg = tile?.bg || tile?.background || fallback;
    return (
        <div className="l-hero" data-testid="launcher-hero">
            {bg && (
                <div
                    className="l-hero-art l-fade"
                    key={bg}
                    style={{
                        backgroundImage: `url(${bg})`,
                        animation: 'l-bg-fade 700ms ease-out both',
                    }}
                    aria-hidden="true"
                />
            )}
            <div className="l-hero-scrim" aria-hidden="true" />

            {tile?.title && tile?.bg && (
                <div className="l-title-block">
                    <h1
                        className="l-title-art"
                        style={{
                            fontSize: 'clamp(56px, 5.8vw, 96px)',
                            color: '#FFFFFF',
                            textShadow: '0 6px 22px rgba(0,0,0,0.55)',
                        }}
                    >
                        {(tile.title || '')
                            .split(' ')
                            .map((w, i) => (
                                <React.Fragment key={i}>
                                    {w}
                                    {i < tile.title.split(' ').length - 1 && <br />}
                                </React.Fragment>
                            ))}
                    </h1>
                </div>
            )}
        </div>
    );
}
