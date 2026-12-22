#!/usr/bin/env python3
"""
Sync live product catalog & reviews from public Telegram channels:
  - @casavillaro (CASA VILLARÓ — Italian luxury, Moncler, Prada, etc.)
  - @pantsbandsavailability (Full stock — PANTS BANDS + luxury items)
  - @pantsbandsreviews (Customer reviews with photos)

Outputs optimized WebP images (420px thumbs + 960px gallery) and clean JSON
into public/data/ and public/media/ for instant CDN loading.
"""

from __future__ import annotations

import concurrent.futures
import io
import json
import os
import re
import shutil
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
from bs4 import BeautifulSoup
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"
DATA_DIR = PUBLIC_DIR / "data"
MEDIA_DIR = PUBLIC_DIR / "media"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    )
}

SOLD_RE = re.compile(r"ПРОДАНО|SOLD\s*OUT|БРОНЬ|ПРОДАН\b", re.I)

LUXURY_BRANDS = {
    "MONCLER",
    "PRADA",
    "HERMÈS",
    "GUCCI",
    "BURBERRY",
    "FENDI",
    "GIVENCHY",
    "ACNE STUDIOS",
    "MAISON MARGIELA",
    "BOGNER",
    "MICHAEL KORS",
    "LORO PIANA",
    "BRUNELLO CUCINELLI",
    "STONE ISLAND",
    "BOTTEGA VENETA",
    "VALENTINO",
    "VERSACE",
    "DOLCE & GABBANA",
    "SAINT LAURENT",
    "BALENCIAGA",
    "DIOR",
    "LOUIS VUITTON",
    "CHANEL",
}

BRAND_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\bMONCLER\b", re.I), "MONCLER"),
    (re.compile(r"\bPRADA\b", re.I), "PRADA"),
    (re.compile(r"\bHERM[EÈ]S\b", re.I), "HERMÈS"),
    (re.compile(r"\bGUCCI\b", re.I), "GUCCI"),
    (re.compile(r"\bBURBERRY\b", re.I), "BURBERRY"),
    (re.compile(r"\bFENDI\b", re.I), "FENDI"),
    (re.compile(r"\bG[IE]VENCHY\b", re.I), "GIVENCHY"),
    (re.compile(r"\bACNE\s*STUDIOS\b", re.I), "ACNE STUDIOS"),
    (re.compile(r"\bMAISON\s*MARGIELA\b|\bMARGIELA\b", re.I), "MAISON MARGIELA"),
    (re.compile(r"\bBOGNER\b", re.I), "BOGNER"),
    (re.compile(r"\bMICHAEL\s*KORS\b", re.I), "MICHAEL KORS"),
    (re.compile(r"\bSTONE\s*ISLAND\b", re.I), "STONE ISLAND"),
    (re.compile(r"\bC\.?P\.?\s*COMPANY\b", re.I), "C.P. COMPANY"),
    (re.compile(r"\bTHE\s*NORTH\s*FACE\b|\bTNF\b", re.I), "THE NORTH FACE"),
    (re.compile(r"\bARC'?TERYX\b", re.I), "ARC'TERYX"),
    (re.compile(r"\bPOLO\s*RALPH\s*LAUREN\b|\bRALPH\s*LAUREN\b", re.I), "RALPH LAUREN"),
    (re.compile(r"\bTOMMY\s*HILFIGER\b", re.I), "TOMMY HILFIGER"),
    (re.compile(r"\bLACOSTE\b", re.I), "LACOSTE"),
    (re.compile(r"\bADIDAS\b|\bYEEZY\b", re.I), "ADIDAS"),
    (re.compile(r"\bNIKE\b|\bAIR\s*JORDAN\b|\bJORDAN\b", re.I), "NIKE"),
    (re.compile(r"\bREEBOK\b", re.I), "REEBOK"),
    (re.compile(r"\bDIESEL\b", re.I), "DIESEL"),
    (re.compile(r"\bELLESSE\b", re.I), "ELLESSE"),
    (re.compile(r"\bJACK\s*WOLFSKIN\b", re.I), "JACK WOLFSKIN"),
    (re.compile(r"\bOAKLEY\b", re.I), "OAKLEY"),
    (re.compile(r"\bSCH[OŐÖ]FFEL\b", re.I), "SCHÖFFEL"),
    (re.compile(r"\bKARL\s*LAGERFELD\b", re.I), "KARL LAGERFELD"),
    (re.compile(r"\bKARL\s*KANI\b", re.I), "KARL KANI"),
    (re.compile(r"\bDICKIES\b", re.I), "DICKIES"),
    (re.compile(r"\bKITH\b", re.I), "KITH"),
    (re.compile(r"\bZARA\b", re.I), "ZARA"),
    (re.compile(r"\bCARHARTT\b", re.I), "CARHARTT"),
    (re.compile(r"\bSTUSSY\b", re.I), "STÜSSY"),
    (re.compile(r"\bSUPREME\b", re.I), "SUPREME"),
    (re.compile(r"\bNEW\s*BALANCE\b", re.I), "NEW BALANCE"),
    (re.compile(r"\bPATAGONIA\b", re.I), "PATAGONIA"),
    (re.compile(r"\bCOLUMBIA\b", re.I), "COLUMBIA"),
    (re.compile(r"\bFRED\s*PERRY\b", re.I), "FRED PERRY"),
    (re.compile(r"\bCHAMPION\b", re.I), "CHAMPION"),
    (re.compile(r"\bBW\s*SPORT\b", re.I), "BW SPORT"),
    (re.compile(r"\bKOSMO[\s-]*LUPO\b", re.I), "KOSMO-LUPO"),
]


