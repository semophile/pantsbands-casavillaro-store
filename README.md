# Pants Bands × Casa Villaró

Telegram Mini App с двумя витринами в одном каталоге.

- **Pants Bands** открывается первым: бордо, горилла и монстера из брендбука, винтаж 90-х и 00-х.
- **Casa Villaró**: белый и винный, аркада с колоннами, пуховики и аксессуары.

## Как обновляется каталог

GitHub Actions (`.github/workflows/deploy.yml`) по расписанию запускает `scripts/sync_catalog.py`:

1. Читает `@casavillaro`, `@pantsbandsavailability` и `@pantsbandsreviews`.
2. `scripts/taxonomy.py` определяет магазин, бренд, категорию, русское название, размеры и замеры.
3. Убирает проданное: и по тексту поста, и по ответу «ПРОДАНО» на пост. Из повторных постов одной вещи остаётся самый новый.
4. Готовит миниатюры: вещь на ровном фоне в одном масштабе. Фото в карточке товара остаются как есть.
5. Если каналы не прочитались, сборка останавливается, и на сайте остаётся прошлая версия.

Попала вещь не в ту категорию или бренд не распознан: правьте списки `KINDS` и `BRANDS` в `scripts/taxonomy.py`. Порядок полок и подписи к ним лежат в `src/lib/shop.ts`.

## Прямые ссылки

- Pants Bands: `?maison=pantsbands` или `startapp=pantsbands`
- Casa Villaró: `?maison=casavillaro` или `startapp=casavillaro`
- Конкретная вещь: `?item=cv-236` или `startapp=item_cv-236`

## Локальный запуск

```bash
pip install requests beautifulsoup4 pillow
python scripts/sync_catalog.py
npm install
npm run dev
```
