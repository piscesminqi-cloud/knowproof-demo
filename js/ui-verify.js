/* 知证 KnowProof · 07 独立检测：4 道题，无提示，分维封章增量复验 + 编程公开样例试跑 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  const V = D.VERIFY, CT = D.CODE[V.code], PT = D.PROG[V.prog];
  const STATUS = {
    pass: ['独立检测通过', '4 道题全部正确。接下来用四星任务验证迁移能力。'],
    partial: ['独立检测部分通过', '已通过的题目自动封章免重做，后续仅需补测未通过或未答的题目。'],
    fail: ['独立检测未通过', '先看看哪些题目需要再练，也可以直接重新检测。'],
    skipped: ['已跳过独立检测', '稍后可以继续作答。']
  };
  const passedMap = () => K.verifyPassed(A.S);
  const itemStates = () => {
    const pm = passedMap();
    const code = A.sst('vprog', PT).code.trim();
    return [
      pm.vcode ? 'locked' : K.complete(CT, A.cst('vcode', CT).ch),
      ...V.mcq.map((q) => (pm[q.id] ? 'locked' : !!A.U.pick[q.id])),
      pm.vprog ? 'locked' : (!!code && code !== PT.initial.trim()),
    ];
  };
  const progress = () => {
    const states = itemStates();
    const lockedN = states.filter((s) => s === 'locked').length;
    const unlockedTotal = states.length - lockedN;
    const unlockedAnswered = states.filter((s) => s === true).length;
    const jump = states.map((st, i) => {
      const cls = st === 'locked' ? 'sealed' : st ? 'answered' : '';
      const aria = st === 'locked' ? '已验证免重做' : st ? '已答' : '未答';
      return `<button data-act="vjump" data-i="${i}" aria-label="第 ${i + 1} 题，${aria}" class="${cls}">${st === 'locked' ? '✓' : i + 1}</button>`;
    }).join('');
    const subLabel = lockedN > 0
      ? (unlockedAnswered && unlockedAnswered < unlockedTotal ? `提交已答 ${unlockedAnswered} / ${unlockedTotal} 题` : `提交复验（${unlockedTotal} 题）`)
      : (unlockedAnswered && unlockedAnswered < 4 ? `提交已答 ${unlockedAnswered} 题` : '提交检测');
    return `<div class="vjump" role="group" aria-label="跳到题目">${jump}</div><span class="sp"></span>
      <button class="btn plain" data-act="vskip">暂不检测</button>
      <button class="btn" data-act="vsub"${unlockedAnswered ? '' : ' disabled'}>${subLabel}${A.icon('arrow', 16)}</button>`;
  };
  A.acts.vjump = ({i}) => {
    const card = document.querySelectorAll('main .q')[+i];
    card?.scrollIntoView({ block: 'start' });
    card?.querySelector('select, button[role="radio"], textarea')?.focus({ preventScroll: true });
    return false;
  };
  A.refreshVerifyBar = () => {
    const bar = document.querySelector('.submitbar');
    if (bar) bar.innerHTML = progress();
  };
  A.acts.vsyntax = () => {
    const e = window.KP_C.check(A.sst('vprog', PT).code, ['q', 'n', 'x']);
    A.U.syntax = e || { ok: true };
    A.U.vsample = null;
  };
  A.acts.vsample = () => {
    const code = A.sst('vprog', PT).code;
    if (!code.trim() || code.trim() === PT.initial.trim()) return A.toast('请先补全第二步代码再试跑公开样例');
    A.U.vsample = K.judgeSample(PT, code);
    A.U.syntax = null;
  };
  A.acts.vsub = () => {
    if (!itemStates().some((s) => s === true)) return;
    const S = A.S, pm = passedMap();
    K.verifySubmit(S, {
      code: pm.vcode ? null : A.cst('vcode', CT).ch,
      v2: pm.v2 ? null : A.U.pick.v2,
      v3: pm.v3 ? null : A.U.pick.v3,
      prog: pm.vprog ? null : A.sst('vprog', PT).code,
    });
    A.U.redo = false; A.U.syntax = null; A.U.vsample = null; A.U.stamp = S.verify.status === 'pass'; A._top = true;
  };
  A.acts.vskip = () => {
    K.verifySubmit(A.S, { skip: true });
    A.U.redo = false; A.U.vsample = null;
    A.go('path');
  };
  A.acts.vredo = () => {
    if (A.S.verify.status !== 'skipped') {
      const pm = passedMap();
      if (!pm.vcode) delete A.U.code.vcode;
      if (!pm.vprog) delete A.U.src.vprog;
      if (!pm.v2) delete A.U.pick.v2;
      if (!pm.v3) delete A.U.pick.v3;
    }
    A.U.redo = true; A.U.syntax = null; A.U.vsample = null; A.U.stamp = false; A._top = true;
  };

  /* ---------- 检测 ---------- */
  const lockedCard = (idx, title, type, dims, evId) => `<section class="card q q-locked" aria-label="第 ${idx} 题已验证免重做">
    ${A.qhead(idx, 4, type, dims)}
    <div class="ql-row">
      <span class="mark ok" role="img" aria-label="已验证通过">${A.icon('ok', 14, 2.8)}</span>
      <div class="ql-info"><b>${esc(title)}</b><span>已在前轮无提示独立检测中通过并封章，本轮免重做。</span></div>
      <span class="tag green">已封章</span>${evId ? A.evchips([evId]) : ''}
    </div>
  </section>`;

  const paper = (S) => {
    const sx = A.U.syntax, vs = A.U.vsample, pm = passedMap();
    const lockedN = Object.keys(pm).length, remainN = 4 - lockedN;
    const sample = PT.publicSample || PT.tests[0];
    return `${A.head('verify', '独立检测')}
      <section class="card verify-intro rules" aria-label="独立检测说明">
        <div class="vi-h"><b>${lockedN > 0 ? `增量复验 · 只需完成剩余 ${remainN} 题` : '开始前先看清这三点'}</b><button class="btn plain sm" data-act="vskip">暂不检测</button></div>
        <ul class="vi-list">
          ${lockedN > 0 ? `<li><b>已封章免重做：</b>你已有 <b>${lockedN} 题</b>通过独立验证并锁定，下方仅开放未通过或未答的 ${remainN} 题（错哪补哪、补哪测哪）。</li>` : '<li><b>检测目的：</b>独立验证你的概念理解、算法推理、代码实现与复杂度分析。在辅导提示下完成练习，不等于独立通过。</li>'}
          <li><b>题量与形式：</b>共 4 题（1 道代码填空、2 道选择、1 道编程），已通过题目自动封章保留，支持逐题核对后统一提交。</li>
          <li><b>帮助限制：</b>期间不提供 AI 提示；编程题可检查语法并试跑 <b>1 组公开样例</b>（8 组隐藏边界测试点仅在提交后评测）。</li>
        </ul>
      </section>
      ${pm.vcode
        ? lockedCard(1, CT.name, '代码填空', CT.dims, pm.vcode)
        : `<section class="card q">${A.qhead(1, 4, '代码填空', CT.dims)}<p class="stem">${CT.statement}</p>${A.codeBlock('vcode', CT)}</section>`}
      ${V.mcq.map((q, i) => (pm[q.id]
        ? lockedCard(i + 2, `${K.DIM_NAME[q.dim]}判断`, q.type, [q.dim], pm[q.id])
        : `<section class="card q">${A.qhead(i + 2, 4, q.type, [q.dim])}<p class="stem">${q.stem}</p>${A.quiz.exhibit(q)}${A.mcq(q.id, q.options)}</section>`)).join('')}
      ${pm.vprog
        ? lockedCard(4, `${PT.name}（编程）`, '编程', PT.dims, pm.vprog)
        : `<section class="card q">${A.qhead(4, 4, '编程', PT.dims)}<p class="stem">${PT.statement}</p>${A.editor('vprog', PT)}
        <div class="runbar">
          <button class="btn ghost sm" data-act="vsyntax">检查语法</button>
          <button class="btn dark sm" data-act="vsample">${A.icon('play', 14)}运行公开样例</button>
          <span class="faint small">公开样例：<span class="mono">${esc(PT.fmt(sample))}</span>（期望 <span class="mono">${PT.expect(sample)}</span>）</span>
          ${sx ? (sx.ok ? `<span class="vd AC">${A.icon('ok', 13, 3)}语法正确</span>` : `<span class="vd">${A.icon('no', 13, 3)}第 ${sx.line} 行：${esc(sx.msg)}</span>`) : ''}
        </div>
        ${vs ? `<div class="vsample-box">${A.judgeTable(vs, { trace: false })}<p class="vsample-note faint small">以上仅为 1 组公开样例试跑结果（不显示执行轨迹）；正式提交后将评测全部 8 组隐藏边界测试点。</p></div>` : ''}
      </section>`}
      <div class="actions submitbar">${progress()}</div>`;
  };

  /* ---------- 结果 ---------- */
  const change = (b, a, tested, keptSeal) => {
    if (keptSeal) return '<span class="tag green">已验证（沿用）</span>';
    if (!tested) return '<span class="tag">本次未检测</span>';
    if (a.phase === 'seal' && b.phase !== 'seal') return '<span class="tag green">已验证</span>';
    if ((a.level || 0) > (b.level || 0)) return '<span class="tag blue">提升</span>'; if ((a.level || 0) < (b.level || 0)) return '<span class="tag red">下降</span>'; return '<span class="tag">无变化</span>';
  };
  const cell = (ds) => `<div class="dm">${A.meter(ds)}<span class="lvtxt">${A.lv(ds)}</span>${A.phaseTag(ds)}</div>`;
  const result = (S) => {
    const vf = S.verify, st = vf.status, p = vf.parts;
    const before = S.snaps.support || S.snaps.deep, after = S.snaps.verify;
    const [title, desc] = STATUS[st];
    const latestEvs = K.verifyLatest(S);
    const evByTask = Object.fromEntries(latestEvs.map((e) => [e.task, e]));
    const curTryEvs = S.evidence.filter((e) => e.stage === 'verify' && e.try === vf.tries);
    const tested = new Set(curTryEvs.filter((e) => e.ok != null).flatMap((e) => e.dims));
    const pm = passedMap(), remainN = 4 - Object.keys(pm).length;
    const fmtNote = (ev) => {
      if (!ev) return '未作答';
      return ev.try < vf.tries && ev.ok === 1 ? `${ev.note}（第 ${ev.try} 轮已封章沿用）` : ev.note;
    };
    const rows = p ? [
      [CT.name, '代码填空', p.c, evByTask.vcode],
      ...V.mcq.map((q) => [`${K.DIM_NAME[q.dim]}判断`, '单项选择', p.mcq[q.id], evByTask[q.id]]),
      [PT.name, '编程', p.p, evByTask.vprog],
    ] : [];
    const redoBtn = st !== 'pass'
      ? `<button class="btn ghost" data-act="vredo">${Object.keys(pm).length > 0 && remainN > 0 ? `复验剩余 ${remainN} 题` : '重新检测'}</button>`
      : '';
    return `${A.head('verify', '独立检测')}
      <section class="card vres ${st}"><div><h2>${title}</h2><p>${desc}</p>
        <div class="actions"><button class="btn lg" data-act="start" data-to="path">查看学习路径${A.icon('arrow', 17)}</button>${redoBtn}</div></div>
        ${st === 'pass' ? `<span class="stamp${A.U.stamp ? ' drop' : ''}">检测<br>通过</span>` : ''}</section>
      <section class="card"><h2 class="sec-h">能力变化</h2><div class="table-scroll">
        <table class="tbl cmp"><thead><tr><th>能力维度</th><th>检测前</th><th>检测后</th><th>变化</th></tr></thead><tbody>${D.DIMS.map((d) => {
          const keptSeal = !tested.has(d.id) && after.dims[d.id].phase === 'seal' && latestEvs.some((e) => e.dims.includes(d.id) && e.ok === 1);
          return `<tr><td><b>${d.name}</b></td><td>${cell(before.dims[d.id])}</td><td>${cell(after.dims[d.id])}</td><td>${change(before.dims[d.id], after.dims[d.id], tested.has(d.id), keptSeal)}</td></tr>`;
        }).join('')}</tbody></table>
      </div></section>
      ${p ? `<details class="fold"><summary>逐题结果（${rows.filter((r) => r[2] === 1).length} / 4 通过）</summary><div class="fold-b"><table class="tbl"><thead><tr><th>题号</th><th>题目</th><th>题型</th><th>结果</th><th>说明</th><th></th></tr></thead><tbody>${rows.map((r, i) => `<tr><td class="mono">${i + 1}</td><td>${r[0]}</td><td>${r[1]}</td><td>${A.mark(r[2])} ${A.okWord(r[2])}</td><td class="muted small">${esc(fmtNote(r[3]))}</td><td>${r[3] ? A.evchips([r[3].id]) : ''}</td></tr>`).join('')}</tbody></table>
        ${p.judge && !p.judge.allAC ? `<h4 style="margin-top:16px">第 1 题判题详情</h4>${A.judgeTable(p.judge, { trace: true })}` : ''}
        ${p.pjudge && !p.pjudge.allAC ? `<h4 style="margin-top:16px">第 4 题判题详情</h4>${A.judgeTable(p.pjudge, { trace: true })}` : ''}</div></details>` : ''}`;
  };

  A.views.verify = () => { const S = A.S;
    if (!S.deep.done) return { html: `${A.head('verify', '独立检测')}<section class="card"><p class="empty">完成进阶练习后开放。</p></section>` };
    return { html: S.verify.status && !A.U.redo ? result(S) : paper(S) }; };
})();
