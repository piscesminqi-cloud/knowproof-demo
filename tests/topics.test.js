const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');

// data-v 是题库选项下标，屏幕上的字母会随本轮排列变化。
function pick(click, value) {
  for (const id of [].concat(value)) click('topicPick', { v: String(id) });
}

function wrongAnswer(q) {
  if (q.mode === 'order') return [...q.answer].reverse();
  if (q.mode === 'multi') return [q.answer[0], q.options.findIndex((_, i) => !q.answer.includes(i))];
  return (q.answer + 1) % q.options.length;
}

function checkQuestion(q, stems) {
  const { type, stem, options, answer, mode, why, code, rows, graph } = q;
  assert.ok([type, stem, why].every(text => typeof text === 'string' && text.trim()));
  assert.ok(!stems.has(stem), stem);
  stems.add(stem);
  assert.ok([undefined, 'multi', 'order'].includes(mode), stem);
  assert.ok(Array.isArray(options) && options.every(s => typeof s === 'string' && s.trim()), stem);
  assert.equal(new Set(options).size, options.length, stem);
  assert.ok(mode === 'order' ? options.length >= 4 && options.length <= 6 : options.length === 4, stem);
  assert.equal(Array.isArray(answer), mode != null, stem);
  const keys = [].concat(answer);
  assert.ok(keys.every(k => Number.isInteger(k) && k >= 0 && k < options.length), stem);
  assert.equal(new Set(keys).size, keys.length, stem);
  if (mode === 'order') assert.equal(keys.length, options.length, stem);
  if (mode === 'multi') assert.ok(keys.length >= 2 && keys.length < options.length, stem);
  if (code != null) assert.ok(typeof code === 'string' && code.trim(), stem);
  if (rows) assert.ok(rows.length && rows.every(row => row.length >= 2 && row.every(s => typeof s === 'string' && s.trim())), stem);
  if (graph) {
    const { nodes, edges } = graph;
    assert.equal(nodes.length, new Set(nodes).size, stem);
    assert.ok(edges.length && edges.every(([a,b,w]) => nodes.includes(a) && nodes.includes(b) &&
      (w == null || Number.isFinite(w))), stem);
  }
}

test('地图 6 章 41 节均可进入，新存档没有示例成绩', () => {
  const { A, app, click } = createApp();
  const nodes = A.D.TREE.flatMap(c => c.nodes);
  assert.equal(A.D.TREE.length, 6);
  assert.equal(nodes.length, 41);
  assert.equal(Object.keys(A.topics).length, 40);
  assert.deepEqual(Object.keys(A.challenges).sort(), Object.keys(A.topics).sort());
  assert.match(app.innerHTML, /已完成 0 \/ 41/);
  assert.doesNotMatch(app.innerHTML, /未解锁|演示版本仅开放|示例进度/);
  const questions = new Set();
  for (const n of nodes) {
    assert.equal(A.nodeStatus(n), 'open');
    assert.match(app.innerHTML, new RegExp('data-act="node" data-id="' + n.id + '"'));
    click('node', { id:n.id });
    if (n.id === 'bsearch') {
      assert.match(app.innerHTML, /data-act="start" data-to="material"/);
      click('close');
      continue;
    }
    const lesson = A.topics[n.id];
    assert.equal(A.activeTopic().id, n.id);
    assert.equal(A.U.drawer, null);
    assert.ok(app.innerHTML.includes(A.esc(lesson.example)), n.name);
    assert.equal(lesson.steps.length, 3);
    for (const text of [lesson.intro,lesson.tip,lesson.code,...lesson.steps]) {
      assert.ok(text.trim() && app.innerHTML.includes(A.esc(text)), n.name);
    }
    const bank = A.challenges[n.id];
    assert.equal(bank.length, 3);
    assert.ok(bank.some(q => !q.mode) && bank.some(q => q.mode), n.name);
    assert.ok(bank.some(q => q.rows || q.code || q.graph), n.name);
    for (const q of bank) checkQuestion(q, questions);
    click('home');
  }
  assert.equal(questions.size, 120);
  assert.match(app.innerHTML, /已完成 0 \/ 41/);
});

