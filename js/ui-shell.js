/* 知证 KnowProof · 页面框架：顶栏、步骤导航、渲染、事件、作答记录抽屉 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  const app = document.getElementById('app');

  const top = () => { const S = A.S, p = A.who(), topic = A.activeTopic(), home = !topic && S.stage === 'home';
    const isLesson = !topic && S.stage === 'material';
    const secIdx = Number.isInteger(S.lessonIndex) ? S.lessonIndex : 0;
    const secTotal = A.lesson?.titles?.length || 8;
    const secName = A.lesson?.titles?.[secIdx] || '';
    const count = topic ? A.topicProgress().history.length : S.evidence.length + (home ? A.topicRecordCount() : 0);
    const crumb = home ? ''
      : isLesson ? `<nav class="crumb" aria-label="当前位置"><button data-act="home">${A.icon('back', 14)} 知识地图</button><i>/</i><span>二分查找</span><i>/</i><b>${secName}</b></nav><span class="top-sec-pill">第 ${secIdx + 1} / ${secTotal} 节</span>`
      : `<nav class="crumb" aria-label="当前位置"><button data-act="home">知识地图</button><i>›</i><span>${topic?.chapter.name || '基础算法'}</span><i>›</i><b>${topic?.name || '二分查找'}</b></nav>`;
    const moreMenu = `<div class="top-more-menu" role="menu"${A.U.topMore ? '' : ' hidden'}>
        <button role="menuitem" data-act="drawer" data-v="ev"><span>作答记录</span>${count ? `<span class="n">${count}</span>` : ''}</button>
        <button role="menuitem" data-act="drawer" data-v="demo"><span>演示台</span></button>
        ${home ? '<button role="menuitem" data-act="tourStart" data-mode="teach"><span>教学体验演示 · 90秒</span></button><button role="menuitem" data-act="tourStart" data-mode="diag"><span>学习诊断演示 · 75秒</span></button><button role="menuitem" data-act="guideReplay"><span>重看新手引导</span></button>' : ''}
      </div>`;
    const tourMenu = home ? `<div class="tour-menu-wrap">
        <button class="tbtn watch" data-act="tourMenu" aria-expanded="${!!A.U.tourMenu}" aria-haspopup="menu">${A.icon('play',14)}自动演示</button>
        <div class="tour-menu" role="menu"${A.U.tourMenu ? '' : ' hidden'}>
          <button role="menuitem" data-act="tourStart" data-mode="teach">
            <span class="tm-h"><b>教学体验</b><span class="tag blue">约 90 秒 · 推荐</span></span>
            <span class="tm-d">小证带模拟学生经历误判、反例、独立推演与边界排错</span>
          </button>
          <button role="menuitem" data-act="tourStart" data-mode="diag">
            <span class="tm-h"><b>学习诊断</b><span class="tag">约 75 秒</span></span>
            <span class="tm-d">赵一鸣 15 幕完整闭环：高把握错题、分级辅导与迁移</span>
          </button>
        </div>
      </div>` : '';
    return `<header class="top${home ? ' is-home' : ''}${isLesson ? ' is-lesson-top' : ''}"><button class="brand" data-act="home" aria-label="返回知识地图">${A.logo(34)}<span class="brand-name">知证</span><span class="brand-en">KnowProof</span></button>
      ${crumb}
      <div class="top-actions">
        ${p ? `<span class="who">演示中 · ${p.name}</span>` : ''}
        <button class="tbtn records" data-act="drawer" data-v="ev">作答记录${count ? `<span class="n">${count}</span>` : ''}</button>
        ${A.fab()}
        <button class="tbtn demo" data-act="drawer" data-v="demo">演示台</button>
        ${tourMenu}
        <button class="tbtn more-btn" data-act="topMore" aria-expanded="${!!A.U.topMore}" aria-haspopup="menu">更多</button>
        ${moreMenu}
      </div></header>`; };
  const reachable = (stage) => {
    const i = K.stageIdx(stage);
    return i > 0 && (i <= A.S.reached || (stage === 'report' && A.S.reached >= K.stageIdx('path')));
  };
  const rail = () => {
    const S = A.S;
    return `<nav class="rail" aria-label="学习步骤"><div class="rail-t">二分查找 · 8 步路径</div><ol>${D.STAGES.slice(1).map((s, k) => {
      const current = s.id === S.stage, ok = reachable(s.id);
      const done = ok && k + 1 < S.reached && !current && !(s.id === 'verify' && (S.verify.status === 'skipped' || A.U.redo));
      return `<li class="${current ? 'cur' : done ? 'done' : ''}"><button data-act="goto" data-to="${s.id}"${ok ? '' : ' disabled'}${current ? ' aria-current="step"' : ''}><span class="no">${k + 1}</span>${s.name}${done ? `<span class="mk mark ok">${A.icon('ok', 11, 3)}</span>` : ''}</button></li>`;
    }).join('')}</ol>
      <button class="rail-back" data-act="home">${A.icon('back', 14)}返回知识地图</button></nav>`;
  };
  const drawerData = () => {
    const n = A.U.drawer;
    return n && A.drawers[n] ? A.drawers[n]() : null;
  };
  const drawerInner = (d) => `${d.sheetHandle || ''}<div class="drawer-h">${d.leading || ''}<h2>${d.title}</h2>${d.sub ? `<span class="faint small">${d.sub}</span>` : ''}<span class="sp"></span>${d.headActs || ''}<button class="x" data-act="close" aria-label="关闭">×</button></div>${d.ctxBar || ''}<div class="drawer-b" id="drawer-b">${d.body}</div>${d.foot ? `<div class="drawer-f">${d.foot}</div>` : ''}`;
  const drawer = (d, same) => {
    if (!d) return '';
    const st = same ? ' static' : '';
    if (d.nonModal) {
      const col = A.U.chatCollapsed ? ' is-collapsed' : '';
      return `<aside class="drawer side-pane ${d.cls || ''}${col}${st}" role="complementary" aria-label="${d.title}">${drawerInner(d)}</aside>`;
    }
    return `<div class="scrim${st}" data-act="close"></div><aside class="drawer ${d.cls || ''}${st}" role="dialog" aria-modal="true" aria-label="${d.title}">${drawerInner(d)}</aside>`;
  };

  let lastInputWasKey = false;
  document.addEventListener('pointerdown', (e) => {
    lastInputWasKey = false;
    let changed = false;
    if (A.U?.topMore && !e.target?.closest?.('.top-more-menu, [data-act="topMore"]')) {
      A.U.topMore = false;
      changed = true;
    }
    if (A.U?.tourMenu && !e.target?.closest?.('.tour-menu-wrap')) {
      A.U.tourMenu = false;
      changed = true;
    }
    if (changed) A.render();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!e.metaKey && !e.ctrlKey && !e.altKey) lastInputWasKey = true;
  }, true);

  let prev = null;
  A.invalidateMainCache = () => { if (prev) prev.mainHtml = null; };
  function parseEl(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    return tpl.content.firstElementChild;
  }
  function patchDom({ topHtml, gbHtml, railHtml, mainHtml, wrapCls, wsCls, isModal, d, sameDrawer, toastHtml }) {
    const ws = app.querySelector(':scope > .workspace');
    if (!ws || !prev || prev.tour) return false;
    ws.inert = isModal;
    ws.className = wsCls;
    // 1. 顶栏
    const topChanged = topHtml !== prev.topHtml;
    if (topChanged) {
      const curTop = ws.querySelector(':scope > header.top');
      const nextTop = parseEl(topHtml);
      if (curTop && nextTop) curTop.replaceWith(nextTop);
      else if (nextTop) ws.prepend(nextTop);
    }
    // 2. 演示向导条
    if (gbHtml !== prev.gbHtml) {
      const curGb = ws.querySelector(':scope > .gbar');
      if (gbHtml) {
        const nextGb = parseEl(gbHtml);
        if (curGb) curGb.replaceWith(nextGb);
        else ws.querySelector(':scope > header.top')?.after(nextGb);
      } else curGb?.remove();
    }
    // 3. 正文外框与侧栏
    const wrap = ws.querySelector(':scope > .wrap');
    if (!wrap) return false;
    wrap.className = wrapCls;
    if (railHtml !== prev.railHtml) {
      const curRail = wrap.querySelector(':scope > nav.rail');
      if (railHtml) {
        const nextRail = parseEl(railHtml);
        if (curRail) curRail.replaceWith(nextRail);
        else wrap.prepend(nextRail);
      } else curRail?.remove();
    }
    // 4. 正文主内容（内容未变时完全不碰 DOM，避免地图与插画闪烁；推演区变化时平滑同步）
    const main = wrap.querySelector(':scope > main#main');
    if (!main) return false;
    const mainChanged = mainHtml !== prev.mainHtml;
    if (mainChanged) {
      const prevBar = main.querySelector('.range-bar');
      const prevRange = prevBar ? { l: prevBar.dataset.l, r: prevBar.dataset.r, n: prevBar.dataset.n } : null;
      main.innerHTML = mainHtml;
      if (prevRange) {
        const nextBar = main.querySelector('.range-bar');
        if (nextBar && nextBar.dataset.n === prevRange.n && (nextBar.dataset.l !== prevRange.l || nextBar.dataset.r !== prevRange.r)) {
          nextBar.style.transition = 'none';
          nextBar.style.setProperty('--l', prevRange.l);
          nextBar.style.setProperty('--r', prevRange.r);
          void nextBar.offsetWidth;
          nextBar.style.transition = '';
          nextBar.style.setProperty('--l', nextBar.dataset.l);
          nextBar.style.setProperty('--r', nextBar.dataset.r);
        }
      }
    }
    // 5. 抽屉 / 非模态侧栏（同一面板内操作时原地更新，不重播进场动画）
    const curScrim = app.querySelector(':scope > .scrim');
    const curDrawer = app.querySelector(':scope > aside.drawer');
    if (d) {
      if (sameDrawer && curDrawer) {
        if (d.nonModal) curScrim?.remove();
        const col = d.nonModal && A.U.chatCollapsed ? ' is-collapsed' : '';
        // 保留原有的 static 状态：刚打开的面板在紧接着的重绘中继续播放进场动画。
        const st = curDrawer.classList.contains('static') ? ' static' : '';
        curDrawer.className = `drawer ${d.nonModal ? 'side-pane ' : ''}${d.cls || ''}${col}${st}`.trim();
        curDrawer.setAttribute('aria-label', d.title);
        const nextInner = drawerInner(d);
        if (nextInner !== prev.drawerInner) curDrawer.innerHTML = nextInner;
      } else {
        curScrim?.remove();
        curDrawer?.remove();
        const frag = document.createElement('template');
        frag.innerHTML = drawer(d, false);
        app.append(frag.content);
      }
    } else {
      curScrim?.remove();
      curDrawer?.remove();
    }
    // 6. 轻提示
    if (toastHtml !== prev.toastHtml) {
      const curToast = app.querySelector(':scope > .toast');
      if (toastHtml) {
        const nextToast = parseEl(toastHtml);
        if (curToast) curToast.replaceWith(nextToast);
        else app.append(nextToast);
      } else curToast?.remove();
    }
    prev = { tour: false, topHtml, gbHtml, railHtml, mainHtml, drawerInner: d ? drawerInner(d) : '', toastHtml };
    return { mainChanged, topChanged };
  }

  function centerCurrentStep() {
    const cur = app.querySelector('.rail .cur');
    if (cur && cur.parentElement.clientWidth < cur.parentElement.scrollWidth) {
      const rail = cur.closest('nav');
      rail.scrollLeft = cur.offsetLeft - rail.offsetLeft - (rail.clientWidth - cur.clientWidth) / 2;
    }
  }
  window.addEventListener('resize', centerCurrentStep);

  A.render = () => { const S = A.S, topic = A.activeTopic(), home = !topic && S.stage === 'home';
    const isLesson = !topic && S.stage === 'material';
    A.syncTopicAddress();
    const v = topic ? A.views.topic() : A.views[S.stage](); const view = typeof v === 'string' ? { html: v } : v;
    const ae = document.activeElement; let fk = null;
    if (ae && ae.dataset) { const k = ['src', 'text', 'in'].find((x) => ae.dataset[x]); if (k) fk = { sel: `[data-${k}="${ae.dataset[k]}"]`, s: ae.selectionStart, e: ae.selectionEnd }; }
    const db = document.getElementById('drawer-b'); const keep = db && A._drawer === A.U.drawer ? db.scrollTop : 0;
    const sameDrawer = !!A.U.drawer && A._drawer === A.U.drawer;
    const gb = A.tour ? '' : A.guide();
    const topHtml = A.tour ? '' : top();
    const railHtml = home ? '' : topic ? A.topicRail() : rail();
    const d = A.tour ? null : drawerData();
    const isChatPane = !!d && !!d.nonModal;
    const isModal = !!d && !d.nonModal;
    const wsCls = `workspace${isChatPane ? ' chat-open' : ''}${isChatPane && A.U.chatCollapsed ? ' chat-collapsed' : ''}`;
    const wrapCls = `wrap${home ? ' home' : ''}${gb ? ' g' : ''}${isLesson ? ' is-lesson' : ''}${isLesson && !A.U.lessonRail ? ' rail-collapsed' : ''}`;
    const page = `<div class="${wrapCls}">${railHtml}<main class="main" id="main" tabindex="-1">${view.html}</main></div>`;
    const toast = A.U.toast ? `<div class="toast" role="status">${esc(A.U.toast)}</div>` : '';
    let mainChanged = true, topChanged = true;
    const canPatch = app.nodeType === 1 && !A.tour && prev && !prev.tour;
    const patched = canPatch && patchDom({ topHtml, gbHtml: gb, railHtml, mainHtml: view.html, wrapCls, wsCls, isModal, d, sameDrawer, toastHtml: toast });
    if (patched) {
      mainChanged = patched.mainChanged;
      topChanged = patched.topChanged;
    } else {
      const teachStage = A.tour ? A.tourStageHtml?.() : null;
      const resetFab = A.tour ? '' : `<button class="demo-reset-fab" data-act="resetAll" title="演示用：清空全部学习记录并回到全新页面">${A.icon('reset', 14)}<span>清空复原</span></button>`;
      app.innerHTML = A.tour
        ? (teachStage
          ? `${A.tourBar()}<div class="tour-screen is-teach-screen"><main class="main" id="main" tabindex="-1">${teachStage}</main></div>`
          : `${A.tourBar()}<div class="tour-screen" inert>${page}</div>`)
        : `<div class="${wsCls}"${isModal ? ' inert' : ''}>${topHtml}${gb}${page}</div>${drawer(d, sameDrawer)}${toast}${resetFab}`;
      prev = app.nodeType === 1 ? (A.tour ? { tour: true } : { tour: false, topHtml, gbHtml: gb, railHtml, mainHtml: view.html, drawerInner: d ? drawerInner(d) : '', toastHtml: toast }) : null;
    }
    centerCurrentStep();
    A.companion?.sync();
    if (mainChanged || topChanged || !!A.U.drawer !== !!A._drawer || A.tour) A.mountAtlas();
    app.querySelectorAll('.main details.fold').forEach((el, i) => {
      const key = el.dataset.fold || el.dataset.chapter || (topic?.id || S.stage) + i;
      el.dataset.fold = key;
      if (key in A.U.folds) el.open = !!A.U.folds[key];
    });
    if (fk) { const el = app.querySelector(fk.sel); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(fk.s, fk.e); } catch (e) { /* 部分输入框不支持选区 */ } } }
    if (A._restoreCaret) {
      const c = A._restoreCaret; A._restoreCaret = null;
      const el = app.querySelector(`[data-src="${c.key}"]`);
      if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(c.s, c.e); } catch (e) { /* 忽略不支持选区的环境 */ } }
    }
    const chatLen = A.U.drawer === 'chat' ? (A.U.chat?.length || 0) : 0;
    const chatLast = A.U.drawer === 'chat' ? A.currentChatTurn?.() : null;
    const chatSig = `${chatLen}:${chatLast?.id || ''}:${!!chatLast?.pending}:${!!chatLast?.reply}:${!!chatLast?.local}:${!!chatLast?.error}`;
    const nb = document.getElementById('drawer-b');
    if (nb) {
      if (A.U.drawer === 'chat') {
        if (A._drawer !== 'chat' || A._chatSig !== chatSig) nb.scrollTop = A.chatHasTurns() ? nb.scrollHeight : 0;
        else nb.scrollTop = keep;
      } else if (A.U.drawer === 'ev' && A.U.focusEv && A._drawer !== 'ev') {
        const t = nb.querySelector('.evi.focus'); if (t) t.scrollIntoView({ block: 'center' });
      } else nb.scrollTop = keep;
    }
    A._chatSig = chatSig;
    if (A.U.drawer && A.U.drawer !== A._drawer) {
      A._opener = A._opener || (ae && ae.dataset ? { ...ae.dataset } : null);
      if (isChatPane) {
        if (lastInputWasKey) app.querySelector('[data-in="chat"]')?.focus({ preventScroll: true });
      } else {
        app.querySelector('.drawer .x')?.focus({ preventScroll: true });
      }
    } else if (!A.U.drawer && A._drawer && A._opener) {
      const trigger = [...app.querySelectorAll('[data-act]')].find(el => Object.keys(A._opener).every(k => el.dataset[k] === A._opener[k]));
      if (!A._top && !A.tour && lastInputWasKey) trigger?.focus({ preventScroll: true });
      A._opener = null;
    } else if (!fk && !A._top && ae?.dataset?.blank && lastInputWasKey) {
      app.querySelector(`[data-blank="${ae.dataset.blank}"]`)?.focus({preventScroll:true});
    } else if (!fk && !A._top && ae?.dataset?.act && !A.tour && lastInputWasKey) {
      const target = [...app.querySelectorAll('[data-act]')].find(el => Object.keys(ae.dataset).every(k => el.dataset[k] === ae.dataset[k]));
      target?.focus({ preventScroll:true });
    }
    A._drawer = A.U.drawer; document.body.classList.toggle('lock', isModal);
    if (A._top) { window.scrollTo({ top:0, behavior:'instant' }); A._top = false;
      if (!A.tour && !isModal) app.querySelector('main')?.focus({ preventScroll:true }); }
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
    A.syncRemindTimer?.();
    A.onboard?.sync();
  };

  /* ---------- 通用操作 ---------- */
  A.acts.home = () => A.go('home');
  A.acts.goto = (d) => { if (!reachable(d.to)) return;
    if (d.to === 'path' && A.S.stage === 'path') return A.acts.pquit();
    if (d.to === 'report' && A.S.stage === 'path') return A.acts.pact({ id: 'report' });
    A.go(d.to); };
  A.acts.drawer = (d) => { A.cancelRemindTimer?.(); A.U.topMore = false; A.U.drawer = d.v; A.U.focusEv = null; };
  A.acts.close = () => { A.U.drawer = null; A.U.chatCollapsed = false; };
  A.acts.ev = (d) => { A.cancelRemindTimer?.(); A.U.topMore = false; A.U.focusEv = d.id; A.U.drawer = 'ev'; A._drawer = null; };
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
    else if (t.dataset.chk === 'vizplus') { A.U.viz.plus = !t.checked; A.U.viz.step = 0; A.render(); }
    else if (t.dataset.chk === 'sec5plus') { A.U.sec5.plus = !t.checked; A.U.sec5.step = 0; A.U.sec5.bugPhase = 0; A.U.sec5.fixedNote = false; A.save(); A.render(); } });
  document.addEventListener('input', (e) => { const t = e.target; if (t.dataset.src) A.edInput(t); else if (t.dataset.text) A.U.text[t.dataset.text] = t.value; else if (t.dataset.in) { if (t.dataset.in === 'chat' && A.setChatDraft) A.setChatDraft(t.value); else A.U.ins[t.dataset.in] = t.value; }
    if (t.dataset.src || t.dataset.text || (t.dataset.in && t.dataset.in !== 'chat')) A.queueSave();
  });
  document.addEventListener('toggle', (e) => { const t = e.target; if (t.dataset && t.dataset.fold) { A.U.folds[t.dataset.fold] = t.open; if (t.dataset.fold === 'lesson-guess' && !t.open && A.U.pro.guess === 'show') delete A.U.pro.guess; } }, true);
  document.addEventListener('keydown', (e) => { const t = e.target;
    if (e.defaultPrevented || A.tour) return;
    if (e.key === 'Escape' && A.U.tourMenu) { A.U.tourMenu = false; A.render(); }
    else if (e.key === 'Escape' && A.U.topMore) { A.U.topMore = false; A.render(); }
    else if (e.key === 'Escape' && A.U.drawer) { A.U.drawer = null; A.U.chatCollapsed = false; A.render(); }
    else if (e.key === 'Tab' && t.dataset && t.dataset.src && !t.readOnly) { e.preventDefault(); const s = t.selectionStart; t.setRangeText('    ', s, t.selectionEnd, 'end'); A.edInput(t); A.queueSave(); }
    else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && t.dataset && t.dataset.enter) { e.preventDefault(); if (A.acts[t.dataset.enter]({ v: 'go' }, t) !== false) { A.save(); A.render(); } } });

  A.S = A.load(); A.U = A.restoreU(); A.readTopicAddress(); A.render();
})();