def detect_brand(title: str) -> str:
    for pat, label in BRAND_PATTERNS:
        if pat.search(title):
            return label
    return "VINTAGE"


def detect_category(title: str, maison: str) -> str:
    t = title.upper()
    # Accessories first (e.g., "пуховой шарф" contains "пухов"!)
    if re.search(
        r"ШАПК|БИНИ|УШАНК|ШАРФ|ШАЛЬ|ПЕРЧАТК|РЕМЕН|СУМК|РЮКЗАК|КЕПК|ПАНАМ|BEANIE|SCARF|SHAWL|GLOVE|CAP|BAG|HAT|BELT",
        t,
    ):
        return "accessories"
    # Shoes
    if re.search(
        r"SNEAKER|TRAINER|YEEZY|JORDAN|БОТИНК|КРОССОВК|ОБУВ|BOOTS|SHOE|LOAFER|DERBY|MOC|DUNK",
        t,
    ):
        return "shoes"
    # Bottoms
    if re.search(
        r"\bPANTS\b|\bJEANS\b|CARGO|ШТАН|ДЖИНС|БРЮК|ШОРТ|TROUSER|SHORT|SWEATPANT|КОСТЮМ",
        t,
    ):
        return "bottoms"
    # Outerwear (puffers, down jackets, vests, windbreakers, parkas, bombers, blazers, ponchos, coats)
    if re.search(
        r"PUFFER|DOWN|JACKET|GIUBBOTTO|BOMBER|PARKA|WINDBREAKER|BLAZER|VEST|COAT|PONCHO|ПУХОВИК|КУРТК|ЖИЛЕТ|ПАЛЬТО|ПЛАЩ|ВЕТРОВК|БОМБЕР|ОЛИМПИЙК|OLYMPIC|TRACKSUIRT|TRACK\s*JACKET|GAMME\s*BLEU|GAMME\s*ROUGE|MAYA|HIMALAYA|EVEREST|CLUNY|MILLAIS|MATELOT|GRENOBLE|LINEA\s*ROSSA",
        t,
    ):
        return "outerwear"
    # Tops (hoodies, sweatshirts, sweaters, knits, shirts, t-shirts, polos, zips)
    if re.search(
        r"HOODIE|HODDIE|SWEATSHIRT|SWEATHIRT|SWEATER|KNIT|SHIRT|T-SHIRT|POLO|ZIP|FLEECE|PULLOVER|CREWNECK|ХУДИ|СВИТШОТ|СВИТЕР|КОФТ|РУБАШК|ФУТБОЛК|ЛОНГСЛИВ|ТОЛСТОВК|ЗИПК",
        t,
    ):
        return "tops"
    return "outerwear" if maison == "casavillaro" else "tops"


def extract_price(txt: str) -> int | None:
    m = re.search(r"ЦЕНА[^0-9OОoо\n]{0,8}([0-9OОoо\s\.,]+)\s*₽?", txt, re.I)
    if not m:
        m = re.search(r"([0-9OОoо][0-9OОoо\s]{2,})\s*₽", txt)
    if not m:
        return None
    raw = re.sub(r"[OОoо]", "0", m.group(1))
    digits = re.sub(r"[^0-9]", "", raw)
    if not digits:
        return None
    val = int(digits)
    if val < 300 or val > 2_000_000:
        return None
    return val


