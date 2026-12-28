'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../js/engine.js');
const D = require('../js/data.js');
const correct = D.PERSONAS.D.script;
const failedStar = D.PERSONAS.F.script.star4;
const primary = (s) => K.pathAdvice(s).options[0].id;

function rapid(answers = {}) {
  const s = K.newSession('me');
  for (const [id, final] of Object.entries(answers)) s.rapid.ans[id] = { first: final, final };
  K.rapidFinish(s);
  return s;
}

function skipPractice() {
  const s = rapid();
  for (const id of s.deep.plan.tasks) K.deepSubmit(s, id, { skip: true });
  K.go(s, 'support');
  K.supportDone(s);
  K.go(s, 'verify');
  return s;
}

test('基础题全跳过，未评估不推断为薄弱，进阶仍可继续', () => {
  const s = skipPractice();
  assert.equal(s.deep.done, true);
  assert.equal(s.snaps.rapid.label.key, 'none');
  assert.equal(s.snaps.deep.label.key, 'none');
  assert.doesNotMatch(s.deep.plan.reason, /薄弱|全部答对/);
  assert.match(s.support.noneReason, /作答|记录/);
  assert.equal(K.pickStrategy(s).primary, null);
  assert.equal(s.evidence.length, 8);
  for (const dim of Object.values(K.diagnose(s).dims)) {
    assert.equal(dim.level, null);
    assert.deepEqual(dim.ids, []);
  }
});

test('只回答部分基础题时，优先检查实际错误，不推断未答维度', () => {
  const partial = rapid({ q1: 'B' });
  assert.doesNotMatch(partial.snaps.rapid.label.name, /掌握|稳定/);
  assert.doesNotMatch(partial.deep.plan.reason, /薄弱|全部答对/);
  assert.equal(rapid({ q3: 'A' }).deep.plan.target, 'counter');
  assert.doesNotMatch(rapid({ q1: 'B', q2: 'D', q4: 'A' }).deep.plan.reason, /全部答对/);
});

test('部分作答出现多项错误时，辅导仍优先指向实际薄弱项', () => {
  const s = rapid({ q2: 'A', q4: 'B' });
  for (const id of s.deep.plan.tasks) K.deepSubmit(s, id, { skip: true });
  assert.deepEqual(K.pickStrategy(s).list, ['s2', 's3']);
});

test('跳过与空白检测均可重新作答，保留记录且不判错', () => {
  for (const p of [{ skip: true }, {}, { code: { mid: '0' }, prog: D.PROG.vprog.initial }]) {
    const s = skipPractice();
    K.verifySubmit(s, p);
    assert.equal(s.verify.status, 'skipped');
    assert.equal(primary(s), 'verify');
    assert.equal(K.diagnose(s).label.key, 'none');
    assert.ok(s.evidence.every((e) => e.ok === null));
    assert.equal(K.proven(s), false);
  }
});

test('独立检测漏答一题不算答错，也不能验证该题的能力', () => {
  for (const key of ['code', 'v2', 'v3', 'prog']) {
    const s = skipPractice();
    K.verifySubmit(s, { ...correct.verify, [key]: null });
    assert.equal(s.verify.status, 'partial');
    const d = K.diagnose(s);
    const omitted = s.evidence.find((e) => e.stage === 'verify' && e.ok === null);
    assert.equal(d.coreSealed, false);
    for (const id of omitted.dims) assert.notEqual(d.dims[id].phase, 'seal', id);
    assert.equal(primary(s), 'reverify');
    assert.ok(!K.pathAdvice(s).options.some((o) => o.id === 'support'));
    assert.equal(K.proven(s), false);
  }
});

test('增量复验分维封章：已通过题跨轮锁定免重做，仅需补测未通过或漏答题', () => {
  const s = skipPractice();
  // 第 1 轮：vcode/v3/vprog 通过，v2 答错 -> 3 题封章，仅剩 v2
  K.verifySubmit(s, { ...correct.verify, v2: 'A' });
  assert.equal(K.diagnose(s).dims.code.phase, 'seal');
  assert.equal(K.diagnose(s).dims.complexity.phase, 'seal');
  assert.equal(K.diagnose(s).dims.concept.phase, 'ink');
  assert.deepEqual(Object.keys(K.verifyPassed(s)).sort(), ['v3', 'vcode', 'vprog']);
  // 第 2 轮仅提交未通过的 v2（不重交已封章题），即可全部通过
  K.verifySubmit(s, { v2: 'B' });
  assert.equal(s.verify.status, 'pass');
  assert.equal(K.diagnose(s).coreSealed, true);
  assert.equal(primary(s), 'star4');
  assert.equal(K.proven(s), false);

  // 漏答同维度题（vcode 通过、vprog 漏答）时，code 不能提前封章；补交 prog 后即全部封章
  const s2 = skipPractice();
  K.verifySubmit(s2, { ...correct.verify, prog: null });
  assert.notEqual(K.diagnose(s2).dims.code.phase, 'seal');
  assert.equal(K.diagnose(s2).coreSealed, false);
  assert.equal(primary(s2), 'reverify');
  K.verifySubmit(s2, { prog: correct.verify.prog });
  assert.equal(s2.verify.status, 'pass');
  assert.equal(K.diagnose(s2).coreSealed, true);

  // fresh: true 时允许清空旧封章整卷重测
  K.verifySubmit(s2, { ...correct.verify, prog: null, fresh: true });
  assert.notEqual(K.diagnose(s2).dims.code.phase, 'seal');
  assert.equal(K.diagnose(s2).coreSealed, false);
});

