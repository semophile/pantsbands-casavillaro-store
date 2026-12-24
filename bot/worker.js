/**
 * Catalog bot on Cloudflare Workers (free plan).
 *
 * - A new or edited post in a channel where the bot is an admin starts the catalog build.
 * - Every 15 minutes the build runs anyway: Telegram does not tell bots about
 *   deleted posts, and that is how sold items disappear.
 * - /start answers with the shop buttons.
 *
 * One worker serves every shop: a new client is one more entry in SHOPS
 * (wrangler.toml) and one more repository in the GitHub token.
 *
 * Secrets: WEBHOOK_SECRET, GITHUB_TOKEN (the shop repositories only, Actions: write).
 * Webhook of a shop's bot: https://<worker address>/<shop id>
 */

async function startBuild(env, shop) {
  const call = (method, path, body) =>
    fetch(`https://api.github.com/repos/${shop.repo}/actions/workflows/deploy.yml/${path}`, {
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
  if (!res.ok) console.error('build was not started', shop.repo, res.status, await res.text());
}

export function handleUpdate(update, shop) {
  const post = update.channel_post ?? update.edited_channel_post;
  if (post) {
    // An album arrives as several updates, only one of them has the caption.
    const ours = shop.channels.includes(post.chat?.username?.toLowerCase());
    return { build: ours && Boolean(post.caption ?? post.text) };
  }
  const msg = update.message;
  if (msg?.chat?.type !== 'private' || !msg.text?.startsWith('/start')) return {};
  return {
    reply: {
      method: 'sendMessage',
      chat_id: msg.chat.id,
      text: shop.greeting,
      reply_markup: {
        inline_keyboard: shop.buttons.map(([text, url]) => [url.startsWith('https://t.me/') ? { text, url } : { text, web_app: { url } }]),
      },
    },
  };
}

export default {
  async fetch(request, env, ctx) {
    if (request.method !== 'POST') return new Response('ok');
    if (!env.WEBHOOK_SECRET || request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET)
      return new Response('forbidden', { status: 403 });
    const shop = env.SHOPS[new URL(request.url).pathname.slice(1)];
    if (!shop) return new Response('unknown shop', { status: 404 });
    if (request.headers.get('X-Check')) {
      // Self-check: does GitHub accept the key? Says nothing about its value.
      const res = await fetch(`https://api.github.com/repos/${shop.repo}/actions/workflows/deploy.yml`, {
        headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, 'User-Agent': 'shop-catalog-bot' },
      }).catch((e) => ({ status: String(e.message).slice(0, 60) }));
      const key = env.GITHUB_TOKEN ?? '';
      return Response.json({ github: res.status, keyLooksRight: /^github_pat_\w{60,}$/.test(key), keyLength: key.length });
    }
    const { build, reply } = handleUpdate(await request.json().catch(() => ({})), shop);
    if (build) ctx.waitUntil(startBuild(env, shop));
    return reply ? Response.json(reply) : new Response('ok');
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(Promise.allSettled(Object.values(env.SHOPS).map((shop) => startBuild(env, shop))));
  },
};
