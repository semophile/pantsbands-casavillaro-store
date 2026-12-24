"""Turns a raw channel post into a clean catalog item.

Everything that decides *where* an item is shown and *what it is called* lives
here: brand, house (Pants Bands / Casa Villaró), category, Russian garment
name, sizes, condition and measurements. No network, no files.
"""

from __future__ import annotations

import re
from typing import Any

PB = "pantsbands"
CV = "casavillaro"

SOLD_RE = re.compile(r"ПРОДАНО|SOLD\s*OUT|БРОНЬ|ПРОДАН\b", re.I)
NOT_ITEM_RE = re.compile(r"доброе\s+утро|анонс|аукцион|\bпривет\b", re.I)

# Shelf order inside each house. Pants Bands is about pants, so pants go first.
CATEGORY_ORDER: dict[str, list[str]] = {
    PB: ["pants", "hoodies", "track", "outerwear", "knit", "tees", "sets", "shoes", "accessories"],
    CV: ["puffers", "jackets", "vests", "knit", "pants", "scarves", "hats", "accessories"],
}

# (pattern, label, belongs to Casa Villaró when posted in the shared channel)
BRANDS: list[tuple[str, str, bool]] = [
    (r"MONCLER", "Moncler", True),
    (r"PRADA", "Prada", True),
    (r"HERM[EÈ]S", "Hermès", True),
    (r"GUCCI", "Gucci", True),
    (r"BURBERRY(?:\s+LONDON)?", "Burberry", True),
    (r"FENDI", "Fendi", True),
    (r"G[IE]VENCHY", "Givenchy", True),
    (r"ACNE\s*STUDIOS", "Acne Studios", True),
    (r"(?:MAISON\s*)?MARGIELA", "Maison Margiela", True),
    (r"DOLCE\s*(?:&|AND)\s*GABBANA|\bD&G", "Dolce & Gabbana", True),
    (r"(?:CHRISTIAN\s*)?DIOR", "Dior", True),
    (r"LORO\s*PIANA", "Loro Piana", True),
    (r"BRUNELLO\s*CUCINELLI", "Brunello Cucinelli", True),
    (r"STONE\s*ISLAND", "Stone Island", True),
    (r"BOTTEGA\s*VENETA", "Bottega Veneta", True),
    (r"VALENTINO", "Valentino", True),
    (r"VERSACE", "Versace", True),
    (r"SAINT\s*LAURENT", "Saint Laurent", True),
    (r"BALENCIAGA", "Balenciaga", True),
    (r"LOUIS\s*VUITTON", "Louis Vuitton", True),
    (r"CHANEL", "Chanel", True),
    (r"BOGNER", "Bogner", True),
    (r"MICHAEL\s*KORS", "Michael Kors", False),
    (r"ARMANI(?:\s*JEANS)?", "Armani Jeans", False),
    (r"C\.?\s?P\.?\s*COMPANY", "C.P. Company", False),
    (r"THE\s*NORTH\s*FACE|\bTNF", "The North Face", False),
    (r"ARC'?TERYX", "Arc'teryx", False),
    (r"(?:POLO\s*)?(?:BY\s*)?RALPH\s*LAUREN", "Ralph Lauren", False),
    (r"TOMMY\s*HILFIGER", "Tommy Hilfiger", False),
    (r"CALVIN\s*KLEIN", "Calvin Klein", False),
    (r"KARL\s*LAGERFELD", "Karl Lagerfeld", False),
    (r"KARL\s*KANI", "Karl Kani", False),
    (r"JACK\s*WOLFSKIN", "Jack Wolfskin", False),
    (r"HELLY\s*HANSEN", "Helly Hansen", False),
    (r"TRUE\s*RELIGION", "True Religion", False),
    (r"ED\s*HARDY", "Ed Hardy", False),
    (r"TIMBERLAND", "Timberland", False),
    (r"SALOMON", "Salomon", False),
    (r"MAMMUT", "Mammut", False),
    (r"BERGHAUS", "Berghaus", False),
    (r"NAUTICA", "Nautica", False),
    (r"GANT", "Gant", False),
    (r"HUGO\s*BOSS|\bBOSS", "Hugo Boss", False),
    (r"GUESS", "Guess", False),
    (r"AVIREX", "Avirex", False),
    (r"ALPHA\s*INDUSTRIES", "Alpha Industries", False),
    (r"CONVERSE", "Converse", False),
    (r"VANS", "Vans", False),
    (r"SERGIO\s*TACCHINI", "Sergio Tacchini", False),
    (r"LOTTO", "Lotto", False),
    (r"DIADORA", "Diadora", False),
    (r"SOUTHPOLE", "Southpole", False),
    (r"ECKO(?:\s*UNLTD)?", "Ecko Unltd", False),
    (r"NEW\s*BALANCE", "New Balance", False),
    (r"FRED\s*PERRY", "Fred Perry", False),
    (r"BW\s*SPORT", "BW Sport", False),
    (r"KOSMO[\s-]*LUPO", "Kosmo Lupo", False),
    (r"FJ[AÄ]LLR[AÄ]VEN", "Fjällräven", False),
    (r"NAPAPIJRI", "Napapijri", False),
    (r"SCH[OŐÖ]FFEL", "Schöffel", False),
    (r"LACOSTE", "Lacoste", False),
    (r"ADIDAS", "Adidas", False),
    (r"YEEZY", "Yeezy", False),
    (r"NIKE", "Nike", False),
    (r"JORDAN", "Jordan", False),
    (r"REEBOK", "Reebok", False),
    (r"DIESEL", "Diesel", False),
    (r"ELLESSE", "Ellesse", False),
    (r"OAKLEY", "Oakley", False),
    (r"DICKIES", "Dickies", False),
    (r"CARHARTT", "Carhartt", False),
    (r"ST[UÜ]SSY", "Stüssy", False),
    (r"SUPREME", "Supreme", False),
    (r"PATAGONIA", "Patagonia", False),
    (r"COLUMBIA", "Columbia", False),
    (r"CHAMPION", "Champion", False),
    (r"ASICS", "Asics", False),
    (r"PUMA", "Puma", False),
    (r"UMBRO", "Umbro", False),
    (r"KAPPA", "Kappa", False),
    (r"FILA", "Fila", False),
    (r"LEVI'?S", "Levi's", False),
    (r"WRANGLER", "Wrangler", False),
    (r"STARTER", "Starter", False),
    (r"POIZON", "Poizon", False),
    (r"KITH", "Kith", False),
    (r"A\.P\.C\s*\.?", "A.P.C.", False),
    (r"HARLEY[\s-]*DAVIDSON", "Harley-Davidson", False),
    (r"GILDAN", "Gildan", False),
    (r"ZARA", "Zara", False),
]
_BRANDS = [(re.compile(rf"(?<![A-ZА-Я])(?:{p})(?![A-ZА-Я])"), label, lux) for p, label, lux in BRANDS]