test('40 节逐一走通提交、解释、错题重练、报告和记录，不改动二分的作答', () => {
  const { A, app, click, map } = createApp();
  click('start', { to:'rapid' });
  click('pick', { key:'rapid', v:'B' });
  click('home');
  const original = JSON.stringify(A.S.rapid);
  for (const [id, bank] of Object.entries(A.challenges)) {
    click('node',{id});
    click('topicPage',{page:'2'});
    assert.equal(A.topicProgress().page,0);
    click('topicPage',{page:'1'});
    const p = A.topicProgress();
    const layouts = structuredClone(p.layouts);
    for (let i=0; i<3; i++) {
      const q = bank[i];
      assert.equal(p.index, i);
      assert.ok(app.innerHTML.includes(A.esc(q.stem)),id);
      const visible = [...app.innerHTML.matchAll(/data-act="topicPick" data-v="(\d+)"/g)].map(m => +m[1]);
      assert.deepEqual(visible, layouts[i], id);
      assert.deepEqual([...visible].sort(), Array.from(q.options.keys()), id);
      if (q.mode === 'order') assert.notDeepEqual(visible, [...q.answer], id);
      const value = i === 1 ? wrongAnswer(q) : q.answer;
      pick(click, value);
      assert.ok(A.quiet());
      assert.equal(p.history.length, i);
      click('topicSubmit');
      pick(click, q.answer);
      click('topicSubmit');
      assert.equal(p.history.length, i+1, id);
      assert.deepEqual(structuredClone(p.answers[i]), structuredClone(value), id);
      assert.equal(p.history[i].ok, i !== 1, id);
      assert.ok(!A.quiet());
      assert.ok(app.innerHTML.includes(A.esc(q.why)),id);
      click('topicNext');
    }
    assert.match(app.innerHTML,/答对 2 \/ 3 题/);
    assert.ok(app.innerHTML.includes('建议重练　' + A.esc(bank[1].type)),id);
    assert.ok(app.innerHTML.includes('正确答案　' + A.esc(A.quiz.describe(bank[1], bank[1].answer))),id);
    assert.ok(app.innerHTML.includes(A.esc(A.quiz.describe(bank[1], wrongAnswer(bank[1])))),id);
    assert.equal((app.innerHTML.match(/正确答案　/g)||[]).length,1,id);
    assert.equal(A.topicStatus(id),'review');
    click('topicRetry',{mode:'wrong'});
    assert.equal(p.index,1);
    assert.deepEqual([...p.round], [1]);
    assert.notDeepEqual([...p.layouts[1]], layouts[1]);
    for (const i of [0,2]) assert.deepEqual([...p.layouts[i]], layouts[i]);
    pick(click, bank[1].answer);
    click('topicSubmit');
    click('topicNext');
    assert.match(app.innerHTML,/答对 3 \/ 3 题/);
    assert.doesNotMatch(app.innerHTML,/正确答案　|建议重练　/);
    assert.equal(A.topicStatus(id),'sealed');
    click('drawer',{v:'ev'});
    assert.equal((app.innerHTML.match(/class="evi"/g)||[]).length,4);
    click('close');
    click('home');
  }
  assert.match(app.innerHTML,/已完成 40 \/ 41/);
  click('drawer',{v:'ev'});
  assert.match(app.innerHTML,/欧拉函数 · 4 条/);
  assert.match(app.innerHTML,/共 160 条/);
  click('close');
  const restored = createApp(map);
  restored.click('resume');
  assert.equal(restored.A.S.stage,'rapid');
  assert.equal(restored.A.S.rapid.ans.q1.final,'B');
  assert.equal(JSON.stringify(restored.A.S.rapid),original);
  assert.equal(restored.A.S.evidence.length,0);
  assert.equal(restored.A.topicStatus('euler'),'sealed');
  restored.click('restart');
  assert.equal(restored.A.topicStatus('euler'),'sealed');
});

test('多选至少选两项才能提交，少选一项会标为漏选，倒序选全仍得分', () => {
  const { A, app, click } = createApp();
  click('node', { id:'dfs' });
  click('topicPage', { page:'1' });
  const [multi, ...rest] = A.challenges.dfs;
  const p = A.topicProgress();
  assert.equal(multi.mode, 'multi');
  assert.equal(multi.answer.length, 3);
  pick(click, multi.answer[0]);
  assert.match(app.innerHTML, /data-act="topicSubmit" disabled/);
  click('topicSubmit');
  assert.equal(p.history.length, 0);
  pick(click, multi.answer[1]);
  click('topicSubmit');
  assert.equal(p.history[0].ok, false);
  assert.match(app.innerHTML, /漏选/);
  assert.doesNotMatch(app.innerHTML, /误选/);
  click('topicNext');
  for (const q of rest) {
    pick(click, q.answer);
    click('topicSubmit');
    click('topicNext');
  }
  assert.match(app.innerHTML, /答对 2 \/ 3 题/);
  assert.ok(app.innerHTML.includes(A.esc(multi.options[multi.answer[2]])));
  click('topicRetry', { mode:'wrong' });
  pick(click, [...multi.answer].reverse());
  click('topicSubmit');
  assert.equal(p.history.at(-1).ok, true);
  click('topicNext');
  assert.equal(p.page, 2);
  assert.match(app.innerHTML, /答对 3 \/ 3 题/);
});

