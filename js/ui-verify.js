/* 知证 KnowProof · 07 独立检测：4 道题，无提示，一次提交 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  const V = D.VERIFY, CT = D.CODE[V.code], PT = D.PROG[V.prog];
  const STATUS = {
    pass: ['独立检测通过', '4 道题全部正确。接下来用四星任务验证迁移能力。'],
    partial: ['独立检测部分通过', '已完成的题目有记录，可查看逐题结果或重新检测。'],
    fail: ['独立检测未通过', '先看看哪些题目需要再练，也可以直接重新检测。'],
    skipped: ['已跳过独立检测', '稍后可以继续作答。']
  };
  const answered = () => {
    const code = A.sst('vprog', PT).code.trim();
    return [K.complete(CT, A.cst('vcode', CT).ch), ...V.mcq.map(q => !!A.U.pick[q.id]), !!code && code !== PT.initial.trim()];
  };
  const progress = () => {
    const flags = answered(), n = flags.filter(Boolean).length;
    const jump = flags.map((ok,i) => `<button data-act="vjump" data-i="${i}" aria-label="第 ${i+1} 题，${ok ? '已答' : '未答'}" class="${ok ? 'answered' : ''}">${i+1}</button>`).join('');
    return `<div class="vjump" role="group" aria-label="跳到题目">${jump}</div><span class="sp"></span>
      <button class="btn plain" data-act="vskip">暂不检测</button>
      <button class="btn" data-act="vsub"${n ? '' : ' disabled'}>${n && n < 4 ? `提交已答 ${n} 题` : '提交检测'}${A.icon('arrow', 16)}</button>`;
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
  A.acts.vsyntax = () => { const e = window.KP_C.check(A.sst('vprog', PT).code, ['q', 'n', 'x']); A.U.syntax = e || { ok: true }; };
  A.acts.vsub = () => {
    if (!answered().some(Boolean)) return;
    const S = A.S;
    K.verifySubmit(S, { code: A.cst('vcode', CT).ch, v2: A.U.pick.v2, v3: A.U.pick.v3, prog: A.sst('vprog', PT).code });
    A.U.redo = false; A.U.stamp = S.verify.status === 'pass'; A._top = true;
  };
  A.acts.vskip = () => {
    K.verifySubmit(A.S, { skip: true });
    A.U.redo = false;
    A.go('path');
  };
  A.acts.vredo = () => {
    if (A.S.verify.status !== 'skipped') {
      delete A.U.code.vcode; delete A.U.src.vprog; delete A.U.pick.v2; delete A.U.pick.v3;
    }
    A.U.redo = true; A.U.syntax = null; A.U.stamp = false; A._top = true;
  };

  /* ---------- 检测 ---------- */
  const paper = (S) => { const sx = A.U.syntax;
    return `${A.head('verify', '独立检测')}
      <div class="rules"><span>共 4 题，独立完成后统一提交。可检查语法，提交后查看测试结果。</span></div>
      <section class="card q">${A.qhead(1, 4, '代码填空', CT.dims)}<p class="stem">${CT.statement}</p>${A.codeBlock('vcode', CT)}</section>
      ${V.mcq.map((q, i) => `<section class="card q">${A.qhead(i + 2, 4, q.type, [q.dim])}<p class="stem">${q.stem}</p>${A.quiz.exhibit(q)}${A.mcq(q.id, q.options)}</section>`).join('')}
      <section class="card q">${A.qhead(4, 4, '编程', PT.dims)}<p class="stem">${PT.statement}</p>${A.editor('vprog', PT)}
        <div class="runbar"><button class="btn ghost sm" data-act="vsyntax">检查语法</button>${sx ? (sx.ok ? `<span class="vd AC">${A.icon('ok', 13, 3)}语法正确</span>` : `<span class="vd">${A.icon('no', 13, 3)}第 ${sx.line} 行：${esc(sx.msg)}</span>`) : ''}</div></section>
      <div class="actions submitbar">${progress()}</div>`;
  };

  /* ---------- 结果 ---------- */
  const change = (b, a, tested) => { if (!tested) return '<span class="tag">本次未检测</span>';
    if (a.phase === 'seal' && b.phase !== 'seal') return '<span class="tag green">已验证</span>';
    if ((a.level || 0) > (b.level || 0)) return '<span class="tag blue">提升</span>'; if ((a.level || 0) < (b.level || 0)) return '<span class="tag red">下降</span>'; return '<span class="tag">无变化</span>'; };
  const cell = (ds) => `<div class="dm">${A.meter(ds)}<span class="lvtxt">${A.lv(ds)}</span>${A.phaseTag(ds)}</div>`;
  const result = (S) => { const vf = S.verify, st = vf.status, p = vf.parts; const before = S.snaps.support || S.snaps.deep, after = S.snaps.verify; const [title, desc] = STATUS[st];
    const evs = S.evidence.filter((e) => e.stage === 'verify' && e.try === vf.tries); const tested = new Set(evs.filter(e => e.ok != null).flatMap((e) => e.dims));
    const rows = p ? [[CT.name, '代码填空', p.c, evs[0]], ...V.mcq.map((q, i) => [`${K.DIM_NAME[q.dim]}判断`, '单项选择', p.mcq[q.id], evs[i + 1]]), [PT.name, '编程', p.p, evs[3]]] : [];
    return `${A.head('verify', '独立检测')}
      <section class="card vres ${st}"><div><h2>${title}</h2><p>${desc}</p>
        <div class="actions"><button class="btn lg" data-act="start" data-to="path">查看学习路径${A.icon('arrow', 17)}</button>${st !== 'pass' ? '<button class="btn ghost" data-act="vredo">重新检测</button>' : ''}</div></div>
        ${st === 'pass' ? `<span class="stamp${A.U.stamp ? ' drop' : ''}">检测<br>通过</span>` : ''}</section>
      <section class="card"><h2 class="sec-h">能力变化</h2><div class="table-scroll">
        <table class="tbl cmp"><thead><tr><th>能力维度</th><th>检测前</th><th>检测后</th><th>变化</th></tr></thead><tbody>${D.DIMS.map((d) => `<tr><td><b>${d.name}</b></td><td>${cell(before.dims[d.id])}</td><td>${cell(after.dims[d.id])}</td><td>${change(before.dims[d.id], after.dims[d.id], tested.has(d.id))}</td></tr>`).join('')}</tbody></table>
      </div></section>
      ${p ? `<details class="fold"><summary>逐题结果（${rows.filter((r) => r[2] === 1).length} / 4 通过）</summary><div class="fold-b"><table class="tbl"><thead><tr><th>题号</th><th>题目</th><th>题型</th><th>结果</th><th>说明</th><th></th></tr></thead><tbody>${rows.map((r, i) => `<tr><td class="mono">${i + 1}</td><td>${r[0]}</td><td>${r[1]}</td><td>${A.mark(r[2])} ${A.okWord(r[2])}</td><td class="muted small">${esc(r[3].note)}</td><td>${A.evchips([r[3].id])}</td></tr>`).join('')}</tbody></table>
        ${p.judge && !p.judge.allAC ? `<h4 style="margin-top:16px">第 1 题判题详情</h4>${A.judgeTable(p.judge, { trace: true })}` : ''}
        ${p.pjudge && !p.pjudge.allAC ? `<h4 style="margin-top:16px">第 4 题判题详情</h4>${A.judgeTable(p.pjudge, { trace: true })}` : ''}</div></details>` : ''}`; };

  A.views.verify = () => { const S = A.S;
    if (!S.deep.done) return { html: `${A.head('verify', '独立检测')}<section class="card"><p class="empty">完成进阶练习后开放。</p></section>` };
    return { html: S.verify.status && !A.U.redo ? result(S) : paper(S) }; };
})();
