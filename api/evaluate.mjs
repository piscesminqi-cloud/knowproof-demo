import { createHandler } from '../server.mjs';

const sites = new Set([
  process.env.PUBLIC_ORIGIN?.replace(/\/$/, ''),
  ...['VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_URL', 'VERCEL_BRANCH_URL']
    .map(key => process.env[key]).filter(Boolean).map(host => 'https://' + host)
].filter(Boolean));
const handlers = new Map();

export default function evaluate(req, res) {
  const origin = 'https://' + req.headers.host;
  if (!sites.has(origin)) {
    res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ error: '请使用知证的部署网址访问。' }));
  }
  if (!handlers.has(origin)) {
    const limit = process.env.ASSISTANT_DAILY_LIMIT?.trim();
    handlers.set(origin, createHandler({
      publicOrigin: origin,
      dailyLimit: limit ? Number(limit) : undefined,
      maxActive: 20,
      maxPerMinute: 180,
    }));
  }
  req.url = '/api/evaluate';
  return handlers.get(origin)(req, res);
}