TYPOS = [
    (r"HODD?IE", "HOODIE"),
    (r"SWEATHIRT", "SWEATSHIRT"),
    (r"TRACKSUIRT", "TRACKSUIT"),
    (r"GEVENCHY", "GIVENCHY"),
    (r"ВЯЗАНН", "ВЯЗАН"),
    (r"(?<=\d)[OОoо]+(?=[\dOОoо\s]|$)", None),
]

# Garment rules, first match wins. The brand is removed from the title before
# matching, so "POLO RALPH LAUREN" never turns a hoodie into a polo shirt.
# (pattern, name shown to people, Pants Bands shelf, Casa Villaró shelf)
KINDS: list[tuple[str, str, str, str]] = [
    (r"ПУХОВ\w+ ШАРФ", "Пуховый шарф", "accessories", "scarves"),
    (r"ШАРФ|\bSCARF\b", "Шарф", "accessories", "scarves"),
    (r"ШАЛЬ|\bSHAWL\b(?!-COLLAR)", "Шаль", "accessories", "scarves"),
    (r"ПЛАТОК", "Платок", "accessories", "scarves"),
    (r"УШАНК", "Шапка-ушанка", "accessories", "hats"),
    (r"\bБИНИ\b|\bBEANIE\b", "Шапка-бини", "accessories", "hats"),
    (r"ШАПК|\bHAT\b", "Шапка", "accessories", "hats"),
    (r"КЕПК|\bCAP\b", "Кепка", "accessories", "hats"),
    (r"ПАНАМ", "Панама", "accessories", "hats"),
    (r"ПЕРЧАТ|\bGLOVES?\b", "Перчатки", "accessories", "accessories"),
    (r"ОЧКИ|\bGLASSES\b|\bSUNGLASSES\b", "Очки", "accessories", "accessories"),
    (r"РЕМЕНЬ|\bBELT\b", "Ремень", "accessories", "accessories"),
    (r"РЮКЗАК|\bBACKPACK\b", "Рюкзак", "accessories", "accessories"),
    (r"СУМК|\bBAG\b", "Сумка", "accessories", "accessories"),
    (r"БОТИНК|\bBOOTS\b", "Ботинки", "shoes", "accessories"),
    (r"ЛОФЕР|\bLOAFERS?\b", "Лоферы", "shoes", "accessories"),
    (r"КРОССОВК|\bSNEAKERS?\b|\bTRAINERS?\b|YEEZY|AIR JORDAN|\bDUNK\b|\bBOOST\b", "Кроссовки", "shoes", "accessories"),
    (r"ДЖИНСОВК|\b(?:DENIM|JEANS?) JACKET\b", "Джинсовка", "outerwear", "jackets"),
    (r"\bTRACK ?SUIT\b(?=.*\bJACKET\b)|\bTRACK JACKET\b|\bOLYMPIC\b(?! GAMES)|ОЛИМПИЙК|\bTRACK$", "Олимпийка", "track", "jackets"),
    (r"КОСТЮМ|\bTRACK ?SUIT\b", "Костюм", "sets", "knit"),
    (r"\b(?:DENIM|JEANS?) SHORTS\b", "Джинсовые шорты", "pants", "pants"),
    (r"ШОРТЫ|\bSHORTS\b", "Шорты", "pants", "pants"),
    (r"ДЖИНСЫ|\bJEANS\b", "Джинсы", "pants", "pants"),
    (r"\bCARGO\b|КАРГО", "Карго", "pants", "pants"),
    (r"\bTRACK PANTS\b|\bNYLON PANTS\b|\bSWEATPANTS\b", "Спортивные штаны", "pants", "pants"),
    (r"ШТАНЫ|БРЮКИ|\bPANTS\b|\bTROUSERS\b", "Штаны", "pants", "pants"),
    # Named garments win over "DOWN", which also turns up in prints ("DUCK DOWN").
    (r"\bSWEATSHIRT\b(?=.*\bDUCK DOWN\b)", "Свитшот", "hoodies", "knit"),
    (r"\bVEST\b|ЖИЛЕТ", "Жилет", "outerwear", "vests"),
    (r"\bDOWN\b.*\bBLAZER\b", "Пуховый блейзер", "outerwear", "jackets"),
    (r"\bDOWN\b.*\bPARKA\b", "Пуховая парка", "outerwear", "puffers"),
    (r"\bDOWN\b.*\bBOMBER\b", "Пуховый бомбер", "outerwear", "puffers"),
    (r"\bPUFFER\b|\bDOWN\b|ПУХОВИК|\bNUPTSE\b", "Пуховик", "outerwear", "puffers"),
    (r"\bWINDBREAKER\b|ВЕТРОВК", "Ветровка", "outerwear", "jackets"),
    (r"\bPONCHO\b|ПОНЧО", "Пончо", "outerwear", "jackets"),
    (r"\bPARKA\b|ПАРКА", "Парка", "outerwear", "jackets"),
    (r"\bBOMBER\b|БОМБЕР", "Бомбер", "outerwear", "jackets"),
    (r"\bBLAZER\b|\bTAILORED\b|БЛЕЙЗЕР|ПИДЖАК", "Блейзер", "outerwear", "jackets"),
    (r"ПАЛЬТО|\bCOAT\b", "Пальто", "outerwear", "jackets"),
    (r"\bFLEECE JACKET\b", "Флисовая куртка", "outerwear", "jackets"),
    (r"\bJACKET\b|\bGIUBBOTTO\b|КУРТК", "Куртка", "outerwear", "jackets"),
    (r"\bZIP\b.*(?:\bHOODIE\b|ХУДИ)", "Зип-худи", "hoodies", "knit"),
    (r"\bZIP\b.*\bSWEATSHIRT\b|ЗИПК", "Кофта на молнии", "hoodies", "knit"),
    (r"\bHOODIE\b|ХУДИ", "Худи", "hoodies", "knit"),
    (r"\bFLEECE\b", "Флиска", "hoodies", "knit"),
    (r"\bSWEATER\b|СВИТЕР", "Свитер", "knit", "knit"),
    (r"\bPULLOVER\b|ПУЛОВЕР", "Пуловер", "knit", "knit"),
    (r"\bKNIT\b", "Свитер", "knit", "knit"),
    (r"\bSWEATSHIRT\b|СВИТШОТ|\bCREWNECK\b|КОФТ|ТОЛСТОВК", "Свитшот", "hoodies", "knit"),
    (r"\bLONGSLEEVE\b|ЛОНГСЛИВ", "Лонгслив", "tees", "knit"),
    (r"\bPOLOS?\b|ПОЛО\b", "Поло", "tees", "knit"),
    (r"\bT-SHIRT\b|ФУТБОЛК", "Футболка", "tees", "knit"),
    (r"\bSHIRT\b|РУБАШК", "Рубашка", "tees", "knit"),
]
_KINDS = [(re.compile(p), name, pb, cv) for p, name, pb, cv in KINDS]

