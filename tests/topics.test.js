const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');

test('地图 6 章 41 节均可进入，新存档没有示例成绩', () => {
  const { A, app, click } = createApp();
  const nodes = A.D.TREE.flatMap(c => c.nodes);
  assert.equal(A.D.TREE.length, 6);
  assert.equal(nodes.length, 41);
  assert.equal(Object.keys(A.topics).length, 40);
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
    assert.equal(lesson.quiz.length, 3);
    for (const [question, choices, answer, why] of lesson.quiz) {
      assert.ok(!questions.has(question), question);
      questions.add(question);
      assert.equal(new Set(choices).size, 3);
      assert.ok([0,1,2].includes(answer) && choices[answer] && why.trim());
    }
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
  for (const [id, l] of Object.entries(A.topics)) {
    click('node',{id});
    click('topicPage',{page:'2'});
    assert.equal(A.topicProgress().page,0);
    click('topicPage',{page:'1'});
    for (let i=0; i<3; i++) {
      const [q,,key,why] = l.quiz[i];
      assert.ok(app.innerHTML.includes(A.esc(q)));
      assert.ok(A.quiet());
      click('topicAnswer',{v:String(i===1 ? (key+1)%3 : key)});
      click('topicAnswer',{v:String(key)});
      assert.ok(!A.quiet());
      assert.ok(app.innerHTML.includes(A.esc(why)),id);
      click('topicNext');
    }
    assert.match(app.innerHTML,/答对 2 \/ 3 题/);
    assert.equal(A.topicStatus(id),'review');
    click('topicRetry',{mode:'wrong'});
    assert.equal(A.topicProgress().index,1);
    click('topicAnswer',{v:String(l.quiz[1][2])});
    click('topicNext');
    assert.match(app.innerHTML,/答对 3 \/ 3 题/);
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
  click('topicAnswer',{v:'0'});
  click('topicNext');
  const other = createApp(map);
  other.ctx.location = {hash:'#topic/euler'};
  other.dispatch('hashchange');
  assert.equal(other.A.topicProgress().index,1);
  assert.match(other.app.innerHTML,/φ\(18\)/);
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
