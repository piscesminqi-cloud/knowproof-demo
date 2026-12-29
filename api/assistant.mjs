import { createHandler } from '../server.mjs';

// 生产域名、部署预览域名和分支别名均由平台提供。拒绝未知 Host。
const sites = new Set([
  process.env.PUBLIC_ORIGIN?.replace(/\/$/, ''),
  ...['VERCEL_PROJECT_PRODUCTION_URL','VERCEL_URL','VERCEL_BRANCH_URL']
    .map(key => process.env[key]).filter(Boolean).map(host => 'https://' + host)
].filter(Boolean));
const handlers = new Map();

export default function assistant(req, res) {
  const origin = 'https://' + req.headers.host;
  if (!sites.has(origin)) {
    res.writeHead(403, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' });
    return res.end(JSON.stringify({error:'请使用知证的部署网址访问。'}));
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
  // 状态查询与发送问题复用同一函数，避免分别维护认证状态。
  req.url = ['GET','HEAD'].includes(req.method) ? '/api/assistant/status' : '/api/assistant';
  return handlers.get(origin)(req, res);
}
