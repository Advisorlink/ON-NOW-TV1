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
const KEY_REMINDERS = 'onnowtv-livetv-reminders-v1';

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
export function getFavorites() {    try {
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

// -------- reminders ----------
// A reminder ties a future EPG entry to its channel.  Stored as
// {id, streamId, channelName, channelIcon, title, start, end}.
// Background tick (in LiveTV page) fires a toast / native intent
// 1 min before `start`.
function _reminderId(streamId, start) {
    return `${streamId}:${start}`;
}

export function getReminders() {
    try {
        const raw = localStorage.getItem(KEY_REMINDERS);
        const a = raw ? JSON.parse(raw) : [];
        return Array.isArray(a) ? a : [];
    } catch {
        return [];
    }
}

export function isReminderSet(streamId, start) {
    const id = _reminderId(streamId, start);
    return getReminders().some((r) => r.id === id);
}

export function toggleReminder(channel, program) {
    if (!channel || !program?.start) return getReminders();
    const id = _reminderId(channel.stream_id, program.start);
    const list = getReminders().filter((r) => r.id !== id);
    if (list.length === getReminders().length) {
        // not present → add
        list.push({
            id,
            streamId: channel.stream_id,
            channelName: channel.name,
            channelIcon: channel.stream_icon || '',
            title: program.title || '',
            description: program.description || '',
            start: program.start,
            end: program.end,
        });
    }
    // Clean out any reminders for past programs.
    const fresh = list.filter((r) => r.end > Date.now() - 60_000);
    _safeWriteReminders(fresh);
    return fresh;
}

// Write reminders with quota-exceeded recovery.  EPG entries can
// dominate localStorage (100 channels × tens of KB) — if the box's
// WebView is at its 5 MB limit even a 200-byte reminder write will
// throw.  We retry after evicting EPG (which can be re-fetched).
function _safeWriteReminders(list) {
    const payload = JSON.stringify(list);
    try {
        localStorage.setItem(KEY_REMINDERS, payload);
        return;
    } catch (e) {
        // Free up space by dumping cached EPG and try again.
        try {
            for (const k of Object.keys(localStorage)) {
                if (k.startsWith('onnowtv-livetv-epg-')) {
                    localStorage.removeItem(k);
                }
            }
        } catch {
            /* ignore */
        }
        try {
            localStorage.setItem(KEY_REMINDERS, payload);
            return;
        } catch {
            /* fall through */
        }
        // Last resort: drop the cached all-channels + per-category
        // streams (re-fetched in a few seconds on next nav) and
        // retry one final time.
        try {
            for (const k of Object.keys(localStorage)) {
                if (k.startsWith('onnowtv-livetv-streams-')) {
                    localStorage.removeItem(k);
                }
            }
            localStorage.setItem(KEY_REMINDERS, payload);
        } catch {
            // Storage truly full — keep reminders in memory only
            // (state is the source of truth for the current session).
            // eslint-disable-next-line no-console
            console.warn('[livetv] reminders write failed (quota full)');
        }
    }
}

export function pruneReminders() {
    const list = getReminders().filter((r) => r.end > Date.now() - 60_000);
    _safeWriteReminders(list);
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
    const cached = getCachedCategories();
    if (cached && cached.length) {
        // Refresh in the background; return cache immediately.
        void _refreshCategories(creds);
        return cached;
    }
    return await _refreshCategories(creds);
}

async function _refreshCategories(creds) {
    let list = [];
    try {
        const r = await axios.get(`${API}/categories`, {
            params: { username: creds.username, password: creds.password },
            timeout: 8000,
        });
        if (r.data?.direct === false) list = r.data.categories || [];
    } catch {
        /* fallback to direct */
    }
    if (list.length === 0) {
        try {
            const data = await _directGet(creds, 'get_live_categories');
            list = Array.isArray(data) ? data : [];
        } catch {
            /* keep empty */
        }
    }
    if (list.length) setCachedCategories(list);
    return list;
}

export async function getLiveStreams(creds, categoryId = null) {
    const key = categoryId || '__all__';
    const cached = getCachedStreams(key);
    if (cached && cached.length) {
        void _refreshStreams(creds, categoryId, key);
        return cached;
    }
    return await _refreshStreams(creds, categoryId, key);
}

async function _refreshStreams(creds, categoryId, key) {
    let list = [];
    try {
        const r = await axios.get(`${API}/streams`, {
            params: {
                username: creds.username,
                password: creds.password,
                ...(categoryId ? { category_id: categoryId } : {}),
            },
            timeout: 12000,
        });
        if (r.data?.direct === false) list = r.data.streams || [];
    } catch {
        /* direct */
    }
    if (list.length === 0) {
        const extra = categoryId ? { category_id: categoryId } : {};
        try {
            const data = await _directGet(creds, 'get_live_streams', extra);
            list = Array.isArray(data) ? data : [];
        } catch {
            /* keep empty */
        }
    }
    if (list.length) setCachedStreams(key, list);
    return list;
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
 * EPG panel and the horizontal grid overlay.  Cached aggressively
 * (5 min in-memory + 30 min in localStorage) so flipping back to a
 * channel is instant and the full guide is snappy after the first
 * load — mirrors TiviMate's "slow first sign-in, instant after"
 * behaviour.
 */
const _fullEpgCache = new Map();
const FULL_EPG_TTL_MS = 5 * 60_000; // 5 min in-memory
const FULL_EPG_DISK_TTL_MS = 30 * 60_000; // 30 min on disk
const EPG_DISK_KEY = (sid) => `onnowtv-livetv-epg-${sid}`;

function _loadEpgFromDisk(streamId) {
    try {
        const raw = localStorage.getItem(EPG_DISK_KEY(streamId));
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (!obj || !Array.isArray(obj.data)) return null;
        if (Date.now() - obj.t > FULL_EPG_DISK_TTL_MS) return null;
        return obj;
    } catch {
        return null;
    }
}

function _saveEpgToDisk(streamId, data) {
    try {
        localStorage.setItem(
            EPG_DISK_KEY(streamId),
            JSON.stringify({ t: Date.now(), data })
        );
    } catch {
        // localStorage full — drop oldest EPG entries.
        try {
            for (const k of Object.keys(localStorage)) {
                if (k.startsWith('onnowtv-livetv-epg-')) {
                    localStorage.removeItem(k);
                }
            }
            localStorage.setItem(
                EPG_DISK_KEY(streamId),
                JSON.stringify({ t: Date.now(), data })
            );
        } catch {
            /* give up */
        }
    }
}

export async function getFullEpg(creds, streamId) {
    // 1) Hot in-memory hit
    const hot = _fullEpgCache.get(streamId);
    if (hot && Date.now() - hot.t < FULL_EPG_TTL_MS) {
        return hot.data;
    }
    // 2) Warm disk hit — hydrate memory + return synchronously
    const disk = _loadEpgFromDisk(streamId);
    if (disk) {
        _fullEpgCache.set(streamId, disk);
        return disk.data;
    }
    // 3) Cold fetch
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
    _saveEpgToDisk(streamId, list);
    return list;
}

export function clearEpgCache() {
    _fullEpgCache.clear();
    try {
        for (const k of Object.keys(localStorage)) {
            if (k.startsWith('onnowtv-livetv-epg-')) {
                localStorage.removeItem(k);
            }
        }
    } catch {
        /* ignore */
    }
}

// ----- Categories + streams disk cache (6 h TTL) -----
const CATS_DISK_KEY = 'onnowtv-livetv-cats-v1';
const STREAMS_DISK_KEY = (catId) => `onnowtv-livetv-streams-${catId}`;
const META_TTL_MS = 6 * 60 * 60_000;

function _diskGet(key) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (!obj || Date.now() - obj.t > META_TTL_MS) return null;
        return obj.data;
    } catch {
        return null;
    }
}

function _diskSet(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify({ t: Date.now(), data }));
    } catch {
        /* ignore */
    }
}

export function getCachedCategories() {
    return _diskGet(CATS_DISK_KEY);
}
export function setCachedCategories(list) {
    _diskSet(CATS_DISK_KEY, list);
}
export function getCachedStreams(categoryId) {
    return _diskGet(STREAMS_DISK_KEY(categoryId));
}
export function setCachedStreams(categoryId, list) {
    _diskSet(STREAMS_DISK_KEY(categoryId), list);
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

// -------- TMDB backdrop lookup for hero fan-art ----------
const _backdropCache = new Map();

export async function getProgramBackdrop(title) {
    const t = (title || '').trim();
    if (!t) return null;
    if (_backdropCache.has(t)) return _backdropCache.get(t);
    try {
        const r = await axios.get(`${API}/backdrop`, {
            params: { q: t },
            timeout: 8000,
        });
        const url = r.data?.backdrop || null;
        _backdropCache.set(t, url);
        return url;
    } catch {
        _backdropCache.set(t, null);
        return null;
    }
}