def extract_title(txt: str) -> str:
    lines = [
        l.strip("•·—- \t\u200b\ufeff")
        for l in txt.splitlines()
        if l.strip("•·—- \t\u200b\ufeff")
    ]
    if not lines:
        return ""
    first = lines[0]
    first = re.sub(r"•?\s*Размер.*$", "", first, flags=re.I).strip()
    # Strip trailing decorative emojis while keeping text clean
    first = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]+", "", first).strip()
    first = re.sub(r"\s{2,}", " ", first).strip(" •|-")
    # Fix common typos cleanly only for display readability? Keep faithful to store naming, fix obvious double spaces
    return first


def extract_size(txt: str) -> tuple[str, str]:
    m = re.search(r"Размер[:\s-]*([^\n•‼️❌]+)", txt, re.I)
    if not m:
        return ("ONE SIZE", "ONE SIZE")
    raw = m.group(1).strip(" •:-—\t")
    raw = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]+", "", raw).strip()
    raw = re.sub(r"\s+", " ", raw)
    if not raw or len(raw) > 28:
        raw = raw[:28].strip() if raw else "ONE SIZE"
    u = raw.upper()
    if re.search(r"ONE[\s/]*SIZE|OS\b|УНИВЕРСАЛ", u):
        return ("ONE SIZE", "ONE SIZE")
    if re.search(r"\b(3[5-9]|4[0-7])\s*(EUR|EU|RU|US)?\b", u) and not re.search(
        r"W\d{2}", u
    ):
        return (raw, "Обувь")
    for sg in ("XXL", "2XL", "XL", "XS", "L", "M", "S"):
        if re.search(rf"\b{sg}\b", u):
            return (raw, "XXL" if sg == "2XL" else sg)
    # Numeric Moncler sizes 0..5
    nm = re.search(r"\b([0-6])\b", u)
    if nm:
        map_m = {"0": "XS", "1": "S", "2": "M", "3": "L", "4": "XL", "5": "XXL", "6": "XXL"}
        return (raw, map_m.get(nm.group(1), "M"))
    return (raw, "Другой")


def extract_condition(txt: str) -> dict[str, Any]:
    score = "10/10"
    note = "Без нюансов"
    m = re.search(r"Состояние[:\s-]*(\d+\s*/\s*10)", txt, re.I)
    if m:
        score = re.sub(r"\s+", "", m.group(1))
    nm = re.search(r"\(([^)\n]{3,60})\)", txt)
    if nm:
        cand = nm.group(1).strip()
        if re.search(r"нюанс|идеал|нов|сост|дефект|следы|без", cand, re.I):
            note = cand.replace("Без-нюансов", "Без нюансов")
    elif score.startswith("10"):
        note = "Без нюансов"
    elif score.startswith("9"):
        note = "Отличное состояние"
    is_mint = score.startswith("10") or "без нюанс" in note.lower() or "идеал" in note.lower()
    return {"score": score, "note": note, "isMint": is_mint}


def extract_model_info(txt: str) -> dict[str, str] | None:
    info: dict[str, str] = {}
    mh = re.search(r"Рост\s+модели[:\s—-]*(\d{2,3}\s*см)", txt, re.I)
    mw = re.search(r"Вес\s+модели[:\s—-]*(\d{2,3}\s*кг)", txt, re.I)
    ms = re.search(r"Размер\s+модели[:\s—-]*([A-Za-z0-9/+\-\s]{1,12})", txt, re.I)
    if mh:
        info["height"] = re.sub(r"\s+", " ", mh.group(1).strip())
    if mw:
        info["weight"] = re.sub(r"\s+", " ", mw.group(1).strip())
    if ms:
        sz = ms.group(1).splitlines()[0].strip(" —-•")
        if sz:
            info["size"] = sz
    return info or None