test('多次补差只针对本轮错题，旧轮次和拒绝记录不耗尽策略', () => {
  const s = skipPractice();
  for (let i = 0; i < 5; i++) {
    K.verifySubmit(s, { ...correct.verify, v2: 'A' });
    assert.equal(primary(s), 'support');
    K.offer(s, 'path');
    assert.equal(s.support.cur?.strategy, 's1');
    K.supportDecide(s, i % 2 ? 'decline' : 'accept');
    if (s.support.cur) K.supportTry(s, { a: D.STRATEGIES.s1.task.answer });
    assert.equal(K.pickStrategy(s).primary, null);
    K.supportDone(s);
  }
  assert.equal(s.support.rounds.length, 5);
  assert.equal(K.proven(s), false);
});

test('每次补差中的三轮上限单独计算，提前退出不会误报为提示已到上限', () => {
  const s = skipPractice();
  for (let n = 0; n < 2; n++) {
    K.verifySubmit(s, { code: D.PERSONAS.A.script.verify.code, v2: 'A', v3: 'B' });
    K.offer(s, 'path');
    const chosen = new Set();
    for (let i = 0; i < 3; i++) {
      chosen.add(s.support.cur.strategy);
      K.supportDecide(s, 'accept');
      K.supportGiveUp(s);
      assert.equal(K.canSupportMore(s), i < 2);
      if (i < 2) K.supportMore(s);
    }
    assert.equal(chosen.size, 3);
    K.supportDone(s);
  }
  assert.equal(s.support.rounds.length, 6);
  assert.doesNotMatch(K.trace(s).map((step) => step.body).join(''), /提示到上限/);
});

test('五星挑战不能替代四星验证，挑战失败也不撤销已有掌握结论', () => {
  const s = skipPractice();
  K.verifySubmit(s, correct.verify);
  K.starSubmit(s, 5, correct.star5);
  assert.equal(K.proven(s), false);
  assert.equal(primary(s), 'star4');
  K.starSubmit(s, 4, correct.star4);
  K.starSubmit(s, 5, { ...correct.star5, cnt: 'area' });
  assert.notEqual(s.star5.status, 'pass');
  assert.equal(K.proven(s), true);
});

test('四星未通过，拒绝、放弃都不能记为已完成补差，重试后重新判断', () => {
  const s = skipPractice();
  K.verifySubmit(s, correct.verify);
  for (const decision of ['decline', 'giveup', 'solve', 'decline']) {
    K.starSubmit(s, 4, failedStar);
    assert.equal(primary(s), 'support');
    K.offer(s, 'path');
    assert.equal(s.support.cur?.strategy, 's5');
    K.supportDecide(s, decision === 'decline' ? 'decline' : 'accept');
    if (decision === 'giveup') K.supportGiveUp(s);
    if (decision === 'solve') K.supportTry(s, { c: correct.deep.variant.runs[0] });
    K.supportDone(s);
    assert.equal(s.star4.remed, decision === 'solve');
    assert.equal(primary(s), decision === 'solve' ? 'star4' : 'support');
    assert.equal(K.proven(s), false);
  }
  K.starSubmit(s, 4, correct.star4);
  assert.equal(K.proven(s), true);
  assert.equal(primary(s), 'next');
});

test('六位模拟学生的诊断、辅导、检测及最终路径与预设场景一致', () => {
  const expected = {
    A: ['gap', 's1', 'partial', 'support', false],
    B: ['misc', 's3', 'pass', 'next', true],
    C: ['tlow', 's5', 'pass', 'next', true],
    D: ['pending', null, 'pass', 'next', true],
    E: ['unsure', 's6', 'pass', 'star4', false],
    F: ['misc', 's2', 'pass', 'support', false],
  };
  for (const [id, want] of Object.entries(expected)) {
    const s = K.newSession(id);
    K.autoTo(s, 'support');
    const before = [s.snaps.deep.label.key, s.support.cur?.strategy ?? null];
    K.autoTo(s, 'report');
    assert.equal(s.stage, 'report');
    assert.deepEqual([...before, s.verify.status, primary(s), K.proven(s)], want, id);
    if (id === 'A') assert.deepEqual(s.support.rounds.map((r) => r.strategy), ['s1', 's2']);
    if (id === 'D') assert.equal(K.diagnose(s).dims.transfer.level, 4);
  }
});

