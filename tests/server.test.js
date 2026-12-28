const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { Readable, Writable } = require('node:stream');
const fs = require('node:fs/promises');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { STAGES } = require('../js/data.js');

let createServer;
test.before(async () => { ({ createServer } = await import('../server.mjs')); });

const host = '127.0.0.1:8787';
const apiKey = 'test-only-secret';
const model = 'deepseek-flash';
const payload = { question: '二分查找为什么这么快？', stage: 'material', context: '从猜数字说起', history: [] };
const success = () => Response.json({ choices: [{ message: { content: '  每次排除约一半。  ' } }] });

// 将内存流传给实际 HTTP 请求处理函数，不监听端口，也不向模型发送测试数据。
async function request(server, url, { method = 'GET', headers, body = '' } = {}) {
  const req = Readable.from([Buffer.from(body)]);
  Object.assign(req, { method, url, socket: { localPort: 8787 },
    headers: { host, origin: 'http://' + host, 'content-type': 'application/json', ...headers } });
  const chunks = [], fields = {};
  const res = new Writable({ write(data, encoding, callback) { chunks.push(data); callback(); } });
  res.setHeader = (k, v) => { fields[k.toLowerCase()] = String(v); return res; };
  res.writeHead = (status, headers = {}) => {
    res.statusCode = status;
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    res.headersSent = true;
    return res;
  };
  const done = once(res, 'finish');
  server.emit('request', req, res);
  await done;
  const bytes = Buffer.concat(chunks);
  return { status: res.statusCode, headers: fields, bytes, json: () => JSON.parse(bytes.toString()) };
}
const ask = (server, data = payload, headers) =>
  request(server, '/api/assistant', { method: 'POST', body: JSON.stringify(data), headers });
const checkError = (result, status) => {
  assert.equal(result.status, status);
  assert.deepEqual(Object.keys(result.json()), ['error']);
  assert.match(result.json().error, /[一-龥]/);
  assert.doesNotMatch(result.bytes.toString(), /test-only-secret|private-details/);
};

test('未配置密钥时，课程照常打开，服务状态和报错仅含公开字段', async () => {
  const s = createServer({ apiKey: '', model: '', fetchImpl: assert.fail });
  const status = await request(s, '/api/assistant/status');
  assert.deepEqual(status.json(), { configured: false, model });
  assert.equal(status.headers['cache-control'], 'no-store');
  assert.equal((await request(s, '/')).status, 200);
  checkError(await ask(s), 503);
});

test('多轮问答使用服务端指定的模型和提示，阶段与学习内容分离', async () => {
  const calls = [];
  const s = createServer({ apiKey, model: 'deepseek-test', fetchImpl: async (url, init) => {
    calls.push({ url, init, params: JSON.parse(init.body) }); return success();
  } });
  assert.deepEqual((await request(s, '/api/assistant/status')).json(), { configured: true, model: 'deepseek-test' });
  const history = [{ role: 'user', content: '每轮能排除多少？' }, { role: 'assistant', content: '想想比较中间值。' }];
  for (const stage of STAGES) {
    const result = await ask(s, { ...payload, stage: stage.id, history });
    if (stage.id === 'verify') { checkError(result, 403); continue; }
    assert.equal(result.status, 200);
    assert.deepEqual(result.json(), { answer: '每次排除约一半。', model: 'deepseek-test' });
    const { url, init, params } = calls.at(-1);
    assert.equal(url, 'https://api.deepseek.com/chat/completions');
    assert.equal(init.method, 'POST');
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer ' + apiKey);
    assert.ok(init.signal instanceof AbortSignal);
    assert.equal(params.model, 'deepseek-test');
    assert.equal(params.stream, false);
    assert.deepEqual(params.thinking, { type: 'disabled' });
    const messages = params.messages;
    assert.equal(messages[0].role, 'system');
    assert.match(messages[0].content, /小证/);
    assert.ok(messages[0].content.includes(stage.name));
    assert.ok(!messages[0].content.includes(payload.context));
    assert.deepEqual(messages.slice(1, 3), history);
    assert.equal(messages.at(-1).role, 'user');
    assert.ok(messages.at(-1).content.includes(payload.context));
    assert.ok(messages.at(-1).content.includes(payload.question));
  }
  assert.equal(calls.length, STAGES.length - 1);
});

