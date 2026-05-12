/**
 * Live TV (Xtream Codes) client.
 *
 * The provider DNS is hardcoded server-side (see backend/.env →
 * LIVETV_HOST / PORT / SCHEME) and surfaced via `/api/livetv/config`
 * so the UI never displays it as text.  When the backend's
 * datacentre IP is blocked by the provider (the default for most
 * commercial IPTV servers) the client falls back to fetching the
 * Xtream endpoints DIRECTLY from the TV box's residential IP — same
 * trick we already use for Torrentio streams.
 *
 * Only the end-user's username + password live in localStorage.
 */
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api/livetv`;

const KEY_CREDS = 'onnowtv-livetv-creds-v1';
const KEY_FAVS = 'onnowtv-livetv-favs-v1';

// -------- credentials ----------
export function getCreds() {
    try {
        const raw = localStorage.getItem(KEY_CREDS);
        if (!raw) return null;
        const p = JSON.parse(raw);
        if (p && p.username && p.password) return p;
    } catch {
        /* ignore */
    }
    return null;
}

export function saveCreds(username, password) {
    localStorage.setItem(
        KEY_CREDS,
        JSON.stringify({ username, password, savedAt: Date.now() })
    );
}

export function clearCreds() {
    localStorage.removeItem(KEY_CREDS);
}

// -------- favorites ----------
export function getFavorites() {
    try {
        const raw = localStorage.getItem(KEY_FAVS);
        const a = raw ? JSON.parse(raw) : [];
        return Array.isArray(a) ? a : [];
    } catch {
        return [];
    }
}

export function isFavorite(streamId) {
    return getFavorites().some((f) => String(f.stream_id) === String(streamId));
}

export function toggleFavorite(channel) {
    const list = getFavorites();
    const id = String(channel.stream_id);
    const i = list.findIndex((f) => String(f.stream_id) === id);
    if (i >= 0) list.splice(i, 1);
    else
        list.unshift({
            stream_id: channel.stream_id,
            name: channel.name,
            stream_icon: channel.stream_icon,
            category_id: channel.category_id,
            num: channel.num,
        });
    localStorage.setItem(KEY_FAVS, JSON.stringify(list));
    return list;
}

// -------- provider host ----------
let _hostCache = null;
export async function getHost() {
    if (_hostCache) return _hostCache;
    const res = await axios.get(`${API}/config`, { timeout: 8000 });
    _hostCache = res.data; // {scheme, host, port, base, defaultUsername, defaultPassword}
    return _hostCache;
}

/**
 * Server-provided default credentials (hidden from UI source code,
 * lives in backend/.env).  Returned only if configured.
 */
export async function getDefaults() {
    try {
        const c = await getHost();
        if (c?.defaultUsername && c?.defaultPassword) {
            return {
                username: c.defaultUsername,
                password: c.defaultPassword,
            };
        }
    } catch {
        /* ignore */
    }
    return null;
}

// -------- low-level: hit Xtream direct from the box ----------
async function _directGet(creds, action, extra = {}) {
    const host = await getHost();
    const url = `${host.base}/player_api.php`;
    const params = {
        username: creds.username,
        password: creds.password,
        ...(action ? { action } : {}),
        ...extra,
    };
    const res = await axios.get(url, { params, timeout: 15000 });
    return res.data;
}

// -------- auth ----------
export async function authenticate(username, password) {
    // Try backend first (cheap if backend is allowed); fall back to direct.
    try {
        const r = await axios.get(`${API}/auth`, {
            params: { username, password },
            timeout: 8000,
        });
        if (r.data?.ok && r.data?.direct === false) {
            return { ok: true, user_info: r.data.user_info };
        }
    } catch {
        /* ignore — try direct */
    }
    // Direct fallback (residential IP on the TV box).
    try {
        const data = await _directGet({ username, password }, null);
        const ui = data?.user_info;
        if (ui && (ui.auth === 1 || ui.auth === '1')) {
            return { ok: true, user_info: ui, server_info: data?.server_info };
        }
        // Server reachable + responded with auth=0 → genuine bad creds.
        const msg =
            ui?.message ||
            data?.message ||
            'Invalid credentials. Double-check your username and password.';
        throw new Error(msg);
    } catch (e) {
        // axios "Network Error" / timeout → server unreachable from
        // THIS network (typical when running inside a corporate / VPN
        // / datacentre context).  We can't truly verify, so we accept
        // the credentials and let the guide attempt to load.  The
        // guide will show its own error states if everything fails.
        const offline =
            e?.code === 'ECONNABORTED' ||
            e?.message === 'Network Error' ||
            /timeout/i.test(e?.message || '') ||
            /Network Error/i.test(e?.message || '');
        if (offline) {
            return { ok: true, unverified: true };
        }
        throw e;
    }
}

// -------- categories / streams / epg ----------
export async function getLiveCategories(creds) {
    try {
        const r = await axios.get(`${API}/categories`, {
            params: { username: creds.username, password: creds.password },
            timeout: 8000,
        });
        if (r.data?.direct === false) return r.data.categories || [];
    } catch {
        /* fallback to direct */
    }
    const data = await _directGet(creds, 'get_live_categories');
    return Array.isArray(data) ? data : [];
}

export async function getLiveStreams(creds, categoryId = null) {
    try {
        const r = await axios.get(`${API}/streams`, {
            params: {
                username: creds.username,
                password: creds.password,
                ...(categoryId ? { category_id: categoryId } : {}),
            },
            timeout: 12000,
        });
        if (r.data?.direct === false) return r.data.streams || [];
    } catch {
        /* direct */
    }
    const extra = categoryId ? { category_id: categoryId } : {};
    const data = await _directGet(creds, 'get_live_streams', extra);
    return Array.isArray(data) ? data : [];
}

export async function getShortEpg(creds, streamId, limit = 4) {
    try {
        const r = await axios.get(`${API}/short-epg`, {
            params: {
                username: creds.username,
                password: creds.password,
                stream_id: streamId,
                limit,
            },
            timeout: 8000,
        });
        if (r.data?.direct === false) return r.data.epg || [];
    } catch {
        /* direct */
    }
    const data = await _directGet(creds, 'get_short_epg', {
        stream_id: streamId,
        limit,
    });
    return data?.epg_listings || [];
}

/**
 * Full-day EPG for a single channel (24-72 h).  Used by the vertical
 * EPG panel and the horizontal grid overlay.  Aggressively cached
 * in-memory for the lifetime of the session so flipping back to a
 * channel is instant.
 */
const _fullEpgCache = new Map();
const FULL_EPG_TTL_MS = 5 * 60_000; // 5 min

export async function getFullEpg(creds, streamId) {
    const cached = _fullEpgCache.get(streamId);
    if (cached && Date.now() - cached.t < FULL_EPG_TTL_MS) {
        return cached.data;
    }
    let list = [];
    try {
        const r = await axios.get(`${API}/full-epg`, {
            params: {
                username: creds.username,
                password: creds.password,
                stream_id: streamId,
            },
            timeout: 12000,
        });
        if (r.data?.direct === false) list = r.data.epg || [];
    } catch {
        /* direct */
    }
    if (list.length === 0) {
        try {
            const data = await _directGet(creds, 'get_simple_data_table', {
                stream_id: streamId,
            });
            list = data?.epg_listings || [];
        } catch {
            list = [];
        }
    }
    _fullEpgCache.set(streamId, { t: Date.now(), data: list });
    return list;
}

export function clearEpgCache() {
    _fullEpgCache.clear();
}

// Xtream EPG titles + descriptions are base64-encoded.
function _b64decode(s) {
    try {
        if (!s) return '';
        return decodeURIComponent(escape(atob(s)));
    } catch {
        try {
            return atob(s);
        } catch {
            return s;
        }
    }
}

export function decodeEpg(item) {
    if (!item) return null;
    const start = Number(item.start_timestamp || 0) * 1000;
    const end = Number(item.stop_timestamp || 0) * 1000;
    return {
        title: _b64decode(item.title),
        description: _b64decode(item.description),
        start,
        end,
        duration: end - start,
        nowMs: Date.now(),
    };
}

// -------- stream URL ----------
export async function getStreamUrl(creds, streamId, ext = 'm3u8') {
    const host = await getHost();
    // Xtream live URL pattern.  `.m3u8` is HLS (preferred for in-page
    // HTML5 video), `.ts` is raw MPEG-TS (preferred for libVLC).
    return `${host.base}/live/${encodeURIComponent(
        creds.username
    )}/${encodeURIComponent(creds.password)}/${streamId}.${ext}`;
}
