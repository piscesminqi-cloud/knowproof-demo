/* 知证 KnowProof · 演示向导：在演示台选定模拟学生后，页面顶部出现「下一步」。
 * 每点一次，按这位学生的预设表现推进一步；评估、辅导和路径仍由引擎实时计算。
 * 下一步由当前状态推出，中途手动操作后再点「下一步」也能接上。 */
(function () {
  const A = window.A, D = A.D, K = A.K;
  const script = () => { const p = D.PERSONAS[A.S.persona]; return p && p.script; };
  const on = () => !!(!A.activeTopic() && A.S.guide && script());
  const copy = (o) => Object.assign({}, o);
  const top = () => { A._top = true; };

  /* ---------- 基础练习：填入作答后，停在最能说明问题的一道题 ---------- */
  const keyQ = (sc) => { let best = -1, at = 0; D.RAPID.forEach((q, i) => { const a = sc.rapid[q.id]; if (!a) return; const ok = a[0] === q.answer;
    const w = !ok && a[1] === 'high' ? 5 : !ok && a[1] ? 4 : !ok ? 3 : a[1] === 'low' ? 2 : q.askConf ? 1 : 0; if (w > best) { best = w; at = i; } }); return at; };
  const rapid = (sc) => { const S = A.S, R = S.rapid;
    if (R.done) return ['查看练习结果', () => A.go('state')];
    const filled = D.RAPID.every((q) => !sc.rapid[q.id] || (R.ans[q.id] && R.ans[q.id].final === sc.rapid[q.id][0]));
    if (!filled) return [`填入 ${D.RAPID.length} 道题的作答`, () => { D.RAPID.forEach((q) => { const a = sc.rapid[q.id]; if (a) R.ans[q.id] = { first: a[0], final: a[0], conf: a[1] || null }; }); R.idx = keyQ(sc); top(); }];
    return ['提交，查看练习结果', () => { K.rapidFinish(S); A.go('state'); }]; };

  const state = (sc) => { const rf = A.S.reflect;
    if (rf && rf.answer === null && sc.reflect != null) return ['回答小证的回顾问题', () => { K.reflectAnswer(A.S, sc.reflect); A._focus = '.refl'; }];
    return ['开始进阶练习', () => A.go('deep')]; };

  /* ---------- 进阶练习：每道题先填入作答，再提交看判断 ---------- */
  const dkey = (T) => 'deep-' + T.id;
  const FOCUS = { text: '.txt', mcq: '.opts', counter: '.tries', code: 'pre.code', prog: '.editor' };
  const fillDeep = (T, p) => { const k = dkey(T);
    if (T.kind === 'text') A.U.text[k] = p.text;
    else if (T.kind === 'mcq') A.U.pick[k] = p.a;
    else if (T.kind === 'counter') { A.U.counter.tries = p.tries.map(copy); A.U.pick[k] = p.why; }
    else if (T.kind === 'code') { const task = D.CODE[T.codeTask], ch = Object.assign({}, task.initial || {}, p.runs[p.runs.length - 1]); A.U.code[k] = { ch, runs: p.runs.map(copy), last: K.judge(task, ch) }; }
    else { const code = p.runs[p.runs.length - 1]; A.U.src[k] = { code, runs: p.runs.slice(), last: K.judgeSrc(D.PROG[T.prog], code) }; }
    A.U.gfill = k; A._focus = FOCUS[T.kind]; };
  const deep = (sc) => { const S = A.S, dp = S.deep;
    if (dp.done) return A.U.deepRes ? ['查看进阶练习后的评估', () => { A.U.deepRes = null; top(); }] : ['进入针对辅导', () => A.go('support')];
    const T = D.DEEP[dp.plan.tasks[dp.idx]], p = sc.deep[T.id], no = dp.idx + 1;
    if (A.U.deepRes) return [p ? `第 ${no} 题：填入作答` : `第 ${no} 题`, () => { A.U.deepRes = null; top(); if (p) fillDeep(T, p); }];
    if (p && A.U.gfill !== dkey(T)) return [`第 ${no} 题：填入作答`, () => fillDeep(T, p)];
    return [p ? `提交第 ${no} 题，查看判断` : `第 ${no} 题没有把握，跳过`, () => { K.deepSubmit(S, T.id, p || { skip: true }); A.U.deepRes = T.id; A.U.amb = {}; top(); }]; };

  /* ---------- 针对辅导 ---------- */
  const skey = (c) => 'sup-' + c.strategy;
  const solve = (task) => { const ks = Object.keys(task.blanks); let hit = null;
    const walk = (i, c) => { if (hit) return; if (i === ks.length) { const j = K.judge(task, c); if (j && j.allAC) hit = copy(c); return; } task.blanks[ks[i]].forEach(([v]) => walk(i + 1, Object.assign({}, c, { [ks[i]]: v }))); };
    walk(0, copy(task.initial || {})); return hit; };
  const rightTry = (st) => (st.task.kind === 'code' ? { c: solve(D.CODE[st.task.codeTask]) } : { a: st.task.kind === 'mcq' ? st.task.answer : st.task.options[0][0] });
  /* 预设里只错一次时补一次不同的错误作答，让「连续 2 次未通过 → 主动介入」能够出现 */
  const altWrong = (st, w) => { const t = st.task;
    if (t.kind === 'mcq') { const o = t.options.map((x) => x[0]).find((v) => v !== t.answer && v !== w.a); return o ? { a: o } : null; }
    if (t.kind !== 'code') return null; const task = D.CODE[t.codeTask];
    for (const b of Object.keys(task.blanks).reverse()) for (const [v] of task.blanks[b]) { if (v === w.c[b]) continue; const c = Object.assign({}, w.c, { [b]: v }); const j = K.judge(task, c); if (j && !j.allAC) return { c }; }
    return null; };
  const submit = (p) => { const c = A.S.support.cur, st = D.STRATEGIES[c.strategy], k = skey(c);
    if (st.task.kind === 'code') Object.assign(A.cst(k, D.CODE[st.task.codeTask]).ch, p.c); else A.U.pick[k] = p.a;
    A.acts.ssub(); if (!c.finished) A._focus = '.pro, .wrongbar'; };
  const support = (sc) => { const S = A.S, sp = S.support, c = sp.cur; const passed = S.verify.status === 'pass';
    if (sp.done) return [passed ? '返回学习路径' : '进入独立检测', () => A.go(passed ? 'path' : 'verify')];
    const leave = [passed ? '返回学习路径' : '撤除提示，进入独立检测', () => A.acts.sdone()];
    if (!c) return sp.none ? [passed ? '返回学习路径' : '不需要辅导，进入独立检测', leave[1]] : leave;
    const st = D.STRATEGIES[c.strategy], k = skey(c);
    if (c.finished) return sc.support[sp.rounds.length] ? ['再做一轮辅导', () => A.acts.smore()] : leave;
    const plan = sc.support[sp.rounds.length];
    if (!c.decision) return plan && plan.decision !== 'accept' ? ['暂时不需要辅导', () => A.acts.sdecline()] : [`接受建议，开始「${st.name}」`, () => A.acts.saccept()];
    if (A.U.pro.sup === 'show') return ['接受小证的询问，看下一级提示', () => { A.acts.shint({ pro: '1' }); A._focus = '.hintlist li.new'; }];
    const tries = plan ? plan.tries : [rightTry(st)], wrongs = tries.slice(0, -1), n = c.tries, hintable = st.hints.length && !c.capped && c.level < 4;
    if (n < wrongs.length) return [`第 ${n + 1} 次作答`, () => submit(wrongs[n])];
    if (n === 1 && wrongs.length === 1 && hintable && !A.U.pro.sup) { const x = altWrong(st, wrongs[0]); if (x) return ['第 2 次作答', () => submit(x)]; }
    if (n && A.U.wrong[k] && hintable) return ['请小证给下一级提示', () => { A.acts.shint({}); A._focus = '.hintlist li.new'; }];
    return [n ? `看过提示后，第 ${n + 1} 次作答` : '完成辅导练习', () => submit(tries[tries.length - 1])]; };

  /* ---------- 独立检测、学习路径 ---------- */
  const verify = (sc) => { const S = A.S, V = D.VERIFY, v = sc.verify;
    if (S.verify.status && !A.U.redo) return ['查看学习路径', () => A.go('path')];
    if (!(A.U.code.vcode && A.U.pick.v2 === v.v2)) return ['填入 4 道题的作答', () => { A.U.code.vcode = { ch: Object.assign({}, D.CODE[V.code].initial || {}, v.code), runs: [], last: null };
      A.U.pick.v2 = v.v2; A.U.pick.v3 = v.v3; if (v.prog) A.sst('vprog', D.PROG[V.prog]).code = v.prog; top(); }];
    return ['提交检测', () => { K.verifySubmit(S, v); A.U.warned = null; A.U.redo = false; A.U.stamp = S.verify.status === 'pass'; top(); }]; };
  const STAR = { 4: '四星任务', 5: '五星挑战' };
  const path = (sc) => { const S = A.S, n = A.U.pathTask;
    if (n) return [`提交${STAR[n]}`, () => { const task = D.CODE['star' + n]; Object.assign(A.cst('star' + n, task).ch, sc['star' + n] || solve(task)); A.acts.psub(); }];
    for (const s of sc.path) { const m = +s.slice(4); if (!STAR[m] || S[s].status || !sc[s]) continue; if (m === 4 ? S.verify.status !== 'pass' : S.star4.status !== 'pass') continue;
      return [`打开${STAR[m]}，填入作答`, () => { A.acts.pact({ id: s }); Object.assign(A.cst(s, D.CODE[s]).ch, sc[s]); A._focus = 'pre.code'; }]; }
    return ['查看学习报告', () => { if (!S.path.choice) S.path.choice = '查看学习报告'; A.go('report'); }]; };

  const STEP = { home: () => ['进入「二分查找」', () => A.go('material')], material: () => ['学完讲解，开始基础练习', () => A.go('rapid')], rapid, state, deep, support, verify, path, report: () => null };
  const step = () => STEP[A.S.stage](script());
  A.guideStep = step;

  A.acts.gnext = () => { if (!on()) return false; const s = step(); if (!s) return false; A.U.toast = null; s[1](); };
  A.acts.gskip = () => { if (!on()) return false; const st = A.S.stage; let g = 0; while (A.S.stage === st && g++ < 40) { const s = step(); if (!s) break; s[1](); } A._focus = null; A.U.toast = null; top(); };
  A.acts.gquit = () => { A.S.guide = false; A.toast('已退出演示，可以继续手动操作'); };

  A.guide = () => { if (!on()) return ''; const p = D.PERSONAS[A.S.persona], s = step();
    return `<div class="gbar" role="region" aria-label="演示向导"><div class="gbar-in"><span class="gtag">演示</span><span class="gwho"><b>${p.name}</b>${p.tag}</span>
      ${s ? `<span class="gnext">下一步：<b>${s[0]}</b></span><span class="sp"></span><button class="btn plain sm" data-act="gskip">跳过本环节</button><button class="btn sm gbtn" data-act="gnext">下一步${A.icon('arrow', 15)}</button>`
        : '<span class="gnext"><b>演示完成</b>　向下滚动可查看五项能力、评估过程和小证参与记录</span><span class="sp"></span><button class="btn ghost sm" data-act="drawer" data-v="demo">换一位学生</button>'}
      <button class="gx" data-act="gquit" aria-label="退出演示" title="退出演示">×</button></div></div>`; };

  /* 翻页笔或键盘：→ / PageDown 等同于点「下一步」 */
  document.addEventListener('keydown', (e) => { if (A.tour || !on() || A.U.drawer || e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'ArrowRight' && e.key !== 'PageDown')) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return; e.preventDefault(); if (A.acts.gnext() !== false) { A.save(); A.render(); } });
})();

