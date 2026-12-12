const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');

// 手动推进浏览器时钟，完整检查每个停留画面和暂停后的剩余时长。
function player() {
  const env = createApp();
  const { ctx } = env;
  const queue = new Map();
  let now = 0, id = 0;
  ctx.performance = { now: () => now };
  ctx.setTimeout = (fn, delay) => { queue.set(++id, { fn, at: now + delay }); return id; };
  ctx.clearTimeout = key => queue.delete(key);
  const tick = ms => {
    const end = now + ms;
    while (queue.size) {
      assert.equal(queue.size, 1, '每次只应有一个待执行的定时器');
      const [key, { fn, at }] = queue.entries().next().value;
      if (at > end) break;
      queue.delete(key);
      now = at;
      fn();
    }
    now = end;
  };
  return { ...env, queue, tick };
}

test('自动演示复用真实评估和分级辅导，75 秒结束并停留在报告', () => {
  const { A, app, queue, tick, click } = player();
  assert.match(A.drawers.demo().body, /data-act="tourStart"/);
  assert.match(A.drawers.demo().body, /href="original\/index.html"/);
  click('tourStart');
  assert.match(app.innerHTML, /class="tour-screen" inert/);
  assert.equal(A.S.persona, 'F');
  assert.equal(A.S.rapid.ans.q3.conf, 'high');
  const stages = new Set();
  let sawPrompt = false, sawCorrection = false, sawChallenge = false;
  for (let second = 0; second < 75; second++) {
    stages.add(A.S.stage);
    if (A.U.pro.sup === 'show') sawPrompt = true;
    if (A.S.stage === 'deep' && A.S.snaps.deep?.dims.code.level === 2) sawCorrection = true;
    if (A.U.pathTask === 4) sawChallenge = true;
    assert.equal(queue.size, 1);
    tick(1000);
  }
  assert.deepEqual([...stages], ['rapid', 'state', 'deep', 'support', 'verify', 'path', 'report']);
  assert.ok(sawCorrection && sawPrompt && sawChallenge);
  assert.equal(A.S.support.rounds[0].level, 2);
  assert.equal(A.S.verify.status, 'pass');
  assert.equal(A.K.pathAdvice(A.S).rec, 'remed');
  assert.equal(A.K.diagnose(A.S).label.key, 'tlow');
  assert.equal(A.S.evidence.length, 13);
  assert.equal(A.S.log.filter(entry => entry.kind === 'proactive').length, 2);
  assert.match(app.innerHTML, /重播/);
  assert.equal(queue.size, 0);
});

test('暂停保留剩余时间，切到后台也会暂停，方向键不推进原向导', () => {
  const { A, ctx, dispatch, tick, click, queue } = player();
  click('tourStart');
  tick(3000);
  click('tourToggle');
  assert.equal(queue.size, 0);
  tick(10000);
  dispatch('keydown', { key: 'ArrowRight', target: {}, preventDefault() {} });
  assert.equal(A.S.stage, 'rapid');
  click('tourToggle');
  tick(1999);
  assert.equal(A.S.stage, 'rapid');
  tick(1);
  assert.equal(A.S.stage, 'state');
  ctx.document.hidden = true;
  dispatch('visibilitychange', {});
  ctx.document.hidden = false;
  dispatch('visibilitychange', {});
  tick(90000);
  assert.equal(A.S.stage, 'state');
  assert.equal(queue.size, 0);
  click('tourToggle');
  tick(90000);
  assert.equal(A.S.stage, 'report');
});

test('演示中途退出和重播后退出均保留存档、原向导、未提交内容和抽屉', () => {
  const { A, map, tick, click, dispatch, queue } = player();
  A.go('material');
  A.save();
  const storage = [...map];
  assert.ok(storage.length);
  A.S = A.K.newSession('B');
  A.S.guide = true;
  A.K.autoTo(A.S, 'deep');
  A.U.drawer = 'demo';
  A._drawer = 'demo';
  A._opener = { act: 'drawer', v: 'demo' };
  A.U.text.draft = '未提交的解释';
  const { S, U } = A;
  click('tourStart');
  tick(16000);
  A.save();
  assert.deepEqual([...map], storage);
  click('tourExit');
  assert.equal(A.S, S);
  assert.equal(A.U, U);
  assert.deepEqual(A._opener, { act: 'drawer', v: 'demo' });
  assert.equal(queue.size, 0);
  click('tourStart');
  tick(75000);
  click('tourReplay');
  assert.equal(A.S.stage, 'rapid');
  assert.equal(A.S.evidence.length, 0);
  assert.equal(queue.size, 1);
  const escape = { key: 'Escape', preventDefault() { escape.defaultPrevented = true; } };
  dispatch('keydown', escape);
  tick(90000);
  assert.equal(A.S, S);
  assert.equal(A.U.drawer, 'demo');
  assert.equal(A.U.text.draft, '未提交的解释');
  assert.deepEqual([...map], storage);
  assert.equal(queue.size, 0);
});

test('手动演示结束后切换到我，回到演示前的个人进度', () => {
  const { A, map, click } = player();
  A.go('rapid');
  A.onPick.rapid('B');
  A.save();
  const storage = [...map];
  click('persona', { id: 'F' });
  click('gnext');
  assert.equal(A.S.persona, 'F');
  assert.deepEqual([...map], storage);
  click('persona', { id: 'me' });
  assert.equal(A.S.persona, 'me');
  assert.equal(A.S.stage, 'rapid');
  assert.equal(A.S.rapid.ans.q1.final, 'B');
});

test('六位模拟学生逐步点击向导都能抵达报告，期间不写入个人记录', () => {
  for (const id of 'FABCDE') {
    const { A, app, click, map } = createApp();
    click('persona', { id });
    for (let n = 0; n < 45 && A.S.stage !== 'report'; n++) {
      assert.ok(app.innerHTML.includes('data-act="gnext"'), id);
      click('gnext');
    }
    assert.equal(A.S.stage, 'report', id);
    assert.ok(app.innerHTML.includes('查看全部作答记录'), id);
    assert.equal(A.K.proven(A.S), 'BCD'.includes(id), id);
    assert.equal(map.size, 0, id);
  }
});

test('汇报时可直达暂不检测的场景，从报告补做检测并恢复个人进度', () => {
  const { A, app, map, click } = createApp();
  click('start', { to:'rapid' });
  click('rskip');
  const before = [...map];
  click('drawer', { v:'demo' });
  assert.ok(app.innerHTML.includes('data-act="showSkipped"'));
  click('showSkipped');
  assert.equal(A.S.stage, 'path');
  assert.equal(A.S.verify.status, 'skipped');
  assert.equal(A.S.guide, false);
  click('pact', { id:'report' });
  assert.ok(app.innerHTML.includes('二分查找 · 待检测'));
  click('pact', { id:'verify' });
  assert.ok(app.innerHTML.includes('data-act="vsub"'));
  assert.deepEqual([...map], before);
  click('persona', { id:'me' });
  assert.equal(A.S.stage, 'rapid');
  assert.equal(A.S.rapid.idx, 1);
});