test('图上选点与下方排序选项共用顺序，支持取消、重排和跨刷新续答', () => {
  const { A, click, app, map } = createApp();
  click('node', { id:'bfs' });
  click('topicPage', { page:'1' });
  const [first, order] = A.challenges.bfs;
  pick(click, first.answer);
  click('topicSubmit');
  click('topicNext');
  const p = A.topicProgress(), layout = structuredClone(p.layouts);
  const sequence = [...order.answer];
  assert.match(app.innerHTML, /data-surface="graph"/);
  const point = id => click('topicPick', { v:String(id), surface:'graph' });
  point(sequence[0]);
  pick(click, sequence[1]);
  point(sequence[2]);
  point(sequence[1]);
  assert.deepEqual([...p.draft], [sequence[0], sequence[2]]);
  assert.equal((app.innerHTML.match(/class="quiz-vertex visited"/g) || []).length, 2);
  click('topicSubmit');
  assert.equal(p.history.length, 1);
  click('topicClear');
  assert.equal(p.draft, undefined);
  assert.doesNotMatch(app.innerHTML, /class="quiz-vertex visited"/);
  pick(click, sequence.slice(0, 3));
  click('topicPrev');
  click('topicNext');
  assert.deepEqual([...p.draft], sequence.slice(0, 3));

  const restored = createApp(map);
  restored.ctx.location = { hash:'#topic/bfs' };
  restored.dispatch('hashchange');
  const saved = restored.A.topicProgress();
  assert.equal(saved.index, 1);
  assert.deepEqual(structuredClone(saved.layouts), layout);
  assert.deepEqual([...saved.draft], sequence.slice(0, 3));
  assert.equal(saved.history.length, 1);
  pick(restored.click, sequence.slice(3));
  restored.click('topicSubmit');
  assert.equal(saved.history.length, 2);
  assert.equal(saved.history[1].ok, true);
  assert.doesNotMatch(restored.app.innerHTML, /data-surface="graph"|data-act="topicClear"/);
});

test('重练会重新打乱题目选项，上次报告保留到新一轮完成，错题可逐一回看', () => {
  const { A, click, app } = createApp();
  click('node', { id:'msort' });
  click('topicPage', { page:'1' });
  const bank = A.challenges.msort, p = A.topicProgress();
  for (const q of bank) {
    pick(click, q.answer);
    click('topicSubmit');
    click('topicNext');
  }
  const previous = structuredClone(p.result), layouts = structuredClone(p.layouts);
  click('topicRetry');
  for (const [i,q] of bank.entries()) {
    assert.notDeepEqual([...p.layouts[i]], layouts[i]);
    if (q.mode === 'order') assert.notDeepEqual([...p.layouts[i]], [...q.answer]);
  }
  const [order, multi, single] = bank;
  pick(click, wrongAnswer(order));
  click('topicSubmit');
  assert.match(app.innerHTML, /第 1 步应先选/);
  click('topicNext');
  pick(click, multi.answer[0]);
  click('topicPage', { page:'2' });
  assert.match(app.innerHTML, /上次学习报告.*答对 3 \/ 3 题/);
  assert.deepEqual(structuredClone(p.result), previous);
  assert.doesNotMatch(app.innerHTML, /data-act="topicReview"|data-act="topicRetry"/);
  click('topicPage', { page:'1' });
  assert.deepEqual([...p.draft], [multi.answer[0]]);
  pick(click, multi.answer.slice(1));
  click('topicSubmit');
  click('topicNext');
  pick(click, wrongAnswer(single));
  click('topicSubmit');
  click('topicNext');
  assert.match(app.innerHTML, /答对 1 \/ 3 题/);
  assert.equal(A.topicStatus('msort'), 'sealed');
  assert.equal((app.innerHTML.match(/正确答案　/g) || []).length, 2);
  click('topicRetry', { mode:'wrong' });
  assert.deepEqual([...p.round], [0, 2]);
  pick(click, order.answer);
  click('topicSubmit');
  click('topicNext');
  assert.equal(p.index, 2);
  click('topicPrev');
  assert.equal(p.index, 0);
  click('topicNext');
  pick(click, single.answer);
  click('topicSubmit');
  click('topicNext');
  assert.match(app.innerHTML, /答对 3 \/ 3 题/);
  assert.equal(p.history.length, 8);
});

