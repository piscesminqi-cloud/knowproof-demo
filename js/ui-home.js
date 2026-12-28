/* 知证 KnowProof · 01 知识地图 */
(function () {
  const A = window.A, D = A.D, K = A.K;
  const WORD = { sealed:'已完成', pending:'待检测', live:'学习中', review:'待复习', open:'未开始' };
  A.nodeStatus = n => {
    if (n.id !== 'bsearch') return A.topicStatus(n.id);
    const S = A.S;
    return K.proven(S) ? 'sealed' : S.verify.status ? 'pending' : S.started ? 'live' : 'open';
  };
  const counts = nodes => {
    const c = { sealed:0, pending:0, live:0, review:0, open:0 };
    nodes.forEach(n => c[A.nodeStatus(n)]++);
    return c;
  };
  const nodeBtn = (n,i) => {
    const s = A.nodeStatus(n);
    const flagship = n.id === 'bsearch';
    const hint = s === 'open' ? (flagship ? '8 步诊断 · 推荐' : '') : (flagship && s === 'live' ? '8 步 · 学习中' : WORD[s]);
    return `<button class="node ${s}${flagship ? ' is-flagship' : ''}" data-act="node" data-id="${n.id}" title="${WORD[s]}"><span class="ix">${String(i+1).padStart(2,'0')}</span>${n.name}${s === 'sealed' ? `<span class="mark ok" aria-label="已完成">${A.icon('ok',11,3)}</span>` : hint ? `<span class="st">${hint}</span>` : ''}</button>`;
  };
  const prog = (c, n) => { const w = (x) => `width:${(x / n * 100).toFixed(1)}%`;
    return `<div class="prog" role="img" aria-label="已完成 ${c.sealed} 个，共 ${n} 个"><i style="${w(c.sealed)}"></i><i class="p" style="${w(c.pending+c.review)}"></i><i class="l" style="${w(c.live)}"></i></div>`; };
  /* 基础算法常驻展开，其他章节记住本次展开状态 */
  const chapter = (m, i) => { const c = counts(m.nodes), n = m.nodes.length; const no = String(i + 1).padStart(2, '0');
    if (m.nodes.some((x) => x.id === 'bsearch')) return `<section class="card chap"><div class="chap-h"><span class="chap-no">${no}</span><div><h3>${m.name}</h3><p>${m.desc}</p></div>
      <div class="chap-p"><b>${c.sealed} / ${n}</b><small>已完成</small></div></div>${prog(c, n)}<div class="nodes">${m.nodes.map(nodeBtn).join('')}</div></section>`;
    return `<details class="fold chaprow" data-chapter="${m.id}"><summary><span class="chap-no">${no}</span><b>${m.name}</b><span class="cr-d">${m.desc}</span><span class="cr-p">${c.sealed} / ${n}</span></summary><div class="fold-b"><div class="nodes">${m.nodes.map(nodeBtn).join('')}</div></div></details>`; };

  const resumePoint = () => D.STAGES.find(s => s.id === A.S.resumeAt) || D.STAGES[A.S.reached];
  const REMIND_INFO = [
    ['proactive', '主动陪伴', '关键操作后可邀请预测，并在指定阅读页尝试延迟思考题'],
    ['stuck', '卡住再提醒', '正常阅读时保持安静，连续出错两次等明确困难出现时再提示（默认）'],
    ['manual', '只在我提问时回答', '关闭主动提问和主动升级提示，保留手动求助与操作反馈'],
  ];
  const STUDY_INFO = [['demo', '先看示范'], ['try', '自己试试']];
  const masteryInfo = (S) => {
    const dg = K.diagnose(S);
    const sealed = D.DIMS.filter((d) => dg.dims[d.id].phase === 'seal').length;
    if (K.proven(S)) return { sealed, state: '已掌握', tag: 'green', nextId: 'report', nextText: '查看学习报告' };
    if (S.verify.status === 'pass') {
      const s4 = S.star4.status;
      return {
        sealed,
        state: s4 ? '四星迁移任务未通过' : '核心 4 项已验证 · 待做四星任务',
        tag: s4 ? 'gold' : 'blue',
        nextId: K.pathAdvice(S).options[0].id,
        nextText: s4 ? '补差或重做四星' : '开始四星任务',
      };
    }
    if (S.verify.status === 'partial' || S.verify.status === 'fail') {
      const adv = K.pathAdvice(S);
      return {
        sealed,
        state: S.verify.status === 'partial' ? '独立检测部分通过' : '独立检测未通过',
        tag: 'gold',
        nextId: adv.options[0].id,
        nextText: adv.options[0].id === 'support' ? '继续补差辅导' : '重新检测',
      };
    }
    if (!S.rapid.done) return { sealed, state: '尚未独立检测', tag: '', nextId: 'rapid', nextText: '继续基础练习' };
    if (!S.deep.done) return { sealed, state: '尚未独立检测', tag: '', nextId: 'deep', nextText: '继续进阶练习' };
    return { sealed, state: '尚未独立检测', tag: '', nextId: 'verify', nextText: '开始检测' };
  };
  A.views.home = () => {
    const S = A.S, allNodes = D.TREE.flatMap(m => m.nodes), c = counts(allNodes), totalNodes = allNodes.length, info = D.NODE_INFO.bsearch;
    const done = K.proven(S), cur = resumePoint();
    const last = A.topicNode(S.lastTopic), p = last && S.courses?.[last.id];
    const secIdx = Number.isInteger(S.lessonIndex) ? S.lessonIndex : 0;
    const lesson = cur.id === 'material' ? ` · 第 ${secIdx + 1} 节` : '';
    const mInfo = S.started && !p ? masteryInfo(S) : null;
    const atReport = cur.id === 'report';
    const label = p ? last.chapter.name : done ? '已掌握' : S.started ? '继续学习' : '推荐学习';
    const headline = p ? last.name : '二分查找';
    const savedEntryId = A.profile().entry?.bsearch;
    const savedEntry = savedEntryId && D.NODE_INFO.bsearch.entries.find((r) => r.id === savedEntryId);
    const startLabel = !savedEntry || savedEntry.id === 'first' ? '开始学习'
      : savedEntry.id === 'code' ? '从第 4 节开始'
      : savedEntry.id === 'boundary' ? '从第 5 节开始'
      : '开始基础练习';
    const startBtn = savedEntry
      ? `<button class="btn lg" data-act="pickEntry" data-entry="${savedEntry.id}">${startLabel}${A.icon('arrow', 16)}</button>`
      : `<button class="btn lg" data-act="start" data-to="material">开始学习${A.icon('arrow', 16)}</button>`;
    const walkStepTip = cur.id === 'material' && secIdx === 2 && A.U.walk?.step > 0 ? ` · 上次停在第 ${A.U.walk.step + 1} 轮` : '';
    const desc = p ? (p.page === 2 ? '随堂练习已完成，可以回看解析。' : A.esc(A.topics[last.id].example))
      : done ? '五项能力全部通过独立检测，接下来可以学习「二分答案」或「离散化」。'
      : S.started ? (atReport ? `上次位置：学习报告 · ${mInfo.state}` : `上次学到「${cur.name}${lesson}${walkStepTip}」${A.storageFailed ? ' · 当前浏览器无法保存进度' : ''}`)
      : `${info.problem}：${info.question}`;
    const reportPrimary = mInfo && ['rapid', 'deep'].includes(mInfo.nextId)
      ? `<button class="btn lg" data-act="start" data-to="${mInfo.nextId}">${mInfo.nextText}</button>`
      : mInfo ? `<button class="btn lg" data-act="pact" data-id="${mInfo.nextId}">${mInfo.nextText}</button>` : '';
    const btn = p ? `<button class="btn lg" data-act="topicOpen" data-id="${last.id}">${p.page===2?'查看学习报告':'继续学习'}${A.icon('arrow', 16)}</button>`
      : done ? `<button class="btn lg" data-act="start" data-to="report">查看学习报告${A.icon('arrow', 16)}</button>`
      : S.started && atReport ? `${reportPrimary}<button class="btn plain" data-act="start" data-to="report">回看报告</button>`
      : S.started ? `<button class="btn lg" data-act="resume">继续${cur.id === 'material' ? `第 ${secIdx + 1} 节` : cur.name}${A.icon('arrow', 16)}</button>`
      : `${startBtn}`;
    /* 首页独立全景展板：直接大方展示小证的四种按需介入方式，附一键体验入口 */
    const xzShowcase = `<section class="card xzmodes" aria-label="AI 助教小证的四种出现方式">
      <div class="xm-h">
        ${A.xz()}
        <div>
          <h3>AI 助教「小证」</h3>
          <p>不是一个随时给答案的聊天框。它只在四种时候出现，每一种的样子都不同。</p>
        </div>
      </div>
      <ol>${Object.entries(A.MODES).map(([k, [title, en, text, when]]) => `<li class="xm-col xm-${k}">
        <div class="xm-top"><span class="aim aim-${k}"><i>${title}</i></span><span class="xm-en">${en}</span></div>
        <div class="xm-when">${when}</div>
        <p>${text}</p>
        <button type="button" class="xm-try" data-act="aidemo" data-m="${k}">预览效果${A.icon('arrow', 13)}</button>
      </li>`).join('')}</ol>
    </section>`;
    const answered = p?.answers.filter(v => v != null).length;
    const stepNo = cur.id === 'report' ? 8 : K.stageIdx(cur.id);
    const side = p ? `<div class="td-side"><div class="td-n"><b>${answered}</b><span> / 3 题</span></div><p>随堂练习</p><div class="prog"><i class="l" style="width:${answered/3*100}%"></i></div></div>`
      : S.started ? `<div class="td-side">
        <div class="td-pos"><span>上次位置</span><b>${atReport ? '学习报告' : `${cur.name}${lesson}`}</b></div>
        <div class="td-n" style="margin-top:8px"><b>${mInfo.sealed}</b><span> / 5 项已验证</span></div>
        <div class="prog"><i style="width:${mInfo.sealed * 20}%"></i></div>
        <p class="td-side-sub">${mInfo.state}${!atReport ? ` · 流程 ${stepNo}/8` : ''}</p>
        ${done ? '<span class="stamp sm">已<br>掌握</span>' : ''}</div>`
      : `<div class="td-side">
        <div class="td-n"><b>${c.sealed}</b><span> / ${totalNodes}</span></div>
        <p class="td-side-k">个知识点已掌握</p>
        ${prog(c, totalNodes)}
        <p class="td-side-sub">${savedEntry && savedEntry.id !== 'first' ? `已选起点 · ${startLabel}` : '核心示范 · 二分查找'}</p>
        <p class="td-side-sub">约 ${info.mins} 分钟 · 讲练诊测一体</p></div>`;
    return { html: `<section class="today${p || S.started ? '' : ' intro'}">
        <div class="td-main">
          <span class="eyebrow">${label}</span>
          <h1>${headline}</h1>
          <p>${desc}</p>
          <div class="actions">${btn}</div>
        </div>
        ${side}
        <button class="tutor-art" data-act="chat" data-from="home" title="问小证" aria-label="和算法助教小证聊聊">
          <img src="assets/xiaozheng.png" width="1254" height="1254" alt="拿着课本的蓝鲸助教小证" fetchpriority="high">
        </button>
      </section>
      ${A.atlas(D.TREE.map(chapter).join(''), c.sealed)}
      ${xzShowcase}` };
  };

  A.acts.node = (d) => {
    if (d.id !== 'bsearch' && A.S.stage === 'home') return A.acts.topicOpen(d);
    A.U.nodeId = d.id;
    A.U.entryOpen = '';
    A.U.drawer = 'node';
  };
  A.acts.resume = () => A.go(resumePoint().id);
  A.acts.start = (d) => {
    if (d.entry) A.setEntry('bsearch', d.entry);
    A.go(d.to);
  };
  A.acts.pickEntry = (d) => {
    const route = D.NODE_INFO.bsearch.entries.find((x) => x.id === d.entry);
    if (!route) return false;
    A.setEntry('bsearch', route.id);
    if (route.stage === 'material') A.S.lessonIndex = route.lessonIndex;
    A.go(route.stage);
  };
  A.acts.jumpLesson = (d) => {
    const idx = Number(d.i);
    const total = A.lesson?.titles?.length || 8;
    if (!Number.isInteger(idx) || idx < 0 || idx >= total) return false;
    A.S.lessonIndex = idx;
    A.go('material');
  };
  A.acts.restart = () => {
    const { guide, courses, persona } = A.S;
    const prev = A.profile();
    const profile = K.normalizeProfile({ ...prev, entry: { ...prev.entry } });
    delete profile.entry.bsearch;
    A.S = { ...K.newSession(persona), guide, courses, profile };
    A.U = A.freshU();
    A._top = true;
    A.toast('已重新开始二分查找');
  };

  /* 知识点详情抽屉 */
  A.drawers.node = () => { const n = D.TREE.flatMap((m) => m.nodes).find((x) => x.id === A.U.nodeId); const ch = D.TREE.find((m) => m.nodes.includes(n)); const s = A.nodeStatus(n); const S = A.S;
    const tagc = { sealed:'green', pending:'gold', live:'blue', review:'gold', open:'' }[s];
    const headRow = `<div class="meta" style="margin-top:0"><span class="tag ${tagc}">${WORD[s]}</span><span class="tag">${ch.name}</span></div>`;
    if (n.id !== 'bsearch') return { title:n.name, body:`${headRow}<p class="preview-copy">${A.esc(A.topics[n.id].intro)}</p>
      <button class="btn" data-act="topicOpen" data-id="${n.id}">${s === 'open' ? '开始学习' : '继续学习'}${A.icon('arrow',16)}</button>` };
    const i = D.NODE_INFO.bsearch, prof = A.profile(), titles = A.lesson?.titles || [];
    const remindDesc = REMIND_INFO.find(([id]) => id === prof.remindMode)?.[2] || '';
    const foldOpen = (k) => (A.U.folds[k] ? ' open' : '');
    const drawerEntry = prof.entry?.bsearch && i.entries.find((r) => r.id === prof.entry.bsearch);
    const drawerStartBtn = drawerEntry && drawerEntry.id !== 'first'
      ? `<button class="btn" data-act="pickEntry" data-entry="${drawerEntry.id}">${drawerEntry.id === 'code' ? '从第 4 节开始' : drawerEntry.id === 'boundary' ? '从第 5 节开始' : '开始基础练习'}${A.icon('arrow', 16)}</button>`
      : `<button class="btn" data-act="start" data-to="material">开始学习${A.icon('arrow', 16)}</button>`;
    return { title: '二分查找', body: `${headRow}
      <div class="node-problem"><h3>${i.problem}</h3><p>${i.question}</p><p class="muted">${i.intro}</p></div>
      <div class="actions" style="margin-top:16px">${S.started
        ? `<button class="btn" data-act="resume">继续学习${A.icon('arrow', 16)}</button><button class="btn plain" data-act="restart">重新开始</button>`
        : `${drawerStartBtn}`}</div>
      <div class="node-folds">
        <details class="fold" data-fold="node-goals"${foldOpen('node-goals')}><summary>完整目标、前置知识与预计时长</summary><div class="fold-b">
          <div class="kv"><span>难度</span><b>${i.level}</b></div><div class="kv"><span>讲解时长</span><b>约 ${i.mins} 分钟</b></div><div class="kv"><span>代码部分会用到</span><b>${i.pre.join('、')}</b></div><div class="kv"><span>推荐后续</span><b>二分答案、离散化</b></div>
          <div class="outcomes"><h3>学完本节，你将能够</h3><ul>${i.outcomes.map((o) => `<li>${A.icon('ok', 15, 2.6)}<span>${o}</span></li>`).join('')}</ul></div>
          <h3 style="margin-top:16px">包含内容</h3><ul class="plainlist">${i.contents.map((c) => `<li>${c}</li>`).join('')}</ul>
        </div></details>
        ${titles.length ? `<details class="fold" data-fold="node-toc"${foldOpen('node-toc')}><summary>八节讲解目录（按需跳转）</summary><div class="fold-b">
          <ol class="node-toc">${titles.map((t, idx) => `<li><button data-act="jumpLesson" data-i="${idx}"${S.started && S.stage === 'material' && (S.lessonIndex || 0) === idx ? ' aria-current="step"' : ''}><span>${String(idx + 1).padStart(2, '0')}</span>${t}</button></li>`).join('')}</ol>
        </div></details>` : ''}
        <details class="fold" data-fold="node-prefs"${foldOpen('node-prefs')}><summary>学习偏好与重置</summary><div class="fold-b">
          <div class="pref-row"><span>推演方式</span><div class="seg" role="group" aria-label="推演方式">${STUDY_INFO.map(([id, text]) => `<button class="${prof.studyMode === id ? 'on' : ''}" data-act="setStudyMode" data-v="${id}" aria-pressed="${prof.studyMode === id}">${text}</button>`).join('')}</div></div>
          <div class="pref-row"><span>小证提醒</span><div class="seg pref-seg" role="group" aria-label="小证提醒方式">${REMIND_INFO.map(([id, text]) => `<button class="${prof.remindMode === id ? 'on' : ''}" data-act="setRemindMode" data-v="${id}" aria-pressed="${prof.remindMode === id}">${text}</button>`).join('')}</div><p class="faint small">${remindDesc}</p></div>
          <div class="pref-reset"><button class="btn ghost sm" data-act="resetPrefs">重置学习偏好</button><span class="faint small">保留答题记录、进度和成绩</span></div>
        </div></details>
      </div>` }; };
})();
