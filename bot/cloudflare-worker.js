/**
 * Optional 100% Free Serverless Telegram Bot Webhook (Cloudflare Workers)
 * Responds to /start with a styled Pants Bands × Casa Villaró welcome message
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
        '<b>Pants Bands</b>',
        'Винтаж девяностых и нулевых: штаны, худи, олимпийки. Каждая вещь одна.',
        '',
        '<b>Casa Villaró</b>',
        'Пуховики Moncler, Prada и Gucci, шали Hermès. Только оригинал.',
        '',
        'Фото, замеры и цены внутри. Куда зайдём?',
      ].join('\n');

      const replyMarkup = {
        inline_keyboard: [
          [{ text: '🦍 Pants Bands', web_app: { url: `${baseUrl}?maison=pantsbands` } }],
          [{ text: '⚜️ Casa Villaró', web_app: { url: `${baseUrl}?maison=casavillaro` } }],
          [{ text: 'Написать менеджеру', url: 'https://t.me/kishzaika' }],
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
