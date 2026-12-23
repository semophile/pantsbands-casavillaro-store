#!/usr/bin/env python3
"""Builds the catalog from the public Telegram channels.

  @casavillaro              Casa Villaró
  @pantsbandsavailability   everything in stock, both houses
  @pantsbandsreviews        customer reviews

Writes public/data/*.json and public/media/**. Sorting and naming rules are in
taxonomy.py.
"""

from __future__ import annotations

import concurrent.futures
import io
import json
import re
import shutil
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
from bs4 import BeautifulSoup
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageMath, ImageOps, ImageStat

from taxonomy import CV, PB, build_items

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "public" / "data"
MEDIA_DIR = ROOT / "public" / "media"
ITEMS_DIR = MEDIA_DIR / "items"
REVIEWS_DIR = MEDIA_DIR / "reviews"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    )
}

# Below this the channels were most likely not read properly, so the previous
# version of the site must stay online instead of an empty one.
MIN_ITEMS = 25

# Tile colours; the same values are used in src/styles (--tile).
TILE = {PB: (243, 239, 224), CV: (241, 240, 238)}
CARD_SIZE = (480, 600)
CARD_FILE = "card-v2.webp"

RUDE_RE = re.compile(r"охер|хуй|хуе|хуё|бля|пизд|[её]бан|ебат", re.I)


# --- Telegram -----------------------------------------------------------------


def fetch_channel_posts(channel: str, max_pages: int = 45) -> list[dict[str, Any]]:
    url = f"https://t.me/s/{channel}"
    seen: set[int] = set()
    posts: list[dict[str, Any]] = []
    before: int | None = None
    session = requests.Session()
    session.headers.update(HEADERS)

    for _ in range(max_pages):
        resp = None
        for attempt in range(3):
            try:
                resp = session.get(url if not before else f"{url}?before={before}", timeout=20)
                if resp.status_code == 200:
                    break
            except requests.RequestException:
                time.sleep(1.0 * (attempt + 1))
        if not resp or resp.status_code != 200:
            break

        ids: list[int] = []
        for msg in BeautifulSoup(resp.text, "html.parser").select(".tgme_widget_message[data-post]"):
            data_post = str(msg.get("data-post"))
            tail = data_post.split("/")[-1]
            if not tail.isdigit():
                continue
            pid = int(tail)
            ids.append(pid)
            if pid in seen:
                continue
            seen.add(pid)

            reply = msg.select_one("a.tgme_widget_message_reply")
            reply_m = re.search(r"/(\d+)(?:\?|$)", str(reply.get("href", ""))) if reply else None
            bodies = [b for b in msg.select(".tgme_widget_message_text") if not (reply and reply in b.parents)]
            photos = [
                m.group(1)
                for ph in msg.select(".tgme_widget_message_photo_wrap")
                if (m := re.search(r"url\(['\"]?([^'\")]+)['\"]?\)", str(ph.get("style", ""))))
            ]
            time_el = msg.select_one("time[datetime]")
            posts.append(
                {
                    "channel": channel,
                    "id": pid,
                    "post": data_post,
                    "photos": photos,
                    "date": str(time_el.get("datetime", "")) if time_el else "",
                    "text": bodies[0].get_text("\n", strip=True) if bodies else "",
                    "replyTo": int(reply_m.group(1)) if reply_m else None,
                }
            )

        if not ids or min(ids) <= 1 or before == min(ids):
            break
        before = min(ids)

    posts.sort(key=lambda x: x["id"], reverse=True)
    return posts


# --- Photos -------------------------------------------------------------------


def download_photo(url: str, path: Path) -> bool:
    if path.exists():
        return True
    path.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(3):
        try:
            r = requests.get(url, headers=HEADERS, timeout=20)
            if r.status_code == 200 and r.content:
                im = ImageOps.exif_transpose(Image.open(io.BytesIO(r.content))).convert("RGB")
                im.thumbnail((920, 1150), Image.Resampling.LANCZOS)
                im.save(path, "WEBP", quality=78, method=5)
                return True
        except Exception:
            pass
        time.sleep(0.6 * (attempt + 1))
    return False


def backdrop(im: Image.Image) -> Image.Image | None:
    """Smooth estimate of the plain backdrop, or None for lifestyle shots."""
    n = 48
    small = im.resize((n, n), Image.Resampling.BOX)
    px = small.load()
    corners = []
    for cx, cy in ((0, 0), (n - 6, 0), (0, n - 6), (n - 6, n - 6)):
        patch = [px[x, y] for x in range(cx, cx + 6) for y in range(cy, cy + 6)]
        corners.append(tuple(int(statistics.median(p[c] for p in patch)) for c in range(3)))
    if min(min(c) for c in corners) < 135 or max(max(c) - min(c) for c in corners) > 48:
        return None
    if max(max(c[k] for c in corners) - min(c[k] for c in corners) for k in range(3)) > 62:
        return None
    grad = Image.new("RGB", (2, 2))
    grad.putdata(corners)
    grad = grad.resize((n, n), Image.Resampling.BILINEAR)
    g = grad.load()
    ring = [(x, y) for x in range(n) for y in range(n) if x < 3 or y < 3 or x > n - 4 or y > n - 4]
    near = sum(1 for x, y in ring if max(abs(px[x, y][c] - g[x, y][c]) for c in range(3)) < 30)
    return grad.resize(im.size, Image.Resampling.BICUBIC) if near / len(ring) > 0.8 else None


