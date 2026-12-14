const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');
const settle = () => new Promise(resolve => setImmediate(resolve));
const response = (body, status = 200) => ({ ok: status === 200, status, json: async () => body });

function assistant(onPost, configured = true) {
  const env = createApp(), calls = [], status = { configured, model: 'deepseek-flash' };
  let checks = 0;
  Object.assign(env.ctx, {
    AbortController, location: { protocol: 'http:' },
    async fetch(url, options) {
      if (url === '/api/assistant/status') { checks++; return response({ ...status }); }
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
  return { ...env, calls, send, status, checks: () => checks };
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
  assert.match(app.innerHTML,/离线问答/);
  assert.match(app.innerHTML,/刷新连接/);
});

test('二分讲解按节保留历史和失败的问题，换节不显示旧问题和草稿', async () => {
  const { A, click, calls, send } = assistant(({question}) =>
    question === '第一节追问' ? response({},503) : response({answer:'讲解成功'}));
  click('start',{to:'material'});
  click('chat'); await settle();
  send('第一节问题'); await settle();
  send('第一节追问'); await settle();
  A.U.ins.chat = '未发送的草稿';
  click('close'); click('sec',{i:'1'}); click('chat'); await settle();
  assert.doesNotMatch(A.drawers.chat().body,/第一节问题|第一节追问|重试/);
  assert.doesNotMatch(A.drawers.chat().foot,/未发送的草稿/);
  send('第二节问题'); await settle();
  assert.match(calls[2].context,/第 2 节/);
  assert.deepEqual(calls[2].history,[]);
  click('close'); click('sec',{i:'0'}); click('chat'); await settle();
  assert.match(A.drawers.chat().body,/第一节追问/);
  click('chatRetry'); await settle();
  assert.deepEqual(calls[3],calls[1]);
});

test('刷新离线连接不自动发送，较早的失败问题仍可按原始上下文重试', async () => {
  let failing = true;
  const { A, click, calls, send, status } = assistant(() =>
    failing ? response({},503) : response({answer:'重试成功'}));
  click('chat'); await settle();
  send('保留这个问题'); await settle();
  status.configured = false;
  click('close'); click('chat'); await settle();
  assert.match(A.drawers.chat().foot,/刷新连接/);
  assert.match(A.drawers.chat().body,/重试/);
  send('什么是二分查找？');
  assert.match(A.currentChatTurn().local,/最多 7 次/);
  status.configured = true;
  failing = false;
  click('chatRefresh'); await settle();
  assert.equal(calls.length,1);
  assert.doesNotMatch(A.drawers.chat().sub,/在线/);
  send('后来的问题'); await settle();
  const retry = A.drawers.chat().body.match(/data-act="chatRetry" data-id="(\d+)"/);
  assert.ok(retry);
  click('chatRetry',{id:retry[1]}); await settle();
  assert.deepEqual(calls[2],calls[0]);
  assert.equal((A.drawers.chat().body.match(/保留这个问题/g)||[]).length,1);
  assert.match(A.drawers.chat().sub,/在线/);
});

test('状态报告认证或余额异常时说明由老师处理，修复后可主动恢复', async () => {
  for (const [issue, message] of [['auth', /密钥|认证/], ['balance', /额度|余额/]]) {
    const { A, status, send, click, calls } = assistant(() => response({answer:'已恢复'}));
    status.issue = issue;
    click('chat'); await settle();
    const chat = A.drawers.chat();
    assert.match(chat.sub,/离线问答/);
    assert.match(chat.foot,message);
    assert.match(chat.foot,/老师/);
    assert.match(chat.foot,/刷新连接/);
    send('能再用猜数字解释一遍二分吗？'); await settle();
    assert.equal(calls.length,0);
    assert.match(A.currentChatTurn().local,/最多 7 次/);
    delete status.issue;
    click('chatRefresh'); await settle();
    assert.doesNotMatch(A.drawers.chat().foot,/老师/);
    send('再换个例子'); await settle();
    assert.equal(calls.length,1);
    assert.match(A.drawers.chat().sub,/在线/);
  }
});

test('离线手输推荐原句与点击得到一致讲解', async () => {
  const { A, click, send } = assistant(() => assert.fail(),false);
  click('node',{id:'qsort'}); click('chat'); await settle();
  send('最容易出错的地方在哪里？');
  assert.equal(A.currentChatTurn().local,A.esc(A.topics.qsort.tip));
});

test('分级提示与检查入口可以连续使用，始终走本地规则', async () => {
  const { A, click, calls } = assistant(() => assert.fail());
  A.S = A.K.newSession('F');
  A.K.autoTo(A.S,'support');
  click('saccept'); click('chat'); await settle();
  click('ask',{q:'hint'});
  assert.match(A.drawers.chat().body,/data-q="hint"/);
  click('ask',{q:'hint'});
  assert.equal(A.S.support.cur.level,3);
  click('ask',{q:'chk'});
  assert.match(A.drawers.chat().body,/data-q="chk"/);
  A.U.ins.chat = '不要直接给答案，给我一个提示';
  click('send'); await settle();
  assert.equal(A.S.support.cur.level,4);
  assert.equal(calls.length,0);
});

test('短课本题提交后能离线追问解析，翻题和重练立即恢复规则限制', async () => {
  const { A, click, send, status, checks, calls } = assistant(() => assert.fail(),false);
  click('node',{id:'qsort'}); click('topicPage',{page:'1'});
  click('topicPick',{v:'0'}); click('chat'); await settle();
  send('这题怎么做？');
  assert.match(A.currentChatTurn().local,/规则/);
  click('ask',{q:'rules'});
  assert.match(A.drawers.chat().body,/data-q="rules"/);
  assert.equal(checks(),0);
  click('close'); click('topicSubmit'); click('chat'); await settle();
  assert.match(A.drawers.chat().body,/本题|这道题/);
  send('这道单选题为什么错了？');
  assert.match(A.currentChatTurn().local,/跳过这五个数/);
  click('close'); click('topicNext'); status.configured = true;
  for (const ids of [[2,4,1,0,3],[0,2]]) {
    for (const v of ids) click('topicPick',{v:String(v)});
    click('topicSubmit'); click('topicNext');
  }
  click('topicRetry',{mode:'wrong'}); click('chat'); await settle();
  assert.doesNotMatch(A.drawers.chat().body,/跳过这五个数|这题为什么/);
  send('本题解析'); await settle();
  assert.match(A.currentChatTurn().local,/规则/);
  assert.equal(calls.length,0);
  assert.equal(checks(),1);
});

test('短课联网讲题仅携带当前题材料和课程解析，翻题隔离历史', async () => {
  const { A, click, send, calls, checks } = assistant(() => response({answer:'本题的推导'}));
  click('node',{id:'qsort'}); click('topicPage',{page:'1'});
  click('topicPick',{v:'0'}); click('topicSubmit');
  A.U.src.test = { code:'PRIVATE CODE' };
  A.topicProgress().history[0].extra = 'PRIVATE PICK';
  click('chat'); await settle();
  send('这一步是如何推导的？'); await settle();
  assert.match(calls[0].context,/用 4 作基准/);
  assert.match(calls[0].context,/跳过这五个数/);
  assert.doesNotMatch(JSON.stringify(calls[0]),/PRIVATE|你的选择|你的作答|递归追踪/);
  click('close'); click('topicNext'); click('chat'); await settle();
  assert.doesNotMatch(A.drawers.chat().body,/本题的推导/);
  send('这道题怎么做'); await settle();
  assert.equal(checks(),1);
  assert.equal(calls.length,1);
  click('close');
  for (const v of [2,4,1,0,3]) click('topicPick',{v:String(v)});
  click('topicSubmit'); click('chat'); await settle();
  send('为什么要先选这个数？'); await settle();
  assert.deepEqual(calls[1].history,[]);
  assert.match(calls[1].context,/每组取首个数作基准/);
  assert.doesNotMatch(calls[1].context,/跳过这五个数/);
});
