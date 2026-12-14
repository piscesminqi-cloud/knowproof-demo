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
  for (let i = 0; i < 3; i++) click('rskip');
  assert.equal(A.S.evidence.length, 4);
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
  for (let i = 0; i < 4; i++) click('rskip');
  assert.ok(!A.views.state().html.includes('答对 0 / 4'));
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

test('二分四道基础题的答案位置各不相同，推演、评估和逐题回顾一致', () => {
  const { A, app, click } = createApp();
  click('start', { to:'rapid' });
  assert.deepEqual(Array.from(A.D.RAPID, q => q.answer), ['B','D','C','A']);
  for (const q of A.D.RAPID) {
    assert.ok(app.innerHTML.includes(A.esc(q.stem)));
    if (q.rows) assert.ok(app.innerHTML.includes('quiz-matrix'));
    if (q.code) assert.ok(app.innerHTML.includes('<pre class="code">'));
    click('pick', { key:'rapid', v:q.answer });
    if (q.askConf) click('conf', { v:'high' });
    click('rnext');
  }
  assert.equal(A.S.stage,'state');
  assert.ok(app.innerHTML.includes('答对 4 / 4'));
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
      for (const q of current.D.RAPID) {
        assert.equal(current.S.rapid.ans[q.id].first, q.answer);
        assert.equal(current.S.rapid.ans[q.id].final, q.answer);
      }
      assert.equal(!!current.S.rapid.archived,done);
      current.save();
    }
  }
});
