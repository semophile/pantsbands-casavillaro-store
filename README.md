# CASA VILLARÓ × PANTS BANDS — Telegram Mini App

Единый Telegram Mini App каталог для двух брендов:
- **CASA VILLARÓ** (`@casavillaro`) — итальянский люкс, пуховики Moncler, Prada, Hermès, Gucci, Fendi, Burberry
- **PANTS BANDS** (`@pantsbands`) — винтажный стритвир 90-х и 00-х (`Pants that say it all`)

## Как работает автообновление каталога

В репозитории настроен GitHub Actions workflow (`.github/workflows/deploy.yml`):
- Каждые **30 минут** (и по кнопке **Run workflow** во вкладке Actions) запускается `scripts/sync_catalog.py`.
- Скрипт считывает свежие посты из `@casavillaro`, `@pantsbandsavailability` и `@pantsbandsreviews`:
  - добавляет новые вещи с ценами, размерами, состоянием, замерами и параметрами модели;
  - автоматически убирает проданные позиции (`ПРОДАНО`, `SOLD OUT`, `БРОНЬ`);
  - сжимает все фото в лёгкий WebP (миниатюры 420px для сетки и 920px для галереи);
  - пересобирает Mini App и публикует на **GitHub Pages** (бесплатный Fastly CDN, быстро открывается с VPN и без VPN).

## Deep-links (прямые ссылки на нужный проект)

- Открыть сразу **CASA VILLARÓ**: `?maison=casavillaro` (или `startapp=casavillaro`)
- Открыть сразу **PANTS BANDS**: `?maison=pantsbands` (или `startapp=pantsbands`)
- Открыть конкретную вещь: `?item=cv-236` (или `startapp=item_cv-236`)

## Локальный запуск

```bash
python scripts/sync_catalog.py
npm install
npm run dev
```