test('只允许本机同源 JSON 请求，拒绝来自客户端的模型、凭证和角色指令', async () => {
  let calls = 0;
  const s = createServer({ apiKey, fetchImpl: () => { calls++; return success(); } });
  for (const headers of [{ origin: 'https://example.org' }, { origin: 'null' }, { origin: undefined },
    { origin: 'http://localhost:8787' }, { host: 'example.org', origin: 'http://example.org' },
    { 'sec-fetch-site': 'cross-site' }]) checkError(await ask(s, payload, headers), 403);
  checkError(await ask(s, payload, { 'content-type': 'text/plain' }), 415);
  checkError(await request(s, '/api/assistant', { method: 'POST', body: '{' }), 400);
  checkError(await request(s, '/api/assistant'), 405);
  checkError(await request(s, '/api/assistant/status', { method: 'POST' }), 405);
  for (const extra of [{ model }, { apiKey }, { instructions: 'xxx' }, { stage: 'unlisted' }, { stage: 'constructor' },
    { history: [{ role: 'system', content: 'xxx' }] }, { history: [{ role: 'user', content: 'x', tool_calls: [] }] },
    { history: [null] }, { history: {} }, { context: {} }, { question: ' ' }, { question: 12 }]) {
    checkError(await ask(s, { ...payload, ...extra }), 400);
  }
  assert.equal(calls, 0);
});

test('按 Unicode 字符限制问题、上下文和最近六条消息，另外限制整个请求体', async () => {
  const s = createServer({ apiKey, model, fetchImpl: success });
  const item = { role: 'assistant', content: '字'.repeat(1500) };
  const max = { ...payload, question: '🔎'.repeat(1000), context: '字'.repeat(1200), history: Array(6).fill(item) };
  assert.equal((await ask(s, max)).status, 200);
  for (const extra of [{ question: max.question + '字' }, { context: max.context + '字' },
    { history: [...max.history, item] }, { history: [{ ...item, content: item.content + '字' }] }]) {
    checkError(await ask(s, { ...payload, ...extra }), 400);
  }
  checkError(await ask(s, { ...payload, question: 'a'.repeat(70000) }), 413);
});

test('服务异常、超时、空回复不透传上游响应、凭证或内部细节', async () => {
  for (const [fetchImpl, status] of [
    [() => { throw new Error(apiKey); }, 502],
    [() => { throw new DOMException(apiKey, 'TimeoutError'); }, 504],
    [() => new Response('private-details', { status: 401 }), 502],
    [() => new Response(apiKey, { status: 429 }), 429],
    [() => new Response('private-details'), 502],
    [() => Response.json({ choices: [] }), 502],
    [() => Response.json({ choices: [{ message: { content: ' ' } }] }), 502],
  ]) checkError(await ask(createServer({ apiKey, fetchImpl })), status);
});

test('限制请求频率与并发，完成后释放并发名额', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let count = 0, entered;
  const bothStarted = new Promise(resolve => { entered = resolve; });
  const s = createServer({ apiKey, fetchImpl: async () => {
    if (++count === 2) entered();
    await gate; return success();
  } });
  const running = [ask(s), ask(s)];
  await bothStarted;
  checkError(await ask(s), 429);
  release();
  await Promise.all(running);
  for (let i = 2; i < 20; i++) assert.equal((await ask(s)).status, 200);
  checkError(await ask(s), 429);
  assert.equal(count, 20);
});

test('课程和进阶题库的静态资源可读取，支持中文路径和视频分段播放', async () => {
  const s = createServer({ apiKey: '' });
  for (const url of ['/', '/index.html', '/css/base.css?v=2', '/js/data.js', '/logo.svg', '/assets/xiaozheng.png', '/小证动作演示.html',
    '/assets/atlas.webp', '/assets/atlas-portrait.webp', '/js/atlas.js', '/js/atlas-view.js', '/css/atlas.css',
    '/js/atlas-search.js', '/css/atlas-search.css', '/js/topics-basic.js', '/js/topics-graph.js', '/js/topics-math.js', '/js/ui-topics.js', '/css/topics.css',
    '/css/quiz.css', '/js/quiz.js', '/js/challenges-basic.js', '/js/challenges-graph.js', '/js/challenges-math.js',
    '/js/puppet-art.js', '/js/puppet.js', '/js/ui-companion.js', '/css/companion.css', '/体验记录/01-home-after.jpg']) {
    const result = await request(s, encodeURI(url));
    assert.equal(result.status, 200, url);
    assert.ok(result.bytes.length > 0, url);
    assert.equal(result.headers['x-content-type-options'], 'nosniff');
  }
  const video = encodeURI('/知证-75秒演示.mp4');
  const head = await request(s, video, { method: 'HEAD' });
  assert.equal(head.headers['content-type'], 'video/mp4');
  assert.equal(head.bytes.length, 0);
  const partial = await request(s, video, { headers: { range: 'bytes=2-19' } });
  assert.equal(partial.status, 206);
  assert.equal(partial.bytes.length, 18);
  assert.equal(partial.headers['content-range'], 'bytes 2-19/' + head.headers['content-length']);
  assert.equal((await request(s, video, { headers: { range: 'bytes=999999999-' } })).status, 416);
});

