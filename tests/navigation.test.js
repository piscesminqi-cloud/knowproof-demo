const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');

// Use ordinary learner actions and render after each click, no guide.
function learner() {
  const env = createApp();
  const { click, A } = env;
  click('start', { to: 'rapid' });
  for (let i = 0; i < 4; i++) click('rskip');
  click('start', { to: 'deep' });
  for (let i = 0; i < 3; i++) { click('dskip'); A.U.deepRes = null; }
  click('start', { to: 'support' });
  click('sdone');
  assert.equal(A.S.stage, 'verify');
  click('vskip');
  if (A.S.stage === 'verify') click('start', { to: 'path' });
  return env;
}

test('推荐卡首屏可直接查看报告，跳过检测不会被算作掌握', () => {
  const { A, app, click } = learner();
  const html = app.innerHTML;
  assert.match(html.split('<main')[0], /data-to="report"(?! disabled)/);
  assert.ok(/data-id="report"[^>]*>查看学习报告/.test(html.split('<main')[1].split('</section>')[0]));
  click('pact', { id: 'report' });
  assert.equal(A.S.stage, 'report');
  assert.equal(A.K.proven(A.S), false);
});
test('跳过后从路径重开试卷，不再展示上次的结果', () => {
  const { A, app, click } = learner();
  click('pact', { id: 'verify' });
  assert.equal(A.S.stage, 'verify');
  assert.ok(app.innerHTML.includes('data-act="vsub"'));
  assert.ok(!app.innerHTML.includes('已跳过独立检测'));
});
test('侧栏首次从路径看报告；在报告中可直接恢复独立检测', () => {
  const { A, click, app } = learner();
  click('goto', { to: 'report' });
  assert.equal(A.S.stage, 'report');
  assert.ok(app.innerHTML.includes('data-id="verify"'));
  click('pact', { id: 'verify' });
  assert.ok(app.innerHTML.includes('data-act="vsub"'));
});
test('报告后返回重做，回首页再继续不会跳到历史最远步骤', () => {
  const { A, click, app } = learner();
  click('pact', { id: 'report' });
  click('pact', { id: 'reverify' });
  click('home');
  click('resume');
  assert.equal(A.S.stage, 'verify');
  assert.ok(app.innerHTML.includes('data-act="vsub"'));
});
test('其他选择在对话框里，预览下一知识点不会假装打开报告', () => {
  const { A, click, app } = learner();
  click('drawer', { v:'paths' });
  assert.ok(app.innerHTML.includes('role="dialog"'));
  click('pact', { id:'explore' });
  assert.equal(A.S.stage, 'path');
  assert.equal(A.U.nodeId, 'bsans');
  click('close');
  assert.equal(A.U.drawer, null);
});
test('六位学生的路径都明确提供报告，查看不会改变已验证的能力', () => {
  for (const id of 'FABCDE') {
    const { A, app, click } = createApp();
    A.S=A.K.newSession(id); A.K.autoTo(A.S, 'report'); A.go('path'); A.render();
    const before=A.K.proven(A.S);
    assert.ok(app.innerHTML.includes('查看学习报告'), id);
    click('pact',{ id:'report' });
    assert.equal(A.S.stage,'report');
    assert.equal(A.K.proven(A.S),before);
  }
});
test('模拟学生不改写个人进度；回到自己作答能接着学', () => {
  const { A, click, map } = createApp();
  click('start',{ to:'rapid' }); click('rskip');
  click('persona',{ id:'F' }); click('gnext');
  assert.equal(createApp(map).A.S.stage, 'rapid');
  click('persona',{ id:'me' });
  assert.equal(A.S.rapid.idx,1);
});
test('未提交的编程题在刷新后保留', () => {
  const { A, map, click, dispatch } = learner();
  click('pact', { id: 'reverify' });
  dispatch('input', { target:{ dataset:{ src:'vprog' }, value:'return 2;' } });
  dispatch('pagehide');
  const reload=createApp(map);
  assert.equal(reload.A.S.stage, 'verify');
  assert.equal(reload.A.U.src.vprog?.code,'return 2;');
  assert.equal(A.K.proven(reload.A.S),false);
});
test('选择暂不检测直接看路径，回来仍有未提交的选择', () => {
  const { A, click } = learner();
  click('pact',{id:'verify'});
  click('pick',{key:'v2',v:'A'});
  click('vskip');
  assert.equal(A.S.stage,'path');
  click('pact',{id:'verify'});
  assert.equal(A.U.pick.v2,'A');
});
test('明确标出只提交已答题，保留未答标记', () => {
  const { A, app, click } = learner();
  click('pact',{id:'verify'});
  click('pick',{key:'v2',v:'B'});
  assert.ok(app.innerHTML.includes('提交已答'));
  click('vsub');
  assert.equal(A.S.verify.status,'partial');
  assert.equal(A.S.evidence.filter(e=>e.stage==='verify' && e.ok==null).length,3);
});
test('答题中查看助教示例，个人记录和当前位置不会被示例覆盖', () => {
  const { A, click, map } = createApp();
  click('start', {to:'rapid'});
  click('rskip');
  click('aidemo', {m:'pro'});
  assert.equal(A.S.stage,'material');
  assert.equal(createApp(map).A.S.stage,'rapid');
});
test('关闭闲置标签页时不覆盖另一个标签页的学习记录', () => {
  const idle = createApp();
  const current = createApp(idle.map);
  current.click('start', { to:'rapid' });
  current.click('rskip');
  idle.dispatch('pagehide');
  assert.equal(createApp(idle.map).A.S.rapid.idx, 1);
});
test('演示台保留截图对比和备用视频，移除旧平台入口', () => {
  const { A } = createApp();
  const body = A.drawers.demo().body;
  assert.ok(body.includes('href="新旧版对比.html"'));
  assert.ok(body.includes('href="知证-75秒演示.mp4"'));
  assert.doesNotMatch(body, /original\/|打开旧版/);
});
test('部分交卷的学习报告准确区分检测进度与暂未检测', () => {
  const { A, app, click } = learner();
  click('pact', { id:'verify' });
  click('pick', { key:'v2',v:'B' });
  click('vsub');
  click('start', { to:'path' });
  click('pact', { id:'report' });
  assert.equal(A.S.verify.status, 'partial');
  assert.match(app.innerHTML, /<h2>二分查找 · 独立检测部分通过<\/h2>/);
});
