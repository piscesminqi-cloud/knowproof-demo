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
      if (location !== 'chat' && e.pointerType !== 'touch' && !drag && Date.now() - lastHello > 2500) hello();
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
    const top = (document.querySelector('.gbar') || document.querySelector('.top')).getBoundingClientRect().bottom;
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
    const bounds = rail.getBoundingClientRect();
    // 给提问文字、底边和导航留白。横向步骤栏或低矮窗口沿用常驻的顶栏入口。
    const size = Math.floor(Math.min(160, bounds.width - 16, window.innerHeight - bounds.bottom - 54));
    const compact = window.innerWidth <= 820 || size < 88;
    ask.classList.toggle('xz-mini', compact && !collapsed);
    if (compact) {
      dock.remove();
      if (collapsed) return null;
      if (actor.parentNode !== ask) ask.prepend(actor);
      return ask;
    }
    const workspace = document.querySelector('.workspace');
    if (dock.parentNode !== workspace) workspace.append(dock);
    dock.style.setProperty('--xz-size', size + 'px');
    if (actor.parentNode !== open) open.prepend(actor);
    if (position) move(position.x, position.y);
    else move(bounds.left + (bounds.width - dock.offsetWidth) / 2, bounds.bottom + 14);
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
    if (!A.tour && A.U.drawer === 'chat') {
      const slot = document.querySelector('[data-xz-slot]');
      if (slot) {
        if (actor.parentNode !== slot) slot.replaceChildren(actor);
        next = 'chat';
      }
    } else if (!A.tour && !A.U.drawer) {
      if (A.S.stage === 'home' && !A.activeTopic()) {
        const home = document.querySelector('.tutor-art');
        if (actor.parentNode !== home) home.replaceChildren(actor);
        next = 'home';
      } else if (learningSlot()) next = 'learning';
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
