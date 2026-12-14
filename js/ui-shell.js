/* 知证 KnowProof · 页面框架：顶栏、步骤导航、渲染、事件、作答记录抽屉 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  const app = document.getElementById('app');

  const top = () => { const S = A.S, p = A.who(), topic = A.activeTopic(), home = !topic && S.stage === 'home';
    const count = topic ? A.topicProgress().history.length : S.evidence.length + (home ? A.topicRecordCount() : 0);
    return `<header class="top"><button class="brand" data-act="home" aria-label="返回知识地图">${A.logo()}<span class="brand-name">知证</span><span class="brand-en">KnowProof</span></button>
      ${home ? '' : `<nav class="crumb" aria-label="当前位置"><button data-act="home">知识地图</button><i>›</i><span>${topic?.chapter.name || '基础算法'}</span><i>›</i><b>${topic?.name || '二分查找'}</b></nav>`}
      <div class="top-actions">
        ${p ? `<span class="who">演示中 · ${p.name}</span>` : ''}
        <button class="tbtn records" data-act="drawer" data-v="ev">作答记录${count ? `<span class="n">${count}</span>` : ''}</button>
        ${A.fab()}
        <button class="tbtn demo" data-act="drawer" data-v="demo">演示台</button>
        ${home ? `<button class="tbtn watch" data-act="tourStart">${A.icon('play',15)}自动演示</button>` : ''}
      </div></header>`; };
  const reachable = (stage) => {
    const i = K.stageIdx(stage);
    return i > 0 && (i <= A.S.reached || (stage === 'report' && A.S.reached >= K.stageIdx('path')));
  };
  const rail = () => {
    const S = A.S;
    return `<nav class="rail" aria-label="学习步骤"><div class="rail-t">学习步骤</div><ol>${D.STAGES.slice(1).map((s, k) => {
      const current = s.id === S.stage, ok = reachable(s.id);
      const done = ok && k + 1 < S.reached && !current && !(s.id === 'verify' && (S.verify.status === 'skipped' || A.U.redo));
      return `<li class="${current ? 'cur' : done ? 'done' : ''}"><button data-act="goto" data-to="${s.id}"${ok ? '' : ' disabled'}${current ? ' aria-current="step"' : ''}><span class="no">${k + 1}</span>${s.name}${done ? `<span class="mk mark ok">${A.icon('ok', 11, 3)}</span>` : ''}</button></li>`;
    }).join('')}</ol>
      <button class="rail-back" data-act="home">${A.icon('back', 14)}返回知识地图</button></nav>`;
  };
  const drawer = () => { const n = A.U.drawer; if (!n || !A.drawers[n]) return ''; const d = A.drawers[n]();
    return `<div class="scrim" data-act="close"></div><aside class="drawer ${d.cls || ''}" role="dialog" aria-modal="true" aria-label="${d.title}"><div class="drawer-h">${d.leading || ''}<h2>${d.title}</h2>${d.sub ? `<span class="faint small">${d.sub}</span>` : ''}<span class="sp"></span><button class="x" data-act="close" aria-label="关闭">×</button></div><div class="drawer-b" id="drawer-b">${d.body}</div>${d.foot ? `<div class="drawer-f">${d.foot}</div>` : ''}</aside>`; };

  function centerCurrentStep() {
    const cur = app.querySelector('.rail .cur');
    if (cur && cur.parentElement.clientWidth < cur.parentElement.scrollWidth) {
      const rail = cur.closest('nav');
      rail.scrollLeft = cur.offsetLeft - rail.offsetLeft - (rail.clientWidth - cur.clientWidth) / 2;
    }
  }
  window.addEventListener('resize', centerCurrentStep);

  A.render = () => { const S = A.S, topic = A.activeTopic(), home = !topic && S.stage === 'home';
    A.syncTopicAddress();
    const v = topic ? A.views.topic() : A.views[S.stage](); const view = typeof v === 'string' ? { html: v } : v;
    const ae = document.activeElement; let fk = null;
    if (ae && ae.dataset) { const k = ['src', 'text', 'in'].find((x) => ae.dataset[x]); if (k) fk = { sel: `[data-${k}="${ae.dataset[k]}"]`, s: ae.selectionStart, e: ae.selectionEnd }; }
    const db = document.getElementById('drawer-b'); const keep = db && A._drawer === A.U.drawer ? db.scrollTop : 0;
    const gb = A.tour ? '' : A.guide();
    const page = `<div class="wrap${home ? ' home' : ''}${gb ? ' g' : ''}">${home ? '' : topic ? A.topicRail() : rail()}<main class="main" id="main" tabindex="-1">${view.html}</main></div>`;
    const toast = A.U.toast ? `<div class="toast" role="status">${esc(A.U.toast)}</div>` : '';
    app.innerHTML = A.tour ? `${A.tourBar()}<div class="tour-screen" inert>${page}</div>`
      : `<div class="workspace"${A.U.drawer ? ' inert' : ''}>${top()}${gb}${page}</div>${drawer()}${toast}`;
    centerCurrentStep();
    A.companion?.sync();
    A.mountAtlas();
    app.querySelectorAll('.main details.fold').forEach((d, i) => {
      const key = d.dataset.chapter || (topic?.id || S.stage) + i;
      d.dataset.fold = key;
      d.open = !!A.U.folds[key];
    });
    if (fk) { const el = app.querySelector(fk.sel); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(fk.s, fk.e); } catch (e) { /* 部分输入框不支持选区 */ } } }
    const nb = document.getElementById('drawer-b'); if (nb) { if (A.U.drawer === 'chat') nb.scrollTop = A.chatHasTurns() ? nb.scrollHeight : 0; else if (A.U.drawer === 'ev' && A.U.focusEv && A._drawer !== 'ev') { const t = nb.querySelector('.evi.focus'); if (t) t.scrollIntoView({ block: 'center' }); } else nb.scrollTop = keep; }
    if (A.U.drawer && A.U.drawer !== A._drawer) {
      A._opener = A._opener || (ae && ae.dataset ? { ...ae.dataset } : null);
      app.querySelector('.drawer .x')?.focus({ preventScroll: true });
    } else if (!A.U.drawer && A._drawer && A._opener) {
      const trigger = [...app.querySelectorAll('[data-act]')].find(el => Object.keys(A._opener).every(k => el.dataset[k] === A._opener[k]));
      if (!A._top && !A.tour) trigger?.focus({ preventScroll: true });
      A._opener = null;
    } else if (!fk && !A._top && ae?.dataset?.blank) {
      app.querySelector(`[data-blank="${ae.dataset.blank}"]`)?.focus({preventScroll:true});
    } else if (!fk && !A._top && ae?.dataset?.act && !A.tour) {
      const target = [...app.querySelectorAll('[data-act]')].find(el => Object.keys(ae.dataset).every(k => el.dataset[k] === ae.dataset[k]));
      target?.focus({ preventScroll:true });
    }
    A._drawer = A.U.drawer; document.body.classList.toggle('lock', !!A.U.drawer);
    if (A._top) { window.scrollTo({ top:0, behavior:'instant' }); A._top = false;
      if (!A.tour && !A.U.drawer) app.querySelector('main')?.focus({ preventScroll:true }); }
    if (A._focus) { const t = app.querySelector(A._focus); if (t) {
      if (t.id === 'map') {
        const pin = t.querySelector('.atlas-course.is-active');
        (pin || t).focus({ preventScroll:true });
        t.scrollIntoView({block:'start',behavior:'instant'});
      } else {
        if (t.matches('.topic-feedback')) t.focus({preventScroll:true});
        t.scrollIntoView({ block: 'center' });
      }
    } A._focus = null; }
    if (A._focusChat) {
      if (A.U.drawer === 'chat') app.querySelector('[data-in="chat"]')?.focus({ preventScroll:true });
      A._focusChat = false;
    }
    A.tourFocus?.();
  };

  /* ---------- 通用操作 ---------- */
  A.acts.home = () => A.go('home');
  A.acts.goto = (d) => { if (!reachable(d.to)) return;
    if (d.to === 'path' && A.S.stage === 'path') return A.acts.pquit();
    if (d.to === 'report' && A.S.stage === 'path') return A.acts.pact({ id: 'report' });
    A.go(d.to); };
  A.acts.drawer = (d) => { A.U.drawer = d.v; A.U.focusEv = null; };
  A.acts.close = () => { A.U.drawer = null; };
  A.acts.ev = (d) => { A.U.focusEv = d.id; A.U.drawer = 'ev'; A._drawer = null; };
  A.acts.pick = (d) => { if (A.onPick[d.key]) A.onPick[d.key](d.v); else A.U.pick[d.key] = d.v; };

  /* ---------- 作答记录抽屉 ---------- */
  const STAGE_NAME = { rapid: '基础练习', deep: '进阶练习', support: '针对辅导', verify: '独立检测', star4: '四星任务', star5: '五星挑战' };
  A.drawers.ev = () => {
    if (A.activeTopic()) return A.topicRecords();
    const S = A.S;
    const extra = S.stage === 'home' ? A.topicRecordCount() : 0;
    const binary = S.evidence.length ? `<p class="faint small">每一条评估结论都对应这里的一条或多条记录。</p><ul class="evlist">${S.evidence.map((e) => `<li class="evi${A.U.focusEv === e.id ? ' focus' : ''}"><div class="evi-h"><span class="evchip" style="margin:0">${e.id}</span><b>${e.title}</b><span class="sp"></span>${A.mark(e.ok)}</div>
      <p>${esc(e.note)}</p><div class="evi-m"><span class="tag">${STAGE_NAME[e.stage]}</span>${e.dims.map((x) => `<span class="tag blue">${K.DIM_NAME[x]}</span>`).join('')}${e.conf ? `<span class="tag">把握程度：${A.CONF[e.conf]}</span>` : ''}${e.scaffold ? '<span class="tag gold">有提示，不计入掌握</span>' : ''}${e.misc ? `<span class="tag red">${D.MISC[e.misc].name}</span>` : ''}<span class="sp"></span><span class="faint">${A.fmtTime(e.t)}</span></div></li>`).join('')}</ul>`
      : '';
    const group = binary ? `<details class="fold"><summary>二分查找 · ${S.evidence.length} 条</summary><div class="fold-b">${binary}</div></details>` : '';
    return { title:'作答记录', sub:`共 ${S.evidence.length + extra} 条`,
      body:extra ? A.topicOverview() + group : binary || '<p class="empty">还没有作答记录。完成练习后，每一次作答都会记录在这里。</p>' };
  };

  /* ---------- 事件 ---------- */
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const f = A.acts[el.dataset.act]; if (!f) return;
    if (f(el.dataset, el) === false) return; A.save(); A.render(); });
  document.addEventListener('change', (e) => { const t = e.target;
    if (t.dataset.blank) { const [key, b] = t.dataset.blank.split('|'); const st = A.U.code[key]; if (st) { st.ch[b] = t.value; st.last = null; } A.save(); A.render(); }
    else if (t.dataset.chk === 'vizplus') { A.U.viz.plus = !t.checked; A.U.viz.step = 0; A.render(); } });
  document.addEventListener('input', (e) => { const t = e.target; if (t.dataset.src) A.edInput(t); else if (t.dataset.text) A.U.text[t.dataset.text] = t.value; else if (t.dataset.in) A.U.ins[t.dataset.in] = t.value;
    if (t.dataset.src || t.dataset.text || (t.dataset.in && t.dataset.in !== 'chat')) A.queueSave();
  });
  document.addEventListener('toggle', (e) => { const t = e.target; if (t.dataset && t.dataset.fold) A.U.folds[t.dataset.fold] = t.open; }, true);
  document.addEventListener('keydown', (e) => { const t = e.target;
    if (e.defaultPrevented || A.tour) return;
    if (e.key === 'Escape' && A.U.drawer) { A.U.drawer = null; A.render(); }
    else if (e.key === 'Tab' && t.dataset && t.dataset.src && !t.readOnly) { e.preventDefault(); const s = t.selectionStart; t.setRangeText('    ', s, t.selectionEnd, 'end'); A.edInput(t); A.queueSave(); }
    else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && t.dataset && t.dataset.enter) { e.preventDefault(); if (A.acts[t.dataset.enter]({ v: 'go' }, t) !== false) { A.save(); A.render(); } } });

  A.S = A.load(); A.U = A.restoreU(); A.readTopicAddress(); A.render();
})();
