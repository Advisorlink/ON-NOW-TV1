import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
    Upload,
    Save,
    RefreshCw,
    Plus,
    Trash2,
    Image as ImageIcon,
    Package,
    ExternalLink,
    GripVertical,
    Maximize2,
    Minimize2,
} from 'lucide-react';
import useFullscreen from '@/hooks/useFullscreen';
import './admin.css';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api/launcher`;

/**
 * Notify any open launcher tabs that tiles changed so they
 * refresh immediately instead of waiting for the 8 s poll.
 *   • Same-tab: dispatch a CustomEvent
 *   • Same browser, other tab: bump a localStorage key
 *     (the launcher listens to the `storage` event)
 */
function broadcastTilesUpdated() {
    try {
        window.dispatchEvent(new CustomEvent('onnow-launcher:tiles-updated'));
        // localStorage 'storage' events ONLY fire in OTHER tabs of
        // the same origin, so this is our cross-tab signal.
        localStorage.setItem('onnow-launcher:tick', String(Date.now()));
    } catch (_e) {
        /* private mode etc. — non-fatal */
    }
}

/**
 * Admin portal for the OnNow Launcher.
 *
 * Lists every tile.  Selecting one shows an edit panel where you
 * can change the cover image (drag-drop or click) plus every text
 * field, and upload a new APK for that tile.
 *
 * No auth yet — open at /admin/launcher.
 */
export default function AdminLauncher() {
    const [tiles, setTiles] = useState([]);
    const [activeId, setActiveId] = useState(null);
    const [storage, setStorage] = useState({ files: 0, human: '0 B' });
    const [loading, setLoading] = useState(true);
    const [savedAt, setSavedAt] = useState(0);

    const active = tiles.find((t) => t.id === activeId) || tiles[0];

    const fetchTiles = useCallback(async () => {
        setLoading(true);
        try {
            const [tRes, sRes] = await Promise.all([
                fetch(`${API_BASE}/tiles`, { cache: 'no-store' }),
                fetch(`${API_BASE}/storage`, { cache: 'no-store' }),
            ]);
            const tData = await tRes.json();
            const sData = await sRes.json();
            setTiles(tData.tiles || []);
            setStorage(sData);
            if (!activeId && tData.tiles?.length) setActiveId(tData.tiles[0].id);
        } finally {
            setLoading(false);
        }
    }, [activeId]);

    useEffect(() => {
        fetchTiles();
    }, [fetchTiles]);

    const patchActive = useCallback(
        async (patch) => {
            if (!active) return;
            const res = await fetch(`${API_BASE}/tiles/${active.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(patch),
            });
            if (!res.ok) {
                const t = await res.text();
                window.alert(`Save failed: ${t}`);
                return;
            }
            const updated = await res.json();
            setTiles((list) =>
                list.map((t) => (t.id === updated.id ? updated : t))
            );
            setSavedAt(Date.now());
            broadcastTilesUpdated();
        },
        [active]
    );

    const resetDefaults = useCallback(async () => {
        if (!window.confirm('Reset every tile to the shipped defaults? Edits will be lost.')) return;
        await fetch(`${API_BASE}/tiles/reset`, { method: 'POST' });
        await fetchTiles();
        broadcastTilesUpdated();
    }, [fetchTiles]);

    const deleteTile = useCallback(async () => {
        if (!active) return;
        if (!window.confirm(`Delete tile "${active.title}"?`)) return;
        await fetch(`${API_BASE}/tiles/${active.id}`, { method: 'DELETE' });
        await fetchTiles();
        setActiveId(null);
        broadcastTilesUpdated();
    }, [active, fetchTiles]);

    const createTile = useCallback(async () => {
        const id = window.prompt(
            'New tile id (lowercase, dashes only — e.g. "netflix"):'
        );
        if (!id) return;
        const title = window.prompt('Title:', id) || id;
        const res = await fetch(`${API_BASE}/tiles`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, title, order: tiles.length + 1 }),
        });
        if (!res.ok) {
            window.alert('Failed to create tile');
            return;
        }
        await fetchTiles();
        setActiveId(id);
        broadcastTilesUpdated();
    }, [tiles.length, fetchTiles]);

    /**
     * Drag-and-drop reorder.  We swap LOCALLY first (so the UI is
     * instant) and POST the new id-order to the backend in the
     * background — same UX pattern as Apple TV / Google TV's tile
     * managers.
     */
    const reorder = useCallback(async (fromIdx, toIdx) => {
        if (fromIdx === toIdx) return;
        const next = [...tiles];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        // Re-stamp local `order` so the list stays consistent if
        // the user drags multiple times before the network round-trip.
        const stamped = next.map((t, i) => ({ ...t, order: i + 1 }));
        setTiles(stamped);
        try {
            await fetch(`${API_BASE}/tiles/reorder`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: stamped.map((t) => t.id) }),
            });
            setSavedAt(Date.now());
            broadcastTilesUpdated();
        } catch (e) {
            // eslint-disable-next-line no-console
            console.warn('[admin] reorder failed', e);
            await fetchTiles();
        }
    }, [tiles, fetchTiles]);

    return (
        <div className="ladmin" data-testid="admin-launcher">
            <Header
                onReset={resetDefaults}
                storage={storage}
                savedAt={savedAt}
            />
            {loading && tiles.length === 0 ? (
                <div style={{ color: 'rgba(230,234,242,0.5)', marginTop: 40 }}>
                    Loading…
                </div>
            ) : (
                <div className="ladmin-grid">
                    <div>
                        <div className="ladmin-card">
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: 16,
                            }}
                        >
                            <h2>Tiles</h2>
                            <button
                                className="ladmin-btn"
                                data-testid="admin-create-tile"
                                onClick={createTile}
                            >
                                <Plus size={14} /> Add tile
                            </button>
                        </div>
                        {tiles.map((t, i) => (
                            <TileRow
                                key={t.id}
                                tile={t}
                                index={i}
                                active={t.id === active?.id}
                                onClick={() => setActiveId(t.id)}
                                onReorder={reorder}
                            />
                        ))}
                        <p
                            className="ladmin-sub"
                            style={{ marginTop: 14 }}
                        >
                            Drag the <GripVertical size={11} style={{ display: 'inline', verticalAlign: -1 }} /> handle to reorder tiles —
                            position #1 is leftmost on each shelf.
                        </p>
                        <p
                            className="ladmin-sub"
                            style={{ marginTop: 8, fontSize: 11, opacity: 0.7 }}
                        >
                            Tip: edit the <b>Row</b> field on a tile to put it on a different shelf
                            (e.g. "Streaming", "Live TV", "Tools"). Toggle <b>Featured</b>
                            to add it to the hero carousel at the top of the launcher.
                        </p>
                        </div>
                    </div>

                    {active && (
                        <Editor
                            tile={active}
                            onPatch={patchActive}
                            onDelete={deleteTile}
                            onAfterUpload={fetchTiles}
                        />
                    )}
                </div>
            )}
        </div>
    );
}

