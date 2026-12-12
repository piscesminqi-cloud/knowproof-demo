const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');
const settle = () => new Promise(resolve => setImmediate(resolve));
const response = (body, status = 200) => ({ ok: status === 200, status, json: async () => body });

function assistant(onPost, configured = true) {
  const env = createApp(), calls = [];
  Object.assign(env.ctx, {
    AbortController, location: { protocol: 'http:' },
    async fetch(url, options) {
      if (url === '/api/assistant/status') return response({ configured, model: 'deepseek-flash' });
      assert.equal(url, '/api/assistant');
      const body = JSON.parse(options.body);
      calls.push(body);
      return onPost(body, options);
    }
  });
  const send = text => {
    env.dispatch('input', { target: { dataset: { in: 'chat' }, value: text } });
    env.click('send');
  };
  return { ...env, calls, send };
}

test('首页角色和顶栏都能打开小证，直接打开 HTML 无需网络', () => {
  const { ctx, app, click } = createApp();
  assert.match(app.innerHTML, /assets\/xiaozheng.png/);
  assert.equal(app.innerHTML.match(/data-act="chat"/g).length, 2);
  ctx.location = { protocol: 'file:' };
  ctx.fetch = () => assert.fail('静态页面不发请求');
  click('chat');
  assert.match(app.innerHTML, /离线问答/);
  click('ask', { q:'guess' });
  assert.match(app.innerHTML, /最多 7 次/);
});

test('DeepSeek 只接收当前问题、学习摘要和至多三轮同环节对话，模型文本不能执行 HTML', async () => {
  const { A, app, click, calls, send, map } = assistant(() =>
    response({ answer: '<img onerror="oops"> 先比较 **中间值** 和目标。' }));
  A.U.src.a = { code:'PRIVATE CODE' };
  A.U.text.a = 'PRIVATE ESSAY';
  click('chat'); await settle();
  assert.match(app.innerHTML, /DeepSeek/);
  for (let i = 1; i <= 5; i++) {
    send('这个问题' + i); await settle();
  }
  assert.equal(calls.length,5);
  assert.equal(calls[0].stage,'home');
  assert.match(calls[0].context, /二分查找/);
  assert.equal(calls[4].history.length,6);
  assert.deepEqual(calls[4].history[0], {role:'user',content:'这个问题2'});
  assert.equal(calls[4].history[1].role,'assistant');
  assert.ok(!JSON.stringify(calls).includes('PRIVATE'));
  assert.ok(!JSON.stringify([...map]).includes('这个问题'));
  assert.match(app.innerHTML,/&lt;img onerror=/);
  assert.doesNotMatch(app.innerHTML, /<img onerror=/);
  assert.match(app.innerHTML, /<strong>中间值<\/strong>/);
  click('close');
  click('start', {to:'material'});
  click('chat'); await settle(); send('能换个例子吗'); await settle();
  assert.deepEqual(calls[5].history, []);
  assert.match(calls[5].context, /第 1 节/);
});

test('练习和独立检测中不调用模型，之前的提示也不会带进试卷', async () => {
  const { A, click, send, calls, app } = assistant(() => response({answer:'课堂讲解内容'}));
  click('chat'); await settle(); send('二分查找的边界怎么处理'); await settle();
  for (const stage of ['rapid','deep','verify','path']) {
    click('close');
    if (stage === 'path') { A.go('path'); A.U.pathTask = 4; }
    else A.go(stage);
    click('chat'); await settle(); send('直接帮我写代码'); await settle();
    assert.doesNotMatch(app.innerHTML, /课堂讲解内容/);
    assert.match(app.innerHTML, /规则/);
  }
  assert.equal(calls.length,1);
});

test('未配置密钥时自由提问仍能匹配课内讲解，不能声称是在线回答', async () => {
  const { click, send, calls, app } = assistant(() => assert.fail(), false);
  click('chat'); await settle(); send('请用猜数字举个例子'); await settle();
  assert.equal(calls.length,0);
  assert.match(app.innerHTML,/离线问答/);
  assert.match(app.innerHTML,/最多 7 次/);
});

test('网络失败后保留原问题，可重试且不会重复发送问答历史', async () => {
  let attempt = 0;
  const { click, send, calls, app } = assistant(() =>
    ++attempt === 1 ? response({ error:'暂时不可用' }, 503) : response({ answer:'再次讲解成功' }));
  click('chat'); await settle(); send('如何初步了解分治'); await settle();
  assert.match(app.innerHTML,/重试/);
  click('chatRetry'); await settle();
  assert.equal(calls.length,2);
  assert.deepEqual(calls[0],calls[1]);
  assert.match(app.innerHTML,/再次讲解成功/);
  assert.equal((app.innerHTML.match(/如何初步了解分治/g)||[]).length,1);
});

test('等待时不重复发送，停止后迟到的响应不会写入下一轮', async () => {
  let done;
  const { app, click, calls, send } = assistant(() => new Promise(resolve => { done = resolve; }));
  click('chat'); await settle(); send('请用找书举例'); await settle(); send('第二题');
  assert.equal(calls.length,1);
  click('chatStop');
  done(response({answer:'已停止的消息'})); await settle();
  assert.doesNotMatch(app.innerHTML,/已停止的消息/);
  assert.match(app.innerHTML,/重试/);
});

test('离线时能回答第一次打招呼和二分查找入门问题，不会把离线讲解当成模型输出', async () => {
  const { click, send, app, calls } = assistant(() => assert.fail(), false);
  click('chat'); await settle();
  send('你好，你是谁？');
  assert.match(app.innerHTML, /我是小证/);
  send('什么是二分查找？');
  assert.match(app.innerHTML,/最多 7 次/);
  assert.equal(calls.length,0);
});

test('接入模型时按课程内「提示」操作仍然走本地规则，清空后不再带入之前的对话', async () => {
  const { click, send, app, calls } = assistant(() => response({answer:'演示答案'}));
  click('chat'); await settle();
  click('ask', {q:'mastery'});
  assert.match(app.innerHTML, /四星任务/);
  assert.equal(calls.length,0);
  send('如何理解单调性'); await settle();
  click('chatClear');
  send('什么是抽屉原理'); await settle();
  assert.deepEqual(calls.at(-1).history,[]);
  assert.doesNotMatch(app.innerHTML,/如何理解单调性/);
});

test('服务端拒绝密钥时保留离线解释，页面不回显请求凭据', async () => {
  const { click, send, app } = assistant(() => response({error:'未通过认证 sensitive-test-only'},502));
  click('chat'); await settle();
  send('用猜数字举个例子'); await settle();
  assert.match(app.innerHTML, /密钥未生效/);
  assert.match(app.innerHTML, /最多 7 次/);
  assert.doesNotMatch(app.innerHTML, /sensitive-test-only/);
});