test('旧题库成绩和记录保留，旧选项序号不会被新题重判', () => {
  const { A, map } = createApp();
  const legacy = passed => ({
    page:2, index:2, passed, answers:[0, 1, 2], result:[0, 1, 2],
    history:[0, 1, 2].map((pick, idx) => ({ idx, pick, ok:passed || idx !== 1, time:Date.now() }))
  });
  A.S.courses = { euler:legacy(true), bfs:legacy(false) };
  A.save();
  const restored = createApp(map);
  for (const [id, status] of [['euler', 'sealed'], ['bfs', 'review']]) {
    restored.click('node', { id });
    const p = restored.A.topicProgress();
    assert.equal(p.version, 2);
    assert.equal(restored.A.topicStatus(id), status);
    assert.deepEqual([...p.previous.result], [0, 1, 2]);
    assert.equal(p.result, undefined);
    assert.equal(p.answers.length, 0);
    assert.equal(p.history.length, 3);
    restored.click('drawer', { v:'ev' });
    assert.match(restored.app.innerHTML, /原练习 · 第 2 题/);
    assert.ok(restored.app.innerHTML.includes('当时选择了 B　' + (status === 'sealed' ? '答对' : '答错')));
    restored.click('close');
    restored.click('home');
  }
  assert.equal(createApp(map).A.topicRecordCount(), 6);
});

test('欧拉函数不要求先学质数。交互例题与互质计数相符，链接、练习和前置课可以来回切换', () => {
  const { A, app, ctx, dispatch, click, map } = createApp();
  ctx.location = {hash:'#topic/euler'};
  dispatch('hashchange');
  assert.equal(A.activeTopic().id,'euler');
  assert.match(app.innerHTML,/φ\(12\) = 4/);
  for (const [n,result] of [[1,1],[7,6],[8,4],[18,6],[36,12]]) {
    click('eulerN',{v:String(n)});
    assert.ok(app.innerHTML.includes('φ('+n+') = '+result));
    assert.equal((app.innerHTML.match(/class="coprime"/g)||[]).length,result);
  }
  click('topicOpen',{id:'prime'});
  assert.equal(A.activeTopic().id,'prime');
  click('home');
  click('node',{id:'euler'});
  click('topicPage',{page:'1'});
  pick(click, A.challenges.euler[0].answer);
  click('topicSubmit');
  click('topicNext');
  const other = createApp(map);
  other.ctx.location = {hash:'#topic/euler'};
  other.dispatch('hashchange');
  assert.equal(other.A.topicProgress().index,1);
  assert.ok(other.app.innerHTML.includes(A.esc(A.challenges.euler[1].stem)));
  other.ctx.location.hash='';
  other.dispatch('hashchange');
  assert.equal(other.A.activeTopic(),null);
  other.ctx.location.hash='#topic/constructor';
  other.dispatch('hashchange');
  assert.equal(other.A.activeTopic(),null);
});

test('小证在短课和问答中使用当前知识点，独立选答案时只提供规则', async () => {
  const { A, app, ctx, click } = createApp();
  click('node',{id:'euler'});
  click('chat');
  click('ask',{q:'walkthrough'});
  assert.match(app.innerHTML,/互质/);
  assert.match(A.currentChatTurn().local,/φ\(12\)/);
  click('close');
  const calls = [];
  Object.assign(ctx,{ AbortController,location:{protocol:'http:'},fetch: async (url,options) => {
    if (options.method === 'POST') calls.push(JSON.parse(options.body));
    return {ok:true,json: async()=>({configured:true,answer:'新问题的解释'})};
  }});
  const settle = () => new Promise(resolve=>setImmediate(resolve));
  click('chat'); await settle();
  A.U.ins.chat='能换个例子吗？';
  click('send'); await settle();
  assert.match(calls[0].context,/欧拉函数/);
  assert.doesNotMatch(calls[0].context,/二分查找/);
  click('close');
  click('topicPage',{page:'1'});
  click('chat'); await settle();
  A.U.ins.chat='告诉我答案';
  click('send'); await settle();
  assert.match(A.currentChatTurn().local,/规则/);
  assert.equal(calls.length,1);
  click('close');
  click('home');
  click('node',{id:'dfs'});
  click('chat'); await settle();
  A.U.ins.chat='再举个例子';
  click('send'); await settle();
  assert.deepEqual(calls[1].history,[]);
  assert.match(calls[1].context,/深度优先搜索/);
  assert.equal(A.S.log.length,0);
});

test('从学习路径的下一课预览能直接去二分答案，返回原课仍在路径上', () => {
  const { A, app, click } = createApp();
  click('showSkipped');
  click('pact',{id:'explore'});
  assert.match(app.innerHTML,/data-act="topicOpen" data-id="bsans"/);
  click('topicOpen',{id:'bsans'});
  assert.equal(A.activeTopic().name,'二分答案');
  click('home');
  click('resume');
  assert.equal(A.S.stage,'path');
  assert.equal(A.S.verify.status,'skipped');
});
