/* 地图相机。用相对坐标保存视野，平移、缩放和悬停都不重新渲染课程。 */
(function () {
  const A = window.A;
  const clamp = (x,min,max) => Math.min(max, Math.max(min,x));
  let dispose;

  function camera(view, a) {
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
    });
    world.addEventListener('dblclick', e => {
      if (e.target.closest('button')) return;
      const box = view.getBoundingClientRect();
      zoom(cam.zoom === 3 ? 1 : cam.zoom + .5, (e.clientX-box.left)/box.width, (e.clientY-box.top)/box.height);
    });
    world.addEventListener('pointerdown', e => {
      blockClick = false;
      if (cam.zoom === 1 || e.button !== 0 || !e.isPrimary) return;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, cx:cam.x, cy:cam.y};
    });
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
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture','pointerleave']) {
      world.addEventListener(event, e => {
        if (drag?.id !== e.pointerId) return;
        drag = null;
        view.classList.remove('is-panning');
      });
    }
    world.addEventListener('click', e => {
      if (e.detail && blockClick) {
        e.stopPropagation();
        e.preventDefault();
      }
    },true);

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
    });
    view.addEventListener('keydown',e => {
      const offsets = { ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0] };
      if (cam.zoom === 1 || !offsets[e.key]) return;
      e.stopPropagation();
      e.preventDefault();
      cam.x += offsets[e.key][0]*.15/cam.zoom;
      cam.y += offsets[e.key][1]*.15/cam.zoom;
      draw();
    });
    draw();
    return reveal;
  }

  function connectStops(root, a, reveal) {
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
      });
      el.addEventListener('focus',select);
    }
    const restore = () => highlight(a.selected);
    panel.addEventListener('pointerleave',restore);
    root.querySelector('.atlas-world').addEventListener('pointerleave',restore);
    reveal(root.querySelector(`.atlas-pin[data-id="${a.selected}"]`));
  }

  A.mountAtlas = () => {
    dispose?.();
    dispose = null;
    A.atlasSearchMount();
    const root = document.getElementById('map');
    const a = A.U.atlas;
    const expanded = !!root && a.expanded;
    document.body.classList.toggle('atlas-open', expanded);
    if (!root) return;
    if (expanded) {
      document.querySelectorAll('.top, .today, .gbar').forEach(el => { el.inert = true; });
    }
    const view = root.querySelector('.atlas-window');
    if (!view || A.U.drawer || A.tour) return;
    const reveal = camera(view,a);
    connectStops(root,a,reveal);
    const close = e => {
      if (e.key !== 'Escape' || e.defaultPrevented || A.U.drawer || e.isComposing) return;
      if (a.expanded) A.acts.atlasExpand();
      else if (a.chapter) A.acts.atlasBack();
    };
    document.addEventListener('keydown',close);
    dispose = () => document.removeEventListener('keydown',close);
  };
})();
