/* 知证 KnowProof · 06 针对辅导：辅导建议 → 分级提示下完成练习 → 撤除提示 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc;
  const ST = (c) => D.STRATEGIES[c.strategy];
  const key = (c) => 'sup-' + c.strategy;
  const accepted = (S) => S.support.rounds.filter((r) => r.decision === 'accept');

  A.acts.saccept = () => { K.supportDecide(A.S, 'accept'); A.U.pro = {}; A.U.amb = {}; A._top = true; };
  A.acts.sdecline = () => { K.supportDecide(A.S, 'decline'); A.acts.sdone(); };
  A.acts.sswitch = (d) => { A.U.switching = !A.U.switching; if (A.U.switching) A._focus = '.alts'; if (d && d.pro) { A.U.pro.sup = 'done'; K.note(A.S, 'student', '学生决定：换一种辅导方式'); } };
  A.acts.sto = (d) => { K.supportDecide(A.S, 'switch', d.id); A.U.switching = false; A.U.pro = {}; A.U.amb = {}; A._top = true; };
  A.acts.shint = (d) => { const c = A.S.support.cur, st = ST(c); if (d && d.pro) { A.U.pro.sup = 'done'; K.note(A.S, 'student', '学生决定：接受，查看下一级提示'); } K.supportHintUp(A.S); const cs = A.U.code[key(c)]; if (c.level === 4 && st.l4fill && cs) { Object.assign(cs.ch, st.l4fill); cs.last = null; } A.U.wrong[key(c)] = false; A._focus = '.hintlist li.new'; };
  A.acts.sgiveup = () => { K.supportGiveUp(A.S); A._top = true; };
  A.acts.smore = () => { K.supportMore(A.S); A._top = true; };
  A.acts.sdone = () => { const v = A.S.verify.status; K.supportDone(A.S); if (v === 'pass') return A.go('path'); if (v) A.acts.vredo(); A.go('verify'); };
  const nextLabel = () => { const v = A.S.verify.status; return v === 'pass' ? '返回学习路径' : v && v !== 'skipped' ? '重新进行独立检测' : '进入独立检测'; };
  A.acts.ssub = () => { const S = A.S, c = S.support.cur, st = ST(c), k = key(c); let p;
    if (st.task.kind === 'code') { const cs = A.cst(k, D.CODE[st.task.codeTask]); const j = K.judge(D.CODE[st.task.codeTask], cs.ch); if (!j) return A.toast('请先填完所有空'); cs.last = j; cs.runs.push(Object.assign({}, cs.ch)); p = { c: cs.ch }; }
    else { if (!A.U.pick[k]) return A.toast('请先选择一个选项'); p = { a: A.U.pick[k] }; }
    const right = K.supportTry(S, p); A.U.wrong[k] = !right; delete A.U.amb.sup; if (right) { A._top = true; return; }
    A._focus = '.pro, .wrongbar';
    /* 主动介入：连续 2 次没有通过时，询问一次是否需要升级提示（遵守提醒偏好） */
    if (c.tries >= 2 && !A.U.pro.sup && !c.capped && c.level < 4 && st.hints.length && A.profile().remindMode !== 'manual') {
      A.U.pro.sup = 'show';
      K.note(S, 'proactive', `主动介入：连续 ${c.tries} 次没有通过，询问是否升级提示`);
      const nextLvName = D.LADDER[c.level]?.name || '下一级提示';
      let failDetail = '';
      if (st.task.kind === 'code') {
        const cs = A.U.code[k];
        const bad = cs?.last?.results?.find((r) => r.verdict !== 'AC');
        failDetail = `编程填空，学生填的空：${JSON.stringify(p.c)}；首个失败测试点：${bad ? `${bad.verdict} (${bad.show})` : '未通过'}`;
      } else {
        failDetail = `选择题，学生本次选了 ${p.a}（未答对）`;
      }
      A.requestNudge?.('sup-' + c.strategy, 'support', `针对辅导「${st.name}」，当前提示等级 L${c.level}，下一级为「${nextLvName}」，连续第 ${c.tries} 次未通过。${failDetail}。请给一句轻点拨并询问是否查看下一级提示。`);
    } };

  /* 提示阶梯：4 级渐隐支架 + 撤除提示后的独立检测 */
  const ladder = (c) => `<div class="ladder-wrap">
    <div class="ladder-note"><span class="tag blue">${c.level >= 5 ? '提示已撤除' : `渐隐支架 · L${c.level} / 4`}</span><span>${c.level >= 5 ? '接下来进入无提示独立检测，验证真实掌握' : '按需逐级给提示，完成后仍需通过无提示独立检测才计为掌握'}</span></div>
    <ol class="ladder">${D.LADDER.map((l) => `<li class="${l.lv < 5 && l.lv >= c.startLevel && l.lv <= c.level ? 'on' : ''}${l.lv === c.level ? ' cur' : ''}${l.lv === 5 ? ' end' : ''}"><span>${l.lv === 5 ? A.icon('flag', 13) : 'L' + l.lv}</span><b>${l.name}</b></li>`).join('')}</ol>
  </div>`;
  const dimLine = (S, st) => { if (st.dim === 'meta') return ['自我评价', '作答正确，但把握程度偏低']; const ds = K.diagnose(S).dims[st.dim]; return [K.DIM_NAME[st.dim], `${A.lv(ds)} ${A.evchips(ds.ids)}`]; };

  /* ---------- 辅导建议 ---------- */
  const proposal = (S, c) => { const st = ST(c); const [dn, dv] = dimLine(S, st);
    const alts = (c.alts.length ? c.alts : Object.keys(D.STRATEGIES).filter((x) => x !== 's6')).filter((x) => x !== c.strategy);
    const propKey = `proposal-${c.strategy}-${S.support.rounds.length}`;
    if (A.canLiveAi?.() && !A.U.proAi?.[propKey]) {
      const badEvs = S.evidence.filter((e) => e.ok !== 1 && e.ok !== null).slice(-4).map((e) => `${e.id}:${e.kind}(${e.note || '未通过'})`).join('；');
      A.requestNudge?.(propKey, 'proposal', `推荐辅导策略「${st.name}」（${st.short}），薄弱维度：${dn}；推荐依据：${c.reason}；近期错题证据：${badEvs || '自我把握度偏低'}。`);
    }
    const aiProp = A.U.proAi?.[propKey];
    const pitchHtml = aiProp?.status === 'loading'
      ? '<p class="pitch pro-loading">小证正在结合你的错题记录整理本轮辅导建议…</p>'
      : `<p class="pitch">${aiProp?.status === 'ready' ? esc(aiProp.text) : st.pitch}</p>`;
    return `<section class="card propose"><div class="pro-h">${A.mode('pro')}<span class="pro-why">${st.dim === 'meta' ? '答对了却没把握' : `${dn}还需要练习`}</span><span class="sp"></span><span class="tag">约 5 分钟</span></div>
      <h2>建议试试「${st.name}」</h2>${pitchHtml}
      <p class="pr-weak"><b>${dn}</b>${dv}</p>
      <div class="actions"><button class="btn lg" data-act="saccept">开始辅导${A.icon('arrow', 17)}</button><button class="btn ghost" data-act="sswitch">换一种方式</button><button class="btn plain" data-act="sdecline">跳过辅导，${nextLabel()}</button></div>
      ${A.U.switching ? `<div class="alts"><p class="muted small">选择其他辅导方式：</p>${alts.map((id) => { const x = D.STRATEGIES[id]; return `<button class="alt" data-act="sto" data-id="${id}"><b>${x.name}</b><span>${x.short}</span><span class="tag">${x.dim === 'meta' ? '自我评价' : K.DIM_NAME[x.dim]}</span></button>`; }).join('')}</div>` : ''}
      <details class="fold"><summary>为什么推荐这一项</summary><div class="fold-b"><dl class="kv3"><div><dt>辅导方式</dt><dd>${st.short}</dd></div><div><dt>推荐依据</dt><dd>${c.reason}</dd></div>
        <div><dt>提示方式</dt><dd>${st.hints.length ? `提示分 4 级，从「${D.LADDER[c.startLevel - 1].name}」开始，需要时再升级。` : '本项辅导不包含解题提示。'}</dd></div></dl></div></details></section>`; };

  /* ---------- 辅导练习 ---------- */
  const lowTable = (S) => { const evs = S.evidence.filter((e) => e.stage === 'rapid' || e.stage === 'deep').filter((e) => e.ok === 1);
    return `<table class="tbl"><thead><tr><th>作答记录</th><th>题型</th><th>结果</th><th>你的把握程度</th></tr></thead><tbody>${evs.map((e) => `<tr><td>${A.evchips([e.id])}</td><td>${e.kind}</td><td>${A.mark(1)} 正确</td><td>${e.conf ? (e.conf === 'low' ? `<span class="tag gold">${A.CONF[e.conf]}</span>` : A.CONF[e.conf]) : '<span class="faint">—</span>'}</td></tr>`).join('')}</tbody></table>
      <p class="info">以上 ${evs.length} 道题全部作答正确，其中 ${evs.filter((e) => e.conf === 'low').length} 道的把握程度为「不太确定」。实际表现高于自我评价。</p>`; };
  const SUP_REVIEW = { s1: [1, '', '回看分界线讲解'], s2: [4, 'twoElem', '用两个数再看一次'], s3: [5, 'notFound', '回看边界与排错'], s4: [6, '', '回看折半效率'], s5: [4, '', '回看两种边界对照'] };
  const working = (S, c) => { const st = ST(c), k = key(c), t = st.task; const wrong = A.U.wrong[k];
    const rv = SUP_REVIEW[c.strategy];
    const prevHints = st.hints.slice(c.startLevel - 1, Math.max(c.startLevel - 1, c.level - 1));
    const curHintText = st.hints[c.level - 1];
    const hints = st.hints.length ? `<section class="card hints">${ladder(c)}
      <ol class="hintlist"><li class="new"><span class="hl-k">本层新增 · L${c.level} ${D.LADDER[c.level - 1].name}</span><div>${curHintText}</div></li></ol>
      ${prevHints.length ? `<details class="fold hint-old"><summary>回看上一级提示（${prevHints.length} 条）</summary><div class="fold-b"><ol class="hintlist">${prevHints.map((h, i) => { const lv = c.startLevel + i; return `<li><span class="hl-k">L${lv} ${D.LADDER[lv - 1].name}</span><div>${h}</div></li>`; }).join('')}</ol></div></details>` : ''}</section>` : '';
    let body;
    if (t.kind === 'code') { const task = D.CODE[t.codeTask]; const cs = A.cst(k, task, c.level === 4 ? st.l4fill : null); body = `<p class="stem">${task.statement}</p>${A.codeBlock(k, task)}${wrong ? A.judgeTable(cs.last, { trace: true }) : ''}`; }
    else if (t.kind === 'reflect') body = `${lowTable(S)}<p class="stem" style="margin-top:18px">${t.stem}</p>${A.mcq(k, t.options)}`;
    else body = `<p class="stem">${t.stem}</p>${A.quiz.exhibit(t)}${A.mcq(k, t.options)}`;
    const ask = st.hints.length && !c.capped;
    const bar = !wrong ? '' : A.U.pro.sup === 'show' ? A.pro({ aiKey: 'sup-' + c.strategy, why: `已经连续 ${c.tries} 次没有通过`, text: `试试下一级「${D.LADDER[c.level].name}」？`,
        acts: [['查看下一级提示', 'shint', ' data-pro="1"', ''], ['我再试试', 'prox', ' data-k="sup"'], ['换一种方式', 'sswitch', ' data-pro="1"']] })
      : `<div class="wrongbar">${A.mark(0)}<div><b>${t.kind === 'code' ? '仍有测试点未通过。' : '回答不正确。'}</b><span>${c.capped ? '已用完提示，可换一种方式再练。' : c.level < 4 && st.hints.length ? '可以再试一次，或查看下一级提示。' : '对照提示再试一次。'}</span></div><span class="sp"></span>
      ${rv ? `<button class="btn plain sm" data-act="reviewLesson" data-sec="${rv[0]}" data-preset="${rv[1]}">${rv[2]}</button>` : ''}
      <button class="btn ghost sm" data-act="sswitch">更换方式</button></div>`;
    const alts = Object.keys(D.STRATEGIES).filter((x) => x !== 's6' && x !== c.strategy);
    return `${hints}<section class="card q"><div class="qhead"><span class="qno">辅导练习</span><span class="tag blue">${st.name}</span>${st.dim === 'meta' ? '' : `<span class="tag">${K.DIM_NAME[st.dim]}</span>`}<span class="sp"></span><span class="faint small">已提交 ${c.tries} 次</span></div>${body}
      ${ask ? A.amb('sup', [...(c.level < 4 ? ['hint'] : []), 'chk', ...(t.kind === 'code' ? ['explain'] : [])]) : ''}${bar}
      ${A.U.switching ? `<div class="alts">${alts.map((id) => { const x = D.STRATEGIES[id]; return `<button class="alt" data-act="sto" data-id="${id}"><b>${x.name}</b><span>${x.short}</span><span class="tag">${K.DIM_NAME[x.dim]}</span></button>`; }).join('')}</div>` : ''}
      <div class="actions">${rv ? `<button class="btn plain sm" data-act="reviewLesson" data-sec="${rv[0]}" data-preset="${rv[1]}">${rv[2]}（保留作答）</button>` : ''}<span class="sp"></span><button class="btn${c.capped ? '' : ' plain'}" data-act="sgiveup">结束本轮</button>${c.capped ? '' : `<button class="btn" data-act="ssub">${t.kind === 'reflect' ? '确认' : '提交'}${A.icon('arrow', 16)}</button>`}</div></section>`; };

  /* ---------- 本轮结束 ---------- */
  const rounds = (S) => { const rs = S.support.rounds; if (!rs.length) return '';
    return `<table class="tbl"><thead><tr><th>轮次</th><th>辅导方式</th><th>结果</th><th>提示等级</th><th></th></tr></thead><tbody>${rs.map((r, i) => { const st = D.STRATEGIES[r.strategy];
      return `<tr><td class="mono">${i + 1}</td><td>${st.name}</td><td>${r.decision === 'decline' ? '<span class="faint">已跳过</span>' : `${A.mark(r.solved ? 1 : 0)} ${r.solved ? '完成' : '未完成'}`}</td><td>${r.decision === 'decline' || !st.hints.length ? '<span class="faint">—</span>' : K.lvName(r.level)}</td><td>${r.ev ? A.evchips([r.ev]) : ''}</td></tr>`; }).join('')}</tbody></table>`; };
  const after = (S, c) => { const st = ST(c); const more = K.canSupportMore(S);
    return `<section class="card"><div class="res-h">${A.mark(c.solved ? 1 : 0)}<h2>${c.solved ? '辅导练习完成' : '本轮辅导结束'}</h2><span class="sp"></span>${c.ev ? A.evchips([c.ev]) : ''}</div>
      <p>${!c.solved ? (c.capped ? '已用完提示。可以先回到讲解，复习后再试。' : '你提前结束了这轮练习，能力评估保持不变。')
        : st.task.kind === 'reflect' ? '已记录你的选择。' : `你在「${K.lvName(c.level)}」的提示下完成了练习。`}</p>
      ${st.hints.length && c.solved ? `${S.verify.status === 'pass' ? '' : ladder({ startLevel: 9, level: 5 })}<p class="info">${S.verify.status === 'pass' ? '回到学习路径，再独立试一次四星任务。' : '这次练习有提示，接下来独立完成检测才能验证掌握情况。'}</p>` : ''}
      <div class="actions"><button class="btn lg" data-act="sdone">${nextLabel()}${A.icon('arrow', 17)}</button>${more ? '<button class="btn ghost" data-act="smore">再练一轮</button>' : ''}${!c.solved ? '<button class="btn plain" data-act="start" data-to="material">回到讲解</button>' : ''}</div></section>
      <details class="fold"><summary>辅导记录（${S.support.rounds.length} 轮）</summary><div class="fold-b">${rounds(S)}</div></details>`; };

  A.views.support = () => { const S = A.S, sp = S.support, c = sp.cur; const head = (sub) => A.head('support', '针对辅导', sub);
    if (!S.deep.done) return { html: `${head()}<section class="card"><p class="empty">完成进阶练习后开放。</p></section>` };
    if (sp.done) return { html: `${head()}<section class="card"><h2>针对辅导已结束</h2><p class="muted">${accepted(S).length ? `共参加 ${accepted(S).length} 轮辅导。` : '本次没有进行辅导。'}</p>${rounds(S)}<div class="actions"><button class="btn" data-act="start" data-to="${S.verify.status && !A.U.redo ? 'path' : 'verify'}">${S.verify.status && !A.U.redo ? '查看学习路径' : '前往独立检测'}${A.icon('arrow', 16)}</button></div></section>` };
    if (!c) return { html: `${head()}<section class="card"><div class="res-h">${A.mark(null)}<h2>${sp.none ? (K.diagnose(S).label.key === 'none' ? '暂时没有足够的作答记录' : '暂无辅导建议') : '已跳过辅导'}</h2></div><p>${sp.none ? sp.noneReason : '能力评估保持不变。'}</p>
      <div class="actions"><button class="btn lg" data-act="sdone">${nextLabel()}${A.icon('arrow', 17)}</button>${!sp.none && K.canSupportMore(S) ? '<button class="btn ghost" data-act="smore">查看其他辅导建议</button>' : ''}</div></section>${sp.rounds.length ? `<section class="card"><h2 class="sec-h">辅导记录</h2>${rounds(S)}</section>` : ''}` };
    if (!c.decision) return { html: `${head()}${proposal(S, c)}` };
    if (c.finished) return { html: `${head()}${after(S, c)}` };
    return { html: `${head()}${working(S, c)}` }; };
})();
