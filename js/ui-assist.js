/* 知证 KnowProof · AI 助教「小证」的四种出现方式、提醒偏好与延迟/行为触发
 *   主动介入   Proactive   A.pro()   上下文弹窗（小证想问你）：卡点或主动陪伴阅读时出现，可忽略
 *   环境式辅助 Ambient     A.amb()   题目、代码旁边的本地课程解释：点一下，就地回答，不联网
 *   主动请求   On-demand   A.fab()   顶栏固定入口，打开对话抽屉自由提问（发送时才联网）
 *   反思式介入 Reflective  A.refl()  任务结束后的回顾卡片 */
(function () {
  const A = window.A, D = A.D, K = A.K, esc = A.esc, QA = A.L.QA;
  const qa = (id) => QA.find((x) => x.id === id);
  const working = () => { const c = A.S.support.cur; return A.S.stage === 'support' && c && c.decision === 'accept' && !c.finished ? c : null; };
  const isCode = (c) => D.STRATEGIES[c.strategy].task.kind === 'code';

  A.DELAY_ASK_MS = 45000;
  const REMIND_LABELS = [
    ['proactive', '主动陪伴'],
    ['stuck', '卡住再提醒'],
    ['manual', '只在我提问时回答'],
  ];

  /* 同一时间最多显示一个主动提示 */
  A.hasActivePro = (exceptKey) => Object.entries(A.U.pro || {}).some(([k, v]) => {
    if (k === exceptKey) return false;
    return v === 'show' || (k === 'delay' && typeof v === 'string' && v.startsWith('sec-'));
  });

  A.remindModeBar = (cls = '') => {
    const cur = A.profile().remindMode;
    const dot = !A.guideSeen?.('remind') ? '<i class="new-dot" aria-hidden="true"></i>' : '';
    return `<div class="remind-bar ${cls}" role="group" aria-label="小证提醒方式">
      <span class="rb-lab">提醒方式${dot}</span>
      <span class="seg">${REMIND_LABELS.map(([id, text]) =>
        `<button class="${cur === id ? 'on' : ''}" data-act="setRemindMode" data-v="${id}" aria-pressed="${cur === id}">${text}</button>`).join('')}</span>
    </div>`;
  };

  /* 练习和检测进行中，助教只解答题意与规则 */
  const quiet = A.quiet = () => {
    const p = A.topicProgress();
    if (p) return p.page === 1 && p.answers[p.index] == null;
    const S = A.S;
    return (S.stage === 'rapid' && !S.rapid.done) || (S.stage === 'deep' && !S.deep.done)
      || (S.stage === 'verify' && (!S.verify.status || A.U.redo)) || (S.stage === 'path' && !!A.U.pathTask);
  };

  const context = () => {
    const S = A.S, st = S.stage, c = S.support.cur;
    if (st === 'home') return K.proven(S) ? ['「二分查找」已掌握，可以继续学习「二分答案」或「离散化」。', ['mastery', 'pending']]
      : S.started ? [`「二分查找」进行到「${(D.STAGES.find((s) => s.id === S.resumeAt) || D.STAGES[S.reached]).name}」，可以从上次的位置继续。`, ['mastery', 'pending']]
      : ['从「定位第一个引入 Bug 的代码版本」入手，一步步看清二分查找怎样缩小范围。', ['pass_first', 'what', 'mastery']];
    if (st === 'material') {
      const idx = Number.isInteger(S.lessonIndex) ? S.lessonIndex : 0;
      const raw = (A.L.SECTION_QA && A.L.SECTION_QA[idx]) || ['pass_first', 'plus1', 'sorted'];
      const list = idx === 6 && !A.U.sec7?.guess && !A.U.sec7?.showViz ? raw.filter((q) => q !== 'double_once') : raw;
      return [`当前是第 ${idx + 1} 节「${A.lesson?.titles?.[idx] || ''}」，可以直接问本节相关的问题。`, list];
    }
    if (st === 'rapid') return S.rapid.done ? ['基础练习已提交。', ['prelim']] : ['练习期间只解答与题意、规则有关的问题。', ['conf', 'skip']];
    if (st === 'state') return ['可以询问评估结果的依据。', ['whylabel', 'prelim', 'noexp']];
    if (st === 'deep') return S.deep.done ? ['进阶练习已完成，可以询问评估结果的依据。', ['whylabel', 'prelim']] : ['练习期间只解答与题意、规则有关的问题。', ['deepwhy', 'runs', 'skip']];
    if (st === 'support') return working() ? ['需要时可以请求下一级提示，或让我检查当前的作答。', [...(D.STRATEGIES[c.strategy].hints.length ? ['hint', 'chk'] : []), ...(isCode(c) ? ['explain'] : []), 'full']]
      : ['可以询问辅导建议的依据。辅导方式可以更换，也可以跳过。', ['whystrat', 'declineok']];
    if (st === 'verify') return quiet() ? ['独立检测期间不提供解题帮助。', ['vrule', 'vfail']] : ['可以询问检测结果与评估的依据。', ['whylabel', 'prelim', 'vfail']];
    if (st === 'path') return A.U.pathTask ? ['任务进行中，不提供解题帮助。', ['runs']] : ['可以询问路径推荐的依据。', ['whypath', 'other', 'mastery']];
    return ['可以询问报告的阅读方法和评估依据。', ['howread', 'whylabel', 'prelim']];
  };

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
  const label = (id) => (SPECIAL[id] ? SPECIAL[id].q() : qa(id)?.q || id);
  const answer = (id) => { const x = { S: A.S, D, K, A }; if (SPECIAL[id]) return SPECIAL[id].a(); const it = qa(id); if (!it) return '暂无对应课程解释。'; return typeof it.a === 'function' ? it.a(x) : it.a; };

  /* ---------- 环境式辅助：区分「查看课程解释（本地）」与「向小证提问」 ---------- */
  A.amb = (slot, ids) => {
    const cur = A.U.amb[slot];
    const isLesson = slot === 'lesson';
    return `<div class="amb">
      <div class="amb-top">
        ${A.mode('amb')}
        <span class="amb-kind">${isLesson ? '查看课程解释（本地）' : '本地快捷说明'}</span>
        ${isLesson ? `<button class="btn plain sm amb-ask-btn" data-act="chat" data-from="lesson">${A.icon('chat', 14)}向小证提问</button>` : ''}
      </div>
      <div class="amb-h">
        <div class="chips">${ids.map((id) => `<button class="chip${cur && cur.id === id ? ' on' : ''}" data-act="amb" data-slot="${slot}" data-q="${id}">${label(id)}</button>`).join('')}</div>
      </div>
      ${cur ? `<div class="amb-a">${A.xz('sm')}<div class="bub"><span class="local-src">本地课程解释</span>${cur.html}</div><button class="x" data-act="ambx" data-slot="${slot}" aria-label="收起回答">×</button></div>` : ''}
      ${isLesson ? A.remindModeBar('remind-inline') : ''}
    </div>`;
  };
  A.acts.amb = (d) => {
    A.cancelRemindTimer?.();
    A.clearDelayPrompt?.();
    const q = label(d.q);
    K.note(A.S, 'ambient', `点选快捷提问：${q}`);
    A.U.amb[d.slot] = { id: d.q, html: answer(d.q) };
  };
  A.acts.ambx = (d) => { delete A.U.amb[d.slot]; };

  /* ---------- 实时大模型主动介入引擎（仅真实在线学生触发，离线/演练优雅降级） ---------- */
  let nudgeSeq = 0;
  A.canLiveAi = () => Boolean(A.S && A.S.persona === 'me' && !A.tour && /^https?:$/.test(window.location?.protocol || '') && typeof window.fetch === 'function');
  A.requestNudge = (key, scene, detail, opts = {}) => {
    if (!A.canLiveAi() || !A.evalApi) return false;
    const u = A.U;
    u.proAi = u.proAi || {};
    const prev = u.proAi[key];
    if (prev && prev.detail === detail && (prev.status === 'loading' || prev.status === 'ready')) return true;
    const seq = ++nudgeSeq;
    u.proAi[key] = { status: 'loading', seq, detail };
    A.evalApi({ kind: 'nudge', scene, stage: opts.stage || A.S.stage, detail }).then((res) => {
      if (A.U !== u || !u.proAi || u.proAi[key]?.seq !== seq) return;
      if (res && typeof res.text === 'string' && res.text.trim()) {
        u.proAi[key] = { status: 'ready', seq, detail, text: res.text.trim(), why: (res.why || '').trim() };
        if (opts.onReady) opts.onReady(u.proAi[key]);
        else A.render();
      } else {
        u.proAi[key] = { status: 'fallback', seq, detail };
        if (opts.onFallback) opts.onFallback();
        else A.render();
      }
    });
    return true;
  };

  /* ---------- 主动介入：「小证想问你」 ---------- */
  A.pro = (o) => {
    const ai = o.aiKey ? A.U?.proAi?.[o.aiKey] : null;
    const why = ai?.status === 'ready' && ai.why ? esc(ai.why) : o.why;
    const body = ai?.status === 'loading'
      ? '<p class="pro-loading">小证正在结合你刚才的作答组织一句针对性提醒…</p>'
      : ai?.status === 'ready'
        ? `<p>${esc(ai.text)}</p>`
        : `<p>${o.text}</p>`;
    return `<div class="pro" role="region" aria-label="小证想问你">
    <div class="pro-h">${A.mode('pro')}<span class="pro-title-tag">小证想问你</span><span class="pro-why">${why}</span></div>
    ${body}
    <div class="pro-acts">${o.acts.map((b) => `<button class="btn sm ${b[3] === undefined ? 'ghost' : b[3]}" data-act="${b[1]}"${b[2] || ''}>${b[0]}</button>`).join('')}</div>
  </div>`;
  };

  /* ---------- 主动陪伴模式下的阅读停顿主动提问（在线全 8 节实时生成思考题；离线回退第 2、7 节） ---------- */
  const delayDetail = (secIdx) => {
    const title = A.lesson?.titles?.[secIdx] || `第 ${secIdx + 1} 节`;
    const p = A.profile();
    const goal = p.goal || '';
    const pain = p.survey?.pain || '';
    const interacted = secIdx === 0 ? (A.U.sec1?.picked != null ? '已选过版本' : '尚未点选版本')
      : secIdx === 1 ? (A.U.sec2?.picked ? '已作答单调性判断' : '停留在单调性对比图前')
      : secIdx === 2 ? `推演模式：${A.U.walk?.mode || 'demo'}，第 ${(A.U.walk?.step || 0) + 1} 轮`
      : secIdx === 3 ? `正在看 ${A.U.sec4?.activeBranch || 'if'} 分支代码`
      : secIdx === 4 ? `当前对比模式：${A.U.sec5?.mode || 'first'}`
      : secIdx === 5 ? `正在排查：${A.U.sec6?.tab || 'loop'}`
      : secIdx === 6 ? '停留在 1024 与 2048 折半效率对比前'
      : '正在看独立应用与小结';
    return `二分查找第 ${secIdx + 1}/8 节「${title}」；状态：${interacted}；学习目标：${goal || '掌握二分查找'}；常见困扰：${pain || '无'}。请现场提一个紧扣本节核心思路的轻量思考题。`;
  };

  A.delayPromptHtml = (secIdx) => {
    const ai = A.U?.proAi?.['delay-' + secIdx];
    if (ai?.status === 'ready') {
      return A.pro({
        why: esc(ai.why || `读到第 ${secIdx + 1} 节 · 随堂小思考`),
        text: esc(ai.text),
        acts: [
          ['和小证聊聊这题', 'delayChat', ` data-sec="${secIdx}"`, ''],
          ['自己想想', 'delayDismiss', ` data-sec="${secIdx}"`, 'ghost'],
          ['继续学习', 'delayDismiss', ` data-sec="${secIdx}"`, 'plain'],
        ],
      });
    }
    const dp = A.L.DELAY_PROMPTS?.[secIdx];
    if (!dp) return '';
    return A.pro({
      why: dp.why,
      text: dp.text,
      acts: [
        ['自己想想', 'delayDismiss', ` data-sec="${secIdx}"`, 'ghost'],
        ['看解释', 'delayExplain', ` data-sec="${secIdx}" data-q="${dp.explainId}"`, ''],
        ['继续学习', 'delayDismiss', ` data-sec="${secIdx}"`, 'plain'],
      ],
    });
  };
  A.clearDelayPrompt = () => {
    if (A.U?.pro?.delay) delete A.U.pro.delay;
    if (typeof document !== 'undefined' && document.querySelectorAll) {
      document.querySelectorAll('.pro-slot').forEach((el) => { el.innerHTML = ''; });
    }
    A.invalidateMainCache?.();
  };
  A.acts.delayDismiss = (d) => {
    const secIdx = Number(d.sec);
    A.U.proDismissed['delay-' + secIdx] = true;
    A.clearDelayPrompt();
    K.note(A.S, 'student', '学生决定：暂时忽略思考题，继续学习');
  };
  A.acts.delayChat = (d) => {
    const secIdx = Number(d.sec);
    const ai = A.U?.proAi?.['delay-' + secIdx];
    A.U.proDismissed['delay-' + secIdx] = true;
    A.clearDelayPrompt();
    K.note(A.S, 'student', '学生决定：就小证提出的思考题展开对话');
    A.acts.chat?.({ from: 'proactive' });
    if (ai?.text && A.setChatDraft) {
      A.setChatDraft(`关于你刚问的思考题：「${ai.text}」，我的想法是：`);
    }
  };
  A.acts.delayExplain = (d) => {
    const secIdx = Number(d.sec);
    A.U.proDismissed['delay-' + secIdx] = true;
    A.clearDelayPrompt();
    K.note(A.S, 'student', '学生决定：查看思考题对应的本地课程解释');
    A.acts.amb({ slot: 'lesson', q: d.q });
  };

  let delayTimer = null, delayKey = '';
  A.cancelRemindTimer = () => {
    if (delayTimer) { clearTimeout(delayTimer); delayTimer = null; }
    delayKey = '';
  };
  const delayEligible = () => {
    if (A.tour || A.activeTopic() || quiet() || A.U.drawer || A.onboard?.isActive?.() || document.hidden) return null;
    if (A.S.stage !== 'material' || A.profile().remindMode !== 'proactive') return null;
    const secIdx = Number.isInteger(A.S.lessonIndex) ? A.S.lessonIndex : 0;
    if (!A.canLiveAi() && !A.L.DELAY_PROMPTS?.[secIdx]) return null;
    // 第 2 节或第 7 节学生已作答/看演示后，不再触发延迟思考题
    if (secIdx === 1 && A.U.sec2?.picked) return null;
    if (secIdx === 6 && (A.U.sec7?.guess || A.U.sec7?.showViz)) return null;
    if (A.U.proDismissed?.['delay-' + secIdx]) return null;
    if (A.U.amb?.lesson) return null;
    if (A.U.pro?.delay === 'sec-' + secIdx || A.hasActivePro('delay')) return null;
    return secIdx;
  };
  const showDelaySlot = (secIdx, key) => {
    const html = A.delayPromptHtml(secIdx);
    if (!html) return;
    A.U.pro.delay = key;
    K.note(A.S, 'proactive', `主动陪伴：在第 ${secIdx + 1} 节阅读约 ${Math.round(A.DELAY_ASK_MS / 1000)} 秒后提出一道思考题`);
    // 就地写入预留槽位，不整体重绘、不抢焦点、不滚动页面，并同步失效 mainHtml 缓存以免关闭失效
    const slot = document.querySelector(`.pro-slot[data-pro-delay="${secIdx}"]`);
    if (slot) {
      slot.innerHTML = html;
      A.invalidateMainCache?.();
    }
  };
  A.syncRemindTimer = () => {
    const secIdx = delayEligible();
    if (secIdx === null) {
      A.cancelRemindTimer();
      return;
    }
    const key = 'sec-' + secIdx;
    if (delayTimer && delayKey === key) return;
    A.cancelRemindTimer();
    delayKey = key;
    const snapU = A.U;
    delayTimer = setTimeout(() => {
      delayTimer = null;
      delayKey = '';
      if (A.U !== snapU) return;
      const nowSec = delayEligible();
      if (nowSec !== secIdx) return;
      if (A.canLiveAi()) {
        A.requestNudge('delay-' + secIdx, 'delay', delayDetail(secIdx), {
          stage: 'material',
          onReady: () => { if (A.U === snapU && delayEligible() === secIdx) showDelaySlot(secIdx, key); },
          onFallback: () => { if (A.U === snapU && delayEligible() === secIdx && A.L.DELAY_PROMPTS?.[secIdx]) showDelaySlot(secIdx, key); },
        });
      } else {
        showDelaySlot(secIdx, key);
      }
    }, A.DELAY_ASK_MS);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) A.cancelRemindTimer();
    else A.syncRemindTimer();
  });

  /* ---------- 反思式介入：任务后的回顾卡片 ---------- */
  A.refl = (title, body) => `<section class="card refl"><div class="refl-h">${A.mode('ref')}<h3>${title}</h3></div>${body}</section>`;

  // 固定在页头，避免遮挡代码或提交按钮。保留小证头像，与原版顶栏一致。
  A.fab = () => {
    const on = A.U.drawer === 'chat';
    return `<button class="tbtn ask${on ? ' on' : ''}" data-act="chat" data-from="header" aria-label="问小证" aria-pressed="${on}" title="${quiet() ? '答题时只解答题意和规则' : '问小证（并排打开，不遮挡原题）'}">${A.xz('sm')}问小证</button>`;
  };
  A.courseHelp = { context, label, answer, match: (text) => QA.find((x) => x.re.test(text)) };
})();
