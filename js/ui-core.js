/* 知证 KnowProof · 界面层：状态、存档、通用组件 */
(function () {
  const D = window.KP_DATA, K = window.KP, L = window.KP_LESSON;
  const KEY = 'kp_demo_v3';
  const A = window.A = { D, K, L, views: {}, topics: {}, challenges: {}, acts: {}, drawers: {}, onPick: {}, S: null, U: null };

  function makeIns() {
    let fallbackChat = '';
    const ins = {};
    Object.defineProperty(ins, 'chat', {
      enumerable: true,
      configurable: true,
      get() { return A.getChatDraft ? A.getChatDraft() : fallbackChat; },
      set(v) {
        fallbackChat = v == null ? '' : String(v);
        if (A.setChatDraft && A.U && A.U.ins === ins) A.setChatDraft(fallbackChat, true);
      },
    });
    return ins;
  }

  A.freshU = () => ({ drawer: null, focusEv: null, nodeId: null, toast: null, entryOpen: '', topMore: false, tourMenu: false, lessonRail: true, walkFocus: false, chatCollapsed: false, guideSpot: '', code: {}, src: {}, pick: {}, text: {}, ins: makeIns(), chatDrafts: {}, folds: {}, wrong: {},
    viz: { x: 3, mode: 'first', plus: true, step: 0 }, guess: null, counter: { q: '1, 5, 9', x: '1', tries: [], why: null, err: null },
    walk: { ds: 'main', step: 0, picked: null, state: 'ask', explain: false, counter: false, wrongStreak: 0, twoElem: false, foundEarly: false, soloMode: false, dsMenuOpen: false, solvedDs: {} },
    sec1: { picked: null }, sec2: { picked: null },
    sec4: { ifAct: '', elseAct: '', activeBranch: 'if', wrongStreak: 0, twoElem: false },
    sec5: { mode: 'first', x: 60, two: false, plus: true, step: 0, bugPhase: 0, fixedNote: false },
    sec6: { tab: 'loop', fixPick: '', existPick: '', ran: false, wrongStreak: 0, twoElem: false },
    sec7: { halving: 0, guess: null, showViz: false },
    sec8: { first: '', last: '', checked: false, missing: false },
    chat: [], amb: {}, pro: {}, proDismissed: {}, returnTo: null, switching: false, pathTask: null, stamp: false, redo: false, deepRes: null, syntax: null, vsample: null });
  // 只存个人作答与必要互动草稿。恢复时重建抽屉、聊天、计时器与暂时浮层，并校验合法性。
  const draftKeys = ['code', 'src', 'pick', 'text', 'counter', 'guess', 'viz', 'pathTask', 'redo', 'deepRes', 'wrong', 'walk', 'sec1', 'sec2', 'sec4', 'sec5', 'sec6', 'sec7', 'sec8'];
  A.load = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 2 && s.persona === 'me' && K.stageIdx(s.stage) >= 0) {
        // 旧练习交换了部分选项的位置，仅转换对应的选择，不重算已提交的成绩。
        if (!s.rapid.version) {
          const keys = { q2:'ADCB', q3:'ACBD', q4:'BACD' };
          for (const [id,order] of Object.entries(keys)) {
            const a = s.rapid.ans[id];
            if (a) for (const k of ['first','final']) if (a[k]) a[k] = order['ABCD'.indexOf(a[k])];
          }
          if (s.rapid.done) s.rapid.archived = true;
          s.rapid.version = 2;
        }
        A.restoreTopics(s.courses);
        s.profile = K.normalizeProfile(s.profile);
        return s;
      }
    } catch (e) { /* 本地存储不可用时仍允许练习 */ }
    return K.newSession('me');
  };
  A.restoreU = () => {
    const u = A.freshU(), draft = A.S.draft;
    if (draft) {
      for (const key of draftKeys) {
        if (key in draft && draft[key] != null) {
          if (typeof u[key] === 'object' && !Array.isArray(u[key]) && typeof draft[key] === 'object' && !Array.isArray(draft[key])) {
            u[key] = Object.assign({}, u[key], draft[key]);
          } else {
            u[key] = draft[key];
          }
        }
      }
      // 校验恢复后的推演与分节状态，清理暂时性浮层或非法值，兼容旧存档
      if (!D.DEMO_SCORES[u.walk.ds]) u.walk.ds = 'main';
      const wDs = D.DEMO_SCORES[u.walk.ds];
      const wMax = K.runBinary({ lo: 0, hi: wDs.q.length - 1, midPlus: 0, check: (m) => wDs.q[m] >= wDs.x, onTrue: 'r=mid', onFalse: 'l=mid+1' }).steps.length;
      if (!Number.isInteger(u.walk.step) || u.walk.step < 0) u.walk.step = 0;
      else if (u.walk.step > wMax) u.walk.step = wMax;
      if (!['ask', 'correct'].includes(u.walk.state)) { u.walk.state = 'ask'; u.walk.picked = null; }
      u.walk.twoElem = false;
      u.walk.counter = false;
      u.walk.dsMenuOpen = false;
      u.walk.solvedDs = u.walk.solvedDs && typeof u.walk.solvedDs === 'object' ? u.walk.solvedDs : {};
      if (u.sec1.picked !== null && (!Number.isInteger(u.sec1.picked) || u.sec1.picked < 0 || u.sec1.picked >= D.DEMO_SCORES.main.q.length)) u.sec1.picked = null;
      if (u.sec2.picked !== null && !['A', 'B', 'none'].includes(u.sec2.picked)) u.sec2.picked = null;
      if (!['if', 'else'].includes(u.sec4.activeBranch)) u.sec4.activeBranch = 'if';
      if (!['first', 'last'].includes(u.sec5.mode)) u.sec5.mode = 'first';
      if (!Number.isInteger(u.sec5.step) || u.sec5.step < 0) u.sec5.step = 0;
      if (![0, 1, 2].includes(u.sec5.bugPhase)) u.sec5.bugPhase = 0;
      if (!['loop', 'notFound'].includes(u.sec6.tab)) u.sec6.tab = 'loop';
      if (!Number.isInteger(u.sec7.halving) || u.sec7.halving < 0) u.sec7.halving = 0;
      else if (u.sec7.halving > 11) u.sec7.halving = 11;
      u.sec4.twoElem = false;
      u.sec6.twoElem = false;
    }
    if (draft?.ins && typeof draft.ins === 'object') {
      for (const k of ['cq', 'cx', 'guess']) if (k in draft.ins) u.ins[k] = draft.ins[k];
    }
    delete A.S.draft;
    return u;
  };
  let pending, edited = false;
  A.save = () => {
    clearTimeout(pending);
    edited = false;
    if (A.tour || A.S.persona !== 'me') return;
    const draft = Object.fromEntries(draftKeys.map(k => [k, A.U[k]]));
    // 持久化最少的必要状态，不保存暂时性高亮、浮层或下拉开关
    if (draft.walk) {
      const w = draft.walk;
      draft.walk = { ds: w.ds, step: w.step, picked: w.picked, state: w.state, foundEarly: !!w.foundEarly, soloMode: !!w.soloMode, solvedDs: w.solvedDs || {} };
    }
    if (draft.sec5) {
      const s5 = draft.sec5;
      draft.sec5 = { mode: s5.mode, x: s5.x, two: !!s5.two, plus: !!s5.plus, step: s5.step, bugPhase: s5.bugPhase || 0 };
    }
    draft.ins = { cq: A.U.ins.cq, cx: A.U.ins.cx, guess: A.U.ins.guess };
    try { localStorage.setItem(KEY, JSON.stringify({ ...A.S, draft })); }
    catch (e) { A.storageFailed = true; }
  };
  A.queueSave = () => {
    edited = true;
    clearTimeout(pending);
    pending = setTimeout(A.save, 300);
  };
  // 只补写尚未触发自动保存的输入，避免关闭旧页面时覆盖其他标签页。
  window.addEventListener('pagehide', () => { if (edited) A.save(); });

  const esc = A.esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = (d, w, sw) => `<svg width="${w || 18}" height="${w || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2.2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PATHS = {
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', no: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    half: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 0 0 15z" fill="currentColor"/>', skip: '<path d="M7 12h10"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    chev: '<path d="m9 5 7 7-7 7"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', chat: '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    play: '<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>', send: '<path d="M4 12l16-7-6 16-3-7z"/>',
    book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    flag: '<path d="M6 21V4M6 5h11l-2 4 2 4H6"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  };
  A.icon = (n, w, sw) => svg(PATHS[n], w, sw);

  /* 品牌标识：一枚缺角的印章，里面是 K 与对勾（知 Know + 证 Proof）；折角表示「凭证」 */
  /* 标识：鸢尾紫印章，白文「证」。言字旁化作香槟金对勾，右边「正」五画对应五维学习能力 */
  A.logo = (w) => `<svg class="logo" width="${w || 36}" height="${w || 36}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="kp-seal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c4485"/><stop offset="1" stop-color="#4e2455"/></linearGradient></defs><path d="M17 4h30a13 13 0 0 1 13 13v30a13 13 0 0 1-13 13H17A13 13 0 0 1 4 47V17A13 13 0 0 1 17 4z" fill="url(#kp-seal)"/><rect x="7.6" y="7.6" width="48.8" height="48.8" rx="10" fill="none" stroke="#fbf7fd" stroke-opacity=".36" stroke-width="1.3"/><g transform="translate(32 32.5) scale(.87) translate(-31.4 -31)" fill="none" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 13.5l4.2 3.4M28 16h23.5M39.8 16v31M39.8 31h10.2M31 31v16M25.5 47h28.5" stroke="#ffffff"/><path d="M8 32.5l6.2 13 8-18.5" stroke="#f3c969"/></g></svg>`;
  /* 小证在页头、课程提示和对话中使用同一张插画 */
  A.xz = (cls = '') => `<span class="xz ${cls}" aria-hidden="true"><img src="assets/xiaozheng.png" alt=""></span>`;
  A.MODES = {
    pro: ['主动介入', 'Proactive', '发现你连续出错或卡在关键边界时，主动弹出一步轻提示，不直接给答案', '系统触发 · 卡壳时搭把手'],
    amb: ['环境式辅助', 'Ambient', '贴在题目与代码下方的快捷追问芯片，随手点开就地解答、不打断思路', '就地触发 · 边看题边点问'],
    ond: ['主动请求', 'On-demand', '顶栏右侧「问小证」，随时侧边并排打开多轮追问，不遮挡画布', '学生触发 · 随时并排深聊'],
    ref: ['反思式介入', 'Reflective', '当你「很确定却答错」或「答对但没把握」时，生成复盘卡片校准认知', '任务后触发 · 拆解隐性误解'],
  };
  A.mode = (k) => `<span class="aim aim-${k}">${A.xz('sm')}<b>小证</b><i>${A.MODES[k][0]}</i></span>`;
  A.aiModesGrid = (opts = {}) => `<div class="ai-modes-grid${opts.compact ? ' is-compact' : ''}" role="list" aria-label="小证的四种陪伴介入方式">${Object.entries(A.MODES).map(([k, [title, en, text, when]]) => `
    <div class="ai-mode-card aim-card-${k}" role="listitem">
      <div class="ai-mode-top"><span class="aim aim-${k}"><i>${title}</i></span><span class="ai-mode-en">${en}</span></div>
      <div class="ai-mode-when">${when}</div>
      <p>${text}</p>
    </div>`).join('')}</div>`;
  /* 任务等级：五格，代替星星 */
  A.pips = (n) => `<span class="pips" role="img" aria-label="难度 ${n} / 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const MARK = { 1: ['ok', '正确'], 0.5: ['half', '部分正确'], 0: ['no', '错误'] };
  A.mark = (ok) => { const m = ok === null || ok === undefined ? ['skip', '未作答'] : MARK[ok];
    return `<span class="mark ${m[0]}" role="img" aria-label="${m[1]}" title="${m[1]}">${A.icon(m[0], 14, 2.8)}</span>`; };
  A.okWord = (ok) => (ok === null || ok === undefined ? '未作答' : MARK[ok][1]);
  const VD = { AC: ['ok', '通过'], WA: ['no', '答案错误'], TLE: ['clock', '超时'], RE: ['no', '运行错误'], CE: ['no', '编译错误'] };
  A.vd = (v) => `<span class="vd ${v}">${A.icon(VD[v][0], 13, 2.8)}${VD[v][1]}</span>`;
  A.CONF = { low: '不太确定', mid: '有些把握', high: '非常确定' };
  A.PHASE = { none: '尚未评估', pencil: '初步评估', ink: '已确认', seal: '已验证' };
  A.lv = (ds) => (ds.level ? `L${ds.level} ${D.LEVELS[ds.level]}` : '尚未评估');
  A.phaseTag = (ds) => (ds.level ? `<span class="tag ${{ pencil: '', ink: 'blue', seal: 'green' }[ds.phase]}">${A.PHASE[ds.phase]}</span>` : '');

  /* 等级条：斜线 = 初步评估，蓝色 = 已确认，绿色 = 已验证；始终配文字说明，不只依赖颜色 */
  A.meter = (ds) => `<span class="meter ph-${ds.level ? ds.phase : 'none'}" role="img" aria-label="${A.lv(ds)}${ds.level ? '，' + A.PHASE[ds.phase] : ''}">${[1, 2, 3, 4].map((i) => `<i class="${ds.level && i <= ds.level ? 'on' : ''}"></i>`).join('')}</span>`;
  /* 一屏五维学习状态速览条（Learning State Model 轻量化首屏露出） */
  A.dimStrip = (dg) => {
    const focusSet = new Set(dg.label?.focus || []);
    return `<div class="dim-strip" role="list" aria-label="五项能力当前状态">${D.DIMS.map((d) => {
      const ds = dg.dims[d.id];
      const weak = focusSet.has(d.id) || (ds.level && ds.level <= 2);
      const cls = ds.phase === 'seal' ? 'is-seal' : weak ? 'is-weak' : ds.level ? 'is-mid' : 'is-none';
      const st = ds.phase === 'seal' ? '已验证' : !ds.level ? '待测' : weak ? '待补强' : A.PHASE[ds.phase];
      return `<div class="ds-item ${cls}" role="listitem">
        <div class="ds-top"><span class="ds-name">${d.name}</span><span class="ds-lv">${ds.level ? 'L' + ds.level : '—'}</span></div>
        ${A.meter(ds)}
        <div class="ds-st">${st}</div>
      </div>`;
    }).join('')}</div>`;
  };
  A.evchips = (ids) => ids.map((id) => `<button class="evchip" data-act="ev" data-id="${id}" title="查看这条作答记录">${id}</button>`).join('');
  A.dimList = (dg, o) => `<ul class="dims${o && o.compact ? ' compact' : ''}">${D.DIMS.map((d) => { const ds = dg.dims[d.id]; const b = o && o.base ? o.base.dims[d.id] : null;
    return `<li><div class="dn"><b>${d.name}</b><span>${d.ask}</span></div><div class="dm">${A.meter(ds)}<span class="lvtxt">${A.lv(ds)}</span>${A.phaseTag(ds)}</div>
      <div class="de">${ds.ids.length ? `依据 ${A.evchips(ds.ids)}` : ''}${ds.scaffolded ? '<span>　辅导中完成的练习不计入</span>' : ''}${b && b.level && b.level !== ds.level ? `<span>　初步评估为 ${A.lv(b)}</span>` : ''}</div></li>`; }).join('')}</ul>`;
  A.legend3 = () => `<div class="legend3"><span><span class="meter ph-pencil"><i class="on"></i><i class="on"></i></span>初步评估：依据基础练习</span><span><span class="meter ph-ink"><i class="on"></i><i class="on"></i></span>已确认：经进阶练习确认</span><span><span class="meter ph-seal"><i class="on"></i><i class="on"></i></span>已验证：独立检测中完成</span></div>`;

  /* 五项能力雷达图：cur 为当前评估，base（可选）为对比用的初步评估。图旁始终配有列表，数值不只靠图形表达 */
  A.radar = (cur, base) => { const W = 340, H = 250, cx = 170, cy = 128, R = 82, n = D.DIMS.length;
    const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const pt = (i, v) => [cx + (R * v / 4) * Math.cos(ang(i)), cy + (R * v / 4) * Math.sin(ang(i))];
    const poly = (v) => D.DIMS.map((d, i) => pt(i, v(d)).map((x) => x.toFixed(1)).join(',')).join(' ');
    const lvl = (dg) => (d) => dg.dims[d.id].level || 0;
    const rings = [1, 2, 3, 4].map((k) => `<polygon points="${poly(() => k)}" class="rr${k === 3 ? ' key' : ''}"/>`).join('');
    const axes = D.DIMS.map((d, i) => { const p = pt(i, 4); return `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" class="axis"/>`; }).join('');
    const labels = D.DIMS.map((d, i) => { const c = Math.cos(ang(i)), s = Math.sin(ang(i)); const x = cx + (R + 12) * c, y = cy + (R + 12) * s + (s < -0.5 ? -14 : s > 0.5 ? 12 : 0);
      const anchor = Math.abs(c) < 0.2 ? 'middle' : c > 0 ? 'start' : 'end'; const ds = cur.dims[d.id];
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" class="rl">${d.name}</text><text x="${x.toFixed(1)}" y="${(y + 15).toFixed(1)}" text-anchor="${anchor}" class="rv">${ds.level ? 'L' + ds.level : '尚未评估'}</text>`; }).join('');
    const dots = D.DIMS.map((d, i) => { const ds = cur.dims[d.id]; if (!ds.level) return ''; const p = pt(i, ds.level);
      return `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5" class="rd"><title>${d.name}：${A.lv(ds)}（${A.PHASE[ds.phase]}）</title></circle>`; }).join('');
    return `<figure class="radar"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="五项能力评估雷达图">${rings}${axes}
      ${base ? `<polygon points="${poly(lvl(base))}" class="rb"/>` : ''}<polygon points="${poly(lvl(cur))}" class="rc"/>${dots}${labels}
      <text x="${cx + 4}" y="${(cy - R * 0.75 + 4).toFixed(1)}" class="rt">L3</text></svg>
      ${base ? '<figcaption><span><i class="lg-b"></i>初步评估</span><span><i class="lg-c"></i>当前评估</span></figcaption>' : ''}</figure>`; };

  /* 选择题 */
  A.mcq = (key, options, o) => { o = o || {}; const cur = o.value !== undefined ? o.value : A.U.pick[key];
    return `<div class="opts ${A.quiz.shape(options.map(op => op[1]))}" role="radiogroup">${options.map((op) => `<button class="opt${cur === op[0] ? ' on' : ''}" role="radio" aria-checked="${cur === op[0]}" data-act="pick" data-key="${key}" data-v="${op[0]}"${o.disabled ? ' disabled' : ''}><span class="k">${op[0]}</span><span>${o.html ? op[1] : esc(op[1])}</span></button>`).join('')}</div>`; };

  A.courseTitle = title => {
    if (A.tour) return `<h1>${title}</h1>`;
    const back = A.U.lessonTrail?.length ? '返回上一课' : A.U.atlas?.view === 'list' ? '返回目录' : '返回地图';
    return `<div class="course-title"><button class="course-back" data-act="courseBack">${A.icon('back',17)}${back}</button><h1>${title}</h1></div>`;
  };
  A.head = (id, title, sub) =>
    `<div class="page-h">${A.courseTitle(title)}${sub ? `<p class="sub">${sub}</p>` : ''}</div>`;
  A.qhead = (i, n, type, dims) => `<div class="qhead"><span class="qno">第 ${i} 题<small> / 共 ${n} 题</small></span><span class="tag blue">${type}</span>${dims ? `<span class="tag">${dims.map((x) => K.DIM_NAME[x]).join('、')}</span>` : ''}<span class="sp"></span><span class="qdots">${Array.from({ length: n }, (_, j) => `<i class="${j + 1 < i ? 'd' : j + 1 === i ? 'c' : ''}"></i>`).join('')}</span></div>`;
  A.toast = (msg) => { A.U.toast = msg; clearTimeout(A._tt); A._tt = setTimeout(() => { A.U.toast = null; A.render(); }, 3600); };
  A.profile = () => (A.S.profile = K.normalizeProfile(A.S.profile));
  A.isModalDrawer = () => !!A.U.drawer && A.U.drawer !== 'chat';
  A.guideSeen = (key) => {
    if (A.tour || A.S.persona !== 'me') return true;
    return !!(A.profile().guides && A.profile().guides[key]);
  };
  A.markGuide = (key) => {
    if (A.tour || A.S.persona !== 'me' || !key) return;
    const p = A.profile();
    p.guides = p.guides || {};
    p.guides[key] = true;
  };
  A.acts.guideDismiss = (d) => {
    A.markGuide(d.k || 'home');
    A.U.guideSpot = '';
  };
  A.acts.guideStep = (d) => {
    const spot = d.spot || '';
    A.U.guideSpot = A.U.guideSpot === spot ? '' : spot;
    if (spot === 'entry') {
      A.U.entryOpen = 'home';
      A.markGuide('entry');
    } else if (spot === 'map') {
      A.U.entryOpen = '';
      A._focus = '#map';
    } else if (spot === 'chat') {
      A.U.entryOpen = '';
      A.markGuide('chatPane');
      if (A.acts.chat) A.acts.chat();
    }
  };
  A.acts.guideReplay = (d) => {
    const p = A.profile();
    p.guides = {};
    A.U.guideSpot = '';
    A.U.drawer = null;
    if (d && d.scope === 'lesson' && A.S.stage === 'material') {
      A.onboard?.start('lesson', { force: true });
      return;
    }
    if (A.activeTopic() || A.S.stage !== 'home') A.go('home');
    A.onboard?.start('home', { force: true });
  };
  A.acts.topMore = () => { A.U.topMore = !A.U.topMore; };
  A.acts.lessonRail = () => { A.U.lessonRail = !A.U.lessonRail; };
  A.acts.chatSheetToggle = () => { A.U.chatCollapsed = !A.U.chatCollapsed; };
  A.acts.chatJumpMain = () => {
    A.U.chatCollapsed = true;
    const target = document.querySelector('#main .walk-stage, #main .viz, #main .lesson, #main');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  A.setEntry = (topicId, entryId) => {
    if (!topicId || !['first', 'code', 'boundary', 'practice'].includes(entryId)) return false;
    A.profile().entry[topicId] = entryId;
    A.markGuide('entry');
    return true;
  };
  A.acts.setStudyMode = (d) => {
    if (!['demo', 'try'].includes(d.v)) return false;
    A.profile().studyMode = d.v;
    if (A.U.walk) A.U.walk.soloMode = false;
    A.markGuide('walkMode');
    if (d.v === 'demo') A.markGuide('walk');
    if (d.v === 'demo' && A.U.pro.walkDup === 'show') delete A.U.pro.walkDup;
  };
  A.acts.setRemindMode = (d) => {
    if (!['proactive', 'stuck', 'manual'].includes(d.v)) return false;
    A.profile().remindMode = d.v;
    A.markGuide('remind');
    A.cancelRemindTimer?.();
    if (d.v !== 'proactive') {
      A.clearDelayPrompt?.();
      delete A.U.pro.walkDup;
    }
    if (d.v === 'manual') {
      for (const k of Object.keys(A.U.pro)) {
        if (A.U.pro[k] === 'show') delete A.U.pro[k];
      }
    }
  };
  A.acts.resetPrefs = () => {
    const prevSurvey = A.profile().survey;
    A.S.profile = K.defaultProfile();
    if (prevSurvey) A.S.profile.survey = prevSurvey;
    A.cancelRemindTimer?.();
    A.clearDelayPrompt?.();
    delete A.U.pro.walkDup;
    A.U.guideSpot = '';
    A.toast('已重置学习偏好，已做题目、进度和本地调研已保留');
  };
  A.acts.resetAll = () => {
    A.cancelRemindTimer?.();
    A.clearDelayPrompt?.();
    A.onboard?.closeSilent?.();
    try { localStorage.removeItem(KEY); } catch (e) { /* 本地存储不可用时忽略 */ }
    const next = K.newSession('me');
    next.profile = K.normalizeProfile({ ...K.defaultProfile(), guides: { homeTour: true, lessonTour: true } });
    A.S = next;
    A.U = A.freshU();
    A._top = true;
    A.toast('已清空学习记录，回到全新起点');
  };
  A.acts.reviewLesson = (d) => {
    const sec = Number(d.sec);
    if (!Number.isInteger(sec) || sec < 0 || sec > 7) return false;
    const S = A.S, U = A.U;
    if (S.stage === 'verify' && (!S.verify.status || U.redo)) {
      A.toast('独立检测期间暂不支持回看讲解获取提示');
      return false;
    }
    const fromLabel = d.fromLabel || ({ state: '返回练习结果', deep: '返回原题', support: '返回原题', path: '返回学习路径', report: '返回学习报告', home: '返回首页' }[S.stage] || '返回原页面');
    const srcEl = document.querySelector('textarea[data-src]');
    const srcCaret = srcEl ? { key: srcEl.dataset.src, s: srcEl.selectionStart, e: srcEl.selectionEnd } : null;
    const keepReturn = {
      stage: S.stage,
      label: fromLabel,
      deepRes: U.deepRes,
      pathTask: U.pathTask,
      resumeAt: S.resumeAt,
      prevLessonIndex: S.lessonIndex,
      scrollY: window.scrollY,
      srcCaret,
    };
    S.lessonIndex = sec;
    if (d.preset === 'twoElem') {
      U.sec5 = { mode: 'last', x: 60, two: true, plus: false, step: 0, bugPhase: 1, fixedNote: false };
    } else if (d.preset === 'notFound') {
      U.sec6 = { tab: 'notFound', fixPick: '', existPick: '', ran: false, wrongStreak: 0, twoElem: false };
    } else if (sec === 4 && !d.preset) {
      U.sec5 = { mode: 'first', x: 60, two: false, plus: true, step: 0, bugPhase: 0, fixedNote: false };
    } else if (sec === 2 && (d.preset === 'main' || !d.preset)) {
      U.walk = Object.assign({}, U.walk, { ds: 'main', step: 0, picked: null, state: 'ask', explain: false, counter: false, twoElem: false, foundEarly: false, soloMode: false, wrongStreak: 0 });
    }
    A.go('material', { keepReturn });
  };
  A.acts.returnOrigin = () => {
    const ret = A.U.returnTo;
    if (!ret) return false;
    A.U.returnTo = null;
    const { stage, deepRes, pathTask, resumeAt, prevLessonIndex, scrollY, srcCaret } = ret;
    A.go(stage);
    if (stage === 'home') {
      if (resumeAt !== undefined) A.S.resumeAt = resumeAt;
      else delete A.S.resumeAt;
      if (prevLessonIndex !== undefined) A.S.lessonIndex = prevLessonIndex;
    } else if (resumeAt !== undefined) {
      A.S.resumeAt = resumeAt;
    }
    if (stage === 'deep' && deepRes) A.U.deepRes = deepRes;
    if (stage === 'path' && pathTask) A.U.pathTask = pathTask;
    if (srcCaret) A._restoreCaret = srcCaret;
    if (typeof scrollY === 'number' && scrollY > 0) {
      A._top = false;
      requestAnimationFrame(() => window.scrollTo({ top: scrollY, behavior: 'instant' }));
    }
  };

  A.go = (stage, opts) => {
    const S = A.S, U = A.U;
    A.cancelRemindTimer?.();
    const prevReturn = U.returnTo;
    if (stage === 'home') {
      if (U.topicId || S.stage !== 'home') A.restoreMap(U.topicId || 'bsearch');
      U.lessonTrail = [];
    }
    U.topicId = null;
    if (stage !== 'home') delete S.lastTopic;
    if (stage === 'home' && S.stage !== 'home') {
      // 从回看讲解返回首页时，优先保留回看前所处的真实阶段，其次保留原本续学位置
      const kept = prevReturn ? (prevReturn.stage !== 'home' ? prevReturn.stage : prevReturn.resumeAt) : S.stage;
      if (kept !== undefined) S.resumeAt = kept;
      else delete S.resumeAt;
      if (prevReturn && prevReturn.stage === 'home' && prevReturn.prevLessonIndex !== undefined) {
        S.lessonIndex = prevReturn.prevLessonIndex;
      }
    }
    const last = S.stage === 'home' ? S.resumeAt : S.stage;
    if (stage !== 'home' && stage !== last && !(opts && opts.keepReturn)) {
      U.pathTask = null; U.starRes = null; U.deepRes = null;
    }
    K.go(S, stage);
    if (U.drawer !== 'chat' || stage === 'verify') U.drawer = null;
    U.entryOpen = ''; U.topMore = false; U.tourMenu = false; U.walkFocus = false; U.guideSpot = ''; U.switching = false; U.stamp = false; U.toast = null;
    U.amb = {}; U.pro = {}; U.proAi = {};
    U.returnTo = opts && opts.keepReturn ? opts.keepReturn : null;
    A._top = true;
  };
  A.fmtTime = (t) => { const d = new Date(t); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())}`; };
  A.who = () => { const p = D.PERSONAS[A.S.persona]; return p.id === 'me' ? null : p; };
  // 真实大模型语义评分与诊断解读接口（仅在 http/https 且真实学生模式下启用，离线或异常自动回退确定性规则）
  A.evalApi = async (payload) => {
    if (!A.S || A.S.persona !== 'me' || A.tour) return null;
    if (!/^https?:$/.test(window.location?.protocol || '') || typeof window.fetch !== 'function') return null;
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
    try {
      const r = await window.fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'error',
        signal: ctrl?.signal,
        body: JSON.stringify(payload),
      });
      if (!r.ok) return null;
      return await r.json();
    } catch { return null; }
    finally { if (timer) clearTimeout(timer); }
  };
  // 液态玻璃高光：记录鼠标在按钮或卡片内的位置，css/material.css 据此绘制跟随光标的反光。
  const glassSel = '.btn, .tbtn, .opt, .atlas-course, .atlas-guide, .atlas-help, .atlas-expand, .atlas-switch button, .seg button';
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest && e.target.closest(glassSel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
})();