def extract_measurements(txt: str) -> list[dict[str, str]]:
    m = re.search(r"ЗАМЕРЫ[:\s]*([\s\S]+?)(?:ОФОРМИТЬ\s+ЗАКАЗ|ВСЕ\s+НАЛИЧИЕ|ОБРАТНАЯ\s+СВЯЗЬ|‼️|$)", txt, re.I)
    if not m:
        return []
    block = m.group(1)
    # Normalize inline dashes into newlines so single-line posts also parse cleanly
    # Example: "— Длина Шапки — 28 см — Ширина на выходе— 24 см"
    cleaned = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF↙️📏]+", "", block)
    # Match pairs of "<label> — <number> см"
    pairs = re.findall(
        r"[—–\-•\n]\s*([А-ЯЁA-Za-z][А-ЯЁа-яёA-Za-z0-9\s\(\)/,\.]{2,42}?)\s*[—–\-:]+\s*(\d{1,3}(?:[.,/–-]\d{1,3})?\s*см)",
        "\n" + cleaned,
    )
    out: list[dict[str, str]] = []
    seen_labels: set[str] = set()
    for lbl, val in pairs:
        lbl_c = re.sub(r"\s+", " ", lbl).strip(" —-•:")
        val_c = re.sub(r"\s+", " ", val).strip()
        key = lbl_c.lower()
        if lbl_c and val_c and key not in seen_labels:
            seen_labels.add(key)
            out.append({"label": lbl_c, "value": val_c})
    return out


def fetch_channel_posts(channel: str, max_pages: int = 45) -> list[dict[str, Any]]:
    url = f"https://t.me/s/{channel}"
    seen: set[int] = set()
    posts: list[dict[str, Any]] = []
    before: int | None = None

    session = requests.Session()
    session.headers.update(HEADERS)

    for _ in range(max_pages):
        u = url if not before else f"{url}?before={before}"
        resp = None
        for attempt in range(3):
            try:
                resp = session.get(u, timeout=20)
                if resp.status_code == 200:
                    break
            except Exception:
                time.sleep(1.0 * (attempt + 1))
        if not resp or resp.status_code != 200:
            break

        soup = BeautifulSoup(resp.text, "html.parser")
        wraps = soup.select(".tgme_widget_message_wrap")
        if not wraps:
            break

        ids: list[int] = []
        for w in wraps:
            msg = w.select_one(".tgme_widget_message")
            if not msg or not msg.get("data-post"):
                continue
            dp = str(msg.get("data-post"))
            try:
                pid = int(dp.split("/")[-1])
            except ValueError:
                continue
            ids.append(pid)
            if pid in seen:
                continue
            seen.add(pid)

            txt_el = msg.select_one(".tgme_widget_message_text")
            txt = txt_el.get_text("\n", strip=True) if txt_el else ""
            photo_urls: list[str] = []
            for ph in msg.select(".tgme_widget_message_photo_wrap"):
                st = str(ph.get("style", ""))
                mm = re.search(r"url\(['\"]?([^'\")]+)['\"]?\)", st)
                if mm:
                    photo_urls.append(mm.group(1))
            t_el = msg.select_one("time")
            dt = str(t_el.get("datetime", "")) if t_el else ""
            posts.append(
                {
                    "channel": channel,
                    "id": pid,
                    "post": dp,
                    "photos": photo_urls,
                    "date": dt,
                    "text": txt,
                }
            )

        if not ids:
            break
        min_id = min(ids)
        if before == min_id or min_id <= 1:
            break
        before = min_id

    posts.sort(key=lambda x: x["id"], reverse=True)
    return posts


def download_and_optimize_photo(
    url: str, full_path: Path, thumb_path: Path | None = None
) -> bool:
    if full_path.exists() and (thumb_path is None or thumb_path.exists()):
        return True
    full_path.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(3):
        try:
            r = requests.get(url, headers=HEADERS, timeout=20)
            if r.status_code != 200 or not r.content:
                time.sleep(0.5 * (attempt + 1))
                continue
            im = Image.open(io.BytesIO(r.content))
            im = ImageOps.exif_transpose(im).convert("RGB")

            # Save full (max 920px)
            full_im = im.copy()
            full_im.thumbnail((920, 1150), Image.Resampling.LANCZOS)
            full_im.save(full_path, "WEBP", quality=78, method=5)

            # Save fast grid thumb (max 420px)
            if thumb_path is not None:
                th_im = im.copy()
                th_im.thumbnail((420, 525), Image.Resampling.LANCZOS)
                th_im.save(thumb_path, "WEBP", quality=74, method=5)
            return True
        except Exception:
            time.sleep(0.6 * (attempt + 1))
    return False


