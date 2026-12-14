const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');

function submit(click, answer) {
  for (const id of [].concat(answer)) click('topicPick', { v: String(id) });
  click('topicSubmit');
}

// 同一课程可在图和辅助列表中各有入口，只要求操作和课程编号属于同一元素。
function hasEntry(app, action, id) {
  const tag = new RegExp('<[^>]*data-act="' + action + '"[^>]*>', 'g');
  assert.ok((app.innerHTML.match(tag) || []).some(s => s.includes('data-id="' + id + '"')),
    '找不到入口 ' + action + ' / ' + id);
}

test('从全图逐章进入 41 门课，返回仍在原章，退回全图后可以换章', () => {
  const { A, app, click } = createApp();
  const chapters = A.D.TREE, visited = new Set();
  assert.equal(chapters.length, 6);
  for (const chapter of chapters) hasEntry(app, 'atlasChapter', chapter.id);
  assert.equal(A.U.atlas.view, 'map');
  assert.equal(A.U.atlas.chapter, '');
  for (const chapter of chapters) {
    hasEntry(app, 'atlasChapter', chapter.id);
    click('atlasChapter', { id: chapter.id });
    assert.equal(A.U.atlas.chapter, chapter.id);
    for (const { id } of chapter.nodes) hasEntry(app, 'atlasVisit', id);
    for (const { id } of chapter.nodes) {
      click('atlasVisit', { id });
      if (id === 'bsearch') assert.equal(A.S.stage, 'material');
      else assert.equal(A.activeTopic()?.id, id);
      visited.add(id);
      assert.match(app.innerHTML,/class="course-back" data-act="courseBack".*返回地图/);
      click('courseBack');
      assert.equal(A.S.stage, 'home');
      assert.equal(A.activeTopic(), null);
      assert.equal(A.U.atlas.view, 'map');
      assert.equal(A.U.atlas.chapter, chapter.id);
      hasEntry(app, 'atlasVisit', id);
    }
    click('atlasBack');
    assert.equal(A.U.atlas.chapter, '');
  }
  assert.equal(visited.size, 41);
});

test('只浏览章节和搜索定位欧拉函数，不开始学习也不生成作答记录', () => {
  const { A, app, click } = createApp();
  click('atlasChapter', { id: 'm1' });
  click('atlasBack');
  A.locateTopic('euler');
  A.render();
  assert.equal(A.U.atlas.view, 'map');
  assert.equal(A.U.atlas.chapter, 'm4');
  hasEntry(app, 'atlasVisit', 'euler');
  assert.equal(A.activeTopic(), null);
  assert.equal(A.S.stage, 'home');
  assert.equal(A.S.started, false);
  assert.equal(A.S.evidence.length + A.topicRecordCount(), 0);
  for (const n of A.D.TREE.flatMap(c => c.nodes)) assert.equal(A.nodeStatus(n), 'open', n.name);
});

test('从目录学习后返回目录，切回地图仍能继续二分练习和短课', () => {
  const { A, app, click } = createApp();
  click('start', { to: 'rapid' });
  click('pick', { key: 'rapid', v: 'B' });
  click('home');
  click('atlasView', { v: 'list' });
  assert.equal(A.U.atlas.view, 'list');
  hasEntry(app, 'node', 'euler');
  click('node', { id: 'euler' });
  assert.equal(A.activeTopic()?.id, 'euler');
  click('topicPage', { page: '1' });
  const first = A.challenges.euler[0].answer;
  submit(click, first);
  assert.match(app.innerHTML,/class="course-back" data-act="courseBack".*返回目录/);
  click('courseBack');
  assert.equal(A.U.atlas.view, 'list');
  hasEntry(app, 'node', 'euler');
  click('atlasView', { v: 'map' });
  assert.equal(A.U.atlas.view, 'map');
  click('atlasChapter', { id: 'm1' });
  click('atlasVisit', { id: 'bsearch' });
  assert.equal(A.S.stage, 'rapid');
  assert.equal(A.S.rapid.ans.q1.final, 'B');
  click('home');
  click('atlasBack');
  A.locateTopic('euler');
  click('atlasVisit', { id: 'euler' });
  assert.equal(A.activeTopic()?.id, 'euler');
  assert.deepEqual(A.topicProgress().answers[0], first);
  assert.equal(A.topicRecordCount(), 1);
});

test('从相关知识返回原课，再返回地图，保留原始章节和选中的站点', () => {
  const { A, app, click } = createApp();
  click('atlasVisit', { id:'euler' });
  click('topicOpen', { id:'prime' });
  assert.match(app.innerHTML,/返回上一课/);
  click('courseBack');
  assert.equal(A.U.topicId,'euler');
  click('courseBack');
  assert.equal(A.U.atlas.chapter,'m4');
  assert.equal(A.U.atlas.selected,'euler');
  click('atlasVisit', { id:'bsans' });
  click('topicOpen', { id:'bsearch' });
  assert.equal(A.S.stage,'material');
  click('courseBack');
  assert.equal(A.U.topicId,'bsans');
});

test('归并排序能翻回上一题，报告能回看作答，已交的答案不能重复计分', () => {
  const { A, click, app } = createApp();
  click('atlasVisit',{id:'msort'});
  click('topicPage',{page:'1'});
  const p = A.topicProgress();
  const bank = A.challenges.msort;
  submit(click, bank[0].answer);
  click('topicNext');
  assert.match(app.innerHTML,/上一题/);
  click('topicPrev');
  assert.equal(p.index,0);
  click('topicPick',{v:'2'});
  click('topicClear');
  click('topicSubmit');
  assert.deepEqual(p.answers[0],bank[0].answer);
  assert.equal(p.history.length,1);
  click('topicNext');
  assert.equal(p.index,1);
  for (const q of bank.slice(1)) {
    submit(click,q.answer);
    click('topicNext');
  }
  assert.equal(p.page,2);
  assert.match(app.innerHTML,/回看作答/);
  click('topicReview');
  assert.equal(p.index,0);
  for (const i of [0,1,2]) {
    assert.equal(p.index,i);
    assert.ok(app.innerHTML.includes(A.esc(bank[i].why)));
    assert.doesNotMatch(app.innerHTML,/data-act="topicSubmit"/);
    click('topicNext');
  }
  assert.equal(p.page,2);
  assert.equal(p.history.length,3);
  assert.equal(A.topicRecordCount(),3);
});

test('二分查找每个学习阶段都有正文返回按钮，直接进入地图也能续学', () => {
  const { A, app, click, ctx, dispatch } = createApp();
  A.K.autoTo(A.S,'report');
  for (const {id} of A.D.STAGES.slice(1)) {
    A.go(id);
    A.render();
    assert.match(app.innerHTML,/data-act="courseBack".*返回地图/,id);
    click('courseBack');
    assert.equal(A.S.stage,'home');
    assert.equal(A.U.atlas.selected,'bsearch');
    click('atlasVisit',{id:'bsearch'});
    assert.equal(A.S.stage,id);
  }
  ctx.location = {hash:'#map'};
  dispatch('hashchange');
  assert.equal(A.S.stage,'home');
  assert.equal(A.U.atlas.chapter,'');
  assert.equal(A.S.resumeAt,'report');
});