# Words already said by the garment name, the tags or the shop itself.
FILLER_RE = re.compile(
    r"\b(?:PUFFER|DOWN|JACKET|GIUBBOTTO|WINDBREAKER|PARKA|BOMBER|BLAZER|TAILORED|VEST-JACKET|VEST|COAT|PONCHO|"
    r"SHORTS|SCARF|SHAWL(?!-COLLAR)|BEANIE|DUCK(?= BIG)|HOODIE|SWEATSHIRT|SWEATER|PULLOVER|(?<!-)KNIT|T-SHIRT|SHIRT|LONGSLEEVE|POLOS?|ZIP|(?<!TECH )FLEECE|TRACK ?SUIT|TRACK|"
    r"OLYMPIC|PANTS|JEANS|CARGO|SNEAKERS?|TRAINERS?|VINTAGE|OVERSIZE|COTTON|RARE|ORIGINAL|CHEMISE|WITH|CREWNECK|"
    r"BAGGY|WOOL|BY ITALY|Y2K)\b|"
    r"\b\d{2}'?S\b|"
    r"ОРИГИНАЛЬН\w+|ОЧЕНЬ|РЕДК\w+|Т[ЕЁ]ПЛ\w+|ВЯЗАН\w+|ХЛОПКОВ\w+|ПУХОВ\w+|ВИНТАЖН\w+|КРУТ\w+|"
    r"ЗИМН\w+|ПУХОВИК|КУРТКА|ВЕТРОВКА|ЖИЛЕТ|СВИТЕР|ФУТБОЛКА|РУБАШКА|"
    r"ШАРФ\w*|ШАЛЬ|ПЛАТОК/?|ШАПКА(?:-УШАНКА|-БИНИ)?|ПЕРЧАТКИ|ОЧКИ|ДЖИНСОВК\w+|ДЖИНСЫ|ШТАНЫ|КОСТЮМ|ХУДИ|СВИТШОТ|ЦВЕТА"
)
KEEP_UPPER = {"NBA", "FF", "NYC", "USA", "LT", "II", "III", "G", "Y", "UK", "SB", "ACG"}
LOWER = {"in", "of", "the", "and", "aux", "la", "x"}