def drop_specks(mask: Image.Image) -> Image.Image:
    """Keeps the garment (or a pair of them) and removes small leftovers."""
    w, h = mask.size
    data = bytearray(mask.tobytes())
    label = [0] * (w * h)
    sizes = [0]
    for start in range(w * h):
        if data[start] < 128 or label[start]:
            continue
        sizes.append(0)
        n = len(sizes) - 1
        label[start] = n
        stack = [start]
        while stack:
            i = stack.pop()
            sizes[n] += 1
            x = i % w
            for j, inside in ((i - 1, x > 0), (i + 1, x < w - 1), (i - w, i >= w), (i + w, i < w * (h - 1))):
                if inside and data[j] >= 128 and not label[j]:
                    label[j] = n
                    stack.append(j)
    limit = max(sizes) * 0.12
    return Image.frombytes("L", (w, h), bytes(255 if n and sizes[n] >= limit else 0 for n in label))


def garment_mask(flat: Image.Image, tile: tuple[int, int, int]) -> tuple[Image.Image, tuple[int, int, int, int]] | None:
    """Everything that is not connected to the picture border through backdrop."""
    w = 260
    size = (w, round(flat.height * w / flat.width))
    diff = ImageChops.difference(flat.resize(size, Image.Resampling.BOX), Image.new("RGB", size, tile))
    r, g, b = diff.split()
    d = ImageChops.lighter(ImageChops.lighter(r, g), b)
    dp = d.load()
    ring = sorted(dp[x, y] for x in range(size[0]) for y in range(size[1]) if x < 14 or y < 14 or x > size[0] - 15 or y > size[1] - 15)
    thr = max(16, ring[int(len(ring) * 0.9)] + 10)
    if thr > 58:
        return None
    m = d.point([255 if v > thr else 0 for v in range(256)]).filter(ImageFilter.MedianFilter(5))
    m = m.filter(ImageFilter.MaxFilter(5))
    padded = Image.new("L", (size[0] + 2, size[1] + 2), 0)
    padded.paste(m, (1, 1))
    ImageDraw.floodfill(padded, (0, 0), 128)
    solid = padded.point([0 if v == 128 else 255 for v in range(256)]).filter(ImageFilter.MinFilter(5))
    solid = solid.filter(ImageFilter.MedianFilter(9)).crop((1, 1, size[0] + 1, size[1] + 1))
    solid = drop_specks(solid)
    box = solid.getbbox()
    if not box:
        return None
    # White knitwear on a white backdrop: a cut-out would eat the edges.
    if ImageStat.Stat(flat.resize(size, Image.Resampling.BOX).convert("L"), solid).mean[0] > 196:
        return None
    area = sum(solid.histogram()[200:]) / (size[0] * size[1])
    if not 0.07 < area < 0.8:
        return None
    k = flat.width / size[0]
    full = tuple(round(v * k) for v in box)
    soft = solid.filter(ImageFilter.MaxFilter(3)).resize(flat.size, Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(2.2))
    return soft, full  # type: ignore[return-value]


