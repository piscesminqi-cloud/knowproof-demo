/* 知证 KnowProof · 03 基础练习　04 练习结果 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;

  /* ---------- 03 基础练习 ---------- */
  const rapidAns = () => { const R = A.S.rapid, q = D.RAPID[R.idx]; return R.ans[q.id] || (R.ans[q.id] = { first: null, final: null, conf: null }); };
  A.onPick.rapid = (v) => { const a = rapidAns(); if (!a.first) a.first = v; a.final = v;
    if (D.RAPID[A.S.rapid.idx].askConf && !a.conf) A._focus = '.conf';
  };
  A.acts.conf = (d) => { rapidAns().conf = d.v; };
  A.acts.rprev = () => { A.S.rapid.idx = Math.max(0, A.S.rapid.idx - 1); A._top = true; A.U.amb = {}; };
  const requestAiDiagnose = (S) => {
    if (!A.evalApi || S.persona !== 'me' || !S.rapid.done || !S.snaps.rapid || !S.deep.plan) return;
    const dg = S.snaps.rapid, evs = S.evidence.filter((e) => e.stage === 'rapid');
    const summaryLines = evs.map((e, i) => `第${i + 1}题(${e.kind}/${K.DIM_NAME[e.dims[0]]}): ${e.ok === 1 ? '正确' : e.ok === 0 ? '错误' : '跳过'}${e.conf ? `，把握=${A.CONF[e.conf]}` : ''}${e.misc ? `，命中误解=${D.MISC[e.misc].name}` : ''}`).join('；');
    const dims = Object.fromEntries(D.DIMS.map((d) => [d.id, dg.dims[d.id].level]));
    const rf = S.reflect && S.reflect.answer != null && S.reflect.answer >= 0 ? D.REFLECT[S.reflect.q]?.options?.[S.reflect.answer] || '' : '';
    S.deep.plan.aiLoading = true;
    A.evalApi({ kind: 'diagnose', label: dg.label.name, dims, evidenceSummary: summaryLines, reflection: rf }).then((res) => {
      if (A.S !== S || !S.deep.plan) return;
      S.deep.plan.aiLoading = false;
      if (res && res.source === 'llm') {
        S.deep.plan.aiSummary = res.summary;
        if (res.nextReason) S.deep.plan.aiReason = res.nextReason;
        S.deep.plan.source = 'llm';
        S.deep.plan.model = res.model;
        if (Array.isArray(res.recommended_tasks) && res.recommended_tasks.length) {
          S.deep.plan.llm = res.recommended_tasks;
          S.deep.plan.fallback = !res.validTasks;
        }
        A.save();
      }
      if (A.S.stage === 'state') A.render();
    });
  };
  const advance = () => { const R = A.S.rapid; A.U.amb = {}; if (R.idx < D.RAPID.length - 1) { R.idx++; A._top = true; return; } K.rapidFinish(A.S); A.go('state'); requestAiDiagnose(A.S); };
  A.acts.rnext = () => { const a = rapidAns(), q = D.RAPID[A.S.rapid.idx]; if (!a.final) return A.toast('请选择答案，或跳过这道题'); if (q.askConf && !a.conf) { A._focus = '.conf'; return A.toast('请选择把握程度'); } advance(); };
  A.acts.rskip = () => { const a = rapidAns(); a.final = null; a.conf = null; advance(); };

  A.views.rapid = () => { const S = A.S, R = S.rapid, n = D.RAPID.length;
    if (R.done) return { html: `${A.head('rapid', '基础练习')}<section class="card"><h2>基础练习已完成</h2><div class="actions"><button class="btn" data-act="start" data-to="state">查看练习结果${A.icon('arrow', 16)}</button></div></section>` };
    const i = Math.min(R.idx, n - 1), q = D.RAPID[i], a = R.ans[q.id] || {};
    return { html: `${A.head('rapid', '基础练习', i === 0 ? '不会的题可以跳过，跳过不算答错。' : '')}
      <section class="card q">${A.qhead(i + 1, n, q.type)}<p class="stem">${esc(q.stem)}</p>${A.quiz.exhibit(q)}
      ${q.id === 'q4' ? `<details class="fold rapid-ref"><summary>回看第 2 题的代码</summary><div class="fold-b">${A.code(D.TPL1)}</div></details>` : ''}
      ${A.mcq('rapid', q.options, { value: a.final || null })}
      ${q.askConf && (a.final || a.conf) ? `<div class="conf"><span>你对这个答案有多大把握？</span><span class="seg" role="group" aria-label="把握程度">${Object.keys(A.CONF).map((c) => `<button class="${a.conf === c ? 'on' : ''}" aria-pressed="${a.conf === c}" data-act="conf" data-v="${c}">${A.CONF[c]}</button>`).join('')}</span></div>${A.amb('rapid', ['conf'])}` : ''}
      <div class="actions">${i > 0 ? '<button class="btn ghost" data-act="rprev">上一题</button>' : ''}<span class="sp"></span><button class="btn plain" data-act="rskip">${i === n - 1 ? '跳过并提交' : '跳过本题（不计错）'}</button><button class="btn" data-act="rnext">${i === n - 1 ? '提交练习' : '下一题'}${A.icon('arrow', 16)}</button></div></section>` }; };

  /* ---------- 04 练习结果 ---------- */
  A.ring = (x, n, cap) => { const r = 44, c = 2 * Math.PI * r, p = n ? x / n : 0;
    return `<div class="ring" role="img" aria-label="${cap} ${x} / ${n}"><svg viewBox="0 0 108 108"><circle cx="54" cy="54" r="${r}" class="rg"/><circle cx="54" cy="54" r="${r}" class="rf" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 54 54)"/></svg><div><b>${x}<small> / ${n}</small></b><span>${cap}</span></div></div>`; };
  const LABEL_TAG = { gap: 'red', misc: 'red', fragile: 'gold', unsure: 'gold', tlow: 'gold', tna: 'blue', pending: 'blue', stable: 'green', none: '' };
  A.labelTag = (dg, pre) => `<span class="tag ${LABEL_TAG[dg.label.key]} big">${pre || ''}${dg.label.name}</span>`;

  const review = (S) => { const evs = S.evidence.filter((e) => e.stage === 'rapid');
    return `<table class="tbl"><thead><tr><th>题号</th><th>题型</th><th>你的作答</th><th>把握程度</th><th>结果</th><th></th></tr></thead><tbody>${evs.map((e, i) => `<tr><td class="mono">${i + 1}</td><td>${e.kind}</td><td>${e.final ? `选择 ${e.final}` : '<span class="faint">跳过</span>'}</td><td>${e.conf ? A.CONF[e.conf] : '<span class="faint">—</span>'}</td><td>${A.mark(e.ok)} ${A.okWord(e.ok)}</td><td>${A.evchips([e.id])}</td></tr>`).join('')}</tbody></table>`; };
  /* 反思式介入：很确定却答错时，先请学生自己回顾原因；答对但没把握时，提醒留意自我评价 */
  const reflect = (S, low) => { const rf = S.reflect;
    if (!rf) return low.length ? A.refl(`第 ${low.join('、')} 题：答对了，但你选的是「不太确定」`, '<p>下一题试着说说你的判断依据，看看哪些地方已经想清楚了。</p>') : '';
    const r = D.REFLECT[rf.q];
    const no = D.RAPID.findIndex((q) => q.id === rf.q) + 1;
    const choice = D.RAPID[no - 1].options.find(([id]) => id === S.rapid.ans[rf.q]?.final);
    return A.refl(`回顾第 ${no} 题：你选了「非常确定」，但这道题答错了`, `${choice ? `<p>你选了「${esc(choice[1])}」。当时是怎么想的？</p>` : `<p>${r.stem}</p>`}${rf.answer === null
      ? `<div class="opts">${r.options.map((o, i) => `<button class="opt" data-act="reflect" data-i="${i}"><span class="k">${i + 1}</span><span>${o}</span></button>`).join('')}</div><button class="btn plain sm" style="margin-top:8px" data-act="reflect" data-i="-1">暂不回答</button>`
      : `<p class="muted small" style="margin-top:6px">${rf.answer === -1 ? '已选择暂不回答。' : `已记录你的回答：${r.options[rf.answer]}。后续练习会重点考察这一点。`}</p>`}`); };
  A.acts.reflect = (d) => { K.reflectAnswer(A.S, +d.i); if (+d.i >= 0) requestAiDiagnose(A.S); };

  A.acts.openBasis = () => {
    A.U.folds['ai-basis'] = true;
    A._focus = '#ai-basis-fold summary';
  };

  const basis = (S, dg) => { const p = S.deep.plan; const evs = S.evidence.filter((e) => e.stage === 'rapid');
    const json = { assessment: dg.label.name, focus: dg.label.focus.map((f) => K.DIM_NAME[f]), evidence: [...new Set(dg.label.focus.flatMap((f) => dg.dims[f].ids))], recommended_tasks: p.llm, ...(p.source === 'llm' ? { source: 'live_llm', model: p.model } : { source: 'rule_engine' }) };
    const un = D.DIMS.filter((d) => !dg.dims[d.id].level).map((d) => d.name);
    const chk = (ok, t) => `<li>${A.mark(ok ? 1 : 0)}<span>${t}</span></li>`;
    return `<details id="ai-basis-fold" class="fold" data-fold="ai-basis"${A.U.folds['ai-basis'] ? ' open' : ''}><summary>AI 决策依据（作答证据 → 诊断分析 → 规则校验）</summary><div class="fold-b"><ol class="basis">
      <li><h4>作答记录</h4><p class="muted small">本轮记录（跳过的题不参与计分）${A.evchips(evs.map((e) => e.id))}</p></li>
      <li><h4>诊断分析</h4><p class="muted small">${p.source === 'llm' ? '结合本轮作答证据与反思生成的个性化诊断说明及任务建议：' : '根据本轮作答记录与规则引擎生成的评估说明与练习建议：'}</p><pre class="json">${esc(JSON.stringify(json, null, 2))}</pre></li>
      <li><h4>规则校验</h4><p class="muted small">所有分析与任务建议均须通过以下确定性规则校验：</p><ul class="checks">${chk(true, '每一条结论都能对应到具体的作答记录')}${chk(true, '能力等级由固定规则计算，模型不能修改')}
        ${chk(true, un.length ? `${un.join('、')}缺少有效作答，暂不评估` : '五项能力均有作答记录')}
        ${chk(!p.fallback, p.fallback ? `建议的练习 <code>${esc(p.llm[0])}</code> 不在内容库中，已拒绝，改为按规则选择「${D.DEEP[p.target].type}」` : '建议的练习全部来自内容库')}</ul></li></ol></div></details>`; };

  A.views.state = () => { const S = A.S; if (!S.rapid.done) return { html: `${A.head('state', '练习结果')}<section class="card"><p class="empty">完成基础练习后显示结果。</p></section>` };
    const dg = S.snaps.rapid, p = S.deep.plan; const evs = S.evidence.filter((e) => e.stage === 'rapid'); const right = evs.filter((e) => e.ok === 1).length;
    const answered = evs.filter((e) => e.ok != null).length;
    const wrong = evs.filter((e) => e.ok === 0).length;
    const skipped = evs.length - answered;
    const low = evs.map((e, i) => (e.ok === 1 && e.conf === 'low' ? i + 1 : 0)).filter(Boolean);
    const advice = K.reviewAdvice(S);
    const needReflect = !!(S.reflect && S.reflect.answer === null);
    const reviewCard = advice.length ? `<section class="card review-card"><div class="rv-h"><span class="tag gold">最值得先看的一处判断</span></div>
      <p class="rv-why">${esc(advice[0].reason)}。</p>
      <div class="actions"><button class="btn sm ghost" data-act="reviewLesson" data-sec="${advice[0].sec}" data-preset="${advice[0].preset}">${advice[0].action}</button>
        <span class="faint small">回看后可直接返回本页，也可以继续下面的进阶练习</span></div></section>` : '';
    return { html: `${A.head('state', '练习结果')}
      <section class="card result${answered ? '' : ' result-focus'}">
        ${answered ? A.ring(right, answered, '答对') : ''}
        <div><div class="r-top">${A.labelTag(dg, answered ? '初步评估 · ' : '')}
          <span class="muted">${answered ? `答对 ${right} / ${answered} 题` : '本轮未作答'}${wrong ? ` · 答错 ${wrong} 题` : ''}${skipped ? ` · 跳过 ${skipped} 题（未计错）` : ''}</span></div>
          <p class="r-detail">${esc(p.aiSummary || dg.label.detail)}</p>
          <p class="faint small">${answered ? `当前依据 ${answered} 道基础诊断题生成，接下来的进阶练习会进一步确认或修正评估。` : ''}</p>
          ${!answered ? '<button class="btn ghost sm" data-act="start" data-to="material" style="margin-top:8px">回到讲解</button>' : ''}
        </div>
      </section>
      ${reflect(S, low)}
      ${reviewCard}
      <section class="card cta">
        <div>
          <div class="cta-top"><span class="eyebrow">下一步 · 个性化定制</span><button type="button" class="basis-pill" data-act="openBasis">查看决策依据</button></div>
          <h2>进阶练习（${p.tasks.length} 题）</h2>
          <p>${esc(p.aiReason || p.reason)}</p>
          <p class="faint small" style="margin-top:6px">匹配任务：${p.tasks.map((t) => D.DEEP[t].name).join(' · ')}</p>
        </div>
        <button class="btn ${needReflect ? 'ghost' : 'lg'}" data-act="start" data-to="deep">${S.deep.done ? '查看进阶结果' : S.deep.idx ? '继续进阶练习' : '开始进阶练习'}${A.icon('arrow', 17)}</button>
      </section>
      <section class="card"><h2 class="sec-h">五项能力<small>初步评估 · 每项结论均可追溯到具体作答证据</small></h2>${A.dimList(dg, { compact: true })}${A.legend3()}</section>
      <details class="fold"><summary>逐题回顾（${answered ? `答对 ${right} / ${answered}` : '未作答'}）</summary><div class="fold-b">${review(S)}<p class="muted" style="margin-top:12px">${S.deep.done ? '可在进阶结果中查看题目解析。' : '完成进阶练习后可查看解析。'}</p></div></details>
      ${basis(S, dg)}` }; };
})();
