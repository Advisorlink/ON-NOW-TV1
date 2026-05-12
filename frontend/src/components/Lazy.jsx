import React, { useEffect, useRef, useState } from 'react';

/**
 * Mounts its children only when the placeholder enters (or comes
 * within ~600px of) the viewport.  Renders a same-height skeleton
 * placeholder so layout stays stable.
 *
 * This is a critical perf win for HK1: 5+ shelves * 20+ posters each
 * means 100+ off-screen <img> tags decoding on mount.  Deferring all
 * but the first 1–2 shelves cuts initial paint by ~3x on cheap boxes.
 */
export default function Lazy({
    minHeight = 300,
    rootMargin = '1200px 0px',
    eager = false,
    // Hard guarantee: even if the IntersectionObserver never fires
    // (e.g. on a TV box where the user has no way to scroll past the
    // last focusable element to bring this placeholder into view),
    // mount the children after this many ms.  This is the key fix
    // for the "can't scroll past Popular Movies" bug on Android TV:
    // with only a D-pad, focus can't move into a placeholder that
    // has no focusable children, so the IO never triggers.
    revealAfter = 1500,
    children,
}) {
    const ref = useRef(null);
    const [shown, setShown] = useState(eager);

    useEffect(() => {
        if (shown) return;
        const el = ref.current;

        // Guaranteed reveal — fires no matter what, so the TV box
        // user is never stranded.  IntersectionObserver below is
        // just a FAST PATH for when the user does scroll early.
        const fallback = setTimeout(() => setShown(true), revealAfter);

        if (!el || typeof IntersectionObserver === 'undefined') {
            return () => clearTimeout(fallback);
        }
        const io = new IntersectionObserver(
            (entries) => {
                for (const e of entries) {
                    if (e.isIntersecting) {
                        setShown(true);
                        io.disconnect();
                        return;
                    }
                }
            },
            { rootMargin }
        );
        io.observe(el);
        return () => {
            clearTimeout(fallback);
            io.disconnect();
        };
    }, [shown, rootMargin, revealAfter]);

    if (shown) return children;
    return (
        <div
            ref={ref}
            aria-hidden="true"
            style={{
                width: '100%',
                minHeight,
                contain: 'layout paint',
            }}
        />
    );
}