def clean_text(s: str) -> str:
    s = s.replace("\ufeff", "").replace("\u200b", "")
    s = re.sub(r"[’`´‘]", "'", s)
    return re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\ufe0f\u203c\u2b00-\u2bff\u2190-\u21ff]+", " ", s)


def extract_title(txt: str) -> str:
    """The title may span several lines; it ends at the size, price or an emoji line."""
    parts: list[str] = []
    for raw in txt.splitlines():
        line = clean_text(raw).strip(" •·—-\t")
        if not line:
            if parts:
                break
            continue
        if re.match(r"[\dOОoо\s.,]+₽", line):
            continue
        head = re.split(r"•?\s*(?:Размер|ЦЕНА|Состояние)", line, flags=re.I)[0].strip(" •|-")
        if head:
            parts.append(head)
        if head != line or len(parts) == 3:
            break
    return re.sub(r"\s{2,}", " ", " ".join(parts)).strip(" •|-")


def normalize_title(title: str) -> str:
    t = clean_text(title).upper()
    for pat, rep in TYPOS:
        t = re.sub(pat, (lambda m: "0" * len(m.group(0))) if rep is None else rep, t)
    return re.sub(r"\s+", " ", t).strip()


def detect_brand(norm: str) -> tuple[str, bool, str]:
    """Returns label, luxury flag and the title without the brand."""
    for pat, label, lux in _BRANDS:
        if pat.search(norm):
            return label, lux, re.sub(r"\s+", " ", pat.sub(" ", norm)).strip()
    return "", False, norm


