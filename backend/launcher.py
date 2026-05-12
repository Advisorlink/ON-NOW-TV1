"""
OnNow Launcher backend
======================

Endpoints powering the custom Android-TV launcher and its admin
portal.  Tile metadata + uploaded backgrounds live in MongoDB /
the local FS — clients write through the admin portal at
`/admin/launcher` and the launcher itself reads from
`GET /api/launcher/tiles`.

NO AUTH YET.  Will be wired in once the editing flow is stable —
the admin portal is currently an open door.
"""
from __future__ import annotations

import os
import secrets
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, File, HTTPException, UploadFile
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from starlette.responses import FileResponse

# --------------------------------------------------------------------------
# Storage
# --------------------------------------------------------------------------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
_mongo = AsyncIOMotorClient(MONGO_URL)
_db = _mongo[DB_NAME]
_tiles = _db["launcher_tiles"]
_settings = _db["launcher_settings"]

DEFAULT_SETTINGS = {
    "id": "global",
    # 'solid'  — blue shelf
    # 'glass'  — frosted shelf
    "shelfStyle": "solid",
    "shelfColor": "#0E3380",
}

UPLOAD_ROOT = Path(__file__).parent / "uploads" / "launcher"
UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)
ALLOWED_IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_APK_EXT = {".apk"}
MAX_IMG_BYTES = 12 * 1024 * 1024  # 12 MB
MAX_APK_BYTES = 200 * 1024 * 1024  # 200 MB

router = APIRouter(prefix="/api/launcher", tags=["launcher"])


# --------------------------------------------------------------------------
# Defaults — seeded on first GET if collection is empty
# --------------------------------------------------------------------------
DEFAULT_TILES: List[dict] = [
    {
        "id": "onnow-v2",
        "title": "ON NOW TV V2",
        "eyebrow": "Featured · all your entertainment",
        "synopsis": (
            "Movies, TV shows and 14,000+ live channels — your full "
            "catalogue, your full guide, every device."
        ),
        "synopsisHighlights": ["Movies", "TV shows", "14,000+", "live channels"],
        "logoKind": "onnow",
        "brand": "#5DC8FF",
        "tileFill": "#0B1B2E",
        "bg": "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?auto=format&fit=crop&w=1920&q=85",
        "vip": True,
        "targetPackage": "tv.vesper.app",
        "cta": "Watch now",
        "ctaAccent": "#5DC8FF",
        "currentVersion": "1.0.0",
        "latestVersion": "1.0.0",
        "order": 1,
        "row": "Streaming",
        "featured": True,
    },
    {
        "id": "music",
        "title": "Music",
        "eyebrow": "YouTube Music · unlocked",
        "synopsis": (
            "YouTube Music unlocked for you. No ads, no limits, "
            "just pure music — karaoke included."
        ),
        "synopsisHighlights": ["unlocked", "No ads", "no limits", "karaoke"],
        "logoKind": "music",
        "brand": "#FF3DE9",
        "tileFill": "#FF2D55",
        "bg": "https://images.unsplash.com/photo-1493676304819-0d7a8d026dcf?auto=format&fit=crop&w=1920&q=85",
        "vip": False,
        "targetPackage": "com.google.android.apps.youtube.music",
        "cta": "Start listening",
        "ctaAccent": "#FF3DE9",
        "currentVersion": "",
        "latestVersion": "",
        "order": 2,
        "row": "Streaming",
        "featured": True,
    },
    {
        "id": "live-tv",
        "title": "LIVE TV",
        "eyebrow": "Channels · sports · news",
        "synopsis": (
            "14,000+ live channels with instant zapping and hardened DNS. "
            "Sports, news and entertainment, around the clock."
        ),
        "synopsisHighlights": ["14,000+", "instant zapping", "hardened DNS"],
        "logoKind": "live",
        "brand": "#A06BFF",
        "tileFill": "#5B2DDB",
        "bg": "https://images.unsplash.com/photo-1577223625816-7546f13df25d?auto=format&fit=crop&w=1920&q=85",
        "vip": True,
        "targetPackage": "tv.vesper.app",
        "intent": "livetv",
        "cta": "Open guide",
        "ctaAccent": "#C6B1FF",
        "currentVersion": "",
        "latestVersion": "",
        "order": 3,
        "row": "Live TV",
        "featured": True,
    },
    {
        "id": "youtube",
        "title": "YouTube",
        "eyebrow": "Video · live · creators",
        "synopsis": (
            "Music, vlogs and the world\u2019s biggest video library \u2014 "
            "sign in to bring your subs across."
        ),
        "synopsisHighlights": ["Music", "vlogs", "biggest video library"],
        "logoKind": "youtube",
        "brand": "#FF1A4D",
        "tileFill": "#FF0033",
        "bg": "https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=1920&q=85",
        "vip": False,
        "targetPackage": "com.google.android.youtube.tv",
        "cta": "Open",
        "ctaAccent": "#FF3D6A",
        "currentVersion": "",
        "latestVersion": "",
        "order": 4,
        "row": "Streaming",
        "featured": False,
    },
    {
        "id": "speed-test",
        "title": "Speed Test",
        "eyebrow": "Network · diagnostics",
        "synopsis": (
            "Down/up speed, latency and jitter — check your connection "
            "before a big stream."
        ),
        "synopsisHighlights": ["Down/up speed", "latency", "jitter"],
        "logoKind": "speedtest",
        "brand": "#6BFFB8",
        "tileFill": "#00B5AD",
        "bg": "https://images.unsplash.com/photo-1639152201720-5e536d254d81?auto=format&fit=crop&w=1920&q=85",
        "vip": False,
        "targetPackage": "__internal_speedtest__",
        "cta": "Run test",
        "ctaAccent": "#6BFFB8",
        "currentVersion": "",
        "latestVersion": "",
        "order": 5,
        "row": "Tools",
        "featured": False,
    },
]


