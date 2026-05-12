/**
 * Tile catalogue v4 — FUN edition.
 *
 *   • Vibrant cinematic backdrops (concert lasers, stadium lights,
 *     RGB streamer setups, cyberpunk circuits)
 *   • More saturated brand gradients
 *   • Hero CTA accent matches each tile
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
        gradient: ['#03101F', '#0C3E7A', '#3DA8FF'],
        // Cinematic neon city / marquee — way more vibrant than seats
        bg: 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?auto=format&fit=crop&w=1920&q=85',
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
            'YouTube Music unlocked for you. No ads, no limits, just pure music — karaoke included.',
        logoKind: 'music',
        brand: '#FF3DE9',
        gradient: ['#1B0420', '#7A0E6B', '#FF3DE9'],
        // Concert with lasers / pink-magenta lights
        bg: 'https://images.unsplash.com/photo-1493676304819-0d7a8d026dcf?auto=format&fit=crop&w=1920&q=85',
        vip: false,
        targetPackage: 'com.google.android.apps.youtube.music',
        cta: 'Start listening',
        ctaAccent: '#FF3DE9',
    },
    {
        id: 'live-tv',
        title: 'LIVE TV',
        eyebrow: 'Channels · sports · news',
        synopsis:
            '14,000+ live channels, instant zapping with hardened DNS — sports, news and entertainment, around the clock.',
        logoKind: 'live',
        brand: '#A06BFF',
        gradient: ['#0E0428', '#3A1A86', '#A06BFF'],
        // Stadium lights at night
        bg: 'https://images.unsplash.com/photo-1577223625816-7546f13df25d?auto=format&fit=crop&w=1920&q=85',
        vip: true,
        targetPackage: 'tv.vesper.app',
        intent: 'livetv',
        cta: 'Open guide',
        ctaAccent: '#C6B1FF',
    },
    {
        id: 'youtube',
        title: 'YouTube',
        eyebrow: 'Video · live · creators',
        synopsis:
            'Music, vlogs and the world’s biggest video library — sign in to bring your subs across.',
        logoKind: 'youtube',
        brand: '#FF1A4D',
        gradient: ['#1B0008', '#7A0020', '#FF1A4D'],
        // Streamer RGB / creator setup
        bg: 'https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=1920&q=85',
        vip: false,
        targetPackage: 'com.google.android.youtube.tv',
        cta: 'Open',
        ctaAccent: '#FF3D6A',
    },
    {
        id: 'speed-test',
        title: 'Speed Test',
        eyebrow: 'Network · diagnostics',
        synopsis:
            'Down/up speed, latency and jitter — check your connection before a big stream.',
        logoKind: 'speedtest',
        brand: '#6BFFB8',
        gradient: ['#02201C', '#0E5D4D', '#6BFFB8'],
        // Cyberpunk circuit board / network viz
        bg: 'https://images.unsplash.com/photo-1639152201720-5e536d254d81?auto=format&fit=crop&w=1920&q=85',
        vip: false,
        targetPackage: '__internal_speedtest__',
        cta: 'Run test',
        ctaAccent: '#6BFFB8',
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
