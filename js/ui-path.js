/* 知证 KnowProof · 08 学习路径：补差 / 拔高 / 下一知识点，由规则推荐，学生决定 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  const LANE_NAME = { remed: '补差', deepen: '拔高', next: '下一知识点' };
  const LANES = [
    { id: 'remed', name: '补差', when: '独立检测未通过或部分通过', then: '针对未通过的能力进行分级辅导，完成后再独立重测' },
    { id: 'deepen', name: '拔高', when: '核心四项独立检测通过，或已达掌握标准', then: '完成四星迁移任务达到掌握，或继续挑战五星综合题' },
    { id: 'next', name: '下一知识点', when: '五项能力全部达到 L3 并通过独立验证', then: '进入「二分答案」「离散化」等后续核心课程' },
  ];
  const starState = (S, n) => (n <= 3 ? (S.verify.status === 'pass' ? 'pass' : S.verify.status && S.verify.status !== 'skipped' ? 'try' : null) : S['star' + n].status);

  const actionText = (id, S) => {
    const passedCnt = Object.keys(K.verifyPassed(S)).length;
    const remainCnt = 4 - passedCnt;
    return ({
      verify: '开始独立检测',
      reverify: passedCnt > 0 && remainCnt > 0 && S.verify.status !== 'pass' ? `复验剩余 ${remainCnt} 题` : '重新检测',
      support: '开始辅导',
      star4: S.star4.status ? '重做四星任务' : '开始四星任务',
      star5: S.star5.status ? '再试五星挑战' : '五星挑战',
      explore: '预览「二分答案」', next: '查看学习报告', report: '查看学习报告'
    })[id];
  };
  A.pathButton = (id, cls) => `<button class="btn ${cls}" data-act="pact" data-id="${id}">${actionText(id, A.S)}</button>`;

  // 路径、报告的按钮共用同一跳转。打开报告不会改变答题结果。
  A.acts.pact = ({ id }) => {
    const S = A.S, U = A.U;
    U.drawer = null;
    if (id === 'report' || id === 'next') {
      S.path.choice ||= '查看学习报告';
      A.go('report');
      return;
    }
    if (id === 'explore') {
      K.note(S, 'student', '预览「二分答案」');
      return A.acts.node({ id: 'bsans' });
    }
    U.starRes = null;
    S.path.choice = actionText(id, S);
    K.note(S, 'student', '学习路径 · ' + S.path.choice);
    if (id === 'verify' || id === 'reverify') {
      if (S.verify.status && !U.redo) A.acts.vredo();
      A.go('verify');
      return;
    }
    if (id === 'support') {
      if (S.support.done || !S.support.cur || S.support.cur.finished) {
        S.support.done = false;
        K.offer(S, 'path');
        U.wrong = {};
        for (const pool of [U.code, U.pick]) {
          for (const k of Object.keys(pool)) if (k.startsWith('sup-')) delete pool[k];
        }
      }
      return A.go('support');
    }
    if (id === 'star4' || id === 'star5') {
      if (S.stage !== 'path') A.go('path');
      U.pathTask = +id.slice(4);
      A._top = true;
    }
  };
  A.acts.pquit = () => { A.U.pathTask = null; A._top = true; };
  A.acts.psub = () => { const S = A.S, n = A.U.pathTask, task = D.CODE['star' + n]; const st = A.cst('star' + n, task); if (!K.complete(task, st.ch)) return A.toast('请先填完所有空');
    K.starSubmit(S, n, st.ch); delete A.U.code['star' + n]; S.path.choice = n === 4 ? '完成四星任务' : '挑战五星任务'; A.U.pathTask = null; A.U.starRes = n; A.U.stamp = S['star' + n].status === 'pass'; A._top = true; };

  /* ---------- 星级任务 ---------- */
  const starTask = (n) => { const task = D.CODE['star' + n], s = D.STARS[n - 1];
    return `${A.head('path', n === 4 ? '四星任务' : '五星挑战', `${s.name} · ${s.desc}`)}
      <div class="rules"><span>${A.pips(n)}难度 ${n} / 5</span><span>${A.icon('lock', 15)}无提示，不可运行测试</span><span>${A.icon('flag', 15)}提交后判题</span></div>
      <section class="card q"><div class="qhead"><span class="qno">${task.name}</span><span class="tag blue">代码填空</span><span class="tag">${task.dims.map((x) => K.DIM_NAME[x]).join('、')}</span></div>
        <p class="stem">${task.statement}</p>${A.codeBlock('star' + n, task)}
        <div class="actions"><button class="btn plain" data-act="pquit">返回学习路径</button><span class="sp"></span><button class="btn lg" data-act="psub">提交${A.icon('arrow', 17)}</button></div></section>`; };
  const starResult = (S, n) => { const st = S['star' + n], ok = st.status === 'pass';
    return `<section class="card vres ${ok ? 'pass' : 'partial'}"><div><span class="eyebrow">${n === 4 ? '四星任务' : '五星挑战'} · ${D.CODE['star' + n].name}</span><h2>${ok ? '通过' : '未通过'}</h2>
      <p>${ok ? (n === 4 ? '迁移能力通过验证。五项能力全部达到要求，「二分查找」记为「已掌握」。' : '综合挑战完成，迁移能力记为 L4。') : (n === 4 ? '条件变化后的写法仍有错误，迁移能力暂未通过验证。' : '本次挑战未通过，不影响已有的掌握结论。')}</p>
      ${ok ? '' : `<details class="fold"><summary>查看判题详情</summary><div class="fold-b">${A.judgeTable(st.judge, { trace: true })}</div></details>`}</div>
      ${ok ? `<span class="stamp${A.U.stamp ? ' drop' : ''}">${n === 4 ? '已<br>掌握' : '挑战<br>完成'}</span>` : ''}</section>`; };

  /* ---------- 路径页 ---------- */
  const stars = (S, adv) => { const target = adv.options[0].id === 'star4' ? 4 : adv.options[0].id === 'star5' ? 5 : S.verify.status === 'pass' ? 0 : 3;
    return `<ol class="starline">${D.STARS.map((s) => { const st = starState(S, s.n);
      return `<li class="${st === 'pass' ? 'ok' : ''}${s.n === target ? ' target' : ''}">${A.pips(s.n)}<b>${s.name}</b><span>${s.desc}</span>
        <em>${st === 'pass' ? '已达成' : st ? '未通过' : s.n === target ? '当前目标' : '未开始'}</em>${s.exit ? `<i>${s.exit}</i>` : ''}</li>`; }).join('')}</ol>`; };
  const rules = (adv) => `<details class="fold"><summary>路径是如何推荐的</summary><div class="fold-b"><p class="muted small">学习路径按以下固定规则推荐。AI 助教只负责说明理由，不能修改评估结果。</p>
    <table class="tbl"><thead><tr><th>条件</th><th>推荐</th><th>路径</th></tr></thead><tbody>${K.PATH_RULES.map((r, i) => `<tr class="${i === adv.rule ? 'hit' : ''}"><td>${r.when}</td><td>${r.then}</td><td><span class="tag ${i === adv.rule ? 'blue' : ''}">${LANE_NAME[r.lane]}</span>${i === adv.rule ? ' <b class="small">当前</b>' : ''}</td></tr>`).join('')}</tbody></table></div></details>`;
  const alternatives = adv => adv.options.slice(1).filter(o => o.id !== 'report');
  A.drawers.paths = () => {
    const options = alternatives(K.pathAdvice(A.S));
    return {
      title: '其他选择', cls: 'choices',
      body: `<div class="others">${options.map(o => `<button class="other" data-act="pact" data-id="${o.id}">
        <b>${actionText(o.id, A.S)}</b><span>${o.desc}</span></button>`).join('')}
        <button class="other" data-act="start" data-to="material"><b>回看讲解</b><span>从上次读到的小节继续。</span></button></div>`
    };
  };

  const title = (adv, task) => {
    if (task.id === 'next') return '已掌握二分查找';
    if (task.id === 'star4') return '试试「旋转数组的最小值」';
    if (task.id === 'support') return task.label;
    return adv.title;
  };
  /* 统一生成「我已经会什么 / 还缺哪一步 / 接下来做什么」三项摘要，供路径与报告共用 */
  A.masterySummary = (S) => {
    const dg = K.diagnose(S), adv = K.pathAdvice(S), proven = K.proven(S);
    const sealed = D.DIMS.filter((d) => dg.dims[d.id].phase === 'seal').map((d) => d.name);
    const strong = D.DIMS.filter((d) => dg.dims[d.id].level >= 3 && dg.dims[d.id].phase !== 'seal').map((d) => d.name);
    const missing = D.DIMS.filter((d) => dg.dims[d.id].phase !== 'seal').map((d) => d.name);
    const advice = K.reviewAdvice(S)[0];
    const have = sealed.length ? `已独立验证：${sealed.join('、')}（${sealed.length} / 5）`
      : strong.length ? `练习阶段表现较好：${strong.join('、')}（尚待独立检测验证）`
      : '尚未通过独立验证的能力项（依据不足时记为「尚未评估」）。';
    const lack = proven ? '五项能力已全部通过独立检测与四星迁移验证，达到掌握标准。'
      : !S.verify.status || S.verify.status === 'skipped' ? `还缺无提示的独立检测，以及四星迁移任务（待验证：${missing.join('、')}）。`
      : S.verify.status !== 'pass' ? `独立检测尚未全部通过，仍待验证：${missing.join('、')}。${advice ? `具体卡点：${advice.reason}。` : ''}`
      : `核心四项已验证，还缺四星迁移任务验证「迁移能力」。${advice ? `注意：${advice.reason}。` : ''}`;
    const next = proven ? '可继续学习「二分答案」或「离散化」，也可选做五星挑战。' : `${adv.title}：${adv.why}`;
    return { have, lack, next, advice: proven ? null : advice };
  };

  A.views.path = () => {
    const S = A.S;
    if (!S.deep.done) return { html: `${A.head('path', '学习路径')}<section class="card"><p class="empty">完成进阶练习后开放。</p></section>` };
    if (A.U.pathTask) return { html: starTask(A.U.pathTask) };
    const adv = K.pathAdvice(S), main = adv.options[0], mastered = main.id === 'next';
    const dg = K.diagnose(S), sum = A.masterySummary(S), alts = alternatives(adv);
    const reason = adv.rule === 2 ? '独立检测的 4 道题都通过了。换个条件再做一道，看看能否把二分查找用到新问题里。'
      : adv.rule === 4 ? '五项能力均已验证。回到知识地图可继续学习「二分答案」和「离散化」。'
      : adv.why;
    const focusAction = sum.advice && adv.rec === 'remed'
      ? `<p class="path-tip"><b>聚焦卡点：</b>${esc(sum.advice.reason)}。</p>` : '';
    return { html: `${A.head('path', '学习路径', '基于五维能力与独立验证结果的自适应分流：补差 / 拔高 / 下一知识点')}
      <section class="card rec lane-${adv.rec}">
        <div class="rec-h">
          <span class="eyebrow">${adv.rule === 0 ? '待检测 · 推荐路径' : '系统推荐 · ' + LANE_NAME[adv.rec]}</span>
          ${A.labelTag(dg, '当前评估：').replace(' big', '')}
        </div>
        <h2>${title(adv, main)}</h2>
        <p class="rec-why">${reason}</p>
        ${focusAction}
        <div class="rec-go">
          <div><b>${main.label}</b><span>${main.desc}</span></div>
          <div class="rec-go-btns">
            ${A.pathButton(mastered ? 'report' : main.id, 'lg')}
            ${mastered ? '<button class="btn ghost" data-act="home">返回知识地图</button>' : A.pathButton('report', 'ghost')}
          </div>
        </div>
        <div class="rec-sub-acts">
          ${sum.advice ? `<button class="btn plain sm" data-act="reviewLesson" data-sec="${sum.advice.sec}" data-preset="${sum.advice.preset}">${sum.advice.action}</button>` : ''}
          <button class="btn plain sm" data-act="drawer" data-v="paths" aria-haspopup="dialog">${mastered && adv.options.some(o => o.id === 'star5') ? '五星挑战等其他路线' : '更多路线'}</button>
        </div>
      </section>
      ${A.U.starRes ? starResult(S, A.U.starRes) : ''}
      <section class="card">
        <h2 class="sec-h">三条学习路径分流<small>按确定性规则匹配，AI 助教负责解释理由，不能绕过验证解锁</small></h2>
        <ol class="lanes">${LANES.map((l) => `<li class="lane lane-${l.id}${l.id === adv.rec ? ' on' : ''}">
          <div class="lane-h"><b>${l.name}</b>${l.id === adv.rec ? '<em>当前推荐</em>' : ''}</div>
          <span class="lane-when">${l.when}</span>
          <span class="lane-then">${l.then}</span>
        </li>`).join('')}</ol>
      </section>
      ${alts.length ? `<section class="card">
        <h2 class="sec-h">不采纳推荐？<small>系统提供建议，路径最终由你决定，选择会记入学习报告</small></h2>
        <div class="others">${alts.map((o) => `<button class="other" data-act="pact" data-id="${o.id}">
          <span class="tag">${LANE_NAME[o.lane]}</span>
          <b>${actionText(o.id, S)}</b>
          <span>${o.desc}</span>
          ${o.fit ? `<em>适用于：${o.fit}</em>` : ''}
        </button>`).join('')}</div>
      </section>` : ''}
      <section class="card">
        <h2 class="sec-h">掌握标准：达到四星即记为「已掌握」<small>核心四项独立检测 + 四星变式迁移双通过，五星综合挑战可选</small></h2>
        ${stars(S, adv)}
      </section>
      ${rules(adv)}` };
  };
})();