def detect_kind(work: str, maison: str, measurements: list[dict[str, str]]) -> tuple[str, str]:
    for pat, name, pb_cat, cv_cat in _KINDS:
        if pat.search(work):
            return name, (cv_cat if maison == CV else pb_cat)
    labels = " ".join(m["label"].lower() for m in measurements)
    if "тали" in labels or "внешн" in labels:
        return "Штаны", "pants"
    if maison == CV:
        return "Куртка", "jackets"
    if not measurements:
        return "", ""  # a joke or an announcement with a price, not a garment
    return "Кофта", "hoodies"


def _nice_word(w: str) -> str:
    if w in KEEP_UPPER or re.fullmatch(r"[A-Z]-?\d+\w*|\d+[A-Z]*", w):
        return w
    if w.lower() in LOWER:
        return w.lower()
    if re.search(r"[А-ЯЁ]", w):
        return w.lower()
    return "-".join(p[:1] + p[1:].lower() if p not in KEEP_UPPER else p for p in w.split("-"))


def build_detail(work: str) -> str:
    d = re.sub(r"НЕЖНО[\s-]*(\w+)ОГО ЦВЕТА", r"НЕЖНО-\1ЫЙ ЦВЕТ", work)
    d = FILLER_RE.sub(" ", d)
    d = re.sub(r"\b\d/\d\b", " ", d)
    d = re.sub(r"(?:\s|^)[XХ](?=\s|$)", " , ", d)
    d = re.sub(r"[|“”\"«»]", " ", d)
    d = re.sub(r"\s+", " ", d).strip(" -–—,./&'")
    if d.startswith("С "):
        d = "С " + d[2:]
    words = [_nice_word(w) for w in d.split()]
    out = " ".join(words)
    out = re.sub(r"(?:\s*,)+", ",", out).strip(" ,")
    return out if len(out) > 1 else ""


def build_tags(norm: str) -> list[str]:
    tags: list[str] = []
    if re.search(r"\b9\d'?S\b", norm):
        tags.append("90-е")
    elif re.search(r"\b0\d'?S\b|Y2K", norm):
        tags.append("00-е")
    if "OVERSIZE" in norm:
        tags.append("оверсайз")
    if "BAGGY" in norm:
        tags.append("широкие" if re.search(r"PANTS|JEANS", norm) else "широкая")
    if "VINTAGE" in norm or "ВИНТАЖ" in norm:
        tags.append("винтаж")
    if re.search(r"\bRARE\b|РЕДК", norm):
        tags.append("редкая вещь")
    if re.search(r"COTTON|ХЛОПК", norm):
        tags.append("хлопок")
    if re.search(r"\bWOOL\b|LANA|ШЕРСТ", norm):
        tags.append("шерсть")
    return tags


