const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');

test('选到第五节后刷新，仍然能读到该节的两套代码', () => {
  const { click, map } = createApp();
  click('start', { to: 'material' });
  click('sec', { i: '4' });
  const { A, app } = createApp(map);
  assert.equal(A.S.lessonIndex, 4);
  assert.ok(app.innerHTML.includes('check(mid)'));
});

test('猜数字不把非整数截为整数，猜中后自动收起先前弹出的提示', () => {
  const { A, click } = createApp();
  click('start', { to: 'material' });
  A.U.guess.secret = 73;
  for (const input of ['8.4', '8a']) {
    A.U.ins.guess = input;
    click('guess', { v: 'go' });
    assert.equal(A.U.guess.log.length, 0);
    assert.ok(A.U.guess.err);
  }
  for (const input of ['1', '3']) {
    A.U.ins.guess = input;
    click('guess', { v: 'go' });
  }
  assert.equal(A.U.pro.guess, 'show');
  A.U.ins.guess = '73';
  click('guess', { v: 'go' });
  assert.equal(A.U.guess.done, true);
  assert.notEqual(A.U.pro.guess, 'show');
});

test('部分跳题的正确率只按实际作答计算，跳题仍有记录', () => {
  const { A, click } = createApp();
  click('start', { to: 'rapid' });
  click('pick', { key: 'rapid', v: 'B' });
  click('rnext');
  for (let i = 0; i < 4; i++) click('rskip');
  assert.equal(A.S.evidence.length, 5);
  assert.ok(A.views.state().html.includes('答对 1 / 1'));
});

test('第 4 题在本题内即可回看引用的代码，不用来回翻题', () => {
  const { A, click } = createApp();
  click('start', { to: 'rapid' });
  for (let i = 0; i < 3; i++) click('rskip');
  assert.ok(A.views.rapid().html.includes('q[mid]'));
  assert.equal(A.S.rapid.idx, 3);
});

test('全部跳过时不冒充零分，也不把进阶跳过说成确认了能力', () => {
  const { A, click } = createApp();
  click('start', { to: 'rapid' });
  for (let i = 0; i < A.D.RAPID.length; i++) click('rskip');
  assert.ok(!A.views.state().html.includes('答对 0 / 5'));
  click('start', { to: 'deep' });
  for (let i = 0; i < 3; i++) {
    click('dskip');
    click('dnext');
  }
  assert.ok(!A.views.deep().html.includes('评估已确认'));
  click('afterDeep');
  assert.equal(A.S.stage, 'verify');
  assert.equal(A.S.support.done, true);
});

test('只填分隔符的反例不占用三次试跑机会', () => {
  const { A, click } = createApp();
  A.S = A.K.newSession('F');
  A.K.autoTo(A.S, 'deep');
  A.U.ins.cq = '，,';
  A.U.ins.cx = '1';
  click('ctry');
  assert.equal(A.U.counter.tries.length, 0);
  assert.ok(A.U.counter.err);
});

test('跳过辅导时记录决定并直接进入独立检测', () => {
  const { A, click } = createApp();
  A.S = A.K.newSession('F');
  A.K.autoTo(A.S, 'support');
  click('sdecline');
  assert.equal(A.S.support.rounds[0].decision, 'decline');
  assert.equal(A.S.stage, 'verify');
  assert.equal(A.S.verify.status, null);
});

test('二分五道基础题覆盖全部四个核心维度，推演、评估和逐题回顾一致', () => {
  const { A, app, click } = createApp();
  click('start', { to:'rapid' });
  assert.deepEqual(Array.from(A.D.RAPID, q => q.answer), ['B','D','C','A','B']);
  assert.deepEqual([...new Set(A.D.RAPID.map(q => q.dim))].sort(), ['code','complexity','concept','reasoning']);
  for (const q of A.D.RAPID) {
    assert.ok(app.innerHTML.includes(A.esc(q.stem)));
    if (q.rows) assert.ok(app.innerHTML.includes('quiz-matrix'));
    if (q.code) assert.ok(app.innerHTML.includes('<pre class="code">'));
    click('pick', { key:'rapid', v:q.answer });
    if (q.askConf) click('conf', { v:'high' });
    click('rnext');
  }
  assert.equal(A.S.stage,'state');
  assert.ok(app.innerHTML.includes('答对 5 / 5'));
  for (const [i,ev] of A.S.evidence.entries()) {
    assert.equal(ev.ok, 1);
    assert.equal(ev.note,'选择 ' + A.D.RAPID[i].answer);
  }
});

test('旧存档的二分草稿按新位置恢复一次，原有已提交的评估和选项记录不变', () => {
  for (const done of [false,true]) {
    const { A, map } = createApp();
    const ans = Object.fromEntries(['q1','q2','q3','q4'].map(id => [id,{ first:'B', final:'B' }]));
    A.S.rapid = { idx:3, done, ans };
    if (done) A.S.evidence = [{ stage:'rapid',task:'q2',id:'E01',ok:1,final:'B',note:'选择 B',dims:['reasoning'] }];
    const saved = JSON.stringify(A.S.evidence);
    A.save();
    for (let i=0; i<2; ++i) {
      const { A:current } = createApp(map);
      assert.equal(JSON.stringify(current.S.evidence), saved);
      for (const q of current.D.RAPID.slice(0, 4)) {
        assert.equal(current.S.rapid.ans[q.id].first, q.answer);
        assert.equal(current.S.rapid.ans[q.id].final, q.answer);
      }
      assert.equal(!!current.S.rapid.archived,done);
      current.save();
    }
  }
});