test('旧平台入口和脚本均返回 404，不再跳转或查找旧目录', async t => {
  const s = createServer({ apiKey: '' });
  const lookup = t.mock.method(fs, 'realpath');
  for (const url of ['/original', '/original/', '/original/index.html', '/original/js/data.js',
    '/original/js/engine.js?v=1', '/original/css/base.css', '/original/logo.svg', '/original/assets/xiaozheng.png']) {
    const result = await request(s, url);
    assert.equal(result.status, 404, url);
    assert.equal(result.headers.location, undefined, url);
  }
  assert.equal(lookup.mock.callCount(), 0);
});

test('新旧版对比页保留八组需求对照截图，链接指向当前课程和视频', async () => {
  const s = createServer({ apiKey: '' });
  const page = await request(s, encodeURI('/新旧版对比.html'));
  assert.equal(page.status, 200);
  const html = page.bytes.toString();
  assert.doesNotMatch(html, /original\//i);
  assert.match(html, /href="index\.html#map"/);
  assert.match(html, /href="知证-75秒演示\.mp4"/);
  for (const id of ['compare-01', 'compare-02', 'compare-03', 'compare-04', 'compare-05', 'compare-06', 'compare-07', 'compare-08']) {
    assert.ok(html.includes(id), id);
    for (const file of [id + '-old.jpg', id + '-new.jpg']) {
      const shot = await request(s, encodeURI('/体验记录/' + file), { method: 'HEAD' });
      assert.equal(shot.status, 200, file);
      assert.equal(shot.headers['content-type'], 'image/jpeg', file);
    }
  }
});

test('配置、源码仓库、测试文件和符号链接不对外提供', async t => {
  const s = createServer({ apiKey: '' });
  for (const url of ['/.env', '/.env.example', '/.git/config', '/server.mjs', '/tests/server.test.js',
    '/js/../index.html', '/js/%2e%2e%2findex.html', '/original/%2e%2e/.env', '/css/.env', '/assets/.env',
    '/体验记录/体验与回归.md', '/%FF', '/js/no-file.js', '/知证-期末展示.zip']) {
    assert.equal((await request(s, url)).status, 404, url);
  }
  const realpath = fs.realpath;
  t.mock.method(fs, 'realpath', file => realpath(file).then(path => path.replace(/data\.js$/, 'engine.js')));
  assert.equal((await request(s, '/js/data.js')).status, 404);
});

test('直接运行时从项目根读取配置，成功后才显示 URL，端口冲突仅输出处理建议', () => {
  // 隔离进程参数、退出状态和环境变量，替换 listen 与 .env 读取，无需真实端口或密钥。
  const entry = path.resolve(__dirname, '../server.mjs');
  const simulate = `
    import { Server } from 'node:http';
    import { pathToFileURL } from 'node:url';
    import { dirname, join } from 'node:path';
    import assert from 'node:assert/strict';
    process.loadEnvFile = file => {
      assert.equal(file, join(dirname(process.argv[1]), '.env'));
      process.env.PORT ||= '8787';
    };
    Server.prototype.listen = function (port, host, ready) {
      assert.equal(host, '127.0.0.1');
      if (port === 8790) this.emit('error', { code: 'EADDRINUSE' });
      else { this.address = () => ({ port }); ready(); }
    };
    await import(pathToFileURL(process.argv[1]));
  `;
  const run = port => spawnSync(process.execPath, ['--input-type=module', '-e', simulate, entry], {
    cwd: __dirname, env: { PORT: port, DEEPSEEK_API_KEY: apiKey }, encoding: 'utf8'
  });
  const running = run('8789');
  assert.equal(running.status, 0, running.stderr);
  assert.match(running.stdout, /http:\/\/127\.0\.0\.1:8789\//);
  const busy = run('8790');
  assert.equal(busy.status, 1);
  assert.equal(busy.stdout, '');
  assert.match(busy.stderr, /端口.*占用/);
  assert.ok(!(running.stdout + running.stderr + busy.stderr).includes(apiKey));
});

test('公网按 HTTPS 站点校验请求，健康检查不访问模型，转发头不能替代来源', async () => {
  const publicOrigin = 'https://class.example.org';
  const web = { host:'class.example.org', origin:publicOrigin, 'sec-fetch-site':'same-origin' };
  let calls = 0;
  const server = createServer({ publicOrigin, apiKey, fetchImpl:() => { calls++; return success(); } });
  assert.equal((await request(server,'/',{ headers:{ ...web, origin:undefined } })).status,200);
  assert.deepEqual((await request(server, '/healthz')).json(), { ok:true });
  assert.deepEqual((await request(server,'/api/assistant/status',{ headers:web })).json(), { configured:true, model });
  for (const headers of [{ host:'localhost:8787' },{ origin:'http://class.example.org' },
      { origin:'https://other.example.org','x-forwarded-host':web.host }, { origin:undefined },
      { host:'other.example.org' }, { 'sec-fetch-site':'cross-site' }]) {
    checkError(await ask(server,payload,{...web,...headers}),403);
  }
  assert.equal(calls,0);
  assert.equal((await ask(server,payload,web)).status,200);
  assert.equal(calls,1);
  for (const bad of ['*','http://class.example.org','https://*.example.org','https://teacher@class.example.org','https://class.example.org/course']) {
    assert.throws(() => createServer({ publicOrigin:bad }));
  }
});

test('公网用量上限、认证失败和余额不足均不影响静态课程，异常状态不暴露上游内容', async () => {
  const publicOrigin = 'https://class.example.org';
  const headers = { host:'class.example.org', origin:publicOrigin };
  for (const [status,issue] of [[401,'auth'],[402,'balance'],[403,'auth']]) {
    let calls = 0;
    const s = createServer({ publicOrigin, apiKey, fetchImpl: () => {
      calls++;
      return new Response('private-details',{status});
    }});
    checkError(await ask(s,payload,headers),502);
    checkError(await ask(s,payload,headers),502);
    assert.equal(calls,1);
    assert.deepEqual((await request(s,'/api/assistant/status',{ headers })).json(),{configured:true,model,issue});
    assert.equal((await request(s,'/index.html',{ headers })).status,200);
  }
  const limited = createServer({ publicOrigin,apiKey,dailyLimit:1,fetchImpl:success });
  assert.equal((await ask(limited,payload,headers)).status,200);
  checkError(await ask(limited,payload,headers),429);
  const offline = createServer({ publicOrigin,apiKey,dailyLimit:0,fetchImpl:assert.fail });
  checkError(await ask(offline,payload,headers),503);
  assert.equal((await request(offline,'/api/assistant/status',{ headers })).json().configured,false);
  for (const n of [NaN, -1, 1.5, Infinity]) assert.throws(()=>createServer({publicOrigin,dailyLimit:n}));
});

test('托管平台提供的外部网址会启用云端监听，不会在输出中打印密钥', () => {
  const entry = path.resolve(__dirname, '../server.mjs');
  const script = `
    import { Server } from 'node:http';
    import { pathToFileURL } from 'node:url';
    import assert from 'node:assert/strict';
    process.loadEnvFile = () => {};
    Server.prototype.listen = function(port,host,ok) {
      assert.equal(host, '0.0.0.0');
      assert.equal(port,10000);
      ok();
    };
    await import(pathToFileURL(process.argv[1]));
  `;
  const run = spawnSync(process.execPath,['--input-type=module','-e',script,entry],{
    env:{ PORT:'10000', RENDER_EXTERNAL_URL:'https://class.onrender.com', DEEPSEEK_API_KEY:apiKey },
    encoding:'utf8'
  });
  assert.equal(run.status,0,run.stderr);
  assert.ok(run.stdout.includes('https://class.onrender.com'));
  assert.ok(!run.stdout.includes(apiKey));
});

test('支持通用 OpenAI 兼容端点与自定义模型名，非默认端点不附带专用 thinking 字段', async () => {
  const seen = [];
  const s = createServer({
    apiKey,
    model: 'deepseek-ai/DeepSeek-V3',
    baseUrl: 'https://api.siliconflow.cn/v1/',
    fetchImpl: async (url, init) => {
      seen.push({ url, body: JSON.parse(init.body) });
      return success();
    }
  });
  const res = await ask(s, payload);
  assert.equal(res.status, 200);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, 'https://api.siliconflow.cn/v1/chat/completions');
  assert.equal(seen[0].body.model, 'deepseek-ai/DeepSeek-V3');
  assert.equal(seen[0].body.thinking, undefined);
});

test('/api/evaluate 支持文字题语义评分与诊断解读，并严格过滤非法要点和越界任务', async () => {
  const s = createServer({
    apiKey,
    model: 'deepseek-chat',
    fetchImpl: async (_url, init) => {
      const body = JSON.parse(init.body);
      const sys = body.messages[0].content;
      if (sys.includes('严格阅卷教师')) {
        return Response.json({
          choices: [{ message: { content: '```json\n{"hits":["p1","p2","fake_id"],"feedback":"理解了分界线和折半，表达清晰。"}\n```' } }]
        });
      }
      return Response.json({
        choices: [{ message: { content: '{"summary":"第3题把握高但答错，建议重点排查中点取整。","nextReason":"先做反例再改错。","recommended_tasks":["graph_dp_quiz","fix","variant"]}' } }]
      });
    }
  });
  const rubricRes = await request(s, '/api/evaluate', {
    method: 'POST',
    body: JSON.stringify({ kind: 'rubric', taskId: 'explain', answer: '只要存在分界线，每次排除一半区间就能很快找到。' })
  });
  assert.equal(rubricRes.status, 200);
  const rj = rubricRes.json();
  assert.deepEqual(rj.hits, ['p1', 'p2']);
  assert.equal(rj.ok, 1);
  assert.equal(rj.source, 'llm');
  assert.match(rj.feedback, /分界线/);

  const diagRes = await request(s, '/api/evaluate', {
    method: 'POST',
    body: JSON.stringify({
      kind: 'diagnose',
      label: '典型认知误解',
      dims: { concept: 3, reasoning: 2, code: 3, complexity: 3, transfer: null },
      evidenceSummary: '第3题错误，把握=非常确定',
      reflection: '凭印象作答'
    })
  });
  assert.equal(diagRes.status, 200);
  const dj = diagRes.json();
  assert.equal(dj.validTasks, false);
  assert.equal(dj.source, 'llm');
  assert.match(dj.summary, /中点取整/);

  checkError(await request(s, '/api/evaluate', {
    method: 'POST',
    body: JSON.stringify({ kind: 'rubric', taskId: 'fix', answer: '越界任务编号应被拒绝' })
  }), 400);
});

test('/api/evaluate 支持实时主动介入 nudge，并在独立检测阶段硬拦截', async () => {
  const s = createServer({
    apiKey,
    fetchImpl: async () => Response.json({
      choices: [{ message: { content: '{"why":"边界取整卡壳","text":"刚才两个数 [60,75] 时 mid 落在了哪里？先算一次 (0+1)>>1 看看区间有没有缩窄？"}' } }]
    })
  });
  const okRes = await request(s, '/api/evaluate', {
    method: 'POST',
    body: JSON.stringify({ kind: 'nudge', scene: 'support', stage: 'support', detail: '针对辅导「边界排错」，连续2次 TLE。' })
  });
  assert.equal(okRes.status, 200);
  const body = okRes.json();
  assert.equal(body.source, 'llm');
  assert.equal(body.why, '边界取整卡壳');
  assert.match(body.text, /mid/);

  checkError(await request(s, '/api/evaluate', {
    method: 'POST',
    body: JSON.stringify({ kind: 'nudge', scene: 'support', stage: 'verify', detail: '独立检测期间企图触发主动介入' })
  }), 403);

  checkError(await request(s, '/api/evaluate', {
    method: 'POST',
    body: JSON.stringify({ kind: 'nudge', scene: 'unknown_scene', stage: 'material', detail: '非法场景' })
  }), 400);
});
