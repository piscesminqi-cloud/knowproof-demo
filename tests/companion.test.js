const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./browser');

function companion() {
  const env = createApp(), reactions = [];
  let mode;
  const puppet = {
    setMode(value) { mode = value; },
    react(name) { reactions.push(name); }
  };
  // 模拟页面重绘后同步角色，测试环境没有动画画布。
  function sync() { env.A.updatePuppet(puppet); return mode; }
  return { ...env, reactions, sync };
}

test('猜数字只对新结果做出反应，首次载入和重绘不重播', () => {
  const { A, click, sync, reactions } = companion();
  click('start', { to: 'material' });
  A.U.guess.secret = 73;
  click('guess', { v: 'mid' });
  sync();
  assert.deepEqual(reactions, []);
  for (const guess of ['60', '73']) {
    A.U.ins.guess = guess;
    click('guess', { v: 'go' });
    sync();
    A.render();
    sync();
  }
  assert.deepEqual(reactions, ['encourage', 'happy']);
});

test('练习未交卷时，选择或更改答案不会透露对错', () => {
  const { A, click, sync, reactions } = companion();
  click('start', { to: 'rapid' });
  sync();
  for (const v of ['A', 'B']) {
    click('pick', { key: 'rapid', v });
    sync();
  }
  click('rnext');
  sync();
  assert.ok(A.quiet());
  assert.deepEqual(reactions, []);
});

test('离线回答时小证开始讲解，对话前后都只有一个角色，关闭后恢复待机', () => {
  const { A, click, sync } = companion();
  const slots = () => Object.values(A.drawers.chat()).join('').match(/\bdata-xz-slot\b/g)?.length;
  click('chat');
  sync();
  assert.equal(slots(), 1);
  click('ask', { q: 'guess' });
  assert.equal(sync(), 'speaking');
  assert.equal(slots(), 1);
  click('close');
  assert.equal(sync(), 'idle');
});

test('等待回复时思考，收到回复后讲解，停止请求后恢复待机', async () => {
  const { ctx, click, sync } = companion();
  const settle = () => new Promise(resolve => setImmediate(resolve));
  Object.assign(ctx, {
    AbortController, location: { protocol: 'http:' },
    fetch: async url => ({
      ok: true,
      json: async () => url.endsWith('/status') ? { configured: true } : { answer: '试试猜中间值。' }
    })
  });
  click('chat');
  await settle();
  sync();
  click('ask', { q: 'guess' });
  assert.equal(sync(), 'thinking');
  await settle();
  assert.equal(sync(), 'speaking');
  click('ask', { q: 'sorted' });
  assert.equal(sync(), 'thinking');
  click('chatStop');
  assert.equal(sync(), 'idle');
});

test('一批作答只触发一个反馈，切换到另一位学生时不重播历史', () => {
  const { A, sync, reactions } = companion();
  sync();
  A.S.evidence.push({ ok:0 }, { ok:1 });
  sync();
  sync();
  A.S.evidence.push({ ok:1 }, { ok:1 });
  sync();
  A.S = A.K.newSession('me');
  A.S.evidence = Array(6).fill({ ok:1 });
  sync();
  assert.deepEqual(reactions, ['encourage', 'happy']);
});

