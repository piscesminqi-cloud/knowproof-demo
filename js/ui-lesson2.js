/* 知证 KnowProof · 02 学习（下）：讲解 5 ~ 8 节、目录、起点切换与页面组装 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc, { ask, sec, callout, parts } = A.lesson;
  const TOC = A.lesson.titles = [
    '定位首个报错版本', '什么时候能用二分', '每轮保留哪一段', '把判断写成代码',
    '两种边界对照', '排查常见错误', '为什么这么快', '独立应用与小结',
  ];
  const strip = (q, ok, cut) => `<div class="strip fit-strip" role="img" aria-label="分界线示意">${q.map((v, i) => `${i === cut ? '<u></u>' : ''}<i class="${ok(v) ? 'y' : ''}">${v}</i>`).join('')}</div>`;
  const rounds = (rows) => `<div class="lesson-table"><table class="trace"><thead><tr><th>轮次</th><th>l</th><th>r</th><th>mid</th><th>q[mid]</th><th>执行</th></tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  /* ---------- 第 5 节：取整方向为什么不同？（分步复现死循环 + 同数据同区间修复） ---------- */
  const SEC5_CODE_FIRST = `int mid = l + r >> 1;
if (check(mid)) r = mid;
else l = mid + 1;`;
  const SEC5_CODE_LAST_OK = `int mid = l + r + 1 >> 1;
if (check(mid)) l = mid;
else r = mid - 1;`;
  const SEC5_CODE_LAST_BUG = `int mid = l + r >> 1;
if (check(mid)) l = mid;
else r = mid - 1;`;

  const sec5Arr = (s) => (s.two ? [60, 75] : D.DEMO_SCORES.main.q);
  const sec5Run = (s, forcePlus) => {
    const q = sec5Arr(s), first = s.mode === 'first';
    const plus = forcePlus !== undefined ? forcePlus : s.plus;
    return K.runBinary({
      lo: 0, hi: q.length - 1, midPlus: first ? 0 : (plus ? 1 : 0),
      check: (m) => (first ? q[m] >= s.x : q[m] <= s.x),
      onTrue: first ? 'r=mid' : 'l=mid',
      onFalse: first ? 'l=mid+1' : 'r=mid-1',
    });
  };
  const sec5State = A.lesson.sec5State = () => {
    const s = A.U.sec5, q = sec5Arr(s), first = s.mode === 'first';
    const run = sec5Run(s), stuck = A.stuckAt(run);
    const max = run.verdict === 'TLE' ? stuck + 1 : run.steps.length;
    const step = Math.min(Math.max(0, s.step || 0), max);
    const ended = step >= max;
    const cur = run.steps[step] || null;
    const l = cur ? cur.l : run.l, r = cur ? cur.r : run.r;
    const mid = cur && !ended ? cur.mid : null;
    return { s, q, first, run, stuck, max, step, ended, cur, l, r, mid };
  };

  A.acts.sec5 = (d) => {
    const s = A.U.sec5;
    if (d.k === 'step') {
      if (d.v === 'next') {
        const run = sec5Run(s), stuck = A.stuckAt(run);
        if (run.verdict === 'TLE' && s.step >= stuck) {
          if ((s.bugPhase || 0) < 1) { s.step = stuck; s.bugPhase = 1; }
          else { s.step = stuck + 1; s.bugPhase = 2; }
        } else {
          s.step++;
        }
      } else if (d.v === 'prev') {
        if (s.bugPhase === 2) { s.bugPhase = 1; s.step = Math.max(0, s.step - 1); }
        else if (s.bugPhase === 1) { s.bugPhase = 0; s.step = Math.max(0, s.step - 1); }
        else s.step = Math.max(0, s.step - 1);
      } else {
        s.step = 0; s.bugPhase = 0; s.fixedNote = false;
      }
    } else if (d.k === 'mode') {
      s.mode = d.v; s.step = 0; s.bugPhase = 0; s.fixedNote = false;
      if (d.v === 'first') s.plus = true;
    } else if (d.k === 'x') {
      s.x = Number(d.v); s.step = 0; s.bugPhase = 0; s.fixedNote = false;
    } else if (d.k === 'two') {
      s.two = d.v === '1'; s.x = 60; s.step = 0; s.bugPhase = 0; s.fixedNote = false;
    } else if (d.k === 'bugNow') {
      A.markGuide?.('sec5Bug');
      // 保留当前数组和 x，直接定位到第一个卡住轮次并分步呈现（先重合 -> 再重复区间 -> 才揭晓修复）
      s.mode = 'last'; s.plus = false; s.fixedNote = false;
      const run = sec5Run(s, false);
      const st = A.stuckAt(run);
      if (st >= 0) {
        s.step = st;
        s.bugPhase = 1;
      } else {
        s.step = run.steps.length;
        s.bugPhase = 0;
      }
    } else if (d.k === 'bugNext') {
      const run = sec5Run(s, false);
      const st = A.stuckAt(run);
      s.step = st >= 0 ? st + 1 : run.steps.length;
      s.bugPhase = 2;
    } else if (d.k === 'fixPlus') {
      // 同数组、同初始区间复跑（保留 s.two 与 s.x 不变）
      s.plus = true; s.bugPhase = 0; s.fixedNote = true;
      const okRun = sec5Run(s, true);
      const bugRun = sec5Run(s, false);
      const st = A.stuckAt(bugRun);
      if (st >= 0 && okRun.steps[st]) {
        // 停在修复后的对应轮次，让观众直接看到 mid 往右移动了一格并成功收缩
        s.step = st;
      } else {
        s.step = 0;
      }
    }
  };

  const sec5Part = () => {
    const { s, q, first, run, stuck, step, ended, cur, l, r, mid } = sec5State();
    const cmp = first ? '≥' : '≤';
    const okFn = (v) => (first ? v >= s.x : v <= s.x);
    const cut = first ? q.findIndex(okFn) : (() => { let idx = -1; q.forEach((v, i) => { if (okFn(v)) idx = i; }); return idx + 1; })();

    const isStuck1 = !first && !s.plus && run.verdict === 'TLE' && s.bugPhase === 1 && stuck >= 0;
    const isStuck2 = !first && !s.plus && run.verdict === 'TLE' && (s.bugPhase === 2 || (ended && !isStuck1));
    const stStep = stuck >= 0 ? run.steps[stuck] : null;
    const showL = isStuck1 && stStep ? stStep.l : l;
    const showR = isStuck1 && stStep ? stStep.r : r;
    const showMid = isStuck1 && stStep ? stStep.mid : (isStuck2 && stStep ? stStep.mid : mid);

    const codeText = first ? SEC5_CODE_FIRST : (s.plus ? SEC5_CODE_LAST_OK : SEC5_CODE_LAST_BUG);
    const hl = {};
    if (isStuck1) { hl[1] = 'hi'; hl[2] = 'hi-warn'; }
    else if (isStuck2) { hl[1] = 'hi-warn'; hl[2] = 'hi-warn'; }
    else if (s.fixedNote && !ended) { hl[1] = 'hi-ok'; hl[cur && cur.c ? 2 : 3] = 'hi-ok'; }
    else if (cur) { hl[1] = 'hi'; hl[cur.c ? 2 : 3] = 'hi-ok'; }
    let codeHtml = A.code(codeText, hl);
    if (s.fixedNote && !first && s.plus) {
      codeHtml = codeHtml.replace('+ 1', '<mark class="sec5-plus1">+ 1</mark>');
    }
    const prevBugMid = s.fixedNote && !first && s.plus ? (() => {
      const bRun = sec5Run(s, false), bSt = A.stuckAt(bRun);
      return bSt >= 0 && bRun.steps[bSt] ? bRun.steps[bSt].mid : -1;
    })() : -1;

    let say = '';
    let inlineExtra = '';
    if (isStuck1 && stStep) {
      say = `<b>第 ${stuck + 1} 轮（去掉 +1）：</b>区间 <code>[${stStep.l}, ${stStep.r}]</code>，向下取整 <code>mid = (${stStep.l}+${stStep.r}) &gt;&gt; 1 = ${stStep.mid}</code>（与 <code>l</code> 重合）。执行 <code>l = mid = ${stStep.mid}</code> 后，<b>范围缩小了吗？</b>`;
      inlineExtra = `<div class="walk-fb warn sec5-inline-fb">
        <div class="sec5-stuck-row"><span>第 ${stuck + 1} 轮：<code>[${stStep.l}, ${stStep.r}]</code> → <code>mid = ${stStep.mid}</code> → <code>l = ${stStep.mid}</code> → <code>[${stStep.l}, ${stStep.r}]</code></span>
        <button class="btn sm" data-act="sec5" data-k="bugNext">再跑一轮看看${A.icon('arrow', 14)}</button></div>
      </div>`;
    } else if (isStuck2 && stStep) {
      const bl = stStep.l, br = stStep.r;
      const midBug = (bl + br) >> 1;
      const midOk = (bl + br + 1) >> 1;
      const okCond = q[midOk] <= s.x;
      const okNext = okCond ? `[${midOk}, ${br}]` : `[${bl}, ${midOk - 1}]`;
      const okAct = okCond ? `l = mid = ${midOk}` : `r = mid - 1 = ${midOk - 1}`;
      say = `<b>区间没变！</b>连续两轮都停在 <code>[${bl}, ${br}]</code>：<code>mid = ${midBug}</code> 始终与 <code>l</code> 重合，执行 <code>l = mid</code> 永远无法缩小范围。`;
      inlineExtra = `<div class="walk-fb warn sec5-inline-fb">
        <div class="sec5-dup-lines">
          <span>第 ${stuck + 1} 轮：<code>[${bl}, ${br}]</code> → <code>mid = ${midBug}</code> → <code>[${bl}, ${br}]</code></span>
          <span class="is-repeat">第 ${stuck + 2} 轮：<code>[${bl}, ${br}]</code> → <code>mid = ${midBug}</code> → <code>[${bl}, ${br}]</code>（区间没变）</span>
        </div>
        <div class="stuck-cmp compact-cmp">
          <div class="sc-col bad">
            <div class="sc-h"><span class="tag red">去掉 +1</span><code>l + r &gt;&gt; 1</code></div>
            <p><code>mid = ${midBug} == l</code> → <code>l = mid</code>，区间死锁在 <code>[${bl}, ${br}]</code></p>
          </div>
          <div class="sc-col good">
            <div class="sc-h"><span class="tag green">加回 +1</span><code>l + r + 1 &gt;&gt; 1</code></div>
            <p><code>mid = ${midOk}</code>（查 <code>q[${midOk}] = ${q[midOk]}</code>）→ <code>${okAct}</code> → 缩成 <code>${okNext}</code></p>
          </div>
        </div>
        <div class="actions" style="margin-top:10px">
          <button class="btn sm" data-act="sec5" data-k="fixPlus">加回 +1 再看（同一组数）${A.icon('arrow', 14)}</button>
        </div>
      </div>`;
    } else if (ended) {
      const hit = okFn(q[l]);
      const luckyNoLoop = !first && !s.plus && run.verdict === 'OK';
      say = luckyNoLoop
        ? `循环停在下标 <b>${l}</b>（耗时 ${q[l]} ms）。<b>注意：去掉 <code>+1</code> 只是在这组数据（x = ${s.x}）上碰巧跳过了只剩 2 个数的区间！</b>换 <code>x = 60</code> 或 2 个数 <code>[60, 75]</code> 就会立即死循环。<div class="actions" style="margin-top:8px"><button class="btn sm ghost" data-act="sec5" data-k="x" data-v="60">试 x = 60 复现死循环</button><button class="btn sm plain" data-act="sec5" data-k="two" data-v="1">用 2 个数 [60, 75] 复现</button></div>`
        : `循环结束，停在下标 <b>${l}</b>（耗时 ${q[l]} ms）。${hit ? `它就是${first ? '第一个' : '最后一个'} ${cmp} ${s.x} 的位置。` : `但 ${q[l]} 不满足 ${cmp} ${s.x}，数组里没有满足条件的位置。`}`;
    } else {
      const actFmt = cur.act.replace('=', ' = ').replace(/([+-])/, ' $1 ');
      const nl = cur.act === 'l=mid' ? cur.mid : cur.act === 'l=mid+1' ? cur.mid + 1 : cur.l;
      const nr = cur.act === 'r=mid' ? cur.mid : cur.act === 'r=mid-1' ? cur.mid - 1 : cur.r;
      say = `${s.fixedNote ? '<b>已加回 +1（同数组复跑）：</b>' : ''}第 ${step + 1} 轮：区间 <code>[${l}, ${r}]</code>，<code>mid = ${mid}</code>（<code>q[${mid}] = ${q[mid]}</code>）。<code>${q[mid]} ${cmp} ${s.x}</code> ${cur.c ? '成立' : '不成立'} → 执行 <code>${actFmt}</code>，下一轮变为 <code>[${nl}, ${nr}]</code>。`;
    }

    const showBugDot = !first && s.plus && !A.guideSeen?.('sec5Bug');
    return sec(5, '取整方向为什么不同？', `
      <div class="viz walk-stage compact-top-stage">
        <div class="viz-ctl">
          <span>当前目标</span>
          <span class="seg" role="group" aria-label="边界方向">
            <button class="${first ? 'on' : ''}" data-act="sec5" data-k="mode" data-v="first">第一个 ≥ ${s.x}</button>
            <button class="${!first ? 'on' : ''}" data-act="sec5" data-k="mode" data-v="last">最后一个 ≤ ${s.x}</button>
          </span>
          <span class="seg" role="group" aria-label="数组规模">
            <button class="${!s.two ? 'on' : ''}" data-act="sec5" data-k="two" data-v="0">8 个版本</button>
            <button class="${s.two ? 'on' : ''}" data-act="sec5" data-k="two" data-v="1">两个数 [60, 75]</button>
          </span>
          ${!s.two ? `<span class="seg" aria-label="切换目标值">${[60, 75, 58].map((xv) => `<button class="${s.x === xv ? 'on' : ''}" data-act="sec5" data-k="x" data-v="${xv}">x=${xv}</button>`).join('')}</span>` : ''}
        </div>
        <div class="code-array-split" style="margin-top:10px">
          <div class="cas-array">
            ${strip(q, okFn, cut >= 0 && cut <= q.length ? cut : -1)}
            <div class="array-stage">
              <div class="cells fit-grid" style="--n:${q.length}">${q.map((val, i) => {
                const lr = [i === showL ? 'l' : '', i === showR ? 'r' : ''].filter(Boolean).join('·');
                const isCoincide = (isStuck1 || isStuck2) && i === showL && i === showMid;
                const isShiftedMid = s.fixedNote && !ended && i === showMid;
                const isPrevMid = prevBugMid === i && i !== showMid;
                const ptr = `${lr ? `<span class="ptr ptr-lr${isCoincide ? ' ptr-tap' : ''}">${lr}</span>` : ''}${i === showMid ? `<span class="ptr ptr-mid${isCoincide ? ' ptr-coincide' : ''}">mid</span>` : ''}${isPrevMid ? '<span class="ptr ptr-ghost">原mid</span>' : ''}`;
                const stuckCell = (isStuck1 || isStuck2) && i >= showL && i <= showR;
                return `<div class="cell${i < showL || i > showR ? ' out' : ''}${i === showMid ? ' mid' : ''}${i === showMid && !isStuck1 && !isStuck2 ? ' mid-attn' : ''}${isCoincide ? ' is-stuck-mid' : ''}${isShiftedMid ? ' mid-shifted' : ''}${stuckCell ? ' warn-cell' : ''}${ended && run.verdict !== 'TLE' && i === l ? ' hit-cell' : ''}">
                  <div class="p">${ptr}</div><div class="v">${val}</div><div class="i">${i}</div></div>`;
              }).join('')}</div>
              <div class="range-track" aria-hidden="true"><span class="range-bar" data-l="${showL}" data-r="${showR}" data-n="${q.length}" style="--l:${showL};--r:${showR};--n:${q.length}"></span></div>
            </div>
          </div>
          <div class="cas-code">
            <div class="cas-code-h"><span>${first ? '找第一个 ≥ x（收右端）' : '找最后一个 ≤ x（收左端）'}</span><span class="mono small faint">${first ? '向下取整' : s.plus ? '向上取整 (+1)' : '去掉了 +1'}</span></div>
            <div class="sync-code">${codeHtml}</div>
          </div>
        </div>
        <p class="viz-say" aria-live="polite">${say}</p>
        ${inlineExtra}
        <div class="walk-bar-wrap">
          <div class="walk-bar" role="toolbar" aria-label="边界演示控制">
            <button class="btn sm plain" data-act="sec5" data-k="step" data-v="prev"${step === 0 && !s.bugPhase ? ' disabled' : ''}>${A.icon('back', 14)}上一步</button>
            <button class="btn sm" data-act="sec5" data-k="step" data-v="next"${isStuck2 || (ended && run.verdict !== 'TLE') ? ' disabled' : ''}>下一步${A.icon('arrow', 14)}</button>
            <button class="btn sm plain" data-act="sec5" data-k="step" data-v="reset">重置</button>
            ${!first && s.plus ? `<button class="btn sm ghost" data-act="sec5" data-k="bugNow">试验去掉 +1${showBugDot ? '<i class="new-dot" aria-hidden="true"></i>' : ''}</button>` : ''}
            ${!first && !s.plus && !isStuck2 ? '<button class="btn sm" data-act="sec5" data-k="fixPlus">加回 +1 再看</button>' : ''}
          </div>
        </div>
      </div>
      <details class="fold" data-fold="sec5-tpls"${A.U.folds['sec5-tpls'] ? ' open' : ''}>
        <summary>展开两套模板对照与记忆口诀</summary>
        <div class="fold-b">
          <div class="two" style="margin-top:4px">
            <div><h4>写法一：第一个满足条件（r = mid，不加 1）</h4>${A.code(SEC5_CODE_FIRST)}</div>
            <div><h4>写法二：最后一个满足条件（l = mid，必须 +1）</h4>${A.code(SEC5_CODE_LAST_OK)}</div>
          </div>
          ${callout('!', '口诀：<b>代码里出现 <code>l = mid</code>，<code>mid</code> 就必须加 1；出现 <code>r = mid</code>，<code>mid</code> 不加 1。</b>', true)}
        </div>
      </details>
      ${ask('plus1', 'tpl', 'two_elem')}`);
  };

  /* ---------- 第 6 节：先定位错误，再修改一次 ---------- */
  A.acts.sec6Tab = (d) => {
    const s = A.U.sec6;
    if (s.tab !== d.v) {
      s.tab = d.v;
      s.ran = false;
      s.wrongStreak = 0;
      s.twoElem = false;
      delete A.U.pro.sec6Two;
    }
  };
  A.acts.sec6Pick = (d) => {
    const s = A.U.sec6;
    s[d.k] = d.v;
    s.ran = false;
  };
  A.acts.sec6Run = () => {
    const s = A.U.sec6;
    if (s.tab === 'loop' && !s.fixPick) return A.toast('先选一种修改方案再运行');
    if (s.tab === 'notFound' && !s.existPick) return A.toast('先选一种收尾判断再运行');
    s.ran = true;
    const ok = s.tab === 'loop' ? s.fixPick === 'plus1' : s.existPick === 'check';
    if (!ok) {
      s.wrongStreak = (s.wrongStreak || 0) + 1;
      const dk = 'sec6-' + s.tab;
      if (s.wrongStreak >= 2 && A.profile().remindMode !== 'manual' && !A.U.proDismissed[dk] && !A.hasActivePro?.('sec6Two')) {
        A.U.pro.sec6Two = 'show';
        K.note(A.S, 'proactive', s.tab === 'loop' ? '主动介入：死循环排错连续两次未修对，提议对照两个数' : '主动介入：找不到场景连续两次未选对，提议核对循环结束位置');
        const pick = s.tab === 'loop' ? s.fixPick : s.existPick;
        A.requestNudge?.('sec6Two-' + s.tab, 'sec6Two', `第6节排查常见错误，当前场景：${s.tab === 'loop' ? '找最后一个<=60时l=mid死循环排错' : '目标不存在时的循环收尾检查'}，学生连续第 ${s.wrongStreak} 次未修对，本次误选：${pick}。`);
      }
    } else {
      s.wrongStreak = 0;
      delete A.U.pro.sec6Two;
    }
  };
  A.acts.sec6TwoOpen = () => {
    A.U.sec6.twoElem = true;
    A.U.pro.sec6Two = 'done';
    A.U.proDismissed['sec6-' + A.U.sec6.tab] = true;
  };
  A.acts.sec6TwoClose = () => { A.U.sec6.twoElem = false; };

  const sec6Part = () => {
    const s = A.U.sec6;
    const loopLab = () => {
      const bugRun = K.runBinary({ lo: 0, hi: 1, midPlus: 0, check: (m) => [60, 75][m] <= 60, onTrue: 'l=mid', onFalse: 'r=mid-1' });
      let runResult = '';
      if (s.ran) {
        if (s.fixPick === 'plus1') {
          const okRun = K.runBinary({ lo: 0, hi: 1, midPlus: 1, check: (m) => [60, 75][m] <= 60, onTrue: 'l=mid', onFalse: 'r=mid-1' });
          runResult = `<div class="walk-fb ok"><b>修复成功！现在为什么能结束？</b>
            <div class="stuck-cmp compact-cmp" style="margin-top:8px">
              <div class="sc-col bad"><b>修改前</b><p><code>mid = (0+1)&gt;&gt;1 = 0</code> → <code>q[0]=60≤60</code> → <code>l=0</code>，区间死锁 <code>[0, 1]</code></p></div>
              <div class="sc-col good"><b>修改后</b><p><code>mid = (0+1+1)&gt;&gt;1 = 1</code> → <code>q[1]=75&gt;60</code> → <code>r=0</code>，区间缩到 <code>[0, 0]</code> 结束，输出 0</p></div>
            </div>
            ${rounds(okRun.steps.map((st, idx) => [idx + 1, st.l, st.r, st.mid, [60, 75][st.mid], st.act.replace('=', ' = ')]))}</div>`;
        } else if (s.fixPick === 'lmid1') {
          runResult = `<div class="walk-fb warn"><b>会跳过正确答案！</b>修改前卡在 <code>[0, 1]</code>，改成 <code>l = mid + 1</code> 后第 1 轮把 <code>l</code> 推到了 <code>1</code>（<code>q[1] = 75 &gt; 60</code>），把真正的答案下标 0（60 ms）排除了。</div>`;
        } else {
          runResult = `<div class="walk-fb warn"><b>方向反了：</b>找「最后一个 ≤ 60」时，<code>q[mid] ≤ 60</code> 说明答案在 mid 或它右边，改成 <code>r = mid</code> 会丢掉右边可能更大的合法位置。</div>`;
        }
      }
      return `<p>在 <code>q = [60, 75]</code> 中找<b>最后一个 ≤ 60</b> 的下标，下面代码在第 1 轮后区间没有缩小：</p>
        ${A.code('int l = 0, r = 1;\nwhile (l < r) {\n    int mid = l + r >> 1;\n    if (q[mid] <= 60) l = mid;\n    else r = mid - 1;\n}', { 3: 'hi-warn', 4: 'hi-warn' })}
        ${A.traceBox(Object.assign(bugRun, { show: 'q = [60, 75]，x = 60', out: null, expect: 0 }))}
        <p style="margin-top:12px"><b>只改一处，你会怎么修？</b></p>
        <div class="opts" role="radiogroup">
          ${[['plus1', '把第 3 行改为 int mid = l + r + 1 >> 1'], ['lmid1', '把第 4 行改为 l = mid + 1'], ['rmid', '把第 4 行改为 r = mid']].map(([v, t], i) =>
            `<button class="opt${s.fixPick === v ? ' on' : ''}" role="radio" aria-checked="${s.fixPick === v}" data-act="sec6Pick" data-k="fixPick" data-v="${v}"><span class="k">${String.fromCharCode(65 + i)}</span><span>${t}</span></button>`).join('')}
        </div>
        <div class="actions" style="margin-top:10px"><button class="btn sm" data-act="sec6Run">${A.icon('play', 14)}改完再运行</button></div>
        ${runResult}`;
    };

    const notFoundLab = () => {
      const q = [42, 55, 58, 59];
      let runResult = '';
      if (s.ran) {
        if (s.existPick === 'check') {
          runResult = `<div class="walk-fb ok"><b>修复成功！为什么现在能正确返回 -1？</b>
            <p>修改前直接输出 <code>l = 3</code>，把正常的 <code>q[3] = 59 ms</code> 误报为故障版本；修改后在循环结束处校验 <code>q[3] = 59 &lt; 60</code>，发现最终候选不满足报错条件，正确返回 <code>-1</code>。</p>
            <p class="small muted">区分两种目标：找<b>「第一个 ≥ 60」</b>循环后查 <code>q[l] &gt;= 60</code>；找<b>「精确等于 x」</b>循环后查 <code>q[l] == x</code>。</p></div>`;
        } else {
          runResult = `<div class="walk-fb warn"><b>仍然会误报！</b>循环结束后 <code>l</code> 停在合法下标 <b>3</b>（<code>q[3] = 59 ms</code>），<code>l</code> 永远不会自动变成 -1。直接输出 <code>l</code> 会把正常的 59 ms 误当成报错。</div>`;
        }
      }
      return `<p>全部 4 个提交版本耗时 <code>q = [42, 55, 58, 59]</code> ms 都正常运行（&lt; 60），仍用标准写法找「第一个 ≥ 60」。循环结束后，最终候选停在下标 <b>3</b>（<code>q[3] = 59 ≠ 目标 ≥ 60</code>）：</p>
        <div class="cells fit-grid" style="--n:4">${q.map((v, i) => `<div class="cell${i < 3 ? ' out' : ' warn-cell'}"><div class="p">${i === 3 ? '<span class="ptr ptr-warn">l·r 停在 59</span>' : ''}</div><div class="v">${v}</div><div class="i">${i}</div></div>`).join('')}</div>
        <p style="margin-top:12px"><b>循环结束后，应该怎么收尾？</b></p>
        <div class="opts" role="radiogroup">
          ${[['check', '再检查 q[l] 是否满足目标（找 ≥ 60 查 q[l] >= 60，找精确值查 q[l] == x），不满足返回 -1'], ['direct', '直接输出 l，找不到时循环会自动把 l 变成 -1']].map(([v, t], i) =>
            `<button class="opt${s.existPick === v ? ' on' : ''}" role="radio" aria-checked="${s.existPick === v}" data-act="sec6Pick" data-k="existPick" data-v="${v}"><span class="k">${String.fromCharCode(65 + i)}</span><span>${t}</span></button>`).join('')}
        </div>
        <div class="actions" style="margin-top:10px"><button class="btn sm" data-act="sec6Run">${A.icon('play', 14)}运行检查</button></div>
        ${runResult}`;
    };

    const dk = 'sec6-' + s.tab;
    const proTwo = A.U.pro.sec6Two === 'show' && !s.twoElem ? A.pro(
      s.tab === 'loop'
        ? { aiKey: 'sec6Two-loop', why: '死循环排错连续两次没修对', text: '要不要对照一下两个数 [60, 75] 的取整计算，看看只改 mid 的 +1 为什么就能结束？', acts: [['看两个数对照', 'sec6TwoOpen', '', ''], ['自己想想', 'prox', ` data-k="sec6Two" data-dk="${dk}"`]] }
        : { aiKey: 'sec6Two-notFound', why: '目标不存在的收尾连续两次没选对', text: '循环结束只保证区间缩成 1 个数，要不要核对一下循环后 q[l] 的真实值？', acts: [['核对最终候选值', 'sec6TwoOpen', '', ''], ['自己想想', 'prox', ` data-k="sec6Two" data-dk="${dk}"`]] }
    ) : '';

    return sec(6, '先定位错误，再修改一次', `
      <div class="viz">
        <div class="viz-ctl" style="margin-bottom:12px">
          <span class="seg" role="group" aria-label="切换错误排查场景">
            <button class="${s.tab === 'loop' ? 'on' : ''}" data-act="sec6Tab" data-v="loop">① 卡住的区间（死循环）</button>
            <button class="${s.tab === 'notFound' ? 'on' : ''}" data-act="sec6Tab" data-v="notFound">② 目标不存在（返回 -1）</button>
          </span>
        </div>
        ${s.tab === 'loop' ? loopLab() : notFoundLab()}
        ${s.twoElem ? (s.tab === 'loop'
          ? `<div class="counter-box two-mini" style="margin-top:12px"><b>两个数对照：</b><code>l = 0, r = 1</code> 时，<code>(0 + 1) &gt;&gt; 1 = 0 = l</code>，执行 <code>l = mid</code> 原地踏步；改成 <code>(0 + 1 + 1) &gt;&gt; 1 = 1</code> 后，检查 <code>q[1] = 75 &gt; 60</code> 执行 <code>r = 0</code>，立刻结束。<div class="actions" style="margin-top:8px"><button class="btn sm" data-act="sec6TwoClose">看懂了，回到排错</button></div></div>`
          : `<div class="counter-box two-mini" style="margin-top:12px"><b>核对最终候选：</b><code>while (l &lt; r)</code> 结束时 <code>l</code> 一定是数组里的某个有效下标（这里是 3），此时必须把 <code>q[3] = 59</code> 和目标 <code>60</code> 再比一次，不满足才返回 <code>-1</code>。<div class="actions" style="margin-top:8px"><button class="btn sm" data-act="sec6TwoClose">看懂了，回到排错</button></div></div>`
        ) : ''}
        ${proTwo}
      </div>
      <details class="fold" data-fold="sec6-more"${A.U.folds['sec6-more'] ? ' open' : ''}>
        <summary>补充材料：l + r 溢出与无序数据</summary>
        <div class="fold-b">
          <div class="pits">
            <div class="pit"><span class="n">1</span><div><h4>l + r 溢出</h4><p>当 <code>l</code> 和 <code>r</code> 都接近 2 × 10<sup>9</sup>（如二分答案）时，<code>l + r</code> 可能超出 <code>int</code> 范围。稳妥写法是 <code>l + (r - l) / 2</code>，或使用 <code>long long</code>。</p></div></div>
            <div class="pit"><span class="n">2</span><div><h4>对没有分界线的数据使用二分</h4><p>写代码前先确认：所有位置按条件检查后，能不能排成「一侧全不满足、一侧全满足」的形式。</p></div></div>
          </div>
        </div>
      </details>
      ${ask('not_found', 'overflow')}`);
  };

  /* ---------- 第 7 节：先估算，再验证（作答前零泄题） ---------- */
  const HALVES_1024 = [1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1];
  const HALVES_2048 = [2048, 1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1];
  A.acts.sec7Step = (d) => {
    const s = A.U.sec7;
    s.showViz = true;
    if (d.v === 'next') s.halving = Math.min(HALVES_2048.length - 1, (s.halving || 0) + 1);
    else if (d.v === 'all') s.halving = HALVES_2048.length - 1;
    else s.halving = 0;
  };
  A.acts.sec7Guess = (d) => {
    const s = A.U.sec7;
    s.guess = d.v;
    s.showViz = true;
    if (!s.halving) s.halving = 1; // 默认高亮关键第一步 2048 -> 1024
    A.cancelRemindTimer?.();
    A.U.proDismissed['delay-6'] = true;
    A.clearDelayPrompt?.();
  };
  A.acts.sec7OpenViz = () => {
    A.U.sec7.showViz = true;
    if (!A.U.sec7.halving) A.U.sec7.halving = 1;
    A.cancelRemindTimer?.();
    A.U.proDismissed['delay-6'] = true;
    A.clearDelayPrompt?.();
  };

  const sec7Part = () => {
    const s = A.U.sec7;
    const revealed = !!(s.guess || s.showViz);
    const step = Math.min(s.halving || 0, HALVES_2048.length - 1);
    const cur2048 = HALVES_2048[step];
    const aligned1024Idx = Math.max(0, Math.min(step - 1, HALVES_1024.length - 1));
    const cur1024Aligned = HALVES_1024[aligned1024Idx];
    const guessFb = s.guess ? (s.guess === '1'
      ? '<div class="walk-fb ok"><b>估算准确！只多 1 轮。</b>先看下方第一步：<code>2,048 → 1,024</code> 只需 1 次比较，后面就与 1,024 的折半过程完全重合。</div>'
      : '<div class="walk-fb warn"><b>实际只多 1 轮！</b>看下方对照的第一步：<code>2,048</code> 折半一次就变成 <code>1,024</code>，后续 10 轮和原来完全一样，总共 11 轮。</div>') : '';
    const delayBox = !revealed && A.U.pro.delay === 'sec-6' ? A.delayPromptHtml(6) : '';

    const vizHtml = revealed ? `<div class="viz" style="margin-top:14px">
        <div class="half-compare">
          <div class="hc-row is-focus">
            <span class="hc-lab"><b>2,048 个版本</b></span>
            <div class="half-chips">${HALVES_2048.slice(0, step + 1).map((v, i) => `<span class="${i === 0 || i === 1 ? 'key-step' : ''}${i === step ? ' on' : ''}">${v}</span>`).join('')}</div>
          </div>
          <div class="hc-row">
            <span class="hc-lab">1,024 个版本</span>
            <div class="half-chips"><span class="hc-pad" aria-hidden="true">对齐 →</span>${step === 0
              ? '<span>1024</span>'
              : HALVES_1024.slice(0, step).map((v, i) => `<span class="${i === step - 1 ? 'on' : ''}">${v}</span>`).join('')}</div>
          </div>
        </div>
        <p class="small muted" style="margin-top:8px">${step === 0 ? '点「折半一步」，观察 2,048 第一次折半后会变成什么。'
          : step === 1 ? '<b>关键一步：2,048 折半一次立刻变成 1,024！</b>从这一步开始，两行剩下的候选版本数完全对齐。'
          : step >= HALVES_2048.length - 1 ? '1,024 个版本最多 <b>10 轮</b>，2,048 个版本最多 <b>11 轮</b>——版本数翻倍，只多 1 轮（时间复杂度 <b>O(log n)</b>）。'
          : `2,048 组第 ${step} 轮剩 <b>${cur2048}</b> 个版本，正好对齐 1,024 组第 ${step - 1} 轮的 <b>${cur1024Aligned}</b> 个版本——始终只差最初那 1 轮。`}</p>
        <div class="actions" style="margin-top:10px">
          <button class="btn sm" data-act="sec7Step" data-v="next"${step >= HALVES_2048.length - 1 ? ' disabled' : ''}>折半一步</button>
          <button class="btn sm ghost" data-act="sec7Step" data-v="all"${step >= HALVES_2048.length - 1 ? ' disabled' : ''}>演完整个过程</button>
          <button class="btn sm plain" data-act="sec7Step" data-v="reset">重置</button>
        </div>
      </div>` : `<div class="actions" style="margin-top:10px"><button class="btn ghost sm" data-act="sec7OpenViz">跳过估算，直接看折半对照演示</button></div>`;

    return sec(7, '先估算，再验证', `
      <p>二分查找每一轮都把剩余候选砍掉一半。<b>先估算一下：</b>如果提交版本数从 <b>1,024</b> 个翻倍到 <b>2,048</b> 个，最多会多比较几轮？</p>
      <div class="opts" role="radiogroup" aria-label="估算版本数翻倍会多比较几轮">
        ${[['1', '多 1 轮'], ['2', '多 2 轮'], ['double', '也翻倍（多一倍轮数）'], ['half', '多 1,024 轮']].map(([v, t], i) =>
          `<button class="opt${s.guess === v ? ' on' : ''}" role="radio" aria-checked="${s.guess === v}" data-act="sec7Guess" data-v="${v}"><span class="k">${String.fromCharCode(65 + i)}</span><span>${t}</span></button>`).join('')}
      </div>
      ${guessFb}
      ${vizHtml}
      ${revealed ? callout('≈', '因为每次折半，数据量乘 2 只多 1 轮；记住 <b>2<sup>10</sup> = 1,024 ≈ 1,000</b>，100 万条数据最多约 20 轮，时间复杂度记作 <b>O(log n)</b>。') : ''}
      ${revealed ? `<details class="fold" data-fold="sec7-tbl"${A.U.folds['sec7-tbl'] ? ' open' : ''}>
        <summary>展开对数公式推导与不同数量级对照表</summary>
        <div class="fold-b">
          <p class="small muted">每轮将区间长度除以 2，循环 k 轮后剩余 n / 2<sup>k</sup> ≈ 1，因此 k ≈ log<sub>2</sub>n。</p>
          <div class="lesson-table"><table class="tbl" style="margin-top:10px"><thead><tr><th>数组长度 n</th><th>顺序查找（最坏）</th><th>二分查找（最坏）</th></tr></thead><tbody>
            <tr><td class="mono">10</td><td class="mono">10 次</td><td class="mono"><b>4 次</b></td></tr>
            <tr><td class="mono">1 000</td><td class="mono">1 000 次</td><td class="mono"><b>10 次</b></td></tr>
            <tr><td class="mono">1 000 000</td><td class="mono">1 000 000 次</td><td class="mono"><b>20 次</b></td></tr>
            <tr><td class="mono">1 000 000 000</td><td class="mono">1 000 000 000 次</td><td class="mono"><b>30 次</b></td></tr>
          </tbody></table></div>
        </div>
      </details>` : ''}
      <div class="pro-slot" data-pro-delay="6">${delayBox}</div>
      ${ask(...(revealed ? ['double_once', 'log_est'] : ['log_est']))}`);
  };

  /* ---------- 第 8 节：撤掉提示，独立解决一个问题 ---------- */
  const SEC8_Q = [48, 55, 60, 60, 60, 60, 72, 85];
  A.acts.sec8Pick = (d) => { A.U.sec8[d.k] = d.v; A.U.sec8.checked = false; };
  A.acts.sec8Check = () => {
    if (!A.U.sec8.first || !A.U.sec8.last) return A.toast('请先分别选出起始下标和终止下标');
    A.U.sec8.checked = true;
  };
  A.acts.sec8Missing = () => { A.U.sec8.missing = !A.U.sec8.missing; };

  const sec8Part = () => {
    const s = A.U.sec8;
    const ok1 = s.first === '2', ok2 = s.last === '5';
    const firstNum = s.first ? Number(s.first) : -1;
    const lastNum = s.last ? Number(s.last) : -1;
    let fb = '';
    if (s.checked) {
      if (ok1 && ok2) {
        fb = '<div class="walk-fb ok"><b>完全正确！</b>60 的起始下标是 <b>2</b>（左边下标 1 是 55），终止下标是 <b>5</b>（右边下标 6 是 72），共出现 4 次。</div>';
      } else if (!ok1 && ok2) {
        fb = `<div class="walk-fb warn"><b>终止位置（5）对了，再核对一下起始位置！</b>你选的下标 ${s.first}（${SEC8_Q[firstNum]} ms）不是第一个 ≥ 60 的位置。可以重新点选起始下标再核对，或展开下方第一步推演。</div>`;
      } else if (ok1 && !ok2) {
        fb = `<div class="walk-fb warn"><b>起始位置（2）对了，再核对一下终止位置！</b>你选的下标 ${s.last}（${SEC8_Q[lastNum]} ms）不是最后一个 ≤ 60 的位置。可以重新点选终止下标再核对，或展开下方第二步推演。</div>`;
      } else {
        fb = '<div class="walk-fb warn"><b>起始和终止位置都再核对一下：</b>起始找第一个 ≥ 60（左边相邻 &lt; 60），终止找最后一个 ≤ 60（右边相邻 &gt; 60）。重新选择后再核对一次。</div>';
      }
    }
    return sec(8, '撤掉提示，独立解决一个问题', `
      <p>下面是一组新提交的耗时记录（<b>下标从 0 开始</b>），请独立找出 <b>60 ms</b> 出现的<b>起始下标</b>（第一个 ≥ 60）和<b>终止下标</b>（最后一个 ≤ 60）：</p>
      <div class="viz">
        <div class="cells fit-grid" style="--n:${SEC8_Q.length}">${SEC8_Q.map((v, i) => {
          const hitFirst = s.checked && ok1 && i === 2;
          const hitLast = s.checked && ok2 && i === 5;
          const badFirst = s.checked && !ok1 && i === firstNum;
          const badLast = s.checked && !ok2 && i === lastNum;
          const ptrs = [];
          if (hitFirst) ptrs.push('<span class="ptr ptr-lr">起始 ✓</span>');
          if (hitLast) ptrs.push('<span class="ptr ptr-lr">终止 ✓</span>');
          if (badFirst) ptrs.push('<span class="ptr ptr-warn">起始?</span>');
          if (badLast) ptrs.push('<span class="ptr ptr-warn">终止?</span>');
          const cellCls = badFirst || badLast ? ' warn-cell' : (hitFirst || hitLast ? ' hit-cell' : '');
          return `<div class="cell${cellCls}">
            <div class="p">${ptrs.join('')}</div><div class="v">${v}</div><div class="i">${i}</div></div>`;
        }).join('')}</div>
        <div class="code-pick" style="margin-top:12px">
          <div class="cp-row${s.checked && !ok1 ? ' warn-row' : ''}"><span>起始下标（第一个 60）：</span>
            <span class="seg">${['1', '2', '3', '5'].map((v) => `<button class="${s.first === v ? 'on' : ''}" data-act="sec8Pick" data-k="first" data-v="${v}">${v}</button>`).join('')}</span></div>
          <div class="cp-row${s.checked && !ok2 ? ' warn-row' : ''}"><span>终止下标（最后一个 60）：</span>
            <span class="seg">${['2', '4', '5', '6'].map((v) => `<button class="${s.last === v ? 'on' : ''}" data-act="sec8Pick" data-k="last" data-v="${v}">${v}</button>`).join('')}</span></div>
        </div>
        <div class="actions" style="margin-top:10px">
          <button class="btn sm" data-act="sec8Check">核对我的判断</button>
          <button class="btn sm ghost" data-act="sec8Missing">${s.missing ? '收起「查 65 ms」对照' : '对照：如果查 65 ms（数组里没有）呢？'}</button>
        </div>
        ${fb}
        ${s.missing ? '<div class="walk-fb warn" style="margin-top:10px"><b>别把候选下标直接当精确匹配！</b>查 <code>x = 65</code> 时，第一步找第一个 ≥ 65 会停在下标 <b>6</b>（<code>q[6] = 72</code>）。必须检查 <code>q[6] == 65</code>，不相等就立刻输出 <code>-1 -1</code>，不再跑第二步。</div>' : ''}
      </div>
      <details class="fold" data-fold="sec8-trace"${A.U.folds['sec8-trace'] ? ' open' : ''}>
        <summary>按需展开：起始 / 终止两步推演核对</summary>
        <div class="fold-b">
          <p><b>第一步：起始位置</b>（第一个 ≥ 60，使用 <code>r = mid</code>，<code>mid = l + r &gt;&gt; 1</code>）</p>
          ${rounds([[1, 0, 7, 3, 60, '60 ≥ 60 成立 → r = 3'], [2, 0, 3, 1, 55, '55 ≥ 60 不成立 → l = 2'], [3, 2, 3, 2, 60, '60 ≥ 60 成立 → r = 2']])}
          <p>循环结束 <code>l = 2</code>，检查 <code>q[2] == 60</code>，起始位置为 <b>2</b>。</p>
          <p style="margin-top:12px"><b>第二步：终止位置</b>（最后一个 ≤ 60，使用 <code>l = mid</code>，<code>mid = l + r + 1 &gt;&gt; 1</code>）</p>
          ${rounds([[1, 0, 7, 4, 60, '60 ≤ 60 成立 → l = 4'], [2, 4, 7, 6, 72, '72 ≤ 60 不成立 → r = 5'], [3, 4, 5, 5, 60, '60 ≤ 60 成立 → l = 5']])}
          <p>循环结束 <code>l = 5</code>，终止位置为 <b>5</b>。答案：<code>2 5</code>。</p>
        </div>
      </details>
      <details class="fold" data-fold="sec8-sum"${A.U.folds['sec8-sum'] ? ' open' : ''}>
        <summary>四句话小结（复习速查）</summary>
        <div class="fold-b">
          <ul class="sumlist">${[
            '前提是存在一条「不满足｜满足」的分界线，不要求组内有序',
            '每轮保留可能含答案的一侧，数据翻倍只多 1 轮，时间复杂度 O(log n)',
            '出现 l = mid 时 mid 必须加 1；出现 r = mid 时不加 1',
            '循环结束后，再检查一次 q[l] 是否真的满足目标要求',
          ].map((t) => `<li>${A.icon('ok', 15, 2.6)}<span>${t}</span></li>`).join('')}</ul>
        </div>
      </details>
      ${ask('two_runs', 'not_found')}`);
  };

  parts.push(sec5Part, sec6Part, sec7Part, sec8Part);

  A.acts.lessonMenu = () => { A.U.lessonMenu = !A.U.lessonMenu; };
  A.acts.sec = (d) => {
    A.cancelRemindTimer?.();
    A.S.lessonIndex = Number(d.i);
    A.U.lessonMenu = false;
    A.U.entryOpen = '';
    A.U.amb = {};
    A.U.walkFocus = false;
    delete A.U.pro.delay;
    delete A.U.pro.guess;
    delete A.U.pro.walkDup;
    delete A.U.pro.walkTwo;
    delete A.U.pro.sec4Two;
    delete A.U.pro.sec6Two;
    A.U.proAi = {};
    A._top = true;
  };
  A.views.material = () => {
    const n = parts.length;
    const k = Number.isInteger(A.S.lessonIndex) && parts[A.S.lessonIndex] ? A.S.lessonIndex : 0;
    const inFocus = !!(A.U.walkFocus && k === 2);
    const practice = A.S.rapid.done ? '查看练习结果' : A.S.rapid.idx ? '继续练习' : '开始基础练习';
    const practiceBtn = (cls, title) => `<button class="btn ${cls}" data-act="start" data-to="${A.S.rapid.done ? 'state' : 'rapid'}">${title}${A.icon('arrow', 16)}</button>`;
    const secNav = `<nav class="secnav" aria-label="讲解目录">${TOC.map((t, i) => `<button class="${i === k ? 'cur' : i < k ? 'done' : ''}" data-act="sec" data-i="${i}"${i === k ? ' aria-current="step"' : ''}><i>${String(i + 1).padStart(2, '0')}</i><span>${t}</span></button>`).join('')}</nav>`;
    const ret = A.U.returnTo;
    const retBar = ret ? `<div class="return-bar" role="region" aria-label="返回原题"><span>正在回看相关讲解，原题草稿已保留。</span><button class="btn sm" data-act="returnOrigin">${A.icon('back', 14)}${esc(ret.label)}</button></div>` : '';
    const pain = A.profile().survey?.pain;
    const painCue = !inFocus && pain === 'order' && k < n - 1
      ? `<div class="pain-cue"><span>下一步建议：学完本节后进入 <b>第 ${k + 2} 节 · ${TOC[k + 1]}</b></span></div>`
      : !inFocus && pain === 'stuck'
        ? `<div class="pain-cue"><span>卡住时可随时点右上角 <b>问小证</b>，或展开每节下方的本地解释。</span></div>`
        : '';
    return { html: `${retBar}
      <div class="page-h lesson-h${inFocus ? ' is-focus-h' : ''}">
        <div class="lesson-title-wrap">
          <span class="eyebrow">基础算法 · 8 步诊断闭环 · 讲解第 ${k + 1} / ${n} 节</span>
          ${A.courseTitle('二分查找')}
        </div>
        ${inFocus
          ? `<span class="tag blue">专注模式 · 第 3 / 8 节</span><button class="btn ghost sm" data-act="walkFocusToggle" style="margin-left:auto">退出专注</button>`
          : `<div class="lesson-tools">${k < n - 1 ? practiceBtn('ghost sm', practice === '开始基础练习' ? '直接练习' : practice) : ''}</div>`}
      </div>
      ${inFocus ? '' : secNav}
      ${painCue}
      ${parts[k]()}
      ${inFocus ? '' : `<div class="actions secfoot">
        ${k ? `<button class="btn ghost" data-act="sec" data-i="${k - 1}">${A.icon('back', 16)}上一节</button>` : ''}
        <span class="sp"></span>
        ${k < n - 1
          ? `<button class="btn" data-act="sec" data-i="${k + 1}">下一节<span class="sec-next-name"> · ${TOC[k + 1]}</span>${A.icon('arrow', 16)}</button>`
          : `<button class="btn ghost" data-act="sec" data-i="4">回看边界</button>${practiceBtn('', practice)}`}
      </div>`}` };
  };
})();
