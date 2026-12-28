/* 地图相机。用相对坐标保存视野，平移、缩放和悬停都不重新渲染课程。 */
(function () {
  const A = window.A;
  const clamp = (x,min,max) => Math.min(max, Math.max(min,x));
  let dispose;

  function camera(view, a, signal) {
    const world = view.querySelector('.atlas-world');
    const cameras = a.cameras ||= {};
    const cam = cameras[a.chapter || 'world'] ||= { zoom:1, x:.5, y:.5 };
    const controls = view.querySelector('.atlas-tools');
    let drag, blockClick;
    function draw() {
      const z = cam.zoom, edge = .5 / z;
      cam.x = clamp(cam.x, edge, 1-edge);
      cam.y = clamp(cam.y, edge, 1-edge);
      world.style.transform = `translate(${(.5 - cam.x*z)*100}%,${(.5 - cam.y*z)*100}%) scale(${z})`;
      world.style.setProperty('--inverse', 1/z);
      view.classList.toggle('can-pan',z>1);
      controls.querySelector('[data-zoom="minus"]').disabled = z === 1;
      controls.querySelector('[data-zoom="plus"]').disabled = z === 3;
    }
    function zoom(value, x=.5, y=.5) {
      const old = cam.zoom;
      cam.zoom = clamp(value,1,3);
      cam.x += (x-.5) * (1/old - 1/cam.zoom);
      cam.y += (y-.5) * (1/old - 1/cam.zoom);
      draw();
    }
    controls.addEventListener('click', e => {
      const direction = e.target.closest('[data-zoom]')?.dataset.zoom;
      if (direction) zoom(direction === 'reset' ? 1 : cam.zoom + (direction==='plus' ? .5 : -.5));
    }, { signal });
    world.addEventListener('dblclick', e => {
      if (e.target.closest('button')) return;
      const box = view.getBoundingClientRect();
      zoom(cam.zoom === 3 ? 1 : cam.zoom + .5, (e.clientX-box.left)/box.width, (e.clientY-box.top)/box.height);
    }, { signal });
    world.addEventListener('pointerdown', e => {
      blockClick = false;
      if (cam.zoom === 1 || e.button !== 0 || !e.isPrimary) return;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, cx:cam.x, cy:cam.y};
    }, { signal });
    world.addEventListener('pointermove', e => {
      if (e.pointerId !== drag?.id) return;
      const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
      if (!blockClick && Math.hypot(dx,dy) < 5) return;
      if (!blockClick) {
        blockClick = true;
        world.setPointerCapture(e.pointerId);
        view.classList.add('is-panning');
      }
      cam.x = drag.cx - dx / (view.clientWidth*cam.zoom);
      cam.y = drag.cy - dy / (view.clientHeight*cam.zoom);
      draw();
    }, { signal });
    for (const event of ['pointerup','pointercancel','lostpointercapture','pointerleave']) {
      world.addEventListener(event, e => {
        if (drag?.id !== e.pointerId) return;
        drag = null;
        view.classList.remove('is-panning');
      }, { signal });
    }
    world.addEventListener('click', e => {
      if (e.detail && blockClick) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, { capture: true, signal });

    // 键盘或章节列表定位站点时，让选中站点回到可见范围。
    function reveal(button) {
      if (cam.zoom === 1) return;
      const x = button.offsetLeft/view.clientWidth, y = button.offsetTop/view.clientHeight;
      if (Math.abs(cam.x-x)*cam.zoom > .33 || Math.abs(cam.y-y)*cam.zoom > .32) {
        cam.x = x; cam.y = y;
        draw();
      }
    }
    world.addEventListener('focusin', e => {
      if (e.target.matches(':focus-visible')) reveal(e.target);
    }, { signal });
    view.addEventListener('keydown',e => {
      const offsets = { ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0] };
      if (cam.zoom === 1 || !offsets[e.key]) return;
      e.stopPropagation();
      e.preventDefault();
      cam.x += offsets[e.key][0]*.15/cam.zoom;
      cam.y += offsets[e.key][1]*.15/cam.zoom;
      draw();
    }, { signal });
    draw();
    return reveal;
  }

  function connectStops(root, a, reveal, signal) {
    const panel = root.querySelector('.atlas-syllabus');
    if (!panel) return;
    const entries = root.querySelectorAll('[data-act="atlasVisit"]');
    const current = panel.querySelector('.is-active');
    const list = panel.querySelector('ol');
    const center = el => { list.scrollTop = el.offsetTop - (list.clientHeight - el.offsetHeight)/2; };
    center(current);
    function highlight(id) {
      for (const el of entries) el.classList.toggle('is-active',el.dataset.id===id);
    }
    for (const el of entries) {
      const select = () => {
        const id = el.dataset.id;
        highlight(id);
        if (el.dataset.from==='syllabus') reveal(root.querySelector(`.atlas-pin[data-id="${id}"]`));
        else center(panel.querySelector(`[data-id="${id}"]`));
      };
      // 搜索或章节切换后，静止在原处的鼠标不能覆盖键盘定位的结果。
      el.addEventListener('pointermove',e => {
        if (e.pointerType === 'mouse' && !e.buttons && !el.classList.contains('is-active')) select();
      }, { signal });
      el.addEventListener('focus',select, { signal });
    }
    const restore = () => highlight(a.selected);
    panel.addEventListener('pointerleave',restore, { signal });
    root.querySelector('.atlas-world').addEventListener('pointerleave',restore, { signal });
    reveal(root.querySelector(`.atlas-pin[data-id="${a.selected}"]`));
  }

  // 航线上的小船：沿虚线往返航行。只动一个小图层的 transform，地图不在视野内或 20 秒无操作时暂停。
  const boatArt = `<svg viewBox="0 0 44 36" width="42" height="34" aria-hidden="true">
    <ellipse cx="22" cy="31" rx="17" ry="2.6" fill="#fff" opacity=".55"/>
    <path d="M5 23h34l-5.5 7.5H10.5z" fill="#7b4b2c"/><path d="M5 23h34l-1.2 1.7H6.2z" fill="#a0683f"/>
    <path d="M21 3.5v19.5" stroke="#5a3823" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M22.4 5c7.6 4.2 11 10.4 11 16.6H22.4z" fill="#fffaf0"/><path d="M19.6 8.5c-5.4 3.4-8.4 8-8.4 13.1h8.4z" fill="#f2e8da"/>
    <path d="M21 3.5l7 2.3-7 2.3z" fill="#bd392d"/></svg>`;
  const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function sail(view, signal) {
    const world = view.querySelector('.atlas-world');
    const route = [...view.querySelectorAll('.atlas-route')].find(svg => getComputedStyle(svg).display !== 'none');
    const path = route?.querySelector('path');
    if (!path || calm() || !path.getTotalLength || !window.IntersectionObserver) return;
    const [, , w, h] = route.getAttribute('viewBox').split(' ').map(Number);
    const total = path.getTotalLength(), steps = 72, at = [];
    for (let i = 0; i <= steps; i++) { const p = path.getPointAtLength(total * i / steps); at.push([p.x / w * 100, p.y / h * 100]); }
    const legs = [...at, ...at.slice(0, -1).reverse()];
    const track = document.createElement('div');
    track.className = 'atlas-boat';
    track.innerHTML = `<div><div>${boatArt}</div></div>`;
    world.insertBefore(track, world.querySelector('.atlas-isle'));
    const hull = track.firstElementChild.firstElementChild;
    const n = legs.length - 1;
    const move = track.animate(legs.map(([x, y]) => ({ transform: `translate(${x}%,${y}%)` })),
      { duration: total * 2 * 22, iterations: Infinity, easing: 'linear' });
    const face = hull.animate(legs.map(([x], i) => {
      const next = legs[Math.min(n, i + 1)][0], prev = legs[Math.max(0, i - 1)][0];
      return { transform: `scaleX(${(i < n ? next - x : x - prev) < 0 ? -1 : 1})`, easing: 'steps(1, end)' };
    }), { duration: total * 2 * 22, iterations: Infinity });
    // 从当前所在章节附近出发，打开页面时船已经在海上。
    const start = (Date.now() / (total * 44)) % 1 * move.effect.getTiming().duration;
    move.currentTime = face.currentTime = start;
    let seen = true, idle = false, timer = 0, lastPing = 0;
    const apply = () => { for (const a of [move, face]) (seen && !idle ? a.play() : a.pause()); };
    const rest = () => { idle = true; apply(); };
    const wake = () => {
      const now = Date.now();
      if (!idle && now - lastPing < 1000) return;
      lastPing = now;
      idle = false; apply();
      clearTimeout(timer); timer = setTimeout(rest, 20000);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; apply(); });
    io.observe(view);
    for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel']) document.addEventListener(type, wake, { passive: true, signal });
    wake();
    signal.addEventListener('abort', () => { clearTimeout(timer); io.disconnect(); move.cancel(); face.cancel(); track.remove(); });
  }

  A.mountAtlas = () => {
    dispose?.();
    dispose = null;
    A.atlasSearchMount();
    const root = document.getElementById('map');
    const a = A.U.atlas;
    const expanded = !!root && a.expanded;
    document.body.classList.toggle('atlas-open', expanded);
    document.querySelectorAll('.top, .today, .gbar').forEach(el => { el.inert = expanded; });
    if (!root) return;
    const view = root.querySelector('.atlas-window');
    if (!view || A.isModalDrawer?.() || A.tour) return;
    const ac = new AbortController();
    const { signal } = ac;
    const reveal = camera(view, a, signal);
    connectStops(root, a, reveal, signal);
    if (view.classList.contains('atlas-ocean')) sail(view, signal);
    const close = e => {
      if (e.key !== 'Escape' || e.defaultPrevented || A.U.drawer || e.isComposing) return;
      if (a.expanded) A.acts.atlasExpand();
      else if (a.chapter) A.acts.atlasBack();
    };
    document.addEventListener('keydown', close, { signal });
    dispose = () => ac.abort();
  };
})();