/* ───────── header ───────── */
function Header({ onReset, storage, savedAt }) {
    const [savedFlash, setSavedFlash] = useState(false);
    const { isFs, toggle: toggleFs } = useFullscreen();
    useEffect(() => {
        if (!savedAt) return;
        setSavedFlash(true);
        const t = setTimeout(() => setSavedFlash(false), 1500);
        return () => clearTimeout(t);
    }, [savedAt]);
    return (
        <header className="ladmin-header">
            <div>
                <h1>OnNow Launcher · Admin</h1>
                <div className="ladmin-sub">
                    Edit the launcher home screen — text, covers and APK
                    updates push live to every box on next refresh.
                </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="ladmin-saved" data-visible={savedFlash}>
                    Saved ✓
                </span>
                <a
                    className="ladmin-btn"
                    href="/launcher"
                    target="_blank"
                    rel="noreferrer"
                    data-testid="admin-open-launcher"
                >
                    <ExternalLink size={14} /> Open launcher
                </a>
                <button
                    className="ladmin-btn"
                    onClick={onReset}
                    data-testid="admin-reset"
                    title={`Storage in use: ${storage.human}`}
                >
                    <RefreshCw size={14} /> Reset defaults
                </button>
                <button
                    className="ladmin-btn"
                    onClick={toggleFs}
                    data-testid="admin-fullscreen"
                    aria-label={isFs ? 'Exit fullscreen' : 'Enter fullscreen'}
                    title={isFs ? 'Exit fullscreen' : 'Fullscreen'}
                >
                    {isFs ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
            </div>
        </header>
    );
}

/* ───────── tile row ───────── */
function TileRow({ tile, index, active, onClick, onReorder }) {
    const bg = resolveUrl(tile.bg);
    const [dragging, setDragging] = useState(false);
    const [dropOver, setDropOver] = useState(false);

    const handleDragStart = (e) => {
        setDragging(true);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(index));
        // Use the row itself as drag image so it follows the cursor.
        try {
            e.dataTransfer.setDragImage(e.currentTarget, 16, 22);
        } catch (_err) {
            /* Some browsers (Safari) ignore this; non-fatal. */
        }
    };

    return (
        <div
            data-testid={`admin-tile-row-${tile.id}`}
            data-active={active}
            data-dragging={dragging}
            data-drop-over={dropOver}
            className="ladmin-tile-row"
            draggable
            onClick={onClick}
            onDragStart={handleDragStart}
            onDragEnd={() => setDragging(false)}
            onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                setDropOver(true);
            }}
            onDragLeave={() => setDropOver(false)}
            onDrop={(e) => {
                e.preventDefault();
                setDropOver(false);
                const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
                if (!Number.isNaN(from)) onReorder?.(from, index);
            }}
        >
            <span
                className="ladmin-tile-handle"
                title="Drag to reorder"
                onClick={(e) => e.stopPropagation()}
            >
                <GripVertical size={16} />
            </span>
            <div
                className="ladmin-tile-thumb"
                style={{ backgroundImage: bg ? `url(${bg})` : 'none' }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
                <div
                    style={{
                        fontWeight: 600,
                        fontSize: 14,
                        marginBottom: 4,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                    }}
                >
                    {tile.title}{' '}
                    {tile.vip && (
                        <span style={{ color: '#F5C047', marginLeft: 6 }}>
                            ★ VIP
                        </span>
                    )}
                </div>
                <div
                    style={{
                        fontSize: 12,
                        color: 'rgba(230,234,242,0.55)',
                        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                    }}
                >
                    {tile.id} · #{tile.order ?? '—'}
                    {tile.latestVersion &&
                        tile.currentVersion &&
                        tile.latestVersion !== tile.currentVersion && (
                            <span style={{ color: '#FF9E3D', marginLeft: 8 }}>
                                update v{tile.latestVersion} ready
                            </span>
                        )}
                </div>
            </div>
        </div>
    );
}