async def _seed_if_empty() -> None:
    """Insert the default catalogue once on first call."""
    count = await _tiles.count_documents({})
    if count == 0:
        await _tiles.insert_many([dict(t) for t in DEFAULT_TILES])


# --------------------------------------------------------------------------
# Pydantic models
# --------------------------------------------------------------------------
class TilePatch(BaseModel):
    title: Optional[str] = None
    eyebrow: Optional[str] = None
    synopsis: Optional[str] = None
    synopsisHighlights: Optional[List[str]] = None
    logoKind: Optional[str] = None
    brand: Optional[str] = None
    tileFill: Optional[str] = None
    bg: Optional[str] = None
    vip: Optional[bool] = None
    targetPackage: Optional[str] = None
    intent: Optional[str] = None
    cta: Optional[str] = None
    ctaAccent: Optional[str] = None
    currentVersion: Optional[str] = None
    latestVersion: Optional[str] = None
    order: Optional[int] = None
    # V2-aligned layout fields
    row: Optional[str] = None       # which shelf the tile lives on
    featured: Optional[bool] = None # show in hero carousel


class TileCreate(BaseModel):
    id: str = Field(..., pattern=r"^[a-z0-9-]+$", min_length=2, max_length=40)
    title: str = Field(..., min_length=1, max_length=80)
    eyebrow: str = Field("", max_length=120)
    synopsis: str = Field("", max_length=600)
    logoKind: str = Field("onnow")
    brand: str = Field("#5DC8FF")
    bg: str = Field("")
    vip: bool = False
    targetPackage: str = ""
    cta: str = "Open"
    ctaAccent: str = "#5DC8FF"
    order: int = 99
    row: str = "Apps"
    featured: bool = False


class TilesResponse(BaseModel):
    tiles: List[dict]


class UploadResponse(BaseModel):
    url: str
    filename: str
    bytes: int


# --------------------------------------------------------------------------
# Tile CRUD
# --------------------------------------------------------------------------
@router.get("/tiles", response_model=TilesResponse)
async def list_tiles() -> dict:
    await _seed_if_empty()
    cursor = _tiles.find({}, {"_id": 0}).sort([("order", 1), ("title", 1)])
    items = await cursor.to_list(length=200)
    return {"tiles": items}


@router.patch("/tiles/{tile_id}")
async def patch_tile(tile_id: str, patch: TilePatch) -> dict:
    updates = {k: v for k, v in patch.model_dump(exclude_none=True).items()}
    if not updates:
        raise HTTPException(400, "no fields supplied")
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    res = await _tiles.find_one_and_update(
        {"id": tile_id},
        {"$set": updates},
        projection={"_id": 0},
        return_document=True,
    )
    if not res:
        raise HTTPException(404, f"tile '{tile_id}' not found")
    # find_one_and_update with motor returns the updated doc or None
    doc = await _tiles.find_one({"id": tile_id}, {"_id": 0})
    return doc


@router.post("/tiles")
async def create_tile(t: TileCreate) -> dict:
    if await _tiles.find_one({"id": t.id}):
        raise HTTPException(409, f"tile id '{t.id}' already exists")
    doc = t.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await _tiles.insert_one(dict(doc))
    return doc


@router.delete("/tiles/{tile_id}")
async def delete_tile(tile_id: str) -> dict:
    res = await _tiles.delete_one({"id": tile_id})
    if res.deleted_count == 0:
        raise HTTPException(404, f"tile '{tile_id}' not found")
    return {"deleted": tile_id}


@router.post("/tiles/reorder")
async def reorder_tiles(payload: dict) -> dict:
    """
    Bulk reorder.  Expects `{"ids": ["onnow-v2", "music", ...]}` and
    rewrites every matching tile's `order` field to its 1-based
    index in that list — exactly what the drag-drop UI emits.
    """
    ids = payload.get("ids") or []
    if not isinstance(ids, list) or not all(isinstance(i, str) for i in ids):
        raise HTTPException(400, "ids must be a list of strings")
    now = datetime.now(timezone.utc).isoformat()
    updated = 0
    for idx, tile_id in enumerate(ids, start=1):
        res = await _tiles.update_one(
            {"id": tile_id},
            {"$set": {"order": idx, "updated_at": now}},
        )
        if res.matched_count:
            updated += 1
    return {"updated": updated, "total": len(ids)}