def extract_price(txt: str) -> int | None:
    m = re.search(r"ЦЕНА[^0-9OОoо\n]{0,8}([0-9OОoо\s.,]+)\s*₽?", txt, re.I) or re.search(
        r"([0-9OОoо][0-9OОoо\s]{2,})\s*₽", txt
    )
    if not m:
        return None
    digits = re.sub(r"[^0-9]", "", re.sub(r"[OОoо]", "0", m.group(1)))
    val = int(digits) if digits else 0
    return val if 300 <= val <= 2_000_000 else None


def extract_size(txt: str) -> tuple[str, list[str]]:
    """Returns the label for people and the list of sizes used by the filter."""
    m = re.search(r"Размер[:\s-]*([^\n•]+)", txt, re.I)
    raw = clean_text(m.group(1)) if m else ""
    raw = re.split(r"\|?\s*COND", raw, flags=re.I)[0].strip(" •:-—|\t").upper()
    raw = raw.translate(str.maketrans("МХС", "MXC"))
    if not raw or re.search(r"ONE[\s/]*SIZE|\bOS\b|УНИВЕРСАЛ", raw):
        return "One size", []
    cm = re.search(r"(\d{2,3})\s*[XХ×]\s*(\d{2,3})", raw)
    if cm:
        return f"{cm.group(1)}×{cm.group(2)} см", []
    shoe = re.search(r"\b(3[5-9]|4[0-9])(?:[.,]5)?\s*(?:EUR|EU|RU)?\b", raw)
    if shoe and not re.search(r"W\s?\d{2}", raw):
        return f"{shoe.group(1)} EU", [shoe.group(1)]
    sizes = re.findall(r"(?<![A-Z])(XXXL|XXL|3XL|2XL|XL|XS|S|M|L)(?![A-Z])", raw)
    sizes = [{"2XL": "XXL", "3XL": "XXXL"}.get(s, s) for s in sizes]
    if sizes:
        uniq = list(dict.fromkeys(sizes))
        return "–".join(uniq), uniq
    return raw.title()[:14], []


def extract_condition(txt: str) -> dict[str, Any]:
    m = re.search(r"(?:Состояние|COND)[:\s-]*(\d+(?:[.,]\d)?)\s*/\s*10", txt, re.I)
    score = f"{m.group(1)}/10" if m else ""
    note = ""
    for cand in re.findall(r"\(([^)\n]{3,60})\)", txt):
        if re.search(r"нюанс|идеал|нов|сост|дефект|след|дыр|пят|потер|потёр|затяж|зацеп|скол|ремонт", cand, re.I):
            note = cand.strip()
            break
    note = re.sub(r"(?i)без[\s-]*нюансов", "Без нюансов", note)
    note = re.sub(r"(?i)микро[\s-]*нюанс", "микронюанс", note)
    note = note[:1].upper() + note[1:].lower()
    if not note and score.startswith("10"):
        note = "Без нюансов"
    return {"score": score, "note": note, "isMint": score.startswith("10")}


def extract_model_info(txt: str) -> dict[str, str] | None:
    flat = re.sub(r"\s+", " ", clean_text(txt))
    info: dict[str, str] = {}
    for key, pat in (
        ("height", r"Рост модели[:\s—-]*(\d{2,3})\s*см"),
        ("weight", r"Вес модели[:\s—-]*(\d{2,3})\s*кг"),
        ("size", r"Размер модели[:\s—-]*([XSMLхсмл0-9][XSML0-9/+-]{0,6})\b"),
    ):
        m = re.search(pat, flat, re.I)
        if m:
            info[key] = m.group(1).strip("-— ")
    return info or None


def _nice_label(s: str) -> str:
    s = re.sub(r"\s+", " ", s).strip(" —–-•:,.").lower()
    s = re.sub(r"^ширина (?:в )?плеч(?:ах|и)?$", "ширина в плечах", s)
    s = re.sub(r"^длина по внешнему$", "длина по внешнему шву", s)
    return s[:1].upper() + s[1:]


