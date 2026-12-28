/* 知证 KnowProof · 05 进阶练习：3 道题（针对性题目 + 代码改错 + 变式应用） */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  const cur = () => { const dp = A.S.deep; return D.DEEP[dp.plan.tasks[dp.idx]]; };
  const key = (T) => 'deep-' + T.id;
  const EXPLAIN = {
    complexity: '每轮把查找范围缩小到大约一半。2<sup>20</sup> ≈ 10<sup>6</sup>，查找 100 万个数最多约 20 轮。',
    counter: '反例需要让区间在某一轮只剩两个数，并且条件成立：此时 mid = (l + r) / 2 向下取整等于 l，执行 l = mid 后区间没有变化。最小的反例是 q = [1, 2]，x = 1。',
    fix: '代码里有两处错误：① 更新写的是 l = mid，mid 必须向上取整，写成 l + r + 1 &gt;&gt; 1；② 循环结束后需要再判断 q[l] == x，否则 x 不存在时会返回错误的下标。',
    variant: '数组降序时，「q[mid] ≤ x」的元素集中在右侧。要找第一个满足条件的位置：条件成立时答案在 mid 或其左侧，写 r = mid；否则写 l = mid + 1；mid 向下取整。',
  };
  const RAPID_EXPLAIN = { q1: '二分的前提是存在一条分界线：一侧全部满足某个性质，另一侧全部不满足。与数据量、是否有重复、长度奇偶无关。',
    q2: '中点依次是 2、4、3，区间从 [0, 5] 缩到 [3, 5]、[3, 4]、[3, 3]。下标 4 也对应 3，但不是第一个。',
    q3: '区间只剩两个数时，(l + r) / 2 向下取整等于 l。执行 l = mid 后区间不变，循环无法结束。加 1 使 mid 向上取整。',
    q4: '查找 6 时会停在下标 2，对应的值是 7，并没有命中。若 x 大于所有数，l 停在最后一位。否则 l 停在第一个 ≥ x 的位置。两种情况都要再检查 q[l] == x。',
    q5: '每次折半直接排除一半版本：2 048 个版本查 1 次就缩成 1 024 个，后面最多再查 10 次，一共 11 次。' };

  /* ---------- 构造反例 ---------- */
  const parse = () => { const c = A.U.counter; const qs = (A.U.ins.cq || '').trim(), xs = (A.U.ins.cx || '').trim();
    if (!qs || !xs) return '请填写数组 q 和 x';
    const q = qs.split(/[,，\s]+/).filter(Boolean).map(Number), x = Number(xs);
    if (!q.length || q.some((v) => !Number.isInteger(v)) || !Number.isInteger(x)) return '只能填写整数，数组元素之间用逗号分隔';
    if (q.length > 8) return '数组最多 8 个元素';
    if (q.some((v, i) => i && v < q[i - 1])) return '数组必须按升序排列';
    if (q[0] > x) return '题目保证 q[0] ≤ x，请调整输入';
    c.err = null; return { q, x }; };
  const tryRun = (T, t) => { const task = D.CODE[T.codeTask]; const r = K.runBinary(task.setup(task.initial, t));
    return Object.assign(r, { show: task.fmt(t), out: r.verdict === 'OK' ? r.l : null, expect: task.expect(t) }); };
  A.acts.ctry = () => { const c = A.U.counter, T = cur(); const t = parse(); if (typeof t === 'string') { c.err = t; return; }
    if (c.tries.length >= 3) return; c.tries.push(t); A._focus = '.tries li:last-child'; };
  const counter = (T) => { const c = A.U.counter, task = D.CODE[T.codeTask]; const rs = c.tries.map((t) => tryRun(T, t)); const found = rs.some((r) => r.verdict === 'TLE'); const over = found || c.tries.length >= 3;
    const isDiagAct4 = A.tour?.mode === 'diag' && A.tour.index === 3;
    const beat = isDiagAct4 ? (A.tour.beat || 0) : 99;
    const renderTrace = (r) => {
      if (!isDiagAct4) return A.traceBox(r);
      // 仅在 75 秒诊断演示第 4 幕按 2s/2s/2s/2s 分段揭晓：复用两格数组画面，原例 q = [1, 2], x = 1
      const twoCells = `<div class="cells fit-grid mini" style="--n:2;margin-top:8px">
        <div class="cell mid${beat >= 2 ? ' warn-cell' : ''}"><div class="p"><span class="ptr ptr-lr">l</span><span class="ptr ptr-mid${beat >= 2 ? ' ptr-coincide' : ''}">mid</span></div><div class="v">1</div><div class="i">0</div></div>
        <div class="cell"><div class="p"><span class="ptr ptr-lr">r</span></div><div class="v">2</div><div class="i">1</div></div>
      </div>`;
      const row1 = `<tr class="${beat === 0 ? 'focus-row' : 'stuck tour-stuck'}"><td>1</td><td>0</td><td>1</td><td>0</td><td>${beat >= 2 ? 'q[0] ≤ 1 → l = mid = 0' : 'mid = (0 + 1) &gt;&gt; 1 = 0'}</td></tr>`;
      const row2 = beat >= 1 ? `<tr class="stuck tour-stuck"><td>2 <small>同区间</small></td><td>0</td><td>1</td><td>0</td><td>${beat >= 2 ? 'l = mid = 0（l 与 mid 重合）' : '区间仍是 [0, 1]'}</td></tr>` : '';
      const say = beat === 0 ? '第 1 轮：q = [1, 2]、x = 1，向下取整得到 mid = 0。'
        : beat === 1 ? '第 2 轮区间仍然是 [0, 1]！哪一端没有移动？'
        : beat === 2 ? 'mid 和 l 重合在下标 0，执行 l = mid 后左端点原地踏步。'
        : '原因：l = mid 配合向下取整时，两数区间 [0, 1] 不会缩小，需要 +1 向上取整。';
      return `<div class="tracebox"><div class="tb-h">执行过程 · <span class="mono">${esc(r.show)}</span>${beat >= 1 ? '<span class="tag gold" style="margin-left:8px">连续两轮停在 [0, 1]</span>' : ''}</div>
        ${twoCells}
        <table class="trace"><thead><tr><th>轮次</th><th>l</th><th>r</th><th>mid</th><th>本轮状态</th></tr></thead><tbody>${row1}${row2}</tbody></table>
        <p class="tb-say">${esc(say)}</p></div>`;
    };
    const showWhy = over && (!isDiagAct4 || beat >= 3);
    return `<p class="stem">${T.prompt}</p>${A.codeBlock(key(T), task, { disabled: true, value: task.initial })}
      <p class="muted small" style="margin-top:8px">样例 <span class="mono">${task.fmt(T.sample)}</span> 能正常结束，输出 0。请换一组数试试。</p>
      ${rs.length ? `<ul class="tries">${rs.map((r, i) => `<li class="${r.verdict === 'TLE' ? 'hit' : ''}"><div class="try-h"><b>第 ${i + 1} 次</b><span class="mono">${esc(r.show)}</span><span class="sp"></span>${r.verdict === 'TLE' ? (beat >= 1 ? '<span class="tag green">程序陷入死循环</span>' : '<span class="tag blue">执行第 1 轮</span>') : `<span class="tag">正常结束，输出 ${r.out}</span>`}</div>${r.verdict === 'TLE' ? renderTrace(r) : ''}</li>`).join('')}</ul>` : ''}
      ${showWhy ? `${found ? '' : '<p class="warn">3 次都正常结束了。试着判断什么情况会让程序一直运行。</p>'}<h3 style="margin-top:20px">${T.whyStem}</h3>${A.mcq(key(T), T.whyOptions)}`
        : over ? ''
        : `<div class="cin"><label>数组 q<input class="in mono" data-in="cq" data-enter="ctry" placeholder="从小到大，如 1, 5, 9" value="${esc(A.U.ins.cq || '')}"></label><label>x<input class="in mono" data-in="cx" data-enter="ctry" placeholder="例如 1" value="${esc(A.U.ins.cx || '')}"></label>
          <button class="btn dark" data-act="ctry">${A.icon('play', 15)}运行</button></div>${c.err ? `<p class="warn">${c.err}</p>` : ''}<p class="faint small" style="margin-top:8px">还可运行 ${3 - c.tries.length} 次。数组最多填 8 个数。</p>`}`; };

  /* ---------- 运行与提交 ---------- */
  const judgeNow = (T) => { if (T.kind === 'code') { const st = A.cst(key(T), D.CODE[T.codeTask]); const j = K.judge(D.CODE[T.codeTask], st.ch); if (j) { st.runs.push(Object.assign({}, st.ch)); st.last = j; } return j; }
    const st = A.sst(key(T), D.PROG[T.prog]); const j = K.judgeSrc(D.PROG[T.prog], st.code); if (j) { st.runs.push(st.code); st.last = j; } return j; };
  A.acts.drun = () => { const T = cur(); if (!judgeNow(T)) A.toast(T.kind === 'code' ? '请先填完所有空' : '请先编写代码'); else A._focus = '.judge'; };
  A.acts.dsub = () => { const S = A.S, T = cur(), k = key(T); let p;
    if (T.kind === 'text') { const text = (A.U.text[k] || '').trim(); if (text.length < 10) return A.toast('请至少写 10 个字'); p = { text }; }
    else if (T.kind === 'mcq') { if (!A.U.pick[k]) return A.toast('请先选择一个选项'); p = { a: A.U.pick[k] }; }
    else if (T.kind === 'counter') { const c = A.U.counter; const done = c.tries.length >= 3 || c.tries.some((t) => tryRun(T, t).verdict === 'TLE');
      if (!done) return A.toast('请先运行你构造的输入'); if (!A.U.pick[k]) return A.toast('请选择死循环的原因'); p = { tries: c.tries.slice(), why: A.U.pick[k] }; }
    else { const st = T.kind === 'code' ? A.U.code[k] : A.U.src[k]; const cur0 = T.kind === 'code' ? JSON.stringify(st.ch) : st.code; const lastRun = st.runs[st.runs.length - 1];
      if (!st.runs.length || (T.kind === 'code' ? JSON.stringify(lastRun) : lastRun) !== cur0) { if (!judgeNow(T)) return A.toast(T.kind === 'code' ? '请先填完所有空' : '请先编写代码'); }
      p = { runs: st.runs.slice() }; }
    K.deepSubmit(S, T.id, p); A.U.deepRes = T.id; A.U.amb = {}; A._top = true;
    if (T.kind === 'text' && A.evalApi && S.persona === 'me') {
      const rec = S.deep.results[T.id];
      const ev = S.evidence.find((e) => e.id === rec.ev);
      rec.grading = true;
      A.evalApi({ kind: 'rubric', taskId: T.id, answer: p.text }).then((res) => {
        if (A.S !== S || S.deep.results[T.id] !== rec) return;
        rec.grading = false;
        if (res && res.source === 'llm' && Array.isArray(res.hits)) {
          rec.ok = res.ok;
          rec.analysis.hits = res.hits;
          rec.analysis.feedback = res.feedback || '';
          rec.analysis.source = 'llm';
          if (ev) {
            ev.ok = res.ok;
            ev.note = `语义核对覆盖了 ${res.hits.length} / ${T.rubric.length} 个核心要点`;
          }
          if (S.deep.done) S.snaps.deep = K.diagnose(S);
          A.save();
        }
        if (A.S.stage === 'deep') A.render();
      });
    }
  };
  A.acts.dskip = () => { const T = cur(); K.deepSubmit(A.S, T.id, { skip: true }); A.U.deepRes = T.id; A.U.amb = {}; A._top = true; };
  A.acts.dnext = () => { A.U.deepRes = null; A._top = true; };

  /* ---------- 题目 ---------- */
  const body = (T) => { const k = key(T);
    if (T.kind === 'text') return `<p class="stem">${T.prompt}</p><textarea class="txt" data-text="${k}" placeholder="${T.placeholder}" aria-label="作答区" aria-describedby="text-length">${esc(A.U.text[k] || '')}</textarea><p class="muted" id="text-length">至少 10 个字</p>`;
    if (T.kind === 'mcq') return `<p class="stem">${T.stem}</p>${A.mcq(k, T.options)}`;
    if (T.kind === 'counter') return counter(T);
    const code = T.kind === 'code'; const task = code ? D.CODE[T.codeTask] : D.PROG[T.prog]; const st = code ? A.cst(k, task) : A.sst(k, task);
    const hasTle = st.last && !st.last.allAC && st.last.results?.some((r) => r.verdict === 'TLE');
    const reviewBtn = st.last && !st.last.allAC ? `<button class="btn plain sm" data-act="reviewLesson" data-sec="${hasTle || T.id === 'variant' ? 4 : 5}" data-preset="${hasTle ? 'twoElem' : T.id === 'fix' ? 'notFound' : ''}">回看对应讲解（保留草稿）</button>` : '';
    let runHint = `已运行 ${st.runs.length} 次，次数计入评估`;
    if (!code) {
      const judged = st.runs.map((c) => K.judgeSrc(task, c));
      const ceRuns = judged.filter((j) => j && j.ce).length;
      const logicRuns = judged.filter((j) => j && !j.ce).length;
      runHint = `已有效运行 ${logicRuns} 次${ceRuns ? `（另有 ${ceRuns} 次语法/编译错误，不计入算法评估）` : '（语法/编译错误不计入扣分）'}`;
    }
    return `<p class="stem">${task.statement}</p>${code ? A.codeBlock(k, task) : A.editor(k, task)}
      <div class="runbar"><button class="btn dark" data-act="drun">${A.icon('play', 15)}运行测试</button><span class="cnt">${runHint}</span>${reviewBtn}</div>${A.judgeTable(st.last, { trace: true })}`; };

  /* ---------- 单题结果 ---------- */
  const DEEP_REVIEW = { explain: [1, '', '回看分界线条件'], followup: [4, 'twoElem', '用两个数再看一次'], counter: [4, 'twoElem', '用两个数再看一次'], complexity: [6, '', '回看折半效率'], fix: [4, 'twoElem', '回看边界与取整'], variant: [4, '', '回看两种边界对照'] };
  const resultOf = (T) => { const S = A.S, r = S.deep.results[T.id], ev = S.evidence.find((e) => e.id === r.ev), an = r.analysis; let extra = '';
    if (r.ok === null) extra = T.kind === 'text' ? `<p>作答要点</p><ul class="sumlist">${T.rubric.map((x) => `<li>${A.icon('book', 15)}<span>${x.name}</span></li>`).join('')}</ul>` : '';
    else if (T.kind === 'text') extra = `<ul class="checks">${T.rubric.map((x) => `<li>${A.mark(an.hits.includes(x.id) ? 1 : 0)}<span>${x.name}</span></li>`).join('')}</ul>${r.grading ? '<p class="faint small" style="margin-top:10px">正在结合语义核对你的解释要点…</p>' : an.feedback ? `<p class="muted" style="margin-top:10px">${esc(an.feedback)}</p><p class="faint small" style="margin-top:4px">已完成语义要点核对，等级仍由确定性规则计算。</p>` : '<p class="faint small" style="margin-top:10px">已按核心知识点要点核对作答。</p>'}`;
    else if (T.kind === 'mcq') extra = `<p>你的选择：${A.U.pick[key(T)] || '—'}　正确答案：${T.answer}</p>`;
    else if (T.kind === 'counter') extra = `<ul class="checks"><li>${A.mark(an.found >= 0 ? 1 : 0)}<span>${an.found >= 0 ? `第 ${an.found + 1} 次尝试构造出了反例` : '没有构造出反例'}</span></li><li>${A.mark(an.why ? 1 : 0)}<span>${an.why ? '原因判断正确' : `原因判断错误，正确答案是 ${T.whyAnswer}`}</span></li></ul>`;
    else { const st = T.kind === 'code' ? A.U.code[key(T)] : A.U.src[key(T)]; extra = st && st.last ? A.judgeTable(st.last, { brief: an.passAt >= 0, trace: true }) : ''; }
    const rv = r.ok !== 1 && r.ok !== null ? DEEP_REVIEW[T.id] : null;
    return `<section class="card"><div class="res-h">${A.mark(r.ok)}<h2>${r.ok === null ? '已跳过' : r.ok === 1 ? '本题完成' : r.ok === 0.5 ? '本题部分完成' : '本题未完成'}</h2><span class="sp"></span>${A.evchips([r.ev])}</div>
      ${r.ok !== null && ['src', 'code'].includes(T.kind) ? `<p class="muted">${esc(ev.note)}</p>` : ''}${extra}${EXPLAIN[T.id] && r.ok !== 1 ? `<div class="explain"><div class="ex-h">${A.mode('ref')}<b>解析</b></div><p>${EXPLAIN[T.id]}</p></div>` : ''}
      <div class="actions">${rv ? `<button class="btn ghost" data-act="reviewLesson" data-sec="${rv[0]}" data-preset="${rv[1]}">${rv[2]}</button>` : ''}<button class="btn" data-act="dnext">${S.deep.done ? '查看评估结果' : '下一题'}${A.icon('arrow', 16)}</button></div></section>`; };

  /* ---------- 完成页 ---------- */
  const done = (S) => {
    const dg = S.snaps.deep, base = S.snaps.rapid, p = S.deep.plan;
    const answered = p.tasks.some((t) => S.deep.results[t].ok != null);
    const support = S.support;
    const recommended = support.offered ? support.cur : K.pickStrategy(S).primary;
    const action = support.done ? '查看辅导记录' : recommended ? (support.cur?.decision ? '继续辅导' : '查看辅导建议') : '前往独立检测';
    return `${A.head('deep', '进阶练习')}
      <section class="card result confirm">
        ${answered ? `<div class="cf"><span class="cf-k">初步评估</span>${A.labelTag(base)}</div><span class="cf-arrow">${A.icon('arrow', 22)}</span><div class="cf"><span class="cf-k">进阶练习后</span>${A.labelTag(dg)}</div>` : ''}
        <p class="r-detail">${answered ? dg.label.detail : '本轮 3 题都跳过了，保留原来的评估。你可以先看下方的解析。'}</p>
        <div class="actions">
          <button class="btn lg" data-act="afterDeep">${action}${A.icon('arrow', 17)}</button>
          ${!answered ? '<button class="btn ghost" data-act="start" data-to="material">回到讲解</button>' : ''}
        </div>
      </section>
      <section class="card"><h2 class="sec-h">五项能力</h2>${A.dimList(dg, { base, compact: true })}${A.legend3()}</section>
      <details class="fold"><summary>逐题结果（3 题）</summary><div class="fold-b"><table class="tbl"><thead><tr><th>题号</th><th>题目</th><th>题型</th><th>结果</th><th>说明</th><th></th></tr></thead><tbody>${p.tasks.map((t, i) => { const T = D.DEEP[t], r = S.deep.results[t], ev = S.evidence.find((e) => e.id === r.ev);
        return `<tr><td class="mono">${i + 1}</td><td>${T.name}</td><td>${T.type}</td><td>${A.mark(r.ok)} ${A.okWord(r.ok)}</td><td class="muted small">${esc(ev.note)}</td><td>${A.evchips([r.ev])}</td></tr>`; }).join('')}</tbody></table></div></details>
      <details class="fold"><summary>查看题目解析</summary><div class="fold-b"><h4>基础练习</h4><ol class="explains">${D.RAPID.map((q) => `<li><b>答案 ${S.rapid.archived ? 'B' : q.answer}。</b>${RAPID_EXPLAIN[q.id]}</li>`).join('')}</ol>
        <h4 style="margin-top:14px">进阶练习</h4><ol class="explains">${p.tasks.map((t) => `<li><b>${D.DEEP[t].name}。</b>${EXPLAIN[t] || D.DEEP[t].rubric.map((r) => r.name).join('。')}</li>`).join('')}</ol></div></details>`; };

  A.acts.afterDeep = () => {
    A.go('support');
    if (A.S.support.none && !A.S.support.done) A.acts.sdone();
  };

  A.views.deep = () => { const S = A.S, dp = S.deep;
    if (!dp.plan) return { html: `${A.head('deep', '进阶练习')}<section class="card"><p class="empty">完成基础练习后开放。</p></section>` };
    if (A.U.deepRes) { const T = D.DEEP[A.U.deepRes], i = dp.plan.tasks.indexOf(T.id); return { html: `${A.head('deep', '进阶练习')}<div class="qtitle">${A.qhead(i + 1, 3, T.type, T.dims)}</div>${resultOf(T)}` }; }
    if (dp.done) return { html: done(S) };
    const T = cur();
    const ready = T.kind !== 'counter' || A.U.counter.tries.length >= 3 || A.U.counter.tries.some((t) => tryRun(T, t).verdict === 'TLE');
    return { html: `${A.head('deep', '进阶练习', dp.idx === 0 ? '先独立试一试，提交后看解析。' : '')}
      <section class="card q">${A.qhead(dp.idx + 1, 3, T.type, T.dims)}<h2 class="qname">${T.name}</h2>${body(T)}
      ${A.amb('deep', ['text', 'mcq', 'counter'].includes(T.kind) ? ['deepwhy', 'skip'] : ['runs', 'deepwhy'])}
      <div class="actions"><span class="sp"></span><button class="btn plain" data-act="dskip">跳过本题</button><button class="btn" data-act="dsub"${ready ? '' : ' disabled'}>提交${A.icon('arrow', 16)}</button></div></section>` }; };
})();
