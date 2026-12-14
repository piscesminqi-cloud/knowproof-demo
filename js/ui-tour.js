/* 自动演示使用同一位模拟学生的向导，判题、升级提示和路径均由原流程产生。 */
(function () {
  const A = window.A;

  // 用当前学习状态定位每个画面。中间的填答、提交照常执行，无须逐页停留。
  const scenes = [
    { stage: 'rapid', when: s => s.rapid.ans.q3?.conf, focus: '.conf', seconds: 5,
      text: '赵一鸣认为二分查找少写一个 +1 也没关系。他选了「非常确定」。' },
    { stage: 'state', focus: '.result', seconds: 5,
      text: '四题答对三题。偏偏他最有把握的那道题错了。' },
    { stage: 'state', when: s => s.reflect?.answer != null, focus: '.refl', seconds: 4,
      text: '小证请他回想当时怎么答的。他说，自己凭印象选了答案。' },
    { stage: 'deep', when: (s, u) => u.counter.tries.length, focus: '.tries', seconds: 6,
      text: '他试了两组数。数组只剩 1 和 2 时，程序真的陷入了死循环。' },
    { stage: 'deep', when: (s, u) => s.deep.done && !u.deepRes, focus: '.dims', seconds: 5,
      text: '进阶练习确认了推理上的误解。代码实现也从 L3 调整到 L2。' },
    { stage: 'support', focus: '.propose', seconds: 5,
      text: '小证建议用两个数再推演一次。赵一鸣可以接受、换种方式或自己想。' },
    { stage: 'support', when: (s, u) => u.pro.sup === 'show', focus: '.pro', seconds: 5,
      text: '他接受辅导后连错两次，小证才问他要不要多看一个提示。' },
    { stage: 'support', when: s => s.support.cur?.level === 2, focus: '.hintlist li.new', seconds: 5,
      text: '他选择看例子。两轮过后，左右边界还在原地，循环就这样卡住了。' },
    { stage: 'support', when: s => s.support.cur?.finished, focus: '.info', seconds: 4,
      text: '这次他答对了。因为用过提示，还需要独立验证。' },
    { stage: 'verify', when: (s, u) => u.code.vcode, focus: '.rules', seconds: 4,
      text: '换四道新题，撤掉全部提示，由他独立完成。' },
    { stage: 'verify', when: s => s.verify.status, focus: '.vres', seconds: 5,
      text: '四题全对，四项能力通过验证。换个条件，他还能做对吗？' },
    { stage: 'path', focus: '.rec', seconds: 5,
      text: '迁移能力还没验证。系统推荐一道四星任务。' },
    { stage: 'path', when: (s, u) => u.pathTask === 4, focus: '.stem', seconds: 4,
      text: '这次，数组经过旋转。他要用二分查找找到最小值。' },
    { stage: 'path', when: s => s.star4.status, focus: '.rec', seconds: 6,
      text: '四星任务没通过。接下来只补迁移能力，已验证的四项都保留。' },
    { stage: 'report', focus: '.vres', seconds: 7,
      text: '报告汇总了 13 条作答记录，标出已验证的四项能力和下一步练习。' },
  ];

  A.tour = null;
  const now = () => window.performance?.now() ?? Date.now();

  function schedule(t) {
    t.deadline = now() + t.left;
    t.timer = setTimeout(() => {
      if (A.tour !== t || t.paused) return;
      if (t.index + 1 < scenes.length) advance(t);
      else t.done = true;
      A.render();
    }, t.left);
  }

  function advance(t) {
    const scene = scenes[++t.index];
    for (let steps = 0; steps < 40; steps++) {
      if (A.S.stage === scene.stage && (!scene.when || scene.when(A.S, A.U))) break;
      if (A.acts.gnext() === false || steps === 39) {
        // 题库或向导变更时，不能用错位的解说继续播放。
        A.acts.tourExit();
        A.toast('演示场景暂不可用，已返回原页面。');
        return;
      }
    }
    A._top = false;
    A._focus = null;
    t.center = true;
    t.left = scene.seconds * 1000;
    if (!t.paused) schedule(t);
  }

  function begin(original) {
    A.tour = { original, index: -1, paused: document.hidden, done: false };
    A.S = A.K.newSession('F');
    A.S.guide = true;
    A.U = A.freshU();
    advance(A.tour);
  }

  A.acts.tourStart = () => {
    if (A.tour) return false;
    clearTimeout(A._tt);
    A.U.toast = null;
    begin({ S: A.S, U: A.U, opener: A._opener, y: window.scrollY,
      drawerY: document.getElementById('drawer-b')?.scrollTop });
  };
  A.acts.tourReplay = () => {
    if (!A.tour) return false;
    clearTimeout(A.tour.timer);
    begin(A.tour.original);
  };
  A.acts.tourToggle = () => {
    const t = A.tour;
    if (!t || t.done) return false;
    t.paused = !t.paused;
    if (t.paused) {
      clearTimeout(t.timer);
      t.left = Math.max(0, t.deadline - now());
    } else schedule(t);
  };
  A.acts.tourExit = () => {
    if (!A.tour) return false;
    clearTimeout(A.tour.timer);
    const { S, U, opener, y, drawerY } = A.tour.original;
    A.tour = null;
    A.S = S;
    A.U = U;
    A._opener = opener;
    A.render();
    window.scrollTo({ top: y, behavior: 'instant' });
    const drawer = document.getElementById('drawer-b');
    if (drawer) drawer.scrollTop = drawerY || 0;
    document.querySelector((drawer ? '.drawer ' : '') + '[data-act="tourStart"]')?.focus({ preventScroll: true });
    return false; // 已恢复原画面，不触发通用点击事件的保存与重绘。
  };

  const pauseIcon = '<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>';
  A.tourBar = () => {
    const t = A.tour, scene = scenes[t.index], n = t.index + 1;
    t.focusExit = document.activeElement?.dataset?.act === 'tourExit';
    const status = t.done ? '演示完成' : t.paused ? '已暂停' : '自动演示';
    const play = t.done || t.paused;
    return `<header class="tour-bar" aria-label="自动演示">
      <div class="tour-inner">
        <div class="tour-identity">${A.logo(32)}<b>${status}</b><span>${n} / ${scenes.length}</span></div>
        <p class="tour-caption" role="status">${scene.text}</p>
        <div class="tour-controls">
          <button class="btn sm" data-act="${t.done ? 'tourReplay' : 'tourToggle'}">${play ? A.icon('play', 15) : pauseIcon}${t.done ? '重播' : t.paused ? '继续' : '暂停'}</button>
          <button class="btn ghost sm" data-act="tourExit" title="退出演示 (Esc)">退出演示</button>
        </div>
      </div>
      <div class="tour-track" aria-hidden="true"><i style="width:${n / scenes.length * 100}%"></i></div>
    </header>`;
  };

  // 只在切换画面时移动视口，暂停后可以自由滚动查看细节。
  A.tourFocus = () => {
    const t = A.tour;
    if (!t) return;
    const bar = document.querySelector('.tour-bar');
    if (!bar) return;
    const target = document.querySelector('.tour-screen .main ' + scenes[t.index].focus);
    target?.classList.add('tour-current');
    bar.querySelector(t.focusExit ? '[data-act="tourExit"]' : '.tour-controls button')?.focus({ preventScroll: true });
    if (!t.center) return;
    t.center = false;
    const box = target?.getBoundingClientRect();
    const space = window.innerHeight - bar.offsetHeight;
    let top = 0;
    if (box && box.bottom + window.scrollY > window.innerHeight - 20) {
      top = box.top + window.scrollY - bar.offsetHeight - Math.max(18, (space - box.height) / 2);
    }
    window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && A.tour && !A.tour.done && !A.tour.paused) {
      A.acts.tourToggle();
      A.render();
    }
  });
  document.addEventListener('keydown', e => {
    if (!A.tour || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation?.();
    A.acts.tourExit();
  });
})();
