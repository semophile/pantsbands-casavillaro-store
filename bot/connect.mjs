/**
 * Connects a shop's Telegram bot to the shared worker.
 *   node bot/connect.mjs <shop id from wrangler.toml>
 * The token is asked for (or read from BOT_TOKEN) and is not saved anywhere.
 */
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';

const WORKER = 'https://shops-catalog-bot.mocalovandreevic.workers.dev';
const shop = process.argv[2];
const here = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
if (!shop || !here('./wrangler.toml').includes(`[vars.SHOPS.${shop}]`)) {
  console.error('Укажите магазин из wrangler.toml, например: node bot/connect.mjs pantsbands');
  process.exit(1);
}
const secret = /WEBHOOK_SECRET=(\w+)/.exec(here('./.dev.vars'))[1];
let token = process.env.BOT_TOKEN;
if (!token) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  token = (await rl.question('Токен бота от BotFather: ')).trim();
  rl.close();
}
const api = async (method, body) =>
  (
    await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    })
  ).json();

const set = await api('setWebhook', {
  url: `${WORKER}/${shop}`,
  secret_token: secret,
  allowed_updates: ['message', 'channel_post', 'edited_channel_post'],
});
console.log(set.ok ? 'Бот подключён.' : `Ошибка: ${set.description}`);
const info = await api('getWebhookInfo');
if (info.result?.last_error_message) console.log('Последняя ошибка Telegram:', info.result.last_error_message);
process.exitCode = set.ok ? 0 : 1;
