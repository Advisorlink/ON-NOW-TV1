/**
 * Tile catalogue v3 — brand-blocks (Apple-TV-class), not image cards.
 *
 * Each tile carries the metadata the admin portal will eventually
 * push from the backend:
 *   brand   the colour identity used on the tile face
 *   gradient deep → bright gradient stops (top-left → bottom-right)
 *   logoKind which built-in logo / wordmark to render
 *   vip      golden ribbon overlay
 *   bg       cinematic backdrop used WHEN this tile is featured in the hero
 *
 * "logoKind" values currently supported by <TileLogo>:
 *   'onnow' · 'music' · 'live' · 'youtube' · 'speedtest'
 */
export const featuredTiles = [
    {
        id: 'onnow-v2',
        title: 'ON NOW TV V2',
        eyebrow: 'Headline · all your entertainment',
        synopsis:
            'Movies, TV shows and 14,000+ live channels — your full catalogue, your full guide, every device.',
        logoKind: 'onnow',
        brand: '#5DC8FF',
        gradient: ['#0A1126', '#0D2B4F', '#155A8F'],
        bg: 'https://images.unsplash.com/photo-1574267432553-4b4628081c31?auto=format&fit=crop&w=1600&q=80',
        vip: true,
        targetPackage: 'tv.vesper.app',
        currentVersion: '1.0.0',
        latestVersion: '1.1.0',
        cta: 'Watch now',
        ctaAccent: '#5DC8FF',
    },
    {
        id: 'music',
        title: 'Music',
        eyebrow: 'Featured · YouTube Music',
        synopsis:
            'YouTube Music unlocked for you. No ads, no limits, just pure music. Karaoke included.',
        logoKind: 'music',
        brand: '#FF2D55',
        gradient: ['#1E0512', '#5E0A1E', '#FF2D55'],
        bg: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1600&q=80',
        vip: false,
        targetPackage: 'com.google.android.apps.youtube.music',
        cta: 'Start listening',
        ctaAccent: '#FF2D55',
    },
    {
        id: 'live-tv',
        title: 'LIVE TV',
        eyebrow: 'Channels · sports · news',
        synopsis:
            '14,000+ live channels, instant zapping with hardened DNS — sports, news and entertainment, around the clock.',
        logoKind: 'live',
        brand: '#7C4DFF',
        gradient: ['#100425', '#2B1366', '#5B33C7'],
        bg: 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?auto=format&fit=crop&w=1600&q=80',
        vip: true,
        targetPackage: 'tv.vesper.app',
        intent: 'livetv',
        cta: 'Open guide',
        ctaAccent: '#B6C2FF',
    },
    {
        id: 'youtube',
        title: 'YouTube',
        eyebrow: 'Video · live · creators',
        synopsis:
            'Music, vlogs and the world’s biggest video library — sign in to bring your subs across.',
        logoKind: 'youtube',
        brand: '#FF0033',
        gradient: ['#1A0000', '#660014', '#FF0033'],
        bg: 'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=1600&q=80',
        vip: false,
        targetPackage: 'com.google.android.youtube.tv',
        cta: 'Open',
        ctaAccent: '#FF3355',
    },
    {
        id: 'speed-test',
        title: 'Speed Test',
        eyebrow: 'Network · diagnostics',
        synopsis:
            'Down/up speed, latency and jitter — check your connection before a big stream.',
        logoKind: 'speedtest',
        brand: '#00D9CC',
        gradient: ['#031A1F', '#0A4D55', '#00D9CC'],
        bg: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80',
        vip: false,
        targetPackage: '__internal_speedtest__',
        cta: 'Run test',
        ctaAccent: '#7CF3E6',
    },
];

export const notifications = [
    {
        id: 'welcome-1',
        title: 'Welcome to OnNow',
        body: 'Press OK on the hero to open the featured app.',
        kind: 'info',
    },
];
