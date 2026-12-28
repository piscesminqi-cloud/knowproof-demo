/* 小证在首页、学习区和问答间共用一个实例。页面重绘只更换挂载点。 */
(function () {
  const A = window.A;
  let actor, puppet, dock, open, fold;
  let collapsed = false, position = null, drag = null, moved = false;
  let location = '', lastHello = 0;
  const greeted = new Set();

  function hello() {
    lastHello = Date.now();
    puppet.react('wave');
  }

  function init() {
    puppet = A.createPuppet();
    actor = document.createElement('span');
    actor.className = 'xz-actor';
    actor.setAttribute('aria-hidden', 'true');
    actor.append(puppet.el);
    actor.addEventListener('pointerenter', e => {
      const busyWalk = A.S.stage === 'material' && A.S.lessonIndex === 2 && (A.U.walk?.step > 0 || A.U.walk?.picked);
      if (location !== 'chat' && !busyWalk && e.pointerType !== 'touch' && !drag && Date.now() - lastHello > 2500) hello();
    });

    dock = document.createElement('div');
    dock.className = 'xz-dock';
    dock.innerHTML = `
      <button id="xz-open" class="xz-open" type="button" data-act="chat" data-from="companion"
        aria-label="问小证" aria-haspopup="dialog" aria-describedby="xz-help" title="点击提问，拖动可移动小证">
        <span class="xz-call">${A.icon('chat', 15)}问小证</span>
      </button>
      <button class="xz-fold" type="button" aria-controls="xz-open" aria-expanded="true" aria-label="收起小证" title="收起小证">
        <span aria-hidden="true"></span><b>展开小证</b>
      </button>
      <span id="xz-help" hidden>用方向键移动，按 Esc 或 Home 键回到学习步骤下方。</span>`;
    open = dock.querySelector('.xz-open');
    fold = dock.querySelector('.xz-fold');
    fold.addEventListener('click', () => {
      collapsed = !collapsed;
      position = null;
      const label = collapsed ? '展开小证' : '收起小证';
      fold.title = label;
      fold.setAttribute('aria-label', label);
      fold.setAttribute('aria-expanded', String(!collapsed));
      dock.classList.toggle('is-collapsed', collapsed);
      layout();
      (collapsed ? fold : open).focus({ preventScroll: true });
    });
    bindMovement();
  }

  // 只有用户主动移动时才使用自由坐标，不能把恢复按钮拖出可见范围。
  function move(x, y) {
    const bar = document.querySelector('.gbar') || document.querySelector('.top');
    const top = bar ? bar.getBoundingClientRect().bottom : 60;
    const left = Math.max(8, Math.min(x, window.innerWidth - dock.offsetWidth - 8));
    const down = Math.max(top + 8, Math.min(y, window.innerHeight - dock.offsetHeight - 8));
    dock.style.left = Math.round(left) + 'px';
    dock.style.top = Math.round(down) + 'px';
  }

  function bindMovement() {
    open.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary || drag) return;
      moved = false;
      const rect = dock.getBoundingClientRect();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
      open.setPointerCapture(e.pointerId);
    });
    open.addEventListener('pointermove', e => {
      if (e.pointerId !== drag?.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      position = { x: drag.left + dx, y: drag.top + dy };
      move(position.x, position.y);
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      open.addEventListener(name, e => { if (e.pointerId === drag?.id) drag = null; });
    }
    open.addEventListener('click', e => {
      if (moved && e.detail !== 0) {
        e.preventDefault();
        e.stopPropagation();
      }
      moved = false;
    });
    dock.addEventListener('keydown', e => {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      // 操作小证时，左右键与翻页笔不要同时推进演示向导。
      if (e.key === 'PageDown' || e.key === 'ArrowRight') e.stopPropagation();
      if (e.target !== open) return;
      const arrows = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      const reset = e.key === 'Home' || e.key === 'Escape';
      if (!reset && !arrows[e.key]) return;
      e.preventDefault();
      if (reset) {
        position = null;
        layout();
        return;
      }
      const [dx, dy] = arrows[e.key], step = e.shiftKey ? 48 : 12;
      position = { x: dock.offsetLeft + dx * step, y: dock.offsetTop + dy * step };
      move(position.x, position.y);
    });
  }

  function learningSlot() {
    const rail = document.querySelector('.rail');
    const ask = document.querySelector('.top .tbtn.ask');
    if (!ask) { dock.remove(); return null; }
    const railVisible = rail && rail.offsetParent !== null && rail.getBoundingClientRect().width > 120;
    const bounds = railVisible ? rail.getBoundingClientRect() : null;
    // 推演页收起步骤栏或窄屏时，把小证放到宽屏外缘或顶栏入口，绝不遮挡数组和按钮。
    const size = railVisible ? Math.floor(Math.min(148, bounds.width - 16, window.innerHeight - bounds.bottom - 54)) : 104;
    const compact = window.innerWidth <= (railVisible ? 820 : 1220) || size < 88;
    ask.classList.toggle('xz-mini', compact && !collapsed);
    if (compact) {
      dock.remove();
      if (collapsed) return null;
      if (actor.parentNode !== ask) ask.prepend(actor);
      return ask;
    }
    const workspace = document.querySelector('.workspace');
    if (!workspace) { dock.remove(); return null; }
    if (dock.parentNode !== workspace) workspace.append(dock);
    dock.style.setProperty('--xz-size', size + 'px');
    if (actor.parentNode !== open) open.prepend(actor);
    if (position) move(position.x, position.y);
    else if (railVisible) move(bounds.left + (bounds.width - dock.offsetWidth) / 2, bounds.bottom + 14);
    else move(18, window.innerHeight - dock.offsetHeight - 24);
    return collapsed ? null : open;
  }

  function pauseIfHidden() {
    const hidden = document.hidden || !location;
    puppet.pause(hidden);
    if (!hidden && (location === 'home' || location === 'learning') && !greeted.has(location)) {
      greeted.add(location);
      hello();
    }
  }

  function layout() {
    let next = '';
    const ask = document.querySelector('.top .tbtn.ask');
    if (!A.tour && A.U.drawer === 'chat') {
      // 并排问答已打开时移除左侧悬浮入口，避免重复入口与第一个选项相碰
      dock.remove();
      ask?.classList.remove('xz-mini');
      const slot = document.querySelector('[data-xz-slot]');
      if (slot) {
        if (actor.parentNode !== slot) slot.replaceChildren(actor);
        next = 'chat';
      }
    } else if (!A.tour && !A.isModalDrawer?.()) {
      if (A.S.stage === 'home' && !A.activeTopic()) {
        dock.remove();
        ask?.classList.remove('xz-mini');
        const home = document.querySelector('.tutor-art');
        if (home && home.offsetParent !== null) {
          if (actor.parentNode !== home) home.replaceChildren(actor);
          next = 'home';
        }
      } else if (learningSlot()) next = 'learning';
    } else {
      dock.remove();
      ask?.classList.remove('xz-mini');
    }
    location = next;
    pauseIfHidden();
  }

  function sync() {
    if (!document.createElement || !A.createPuppet) return;
    if (!puppet) {
      init();
      window.addEventListener('resize', layout);
      document.addEventListener('visibilitychange', pauseIfHidden);
    }
    drag = null;
    layout();
    A.updatePuppet(puppet);
  }

  A.companion = { sync };
})();
