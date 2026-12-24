/**
 * Catalog bot on Cloudflare Workers (free plan).
 *
 * - A new or edited post in a channel where the bot is an admin starts the catalog build.
 * - Every 15 minutes the build runs anyway: Telegram does not tell bots about
 *   deleted posts, and that is how sold items disappear.
 * - /start answers with the shop buttons.
 *
 * Secrets: WEBHOOK_SECRET, GITHUB_TOKEN (this repository only, Actions: write).
 */

const CHANNELS = ['casavillaro', 'pantsbandsavailability', 'pantsbandsreviews'];

async function startBuild(env) {
  const call = (method, path, body) =>
    fetch(`https://api.github.com/repos/${env.REPO}/actions/workflows/deploy.yml/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'shop-catalog-bot',
      },
      body,
    });
  const run = () => call('POST', 'dispatches', JSON.stringify({ ref: 'main' }));
  let res = await run();
  if (!res.ok) {
    // GitHub switches scheduled workflows off after 60 quiet days.
    await call('PUT', 'enable');
    res = await run();
  }
  if (!res.ok) console.error('build was not started', res.status, await res.text());
}

export function handleUpdate(update, env) {
  const post = update.channel_post ?? update.edited_channel_post;
  if (post) {
    // An album arrives as several updates, only one of them has the caption.
    const ours = CHANNELS.includes(post.chat?.username?.toLowerCase());
    return { build: ours && Boolean(post.caption ?? post.text) };
  }
  const msg = update.message;
  if (msg?.chat?.type !== 'private' || !msg.text?.startsWith('/start')) return {};
  return {
    reply: {
      method: 'sendMessage',
      chat_id: msg.chat.id,
      text: 'Pants Bands и Casa Villaró\nКаталог наличия',
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Pants Bands', web_app: { url: `${env.WEBAPP_URL}?maison=pantsbands` } }],
          [{ text: 'Casa Villaró', web_app: { url: `${env.WEBAPP_URL}?maison=casavillaro` } }],
          [{ text: 'Написать менеджеру', url: 'https://t.me/kishzaika' }],
        ],
      },
    },
  };
}

export default {
  async fetch(request, env, ctx) {
    if (request.method !== 'POST') return new Response('ok');
    if (!env.WEBHOOK_SECRET || request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET)
      return new Response('forbidden', { status: 403 });
    const { build, reply } = handleUpdate(await request.json().catch(() => ({})), env);
    if (build) ctx.waitUntil(startBuild(env));
    return reply ? Response.json(reply) : new Response('ok');
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(startBuild(env));
  },
};
