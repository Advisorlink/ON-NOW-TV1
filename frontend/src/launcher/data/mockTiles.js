/**
 * Tile catalogue — temporary mock data used by the prototype.
 *
 * Once the admin portal is in place this list will come from
 *   GET /api/launcher/tiles
 * and be cached locally with the same disk-cache pattern we use
 * for the rest of the platform.
 *
 * Each tile is the FULL document the admin portal will create:
 *   id           stable slug, used as data-testid and React key
 *   title        large label
 *   eyebrow      short uppercase label above the title
 *   synopsis     one or two sentences shown under the title
 *   accent       per-tile accent colour for the focused state
 *                (falls back to the global ember accent)
 *   background   landscape image (16:9-ish) for the tile back-plate
 *   logo         optional centred logo, drawn on top of the bg
 *   targetPackage Android package id the launcher will start
 *   targetIntent  optional explicit intent (deep-link the app)
 *   currentVersion / latestVersion  used by the update checker
 */
export const heroTile = {
    id: 'onnow-v2',
    title: 'ON NOW TV V2',
    eyebrow: 'Headline · all your entertainment',
    synopsis:
        'Movies, TV shows and 14,000+ live channels — your full catalogue, your full guide, every device.',
    accent: '#FF9E3D',
    background:
        'https://images.unsplash.com/photo-1574267432553-4b4628081c31?auto=format&fit=crop&w=1600&q=80',
    targetPackage: 'tv.vesper.app',
    currentVersion: '1.0.0',
    latestVersion: '1.1.0',
    badge: 'UPDATE AVAILABLE',
};

export const secondaryTiles = [
    {
        id: 'youtube',
        title: 'YouTube',
        eyebrow: 'Streaming',
        synopsis:
            'Music, vlogs and the world’s biggest video library — sign in to bring your subs across.',
        accent: '#FF4D4D',
        background:
            'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=80',
        targetPackage: 'com.google.android.youtube.tv',
    },
    {
        id: 'music',
        title: 'Music',
        eyebrow: 'Audio',
        synopsis: 'Every track in your library, lossless playback, no ads.',
        accent: '#E5C07B',
        background:
            'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
        targetPackage: 'com.spotify.tv.android',
    },
    {
        id: 'browser',
        title: 'Browser',
        eyebrow: 'Web',
        synopsis: 'Search the web, voice or keyboard, full desktop view.',
        accent: '#5DC8FF',
        background:
            'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
        targetPackage: 'com.android.chrome',
    },
    {
        id: 'apps',
        title: 'All apps',
        eyebrow: 'Library',
        synopsis: 'Everything you’ve installed, sorted the way you like it.',
        accent: '#C792EA',
        background:
            'https://images.unsplash.com/photo-1545665277-5937489579f2?auto=format&fit=crop&w=1200&q=80',
        targetPackage: '__internal_apps_drawer__',
    },
    {
        id: 'settings',
        title: 'Settings',
        eyebrow: 'System',
        synopsis: 'Network, display, storage and accounts.',
        accent: '#94A3B8',
        background:
            'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
        targetPackage: '__internal_settings__',
    },
];

export const promo = {
    id: 'promo-tvbox-feb',
    eyebrow: 'New · February release',
    title: 'OnNow Pro Box — now shipping',
    body: 'Pre-loaded, set up, plug-and-play. Free UK delivery this week.',
    cta: 'Order yours',
    background:
        'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=1600&q=80',
    accent: '#FF9E3D',
    href: 'https://onnowtv.example/orders',
};

export const notifications = [
    {
        id: 'welcome-1',
        title: 'Welcome to OnNow',
        body: 'Press OK on the headline tile to start watching.',
        kind: 'info',
    },
];