def parse_item(post: dict[str, Any], force_maison: str | None = None) -> dict[str, Any] | None:
    txt = post["text"]
    if not txt or not post["photos"]:
        return None
    if SOLD_RE.search(txt):
        return None
    if "ЦЕНА" not in txt.upper() and "₽" not in txt:
        return None
    price = extract_price(txt)
    if not price:
        return None
    title = extract_title(txt)
    if not title or len(title) < 4:
        return None
    # Filter out announcement / greeting posts
    if re.search(r"доброе\s+утро|анонс|аукцион|привет\b", title, re.I):
        return None

    brand = detect_brand(title)
    if force_maison:
        maison = force_maison
    else:
        maison = "casavillaro" if brand in LUXURY_BRANDS else "pantsbands"

    size, size_group = extract_size(txt)
    category = detect_category(title, maison)
    condition = extract_condition(txt)
    model_info = extract_model_info(txt)
    measurements = extract_measurements(txt)

    prefix = "cv" if post["channel"].lower() == "casavillaro" else "pb"
    item_id = f"{prefix}-{post['id']}"

    return {
        "id": item_id,
        "postId": post["id"],
        "sourceChannel": post["channel"],
        "maison": maison,
        "title": title,
        "brand": brand,
        "category": category,
        "price": price,
        "size": size,
        "sizeGroup": size_group,
        "condition": condition,
        "modelInfo": model_info,
        "measurements": measurements,
        "rawPhotos": post["photos"][:7],
        "telegramUrl": f"https://t.me/{post['post']}",
        "date": post["date"],
    }


def norm_dedupe_key(item: dict[str, Any]) -> str:
    t = re.sub(r"[^a-zа-яё0-9]+", "", item["title"].lower())
    s = re.sub(r"[^a-zа-яё0-9]+", "", item["size"].lower())
    return f"{t}|{s}|{item['price']}"


