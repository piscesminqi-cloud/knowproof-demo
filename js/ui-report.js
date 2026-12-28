/* 知证 KnowProof · 09 学习报告 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  /* 记录类型：小证的四种出现方式用印章色标出，学生的决定单独标出 */
  const KIND = { sys: ['系统', ''], proactive: ['主动介入', 'seal'], ambient: ['环境式辅助', 'seal'], ondemand: ['主动请求', 'seal'], reflect: ['反思式介入', 'seal'], ai: ['提示升级', 'seal'], student: ['学生决定', 'gold'] };
  let printOpened = [];
  const openFoldsForPrint = () => {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    printOpened = [...document.querySelectorAll('#main details.fold:not([open])')];
    printOpened.forEach((el) => { el.open = true; });
  };
  const restoreFoldsAfterPrint = () => {
    printOpened.forEach((el) => { el.open = false; });
    printOpened = [];
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('beforeprint', openFoldsForPrint);
    window.addEventListener('afterprint', restoreFoldsAfterPrint);
  }
  A.acts.print = () => { openFoldsForPrint(); window.print(); return false; };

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
    const sum = A.masterySummary(S);
    // 区分 0/5 待检测、部分通过（区分未通过与未作答）、4/5 指明迁移、5/5 给下一课
    const latestVerify = K.verifyLatest(S);
    const vFailed = latestVerify.filter((e) => e.ok != null && e.ok < 1).map((e) => e.title.replace(/^独立检测 · /, ''));
    const vSkipped = latestVerify.filter((e) => e.ok == null).map((e) => e.title.replace(/^独立检测 · /, ''));
    const detailStatus = proven
      ? '五项能力全部独立验证通过，可以前往下一课「二分答案」或「离散化」。'
      : sealed === 4 && S.verify.status === 'pass'
        ? '核心四项已独立验证；只差四星迁移任务即可达到掌握标准。'
        : S.verify.status === 'partial' || S.verify.status === 'fail'
          ? `${vFailed.length ? `未通过：${vFailed.join('、')}` : ''}${vFailed.length && vSkipped.length ? '；' : ''}${vSkipped.length ? `未作答（不计错）：${vSkipped.join('、')}` : ''}。已验证的能力继续保留。`
          : '尚未完成无提示独立检测，当前各项练习表现暂记为待检测。';
    return { html: `${A.head('report', '学习报告', `二分查找 · ${date}`)}
      <section class="card vres ${proven ? 'pass' : 'partial'}">
        <div>
          <span class="eyebrow">学习诊断总评</span>
          <h2>二分查找 · ${summary}</h2>
          <p class="report-lead">${A.labelTag(dg).replace(' big', '')} <span>${esc(detailStatus)}</span></p>
          <div class="rstats" aria-label="核心学习指标">
            <div><b>${sealed}<small> / 5</small></b><span>项能力已验证</span></div>
            <div><b>${S.evidence.length}</b><span>条作答证据</span></div>
            <div><b>${rounds}</b><span>轮分级辅导</span></div>
            <div><b>${minutes}</b><span>分钟学习</span></div>
          </div>
          <div class="actions">
            ${proven ? '<button class="btn lg" data-act="topicOpen" data-id="bsans">去学下一课（二分答案）' + A.icon('arrow', 16) + '</button>' : A.pathButton(next, 'lg')}
            ${sum.advice ? `<button class="btn ghost" data-act="reviewLesson" data-sec="${sum.advice.sec}" data-preset="${sum.advice.preset}">${sum.advice.action}</button>` : ''}
            <button class="btn ghost noprint" data-act="start" data-to="path">查看学习路径</button>
            <button class="btn plain noprint" data-act="home">返回知识地图</button>
          </div>
        </div>
        ${proven ? '<span class="stamp">已<br>掌握</span>' : ''}
      </section>
      <section class="card report-radar-card">
        <h2 class="sec-h">五项能力画像与前后对比<small>橙色虚线为初测评估，紫色实线为当前评估，虚线圆环为 L3 达标基准</small></h2>
        <div class="assess">${A.radar(dg, base)}${A.dimList(dg, { base })}</div>
        ${A.legend3()}
      </section>
      <section class="card">
        <h2 class="sec-h">评估过程与作答依据（Decision Trace）<small>每一步系统结论均可回溯到原始作答记录</small></h2>
        <ol class="tl">${tr.map((s, i) => `<li class="${s.done ? 'done' : ''}"><span class="tl-n">${i + 1}</span><div><b>${s.t}</b>${s.done ? `<p>${esc(s.body)}</p>${s.ids.length ? `<div class="tl-chips">${A.evchips(s.ids)}</div>` : ''}` : '<p class="faint">未进行</p>'}</div></li>`).join('')}</ol>
      </section>
      <section class="card report-ai-card">
        <h2 class="sec-h">小证参与统计<small>记录四种介入方式在本次学习中的触发次数与学生决定</small></h2>
        <div class="ai-stat-pills">
          <span class="ai-sp"><span class="aim aim-pro"><i>主动介入</i></span><b>${cnt('proactive')} 次</b></span>
          <span class="ai-sp"><span class="aim aim-amb"><i>环境式辅助</i></span><b>${cnt('ambient')} 次</b></span>
          <span class="ai-sp"><span class="aim aim-ond"><i>主动请求</i></span><b>${cnt('ondemand')} 次</b></span>
          <span class="ai-sp"><span class="aim aim-ref"><i>反思式介入</i></span><b>${cnt('reflect')} 次</b></span>
        </div>
        <details class="fold" data-fold="report-log" style="margin-top:14px"><summary>展开完整交互时间线日志（${S.log.length} 条）</summary><div class="fold-b">
          <ul class="loglist">${S.log.map((l) => `<li><span class="faint mono">${A.fmtTime(l.t)}</span><span class="tag ${KIND[l.kind][1]}">${KIND[l.kind][0]}</span><span>${esc(l.text)}</span></li>`).join('')}</ul>
        </div></details>
        <div class="actions noprint" style="margin-top:16px">
          <button class="btn ghost sm" data-act="drawer" data-v="ev">查看全部作答记录</button>
          <button class="btn plain sm" data-act="print">打印 / 导出 PDF</button>
        </div>
      </section>
      <p class="faint small" style="margin-top:4px">判题、能力等级和学习路径由确定性规则引擎实时计算；智能助教负责启发答疑与诊断解读，所有结论均经规则校验并可回溯原始证据。</p>` }; };
})();
