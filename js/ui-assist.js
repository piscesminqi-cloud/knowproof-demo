/* 知证 KnowProof · AI 助教「小证」的四种出现方式
 *   主动介入   Proactive   A.pro()   上下文弹窗：系统发现卡点时主动弹出，学生可以接受、拒绝或换一种方式
 *   环境式辅助 Ambient     A.amb()   题目、代码旁边的快捷提问：点一下，就地回答
 *   主动请求   On-demand   A.fab()   顶栏固定入口，打开对话抽屉自由提问
 *   反思式介入 Reflective  A.refl()  任务结束后的回顾卡片
 * 课内快捷提问与评估依据保留本地规则。自由对话在 ui-chat.js 中接入 DeepSeek。 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc, QA = A.L.QA;
  const qa = (id) => QA.find((x) => x.id === id);
  const working = () => { const c = A.S.support.cur; return A.S.stage === 'support' && c && c.decision === 'accept' && !c.finished ? c : null; };
  const isCode = (c) => D.STRATEGIES[c.strategy].task.kind === 'code';

  /* 练习和检测进行中，助教只解答题意与规则 */
  const quiet = A.quiet = () => {
    const p = A.topicProgress();
    if (p) return p.page === 1 && p.answers[p.index] == null;
    const S = A.S; return (S.stage === 'rapid' && !S.rapid.done) || (S.stage === 'deep' && !S.deep.done) || (S.stage === 'verify' && (!S.verify.status || A.U.redo)) || (S.stage === 'path' && !!A.U.pathTask); };
  const context = () => { const S = A.S, st = S.stage, c = S.support.cur;
    if (st === 'home') return K.proven(S) ? ['「二分查找」已掌握，可以继续学习「二分答案」或「离散化」。', ['mastery', 'pending']] : S.started ? [`「二分查找」进行到「${(D.STAGES.find(s=>s.id===S.resumeAt) || D.STAGES[S.reached]).name}」，可以从上次的位置继续。`, ['mastery', 'pending']]
      : ['从猜数字开始，看看二分查找是怎么缩小范围的。', ['guess', 'what', 'mastery']];
    if (st === 'material') return ['阅读中有不理解的地方，可以随时提问。', ['guess', 'plus1', 'sorted', 'tpl', 'overflow']];
    if (st === 'rapid') return S.rapid.done ? ['基础练习已提交。', ['prelim']] : ['练习期间只解答与题意、规则有关的问题。', ['conf', 'skip']];
    if (st === 'state') return ['可以询问评估结果的依据。', ['whylabel', 'prelim', 'noexp']];
    if (st === 'deep') return S.deep.done ? ['进阶练习已完成，可以询问评估结果的依据。', ['whylabel', 'prelim']] : ['练习期间只解答与题意、规则有关的问题。', ['deepwhy', 'runs', 'skip']];
    if (st === 'support') return working() ? ['需要时可以请求下一级提示，或让我检查当前的作答。', [...(D.STRATEGIES[c.strategy].hints.length ? ['hint', 'chk'] : []), ...(isCode(c) ? ['explain'] : []), 'full']]
      : ['可以询问辅导建议的依据。辅导方式可以更换，也可以跳过。', ['whystrat', 'declineok']];
    if (st === 'verify') return quiet() ? ['独立检测期间不提供解题帮助。', ['vrule', 'vfail']] : ['可以询问检测结果与评估的依据。', ['whylabel', 'prelim', 'vfail']];
    if (st === 'path') return A.U.pathTask ? ['任务进行中，不提供解题帮助。', ['runs']] : ['可以询问路径推荐的依据。', ['whypath', 'other', 'mastery']];
    return ['可以询问报告的阅读方法和评估依据。', ['howread', 'whylabel', 'prelim']]; };

  /* 辅导环节的三个动态回答：升级提示、检查当前作答、逐步演示 */
  const curJudge = (c) => { const st = D.STRATEGIES[c.strategy]; if (st.task.kind !== 'code') return null; const task = D.CODE[st.task.codeTask]; const cs = A.U.code['sup-' + c.strategy]; return { task, ch: cs ? cs.ch : {}, j: cs ? K.judge(task, cs.ch) : null }; };
  const SPECIAL = {
    hint: { q: () => '不要直接给答案，给我一个提示', a: () => { const c = working(); if (!c) return '当前没有进行中的辅导练习。'; const st = D.STRATEGIES[c.strategy];
      if (c.level >= 4) return '已经是最高一级提示。如果仍然无法完成，可以结束本轮辅导，或更换辅导方式。'; K.supportHintUp(A.S); const cs = A.U.code['sup-' + c.strategy]; if (c.level === 4 && st.l4fill && cs) Object.assign(cs.ch, st.l4fill);
      return `<b>${K.lvName(c.level)}</b><br>${st.hints[c.level - 1]}`; } },
    chk: { q: () => { const c = working(); return c && !isCode(c) ? '帮我检查当前的选择' : '帮我检查边界条件'; }, a: () => { const c = working(); if (!c) return '当前没有进行中的辅导练习。'; const st = D.STRATEGIES[c.strategy]; const x = curJudge(c);
      if (!x) { const p = A.U.pick['sup-' + c.strategy]; return p ? `你当前选择了 ${p}。提交前先确认一点：${st.hints[0]}` : '你还没有选择选项。可以先按自己的判断选一个，再对照提示检查。'; }
      if (!x.j) return '代码中还有空没有填。请先全部填完，我再检查。'; if (x.j.allAC) return '当前代码可以通过全部测试点，可以提交。';
      const bad = x.j.results.find((r) => r.verdict !== 'AC');
      return bad.verdict === 'TLE' ? `输入 <span class="mono">${esc(bad.show)}</span> 时程序没有停下来。请推演：区间只剩两个数时，mid 等于多少？执行更新之后，区间有没有变小？`
        : `输入 <span class="mono">${esc(bad.show)}</span> 时，输出与期望不一致。请检查：循环结束时 l 停在哪个位置？这个位置上的数一定满足题目的要求吗？`; } },
    explain: { q: () => '帮我解释这段代码的执行过程', a: () => { const c = working(); const x = c && curJudge(c); if (!x) return '这道练习没有可以演示的代码。'; if (!x.j) return '代码中还有空没有填。请先全部填完，我再按你的代码逐步演示。';
      const r = x.j.results.find((y) => y.verdict !== 'AC') || x.j.results[0]; return `按你当前的代码执行：${A.traceBox(r)}`; } },
  };
  const label = (id) => (SPECIAL[id] ? SPECIAL[id].q() : qa(id).q);
  const answer = (id) => { const x = { S: A.S, D, K, A }; if (SPECIAL[id]) return SPECIAL[id].a(); const it = qa(id); return typeof it.a === 'function' ? it.a(x) : it.a; };

  /* ---------- 环境式辅助：快捷提问贴在内容旁边，回答就地展开 ---------- */
  A.amb = (slot, ids) => { const cur = A.U.amb[slot];
    return `<div class="amb"><div class="amb-h">${A.mode('amb')}<div class="chips">${ids.map((id) => `<button class="chip${cur && cur.id === id ? ' on' : ''}" data-act="amb" data-slot="${slot}" data-q="${id}">${label(id)}</button>`).join('')}</div></div>
      ${cur ? `<div class="amb-a">${A.xz('sm')}<div class="bub">${cur.html}</div><button class="x" data-act="ambx" data-slot="${slot}" aria-label="收起回答">×</button></div>` : ''}</div>`; };
  A.acts.amb = (d) => { const q = label(d.q); K.note(A.S, 'ambient', `点选快捷提问：${q}`); A.U.amb[d.slot] = { id: d.q, html: answer(d.q) }; };
  A.acts.ambx = (d) => { delete A.U.amb[d.slot]; };

  /* ---------- 主动介入：上下文弹窗。why 写明触发原因，acts 为 [文字, 操作, 附加属性, 样式] ---------- */
  A.pro = (o) => `<div class="pro" role="dialog" aria-label="小证主动介入"><div class="pro-h">${A.mode('pro')}<span class="pro-why">${o.why}</span></div><p>${o.text}</p>
    <div class="pro-acts">${o.acts.map((b) => `<button class="btn sm ${b[3] === undefined ? 'ghost' : b[3]}" data-act="${b[1]}"${b[2] || ''}>${b[0]}</button>`).join('')}</div></div>`;

  /* ---------- 反思式介入：任务后的回顾卡片 ---------- */
  A.refl = (title, body) => `<section class="card refl"><div class="refl-h">${A.mode('ref')}<h3>${title}</h3></div>${body}</section>`;

  // 固定在页头，避免遮挡代码或提交按钮。
  A.fab = () => `<button class="tbtn ask" data-act="chat" data-from="header" aria-label="问小证" title="${quiet() ? '答题时只解答题意和规则' : '问小证'}">${A.xz('sm')}问小证</button>`;
  A.courseHelp = { context, label, answer, match: text => QA.find(x => x.re.test(text)) };
})();