def main() -> None:
    print("Fetching @casavillaro...")
    cv_posts = fetch_channel_posts("casavillaro", max_pages=35)
    print(f"  -> {len(cv_posts)} posts")

    print("Fetching @pantsbandsavailability...")
    pb_posts = fetch_channel_posts("pantsbandsavailability", max_pages=45)
    print(f"  -> {len(pb_posts)} posts")

    print("Fetching @pantsbandsreviews...")
    rev_posts = fetch_channel_posts("pantsbandsreviews", max_pages=4)
    print(f"  -> {len(rev_posts)} posts")

    items: list[dict[str, Any]] = []
    seen_keys: set[str] = set()

    # 1. Parse @casavillaro first (authoritative luxury maison)
    for p in cv_posts:
        it = parse_item(p, force_maison="casavillaro")
        if not it:
            continue
        k = norm_dedupe_key(it)
        if k in seen_keys:
            continue
        seen_keys.add(k)
        items.append(it)

    # 2. Parse @pantsbandsavailability (deduplicate against casavillaro & reposts)
    for p in pb_posts:
        it = parse_item(p, force_maison=None)
        if not it:
            continue
        k = norm_dedupe_key(it)
        if k in seen_keys:
            continue
        seen_keys.add(k)
        items.append(it)

    # Sort each maison newest first
    items.sort(key=lambda x: (x["date"], x["postId"]), reverse=True)

    cv_count = sum(1 for x in items if x["maison"] == "casavillaro")
    pb_count = sum(1 for x in items if x["maison"] == "pantsbands")
    print(f"Unique active items: total={len(items)} | CASA VILLARO={cv_count} | PANTS BANDS={pb_count}")

    # Download & optimize all product images in parallel
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    items_media_dir = MEDIA_DIR / "items"
    items_media_dir.mkdir(parents=True, exist_ok=True)

    active_dirs: set[str] = set()
    tasks: list[tuple[str, Path, Path | None, str, int]] = []

    for it in items:
        item_dir = items_media_dir / it["id"]
        active_dirs.add(it["id"])
        for idx, url in enumerate(it["rawPhotos"]):
            full_p = item_dir / f"{idx}.webp"
            thumb_p = (item_dir / "thumb.webp") if idx == 0 else None
            tasks.append((url, full_p, thumb_p, it["id"], idx))

    # Reviews (latest 14 textual reviews with photos)
    reviews: list[dict[str, Any]] = []
    reviews_media_dir = MEDIA_DIR / "reviews"
    reviews_media_dir.mkdir(parents=True, exist_ok=True)
    rev_tasks: list[tuple[str, Path, str]] = []
    active_rev_files: set[str] = set()

    for p in rev_posts:
        txt = re.sub(r"\s+", " ", p["text"]).strip()
        if len(txt) < 18:
            continue
        if re.search(r"Будем ждать каждого", txt, re.I):
            continue
        rid = f"rev-{p['id']}"
        photo_rel = None
        if p["photos"]:
            fname = f"{rid}.webp"
            active_rev_files.add(fname)
            rev_tasks.append((p["photos"][0], reviews_media_dir / fname, rid))
            photo_rel = f"media/reviews/{fname}"
        reviews.append(
            {
                "id": rid,
                "text": txt,
                "date": p["date"][:10] if p["date"] else "",
                "photo": photo_rel,
                "telegramUrl": f"https://t.me/{p['post']}",
            }
        )
        if len(reviews) >= 14:
            break

    print(f"Optimizing {len(tasks)} product photos + {len(rev_tasks)} review photos to WebP...")
    ok_map: dict[tuple[str, int], bool] = {}

    def _run_item_task(t: tuple[str, Path, Path | None, str, int]) -> tuple[str, int, bool]:
        url, full_p, thumb_p, iid, idx = t
        ok = download_and_optimize_photo(url, full_p, thumb_p)
        return (iid, idx, ok)

    def _run_rev_task(t: tuple[str, Path, str]) -> tuple[str, bool]:
        url, out_p, rid = t
        ok = download_and_optimize_photo(url, out_p, None)
        return (rid, ok)

    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
        for iid, idx, ok in ex.map(_run_item_task, tasks):
            ok_map[(iid, idx)] = ok
        rev_ok = dict(ex.map(_run_rev_task, rev_tasks))

    # Build final clean catalog payload
    final_items: list[dict[str, Any]] = []
    for it in items:
        photos: list[str] = []
        for idx in range(len(it["rawPhotos"])):
            if ok_map.get((it["id"], idx)):
                photos.append(f"media/items/{it['id']}/{idx}.webp")
        if not photos:
            continue
        thumb_path = items_media_dir / it["id"] / "thumb.webp"
        thumb = f"media/items/{it['id']}/thumb.webp" if thumb_path.exists() else photos[0]
        clean = {k: v for k, v in it.items() if k != "rawPhotos"}
        clean["thumb"] = thumb
        clean["photos"] = photos
        final_items.append(clean)

    # Filter reviews whose photo failed
    for r in reviews:
        if r["photo"] and not rev_ok.get(r["id"], False):
            r["photo"] = None

    # Clean up obsolete item media folders
    if items_media_dir.exists():
        for child in items_media_dir.iterdir():
            if child.is_dir() and child.name not in active_dirs:
                shutil.rmtree(child, ignore_errors=True)
    if reviews_media_dir.exists():
        for child in reviews_media_dir.iterdir():
            if child.is_file() and child.name not in active_rev_files:
                child.unlink(missing_ok=True)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    catalog_payload = {
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "counts": {
            "total": len(final_items),
            "casavillaro": sum(1 for x in final_items if x["maison"] == "casavillaro"),
            "pantsbands": sum(1 for x in final_items if x["maison"] == "pantsbands"),
        },
        "items": final_items,
    }
    with open(DATA_DIR / "catalog.json", "w", encoding="utf-8") as f:
        json.dump(catalog_payload, f, ensure_ascii=False, separators=(",", ":"))

    with open(DATA_DIR / "reviews.json", "w", encoding="utf-8") as f:
        json.dump(
            {"updatedAt": catalog_payload["updatedAt"], "reviews": reviews},
            f,
            ensure_ascii=False,
            separators=(",", ":"),
        )

    # Calculate total media size
    total_bytes = sum(p.stat().st_size for p in MEDIA_DIR.rglob("*") if p.is_file())
    print(
        f"DONE! Saved {len(final_items)} items "
        f"(CASA VILLARO: {catalog_payload['counts']['casavillaro']}, "
        f"PANTS BANDS: {catalog_payload['counts']['pantsbands']}), "
        f"{len(reviews)} reviews. Total WebP media: {total_bytes / (1024*1024):.1f} MB"
    )


if __name__ == "__main__":
    main()