def make_card(src: Path, dst: Path, tile: tuple[int, int, int]) -> bool:
    """Grid picture: same tile colour and same garment scale for every item."""
    try:
        im = Image.open(src).convert("RGB")
        w, h = CARD_SIZE
        bg = backdrop(im)
        found = None
        if bg is not None:
            # Lift the backdrop to the tile colour; everything lighter melts into it.
            flat = Image.merge(
                "RGB",
                [
                    ImageMath.lambda_eval(
                        lambda a, t=tile[c]: a["convert"](a["min"](a["float"](a["v"]) * t / (a["b"] * 0.95), t), "L"),
                        v=band,
                        b=bg_band,
                    )
                    for c, (band, bg_band) in enumerate(zip(im.split(), bg.split()))
                ],
            )
            found = garment_mask(flat, tile)
        if found is None:
            fit = ImageOps.fit(im, CARD_SIZE, Image.Resampling.LANCZOS, centering=(0.5, 0.45))
            fit.save(dst, "WEBP", quality=78, method=5)
            return True

        soft, box = found
        # Inside the garment keep the colours of the photo, only slightly lighter.
        gain = min(1.12, 236 / max(1.0, ImageStat.Stat(bg.convert("L")).mean[0]))
        honest = im.point([min(255, round(v * gain)) for v in range(256)] * 3)
        core = soft.resize((260, round(im.height * 260 / im.width))).filter(ImageFilter.MinFilter(7))
        core = core.resize(im.size, Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(5))
        flat = Image.composite(honest, flat, core)
        flat = Image.composite(flat, Image.new("RGB", flat.size, tile), soft)
        pad = 6
        box = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad))
        cut = flat.crop(box)
        scale = min(w * 0.86 / cut.width, h * 0.8 / cut.height)
        cut = cut.resize((max(1, round(cut.width * scale)), max(1, round(cut.height * scale))), Image.Resampling.LANCZOS)
        card = Image.new("RGB", CARD_SIZE, tile)
        card.paste(cut, ((w - cut.width) // 2, (h - cut.height) // 2))
        card.save(dst, "WEBP", quality=80, method=5)
        return True
    except Exception as e:
        print(f"  card failed for {src.parent.name}: {e}")
        return False


def is_cutout(card: Path, tile: tuple[int, int, int]) -> bool:
    im = Image.open(card).convert("RGB")
    corners = [im.getpixel((x, y)) for x in (3, im.width - 4) for y in (3, im.height - 4)]
    return all(max(abs(p[c] - tile[c]) for c in range(3)) < 8 for p in corners)


# --- Build --------------------------------------------------------------------


def pick_reviews(posts: list[dict[str, Any]], limit: int = 14) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for p in posts:
        txt = re.sub(r"\s+", " ", p["text"]).strip()
        if len(txt) < 18 or re.search(r"Будем ждать каждого", txt, re.I) or RUDE_RE.search(txt):
            continue
        out.append(
            {
                "id": f"rev-{p['id']}",
                "text": txt,
                "date": p["date"][:10],
                "photo": p["photos"][0] if p["photos"] else None,
                "telegramUrl": f"https://t.me/{p['post']}",
            }
        )
        if len(out) == limit:
            break
    return out


def main() -> int:
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        casa, stock, rev_posts = ex.map(
            lambda a: fetch_channel_posts(*a),
            [("casavillaro", 35), ("pantsbandsavailability", 45), ("pantsbandsreviews", 4)],
        )
    print(f"Posts: casavillaro={len(casa)} availability={len(stock)} reviews={len(rev_posts)}")

    items = build_items(casa, stock)
    reviews = pick_reviews(rev_posts)
    if len(items) < MIN_ITEMS:
        print(f"Only {len(items)} items parsed, keeping the published version")
        return 1

    jobs = [(url, ITEMS_DIR / it["id"] / f"{i}.webp") for it in items for i, url in enumerate(it["rawPhotos"])]
    jobs += [(r["photo"], REVIEWS_DIR / f"{r['id']}.webp") for r in reviews if r["photo"]]
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
        ok = {path for (_, path), good in zip(jobs, ex.map(lambda j: download_photo(*j), jobs)) if good}
    print(f"Photos: {len(ok)}/{len(jobs)}")

    def build_card(it: dict[str, Any]) -> bool:
        src, card = ITEMS_DIR / it["id"] / "0.webp", ITEMS_DIR / it["id"] / CARD_FILE
        return card.exists() or (src in ok and make_card(src, card, TILE[it["maison"]]))

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        has_card = dict(zip([it["id"] for it in items], ex.map(build_card, items)))

    final: list[dict[str, Any]] = []
    for it in items:
        folder = ITEMS_DIR / it["id"]
        raw = it.pop("rawPhotos")
        photos = [f"media/items/{it['id']}/{i}.webp" for i in range(len(raw)) if folder / f"{i}.webp" in ok]
        if not photos:
            continue
        it["card"] = f"media/items/{it['id']}/{CARD_FILE}" if has_card[it["id"]] else photos[0]
        it["photos"] = photos
        it["cut"] = has_card[it["id"]] and is_cutout(folder / CARD_FILE, TILE[it["maison"]])
        final.append(it)

    for r in reviews:
        path = REVIEWS_DIR / f"{r['id']}.webp"
        r["photo"] = f"media/reviews/{path.name}" if path in ok else None

    keep = {it["id"] for it in final}
    for child in ITEMS_DIR.iterdir():
        if child.is_dir() and child.name not in keep:
            shutil.rmtree(child, ignore_errors=True)
    for child in ITEMS_DIR.glob("*/thumb.webp"):
        child.unlink(missing_ok=True)
    keep_reviews = {f"{r['id']}.webp" for r in reviews}
    if REVIEWS_DIR.exists():
        for child in REVIEWS_DIR.iterdir():
            if child.name not in keep_reviews:
                child.unlink(missing_ok=True)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone.utc).isoformat()
    counts = {m: sum(1 for x in final if x["maison"] == m) for m in (PB, CV)}
    for name, payload in (
        ("catalog.json", {"updatedAt": now, "counts": {"total": len(final), **counts}, "items": final}),
        ("reviews.json", {"updatedAt": now, "reviews": reviews}),
    ):
        (DATA_DIR / name).write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
    print(f"Done: {len(final)} items {counts}, {len(reviews)} reviews")
    return 0


if __name__ == "__main__":
    sys.exit(main())