/* ───────── editor ───────── */
function Editor({ tile, onPatch, onDelete, onAfterUpload }) {
    // Local copy so typing is snappy; we PATCH on blur / explicit save.
    const [draft, setDraft] = useState(tile);
    useEffect(() => setDraft(tile), [tile.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const setField = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
    const dirty = JSON.stringify(draft) !== JSON.stringify(tile);

    const saveAll = () => {
        const patch = {};
        for (const k of Object.keys(draft)) {
            if (draft[k] !== tile[k]) patch[k] = draft[k];
        }
        if (Object.keys(patch).length) onPatch(patch);
    };

    // Ctrl/Cmd+S inside the editor saves — a small power-user nicety
    // that means you never have to scroll to the top to hit Save.
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
                e.preventDefault();
                if (dirty) saveAll();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dirty, draft, tile]);

    return (
        <div className="ladmin-card" style={{ position: 'relative' }}>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 16,
                }}
            >
                <h2>
                    Edit · {tile.title}{' '}
                    {dirty && (
                        <span
                            data-testid="admin-dirty-badge"
                            style={{
                                display: 'inline-block',
                                marginLeft: 10,
                                padding: '2px 10px',
                                fontSize: 11,
                                letterSpacing: '0.16em',
                                textTransform: 'uppercase',
                                borderRadius: 999,
                                background: 'rgba(255, 158, 61, 0.18)',
                                color: '#FFB066',
                                border: '1px solid rgba(255, 158, 61, 0.5)',
                                verticalAlign: 'middle',
                            }}
                        >
                            Unsaved
                        </span>
                    )}
                </h2>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button
                        className="ladmin-btn ladmin-btn-danger"
                        data-testid="admin-tile-delete"
                        onClick={onDelete}
                    >
                        <Trash2 size={14} /> Delete
                    </button>
                    <button
                        className="ladmin-btn ladmin-btn-primary"
                        data-testid="admin-tile-save"
                        onClick={saveAll}
                        disabled={!dirty}
                        style={
                            !dirty
                                ? { opacity: 0.5, cursor: 'not-allowed' }
                                : undefined
                        }
                    >
                        <Save size={14} /> Save changes
                    </button>
                </div>
            </div>

            {/* ─── cover ─── */}
            <CoverUploader
                tile={tile}
                onUploaded={(url) => {
                    onPatch({ bg: url });
                    onAfterUpload?.();
                }}
            />

            <div className="ladmin-field">
                <label>Cover URL (or upload above)</label>
                <input
                    type="text"
                    value={draft.bg || ''}
                    onChange={(e) => setField('bg', e.target.value)}
                    placeholder="https://… or /api/launcher/asset/…"
                    data-testid="admin-tile-bg"
                />
            </div>

            <div className="ladmin-field">
                <label>Title</label>
                <input
                    type="text"
                    value={draft.title || ''}
                    onChange={(e) => setField('title', e.target.value)}
                    data-testid="admin-tile-title"
                />
            </div>

            <div className="ladmin-field">
                <label>Eyebrow (small label above the title)</label>
                <input
                    type="text"
                    value={draft.eyebrow || ''}
                    onChange={(e) => setField('eyebrow', e.target.value)}
                    data-testid="admin-tile-eyebrow"
                />
            </div>

            <div className="ladmin-field">
                <label>Synopsis (body copy on the hero)</label>
                <textarea
                    value={draft.synopsis || ''}
                    onChange={(e) => setField('synopsis', e.target.value)}
                    data-testid="admin-tile-synopsis"
                    rows={3}
                />
            </div>

            <div className="ladmin-field">
                <label>
                    Highlight keywords (coloured in the body, comma-separated)
                </label>
                <input
                    type="text"
                    value={(draft.synopsisHighlights || []).join(', ')}
                    onChange={(e) =>
                        setField(
                            'synopsisHighlights',
                            e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean)
                        )
                    }
                    placeholder="e.g. UNLOCKED, FREE, ad free"
                    data-testid="admin-tile-highlights"
                />
            </div>

            <div className="ladmin-field-inline">
                <div className="ladmin-field">
                    <label>CTA label</label>
                    <input
                        type="text"
                        value={draft.cta || ''}
                        onChange={(e) => setField('cta', e.target.value)}
                        data-testid="admin-tile-cta"
                    />
                </div>
                <div className="ladmin-field">
                    <label>Order (1 = leftmost)</label>
                    <input
                        type="text"
                        inputMode="numeric"
                        value={draft.order ?? 99}
                        onChange={(e) =>
                            setField(
                                'order',
                                parseInt(e.target.value, 10) || 99
                            )
                        }
                    />
                </div>
            </div>

            <div className="ladmin-field-inline">
                <div className="ladmin-field">
                    <label>Brand accent</label>
                    <input
                        type="text"
                        value={draft.brand || '#5DC8FF'}
                        onChange={(e) => setField('brand', e.target.value)}
                    />
                </div>
                <div className="ladmin-field">
                    <label>Icon fill colour</label>
                    <input
                        type="text"
                        value={draft.tileFill || draft.brand || '#5DC8FF'}
                        onChange={(e) => setField('tileFill', e.target.value)}
                        placeholder="hex (e.g. #FF2D55)"
                    />
                </div>
                <div className="ladmin-field">
                    <label>CTA accent</label>
                    <input
                        type="text"
                        value={draft.ctaAccent || '#5DC8FF'}
                        onChange={(e) => setField('ctaAccent', e.target.value)}
                    />
                </div>
                <div className="ladmin-field">
                    <label>Logo style</label>
                    <select
                        value={draft.logoKind || 'onnow'}
                        onChange={(e) => setField('logoKind', e.target.value)}
                    >
                        <option value="onnow">ON NOW TV</option>
                        <option value="music">Music play-button</option>
                        <option value="live">LIVE TV red dot</option>
                        <option value="youtube">YouTube play</option>
                        <option value="speedtest">Speed-test Wi-Fi</option>
                    </select>
                </div>
            </div>

            <div className="ladmin-field-inline">
                <div className="ladmin-field">
                    <label>Target package (Android)</label>
                    <input
                        type="text"
                        value={draft.targetPackage || ''}
                        onChange={(e) =>
                            setField('targetPackage', e.target.value)
                        }
                        placeholder="com.example.app"
                    />
                </div>
                <div className="ladmin-field">
                    <label>VIP badge</label>
                    <select
                        value={draft.vip ? 'yes' : 'no'}
                        onChange={(e) =>
                            setField('vip', e.target.value === 'yes')
                        }
                    >
                        <option value="no">No</option>
                        <option value="yes">Yes — show gold ribbon</option>
                    </select>
                </div>
            </div>

            {/* ─── V2 layout: which shelf, hero membership ─── */}
            <div className="ladmin-field-inline">
                <div className="ladmin-field" style={{ flex: 2 }}>
                    <label>Row (which shelf the tile lives on)</label>
                    <input
                        type="text"
                        value={draft.row || ''}
                        onChange={(e) => setField('row', e.target.value)}
                        placeholder='e.g. "Streaming", "Live TV", "Tools"'
                        data-testid="admin-tile-row"
                        list="admin-row-suggestions"
                    />
                    <datalist id="admin-row-suggestions">
                        <option value="Streaming" />
                        <option value="Live TV" />
                        <option value="Tools" />
                        <option value="Apps" />
                        <option value="Games" />
                        <option value="Music" />
                    </datalist>
                </div>
                <div className="ladmin-field" style={{ flex: 1 }}>
                    <label>Featured in hero carousel</label>
                    <select
                        value={draft.featured ? 'yes' : 'no'}
                        onChange={(e) =>
                            setField('featured', e.target.value === 'yes')
                        }
                        data-testid="admin-tile-featured"
                    >
                        <option value="no">No</option>
                        <option value="yes">Yes — rotate in hero</option>
                    </select>
                </div>
            </div>

            <ApkUploader tile={tile} onUploaded={onAfterUpload} />

            {/* Sticky save bar — slides up from the bottom of the
                viewport whenever there are unsaved changes.  The
                user never has to scroll back up to find the Save
                button (or wonder if a change registered). */}
            {dirty && (
                <div
                    data-testid="admin-sticky-save"
                    className="ladmin-sticky-save"
                >
                    <span className="ladmin-sticky-msg">
                        You have <b>unsaved changes</b> to "{tile.title}"
                    </span>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <button
                            className="ladmin-btn"
                            onClick={() => setDraft(tile)}
                        >
                            Discard
                        </button>
                        <button
                            className="ladmin-btn ladmin-btn-primary"
                            onClick={saveAll}
                            data-testid="admin-tile-save-sticky"
                        >
                            <Save size={14} /> Save changes
                            <span
                                style={{
                                    opacity: 0.6,
                                    fontSize: 11,
                                    marginLeft: 8,
                                }}
                            >
                                ⌘S
                            </span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ───────── cover image uploader ───────── */
function CoverUploader({ tile, onUploaded }) {
    const inputRef = useRef(null);
    const [busy, setBusy] = useState(false);
    const url = resolveUrl(tile.bg);

    const onPick = async (file) => {
        if (!file) return;
        setBusy(true);
        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await fetch(`${API_BASE}/upload`, {
                method: 'POST',
                body: fd,
            });
            if (!res.ok) {
                window.alert(`Upload failed: ${await res.text()}`);
                return;
            }
            const data = await res.json();
            onUploaded(data.url);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="ladmin-field" style={{ marginBottom: 8 }}>
            <label>Cover image (background art)</label>
            <div
                className="ladmin-preview"
                style={url ? { backgroundImage: `url(${url})` } : undefined}
            >
                {!url && (
                    <div className="ladmin-preview-empty">
                        no cover yet — drop or upload an image
                    </div>
                )}
            </div>
            <div
                className="ladmin-uploader"
                data-testid="admin-tile-upload"
                data-busy={busy}
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                    e.preventDefault();
                }}
                onDrop={(e) => {
                    e.preventDefault();
                    onPick(e.dataTransfer.files?.[0]);
                }}
            >
                <Upload size={18} style={{ marginBottom: 4 }} />
                <div style={{ fontWeight: 600, fontSize: 13 }}>
                    {busy ? 'Uploading…' : 'Click or drag a new cover here'}
                </div>
                <div className="ladmin-sub" style={{ marginTop: 4 }}>
                    JPG / PNG / WebP / GIF · up to 12 MB · landscape works
                    best
                </div>
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => onPick(e.target.files?.[0])}
                />
            </div>
        </div>
    );
}