def extract_measurements(txt: str) -> list[dict[str, str]]:
    flat = re.sub(r"\s+", " ", clean_text(txt))
    flat = re.split(r"ОФОРМИТЬ ЗАКАЗ|ВСЕ НАЛИЧИЕ|ОБРАТНАЯ СВЯЗЬ", flat)[0]
    blocks = re.split(r"ЗАМЕРЫ\s*([А-ЯЁ]*)\s*:?", flat)
    out: list[dict[str, str]] = []
    for i in range(1, len(blocks) - 1, 2):
        group = blocks[i].strip().lower()
        seen: set[str] = set()
        for lbl, val in re.findall(
            r"([А-ЯЁа-яё][А-ЯЁа-яё ()/,]{2,42}?)\s*[—–:-]+\s*(\d{1,3}(?:[.,/–-]\d{1,3})?)\s*см", blocks[i + 1]
        ):
            label = _nice_label(lbl)
            if label and label not in seen:
                seen.add(label)
                row = {"label": label, "value": f"{val.replace('.', ',')} см"}
                if group:
                    row["group"] = group[:1].upper() + group[1:]
                out.append(row)
    return out


def parse_item(post: dict[str, Any], own_house: bool) -> dict[str, Any] | None:
    """own_house: the post comes from @casavillaro, so it is Casa Villaró by definition."""
    txt = post["text"]
    if not txt or not post["photos"] or SOLD_RE.search(txt):
        return None
    price = extract_price(txt)
    title = extract_title(txt)
    if not price or len(title) < 4 or NOT_ITEM_RE.search(title):
        return None

    norm = normalize_title(title)
    brand, lux, work = detect_brand(norm)
    maison = CV if own_house or lux else PB
    measurements = extract_measurements(txt)
    kind, category = detect_kind(work, maison, measurements)
    if not kind:
        return None
    size, sizes = extract_size(txt)
    return {
        "id": f"{'cv' if own_house else 'pb'}-{post['id']}",
        "postId": post["id"],
        "sourceChannel": post["channel"],
        "maison": maison,
        "title": re.sub(r"\s+", " ", clean_text(title)).strip(),
        "brand": brand or ("Винтаж" if maison == PB else "Casa Villaró"),
        "kind": kind,
        "detail": build_detail(work),
        "tags": build_tags(norm),
        "category": category,
        "price": price,
        "size": size,
        "sizes": sizes,
        "condition": extract_condition(txt),
        "modelInfo": extract_model_info(txt),
        "measurements": measurements,
        "rawPhotos": post["photos"][:7],
        "telegramUrl": f"https://t.me/{post['post']}",
        "date": post["date"],
    }


def same_thing_key(txt: str) -> str:
    """Same garment reposted with a new price keeps this key.

    Measurements are part of it: two different scarves may share a title.
    """
    size, _ = extract_size(txt)
    name = re.sub(r"[^A-ZА-Я0-9]+", "", normalize_title(extract_title(txt)))
    cm = "/".join(m["value"] for m in extract_measurements(txt))
    return f"{name}|{size}|{cm}" if len(name) > 3 else ""


def build_items(casa_posts: list[dict[str, Any]], stock_posts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    seen: set[str] = set()
    for posts, own_house in ((casa_posts, True), (stock_posts, False)):
        # "ПРОДАНО" is often sent as a reply to the product post.
        sold_ids = {p.get("replyTo") for p in posts if p.get("replyTo") and SOLD_RE.search(p["text"] or "")}
        for p in sorted(posts, key=lambda x: x["id"], reverse=True):
            if not p["text"]:
                continue
            key = same_thing_key(p["text"])
            if not key:
                continue
            if p["id"] in sold_ids or SOLD_RE.search(p["text"]):
                seen.add(key)  # a newer "sold" repost also hides the older copies
                continue
            if key in seen:
                continue
            it = parse_item(p, own_house)
            if it:
                seen.add(key)
                items.append(it)

    def order(it: dict[str, Any]) -> tuple[int, int, int]:
        cats = CATEGORY_ORDER[it["maison"]]
        house = 0 if it["maison"] == PB else 1
        return house, cats.index(it["category"]), 0

    items.sort(key=lambda x: (x["date"], x["postId"]), reverse=True)
    items.sort(key=order)
    return items
