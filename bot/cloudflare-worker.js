/**
 * Optional 100% Free Serverless Telegram Bot Webhook (Cloudflare Workers)
 * Responds to /start with a styled CASA VILLARÓ × PANTS BANDS welcome message
 * and instant WebApp launch buttons.
 *
 * Environment secrets to set in Cloudflare Dashboard (NEVER commit tokens):
 *   - BOT_TOKEN: BotFather token
 *   - WEBAPP_URL: https://semophile.github.io/pantsbands-casavillaro-store/
 */

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return new Response('CASA VILLARO x PANTS BANDS bot webhook is active.', { status: 200 });
    }
    try {
      const update = await request.json();
      const msg = update.message;
      if (!msg || !msg.chat) return new Response('ok');

      const chatId = msg.chat.id;
      const baseUrl = env.WEBAPP_URL;

      const text = [
        '<b>CASA VILLARÓ 🇮🇹 × PANTS BANDS</b>',
        '',
        'Добро пожаловать в единый каталог наличия!',
        '• <b>CASA VILLARÓ</b> — итальянский люкс, пуховики Moncler, Prada, Hermès, Gucci (только оригинал)',
        '• <b>PANTS BANDS</b> — винтажный стритвир 90-х и 00-х, Nike, Adidas, Ralph Lauren, Lacoste',
        '',
        'Нажмите кнопку ниже, чтобы открыть каталог с замерами, фото и заказом в 1 клик 👇',
      ].join('\n');

      const replyMarkup = {
        inline_keyboard: [
          [{ text: '🏛 Открыть CASA VILLARÓ (Люкс)', web_app: { url: `${baseUrl}?maison=casavillaro` } }],
          [{ text: '🦍 Открыть PANTS BANDS (Винтаж)', web_app: { url: `${baseUrl}?maison=pantsbands` } }],
          [{ text: '💬 Написать менеджеру @kishzaika', url: 'https://t.me/kishzaika' }],
        ],
      };

      await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        }),
      });
    } catch {
      // Always return 200 to Telegram webhook
    }
    return new Response('ok');
  },
};