test('只错了一题且没答过其他题时，不推断表现是否稳定', () => {
  const s = rapid({ q1:'D' });
  assert.equal(s.deep.plan.target, 'explain');
  assert.doesNotMatch(s.snaps.rapid.label.detail, /部分完成|表现不稳定/);
  assert.doesNotMatch(s.deep.plan.reason, /最薄弱/);
});

test('进阶编程题区分语法错（CE）与算法逻辑错：修正 CE 后首轮有效 AC 仍记满分', () => {
  const CE_SRC = 'int l = 0, r = n - 1\nreturn l;';
  // 场景 1：先出现 2 次语法错，修正语法后首次有效运行即全部 AC -> ok 应为 1，不折算为 0.5
  const s1 = rapid({ q1: 'B', q2: 'D', q3: 'C', q4: 'A', q5: 'B' });
  const ev1 = K.deepSubmit(s1, 'fix', { runs: [CE_SRC, CE_SRC, D.PROG.fix.sampleOk] });
  assert.equal(ev1.ok, 1);
  assert.match(ev1.note, /语法\/编译错误.*不扣算法分/);
  assert.equal(s1.deep.results.fix.analysis.ceCount, 2);
  assert.equal(s1.deep.results.fix.analysis.logicRuns, 1);

  // 场景 2：出现 1 次算法逻辑错（WA）后再 AC -> 仍折算为 0.5
  const s2 = rapid({ q1: 'B', q2: 'D', q3: 'C', q4: 'A', q5: 'B' });
  const ev2 = K.deepSubmit(s2, 'fix', { runs: [D.PROG.fix.sampleBad, D.PROG.fix.sampleOk] });
  assert.equal(ev2.ok, 0.5);

  // 场景 3：仅提交无法编译的代码 -> ok 仍为 0
  const s3 = rapid({ q1: 'B', q2: 'D', q3: 'C', q4: 'A', q5: 'B' });
  const ev3 = K.deepSubmit(s3, 'fix', { runs: [CE_SRC] });
  assert.equal(ev3.ok, 0);
  assert.match(ev3.note, /无法通过编译/);
});

test('独立检测公开样例只测 1 组简单输入，拦语法/笔误但不泄露 +1 隐藏边界', () => {
  const pt = D.PROG.vprog;
  // 语法错误立即拦截
  const jCe = K.judgeSample(pt, 'int l = 0\nreturn 1;');
  assert.ok(jCe.ce);
  assert.equal(jCe.allAC, false);
  // 简单返回值笔误（如少 +1 算成 l - first）能被公开样例拦下
  const jTypo = K.judgeSample(pt, pt.sampleOk.replace('return l - first + 1;', 'return l - first;'));
  assert.equal(jTypo.total, 1);
  assert.equal(jTypo.allAC, false);
  // 缺 +1 死循环隐患（sampleBad）在单元素匹配公开样例 [1,2,3,4,5], x=3 上可通过，不泄露隐藏边界测试点
  const jBadSample = K.judgeSample(pt, pt.sampleBad);
  assert.equal(jBadSample.total, 1);
  assert.equal(jBadSample.allAC, true);
  // 正式判题（8 组隐藏测试点）仍准确拦下 sampleBad
  assert.equal(K.judgeSrc(pt, pt.sampleBad).allAC, false);
  assert.equal(K.judgeSrc(pt, pt.sampleOk).allAC, true);
});

test('复杂度纳入基础快测，辅导严格遵守证据优先且不硬塞 s4', () => {
  // 1. 仅错 q5（复杂度）时，进阶定向补测 complexity，辅导指向 s4
  const sComp = rapid({ q1: 'B', q2: 'D', q3: 'C', q4: 'A', q5: 'D' });
  assert.equal(sComp.deep.plan.target, 'complexity');
  assert.equal(K.diagnose(sComp).dims.complexity.level, 1);
  for (const id of sComp.deep.plan.tasks) K.deepSubmit(sComp, id, { skip: true });
  assert.deepEqual(K.pickStrategy(sComp).list, ['s4']);

  // 2. 基础缺口（q1-q4 全错）但 q5（复杂度）答对时，不硬塞无依据的 s4
  const sGapNoComp = rapid({ q1: 'A', q2: 'A', q3: 'A', q4: 'B', q5: 'B' });
  assert.equal(sGapNoComp.snaps.rapid.label.key, 'gap');
  for (const id of sGapNoComp.deep.plan.tasks) K.deepSubmit(sGapNoComp, id, { skip: true });
  const strat = K.pickStrategy(sGapNoComp);
  assert.equal(strat.primary, 's1');
  assert.ok(!strat.list.includes('s4'), '复杂度已答对时不应硬塞 s4');
});
