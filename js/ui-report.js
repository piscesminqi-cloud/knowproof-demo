/* 知证 KnowProof · 09 学习报告 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  /* 记录类型：小证的四种出现方式用印章色标出，学生的决定单独标出 */
  const KIND = { sys: ['系统', ''], proactive: ['主动介入', 'seal'], ambient: ['环境式辅助', 'seal'], ondemand: ['主动请求', 'seal'], reflect: ['反思式介入', 'seal'], ai: ['提示升级', 'seal'], student: ['学生决定', 'gold'] };
  A.acts.print = () => { window.print(); return false; };

  A.views.report = () => { const S = A.S;
    if (!S.rapid.done) return { html: `${A.head('report', '学习报告')}<section class="card"><p class="empty">完成练习后生成学习报告。</p></section>` };
    const dg = K.diagnose(S), base = S.snaps.rapid, proven = K.proven(S), adv = K.pathAdvice(S); const tr = K.trace(S);
    const sealed = D.DIMS.filter((d) => dg.dims[d.id].phase === 'seal').length; const rounds = S.support.rounds.filter((r) => r.decision === 'accept').length;
    const cnt = (k) => S.log.filter((l) => l.kind === k).length;
    const next = adv.options[0].id;
    const date = new Date(S.evidence[0].t).toLocaleDateString('zh-CN');
    const minutes = Math.max(1, Math.round((S.evidence.at(-1).t - S.evidence[0].t) / 60000));
    const status = { pass: '待验证迁移能力', partial: '独立检测部分通过', fail: '独立检测未通过' };
    const summary = proven ? '已掌握' : status[S.verify.status] || '待检测';
    return { html: `${A.head('report', '学习报告')}
      <section class="card vres ${proven ? 'pass' : 'partial'}"><div><h2>二分查找 · ${summary}</h2>
        <p>${proven ? '五项能力全部通过验证，推荐继续学「二分答案」或「离散化」。' : adv.why}</p>
        <div class="rstats"><div><b>${sealed}<small> / 5</small></b><span>项能力已验证</span></div><div><b>${S.evidence.length}</b><span>条作答记录</span></div><div><b>${rounds}</b><span>轮针对辅导</span></div></div>
        <div class="actions">${proven ? '<button class="btn lg" data-act="home">返回知识地图</button>' : A.pathButton(next, 'lg')}
          <button class="btn ghost" data-act="start" data-to="path">查看学习路径</button>
          <button class="btn plain" data-act="print">打印 / 导出 PDF</button></div></div>
        ${proven ? '<span class="stamp">已<br>掌握</span>' : ''}</section>
      <section class="card"><h2 class="sec-h">五项能力</h2><div class="assess">${A.radar(dg, base)}${A.dimList(dg, { base })}</div>${A.legend3()}</section>
      <details class="fold"><summary>评估过程与作答依据</summary><div class="fold-b">
        <ol class="tl">${tr.map((s, i) => `<li class="${s.done ? 'done' : ''}"><span class="tl-n">${i + 1}</span><div><b>${s.t}</b>${s.done ? `<p>${esc(s.body)}</p>${s.ids.length ? `<div>${A.evchips(s.ids)}</div>` : ''}` : '<p class="faint">未进行</p>'}</div></li>`).join('')}</ol></div></details>
      <details class="fold"><summary>小证参与记录与学习日志</summary><div class="fold-b"><p>${date} · 首次到最近一次作答约 ${minutes} 分钟</p><p class="muted">主动介入 ${cnt('proactive')} · 环境式辅助 ${cnt('ambient')} · 主动请求 ${cnt('ondemand')} · 反思式介入 ${cnt('reflect')}</p><ul class="loglist">${S.log.map((l) => `<li><span class="faint mono">${A.fmtTime(l.t)}</span><span class="tag ${KIND[l.kind][1]}">${KIND[l.kind][0]}</span><span>${esc(l.text)}</span></li>`).join('')}</ul></div></details>
      <div class="rowbtns noprint"><button class="btn ghost" data-act="drawer" data-v="ev">查看全部作答记录</button></div>` }; };
})();
