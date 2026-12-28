/* 知证 KnowProof · 02 学习（上）：讲解 1 ~ 4 节、版本排错主线、互动推演与可选猜数字 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  const ask = (...ids) => A.amb('lesson', ids);
  const sec = (n, title, body, cls = '') => {
    const idx = n - 1;
    let out = body;
    if (!body.includes('data-pro-delay=')) {
      const slot = `<div class="pro-slot" data-pro-delay="${idx}">${A.U.pro?.delay === 'sec-' + idx ? (A.delayPromptHtml?.(idx) || '') : ''}</div>`;
      const ambPos = body.lastIndexOf('<div class="amb">');
      out = ambPos >= 0 ? body.slice(0, ambPos) + slot + body.slice(ambPos) : body + slot;
    }
    return `<section class="card lesson${cls ? ' ' + cls : ''}"><h2 class="sec-h"><span class="no">${String(n).padStart(2, '0')}</span>${title}</h2>${out}</section>`;
  };
  const callout = (ic, html, warn) => `<div class="callout${warn ? ' warnc' : ''}"><span class="ic">${ic}</span><p>${html}</p></div>`;
  const MAIN_SCORES = () => D.DEMO_SCORES.main.q;
  A.lesson = { ask, sec, callout, parts: [] };

  /* 主动介入通用回应：暂时不需要（本节不再重弹）/ 换一种方式（展开本地解释） */
  A.acts.prox = (d) => {
    A.U.pro[d.k] = 'done';
    if (d.dk) A.U.proDismissed[d.dk] = true;
    K.note(A.S, 'student', '学生决定：暂时不需要，继续独立思考');
  };
  A.acts.proalt = (d) => {
    A.U.pro[d.k] = 'done';
    if (d.dk) A.U.proDismissed[d.dk] = true;
    K.note(A.S, 'student', '学生决定：换一种支持方式');
    A.acts.amb(d);
  };

  /* ---------- 可选互动：猜数字（放在第 1 节折叠块内，保留原有交互与提示逻辑） ---------- */
  const newGuess = () => ({ secret: 1 + Math.floor(Math.random() * 100), lo: 1, hi: 100, log: [], done: false, err: null });
  const guess = () => {
    const g = A.U.guess || (A.U.guess = newGuess());
    const n = g.hi - g.lo + 1;
    return `<div class="guess"><div class="g-bar" role="img" aria-label="剩余范围 ${g.lo} 到 ${g.hi}"><div class="live" style="left:${g.lo - 1}%;width:${n}%"></div><div class="lab">${g.done ? `答案是 ${g.secret}` : `${g.lo} ~ ${g.hi}，剩 ${n} 个数`}</div></div>
      <div class="g-ctl">${g.done ? `<b>第 ${g.log.length} 次猜中。</b>` : `<input class="in" inputmode="numeric" placeholder="${g.lo} ~ ${g.hi}" data-in="guess" data-enter="guess" value="${esc(A.U.ins.guess || '')}" aria-label="输入你猜的数"><button class="btn sm" data-act="guess" data-v="go">猜一下</button><button class="btn sm ghost" data-act="guess" data-v="mid">猜中间值 ${(g.lo + g.hi) >> 1}</button>`}
        <button class="btn sm plain" data-act="guess" data-v="reset">${g.done ? '再玩一次' : '换个数'}</button>${g.err ? `<span class="guess-error" role="alert">${g.err}</span>` : ''}</div>
      ${A.U.pro.guess === 'show' ? A.pro({ aiKey: 'guess', why: '你连续两次没有猜中间的数', text: `试试猜 ${(g.lo + g.hi) >> 1}，看看剩下的 ${n} 个数能排除多少？`,
        acts: [['试一次', 'guess', ' data-v="mid" data-pro="1"', ''], ['自己继续猜', 'prox', ' data-k="guess" data-dk="guess"'], ['换个例子讲讲', 'proalt', ' data-k="guess" data-dk="guess" data-slot="lesson" data-q="guess"']] }) : ''}
      ${g.log.length ? `<div class="g-log" role="status">${g.log.map((x, i) => `<span class="${x[1] === '猜对了' ? 'hit' : ''}">第 ${i + 1} 次　${x[0]}　${x[1]}</span>`).join('')}</div>` : ''}</div>`;
  };
  A.acts.guess = (d) => {
    let g = A.U.guess;
    if (d.v === 'reset' || !g) { A.U.guess = newGuess(); A.U.ins.guess = ''; delete A.U.pro.guess; return; }
    if (g.done) return;
    const mid = (g.lo + g.hi) >> 1;
    const v = d.v === 'mid' ? mid : Number(A.U.ins.guess);
    if (!Number.isInteger(v) || v < g.lo || v > g.hi) { g.err = `请输入 ${g.lo} ~ ${g.hi} 之间的整数`; return; }
    A.U.ins.guess = ''; g.err = null;
    if (A.U.pro.guess === 'show') A.U.pro.guess = 'done';
    if (d.pro) { A.U.pro.guess = 'done'; K.note(A.S, 'student', '学生决定：接受小证的建议，试一次猜中间值'); }
    g.off = Math.abs(v - mid) > Math.max(1, (g.hi - g.lo + 1) * 0.15) ? (g.off || 0) + 1 : 0;
    const allowGuessPro = A.profile().remindMode !== 'manual' && !A.U.proDismissed.guess && !A.hasActivePro?.('guess');
    if (allowGuessPro && g.off >= 2 && !A.U.pro.guess && v !== g.secret && (v > g.secret ? v - g.lo : g.hi - v) > 1) {
      A.U.pro.guess = 'show';
      K.note(A.S, 'proactive', '主动介入：连续两次没有猜中间值，询问是否试一次猜中间值');
      const nextLo = v < g.secret ? v + 1 : g.lo, nextHi = v > g.secret ? v - 1 : g.hi;
      const recent = [...g.log.slice(-2).map((x) => `${x[0]}(${x[1]})`), `${v}(${v < g.secret ? '小了' : '大了'})`].join('、');
      A.requestNudge?.('guess', 'guess', `1~100猜数字，最新剩余区间 [${nextLo}, ${nextHi}]（共 ${nextHi - nextLo + 1} 个数，中点 ${(nextLo + nextHi) >> 1}），学生最近猜了：${recent}，连续两次偏离中点。`);
    }
    if (v === g.secret) { g.log.push([v, '猜对了']); g.lo = g.hi = v; g.done = true; }
    else if (v > g.secret) { g.log.push([v, '大了']); g.hi = v - 1; }
    else { g.log.push([v, '小了']); g.lo = v + 1; }
  };

  /* ---------- 第 1 节：定位第一个引入 Bug 的代码版本 ---------- */
  A.acts.sec1Pick = (d) => { A.U.sec1.picked = Number(d.i); A.markGuide?.('sec1'); };
  const sec1Part = () => {
    const q = MAIN_SCORES(), pick = A.U.sec1.picked;
    let fb = '';
    if (pick !== null) {
      const val = q[pick];
      if (val < 60) {
        fb = `<div class="walk-fb warn"><b>版本 v${pick} 耗时 ${val} ms，运行正常（&lt; 60 ms）。</b>Bug 是从后面的提交才引入的，第一个出错版本一定在它右边。</div>`;
      } else if (pick === 2) {
        fb = `<div class="walk-fb ok"><b>就是版本 v2（60 ms）！你是怎么判断出来的？</b><p>因为 v2 已经<b>超标报错（60 ms ≥ 60）</b>，而紧挨它前面的 v1 还是<b>正常运行（55 ms &lt; 60）</b>——这里正好是「正常｜报错」的<b>分界线</b>。</p></div>`;
      } else if (val === 60) {
        const prev = q[pick - 1];
        fb = pick - 1 === 2
          ? `<div class="walk-fb warn"><b>版本 v${pick} 确实报错（60 ms），但不能直接停下。</b>紧挨它前面的 v2 也是 <b>60 ms（更早引入）</b>。</div>`
          : `<div class="walk-fb warn"><b>版本 v${pick} 确实报错（60 ms），但不能直接停下。</b>它前一个版本 v${pick - 1} 是 ${prev} ms，更早的 v2 就已经 <b>60 ms 报错</b>了。</div>`;
      } else {
        fb = `<div class="walk-fb warn"><b>版本 v${pick}（${val} ms）已经报错，但不是第一个。</b>前一个版本 v${pick - 1}（${q[pick - 1]} ms）同样超标，早在 v2 就已经触发 60 ms 告警了。</div>`;
      }
    }
    const showEarlier = pick !== null && pick > 2 && q[pick] >= 60;
    const isHitCut = pick === 2;
    const isUnder = pick !== null && q[pick] < 60;
    const tapCue = pick === null && !A.guideSeen?.('sec1');
    const guessOpen = !!A.U.folds['lesson-guess'];
    const sec1Arc = showEarlier ? (() => {
      const x1 = ((2 + 0.5) / q.length) * 100;
      const x2 = ((pick + 0.5) / q.length) * 100;
      const xm = (x1 + x2) / 2;
      return `<svg class="walk-link-arc" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="M ${x2} 20 Q ${xm} 2 ${x1} 20" fill="none" stroke="var(--brand)" stroke-width="1.35"/></svg>`;
    })() : '';
    const sec1Cut = isHitCut ? `<div class="sec1-cut-line" style="--cut-at:${(2 / q.length) * 100}%" aria-hidden="true"><span>分界线</span></div>` : '';
    return sec(1, '查到一个报错版本，为什么不能停？', `
      <p>代码仓库按提交顺序记录了各版本耗时（<b>≥ 60 ms 即触发超时 Bug</b>）。要找出<b class="focus-em">第一个</b>引入 Bug 的版本，先点一个你认为正确的位置：</p>
      <div class="walk-stage compact-stage">
        <div class="array-stage">
          ${sec1Arc}${sec1Cut}
          <div class="cells fit-grid interactive" style="--n:${q.length}" role="group" aria-label="点击版本格子选择第一个引入 Bug 的代码版本">${q.map((val, i) => {
            const isPick = i === pick;
            const isEarlier = showEarlier && i === 2;
            const isPrevProof = isHitCut && i === 1;
            const isCue = pick === null && i === 3;
            const isRightHint = isUnder && i > pick;
            const ptr = isEarlier ? '<span class="ptr ptr-warn">更早报错</span>'
              : isPrevProof ? '<span class="ptr ptr-lr">55&lt;60</span>'
              : isHitCut && i === 2 ? '<span class="ptr ptr-ok">首个Bug ✓</span>'
              : isPick ? '<span class="ptr ptr-lr">你选的</span>'
              : isCue ? `<span class="ptr ptr-mid">${tapCue ? '点这里试试' : '中点 60ms'}</span>` : '';
            const focusCls = isCue ? ' lf-box lf-mid'
              : isEarlier ? ' lf-box lf-warn'
              : isHitCut && i === 2 ? ' lf-box lf-ok' : '';
            return `<button type="button" class="cell${isPick ? ' picked' : ''}${isEarlier ? ' warn-cell' : ''}${isHitCut && i === 2 ? ' hit-cell' : ''}${isPrevProof ? ' adj-proof' : ''}${isUnder && i <= pick ? ' out' : ''}${isRightHint ? ' sec1-right-hint' : ''}${tapCue && isCue ? ' tap-cue' : ''}${focusCls}" data-act="sec1Pick" data-i="${i}" aria-pressed="${isPick}">
              <span class="p">${ptr}</span><span class="v">${val}</span><span class="i">v${i}</span></button>`;
          }).join('')}</div>
        </div>
        ${fb || '<p class="muted small" style="text-align:center;margin-top:8px">点一个你认为最早引入超时 Bug（≥ 60 ms）的版本（v0 ~ v7 对应下标 0 ~ 7）。</p>'}
      </div>
      ${callout('→', '本课只做一件事：学会用二分定位这条<b>「正常｜报错」分界线</b>，并能处理连续超标与全部版本正常的情况。')}
      <details class="fold lesson-opt" data-fold="lesson-guess"${guessOpen ? ' open' : ''}>
        <summary>可选类比：用 1 ~ 100 猜数字感受「每次排除一半」</summary>
        <div class="fold-b">
          <p>想先看一个没有重复值的例子，可以试两轮猜数字；随时收起或进入下一节。</p>
          ${guess()}
          ${callout('7', '100 → 50 → 25 → 12 → 6 → 3 → 1，每次折半，<b>最多 7 次</b>。')}
        </div>
      </details>
      ${ask('pass_first', 'guess')}`);
  };

  /* ---------- 第 2 节：能否一次排除一整段？ ---------- */
  const SEC2_A = [55, 42, 58, 60, 91, 60, 75, 82];
  const SEC2_B = [60, 42, 75, 55, 82, 58, 60, 91];
  A.acts.sec2Pick = (d) => {
    A.U.sec2.picked = d.v;
    A.cancelRemindTimer?.();
    A.U.proDismissed['delay-1'] = true;
    A.clearDelayPrompt?.();
  };
  const sec2Row = (arr, revealed, cutIdx, revPair) => {
    if (!revealed) {
      return `<div class="mini-cells eq-cells">${arr.map((v, i) => `<div class="mc-item"><span class="mc-v">${v}</span><span class="mc-i">${i}</span></div>`).join('')}</div>`;
    }
    return `<div class="mini-cells eq-cells revealed">${arr.map((v, i) => {
      const ok = v >= 60;
      const isRev = revPair && revPair.includes(i);
      const cut = cutIdx === i ? '<span class="mc-cut" aria-label="唯一分界线"><i>分界线</i></span>' : '';
      return `${cut}<div class="mc-item ${ok ? 'is-pass' : 'is-fail'}${isRev ? ' is-rev' : ''}">
        <span class="mc-v">${v}</span>
        <span class="mc-s" aria-label="${ok ? '超标报错' : '运行正常'}">${ok ? '✓报错' : '✗正常'}</span>
      </div>`;
    }).join('')}</div>`;
  };
  const sec2Part = () => {
    const pick = A.U.sec2.picked;
    const fbMap = {
      A: ['ok', '<b>判断正确！</b>序列 A 虽然正常版本（55, 42, 58 ms）和超标版本（60, 91, 60, 75, 82 ms）<b>各自内部耗时有波动</b>，但所有正常版本都在左侧、所有报错版本都在右侧，中间只有<b>一条分界线</b>。测一次中点就能安全排除整段。'],
      B: ['warn', '<b>序列 B 不能用二分。</b>看 v0（60 ms 报错）紧接着 v1（42 ms 恢复正常），后面又反复出现报错与正常——<b>正常与报错交错反转</b>，看中点无法排除任何一整段。'],
      none: ['warn', '<b>其实序列 A 可以用二分！</b>二分不要求耗时严格单调递增，只要所有正常版本在一侧、所有报错版本在另一侧，中间只有<b>一条分界线</b>就足够了。'],
    };
    const fb = pick ? `<div class="walk-fb ${fbMap[pick][0]}">${fbMap[pick][1]}</div>` : '';
    const delayBox = A.U.pro.delay === 'sec-1' ? A.delayPromptHtml(1) : '';
    return sec(2, '能否一次排除一整段？', `
      <p>目标不变：找<b>第一个超时报错（≥ 60 ms）</b>的版本。下面两组版本耗时都没严格递增，<b>哪一组能测一次中点，就安全排除一整段？</b></p>
      <div class="cmp-pair">
        <div class="cmp-card${pick ? ' ok-box' : ''}">
          <div class="cmp-h"><b>序列 A</b>${pick ? '<span class="tag green">只有 1 条分界线</span>' : '<span class="faint small">目标：找第一个 ≥ 60 ms</span>'}</div>
          ${sec2Row(SEC2_A, !!pick, 3, null)}
          ${pick ? '<p class="small muted">左侧全部正常（✗），右侧全部报错（✓），组内耗时波动不影响找分界。</p>' : ''}
        </div>
        <div class="cmp-card${pick ? ' warn-box' : ''}">
          <div class="cmp-h"><b>序列 B</b>${pick ? '<span class="tag red">报错后又恢复</span>' : '<span class="faint small">目标：找第一个 ≥ 60 ms</span>'}</div>
          ${sec2Row(SEC2_B, !!pick, -1, [0, 1])}
          ${pick ? '<p class="small muted">v0 报错（60 ms）后，v1 又降回正常（42 ms），正常与报错交错反转。</p>' : ''}
        </div>
      </div>
      <div class="opts" role="radiogroup" aria-label="选择能用二分的序列">
        ${[['A', '序列 A 可以'], ['B', '序列 B 可以'], ['none', 'A 和 B 都不行']].map(([v, t]) =>
          `<button class="opt${pick === v ? ' on' : ''}" role="radio" aria-checked="${pick === v}" data-act="sec2Pick" data-v="${v}"><span class="k">${v === 'none' ? 'C' : v}</span><span>${t}</span></button>`).join('')}
      </div>
      ${fb}
      ${pick ? callout('✓', '使用二分的真正前提是<b>存在一条分界线</b>（二段性）：一侧全部正常，另一侧全部报错，各组内部可以波动。') : ''}
      <details class="fold" data-fold="sec2-vs"${A.U.folds['sec2-vs'] ? ' open' : ''}>
        <summary>对比 100 万条数据：一次排除一半有多快？</summary>
        <div class="fold-b">
          <div class="vs"><div><h4>顺序查找<span>逐个比较</span></h4><div class="bar"><i style="width:100%"></i></div><div class="num">1 000 000 次</div><p class="small muted">最坏情况下要看遍每一条</p></div>
          <div class="fast"><h4>二分查找<span>每次排除一半</span></h4><div class="bar"><i style="width:2%"></i></div><div class="num">20 次</div><p class="small muted">同样 100 万条，最多只需 20 轮</p></div></div>
        </div>
      </details>
      <div class="pro-slot" data-pro-delay="1">${delayBox}</div>
      ${ask('sorted', 'boundary_line')}`);
  };

  /* ---------- 第 3 节：每轮到底保留哪一段？ ---------- */
  const walkData = () => D.DEMO_SCORES[A.U.walk.ds] || D.DEMO_SCORES.main;
  const walkRun = (ds) => K.runBinary({ lo: 0, hi: ds.q.length - 1, midPlus: 0, check: (m) => ds.q[m] >= ds.x, onTrue: 'r=mid', onFalse: 'l=mid+1' });
  const resetWalkRound = (w, step) => {
    w.step = step; w.picked = null; w.state = 'ask'; w.explain = false; w.counter = false; w.twoElem = false; w.foundEarly = false;
    delete A.U.pro.walkDup;
  };
  const walkEffectiveMode = (w) => (w.soloMode ? 'try' : A.profile().studyMode);
  const walkState = A.lesson.walkState = () => {
    const w = A.U.walk, ds = walkData(), q = ds.q, x = ds.x, run = walkRun(ds);
    const step = Math.min(Math.max(0, w.step || 0), run.steps.length);
    const ended = step >= run.steps.length;
    const cur = ended ? null : run.steps[step];
    const mode = walkEffectiveMode(w);
    const isShrunk = !ended && w.state === 'correct';
    const nl = cur ? (cur.act === 'r=mid' ? cur.l : cur.mid + 1) : run.l;
    const nr = cur ? (cur.act === 'r=mid' ? cur.mid : cur.r) : run.r;
    return { w, ds, q, x, run, step, ended, cur, mode, isShrunk, nl, nr, showL: isShrunk ? nl : (cur ? cur.l : run.l), showR: isShrunk ? nr : (cur ? cur.r : run.r) };
  };

  /* 动态构建“排除中点找左边”的反例，完全基于当前数组、区间、mid 与目标值 x */
  const buildCounterExample = (q, x, cur) => {
    const midVal = q[cur.mid];
    if (cur.mid <= cur.l) {
      return {
        kind: 'empty',
        title: `排除下标 ${cur.mid} 后，左侧已经没有可选位置`,
        lead: `当前区间是 <code>[${cur.l}, ${cur.r}]</code>，中点 <code>mid = ${cur.mid}</code>（耗时 ${midVal} ms ≥ ${x}）。如果排除下标 ${cur.mid}，当前区间左侧已没有任何可选位置（变成空区间），答案下标 ${cur.mid} 会直接丢失。`,
        arr: q.slice(),
        dropIdx: cur.mid,
        keepL: cur.l,
        keepR: cur.mid - 1,
      };
    }
    const earlierInCur = q.findIndex((v, idx) => idx >= cur.l && idx < cur.mid && v >= x);
    if (earlierInCur < 0) {
      return {
        kind: 'direct',
        title: `在这组数据里，排除中点下标 ${cur.mid} 会直接丢掉答案`,
        lead: `当前中点下标 ${cur.mid} 是 <b>${midVal} ms（≥ ${x}）</b>，它左侧区间 <code>[${cur.l}, ${cur.mid - 1}]</code> 里的最高耗时只有 <b>${q[cur.mid - 1]} ms（&lt; ${x}）</b>。下标 ${cur.mid} 本身就是第一个报错版本：`,
        arr: q.slice(),
        dropIdx: cur.mid,
        keepL: cur.l,
        keepR: cur.mid - 1,
      };
    }
    // 当前数组碰巧前面也有达标值：先说明“碰巧”，再只修改前面达标的关键位置为 x - 2 做对照
    const ce = q.slice();
    const changed = [];
    for (let i = cur.l; i < cur.mid; i++) {
      if (ce[i] >= x) {
        ce[i] = Math.max(0, x - 2);
        changed.push(i);
      }
    }
    const chLabel = changed.map((i) => `下标 ${i}（${q[i]} → ${ce[i]}）`).join('、');
    return {
      kind: 'contrast',
      title: `这组数据碰巧还能找到，但换一个数字就会漏掉答案`,
      lead: `当前数组里下标 ${earlierInCur}（${q[earlierInCur]} ms）碰巧也报错，排除中点侥幸没丢答案。但如果只把 <b>${chLabel}</b> 改成正常耗时，中点下标 ${cur.mid}（${midVal} ms）就成了唯一的首个报错版本：`,
      arr: ce,
      dropIdx: cur.mid,
      keepL: cur.l,
      keepR: cur.mid - 1,
    };
  };

  A.acts.walkDs = (d) => {
    if (!D.DEMO_SCORES[d.ds]) return false;
    const w = A.U.walk;
    w.ds = d.ds;
    w.wrongStreak = 0;
    w.soloMode = d.solo === '1';
    w.dsMenuOpen = false;
    resetWalkRound(w, 0);
    delete A.U.pro.walkTwo;
    delete A.U.pro.walkDup;
  };
  A.acts.walkDsMenu = () => { A.U.walk.dsMenuOpen = !A.U.walk.dsMenuOpen; };
  A.acts.walkFocusToggle = () => { A.U.walkFocus = !A.U.walkFocus; };
  A.acts.walkReset = () => {
    const w = A.U.walk;
    w.wrongStreak = 0;
    resetWalkRound(w, 0);
    delete A.U.pro.walkTwo;
  };
  A.acts.walkPrev = () => {
    const w = A.U.walk;
    if (w.state === 'correct') { resetWalkRound(w, w.step); return; }
    if (w.step > 0) resetWalkRound(w, w.step - 1);
  };
  A.acts.walkNext = () => {
    const w = A.U.walk, run = walkRun(walkData());
    if (w.step < run.steps.length) {
      resetWalkRound(w, w.step + 1);
      if (w.step >= run.steps.length) w.solvedDs[w.ds] = true;
    }
  };
  A.acts.walkReveal = () => {
    const w = A.U.walk;
    w.picked = null; w.state = 'correct'; w.explain = true; w.counter = false; w.twoElem = false; w.foundEarly = false; w.wrongStreak = 0;
    delete A.U.pro.walkTwo; delete A.U.pro.walkDup;
  };
  A.acts.walkRetry = () => {
    resetWalkRound(A.U.walk, A.U.walk.step);
  };
  A.acts.walkExplain = () => {
    A.U.walk.explain = true;
  };
  A.acts.walkTwoOpen = () => {
    A.U.walk.twoElem = true;
    A.U.pro.walkTwo = 'done';
    A.U.proDismissed['walk-two'] = true;
    K.note(A.S, 'student', '学生决定：查看只有两个数的最小例子');
  };
  /* P0-1: 复用轮次重置逻辑，清掉 counter、twoElem、explain 和错误状态，恢复四个选项与键盘 1-4，且不重复邀请 */
  A.acts.walkTwoClose = () => {
    const w = A.U.walk;
    w.wrongStreak = 0;
    A.U.proDismissed['walk-two'] = true;
    delete A.U.pro.walkTwo;
    resetWalkRound(w, w.step);
  };
  A.acts.walkTryNow = () => {
    A.U.walk.soloMode = true;
    A.U.pro.walkDup = 'done';
    A.U.proDismissed['walk-dup'] = true;
    K.note(A.S, 'student', '学生决定：在重复值处自己预测一次');
  };
  A.acts.walkPick = (d) => {
    const w = A.U.walk, ds = walkData(), q = ds.q, x = ds.x, run = walkRun(ds);
    const cur = run.steps[w.step];
    if (!cur) return false;
    A.markGuide?.('walk');
    const choice = d.v;
    const expect = cur.c ? 'keepLeftMid' : 'keepRight';
    w.picked = choice;
    w.explain = false;
    w.twoElem = false;
    w.foundEarly = false;
    delete A.U.pro.walkDup;
    if (choice === expect) {
      w.state = 'correct';
      w.counter = false;
      w.wrongStreak = 0;
      delete A.U.pro.walkTwo;
      return;
    }
    /* P0-4: 区分「答案已经能确定」与「模板还有一次更新」，不访问负下标、不虚构前一轮、不累加错误次数 */
    if (choice === 'found' && cur.c && (cur.mid === 0 || cur.l === cur.mid)) {
      w.state = 'correct';
      w.foundEarly = true;
      w.counter = false;
      w.wrongStreak = 0;
      delete A.U.pro.walkTwo;
      return;
    }
    w.state = 'wrong';
    w.counter = (choice === 'keepLeftNoMid' && cur.c);
    w.wrongStreak = (w.wrongStreak || 0) + 1;
    if (w.wrongStreak >= 2 && A.profile().remindMode !== 'manual' && !A.U.proDismissed['walk-two'] && !A.hasActivePro?.('walkTwo')) {
      A.U.pro.walkTwo = 'show';
      K.note(A.S, 'proactive', '主动介入：区间判断连续两次出错，提议看两个数的最小例子');
      A.requestNudge?.('walkTwo', 'walkTwo', `第3节二分推演（找第一个≥${x}）：当前区间 [${cur.l}, ${cur.r}]，mid=${cur.mid}，q[mid]=${q[cur.mid]}；学生连续第 ${w.wrongStreak} 次选错，本次误选动作：${choice}。`);
    }
  };

  const twoElemMini = (x) => `<div class="counter-box two-mini">
    <div class="cb-h"><b>最小例子：只有两个数</b><span class="tag blue">找第一个 ≥ ${x}</span></div>
    <p class="small">看 <code>q = [${x - 2}, ${x}]</code>，当前区间 <code>[0, 1]</code>，中点 <code>mid = (0 + 1) &gt;&gt; 1 = 0</code>，<code>q[0] = ${x - 2} &lt; ${x}</code>：</p>
    <div class="cells fit-grid mini" style="--n:2">
      <div class="cell mid"><div class="p"><span class="ptr ptr-lr">l</span><span class="ptr ptr-mid">mid</span></div><div class="v">${x - 2}</div><div class="i">0</div></div>
      <div class="cell"><div class="p"><span class="ptr ptr-lr">r</span></div><div class="v">${x}</div><div class="i">1</div></div>
    </div>
    <p class="small">· <code>${x - 2} &lt; ${x}</code> 运行正常，中点肯定不是首个报错版本 → 排除 0，保留右侧 <code>[1, 1]</code>（<code>l = mid + 1</code>）。<br>
    · 再看 <code>q = [${x}, ${x + 15}]</code>，<code>mid = 0</code>，<code>q[0] = ${x} ≥ ${x}</code>：中点本身<b>可能就是第一个报错版本</b>，必须留在区间里 → 保留左侧含中点 <code>[0, 0]</code>（<code>r = mid</code>）。</p>
    <div class="actions" style="margin-top:10px"><button class="btn sm" data-act="walkTwoClose">看懂了，回到原题</button></div>
  </div>`;

  const sec3Part = () => {
    const st = walkState();
    const { w, ds, q, x, run, step, ended, cur, mode, isShrunk, nl, nr, showL, showR } = st;
    const guided = ds.scaffold === 'guided';
    const showMid = (!ended && !isShrunk) ? cur.mid : null;

    // 选「已经找到」时，在原数组当前活跃左侧 [cur.l, cur.mid - 1] 上标出更早的达标位置
    const earlierIdx = (cur && w.state === 'wrong' && w.picked === 'found' && cur.c)
      ? q.findIndex((v, idx) => idx >= cur.l && idx < cur.mid && v >= x) : -1;

    // 主动陪伴下，示范模式首次遇到重复目标值时温和邀请预测
    const hasDupHere = cur && q[cur.mid] === x && ((cur.mid > 0 && q[cur.mid - 1] === x) || (cur.mid + 1 < q.length && q[cur.mid + 1] === x));
    const showDupInvite = mode === 'demo' && !ended && w.state === 'ask' && hasDupHere
      && A.profile().remindMode === 'proactive' && !A.U.proDismissed['walk-dup'] && !A.hasActivePro?.('walkDup');
    if (showDupInvite) A.U.pro.walkDup = 'show';
    else if (A.U.pro.walkDup === 'show') delete A.U.pro.walkDup;

    // 推演反馈区
    let panel = '';
    if (ended) {
      const hit = q[run.l] >= x;
      const prevIdx = hit && run.l > 0 ? run.l - 1 : -1;
      const nextDs = ds.id === 'main' ? 'dup2' : ds.id === 'dup2' ? 'allFail' : ds.id === 'allFail' ? 'allPass' : ds.id === 'allPass' ? 'single' : 'main';
      const proofNote = hit
        ? (q.length === 1
          ? `只有 1 个提交版本，初始就有 <code>l == r == 0</code>，无需进入循环，直接检查 <code>q[0] = ${q[0]} ms ≥ ${x}</code> 即可。`
          : prevIdx >= 0
            ? `版本 <b>v${run.l}</b>（<b>${q[run.l]} ms ≥ ${x}</b>）紧挨着前一个正常版本 v${prevIdx}（<b>${q[prevIdx]} ms &lt; ${x}</b>），正好构成报错分界${q[run.l] !== x ? `——耗时里没有刚好 ${x} ms，也能准确锁定分界` : ''}。`
            : `版本 <b>v0</b>（<b>${q[0]} ms ≥ ${x}</b>）前面没有更早的提交，它就是第一个引入 Bug 的版本。`)
        : `但 <code>q[${run.l}] = ${q[run.l]} ms &lt; ${x}</code>——<b>这组提交全部正常运行（没有 Bug）！</b>循环结束只停在最后剩下的位置，必须再检查一次 <code>q[l] &gt;= ${x}</code>。`;
      panel = `<div class="walk-fb ${hit ? 'ok' : 'warn'}">
        <b>${hit ? `锁定第一个报错版本：v${run.l}（下标 ${run.l}，${q[run.l]} ms）` : `全部版本正常：停在 v${run.l}（${q[run.l]} ms < ${x}）`}</b>
        <p>${proofNote}</p>
        <div class="actions" style="margin-top:10px">
          ${ds.id === 'main'
            ? '<button class="btn sm" data-act="walkDs" data-ds="dup2" data-solo="1">换一组新数据独立试试</button>'
            : `<button class="btn sm" data-act="walkDs" data-ds="${nextDs}"${nextDs === 'dup2' ? ' data-solo="1"' : ''}>试试「${D.DEMO_SCORES[nextDs].label}」</button>`}
          <button class="btn sm ghost" data-act="walkReset">再练一遍当前数据</button>
        </div>
      </div>`;
    } else if (w.twoElem) {
      panel = twoElemMini(x);
    } else if (w.state === 'wrong' && w.counter) {
      const ce = buildCounterExample(q, x, cur);
      panel = `<div class="counter-box">
        <div class="cb-h"><span class="tag red">${ce.kind === 'contrast' ? '换一组对照' : '直接看后果'}</span><b>${ce.title}</b></div>
        <p class="small">${ce.lead}</p>
        <div class="cells fit-grid" style="--n:${ce.arr.length}">${ce.arr.map((val, i) => {
          const out = i < ce.keepL || i > ce.keepR;
          const isDrop = i === ce.dropIdx;
          const ptr = isDrop ? '<span class="ptr ptr-warn">被丢掉!</span>'
            : i === ce.keepL && ce.keepR >= ce.keepL ? '<span class="ptr ptr-lr">l</span>'
            : i === ce.keepR && ce.keepR >= ce.keepL ? '<span class="ptr ptr-lr">新r</span>' : '';
          return `<div class="cell${out ? ' out' : ''}${isDrop ? ' warn-cell' : ''}"><div class="p">${ptr}</div><div class="v">${val}</div><div class="i">${i}</div></div>`;
        }).join('')}</div>
        <p class="small">${ce.keepR < ce.keepL
          ? `保留左侧不含中点得到空区间，下标 ${ce.dropIdx}（${ce.arr[ce.dropIdx]} ms）直接被扔掉！`
          : `若只保留 <code>[${ce.keepL}, ${ce.keepR}]</code>，下标 ${ce.dropIdx}（${ce.arr[ce.dropIdx]} ms）就被永久排除了！`}</p>
        <div class="actions" style="margin-top:10px"><button class="btn sm" data-act="walkRetry">回到原题继续</button></div>
      </div>`;
    } else if (w.state === 'wrong') {
      let msg = '';
      if (w.picked === 'found') {
        msg = earlierIdx >= 0
          ? `版本 v${cur.mid} 的耗时是 ${q[cur.mid]} ms，但原数组标红的<b>版本 v${earlierIdx}（${q[earlierIdx]} ms）</b>排在它前面也报错了！只看中点还不能停。`
          : !cur.c
            ? `版本 v${cur.mid} 只有 ${q[cur.mid]} ms，还没触发 ${x} ms 告警，不是要找的位置。`
            : `程序这一步只检查了版本 v${cur.mid}（${q[cur.mid]} ms），区间左侧 <code>[${cur.l}, ${cur.mid - 1}]</code> 还没有排除，必须继续缩小区间才能确认前面没有更早的报错版本。`;
      } else if (w.picked === 'keepRight' && cur.c) {
        msg = `<code>q[${cur.mid}] = ${q[cur.mid]} ≥ ${x}</code>，版本 v${cur.mid} 已经超时报错。它右边提交更晚，不可能出现「排在它前面的首个报错版本」。`;
      } else if (!cur.c) {
        msg = `<code>q[${cur.mid}] = ${q[cur.mid]} &lt; ${x}</code>，连中点都运行正常，它左侧版本耗时更低或相等，应该连中点一起排除，去右边找。`;
      } else {
        msg = '再想想：中点本身是否可能是首个报错版本？哪一侧一定不可能包含答案？';
      }
      const expText = cur.c
        ? `因为 <code>q[${cur.mid}] = ${q[cur.mid]} ≥ ${x}</code>，第一个报错版本要么就是下标 ${cur.mid}，要么在它左边，所以<b>保留左侧含中点</b> <code>[${cur.l}, ${cur.mid}]</code>（<code>r = mid</code>）。`
        : `因为 <code>q[${cur.mid}] = ${q[cur.mid]} &lt; ${x}</code>，下标 ${cur.mid} 及其左侧都正常，所以<b>保留右侧</b> <code>[${cur.mid + 1}, ${cur.r}]</code>（<code>l = mid + 1</code>）。`;
      panel = `<div class="walk-fb warn">
        <p>${msg}</p>
        ${w.explain ? `<p class="walk-exp">${expText}</p>` : ''}
        <div class="actions" style="margin-top:10px">
          <button class="btn sm" data-act="walkRetry">再试一次</button>
          ${w.explain ? '<button class="btn sm ghost" data-act="walkReveal">直接应用这一步</button>' : '<button class="btn sm ghost" data-act="walkExplain">看解释</button>'}
        </div>
      </div>`;
    } else if (w.state === 'correct') {
      const actFmt = cur.act.replace('=', ' = ').replace(/([+-])/, ' $1 ');
      let headTxt = w.picked ? '判断正确！' : '本轮示范：';
      let reason = '';
      if (w.foundEarly) {
        headTxt = '判断没错，答案已经能确定！';
        reason = cur.mid === 0
          ? `版本 v0（${q[0]} ms ≥ ${x}）前面已经没有更早的提交了，它一定是首个报错版本。标准模板 <code>while (l &lt; r)</code> 为了统一收尾，会再执行一次 <code>r = mid = 0</code>，让 <code>l == r == 0</code> 结束循环。`
          : `下标 ${cur.mid} 左侧的位置在前面已经全部排除，所以 <code>q[${cur.mid}] = ${q[cur.mid]} ≥ ${x}</code> 一定是答案。标准模板会再执行一次 <code>r = mid = ${cur.mid}</code>，把区间收成 <code>[${nl}, ${nr}]</code> 统一退出。`;
      } else {
        reason = cur.c
          ? `<code>q[${cur.mid}] = ${q[cur.mid]} ≥ ${x}</code>，中点本身可能是首个报错版本，右边全部排除 → 执行 <code>${actFmt}</code>，区间从 <code>[${cur.l}, ${cur.r}]</code> 收缩为 <code>[${nl}, ${nr}]</code>。`
          : `<code>q[${cur.mid}] = ${q[cur.mid]} &lt; ${x}</code>，中点及其左侧全部正常，连中点一起排除 → 执行 <code>${actFmt}</code>，区间从 <code>[${cur.l}, ${cur.r}]</code> 收缩为 <code>[${nl}, ${nr}]</code>。`;
      }
      panel = `<div class="walk-fb ok">
        <div class="walk-step-tag"><b>${headTxt}</b> 执行 <code>${actFmt}</code>，区间变为 <code>[${nl}, ${nr}]</code></div>
        <p>${reason}</p>
        <div class="actions" style="margin-top:10px">
          <button class="btn sm" data-act="walkNext">${step + 1 >= run.steps.length ? '查看最终位置' : '进入下一轮'}${A.icon('arrow', 15)}</button>
        </div>
      </div>`;
    }

    const ptrBadges = (i, l, mid, r, earlier, prevProof) => {
      if (earlier) return `<span class="ptr ptr-warn">更早的${q[i]}</span>`;
      if (prevProof) return `<span class="ptr ptr-lr">&lt;${x}</span>`;
      const lr = [i === l ? 'l' : '', i === r ? 'r' : ''].filter(Boolean).join('·');
      const parts = [];
      if (lr) parts.push(`<span class="ptr ptr-lr">${lr}</span>`);
      if (i === mid) parts.push('<span class="ptr ptr-mid">mid</span>');
      return parts.join('');
    };

    const choicesHtml = (!ended && mode === 'try' && w.state !== 'correct' && !w.counter && !w.twoElem) ? (() => {
      const opts = [
        ['keepLeftMid', '1', '保留左侧含中点', `[${cur.l}, ${cur.mid}]`, cur.l, cur.mid],
        ['keepLeftNoMid', '2', '排除中点找左边', cur.mid > cur.l ? `[${cur.l}, ${cur.mid - 1}]` : '空区间', cur.l, cur.mid - 1],
        ['keepRight', '3', '保留右侧', `[${cur.mid + 1}, ${cur.r}]`, cur.mid + 1, cur.r],
        ['found', '4', '已经找到', `停在下标 ${cur.mid}`, cur.mid, cur.mid],
      ];
      const promptQ = hasDupHere ? `中点也是 ${x} ms（报错），可以停了吗？`
        : cur.c ? `中点 ${q[cur.mid]} ≥ ${x} ms（报错），下一步保留哪段？`
        : `中点 ${q[cur.mid]} < ${x} ms（正常），下一步保留哪段？`;
      const showGuide = !A.guideSeen?.('walk');
      const guideTip = showGuide ? `<div class="guide-tip" role="note"><span class="gt-badge"><i class="new-dot" aria-hidden="true"></i>互动提示</span><span>悬停或聚焦选项预览区间，点选或按 <b>1–4</b> 提交判断（不计分）。</span><button data-act="guideDismiss" data-k="walk">知道了</button></div>` : '';
      return `<div class="walk-choices" role="group" aria-label="选择下一步保留的区间">
        ${guideTip}
        <div class="wc-head"><b>${promptQ}</b><span class="faint small">按 1 ~ 4 或点选</span></div>
        <div class="wc-grid">${opts.map(([id, key, label, rng, pl, pr]) =>
          `<button type="button" class="wc-btn${w.picked === id ? ' picked' : ''}" data-act="walkPick" data-v="${id}" data-prev-l="${pl}" data-prev-r="${pr}">
            <span class="wc-k">${key}</span><b>${label}</b>${guided ? `<span class="mono small">${rng}</span>` : ''}
          </button>`).join('')}</div>
      </div>`;
    })() : '';

    const proTwo = A.U.pro.walkTwo === 'show' && !w.twoElem ? A.pro({
      aiKey: 'walkTwo',
      why: '这一步连续选错了两次',
      text: '要不要先看一个只有两个数的最小例子，弄清什么时候保留中点，再回到这组数据？',
      acts: [['看两个数的例子', 'walkTwoOpen', '', ''], ['自己想想', 'prox', ' data-k="walkTwo" data-dk="walk-two"']],
    }) : '';

    // 示范模式在重复值处邀请：只保留次操作“我来猜一次”，避免与底部主按钮“继续示范”重名混淆
    const proDup = showDupInvite && !proTwo ? A.pro({
      why: `第一次遇到重复的 ${x} ms`,
      text: `中点正好是 ${x} ms，旁边还有相同的 ${x} ms。要不要自己先猜一次，或者继续点下方示范？`,
      acts: [['我来猜一次', 'walkTryNow', '', 'ghost'], ['不用了', 'prox', ' data-k="walkDup" data-dk="walk-dup"', 'plain']],
    }) : '';

    const painTwoBtn = A.profile().survey?.pain === 'boundary' && !ended && !w.twoElem
      ? '<button class="btn plain sm" data-act="walkTwoOpen">看两个数小例</button>' : '';

    const midAttn = !ended && !isShrunk && w.state === 'ask' && !A.tour;
    const centerAct = ended ? ''
      : isShrunk ? `<button class="btn sm" data-act="walkNext">${step + 1 >= run.steps.length ? '查看最终位置' : '下一轮'}${A.icon('arrow', 14)}</button>`
      : mode === 'demo' ? `<button class="btn sm" data-act="walkReveal">继续示范${A.icon('arrow', 14)}</button>`
      : `<button class="btn sm ghost" data-act="walkReveal">看这一步</button>`;

    const moreVariants = ['allFail', 'allPass', 'single'];
    const isMoreActive = moreVariants.includes(ds.id);
    const hitEnd = ended && q[run.l] >= x;
    const prevProofIdx = hitEnd && run.l > 0 ? run.l - 1 : -1;

    const earlierArc = earlierIdx >= 0 && cur ? (() => {
      const x1 = ((earlierIdx + 0.5) / q.length) * 100;
      const x2 = ((cur.mid + 0.5) / q.length) * 100;
      const xm = (x1 + x2) / 2;
      return `<svg class="walk-link-arc" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="M ${x2} 20 Q ${xm} 2 ${x1} 20" fill="none" stroke="var(--seal)" stroke-width="1.35"/></svg>`;
    })() : '';

    return sec(3, '每轮到底保留哪一段？', `
      <div class="walk-top">
        <div class="walk-mode">
          <span>学习方式</span>
          <span class="seg" role="group" aria-label="推演学习方式">
            <button class="${mode === 'demo' ? 'on' : ''}" data-act="setStudyMode" data-v="demo" aria-pressed="${mode === 'demo'}">先看示范</button>
            <button class="${mode === 'try' ? 'on' : ''}" data-act="setStudyMode" data-v="try" aria-pressed="${mode === 'try'}">自己试试</button>
          </span>
          ${w.soloMode && A.profile().studyMode === 'demo' ? '<span class="tag blue">本次独立试练</span>' : ''}
        </div>
        <div class="walk-ds" role="group" aria-label="切换推演数据">
          <button class="ds-btn${ds.id === 'main' ? ' on' : ''}${w.solvedDs.main ? ' done' : ''}" data-act="walkDs" data-ds="main">主例题</button>
          <button class="ds-btn${ds.id === 'dup2' ? ' on' : ''}${w.solvedDs.dup2 ? ' done' : ''}" data-act="walkDs" data-ds="dup2" data-solo="1">换数据独立练</button>
          <div class="ds-more-wrap">
            <button class="ds-btn${isMoreActive ? ' on' : ''}" data-act="walkDsMenu" aria-expanded="${!!w.dsMenuOpen}" aria-haspopup="menu">${isMoreActive ? ds.label : '更多边界'} ▾</button>
            <div class="ds-more-menu" role="menu"${w.dsMenuOpen ? '' : ' hidden'}>
              ${moreVariants.map((id) => {
                const it = D.DEMO_SCORES[id];
                return `<button role="menuitem" class="${ds.id === id ? 'on' : ''}" data-act="walkDs" data-ds="${id}">${it.label}${w.solvedDs[id] ? ' ✓' : ''}</button>`;
              }).join('')}
            </div>
          </div>
          <button class="ds-btn focus-toggle-btn${A.U.walkFocus ? ' on' : ''}" data-act="walkFocusToggle" aria-pressed="${!!A.U.walkFocus}">${A.U.walkFocus ? '退出专注' : '专注模式'}</button>
        </div>
      </div>
      <div class="viz walk-stage">
        <header class="walk-stage-head">
          <h3>定位第一个超时报错（≥ ${x} ms）的代码版本</h3>
          <p class="walk-sub">${ds.note}</p>
          <div class="range-summary" aria-live="polite">
            <span class="rs-pill">${ended ? `排查完成（共 ${run.steps.length} 轮）` : `第 ${step + 1} 轮`}</span>
            <span class="mono">区间 [${showL}, ${showR}]</span>
            ${!ended && !isShrunk ? `<span class="rs-mid mono">mid = ${cur.mid} → ${q[cur.mid]} ms${guided ? (cur.c ? '（≥ ' + x + ' 超标）' : '（< ' + x + ' 正常）') : ''}</span>` : ''}
          </div>
        </header>
        <div class="array-stage">
          ${earlierArc}
          <div class="cells fit-grid" data-walk-cells style="--n:${q.length}">${q.map((val, i) => {
            const out = (i < showL || i > showR) && i !== prevProofIdx;
            const isMid = i === showMid;
            const isEarlier = i === earlierIdx;
            const isPrevProof = i === prevProofIdx;
            const endCls = ended && i === run.l ? (hitEnd ? ' hit-cell' : ' warn-cell') : '';
            return `<div class="cell${out ? ' out' : ''}${isMid ? ' mid' : ''}${isMid && midAttn ? ' mid-attn' : ''}${isEarlier ? ' warn-cell' : ''}${isPrevProof ? ' adj-proof' : ''}${endCls}" data-ci="${i}">
              <div class="p">${ptrBadges(i, showL, showMid, showR, isEarlier, isPrevProof)}</div><div class="v">${val}</div><div class="i">${i}</div></div>`;
          }).join('')}</div>
          <div class="range-track" aria-hidden="true"><span class="range-bar${isShrunk ? ' is-shrunk-bar' : ''}" data-l="${showL}" data-r="${showR}" data-n="${q.length}" style="--l:${showL};--r:${showR};--n:${q.length}"></span></div>
        </div>
        ${choicesHtml}
        ${panel}
        ${proTwo}${proDup}
        <div class="walk-bar-wrap">
          <div class="walk-bar" role="toolbar" aria-label="推演步骤控制">
            <button class="btn sm plain" data-act="walkPrev"${step === 0 && w.state !== 'correct' ? ' disabled' : ''}>${A.icon('back', 14)}上一步</button>
            ${centerAct}
            <button class="btn sm plain" data-act="walkReset">重新演示</button>
            ${painTwoBtn}
          </div>
        </div>
      </div>
      ${ask('keep_mid', 'dup_value')}`, A.U.walkFocus ? 'is-focus-stage' : '');
  };

  /* ---------- 第 4 节：这条语句让哪个端点移动？（真实连续两轮） ---------- */
  A.acts.sec4Branch = (d) => { A.U.sec4.activeBranch = d.v === 'else' ? 'else' : 'if'; };
  A.acts.sec4Pick = (d) => {
    const s = A.U.sec4;
    s[d.k] = d.v;
    s.activeBranch = d.k === 'elseAct' ? 'else' : 'if';
    const wrong = (d.k === 'ifAct' && d.v !== 'r=mid') || (d.k === 'elseAct' && d.v !== 'l=mid+1');
    if (wrong) {
      s.wrongStreak = (s.wrongStreak || 0) + 1;
      if (s.wrongStreak >= 2 && A.profile().remindMode !== 'manual' && !A.U.proDismissed['sec4-two'] && !A.hasActivePro?.('sec4Two')) {
        A.U.pro.sec4Two = 'show';
        K.note(A.S, 'proactive', '主动介入：代码更新语句连续两次选错，提议用两个数对照');
        A.requestNudge?.('sec4Two', 'sec4Two', `第4节把判断写成代码：当前演示 ${s.activeBranch} 分支（${s.activeBranch === 'if' ? 'q[mid]>=60 成立' : 'q[mid]<60 不成立'}），学生连续第 ${s.wrongStreak} 次选错，本次误选语句：${d.v}。`);
      }
    } else {
      s.wrongStreak = 0;
      delete A.U.pro.sec4Two;
    }
  };
  A.acts.sec4TwoOpen = () => { A.U.sec4.twoElem = true; A.U.pro.sec4Two = 'done'; A.U.proDismissed['sec4-two'] = true; };
  A.acts.sec4TwoClose = () => { A.U.sec4.twoElem = false; };

  const sec4Part = () => {
    const q = MAIN_SCORES(), s = A.U.sec4;
    const branch = s.activeBranch || 'if';
    const isElse = branch === 'else';
    // 真实连续两轮：
    // 第 1 轮（if 成立）：[0, 7]，mid = 3，q[3] = 60 >= 60 → r = mid → [0, 3]
    // 第 2 轮（else 不成立）：[0, 3]，mid = 1，q[1] = 55 < 60 → l = mid + 1 → [2, 3]
    let baseL = isElse ? 0 : 0, baseR = isElse ? 3 : 7, midIdx = isElse ? 1 : 3;
    let previewL = baseL, previewR = baseR, hl = { 3: 'hi is-focus-line' }, fbCls = '';
    let dropCells = [], dropLabel = '', okFocusIdx = -1;
    let note = isElse
      ? '<b>第 2 轮（else 分支）：</b>当前区间 <code>[0, 3]</code>，<code>mid = 1</code>，<code>q[1] = 55 &lt; 60</code>（不成立）。选一条语句，看哪一端移动。'
      : '<b>第 1 轮（if 分支）：</b>当前区间 <code>[0, 7]</code>，<code>mid = 3</code>，<code>q[3] = 60 ≥ 60</code>（成立）。选一条语句，看哪一端移动。';

    if (!isElse && s.ifAct) {
      if (s.ifAct === 'r=mid') {
        previewL = 0; previewR = 3; hl = { 4: 'hi-ok is-focus-line' }; fbCls = 'ok'; okFocusIdx = 3;
        note = '<b>第 1 轮正确！</b><code>q[3] = 60 ≥ 60</code> 成立，执行 <code>r = mid</code>，区间从 <code>[0, 7]</code> 收缩为 <code>[0, 3]</code>，下标 3 的 60 留在区间里。'
          + (!s.elseAct ? ' 现在可以在下面选第 2 轮的 <code>else</code> 分支。' : '');
      } else if (s.ifAct === 'r=mid-1') {
        previewL = 0; previewR = 2; hl = { 4: 'hi-warn is-focus-line' }; fbCls = 'warn'; dropCells = [3]; dropLabel = '被漏掉!';
        note = '<b>会漏掉版本 v3！</b>写 <code>r = mid - 1</code> 会把中点 v3（60 ms）排除出 <code>[0, 2]</code>；一旦 v2 运行正常，真正首个出错版本就丢了。';
      } else {
        previewL = 4; previewR = 7; hl = { 4: 'hi-warn is-focus-line' }; fbCls = 'warn'; dropCells = [2, 3]; dropLabel = '被丢弃!';
        note = '<b>漏掉了 v2 和 v3！</b>写 <code>l = mid + 1</code> 保留了右侧 <code>[4, 7]</code>，把更早报错的 v2、v3 全扔掉了。';
      }
    } else if (isElse && s.elseAct) {
      if (s.elseAct === 'l=mid+1') {
        previewL = 2; previewR = 3; hl = s.ifAct === 'r=mid' ? { 4: 'hi-ok', 5: 'hi-ok is-focus-line' } : { 5: 'hi-ok is-focus-line' }; fbCls = 'ok'; okFocusIdx = 2;
        note = '<b>第 2 轮正确！</b>在 <code>[0, 3]</code> 里 <code>q[1] = 55 &lt; 60</code> 不成立，执行 <code>l = mid + 1</code>，左端点从 0 移到 2，区间收缩为 <code>[2, 3]</code>。'
          + (s.ifAct === 'r=mid' ? ' 两条分支都已通过真实两轮验证！' : '');
      } else if (s.elseAct === 'l=mid') {
        previewL = 1; previewR = 3; hl = { 5: 'hi-warn is-focus-line' }; fbCls = 'warn'; dropCells = [1]; dropLabel = '未排除!';
        note = '<b>多留了正常版本 v1！</b><code>q[1] = 55 &lt; 60</code> 绝对不是故障起点，写 <code>l = mid</code> 不仅没有排除 v1，只剩两个版本时还会死循环。';
      } else {
        previewL = 0; previewR = 0; hl = { 5: 'hi-warn is-focus-line' }; fbCls = 'warn'; dropCells = [2, 3]; dropLabel = '被丢弃!';
        note = '<b>漏掉了 v2 和 v3！</b><code>q[1] = 55 ms</code> 正常，往左缩成 <code>[0, 0]</code>（42 ms）会把报错的 v2、v3 全排除掉。';
      }
    }
    const sec4Unpicked = (!isElse && !s.ifAct) || (isElse && !s.elseAct);

    const proTwo = A.U.pro.sec4Two === 'show' && !s.twoElem ? A.pro({
      aiKey: 'sec4Two',
      why: '更新语句连续选错两次',
      text: '要不要用一个只有两个数的例子，快速核对「什么时候动 r、什么时候动 l」？',
      acts: [['看两个数的例子', 'sec4TwoOpen', '', ''], ['自己想想', 'prox', ' data-k="sec4Two" data-dk="sec4-two"']],
    }) : '';

    return sec(4, '这条语句让哪个端点移动？', `
      <p>沿着上一节的<b>连续两轮</b>把判断写成代码：第 1 轮比较 <code>q[3] = 60 ≥ 60</code>，第 2 轮比较 <code>q[1] = 55 &lt; 60</code>。点击任意一条分支，观察数组与代码行同步变化。</p>
      <div class="viz walk-stage">
        <div class="viz-ctl" style="margin-bottom:10px">
          <span>当前演示轮次</span>
          <span class="seg" role="group" aria-label="切换代码对应轮次">
            <button class="${!isElse ? 'on' : ''}" data-act="sec4Branch" data-v="if">第 1 轮：[0, 7] · q[3]=60 (if)</button>
            <button class="${isElse ? 'on' : ''}" data-act="sec4Branch" data-v="else">第 2 轮：[0, 3] · q[1]=55 (else)</button>
          </span>
        </div>
        <div class="code-array-split">
          <div class="cas-array">
            <div class="range-summary" aria-live="polite" style="margin-top:0;margin-bottom:8px">
              <span class="rs-pill">${isElse ? '第 2 轮（else）' : '第 1 轮（if）'}</span>
              <span class="mono">原区间 [${baseL}, ${baseR}] → [${previewL}, ${previewR}]</span>
              <span class="rs-mid mono">mid = ${midIdx} (${q[midIdx]} ms)</span>
            </div>
            <div class="array-stage">
              <div class="cells fit-grid" style="--n:${q.length}">${q.map((val, i) => {
                const lr = [i === previewL ? 'l' : '', i === previewR ? 'r' : ''].filter(Boolean).join('·');
                const isDrop = dropCells.includes(i);
                const isOkFocus = i === okFocusIdx;
                const isMidFocus = sec4Unpicked && i === midIdx;
                const ptr = isDrop
                  ? `<span class="ptr ptr-warn">${dropLabel}</span>`
                  : `${lr ? `<span class="ptr ptr-lr">${lr}</span>` : ''}${i === midIdx ? '<span class="ptr ptr-mid">mid</span>' : ''}`;
                const lfCls = isDrop ? ' warn-cell lf-box lf-warn'
                  : isOkFocus ? ' lf-box lf-ok'
                  : isMidFocus ? ' mid-attn lf-box lf-mid' : '';
                return `<div class="cell${i < previewL || i > previewR ? ' out' : ''}${i === midIdx ? ' mid' : ''}${lfCls}"><div class="p">${ptr}</div><div class="v">${val}</div><div class="i">${i}</div></div>`;
              }).join('')}</div>
              <div class="range-track" aria-hidden="true"><span class="range-bar${fbCls === 'ok' ? ' is-shrunk-bar' : ''}" data-l="${previewL}" data-r="${previewR}" data-n="${q.length}" style="--l:${previewL};--r:${previewR};--n:${q.length}"></span></div>
            </div>
            <div class="code-pick">
              <div class="cp-row${!isElse ? ' active-row' : ''}"><span>第 1 轮 <code>if (q[mid] &gt;= 60)</code>：</span>
                <span class="seg">${[['r=mid', 'r = mid'], ['r=mid-1', 'r = mid - 1'], ['l=mid+1', 'l = mid + 1']].map(([v, t]) =>
                  `<button class="${s.ifAct === v ? 'on' : ''}" data-act="sec4Pick" data-k="ifAct" data-v="${v}">${t}</button>`).join('')}</span></div>
              <div class="cp-row${isElse ? ' active-row' : ''}"><span>第 2 轮 <code>else</code>（<code>q[mid] &lt; 60</code>）：</span>
                <span class="seg">${[['l=mid+1', 'l = mid + 1'], ['l=mid', 'l = mid'], ['r=mid-1', 'r = mid - 1']].map(([v, t]) =>
                  `<button class="${s.elseAct === v ? 'on' : ''}" data-act="sec4Pick" data-k="elseAct" data-v="${v}">${t}</button>`).join('')}</span></div>
            </div>
            <div class="walk-fb ${fbCls}" style="margin-top:12px">${note}</div>
            ${s.twoElem ? `<div class="counter-box two-mini" style="margin-top:12px"><b>两个数核对：</b>看 <code>[58, 60]</code>，<code>mid = 0</code>，<code>58 &lt; 60</code> → 走 <code>else</code>，必须 <code>l = mid + 1</code> 才能跳到 1；看 <code>[60, 75]</code>，<code>mid = 0</code>，<code>60 ≥ 60</code> → 走 <code>if</code>，用 <code>r = mid</code> 留住 0。<div class="actions" style="margin-top:8px"><button class="btn sm" data-act="sec4TwoClose">知道了</button></div></div>` : ''}
            ${proTwo}
          </div>
          <div class="cas-code">
            <div class="cas-code-h"><span>同步高亮代码</span><button class="btn sm plain" data-act="sec" data-i="2">回看第 3 节推演</button></div>
            ${A.code(D.TPL1, hl)}
          </div>
        </div>
      </div>
      <details class="fold" data-fold="sec4-anno"${A.U.folds['sec4-anno'] ? ' open' : ''}>
        <summary>展开完整逐行注释（第 1 ~ 7 行）</summary>
        <div class="fold-b">
          <ol class="line-notes">
            <li><b>第 1 行</b><span><code>l = 0, r = n - 1</code>：查找范围初始覆盖整个数组</span></li>
            <li><b>第 2 行</b><span><code>while (l &lt; r)</code>：只要范围里不止一个位置，就继续缩小</span></li>
            <li><b>第 3 行</b><span><code>int mid = l + r &gt;&gt; 1</code>：取中间位置，<code>&gt;&gt; 1</code> 表示除以 2 并向下取整</span></li>
            <li><b>第 4 行</b><span><code>if (q[mid] &gt;= x) r = mid</code>：中点已满足条件，答案是 mid 或在它左边，保留 mid</span></li>
            <li><b>第 5 行</b><span><code>else l = mid + 1</code>：中点不满足条件，答案一定在它右边，排除 mid</span></li>
            <li><b>第 7 行</b><span><code>cout &lt;&lt; l</code>：循环结束时 <code>l == r</code>；若题目不保证一定存在，后面还要再查 <code>q[l]</code></span></li>
          </ol>
        </div>
      </details>
      ${ask('tpl', 'loop_end')}`);
  };

  /* 推演按钮悬停/聚焦预览保留区间 + 键盘 1~4 快捷键 */
  const applyPreview = (btn) => {
    const box = document.querySelector('[data-walk-cells]');
    if (!box) return;
    const pl = btn ? Number(btn.dataset.prevL) : null;
    const pr = btn ? Number(btn.dataset.prevR) : null;
    box.querySelectorAll('[data-ci]').forEach((cell) => {
      const i = Number(cell.dataset.ci);
      cell.classList.toggle('prev-keep', pl !== null && i >= pl && i <= pr);
      cell.classList.toggle('prev-drop', pl !== null && (i < pl || i > pr));
    });
  };
  document.addEventListener('mouseover', (e) => {
    const btn = e.target?.closest?.('[data-act="walkPick"]');
    if (btn) applyPreview(btn);
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target?.closest?.('[data-act="walkPick"]')) applyPreview(null);
  });
  document.addEventListener('focusin', (e) => {
    const btn = e.target?.closest?.('[data-act="walkPick"]');
    if (btn) applyPreview(btn);
  });
  document.addEventListener('focusout', (e) => {
    if (e.target?.closest?.('[data-act="walkPick"]')) applyPreview(null);
  });
  document.addEventListener('keydown', (e) => {
    if (A.tour || A.isModalDrawer?.() || A.onboard?.isActive?.() || A.S.stage !== 'material' || A.S.lessonIndex !== 2) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    const map = { '1': 'keepLeftMid', '2': 'keepLeftNoMid', '3': 'keepRight', '4': 'found' };
    const v = map[e.key];
    if (!v || walkEffectiveMode(A.U.walk) !== 'try' || A.U.walk.state === 'correct' || A.U.walk.counter || A.U.walk.twoElem) return;
    e.preventDefault();
    if (A.acts.walkPick({ v }) !== false) { A.save(); A.render(); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (A.U?.walk?.dsMenuOpen && !e.target?.closest?.('.ds-more-wrap')) {
      A.U.walk.dsMenuOpen = false;
      A.render();
    }
  }, true);

  A.lesson.parts.push(sec1Part, sec2Part, sec3Part, sec4Part);
})();
