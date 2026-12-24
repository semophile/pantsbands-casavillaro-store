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

## Подключение бота

1. `cd bot`, затем `npx wrangler login` и `npx wrangler deploy`.
2. `npx wrangler secret put WEBHOOK_SECRET` и `npx wrangler secret put GITHUB_TOKEN` (токен только на этот репозиторий, право Actions: write).
3. `setWebhook` с адресом воркера, тем же `secret_token` и `allowed_updates=["message","channel_post","edited_channel_post"]`.
4. Добавить бота админом в каналы.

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