test('P0-1：二分查找各小节统一使用超时报错版本主线，且分巧克力乘法防溢出', () => {
  const { A, app, click } = createApp();
  click('start', { to: 'material' });
  assert.equal(A.lesson.parts.length, 8);
  for (let i = 0; i < A.lesson.parts.length; i++) {
    click('sec', { i: String(i) });
    assert.doesNotMatch(app.innerHTML, /60 分|达标者|1,024 人|2,048 人|及格成绩/, `第 ${i + 1} 节存在残留旧例子文案`);
  }
  const star5Blanks = A.D.CODE.star5.blanks.cnt.map((x) => x[1]).join(' ');
  assert.ok(star5Blanks.includes('1LL * (h[i] / mid) * (w[i] / mid)'));
});

test('P0-2 & P0-3b：独立检测已通过题自动封章免重做，编程题支持试跑公开样例', () => {
  const { A, app, click } = createApp();
  A.S = A.K.newSession('me');
  A.K.rapidFinish(A.S);
  for (const id of A.S.deep.plan.tasks) A.K.deepSubmit(A.S, id, { skip: true });
  A.K.go(A.S, 'support');
  A.K.supportDone(A.S);
  A.go('verify');
  A.render();
  // 先试跑公开样例（正确代码）
  A.sst('vprog', A.D.PROG.vprog).code = A.D.PROG.vprog.sampleOk;
  click('vsample');
  assert.ok(app.innerHTML.includes('vsample-box'));
  assert.ok(app.innerHTML.includes('1 组公开样例试跑结果'));
  // 第 1 轮交卷：vcode、v3、vprog 通过，v2 答错
  A.K.verifySubmit(A.S, { ...A.D.PERSONAS.D.script.verify, v2: 'A' });
  A.render();
  assert.ok(app.innerHTML.includes('复验剩余 1 题'));
  // 点击增量复验：3 题锁定为已封章，只开放第 2 题
  click('vredo');
  assert.equal((app.innerHTML.match(/q-locked/g) || []).length, 3);
  assert.equal((app.innerHTML.match(/class="sealed"/g) || []).length, 3);
  assert.ok(app.innerHTML.includes('增量复验 · 只需完成剩余 1 题'));
  click('pick', { key: 'v2', v: 'B' });
  click('vsub');
  assert.equal(A.S.verify.status, 'pass');
  assert.equal(A.K.diagnose(A.S).coreSealed, true);
});

test('在线模式下 AI 主动介入实时调用 /api/evaluate 生成针对性点拨与动态思考题', async () => {
  const { A, ctx, app, click } = createApp();
  const calls = [];
  Object.assign(ctx, {
    AbortController,
    location: { protocol: 'http:' },
    async fetch(url, options) {
      if (url === '/api/assistant/status') return { ok: true, status: 200, json: async () => ({ configured: true, model: 'deepseek-chat' }) };
      assert.equal(url, '/api/evaluate');
      const body = JSON.parse(options.body);
      calls.push(body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          why: body.scene === 'guess' ? '连续偏离中点' : '随堂动态思考',
          text: body.scene === 'guess'
            ? '你刚刚连续猜了边缘数 1 和 3，如果下一轮直接猜中间值 51，一次能排除多少个数？'
            : '如果中点刚好等于 60 ms，为什么不能把中点本身也排除掉？',
          source: 'llm'
        })
      };
    }
  });
  click('start', { to: 'material' });
  A.U.guess.secret = 73;
  for (const input of ['1', '3']) {
    A.U.ins.guess = input;
    click('guess', { v: 'go' });
  }
  assert.equal(A.U.pro.guess, 'show');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].kind, 'nudge');
  assert.equal(calls[0].scene, 'guess');
  // 等待异步大模型响应到达
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setImmediate(r));
  assert.ok(app.innerHTML.includes('你刚刚连续猜了边缘数 1 和 3'));

  // 全 8 节均含 .pro-slot，且点击「和小证聊聊这题」会带入动态思考题到并排对话框
  click('sec', { i: '2' });
  assert.ok(app.innerHTML.includes('data-pro-delay="2"'));
  A.U.proAi['delay-2'] = { status: 'ready', text: '如果中点刚好等于 60 ms，为什么不能把中点本身也排除掉？', why: '随堂动态思考' };
  A.U.pro.delay = 'sec-2';
  A.render();
  assert.ok(app.innerHTML.includes('和小证聊聊这题'));
  click('delayChat', { sec: '2' });
  assert.equal(A.U.drawer, 'chat');
  assert.ok(A.getChatDraft().includes('如果中点刚好等于 60 ms'));
});