/* 知证 KnowProof · 小证游戏式新手引导与 3 题本地调研问卷
 * - 独立挂载于 document.body 下的 #kp-onboard，不影响 #app 增量补丁与单元测试
 * - 首页：小证弹跳自我介绍 → 3 题本地调研（自动配置起点与提醒）→ 3 步方框聚光灯引导
 * - 二分推演页：首次进入自动触发 2 步方框聚光灯引导
 * - 全程允许点击高亮方框或「下一步」推进，右上角随时可跳过，演示/模拟学生期间不触发 */
(function () {
  const A = window.A, D = A.D, esc = A.esc;
  const SURVEY = {
    level: {
      title: '1 / 3 · 你现在的算法基础大概在哪一档？',
      hint: '选完后我会顺手帮你匹配更合适的学习起点',
      opts: [
        ['zero', '刚入门 / 零基础', '从生活例子一步步带你试一遍，不急着写代码'],
        ['some', '会写基础代码，还没系统刷题', '重点看清推演过程，并和代码逐行对照'],
        ['contest', '刷过不少题，想专攻边界与模板', '直达两种边界对照与死循环排查'],
      ],
    },
    pain: {
      title: '2 / 3 · 平时学算法，最容易在哪一步卡住？',
      hint: '帮你匹配更顺手的练习提示与课程节奏',
      opts: [
        ['boundary', '思路听懂了，代码边界老写错', '比如 +1 漏写、死循环、下标差一位'],
        ['order', '知识点太散，不知道先学什么', '想按合理顺序系统推进，少走弯路'],
        ['stuck', '做题卡住了，没人及时给点拨', '希望卡壳时给点思路提示，而不是直接给答案'],
      ],
    },
    remind: {
      title: '3 / 3 · 卡住时，希望小证怎么提醒你？',
      hint: '选完立即生效，之后随时可以在页面里切换',
      opts: [
        ['proactive', '主动陪伴', '关键步骤主动问一句，给你一点思考小提示'],
        ['stuck', '卡住再提醒（推荐）', '平时安静，连续答错或明显卡壳时再出声'],
        ['manual', '只在我提问时回答', '全程安静不打扰，需要时你自己点「问小证」'],
      ],
    },
  };
  const LEVEL_TO_ENTRY = {
    zero: { entry: 'first', studyMode: 'demo', label: '第 1 节 · 零基础互动引入' },
    some: { entry: 'code', studyMode: 'try', label: '第 4 节 · 区间推演转代码' },
    contest: { entry: 'boundary', studyMode: 'try', label: '第 5 节 · 两种边界与死循环排查' },
  };
  const LABEL_MAP = {
    level: Object.fromEntries(SURVEY.level.opts.map(([k, t]) => [k, t])),
    pain: Object.fromEntries(SURVEY.pain.opts.map(([k, t]) => [k, t])),
    remind: Object.fromEntries(SURVEY.remind.opts.map(([k, t]) => [k, t])),
  };
  A.SURVEY_LABELS = LABEL_MAP;

  const HOME_SPOTS = [
    {
      id: 'h1', step: '1 / 3', sel: '#map .atlas-window, #map', pad: 6,
      title: '对标经典算法课的知识地图',
      body: () => '6 座岛按 AcWing 算法体系排列（基础算法 → 数据结构 → 搜索与图论 → 数学知识 → 动态规划 → 贪心）。点任意一座岛即可查看章内路线。',
      tip: '点击高亮地图或点「下一步」继续',
      nextText: '下一步',
    },
    {
      id: 'h2', step: '2 / 3', sel: '.today', pad: 8,
      title: '你的专属起点与学习闭环',
      body: () => {
        const lv = A.profile().survey?.level;
        const plan = lv && LEVEL_TO_ENTRY[lv];
        return plan
          ? `已按你的情况匹配「${plan.label}」！这里始终给出当前最该做的一步，点主按钮就能直接进入。`
          : '这里按「互动理解 → 诊断盲区 → 分级带练 → 独立验证」推进，始终给你当前最该做的一步。';
      },
      tip: '点击高亮任务区或点「下一步」继续',
      nextText: '下一步',
    },
    {
      id: 'h3', step: '3 / 3', sel: '.top .tbtn.ask', pad: 6, openChatOnHit: true,
      title: '按需出声的小证助教',
      body: () => '小证不是直接甩答案的聊天框：平时安静待机，需要时点顶栏「问小证」并排追问；卡壳或高把握答错时也会主动给轻提示或复盘卡片。',
      tip: '点一下「问小证」体验侧边对话，或直接开始学习',
      nextText: '完成引导',
    },
  ];
  const LESSON_SPOTS = [
    {
      id: 'l1', step: '1 / 2', sel: '.walk-stage, .viz, .lesson', pad: 8,
      title: '先看当前要操作的对象',
      body: () => {
        const idx = Number.isInteger(A.S.lessonIndex) ? A.S.lessonIndex : 0;
        if (idx === 0) return '点版本格子试试看：找到第一个 60 ms 超标报错的版本，直接点选即可，试错不计分。';
        if (idx === 2) return '这里是核心区间推演区：悬停预览区间，点选或按 1–4 判断保留哪一段，答错会用反例带你看到原因。';
        if (idx === 3) return '点击下方 if / else 代码分支，左侧数组会同步演练连续两轮的区间变化。';
        if (idx === 4) return '在这里切换「第一个 ≥ x」和「最后一个 ≤ x」，还可以点「试验去掉 +1」亲眼观察两数死循环。';
        return '这里可以直接动手操作与核对结果，所有练习试错都不计入正式成绩。';
      },
      tip: '点击高亮区域或点「下一步」继续',
      nextText: '下一步',
    },
    {
      id: 'l2', step: '2 / 2', sel: '.remind-bar, .amb, .top .tbtn.ask', pad: 8,
      title: '提醒开关与边看题边追问',
      body: () => '随时在这里切换「主动陪伴 / 卡住再提醒 / 只在我提问时回答」，也可以点右上角「问小证」并排追问，不会遮住数组和代码。',
      tip: '点高亮区域或点按钮即可开始专注学习',
      nextText: '开始专注学习',
    },
  ];

  let root = null;
  let active = null; // { flow: 'home'|'lesson', phase: 'intro'|'q1'|'q2'|'q3'|'result'|'spot', idx: 0, draft: {}, prevFocus: null }
  let ac = null;
  let rafId = 0;

  const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined' && typeof Element !== 'undefined' && !!document.body;

  function setBgInert(on) {
    const appEl = document.getElementById('app');
    if (appEl) appEl.inert = !!on;
  }

  function focusableIn(container) {
    if (!container) return [];
    return [...container.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== 'hidden');
  }

  function focusDialog() {
    if (!root || !active) return;
    const dlg = root.querySelector('[role="dialog"]');
    const items = focusableIn(dlg || root);
    (items[0] || dlg)?.focus?.({ preventScroll: true });
  }

  function ensureRoot() {
    if (!isBrowser()) return null;
    if (!root || !document.body.contains(root)) {
      root = document.createElement('div');
      root.id = 'kp-onboard';
      root.className = 'kp-ob';
      root.hidden = true;
      document.body.append(root);
    }
    return root;
  }

  function unbind() {
    if (ac) { ac.abort(); ac = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  function close(markDone, markAll) {
    if (!active) return;
    const flow = active.flow;
    const prevFocus = active.prevFocus;
    active = null;
    unbind();
    setBgInert(false);
    if (markDone) {
      A.markGuide(flow === 'home' ? 'homeTour' : 'lessonTour');
      if (markAll) {
        A.markGuide('homeTour');
        A.markGuide('lessonTour');
      }
      A.save();
    }
    if (root) {
      root.hidden = true;
      root.innerHTML = '';
    }
    if (prevFocus && document.body.contains(prevFocus)) {
      prevFocus.focus?.({ preventScroll: true });
    } else {
      document.getElementById('main')?.focus?.({ preventScroll: true });
    }
    A.syncRemindTimer?.();
  }

  function spotsOf(flow) {
    return flow === 'lesson' ? LESSON_SPOTS : HOME_SPOTS;
  }

  function findTarget(sel) {
    for (const s of sel.split(',')) {
      const el = document.querySelector(s.trim());
      if (el && el.getBoundingClientRect) {
        const r = el.getBoundingClientRect();
        if (r.width > 4 && r.height > 4) return el;
      }
    }
    return null;
  }

  function saveSurvey(draft) {
    const p = A.profile();
    p.survey = {
      level: draft.level || 'zero',
      pain: draft.pain || 'boundary',
      remind: draft.remind || 'stuck',
      at: Date.now(),
    };
    const map = LEVEL_TO_ENTRY[p.survey.level];
    if (map) {
      p.entry.bsearch = map.entry;
      p.studyMode = map.studyMode;
    }
    if (['proactive', 'stuck', 'manual'].includes(p.survey.remind)) {
      p.remindMode = p.survey.remind;
    }
    A.save();
  }

  function finishAndStartRecommended() {
    close(true);
    if (A.S.started) {
      A.acts.resume?.();
      A.save();
      A.render();
      return;
    }
    const manualEntry = A.profile().entry?.bsearch;
    const lv = A.profile().survey?.level;
    const entryId = manualEntry || (lv && LEVEL_TO_ENTRY[lv]?.entry);
    if (entryId) {
      const route = D.NODE_INFO.bsearch.entries.find((x) => x.id === entryId);
      if (route) {
        A.setEntry('bsearch', route.id);
        if (route.stage === 'material') A.S.lessonIndex = route.lessonIndex;
        A.go(route.stage);
        A.save();
        A.render();
        return;
      }
    }
    A.go('material');
    A.save();
    A.render();
  }

  function advanceSpot(fromHit) {
    if (!active || active.phase !== 'spot') return;
    const list = spotsOf(active.flow);
    const cur = list[active.idx];
    if (active.idx + 1 < list.length) {
      active.idx += 1;
      renderOverlay(true);
      return;
    }
    const shouldOpenChat = fromHit && cur && cur.openChatOnHit;
    close(true);
    if (shouldOpenChat && A.acts.chat) {
      A.acts.chat({ from: 'onboard' });
      A.save();
      A.render();
    } else if (A.S.stage === 'home') {
      A.toast('小证已就位！随时可在顶栏「更多」或地图「?」里重看引导');
      A.render();
    }
  }

  function positionSpotlight() {
    if (!active || active.phase !== 'spot' || !root) return;
    const spot = spotsOf(active.flow)[active.idx];
    const target = spot && findTarget(spot.sel);
    if (!target) {
      // 目标意外缺失时优雅降级为居中卡片
      root.classList.add('is-fallback');
      return;
    }
    root.classList.remove('is-fallback');
    const vw = window.innerWidth, vh = window.innerHeight;
    const pad = spot.pad || 6;
    const raw = target.getBoundingClientRect();
    const x1 = Math.max(4, Math.floor(raw.left - pad));
    const y1 = Math.max(4, Math.floor(raw.top - pad));
    const x2 = Math.min(vw - 4, Math.ceil(raw.right + pad));
    const y2 = Math.min(vh - 4, Math.ceil(raw.bottom + pad));
    const w = Math.max(24, x2 - x1);
    const h = Math.max(24, y2 - y1);

    const mTop = root.querySelector('.kp-ob-m-top');
    const mBot = root.querySelector('.kp-ob-m-bot');
    const mLeft = root.querySelector('.kp-ob-m-left');
    const mRight = root.querySelector('.kp-ob-m-right');
    const ring = root.querySelector('.kp-ob-ring');
    const hit = root.querySelector('.kp-ob-hit');
    if (mTop) Object.assign(mTop.style, { top: '0px', left: '0px', width: '100vw', height: y1 + 'px' });
    if (mBot) Object.assign(mBot.style, { top: (y1 + h) + 'px', left: '0px', width: '100vw', height: Math.max(0, vh - y1 - h) + 'px' });
    if (mLeft) Object.assign(mLeft.style, { top: y1 + 'px', left: '0px', width: x1 + 'px', height: h + 'px' });
    if (mRight) Object.assign(mRight.style, { top: y1 + 'px', left: (x1 + w) + 'px', width: Math.max(0, vw - x1 - w) + 'px', height: h + 'px' });
    for (const el of [ring, hit]) {
      if (el) Object.assign(el.style, { left: x1 + 'px', top: y1 + 'px', width: w + 'px', height: h + 'px' });
    }

    const card = root.querySelector('.kp-ob-bubble');
    if (!card) return;
    const cw = Math.min(392, vw - 24);
    card.style.width = cw + 'px';
    const ch = card.offsetHeight || 210;
    const gap = 16;
    const below = vh - (y1 + h) - gap;
    const above = y1 - gap;
    let left = Math.max(12, Math.min(x1 + w / 2 - cw / 2, vw - cw - 12));
    let top;
    if (vw <= 640) {
      left = Math.max(12, (vw - cw) / 2);
      top = below >= ch ? Math.min(y1 + h + gap, vh - ch - 12) : Math.max(12, vh - ch - 12);
    } else if (below >= ch + 8) {
      top = y1 + h + gap;
    } else if (above >= ch + 8) {
      top = y1 - ch - gap;
    } else {
      // 目标较高（如整幅地图）时，停靠在右下角安全区，不挡核心操作
      left = vw - cw - 20;
      top = Math.max(72, vh - ch - 20);
    }
    card.style.left = Math.round(left) + 'px';
    card.style.top = Math.round(Math.max(12, Math.min(top, vh - ch - 12))) + 'px';
  }

  function schedulePos() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      positionSpotlight();
    });
  }

  function renderModalCard() {
    const ph = active.phase;
    const draft = active.draft;
    const steps = ['intro', 'q1', 'q2', 'q3', 'result'];
    const curStep = steps.indexOf(ph);
    const dots = `<div class="kp-ob-dots" aria-hidden="true">${steps.slice(0, 4).map((s, i) => `<i class="${i === curStep ? 'on' : i < curStep ? 'done' : ''}"></i>`).join('')}</div>`;
    let inner = '';
    if (ph === 'intro') {
      inner = `<div class="kp-ob-tag">你好，我是小证 · 约 30 秒</div>
        <h2>帮你找准今天的学习起点</h2>
        <ul class="kp-ob-points">
          <li><b>3 个小问题</b><span>按基础匹配起点与小证提示节奏</span></li>
          <li><b>3 步快速认路</b><span>看清知识地图、学习闭环与侧边助教</span></li>
        </ul>
        <div class="kp-ob-foot">
          ${dots}
          <div class="kp-ob-btns">
            <button type="button" class="btn ghost sm" data-ob="skipAll">直接进入</button>
            <button type="button" class="btn" data-ob="go" data-next="q1">开始匹配${A.icon('arrow', 15)}</button>
          </div>
        </div>`;
    } else if (ph === 'result') {
      const sv = A.profile().survey || {};
      const plan = LEVEL_TO_ENTRY[sv.level] || LEVEL_TO_ENTRY.zero;
      const reasonMap = {
        zero: '先从「定位首个报错版本」直观感受分界线与区间收缩，不急着背代码。',
        some: '直接看两轮区间推演与 if / else 代码行同步对照。',
        contest: '直达「第一个 ≥ x」与「最后一个 ≤ x」边界对照及死循环排查。',
      };
      inner = `<div class="kp-ob-tag">推荐起点已为你配好</div>
        <h2>建议从「${plan.label}」开始</h2>
        <p>${reasonMap[sv.level] || reasonMap.zero}</p>
        <p class="kp-ob-sub">进入课程后，也可以通过顶部的 8 节目录自由切换小节。</p>
        <div class="kp-ob-foot">
          <button type="button" class="btn plain sm" data-ob="startSpot">看看界面导览（可选）</button>
          <div class="kp-ob-btns">
            <button type="button" class="btn ghost sm" data-ob="skip">留在首页</button>
            <button type="button" class="btn" data-ob="startRec">按推荐起点开始${A.icon('arrow', 15)}</button>
          </div>
        </div>`;
    } else {
      const key = ph === 'q1' ? 'level' : ph === 'q2' ? 'pain' : 'remind';
      const q = SURVEY[key];
      const prev = ph === 'q1' ? 'intro' : ph === 'q2' ? 'q1' : 'q2';
      inner = `<div class="kp-ob-tag">学习小调研</div>
        <h2>${q.title}</h2>
        <p class="kp-ob-sub">${q.hint}</p>
        <div class="kp-ob-opts">${q.opts.map(([val, t, d]) => `<button type="button" class="kp-ob-opt${draft[key] === val ? ' on' : ''}" data-ob="pick" data-k="${key}" data-v="${val}">
          <b>${t}</b><span>${d}</span></button>`).join('')}</div>
        <div class="kp-ob-foot">
          <button type="button" class="btn plain sm" data-ob="go" data-next="${prev}">${A.icon('back', 14)}返回</button>
          ${dots}
          <button type="button" class="btn plain sm" data-ob="skipAll">直接跳过</button>
        </div>`;
    }
    return `<div class="kp-ob-backdrop" data-ob="noop"></div>
      <section class="kp-ob-modal" role="dialog" aria-modal="true" tabindex="-1" aria-label="小证新手引导">
        <button type="button" class="kp-ob-skip-top" data-ob="skipAll">跳过 ×</button>
        <div class="kp-ob-hero">
          <div class="kp-ob-avatar"><img src="assets/xiaozheng.png" width="1254" height="1254" alt="学习向导小证"></div>
        </div>
        <div class="kp-ob-body">${inner}</div>
      </section>`;
  }

  function renderBubbleInner() {
    const list = spotsOf(active.flow);
    const spot = list[active.idx];
    const isLast = active.idx === list.length - 1;
    const isHomeLast = active.flow === 'home' && isLast;
    const hasSurvey = !!A.profile().survey?.level;
    return `<div class="kp-ob-bhead">
        <div class="kp-ob-mini-xz"><img src="assets/xiaozheng.png" width="1254" height="1254" alt="小证"></div>
        <div class="kp-ob-btitle">
          <span class="kp-ob-step">小证带路 · ${spot.step}</span>
          <h3>${spot.title}</h3>
        </div>
        <button type="button" class="kp-ob-close" data-ob="skip" aria-label="跳过引导">跳过</button>
      </div>
      <p class="kp-ob-bcopy">${spot.body()}</p>
      <p class="kp-ob-btip">${spot.tip}</p>
      <div class="kp-ob-bfoot">
        <div class="kp-ob-dots" aria-hidden="true">${list.map((_, i) => `<i class="${i === active.idx ? 'on' : i < active.idx ? 'done' : ''}"></i>`).join('')}</div>
        <div class="kp-ob-btns">
          ${active.idx > 0 ? '<button type="button" class="btn plain sm" data-ob="prevSpot">上一步</button>' : ''}
          ${isHomeLast
            ? `<button type="button" class="btn ghost sm" data-ob="nextSpot">留在首页</button><button type="button" class="btn sm" data-ob="startRec">${hasSurvey ? '按推荐起点开学' : '开始学习'}${A.icon('arrow', 14)}</button>`
            : `<button type="button" class="btn sm" data-ob="nextSpot">${spot.nextText}${isLast ? '' : A.icon('arrow', 14)}</button>`}
        </div>
      </div>`;
  }

  function renderSpotView() {
    return `<div class="kp-ob-mask kp-ob-m-top"></div>
      <div class="kp-ob-mask kp-ob-m-bot"></div>
      <div class="kp-ob-mask kp-ob-m-left"></div>
      <div class="kp-ob-mask kp-ob-m-right"></div>
      <div class="kp-ob-ring" aria-hidden="true"></div>
      <button type="button" class="kp-ob-hit" data-ob="hit" aria-label="点击高亮区域继续引导"></button>
      <section class="kp-ob-bubble" role="dialog" aria-modal="true" aria-label="小证操作引导">${renderBubbleInner()}</section>`;
  }

  function renderOverlay(scrollTarget) {
    const el = ensureRoot();
    if (!el || !active) return;
    el.hidden = false;
    const reuseSpot = active.phase === 'spot' && el.classList.contains('is-spot') && !!el.querySelector('.kp-ob-ring');
    el.className = `kp-ob is-${active.phase}`;
    if (reuseSpot) {
      const bubble = el.querySelector('.kp-ob-bubble');
      if (bubble) bubble.innerHTML = renderBubbleInner();
    } else {
      el.innerHTML = active.phase === 'spot' ? renderSpotView() : renderModalCard();
    }
    setBgInert(true);

    if (active.phase === 'spot') {
      const spot = spotsOf(active.flow)[active.idx];
      const target = spot && findTarget(spot.sel);
      if (target && scrollTarget) {
        const r = target.getBoundingClientRect();
        if (r.top < 64 || r.bottom > window.innerHeight - 24) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      positionSpotlight();
      schedulePos();
    }
    focusDialog();
  }

  function bindEvents() {
    unbind();
    ac = new AbortController();
    const { signal } = ac;
    const el = ensureRoot();
    if (!el) return;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ob]');
      if (!btn || !active) return;
      const act = btn.dataset.ob;
      if (act === 'skip') {
        close(true, active.flow === 'home');
        return;
      }
      if (act === 'skipAll') {
        close(true, true);
        return;
      }
      if (act === 'go') {
        active.phase = btn.dataset.next;
        renderOverlay(false);
        return;
      }
      if (act === 'startSpot' || act === 'skipSurvey') {
        active.phase = 'spot';
        active.idx = 0;
        renderOverlay(true);
        return;
      }
      if (act === 'pick') {
        const k = btn.dataset.k, v = btn.dataset.v;
        active.draft[k] = v;
        if (k === 'level') { active.phase = 'q2'; renderOverlay(false); }
        else if (k === 'pain') { active.phase = 'q3'; renderOverlay(false); }
        else if (k === 'remind') {
          saveSurvey(active.draft);
          // 问卷完成后直接衔接首页 3 步方框聚光灯引导（地图 → 专属起点 → 问小证）
          active.phase = 'spot';
          active.idx = 0;
          A.render();
          renderOverlay(true);
        }
        return;
      }
      if (act === 'hit') { advanceSpot(true); return; }
      if (act === 'nextSpot') { advanceSpot(false); return; }
      if (act === 'prevSpot') {
        if (active.idx > 0) { active.idx -= 1; renderOverlay(true); }
        return;
      }
      if (act === 'startRec') { finishAndStartRecommended(); return; }
    }, { signal });
    window.addEventListener('resize', schedulePos, { signal, passive: true });
    window.addEventListener('scroll', schedulePos, { signal, passive: true });
    document.addEventListener('keydown', (e) => {
      if (!active) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation?.();
        close(true, active.flow === 'home');
        return;
      }
      if (e.key === 'Tab') {
        const items = focusableIn(root);
        if (!items.length) { e.preventDefault(); return; }
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    }, { signal, capture: true });
  }

  function start(flow, opts) {
    if (!isBrowser()) return;
    if (A.tour || A.S.persona !== 'me') return;
    if (!opts?.force && A.isModalDrawer?.()) return;
    A.cancelRemindTimer?.();
    A.clearDelayPrompt?.();
    const prevSurvey = A.profile().survey || {};
    active = {
      flow,
      phase: flow === 'home' ? 'intro' : 'spot',
      idx: 0,
      draft: { level: prevSurvey.level || '', pain: prevSurvey.pain || '', remind: prevSurvey.remind || '' },
      prevFocus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
    };
    bindEvents();
    renderOverlay(flow === 'lesson');
  }

  function sync() {
    if (!isBrowser()) return;
    if (A.tour || A.S.persona !== 'me') {
      if (active) close(false);
      return;
    }
    const topic = A.activeTopic();
    const stage = A.S.stage;
    if (active) {
      if (topic || (active.flow === 'home' && stage !== 'home') || (active.flow === 'lesson' && stage !== 'material')) {
        close(false);
        return;
      }
      if (active.phase === 'spot') schedulePos();
      return;
    }
    if (topic || A.isModalDrawer?.()) return;
    // 老用户不强制弹窗；首次访问首页弹出完整引导询问，完成首页引导后首次进入二分讲解页自动触发 2 步框选
    const isOldUser = !!(A.S.started || A.S.evidence?.length || A.S.reached > 0 || Object.keys(A.S.courses || {}).length > 0 || A.profile().survey);
    if (stage === 'home' && !isOldUser && !A.guideSeen('homeTour')) {
      start('home');
    } else if (stage === 'material' && A.guideSeen('homeTour') && !A.guideSeen('lessonTour') && !A.S.rapid?.done) {
      start('lesson');
    }
  }

  A.onboard = { start, sync, close: () => close(true), closeSilent: () => close(false), isActive: () => !!active };
})();
