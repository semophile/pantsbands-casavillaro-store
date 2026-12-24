# Pants Bands × Casa Villaró

Telegram Mini App с двумя витринами в одном каталоге.

- **Pants Bands** открывается первым: бордо, горилла и монстера из брендбука, винтаж 90-х и 00-х.
- **Casa Villaró**: белый и винный, аркада с колоннами, пуховики и аксессуары.

## Как обновляется каталог

Сборку (`.github/workflows/deploy.yml`) запускает бот `bot/worker.js`: сразу после нового поста в канале, где он админ, и каждые 15 минут, чтобы убрать удалённые посты. Запасное расписание GitHub срабатывает раз в несколько часов.

Сборка (`scripts/sync_catalog.py`):

1. Читает `@casavillaro`, `@pantsbandsavailability` и `@pantsbandsreviews`.
2. `scripts/taxonomy.py` определяет магазин, бренд, категорию, русское название, размеры и замеры.
3. Убирает проданное: и по тексту поста, и по ответу «ПРОДАНО» на пост. Из повторных постов одной вещи остаётся самый новый.
4. Готовит миниатюры: `scripts/cutout.py` сам вырезает вещь с любого фона. Сомнительная вырезка и обувь остаются обычным фото. Фото в карточке товара остаются как есть.
5. Если каналы не прочитались, сборка останавливается, и на сайте остаётся прошлая версия.

Попала вещь не в ту категорию или бренд не распознан: правьте списки `KINDS` и `BRANDS` в `scripts/taxonomy.py`. Порядок и названия полок лежат в `src/lib/shop.ts`.

## Автообновление

Один воркер Cloudflare `shops-catalog-bot` обслуживает все магазины. Настроен один раз, повторять для новых клиентов не нужно. Секреты: `WEBHOOK_SECRET` (копия в `bot/.dev.vars`, в git не попадает) и `GITHUB_TOKEN` (право Actions: Read and write).

## Следующий клиент

1. Скопировать репозиторий, включить GitHub Pages с источником GitHub Actions.
2. Поменять каналы в `scripts/sync_catalog.py`, полки и контакты в `src/lib/shop.ts`, оформление в `src/styles` и `public/brand`.
3. Добавить блок `[vars.SHOPS.<имя>]` в `bot/wrangler.toml` этого репозитория и выполнить `npx wrangler deploy` в папке `bot`.
4. В настройках ключа GitHub добавить новый репозиторий. Сам ключ не меняется.
5. `node bot/connect.mjs <имя>` и вставить токен бота.
6. По желанию сделать бота админом каналов: посты будут подхватываться сразу, а не раз в 15 минут.

Каналы должны быть публичными: каталог читается с `t.me/s/<канал>`.

## Прямые ссылки

- Pants Bands: `?maison=pantsbands` или `startapp=pantsbands`
- Casa Villaró: `?maison=casavillaro` или `startapp=casavillaro`
- Конкретная вещь: `?item=cv-236` или `startapp=item_cv-236`

## Локальный запуск

```bash
pip install requests beautifulsoup4 pillow numpy onnxruntime
python scripts/sync_catalog.py
npm install
npm run dev
```
