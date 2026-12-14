/* 知证 KnowProof · 01 知识地图 */
(function () {
  const A = window.A, D = A.D, K = A.K;
  const TOTAL = D.TREE.reduce((s,m) => s + m.nodes.length, 0);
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
    const hint = s === 'open' ? (n.id === 'bsearch' ? '推荐' : '') : WORD[s];
    return `<button class="node ${s}" data-act="node" data-id="${n.id}" title="${WORD[s]}"><span class="ix">${i+1}</span>${n.name}${s === 'sealed' ? `<span class="mark ok" aria-label="已完成">${A.icon('ok',11,3)}</span>` : hint ? `<span class="st">${hint}</span>` : ''}</button>`;
  };
  const prog = (c, n) => { const w = (x) => `width:${(x / n * 100).toFixed(1)}%`;
    return `<div class="prog" role="img" aria-label="已完成 ${c.sealed} 个，共 ${n} 个"><i style="${w(c.sealed)}"></i><i class="p" style="${w(c.pending+c.review)}"></i><i class="l" style="${w(c.live)}"></i></div>`; };
  /* 基础算法常驻展开，其他章节记住本次展开状态 */
  const chapter = (m, i) => { const c = counts(m.nodes), n = m.nodes.length; const no = String(i + 1).padStart(2, '0');
    if (m.nodes.some((x) => x.id === 'bsearch')) return `<section class="card chap"><div class="chap-h"><span class="chap-no">${no}</span><div><h3>${m.name}</h3><p>${m.desc}</p></div>
      <div class="chap-p"><b>${c.sealed} / ${n}</b><small>已完成</small></div></div>${prog(c, n)}<div class="nodes">${m.nodes.map(nodeBtn).join('')}</div></section>`;
    return `<details class="fold chaprow" data-chapter="${m.id}"><summary><span class="chap-no">${no}</span><b>${m.name}</b><span class="cr-d">${m.desc}</span><span class="cr-p">${c.sealed} / ${n}</span></summary><div class="fold-b"><div class="nodes">${m.nodes.map(nodeBtn).join('')}</div></div></details>`; };

  const resumePoint = () => D.STAGES.find(s => s.id === A.S.resumeAt) || D.STAGES[A.S.reached];
  // 用一组可直接读懂的数字预览本节内容，不要求先读代码。
  const example = () => {
    const row = (label, mid, exclude) => `<div class="example-row"><span>${label}</span>${[1,2,3,4,5,6,7].map(n =>
      `<b class="${n === mid ? 'mid' : n <= exclude ? 'out' : ''}">${n}</b>`).join('')}</div>`;
    return `<figure class="example"><figcaption>在这排数里找 6</figcaption>
      ${row('先看',4,0)}${row('再看',6,4)}
      <p>6 比 4 大，再看右边三个数的中间，正好是 6。</p></figure>`;
  };
  A.views.home = () => {
    const S = A.S, c = counts(D.TREE.flatMap(m => m.nodes));
    const done = K.proven(S), cur = resumePoint();
    const last = A.topicNode(S.lastTopic), p = last && S.courses?.[last.id];
    const lesson = cur.id === 'material' ? ` · 第 ${(S.lessonIndex || 0) + 1} 节` : '';
    const label = p ? last.chapter.name : done ? '已掌握' : S.started ? '继续学习' : '基础算法入门';
    const desc = p ? (p.page === 2 ? '随堂练习已完成，可以回看解析。' : A.topics[last.id].example)
      : done ? '接下来可以学习「二分答案」或「离散化」。'
      : S.started ? `上次学到「${cur.name}${lesson}」${A.storageFailed ? ' · 当前浏览器无法保存进度' : ''}`
      : '从 1 到 100 选个数，怎样在 7 次内猜中？';
    const btn = p ? `<button class="btn lg" data-act="topicOpen" data-id="${last.id}">${p.page===2?'查看学习报告':'继续学习'}</button>`
      : done ? `<button class="btn lg" data-act="start" data-to="report">查看学习报告</button>`
      : S.started ? `<button class="btn lg" data-act="resume">${cur.id === 'report' ? '查看学习报告' : '继续学习'}</button>`
      : `<button class="btn lg" data-act="start" data-to="material">开始学习</button>
        <button class="btn plain" data-act="start" data-to="rapid">直接练习</button>`;
    const answered = p?.answers.filter(v => v != null).length;
    const side = p ? `<div class="td-side"><div class="td-n"><b>${answered}</b><span> / 3 题</span></div><p>随堂练习</p><div class="prog"><i class="l" style="width:${answered/3*100}%"></i></div></div>`
      : S.started ? `<div class="td-side">
      <div class="td-n"><b>${cur.id === 'report' ? 8 : K.stageIdx(cur.id)}</b><span> / 8 步</span></div>
      <p>${cur.name}</p><div class="prog"><i class="l" style="width:${K.stageIdx(cur.id)*12.5}%"></i></div>
      ${done ? '<span class="stamp sm">已<br>掌握</span>' : ''}</div>` : example();
    return { html: `<section class="today${p || S.started ? '' : ' intro'}"><div class="td-main">
        <span class="eyebrow">${label}</span><h1>${p ? last.name : '二分查找'}</h1><p>${desc}</p>
        <div class="actions">${btn}</div></div>${side}
        <button class="tutor-art" data-act="chat" data-from="home" title="问小证" aria-label="和算法助教小证聊聊">
          <img src="assets/xiaozheng.png" width="1254" height="1254" alt="拿着课本的蓝鲸助教小证" fetchpriority="high">
        </button></section>
      <div class="map-h"><h2>知识地图</h2><span class="map-note">${D.TREE.length} 章 · 全部可学</span>
        <span class="map-stats">已完成 ${c.sealed} / ${TOTAL}</span></div>
      <div class="chapters">${D.TREE.map(chapter).join('')}</div>
      <details class="fold map-guide"><summary>地图图例与助教使用说明</summary><div class="fold-b">
        <p class="muted">短课的三道题全部答对会标为已完成。二分查找按独立检测和四星任务记录掌握情况。</p>
        <div class="legend">${Object.entries(WORD).map(([k,v])=>`<span><i class="dot ${k}"></i>${v}</span>`).join('')}</div>
        <section class="xzmodes"><ol>${Object.keys(A.MODES).map(k => `<li><b>${A.MODES[k][0]}</b><p>${A.MODES[k][2]}</p></li>`).join('')}</ol></section>
      </div></details>` };
  };

  A.acts.node = (d) => {
    if (d.id !== 'bsearch' && A.S.stage === 'home') return A.acts.topicOpen(d);
    A.U.nodeId = d.id;
    A.U.drawer = 'node';
  };
  A.acts.resume = () => A.go(resumePoint().id);
  A.acts.start = (d) => A.go(d.to);
  A.acts.restart = () => { const { guide, courses, persona } = A.S; A.S = { ...K.newSession(persona), guide, courses }; A.U = A.freshU(); A._top = true; A.toast('已重新开始二分查找'); };

  /* 知识点详情抽屉 */
  A.drawers.node = () => { const n = D.TREE.flatMap((m) => m.nodes).find((x) => x.id === A.U.nodeId); const ch = D.TREE.find((m) => m.nodes.includes(n)); const s = A.nodeStatus(n); const S = A.S;
    const tagc = { sealed:'green', pending:'gold', live:'blue', review:'gold', open:'' }[s];
    const headRow = `<div class="meta" style="margin-top:0"><span class="tag ${tagc}">${WORD[s]}</span><span class="tag">${ch.name}</span></div>`;
    if (n.id !== 'bsearch') return { title:n.name, body:`${headRow}<p class="preview-copy">${A.esc(A.topics[n.id].intro)}</p>
      <button class="btn" data-act="topicOpen" data-id="${n.id}">${s === 'open' ? '开始学习' : '继续学习'}${A.icon('arrow',16)}</button>` };
    const i = D.NODE_INFO.bsearch;
    return { title: '二分查找', body: `${headRow}<p style="margin-top:14px">${i.intro}</p>
      <div class="kv" style="margin-top:12px"><span>难度</span><b>${i.level}</b></div><div class="kv"><span>讲解时长</span><b>约 ${i.mins} 分钟</b></div><div class="kv"><span>代码部分会用到</span><b>${i.pre.join('、')}</b></div><div class="kv"><span>推荐后续</span><b>二分答案、离散化</b></div>
      <div class="outcomes"><h3>学完本节，你将能够</h3><ul>${i.outcomes.map((o) => `<li>${A.icon('ok', 15, 2.6)}<span>${o}</span></li>`).join('')}</ul></div>
      <h3 style="margin-top:18px">包含内容</h3><ul class="plainlist">${i.contents.map((c) => `<li>${c}</li>`).join('')}</ul>
      <div class="actions">${S.started ? `<button class="btn" data-act="resume">继续学习${A.icon('arrow', 16)}</button><button class="btn ghost" data-act="restart">重新开始</button>`
        : `<button class="btn" data-act="start" data-to="material">开始学习${A.icon('arrow', 16)}</button><button class="btn ghost" data-act="start" data-to="rapid">已学过，直接练习</button>`}</div>` }; };
})();
