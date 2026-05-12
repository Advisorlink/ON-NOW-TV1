/**
 * Tile catalogue — Apple-TV dock app palette.
 *
 *   tileFill    flat brand colour for the square icon face
 *   bg          full-bleed featured artwork shown behind the dock
 *               when this tile is focused (admin-uploaded in prod)
 */
export const fallbackTiles = [
    {
        id: 'onnow-v2',
        title: 'ON NOW TV V2',
        eyebrow: 'Featured · all your entertainment',
        synopsis:
            'Movies, TV shows and 14,000+ live channels — your full catalogue, your full guide, every device.',
        logoKind: 'onnow',
        brand: '#5DC8FF',
        tileFill: '#0B1B2E',
        bg: 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?auto=format&fit=crop&w=1920&q=85',
        vip: true,
        targetPackage: 'tv.vesper.app',
        cta: 'Watch now',
        ctaAccent: '#5DC8FF',
        order: 1,
    },
    {
        id: 'music',
        title: 'Music',
        eyebrow: 'YouTube Music · unlocked',
        synopsis:
            'YouTube Music unlocked for you. No ads, no limits, just pure music — karaoke included.',
        logoKind: 'music',
        brand: '#FF2D55',
        tileFill: '#FF2D55',
        bg: 'https://images.unsplash.com/photo-1493676304819-0d7a8d026dcf?auto=format&fit=crop&w=1920&q=85',
        vip: false,
        targetPackage: 'com.google.android.apps.youtube.music',
        cta: 'Start listening',
        ctaAccent: '#FF2D55',
        order: 2,
    },
    {
        id: 'live-tv',
        title: 'LIVE TV',
        eyebrow: 'Channels · sports · news',
        synopsis:
            '14,000+ live channels with instant zapping and hardened DNS. Sports, news and entertainment, around the clock.',
        logoKind: 'live',
        brand: '#7C4DFF',
        tileFill: '#5B2DDB',
        bg: 'https://images.unsplash.com/photo-1577223625816-7546f13df25d?auto=format&fit=crop&w=1920&q=85',
        vip: true,
        targetPackage: 'tv.vesper.app',
        cta: 'Open guide',
        ctaAccent: '#C6B1FF',
        order: 3,
    },
    {
        id: 'youtube',
        title: 'YouTube',
        eyebrow: 'Video · live · creators',
        synopsis:
            'Music, vlogs and the world’s biggest video library — sign in to bring your subs across.',
        logoKind: 'youtube',
        brand: '#FF0033',
        tileFill: '#FF0033',
        bg: 'https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=1920&q=85',
        vip: false,
        targetPackage: 'com.google.android.youtube.tv',
        cta: 'Open',
        ctaAccent: '#FF3D6A',
        order: 4,
    },
    {
        id: 'speed-test',
        title: 'Speed Test',
        eyebrow: 'Network · diagnostics',
        synopsis:
            'Down/up speed, latency and jitter — check your connection before a big stream.',
        logoKind: 'speedtest',
        brand: '#00D9CC',
        tileFill: '#00B5AD',
        bg: 'https://images.unsplash.com/photo-1639152201720-5e536d254d81?auto=format&fit=crop&w=1920&q=85',
        vip: false,
        targetPackage: '__internal_speedtest__',
        cta: 'Run test',
        ctaAccent: '#6BFFB8',
        order: 5,
    },
];

export const notifications = [];
