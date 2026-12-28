const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable, Writable } = require('node:stream');
const { once } = require('node:events');
const config = require('../vercel.json');

test('Vercel 使用同源函数接收真实请求流和已解析的 JSON，静态目录只指向 dist', async t => {
  assert.equal(config.outputDirectory,'dist');
  assert.equal(config.rewrites[0].destination,'/api/assistant');
  const primary = 'class.vercel.app', preview = 'preview.vercel.app';
  const values = { VERCEL_PROJECT_PRODUCTION_URL:primary, VERCEL_URL:preview,
    DEEPSEEK_API_KEY:'test-only-key', ASSISTANT_DAILY_LIMIT:'10' };
  for (const [key,value] of Object.entries(values)) {
    const before = process.env[key];
    process.env[key]=value;
    t.after(() => { if (before===undefined) delete process.env[key]; else process.env[key]=before; });
  }
  const stub = t.mock.method(globalThis,'fetch',async() => Response.json({
    choices:[{message:{content:'每轮排除约一半候选。'}}]
  }));
  const {default:handler}=await import('../api/assistant.mjs');
  async function invoke(host, method, body, parsed=false, origin='https://'+host) {
    const req=Readable.from([Buffer.from(JSON.stringify(body||{}))]);
    req.url=method==='GET'?'/api/assistant/status':'/api/assistant';
    req.headers={host,origin,'content-type':'application/json'};
    req.method=method;
    if(parsed) { for await(const chunk of req) req.body=JSON.parse(chunk.toString()); }
    const output=[];
    const res=new Writable({write(b,enc,cb){output.push(b);cb();}});
    res.setHeader=()=>{};
    res.writeHead=code=>{res.statusCode=code};
    const done=once(res,'finish');
    await handler(req,res);
    await done;
    return [res.statusCode,JSON.parse(Buffer.concat(output).toString())];
  }
  const q={stage:'material',question:'二分为什么快？',history:[],context:'二分查找'};
  assert.equal((await invoke(primary,'GET'))[1].configured,true);
  assert.equal((await invoke(preview,'POST',q))[1].answer,'每轮排除约一半候选。');
  assert.equal((await invoke(primary,'POST',q,true))[0],200);
  assert.equal((await invoke(primary,'POST',{},true))[0],400);
  assert.equal((await invoke(primary,'POST',q,false,'https://foreign.example'))[0],403);
  assert.equal((await invoke('foreign.vercel.app','GET'))[0],403);
  assert.equal((await invoke(primary,'POST',{...q,stage:'verify'}))[0],403);
  assert.equal(stub.mock.callCount(),2);
});

test('Vercel /api/evaluate 复用同源校验并支持真实语义评分', async t => {
  const primary = 'class.vercel.app';
  const values = { VERCEL_PROJECT_PRODUCTION_URL: primary, LLM_API_KEY: 'test-only-key', LLM_BASE_URL: 'https://api.openai.com/v1', LLM_MODEL: 'gpt-4o-mini' };
  for (const [key, value] of Object.entries(values)) {
    const before = process.env[key];
    process.env[key] = value;
    t.after(() => { if (before === undefined) delete process.env[key]; else process.env[key] = before; });
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    choices: [{ message: { content: '{"hits":["p1"],"feedback":"说明了单调分界前提，再补一句排除另一半的原因。"}' } }]
  }));
  const { default: evalHandler } = await import('../api/evaluate.mjs');
  const body = { kind: 'rubric', taskId: 'explain', answer: '只要数组有单调分界线就能做。' };
  const req = Readable.from([Buffer.from(JSON.stringify(body))]);
  req.url = '/api/evaluate';
  req.method = 'POST';
  req.headers = { host: primary, origin: 'https://' + primary, 'content-type': 'application/json' };
  const out = [];
  const res = new Writable({ write(b, _enc, cb) { out.push(b); cb(); } });
  res.setHeader = () => {};
  res.writeHead = code => { res.statusCode = code; };
  const done = once(res, 'finish');
  await evalHandler(req, res);
  await done;
  assert.equal(res.statusCode, 200);
  const data = JSON.parse(Buffer.concat(out).toString());
  assert.deepEqual(data.hits, ['p1']);
  assert.equal(data.ok, 0.5);
  assert.equal(data.source, 'llm');
});
