/* 知证 KnowProof · AI 教学演示（90 秒教学体验 + 75 秒学习诊断）
 * 两种演示共用同一播放控制器（暂停冻结、切后台暂停、重播重置、退出完整恢复），
 * 全部推演数据由 engine.js 实时计算，不触碰真实学生数据、草稿、偏好或模型接口。 */
(function () {
  const A = window.A, K = A.K, esc = A.esc;

  /* =====================================================================
   * 一、90 秒教学演示（7 幕 · 19 拍，总计 90,000 ms）
   * ===================================================================== */
  const MAIN_Q = [42, 55, 60, 60, 60, 75, 82, 91];
  const SOLO_Q = [35, 42, 48, 51, 58, 64, 83];
  const LOOP_Q = [60, 75];
  const MAIN_RUN = K.runBinary({ lo: 0, hi: MAIN_Q.length - 1, midPlus: 0, check: (m) => MAIN_Q[m] >= 60, onTrue: 'r=mid', onFalse: 'l=mid+1' });
  const SOLO_RUN = K.runBinary({ lo: 0, hi: SOLO_Q.length - 1, midPlus: 0, check: (m) => SOLO_Q[m] >= 60, onTrue: 'r=mid', onFalse: 'l=mid+1' });
  const BUG_RUN = K.runBinary({ lo: 0, hi: 1, midPlus: 0, check: (m) => LOOP_Q[m] <= 60, onTrue: 'l=mid', onFalse: 'r=mid-1' });
  const FIX_RUN = K.runBinary({ lo: 0, hi: 1, midPlus: 1, check: (m) => LOOP_Q[m] <= 60, onTrue: 'l=mid', onFalse: 'r=mid-1' });

  const TEACH_ACTS = [
    {
      act: 1, title: '第一幕 · 先把问题交给观众',
      beats: [
        { ms: 4000, kind: 'problem', spot: { sel: 'mark.td-em', pad: 6, tone: 'mid', label: '核心要求' }, say: '查到一个 60 ms 报错版本，就能确定它是首个 Bug 吗？' },
        { ms: 5000, kind: 'introArray', l: 0, r: 7, spot: { sel: '.td-array-wrap', pad: 8, tone: 'brand', label: '初始区间 [0, 7]' }, say: '我们从中间版本测起。' },
      ],
    },
    {
      act: 2, title: '第二幕 · 先预测，再让错误发生',
      beats: [
        { ms: 1600, kind: 'mainCalc', l: 0, r: 7, mid: MAIN_RUN.steps[0].mid, showCalc: true, spot: { sel: '.td-calc', pad: 6, tone: 'mid', label: '先算中点' }, say: '中点在版本 v3，耗时正好 60 ms（报错）。' },
        { ms: 2400, kind: 'mainMid', l: 0, r: 7, mid: MAIN_RUN.steps[0].mid, showCalc: true, anim: 'mid-land', spot: { sel: '.cell[data-ci="3"]', pad: 8, tone: 'mid', label: '重点 · mid = 3' }, say: '中点在版本 v3，耗时正好 60 ms（报错）。' },
        { ms: 4000, kind: 'mainPause', l: 0, r: 7, mid: MAIN_RUN.steps[0].mid, askStop: true, spot: { sel: '.cell[data-ci="3"]', pad: 8, tone: 'mid', label: '停顿思考 · 可以停吗？' }, say: '先自己想一想：可以停了吗？' },
        { ms: 5000, kind: 'mainWrong', l: 0, r: 7, mid: MAIN_RUN.steps[0].mid, pick: '已经找到', earlier: 2, anim: 'arc-draw', spot: { sel: '.cell[data-ci="2"], .cell[data-ci="3"]', pad: 9, tone: 'warn', label: '更早的 v2 已报错' }, say: '更早的版本 v2 也已经 60 ms 报错了。' },
      ],
    },
    {
      act: 3, title: '第三幕 · 为什么要保留中点',
      beats: [
        { ms: 5000, kind: 'dropRight', l: 0, r: 7, mid: 3, dimRight: true, spot: { sel: '.cell[data-ci="4"], .cell[data-ci="7"]', pad: 8, tone: 'warn', label: '右侧全部排除' }, say: '后面的提交都晚于 v3，可以先排除。' },
        { ms: 5000, kind: 'contrast58', l: 0, r: 7, mid: 3, anim: 'contrast-pop', spot: { sel: '.cell[data-ci="2"], .cell[data-ci="3"]', pad: 9, tone: 'warn', label: '改 58 后 · 中点 3 被丢掉' }, say: '如果 v2 正常（58 ms），丢掉中点就会漏掉答案。' },
        { ms: 2200, kind: 'keepLeftCode', l: 0, r: 7, mid: 3, codeLine: 'r = mid', pick: '保留左侧含中点', spot: { sel: '.td-code-pill', pad: 7, tone: 'ok', label: '右端收至中点' }, say: '中点还有可能是首个故障版本，所以保留它。' },
        { ms: 2800, kind: 'keepLeftMid', l: 0, r: 3, prevR: 7, mid: 3, codeLine: 'r = mid', pick: '保留左侧含中点', spot: { sel: '.cell[data-ci="0"], .cell[data-ci="3"], .range-track', pad: 8, tone: 'ok', label: '收窄至 [0, 3] 含中点' }, say: '中点还有可能是首个故障版本，所以保留它。' },
      ],
    },
    {
      act: 4, title: '第四幕 · 逐步撤掉提示',
      beats: [
        { ms: 4000, kind: 'round2Ask', l: 0, r: 3, mid: MAIN_RUN.steps[1].mid, compare55: true, anim: 'mid-land', spot: { sel: '.cell[data-ci="1"]', pad: 8, tone: 'mid', label: '第 2 轮 · mid = 1 (55ms)' }, say: 'v1 耗时 55 ms（正常）。现在能排除谁？' },
        { ms: 5000, kind: 'round2Shrink', l: 2, r: 3, prevL: 0, mid: 1, codeLine: 'l = mid + 1', pick: '保留右侧', spot: { sel: '.cell[data-ci="2"], .cell[data-ci="3"], .range-track', pad: 8, tone: 'ok', label: 'l = mid + 1 → [2, 3]' }, say: '更早的版本也都正常，连中点一起排除。' },
        { ms: 5000, kind: 'round3Done', l: 2, r: 2, mid: MAIN_RUN.steps[2].mid, pick: '保留左侧含中点', doneIdx: MAIN_RUN.l, proofIdx: 1, spot: { sel: '.cell[data-ci="1"], .cell[data-ci="2"]', pad: 9, tone: 'ok', label: '分界核对 · 55 | 60' }, say: '版本 v2，第一个引入 Bug 的提交。' },
      ],
    },
    {
      act: 5, title: '第五幕 · 换数据独立推演',
      beats: [
        { ms: 4000, kind: 'soloAsk', step: 0, anim: 'mid-land', spot: { sel: '.cell[data-ci="3"]', pad: 8, tone: 'mid', label: '新记录 · mid = 3 (51ms)' }, say: '换一组提交记录。还会先保留左边吗？' },
        { ms: 2000, kind: 'soloRun', step: 1, choice: '保留右侧', anim: 'mid-land', spot: { sel: '.cell[data-ci="5"]', pad: 8, tone: 'mid', label: 'mid 移到 5 (64ms)' }, say: '观察中点与区间如何一步步收紧。' },
        { ms: 2000, kind: 'soloRun', step: 2, choice: '保留左侧含中点', anim: 'mid-land', spot: { sel: '.cell[data-ci="4"]', pad: 8, tone: 'mid', label: 'mid 移到 4 (58ms)' }, say: '观察中点与区间如何一步步收紧。' },
        { ms: 2000, kind: 'soloRun', step: 3, choice: '保留右侧', spot: { sel: '.cell[data-ci="5"]', pad: 8, tone: 'ok', label: '收紧至 [5, 5]' }, say: '观察中点与区间如何一步步收紧。' },
        { ms: 3000, kind: 'soloDone', spot: { sel: '.cell[data-ci="4"], .cell[data-ci="5"]', pad: 9, tone: 'ok', label: '无 60 也能找分界' }, say: '首个报错版本是 v5（64 ms）。数据里没有刚好 60，也能精准定位。' },
      ],
    },
    {
      act: 6, title: '第六幕 · 让死循环发生，再修复',
      beats: [
        { ms: 4000, kind: 'loopIntro', spot: { sel: '.td-loop-code .cl.hi', pad: 5, tone: 'brand', label: '左端更新 · l = mid' }, say: '现在找另一侧的边界。左端点也能直接取中点吗？' },
        { ms: 4000, kind: 'loopStep1', anim: 'mid-land', spot: { sel: '.cell[data-ci="0"]', pad: 9, tone: 'warn', label: 'l 与 mid 重合在 0' }, say: '第一轮结束，范围缩小了吗？' },
        { ms: 4000, kind: 'loopStep2', spot: { sel: '.td-loop-log .is-stuck', pad: 6, tone: 'warn', label: '区间没变 · 死循环' }, say: '下一轮还会回到这里。' },
        { ms: 1800, kind: 'loopFixCode', spot: { sel: 'mark.td-plus1', pad: 7, tone: 'ok', label: '关键改动 · 加 +1' }, say: '这次向上取整，先检查右边的 75。' },
        { ms: 2200, kind: 'loopFixPlus', anim: 'mid-land', spot: { sel: '.cell[data-ci="1"]', pad: 9, tone: 'ok', label: 'mid 右移到 1 (75ms)' }, say: '这次向上取整，先检查右边的 75。' },
        { ms: 3000, kind: 'loopFixDone', spot: { sel: '.cell[data-ci="0"]', pad: 9, tone: 'ok', label: '成功缩成 [0, 0]' }, say: '这次范围缩小了，答案是下标 0。' },
      ],
    },
    {
      act: 7, title: '第七幕 · 学习成果与下一步',
      beats: [
        { ms: 4000, kind: 'takeaways', say: '两条规律，覆盖所有整数二分边界。' },
        { ms: 3000, kind: 'summary', say: '模拟学生已完成一次独立推演。' },
      ],
    },
  ];

  /* =====================================================================
   * 二、75 秒学习诊断演示（赵一鸣 15 幕，保留原流程并修正视觉与揭晓同步）
   * ===================================================================== */
  const DIAG_SCENES = [
    { stage: 'rapid', when: (s) => s.rapid.ans.q3?.conf, focus: '.conf', label: '高把握错题', tone: 'warn', seconds: 5,
      text: '赵一鸣认为少写一个 +1 也没关系，并且选了「非常确定」。' },
    { stage: 'state', focus: '.review-card, .result .r-detail', label: '暴露关键矛盾', tone: 'warn', seconds: 4,
      text: '五题答对四题，偏偏最有把握的第 3 题答错了——问题出在边界不缩小。' },
    { stage: 'state', when: (s) => s.reflect?.answer != null, focus: '.refl', label: '学生反思', tone: 'brand', seconds: 4,
      text: '小证请他回想作答依据，他说自己是凭印象选的。' },
    { stage: 'deep', when: (s, u) => u.counter.tries.length, focus: '.tries', label: '死循环两轮对照', tone: 'warn', seconds: 8, stuckHighlight: true,
      beats: [
        { ms: 2000, text: '先看第一轮：q = [1, 2]、x = 1，向下取整得到 mid = 0。' },
        { ms: 2000, text: '第二轮区间仍是 [0, 1]！先想一想：哪一端没有移动？' },
        { ms: 2000, text: '看代码与指针：mid 和 l 重合在 0，执行 l = mid 原地踏步。' },
        { ms: 2000, text: '缺的正是 +1：只有向上取整才能让两数区间继续缩小。' },
      ] },
    { stage: 'deep', when: (s, u) => s.deep.done && !u.deepRes, focus: '.dims', label: '能力评估更新', tone: 'brand', seconds: 4,
      text: '进阶练习确认了推理误解，代码实现也同步从 L3 调到 L2。' },
    { stage: 'support', focus: '.propose', label: '针对辅导建议', tone: 'brand', seconds: 4,
      text: '针对这一卡点，小证建议用两个数再推演一次，学生可接受、换方式或跳过。' },
    { stage: 'support', when: (s, u) => u.pro.sup === 'show', focus: '.pro', label: '连错两次 · 主动介入', tone: 'mid', seconds: 5,
      text: '接受辅导后连续两次答错，小证才主动询问是否升级提示。' },
    { stage: 'support', when: (s) => s.support.cur?.level === 2, focus: '.hintlist li.new', label: 'L2 局部示例', tone: 'mid', seconds: 6, stuckHighlight: true,
      text: '这一次小证只给到 L2 局部示例：用两个数对照连续两轮 [0, 1]，不直接给答案。' },
    { stage: 'support', when: (s) => s.support.cur?.finished, focus: '.info', label: '有提示不算掌握', tone: 'ok', seconds: 4,
      text: '看懂例子后他做对了。但有提示不算掌握，撤去帮助后仍需独立验证。' },
    { stage: 'verify', when: (s, u) => u.code.vcode, focus: '.rules', label: '无提示独立检测', tone: 'brand', seconds: 4,
      text: '撤除全部提示，换四道新题独立作答。' },
    { stage: 'verify', when: (s) => s.verify.status, focus: '.vres', label: '四项核心通过验证', tone: 'ok', seconds: 5,
      text: '无提示四题全对，四项核心能力通过验证。换个条件还能做对吗？' },
    { stage: 'path', focus: '.rec', label: '推荐四星迁移任务', tone: 'brand', seconds: 5,
      text: '迁移能力尚未验证，规则推荐一道四星迁移任务。' },
    { stage: 'path', when: (s, u) => u.pathTask === 4, focus: '.stem', label: '旋转数组新条件', tone: 'mid', seconds: 4,
      text: '旋转数组不再整体有序，需要独立找到新的分界条件。' },
    { stage: 'path', when: (s) => s.star4.status, focus: '.rec', label: '已验证四项完整保留', tone: 'ok', seconds: 6,
      text: '四星迁移未通过：接下来只补迁移，已验证的四项能力完整保留。' },
    { stage: 'report', focus: '.report-next-focus, .vres .actions', label: '明确下一步行动', tone: 'ok', seconds: 7,
      text: '最终报告保留四项已验证能力，只明确给出下一步该练什么。' },
  ];

  A.tour = null;
  const now = () => window.performance?.now() ?? Date.now();

  /* 供 90 秒教学演示渲染：小证贴近画面解说 + 真实数组/代码分步聚焦 */
  const xzBubble = (text, tone = '') => `<div class="td-caption${tone ? ' ' + tone : ''}" role="status">
    ${A.xz('sm')}
    <div class="td-cap-body"><span class="td-cap-who">小证</span><p>${text}</p></div>
  </div>`;

  const renderCells = (arr, opts = {}) => {
    const { l = -1, r = -1, mid = -1, outFn, warnIdx = -1, hitIdx = -1, proofIdx = -1, dimIdx = [], changedIdx = -1, prevMid = -1, linkPair = null, anim = '' } = opts;
    const cols = arr.length;
    const cellsHtml = arr.map((val, i) => {
      const isOut = outFn ? outFn(i) : (l >= 0 && r >= 0 && (i < l || i > r));
      const isDim = dimIdx.includes(i);
      const isMid = i === mid;
      const isWarn = i === warnIdx;
      const isHit = i === hitIdx;
      const isProof = i === proofIdx;
      const isChanged = i === changedIdx;
      const isPrevMid = i === prevMid && i !== mid;
      const lr = [i === l ? 'l' : '', i === r ? 'r' : ''].filter(Boolean).join('·');
      const ptrs = [];
      if (isWarn && opts.warnLabel) ptrs.push(`<span class="ptr ptr-warn">${opts.warnLabel}</span>`);
      else if (isProof && opts.proofLabel) ptrs.push(`<span class="ptr ptr-lr">${opts.proofLabel}</span>`);
      else if (isHit && opts.hitLabel) ptrs.push(`<span class="ptr ptr-ok">${opts.hitLabel}</span>`);
      else {
        if (lr) ptrs.push(`<span class="ptr ptr-lr${opts.pulseL && i === l ? ' ptr-tap' : ''}">${lr}</span>`);
        if (isMid) ptrs.push(`<span class="ptr ptr-mid${opts.coincide && i === l ? ' ptr-coincide' : ''}">mid</span>`);
        if (isPrevMid) ptrs.push('<span class="ptr ptr-ghost">上轮mid</span>');
      }
      const animCls = isMid && anim === 'mid-land' ? ' td-mid-land'
        : isChanged && anim === 'contrast-pop' ? ' td-flip-pop'
        : isWarn && anim === 'contrast-pop' ? ' td-warn-shake' : '';
      return `<div class="cell${isOut || isDim ? ' out' : ''}${isMid ? ' mid' : ''}${isWarn ? ' warn-cell' : ''}${isHit ? ' hit-cell' : ''}${isProof ? ' adj-proof' : ''}${isChanged ? ' td-changed' : ''}${animCls}" data-ci="${i}">
        <div class="p">${ptrs.join('')}</div>
        <div class="v">${val}</div>
        <div class="i">${i}</div>
      </div>`;
    }).join('');

    let arcHtml = '';
    if (linkPair) {
      const [a, b] = linkPair;
      const x1 = ((a + 0.5) / cols) * 100;
      const x2 = ((b + 0.5) / cols) * 100;
      const xm = (x1 + x2) / 2;
      arcHtml = `<svg class="td-link-arc${anim === 'arc-draw' ? ' is-draw' : ''}" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="100" d="M ${x2} 20 Q ${xm} 2 ${x1} 20" fill="none" stroke="var(--seal)" stroke-width="1.35" stroke-dasharray="3.2 2"/>
      </svg>`;
    }
    const track = l >= 0 && r >= 0
      ? `<div class="range-track" aria-hidden="true"><span class="range-bar" data-l="${l}" data-r="${r}" data-n="${cols}" style="--l:${l};--r:${r};--n:${cols}"></span></div>` : '';
    return `<div class="td-array-wrap">${arcHtml}<div class="cells fit-grid" style="--n:${cols}">${cellsHtml}</div>${track}</div>`;
  };

  function renderTeachStage(t) {
    const act = TEACH_ACTS[t.index];
    const b = act.beats[t.beat || 0];
    const simBadge = '<span class="td-sim-badge">模拟学生</span>';
    const actIn = (t.beat || 0) === 0 ? ' is-act-in' : '';
    let body = '';

    if (b.kind === 'problem') {
      body = `<div class="td-hero-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag blue">超时阈值 60 ms</span></div>
        <h1 class="td-big-q">按提交顺序排查耗时，定位<mark class="td-em">第一个</mark>引入 Bug 的代码版本</h1>
      </div>`;
    } else if (b.kind === 'introArray') {
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag">目标：第一个 ≥ 60 ms</span><span class="mono small faint">区间 [0, 7]</span></div>
        ${renderCells(MAIN_Q, { l: 0, r: 7 })}
      </div>`;
    } else if (b.kind === 'mainCalc' || b.kind === 'mainMid' || b.kind === 'mainPause' || b.kind === 'mainWrong') {
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag">第 1 轮 · 区间 [0, 7]</span>
          ${b.showCalc ? '<span class="td-calc mono">mid = (0 + 7) &gt;&gt; 1 = <b>3</b></span>' : '<span class="mono small">mid = 3 → <b>60 ms</b></span>'}
        </div>
        ${renderCells(MAIN_Q, {
          l: 0, r: 7, mid: b.kind === 'mainCalc' ? -1 : 3,
          warnIdx: b.earlier ?? -1, warnLabel: b.earlier != null ? '更早报错' : '',
          linkPair: b.earlier != null ? [2, 3] : null,
          anim: b.anim || '',
        })}
        ${b.askStop ? '<div class="td-ask-pill">可以停了吗？</div>' : ''}
        ${b.pick ? `<div class="td-choice-row"><span class="td-sim-pick">模拟学生选择：<b>${b.pick}</b></span><span class="tag red">v2 也是 60 ms</span></div>` : ''}
      </div>`;
    } else if (b.kind === 'dropRight') {
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag">分析右侧</span><span class="mono small">mid = 3（60 ms）</span></div>
        ${renderCells(MAIN_Q, { l: 0, r: 7, mid: 3, dimIdx: [4, 5, 6, 7] })}
        <div class="td-note-line">v4～v7 均晚于 v3 提交，不可能更早引入 Bug → <b>右侧可排除</b></div>
      </div>`;
    } else if (b.kind === 'contrast58') {
      const ce = [42, 55, 58, 60, 60, 75, 82, 91];
      body = `<div class="td-stage-card td-is-contrast${actIn}">
        <div class="td-meta-row"><span class="tag red">对照例</span><span class="small muted">仅把 v2 从 60 改为 58 ms（演完恢复原数据）</span></div>
        ${renderCells(ce, { l: 0, r: 2, outFn: (i) => i > 2, warnIdx: 3, warnLabel: '被丢掉!', changedIdx: 2, anim: b.anim || '' })}
        <div class="td-note-line warn">若排除中点只留 <code>[0, 2]</code>，唯一的首个报错版本（v3）就丢了！</div>
      </div>`;
    } else if (b.kind === 'keepLeftCode' || b.kind === 'keepLeftMid') {
      const shrunk = b.kind === 'keepLeftMid';
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="td-sim-pick ok">改选：<b>${b.pick}</b></span><span class="mono small">${shrunk ? '区间 [0, 7] → <b>[0, 3]</b>' : '准备执行 r = mid'}</span></div>
        ${renderCells(MAIN_Q, { l: 0, r: shrunk ? 3 : 7, mid: 3 })}
        <div class="td-code-strip"><span class="td-code-pill ok">if (q[mid] &gt;= 60) <b>r = mid</b>;</span><span class="mono small">r：7 → 3</span></div>
      </div>`;
    } else if (b.kind === 'round2Ask') {
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag">第 2 轮 · 区间 [0, 3]</span><span class="td-cmp-pill">q[1] = <b>55 ms</b> &nbsp;vs&nbsp; 阈值 <b>60 ms</b></span></div>
        ${renderCells(MAIN_Q, { l: 0, r: 3, mid: 1, anim: b.anim || '' })}
        <div class="td-ask-pill">v1 耗时 55 ms（正常），现在能排除谁？</div>
      </div>`;
    } else if (b.kind === 'round2Shrink') {
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="td-sim-pick ok">选择：<b>${b.pick}</b></span><span class="mono small">区间 [0, 3] → <b>[2, 3]</b></span></div>
        ${renderCells(MAIN_Q, { l: 2, r: 3 })}
        <div class="td-code-strip"><span class="td-code-pill ok">else <b>l = mid + 1</b>;</span><span class="mono small">l：0 → 2（连同 v0、v1 排除）</span></div>
      </div>`;
    } else if (b.kind === 'round3Done') {
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="td-sim-pick ok">自行选择：<b>${b.pick}</b></span><span class="mono small">区间 [2, 3] → <b>[2, 2]</b></span></div>
        ${renderCells(MAIN_Q, { l: 2, r: 2, outFn: (i) => i !== 1 && i !== 2, hitIdx: 2, hitLabel: 'l·r 答案', proofIdx: 1, proofLabel: '55<60' })}
        <div class="td-note-line ok"><b>版本 v2，首个报错提交（60 ms）</b> · 前一版 v1 为 55 ms，分界核对成立</div>
      </div>`;
    } else if (b.kind === 'soloAsk' || b.kind === 'soloRun' || b.kind === 'soloDone') {
      const steps = SOLO_RUN.steps; // [0,6] mid=3(51)->[4,6], [4,6] mid=5(64)->[4,5], [4,5] mid=4(58)->[5,5]
      let l = 0, r = 6, mid = 3, trail = ['[0, 6]'];
      if (b.kind === 'soloRun') {
        if (b.step === 1) { l = 4; r = 6; mid = steps[1].mid; trail = ['[0, 6]', '[4, 6]']; }
        else if (b.step === 2) { l = 4; r = 5; mid = steps[2].mid; trail = ['[0, 6]', '[4, 6]', '[4, 5]']; }
        else { l = 5; r = 5; mid = -1; trail = ['[0, 6]', '[4, 6]', '[4, 5]', '[5, 5]']; }
      } else if (b.kind === 'soloDone') {
        l = 5; r = 5; mid = -1; trail = ['[0, 6]', '[4, 6]', '[4, 5]', '[5, 5]'];
      }
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag blue">新记录 · 无方向提示</span><span class="mono small">目标：第一个 ≥ 60 ms</span></div>
        <div class="td-trail mono">${trail.map((x, idx) => `<span class="${idx === trail.length - 1 ? 'cur' : ''}">${x}</span>`).join('<i>→</i>')}</div>
        ${b.kind === 'soloDone'
          ? renderCells(SOLO_Q, { l: 5, r: 5, outFn: (i) => i !== 4 && i !== 5, hitIdx: 5, hitLabel: '故障分界', proofIdx: 4, proofLabel: '58<60' })
          : renderCells(SOLO_Q, { l, r, mid, anim: b.anim || '' })}
        ${b.kind === 'soloAsk' ? '<div class="td-ask-pill">mid = 3（51 ms 正常） · 还会先保留左边吗？</div>' : ''}
        ${b.choice ? `<div class="td-choice-row"><span class="td-sim-pick ok">模拟学生：<b>${b.choice}</b></span><span class="mono small faint">中点序列：3 → 5 → 4</span></div>` : ''}
        ${b.kind === 'soloDone' ? '<div class="td-note-line ok"><b>58 &lt; 60 ｜ 64 ≥ 60</b> · 版本 v5 为第一个引入 Bug 的提交</div>' : ''}
      </div>`;
    } else if (b.kind === 'loopIntro' || b.kind === 'loopStep1' || b.kind === 'loopStep2' || b.kind === 'loopFixCode' || b.kind === 'loopFixPlus' || b.kind === 'loopFixDone') {
      const isFix = b.kind === 'loopFixCode' || b.kind === 'loopFixPlus' || b.kind === 'loopFixDone';
      const l = 0, r = b.kind === 'loopFixDone' ? 0 : 1;
      const mid = b.kind === 'loopIntro' ? -1 : b.kind === 'loopFixPlus' ? 1 : b.kind === 'loopFixDone' ? -1 : 0;
      const codeHtml = isFix
        ? `<pre class="code td-mini-code"><span class="cl ${b.kind === 'loopFixCode' || b.kind === 'loopFixPlus' ? 'hi-ok' : ''}"><i>1</i>int mid = l + r <mark class="td-plus1${b.kind === 'loopFixCode' ? ' is-pop' : ''}">+ 1</mark> &gt;&gt; 1;</span><span class="cl"><i>2</i>if (q[mid] &lt;= 60) l = mid;</span><span class="cl ${b.kind === 'loopFixDone' ? 'hi-ok' : ''}"><i>3</i>else r = mid - 1;</span></pre>`
        : `<pre class="code td-mini-code"><span class="cl ${b.kind === 'loopStep1' || b.kind === 'loopStep2' ? 'hi-warn' : ''}"><i>1</i>int mid = l + r &gt;&gt; 1;</span><span class="cl ${b.kind !== 'loopIntro' ? 'hi-warn' : 'hi'}"><i>2</i>if (q[mid] &lt;= 60) l = mid;</span><span class="cl"><i>3</i>else r = mid - 1;</span></pre>`;
      const bugRounds = b.kind === 'loopStep1'
        ? `<div class="td-loop-log mono"><span>第 1 轮：[0, 1] → mid = 0（60 ≤ 60）→ l = 0 → <b>[0, 1]</b></span></div>`
        : b.kind === 'loopStep2'
          ? `<div class="td-loop-log mono">
              <span>第 1 轮：[0, 1] → mid = 0 → l = 0 → [0, 1]</span>
              <span class="is-stuck">第 2 轮：[0, 1] → mid = 0 → l = 0 → [0, 1] <em class="tag red">区间没变</em></span>
            </div>`
          : b.kind === 'loopFixDone'
            ? `<div class="td-loop-log mono"><span class="is-ok">加 +1 后：mid = 1（75 &gt; 60）→ r = mid - 1 = 0 → <b>[0, 0]</b></span></div>`
            : '';
      body = `<div class="td-stage-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag gold">切换目标：找最后一个 ≤ 60</span><span class="mono small">q = [60, 75]</span></div>
        <div class="td-loop-split">
          <div class="td-loop-arr">
            ${renderCells(LOOP_Q, {
              l, r, mid,
              coincide: b.kind === 'loopStep1' || b.kind === 'loopStep2',
              pulseL: b.kind === 'loopStep1' || b.kind === 'loopStep2',
              warnIdx: b.kind === 'loopStep2' ? 0 : -1,
              prevMid: b.kind === 'loopFixPlus' ? 0 : -1,
              hitIdx: b.kind === 'loopFixDone' ? 0 : -1,
              hitLabel: b.kind === 'loopFixDone' ? 'l·r 答案 0' : '',
              anim: b.anim || '',
            })}
          </div>
          <div class="td-loop-code">${codeHtml}</div>
        </div>
        ${bugRounds}
      </div>`;
    } else if (b.kind === 'takeaways') {
      body = `<div class="td-takeaways${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag green">本节核心规律</span></div>
        <div class="td-rule-grid">
          <div class="td-rule-card"><span>01</span><b>中点仍可能是答案时要保留</b><p>找第一个 ≥ x 用 <code>r = mid</code>；找最后一个 ≤ x 用 <code>l = mid</code>。</p></div>
          <div class="td-rule-card"><span>02</span><b>每轮都要让区间缩小</b><p>出现 <code>l = mid</code> 时，<code>mid</code> 必须向上取整（<code>+ 1</code>）。</p></div>
        </div>
      </div>`;
    } else {
      body = `<div class="td-summary-card${actIn}">
        <div class="td-meta-row">${simBadge}<span class="tag blue">教学体验演示结束</span></div>
        <h2>模拟学生已完成一次独立推演</h2>
        <p class="muted">日常学习中，接下来会通过基础练习、进阶排错与<b>无提示独立检测</b>验证掌握情况（演示不生成正式成绩或学习报告）。</p>
        <div class="actions" style="margin-top:16px">
          <button class="btn" data-act="tourReplay">${A.icon('play', 15)}重播教学演示</button>
          <button class="btn ghost" data-act="tourSwitch" data-mode="diag">观看 75 秒诊断演示</button>
          <button class="btn plain" data-act="tourExit">退出演示</button>
        </div>
      </div>`;
    }

    return `<div class="td-stage${t.paused ? ' is-paused' : ''}">
      <div class="td-act-pill"><span>${act.title}</span></div>
      ${body}
      ${xzBubble(b.say)}
    </div>`;
  }

  /* =====================================================================
   * 三、共享播放控制器
   * ===================================================================== */
  function curScenes(t) { return t.mode === 'teach' ? TEACH_ACTS : DIAG_SCENES; }

  function schedule(t) {
    clearTimeout(t.timer);
    t.deadline = now() + t.left;
    t.timer = setTimeout(() => {
      if (A.tour !== t || t.paused) return;
      const list = curScenes(t);
      const cur = list[t.index];
      if (cur?.beats && t.beat + 1 < cur.beats.length) {
        t.beat++;
        t.left = cur.beats[t.beat].ms;
        schedule(t);
      } else if (t.index + 1 < list.length) {
        advance(t);
      } else {
        t.done = true;
      }
      A.render();
    }, t.left);
  }

  function advance(t) {
    const list = curScenes(t);
    const scene = list[++t.index];
    if (!scene) { t.done = true; return; }
    if (t.mode === 'diag') {
      for (let steps = 0; steps < 40; steps++) {
        if (A.S.stage === scene.stage && (!scene.when || scene.when(A.S, A.U))) break;
        if (A.acts.gnext() === false || steps === 39) {
          A.acts.tourExit();
          A.toast('演示场景暂不可用，已返回原页面。');
          return;
        }
      }
      A._top = false;
      A._focus = null;
      t.center = true;
    }
    t.beat = 0;
    t.left = scene.beats ? scene.beats[0].ms : scene.seconds * 1000;
    if (!t.paused) schedule(t);
  }

  /* =====================================================================
   * 四、演示聚光灯框选层（挂载于 document.body，跨拍丝滑滑移，不拦截点击）
   * ===================================================================== */
  let spotRoot = null;
  let spotAc = null;
  let spotRaf = 0;

  const isDomEnv = () => typeof window !== 'undefined' && typeof document !== 'undefined' && typeof Element !== 'undefined' && !!document.body;

  function ensureSpot() {
    if (!isDomEnv()) return null;
    if (!spotRoot || !document.body.contains(spotRoot)) {
      spotRoot = document.createElement('div');
      spotRoot.id = 'kp-tour-spot';
      spotRoot.className = 'kp-ts';
      spotRoot.setAttribute('aria-hidden', 'true');
      spotRoot.hidden = true;
      spotRoot.innerHTML = `<div class="kp-ts-masks"><div class="kp-ts-m kp-ts-top"></div>
        <div class="kp-ts-m kp-ts-bot"></div>
        <div class="kp-ts-m kp-ts-left"></div>
        <div class="kp-ts-m kp-ts-right"></div></div>
        <div class="kp-ts-ring"><span class="kp-ts-badge"></span></div>`;
      document.body.append(spotRoot);
    }
    return spotRoot;
  }

  function hideSpot() {
    if (spotRaf) { cancelAnimationFrame(spotRaf); spotRaf = 0; }
    if (spotAc) { spotAc.abort(); spotAc = null; }
    if (spotRoot) {
      spotRoot.hidden = true;
      spotRoot.className = 'kp-ts';
    }
  }

  function unionRect(container, sel) {
    if (!container || !sel) return null;
    const els = [...container.querySelectorAll(sel)].filter((el) => {
      if (!el.getBoundingClientRect) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    });
    if (!els.length) return null;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const el of els) {
      const r = el.getBoundingClientRect();
      left = Math.min(left, r.left);
      top = Math.min(top, r.top);
      right = Math.max(right, r.right);
      bottom = Math.max(bottom, r.bottom);
      // 框选数组格子时把上方指针（l / r / mid）一并框入，避免截断指针标签
      if (el.classList?.contains('cell')) {
        const ptr = el.querySelector('.p');
        if (ptr && ptr.children.length && ptr.getBoundingClientRect) {
          const pr = ptr.getBoundingClientRect();
          if (pr.height > 0) top = Math.min(top, pr.top - 2);
        }
      }
    }
    return { left, top, right, bottom };
  }

  function positionSpot() {
    const t = A.tour;
    if (!t || !isDomEnv()) { hideSpot(); return; }
    const bar = document.querySelector('.tour-bar');
    const barBot = bar?.getBoundingClientRect ? Math.ceil(bar.getBoundingClientRect().bottom) : 0;
    const vw = window.innerWidth, vh = window.innerHeight;

    let rect = null;
    let clip = null;
    let pad = 7;
    let tone = 'brand';
    let label = '';
    let isDiag = false;

    if (t.mode === 'teach') {
      const act = TEACH_ACTS[t.index];
      const beat = act?.beats?.[t.beat || 0];
      const spec = beat?.spot;
      if (!spec || t.done) { hideSpot(); return; }
      const stageCard = document.querySelector('.tour-screen .td-stage-card, .tour-screen .td-hero-card, .tour-screen .td-takeaways');
      if (!stageCard || !stageCard.getBoundingClientRect) { hideSpot(); return; }
      const cr = stageCard.getBoundingClientRect();
      clip = { left: Math.max(0, Math.floor(cr.left)), top: Math.max(barBot, Math.floor(cr.top)), right: Math.min(vw, Math.ceil(cr.right)), bottom: Math.min(vh, Math.ceil(cr.bottom)), radius: 20 };
      rect = unionRect(stageCard, spec.sel);
      if (!rect) { hideSpot(); return; }
      pad = spec.pad ?? 7;
      tone = spec.tone || 'brand';
      label = spec.label || '';
    } else {
      if (t.done || t.missingTarget) { hideSpot(); return; }
      const scene = DIAG_SCENES[t.index];
      const target = document.querySelector('.tour-screen .main .tour-current');
      if (!scene || !target || !target.getBoundingClientRect) { hideSpot(); return; }
      const tr = target.getBoundingClientRect();
      if (tr.width < 4 || tr.height < 4) { hideSpot(); return; }
      clip = { left: 0, top: barBot, right: vw, bottom: vh, radius: 0 };
      rect = tr;
      pad = 8;
      tone = scene.tone || 'brand';
      label = scene.label || '';
      isDiag = true;
    }

    const el = ensureSpot();
    if (!el) return;
    const wasHidden = el.hidden;
    const x1 = Math.max(clip.left + 3, Math.floor(rect.left - pad));
    const y1 = Math.max(clip.top + 3, Math.floor(rect.top - pad));
    const x2 = Math.min(clip.right - 3, Math.ceil(rect.right + pad));
    const y2 = Math.min(clip.bottom - 3, Math.ceil(rect.bottom + pad));
    const w = Math.max(20, x2 - x1);
    const h = Math.max(20, y2 - y1);

    el.hidden = false;
    el.className = `kp-ts is-${tone}${isDiag ? ' is-diag' : ''}${t.paused ? ' is-paused' : ''}${wasHidden ? ' is-instant' : ''}`;
    const masks = el.querySelector('.kp-ts-masks');
    if (masks) {
      // 仅对暗幕层做圆角裁剪，保证高亮框和角标不被卡片边缘裁切
      masks.style.clipPath = clip.radius
        ? `inset(${clip.top}px ${Math.max(0, vw - clip.right)}px ${Math.max(0, vh - clip.bottom)}px ${clip.left}px round ${clip.radius}px)`
        : `inset(${clip.top}px 0px 0px 0px)`;
    }

    const mTop = el.querySelector('.kp-ts-top');
    const mBot = el.querySelector('.kp-ts-bot');
    const mLeft = el.querySelector('.kp-ts-left');
    const mRight = el.querySelector('.kp-ts-right');
    const ring = el.querySelector('.kp-ts-ring');
    const badge = el.querySelector('.kp-ts-badge');
    if (mTop) Object.assign(mTop.style, { top: clip.top + 'px', left: clip.left + 'px', width: (clip.right - clip.left) + 'px', height: Math.max(0, y1 - clip.top) + 'px' });
    if (mBot) Object.assign(mBot.style, { top: (y1 + h) + 'px', left: clip.left + 'px', width: (clip.right - clip.left) + 'px', height: Math.max(0, clip.bottom - (y1 + h)) + 'px' });
    if (mLeft) Object.assign(mLeft.style, { top: y1 + 'px', left: clip.left + 'px', width: Math.max(0, x1 - clip.left) + 'px', height: h + 'px' });
    if (mRight) Object.assign(mRight.style, { top: y1 + 'px', left: (x1 + w) + 'px', width: Math.max(0, clip.right - (x1 + w)) + 'px', height: h + 'px' });
    if (ring) Object.assign(ring.style, { left: x1 + 'px', top: y1 + 'px', width: w + 'px', height: h + 'px' });
    if (badge) {
      badge.textContent = label;
      badge.hidden = !label;
      const putBelow = y1 - barBot < 36 || (y1 - clip.top < 28 && clip.bottom - (y1 + h) >= 34);
      const alignLeft = x1 - clip.left < 56 && w < 140;
      const alignRight = !alignLeft && clip.right - x2 < 56 && w < 140;
      badge.classList.toggle('is-below', putBelow);
      badge.classList.toggle('is-left', alignLeft);
      badge.classList.toggle('is-right', alignRight);
    }
    if (wasHidden) {
      void el.offsetWidth;
      el.classList.remove('is-instant');
    }

    if (!spotAc) {
      spotAc = new AbortController();
      const { signal } = spotAc;
      const syncPos = () => {
        if (spotRaf) cancelAnimationFrame(spotRaf);
        spotRaf = requestAnimationFrame(() => { spotRaf = 0; positionSpot(); });
      };
      window.addEventListener('resize', syncPos, { signal, passive: true });
      window.addEventListener('scroll', syncPos, { signal, passive: true });
    }
  }

  function animateTeachRangeBar(t) {
    const bar = document.querySelector('.tour-screen .td-stage .range-bar');
    if (!bar || !bar.dataset) { t.prevRange = null; return; }
    const next = { n: bar.dataset.n, l: bar.dataset.l, r: bar.dataset.r };
    const prev = t.prevRange;
    t.prevRange = next;
    if (!t.paused && prev && prev.n === next.n && (prev.l !== next.l || prev.r !== next.r)) {
      bar.style.transition = 'none';
      bar.style.setProperty('--l', prev.l);
      bar.style.setProperty('--r', prev.r);
      void bar.offsetWidth;
      bar.style.transition = '';
      bar.style.setProperty('--l', next.l);
      bar.style.setProperty('--r', next.r);
      bar.classList.add('is-shrink');
    }
  }

  function begin(original, mode) {
    A.cancelRemindTimer?.();
    A.onboard?.closeSilent?.();
    hideSpot();
    const m = mode === 'diag' ? 'diag' : 'teach';
    A.tour = { original, mode: m, index: -1, beat: 0, paused: document.hidden, done: false, prevRange: null };
    if (m === 'diag') {
      A.S = A.K.newSession('F');
      A.S.guide = true;
      A.U = A.freshU();
    } else {
      // 教学体验模式完全隔离，不修改真实会话与存档
      A.S = A.K.newSession('F');
      A.S.stage = 'material';
      A.S.lessonIndex = 2;
      A.U = A.freshU();
    }
    advance(A.tour);
  }

  A.acts.tourMenu = () => {
    A.U.tourMenu = !A.U.tourMenu;
    A.U.topMore = false;
  };
  A.acts.tourStart = (d) => {
    if (A.tour) return false;
    clearTimeout(A._tt);
    A.U.toast = null;
    A.U.tourMenu = false;
    const mode = d?.mode === 'teach' ? 'teach' : 'diag';
    begin({
      S: A.S, U: A.U, opener: A._opener, y: window.scrollY,
      drawerY: document.getElementById('drawer-b')?.scrollTop,
    }, mode);
  };
  A.acts.tourSwitch = (d) => {
    if (!A.tour) return A.acts.tourStart(d);
    clearTimeout(A.tour.timer);
    begin(A.tour.original, d?.mode === 'diag' ? 'diag' : 'teach');
  };
  A.acts.tourReplay = () => {
    if (!A.tour) return false;
    clearTimeout(A.tour.timer);
    begin(A.tour.original, A.tour.mode);
  };
  A.acts.tourToggle = () => {
    const t = A.tour;
    if (!t || t.done) return false;
    t.paused = !t.paused;
    if (t.paused) {
      clearTimeout(t.timer);
      t.left = Math.max(0, t.deadline - now());
    } else {
      schedule(t);
    }
  };
  A.acts.tourExit = () => {
    if (!A.tour) return false;
    clearTimeout(A.tour.timer);
    hideSpot();
    const { S, U, opener, y, drawerY } = A.tour.original;
    A.tour = null;
    A.S = S;
    A.U = U;
    A.U.tourMenu = false;
    A._opener = opener;
    A.render();
    window.scrollTo({ top: y, behavior: 'instant' });
    const drawer = document.getElementById('drawer-b');
    if (drawer) drawer.scrollTop = drawerY || 0;
    document.querySelector((drawer ? '.drawer ' : '') + '[data-act="tourMenu"], [data-act="tourStart"]')?.focus({ preventScroll: true });
    return false;
  };

  const pauseIcon = '<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>';
  A.tourBar = () => {
    const t = A.tour, list = curScenes(t), scene = list[t.index], n = t.index + 1;
    t.focusExit = document.activeElement?.dataset?.act === 'tourExit';
    const isTeach = t.mode === 'teach';
    const title = isTeach ? (t.done ? '教学演示完成' : t.paused ? '教学演示 · 已暂停' : '教学体验演示')
      : (t.done ? '诊断演示完成' : t.missingTarget ? '诊断演示 · 场景未就绪' : t.paused ? '诊断演示 · 已暂停' : '学习诊断演示');
    const play = t.done || t.paused || t.missingTarget;
    const caption = !isTeach ? (t.missingTarget ? '当前演示目标未出现在画面中，已停止推进。可以重播或退出演示。' : (scene.beats ? scene.beats[t.beat || 0].text : scene.text)) : '';
    const pct = isTeach
      ? ((t.index + ((t.beat || 0) + 1) / (scene.beats?.length || 1)) / list.length) * 100
      : (n / list.length) * 100;
    return `<header class="tour-bar${isTeach ? ' is-teach-bar' : ''}" aria-label="${title}">
      <div class="tour-inner">
        <div class="tour-identity">${A.logo(30)}<b>${title}</b><span>${isTeach ? `第 ${n} / ${list.length} 幕` : `${n} / ${list.length}`}</span><span class="tour-sim-pill">模拟学生</span></div>
        ${isTeach ? '<div class="tour-spacer"></div>' : `<p class="tour-caption" role="status">${caption}</p>`}
        <div class="tour-controls">
          <button class="btn sm" data-act="${t.done || t.missingTarget ? 'tourReplay' : 'tourToggle'}">${play ? A.icon('play', 15) : pauseIcon}${t.done || t.missingTarget ? '重播' : t.paused ? '继续' : '暂停'}</button>
          <button class="btn ghost sm" data-act="tourExit" title="退出演示 (Esc)">退出演示</button>
        </div>
      </div>
      <div class="tour-track" aria-hidden="true"><i style="width:${Math.min(100, pct).toFixed(1)}%"></i></div>
    </header>`;
  };

  A.tourStageHtml = () => (A.tour?.mode === 'teach' ? renderTeachStage(A.tour) : null);

  A.tourFocus = () => {
    const t = A.tour;
    if (!t) { hideSpot(); return; }
    const bar = document.querySelector('.tour-bar');
    if (!bar) { hideSpot(); return; }
    if (t.mode === 'teach') {
      animateTeachRangeBar(t);
      positionSpot();
      bar.querySelector(t.focusExit ? '[data-act="tourExit"]' : '.tour-controls button')?.focus({ preventScroll: true });
      return;
    }
    const scene = DIAG_SCENES[t.index];
    const scopedSel = scene.focus.split(',').map((s) => '.tour-screen .main ' + s.trim()).join(', ');
    const target = document.querySelector(scopedSel);
    if (!target) {
      // 目标元素未出现时停止自动推进并刷新控制条提供恢复入口，禁止继续播放错位解说
      clearTimeout(t.timer);
      t.paused = true;
      hideSpot();
      if (!t.missingTarget) {
        t.missingTarget = true;
        A.render();
      }
      return;
    }
    t.missingTarget = false;
    target.classList.add('tour-current');
    if (scene.stuckHighlight) {
      document.querySelectorAll('.tour-screen .main table.trace tr.stuck, .tour-screen .main .hintlist table.trace tbody tr').forEach((tr) => tr.classList.add('tour-stuck'));
    }
    bar.querySelector(t.focusExit ? '[data-act="tourExit"]' : '.tour-controls button')?.focus({ preventScroll: true });
    if (t.center) {
      t.center = false;
      const box = target.getBoundingClientRect();
      const space = window.innerHeight - bar.offsetHeight;
      let top = 0;
      if (box && box.bottom + window.scrollY > window.innerHeight - 20) {
        top = box.top + window.scrollY - bar.offsetHeight - Math.max(18, (space - box.height) / 2);
      }
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    }
    positionSpot();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && A.tour && !A.tour.done && !A.tour.paused) {
      A.acts.tourToggle();
      A.render();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!A.tour || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation?.();
    A.acts.tourExit();
  });
})();