/* ───────── APK uploader ───────── */
function ApkUploader({ tile, onUploaded }) {
    const inputRef = useRef(null);
    const [busy, setBusy] = useState(false);
    const [version, setVersion] = useState('');

    const onPick = async (file) => {
        if (!file) return;
        const v =
            version ||
            window.prompt('Version label for this APK (e.g. 1.1.0):') ||
            '';
        if (!v) return;
        setBusy(true);
        try {
            const fd = new FormData();
            fd.append('file', file);
            const u = new URL(`${API_BASE}/apk`);
            u.searchParams.set('tile_id', tile.id);
            u.searchParams.set('version', v);
            const res = await fetch(u.toString(), {
                method: 'POST',
                body: fd,
            });
            if (!res.ok) {
                window.alert(`APK upload failed: ${await res.text()}`);
                return;
            }
            onUploaded?.();
            setVersion('');
            window.alert(
                `APK uploaded and tile "${tile.title}" marked with update v${v}.`
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            className="ladmin-card"
            style={{
                marginTop: 20,
                background: '#08101D',
                borderColor: 'rgba(255,158,61,0.22)',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 8,
                }}
            >
                <Package size={16} color="#FF9E3D" />
                <h2 style={{ margin: 0 }}>APK update</h2>
            </div>
            <div className="ladmin-sub" style={{ marginBottom: 14 }}>
                Upload a new APK for this tile.  The launcher will show
                an &ldquo;Update available&rdquo; prompt next time the user
                opens it.
            </div>

            <div className="ladmin-field-inline">
                <div className="ladmin-field" style={{ flex: 2 }}>
                    <label>Installed version (read-only on the box)</label>
                    <input
                        type="text"
                        value={tile.currentVersion || ''}
                        disabled
                    />
                </div>
                <div className="ladmin-field" style={{ flex: 2 }}>
                    <label>New version label</label>
                    <input
                        type="text"
                        value={version}
                        onChange={(e) => setVersion(e.target.value)}
                        placeholder="e.g. 1.1.0"
                    />
                </div>
            </div>

            <div
                className="ladmin-uploader"
                data-testid="admin-apk-upload"
                data-busy={busy}
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    onPick(e.dataTransfer.files?.[0]);
                }}
            >
                <ImageIcon size={18} style={{ marginBottom: 4 }} />
                <div style={{ fontWeight: 600, fontSize: 13 }}>
                    {busy ? 'Uploading…' : 'Click or drop a .apk file here'}
                </div>
                <div className="ladmin-sub" style={{ marginTop: 4 }}>
                    Up to 200 MB · keeps the tile&apos;s existing settings
                </div>
                <input
                    ref={inputRef}
                    type="file"
                    accept=".apk,application/vnd.android.package-archive"
                    style={{ display: 'none' }}
                    onChange={(e) => onPick(e.target.files?.[0])}
                />
            </div>

            {tile.apkUrl && (
                <div className="ladmin-storage">
                    <span>
                        Current APK: latest = v{tile.latestVersion || '—'}
                    </span>
                    <a
                        href={resolveUrl(tile.apkUrl)}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: '#5DC8FF' }}
                    >
                        Download
                    </a>
                </div>
            )}
        </div>
    );
}

/* ───────── helpers ───────── */
function resolveUrl(url) {
    if (!url) return '';
    if (url.startsWith('/'))
        return `${process.env.REACT_APP_BACKEND_URL}${url}`;
    return url;
}