test('角色在插画加载后只运行一个动画循环，暂停和减少动态效果都会停帧', () => {
  const { A, ctx } = createApp();
  const queue = new Map(), events = {}, attrs = {};
  let id = 0;
  const media = { matches:false, addEventListener(k, fn) { events[k] = fn; } };
  const svg = {
    classList:{ toggle() {} },
    querySelector:() => media,
    querySelectorAll:() => Array.from(A.puppetArt().matchAll(/data-joint="([^"]+)"/g), ([, joint]) => ({
      dataset:{ joint },
      getAttribute:k => attrs[joint + k],
      setAttribute:(k, v) => { attrs[joint + k] = v; }
    }))
  };
  ctx.document.createElement = () => ({ firstElementChild:svg });
  ctx.matchMedia = () => media;
  ctx.requestAnimationFrame = fn => { queue.set(++id, fn); return id; };
  ctx.cancelAnimationFrame = key => queue.delete(key);
  const tick = ms => {
    assert.equal(queue.size, 1);
    const [[key, fn]] = queue;
    queue.delete(key);
    fn(ms);
  };
  const puppet = A.createPuppet();
  puppet.pause(false);
  assert.equal(queue.size, 0);
  events.load();
  puppet.react('wave');
  puppet.pause(false);
  tick(100);
  const initial = attrs.armtransform;
  tick(180);
  tick(260);
  tick(340);
  tick(420);
  assert.notEqual(attrs.armtransform, initial);
  assert.equal(attrs.palmopacity, '1');
  puppet.pause(true);
  assert.equal(queue.size, 0);
  puppet.pause(false);
  tick(1000);
  media.matches = true;
  events.change();
  assert.equal(queue.size, 0);
});

test('从课程页返回首页时，移除左侧悬浮问小证容器且清理顶栏小图标态', () => {
  const { A, ctx, click } = createApp();
  const makeNode = (tag) => {
    const classes = new Set();
    const node = {
      tag, parentNode: null, children: [], style: { setProperty() {} },
      offsetParent: {}, offsetWidth: 120, offsetHeight: 140,
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        toggle(c, on) { if (on) classes.add(c); else classes.delete(c); },
        contains(c) { return classes.has(c); }
      },
      addEventListener() {}, setAttribute() {}, querySelector(sel) {
        if (sel === '.xz-open') return openBtn;
        if (sel === '.xz-fold') return foldBtn;
        return null;
      },
      append(c) { c.parentNode = node; node.children.push(c); },
      prepend(c) { c.parentNode = node; node.children.unshift(c); },
      replaceChildren(c) {
        if (c.parentNode && c.parentNode.children) c.parentNode.children = c.parentNode.children.filter(x => x !== c);
        c.parentNode = node; node.children = [c];
      },
      remove() {
        if (node.parentNode && node.parentNode.children) {
          node.parentNode.children = node.parentNode.children.filter(x => x !== node);
        }
        node.parentNode = null;
      },
      getBoundingClientRect() { return { left: 24, top: 80, bottom: 320, width: 204, height: 240 }; }
    };
    return node;
  };
  const openBtn = makeNode('button');
  const foldBtn = makeNode('button');
  const workspace = makeNode('div');
  const rail = makeNode('nav');
  const ask = makeNode('button');
  const homeSlot = makeNode('button');
  const puppet = { el: makeNode('span'), pause() {}, react() {}, setMode() {} };
  A.createPuppet = () => puppet;
  A.updatePuppet = () => {};
  ctx.innerWidth = 1440;
  ctx.innerHeight = 900;
  ctx.document.createElement = (tag) => makeNode(tag);
  ctx.document.querySelector = (sel) => {
    if (sel === '.rail') return A.S.stage === 'home' && !A.activeTopic() ? null : rail;
    if (sel === '.top .tbtn.ask') return ask;
    if (sel === '.workspace') return workspace;
    if (sel === '.tutor-art') return A.S.stage === 'home' && !A.activeTopic() ? homeSlot : null;
    return null;
  };

  // 进入短课页，左侧挂载浮动 dock
  click('node', { id: 'bsans' });
  A.companion.sync();
  assert.equal(workspace.children.length, 1);
  const dock = workspace.children[0];
  assert.equal(dock.parentNode, workspace);

  // 返回首页后，dock 必须从 workspace 移除，且头像回到首页插画位
  click('home');
  A.companion.sync();
  assert.equal(dock.parentNode, null);
  assert.equal(workspace.children.length, 0);
  assert.equal(homeSlot.children.length, 1);
  assert.equal(ask.classList.contains('xz-mini'), false);
});