@router.post("/tiles/reset")
async def reset_tiles() -> dict:
    """Wipe the collection and re-seed with the shipped defaults."""
    await _tiles.delete_many({})
    await _tiles.insert_many([dict(t) for t in DEFAULT_TILES])
    return {"reset": True, "count": len(DEFAULT_TILES)}


# --------------------------------------------------------------------------
# Asset upload (background images, app icons, etc.)
# --------------------------------------------------------------------------
def _safe_filename(original: str, allowed: set, max_len: int = 60) -> str:
    """Generate a collision-proof filename keeping the original extension."""
    ext = Path(original or "").suffix.lower()
    if ext not in allowed:
        raise HTTPException(400, f"unsupported file type '{ext}'")
    stem = Path(original).stem.replace(" ", "_")[:max_len] or "asset"
    stem = "".join(c for c in stem if c.isalnum() or c in "_-")
    token = secrets.token_hex(4)
    return f"{stem}-{token}{ext}"


@router.post("/upload", response_model=UploadResponse)
async def upload_asset(file: UploadFile = File(...)) -> dict:
    """
    Accept image uploads (jpg/png/webp/gif) for tile backgrounds.
    Returns a public URL the launcher can consume.
    """
    filename = _safe_filename(file.filename or "", ALLOWED_IMG_EXT)
    dest = UPLOAD_ROOT / filename

    size = 0
    with dest.open("wb") as out:
        while True:
            chunk = await file.read(64 * 1024)
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_IMG_BYTES:
                out.close()
                dest.unlink(missing_ok=True)
                raise HTTPException(413, "file too large (max 12 MB)")
            out.write(chunk)

    return {
        "url": f"/api/launcher/asset/{filename}",
        "filename": filename,
        "bytes": size,
    }


@router.get("/asset/{filename}")
async def get_asset(filename: str):
    """Serve uploaded launcher assets back to the client."""
    # Strip path traversal up-front.
    if "/" in filename or ".." in filename:
        raise HTTPException(400, "invalid filename")
    path = UPLOAD_ROOT / filename
    if not path.is_file():
        raise HTTPException(404, "not found")
    return FileResponse(path)


# --------------------------------------------------------------------------
# APK upload (auto-update flow)
# --------------------------------------------------------------------------
@router.post("/apk", response_model=UploadResponse)
async def upload_apk(
    file: UploadFile = File(...),
    tile_id: str = "",
    version: str = "",
) -> dict:
    """
    Accept an APK upload + version label.  If `tile_id` is supplied
    the tile's `latestVersion` field is bumped — that's what makes
    the launcher's "Update available" pill appear.
    """
    filename = _safe_filename(file.filename or "", ALLOWED_APK_EXT)
    dest = UPLOAD_ROOT / filename
    size = 0
    with dest.open("wb") as out:
        while True:
            chunk = await file.read(256 * 1024)
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_APK_BYTES:
                out.close()
                dest.unlink(missing_ok=True)
                raise HTTPException(413, "apk too large (max 200 MB)")
            out.write(chunk)

    if tile_id and version:
        await _tiles.update_one(
            {"id": tile_id},
            {
                "$set": {
                    "latestVersion": version,
                    "apkUrl": f"/api/launcher/asset/{filename}",
                    "apkBytes": size,
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                }
            },
        )

    return {
        "url": f"/api/launcher/asset/{filename}",
        "filename": filename,
        "bytes": size,
    }


# --------------------------------------------------------------------------
# Global launcher settings (shelf style, etc.)
# --------------------------------------------------------------------------
class SettingsPatch(BaseModel):
    shelfStyle: Optional[str] = None  # 'solid' or 'glass'
    shelfColor: Optional[str] = None


@router.get("/settings")
async def get_settings() -> dict:
    doc = await _settings.find_one({"id": "global"}, {"_id": 0})
    if not doc:
        doc = dict(DEFAULT_SETTINGS)
        await _settings.insert_one(dict(doc))
    return doc


@router.patch("/settings")
async def patch_settings(p: SettingsPatch) -> dict:
    updates = {k: v for k, v in p.model_dump(exclude_none=True).items()}
    if not updates:
        raise HTTPException(400, "no fields supplied")
    if updates.get("shelfStyle") and updates["shelfStyle"] not in ("solid", "glass"):
        raise HTTPException(400, "shelfStyle must be 'solid' or 'glass'")
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await _settings.update_one(
        {"id": "global"},
        {"$set": updates, "$setOnInsert": {"id": "global"}},
        upsert=True,
    )
    return await get_settings()


# --------------------------------------------------------------------------
# Storage maintenance
# --------------------------------------------------------------------------
@router.get("/storage")
async def storage_stats() -> dict:
    """Lightweight storage report for the admin portal."""
    total = 0
    count = 0
    for p in UPLOAD_ROOT.iterdir():
        if p.is_file():
            total += p.stat().st_size
            count += 1
    return {
        "files": count,
        "bytes": total,
        "human": _human_bytes(total),
    }


def _human_bytes(n: int) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024:
            return f"{n:.1f} {unit}"
        n = n / 1024
    return f"{n:.1f} TB"
