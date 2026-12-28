/* 知识地图中的独立短课。二分查找仍沿用原有的诊断、检测和学习路径。 */
(function () {
  const A = window.A, { D, esc } = A;
  const steps = ['知识讲解', '随堂练习', '学习报告'];
  const catalog = D.TREE.flatMap(chapter => chapter.nodes.map(node => ({ ...node, chapter })));
  const byId = new Map(catalog.map(n => [n.id, n]));
  const entry = id => byId.has(id) && A.topics[id] ? byId.get(id) : null;
  const Q = A.quiz;
  const progress = id => A.S.courses?.[id];
  const bank = () => A.challenges[A.U.topicId];
  const complete = p => bank().every((_,i) => p.answers[i] != null);
  const fresh = id => ({ version:2, page:0, index:0, answers:[], history:[],
    layouts:A.challenges[id].map(q => Q.shuffle(q)) });
  const button = (act, label, extra = '', cls = '') =>
    `<button class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
  const pageBtn = (page, text, cls) => button('topicPage', text, `data-page="${page}"`, cls);
  const lessonBtn = (id, text, cls) => button('topicOpen', text, `data-id="${id}"`, cls);

  // 原题库只保存了选项序号。保留成绩和记录，不用新题重判旧答案。
  A.restoreTopics = courses => {
    for (const [id,p] of Object.entries(courses || {})) {
      if (p.version === 2 || !entry(id)) continue;
      const { history, passed, ...previous } = p;
      courses[id] = { ...fresh(id), history, passed, previous };
    }
  };
  A.topicNode = entry;
  A.activeTopic = () => entry(A.U.topicId);
  A.topicProgress = () => progress(A.U.topicId);
  A.topicStatus = id => {
    const p = progress(id);
    if (!p) return 'open';
    if (p.passed) return 'sealed';
    return p.result || p.previous?.result ? 'review' : 'live';
  };

  function open(id) {
    if (id === 'bsearch') {
      if (A.S.started) A.acts.resume();
      else if (A.profile().entry?.bsearch && A.acts.pickEntry) A.acts.pickEntry({ entry: A.profile().entry.bsearch });
      else A.go('material');
      return;
    }
    if (!entry(id)) return false;
    if (A.S.stage !== 'home') A.go('home');
    A.U.drawer = null;
    A.U.toast = null;
    A.U.topicId = A.S.lastTopic = id;
    A.S.courses ||= {};
    A.S.courses[id] ||= fresh(id);
    A._top = true;
  }
  // 跨课复习时保留来路。返回只切换到之前的课，不回滚作答或重复评分。
  A.acts.topicOpen = ({id}) => {
    if (A.U.topicId && A.U.topicId !== id && byId.has(id)) {
      (A.U.lessonTrail ||= []).push(A.U.topicId);
    }
    return open(id);
  };
  A.acts.courseBack = () => {
    const previous = A.U.lessonTrail?.pop();
    if (!previous) return A.acts.home();
    const trail = A.U.lessonTrail;
    open(previous);
    A.U.lessonTrail = trail;
  };

  // 课程地址可以收藏或直接分享，URL 不含作答。演示学生不覆盖个人链接。
  A.syncTopicAddress = () => {
    if (!window.history || A.tour || A.S.persona !== 'me') return;
    const hash = window.location.hash;
    const target = A.activeTopic() ? '#topic/' + A.U.topicId : '';
    const leavingMap = hash === '#map' && A.S.stage !== 'home';
    if (target === hash || (!target && !hash.startsWith('#topic/') && !leavingMap)) return;
    const url = target || (window.location.pathname + window.location.search);
    try {
      if (target) window.history.pushState(null, '', url);
      else window.history.replaceState(null, '', url);
    } catch { /* 文件预览环境可能禁用浏览历史，课程仍然可用。 */ }
  };
  A.readTopicAddress = () => {
    if (A.tour || A.S.persona !== 'me') return;
    const id = window.location?.hash?.match(/^#topic\/([a-z0-9]+)$/)?.[1];
    if (entry(id)) {
      A.U.lessonTrail = [];
      open(id);
    }
    else if (A.activeTopic()) A.go('home');
    else if (window.location?.hash === '#map') {
      if (A.S.stage !== 'home') A.go('home');
      Object.assign(A.U.atlas ||= {}, {view:'map',chapter:'',selected:'',expanded:false});
      A._focus = '#map';
    }
  };
  window.addEventListener('hashchange', () => {
    if (A.tour || A.S.persona !== 'me') return;
    A.readTopicAddress();
    A.save();
    A.render();
  });

  function goPage(page) {
    const p = A.topicProgress();
    if (!p || ![0,1,2].includes(page) || (page === 2 && !p.result)) return false;
    p.page = page;
    A._top = true;
  }
  A.acts.topicPage = d => goPage(Number(d.page));
  const pending = p => p?.page === 1 && p.answers[p.index] == null;
  A.acts.topicPick = ({v}) => {
    const p = A.topicProgress(), id = Number(v);
    if (!pending(p)) return false;
    const q = bank()[p.index];
    if (!Number.isInteger(id) || id < 0 || id >= q.options.length) return false;
    if (q.mode !== 'multi' && q.mode !== 'order') p.draft = id;
    else {
      const picks = p.draft || [];
      p.draft = picks.includes(id) ? picks.filter(i => i !== id) : [...picks, id];
    }
  };
  A.acts.topicClear = () => {
    const p = A.topicProgress();
    if (!pending(p) || bank()[p.index].mode !== 'order') return false;
    delete p.draft;
  };
  A.acts.topicSubmit = () => {
    const p = A.topicProgress();
    if (!pending(p)) return false;
    const idx = p.index, pick = p.draft, questions = bank(), q = questions[idx];
    if (!Q.ready(q,pick)) return false;
    const ok = Q.correct(q,pick);
    p.answers[idx] = pick;
    delete p.draft;
    p.history.push({ idx, pick, ok, version:p.version, time:Date.now() });
    if (p.history.length > 60) p.history.shift();
    if (complete(p)) {
      p.result = p.answers.slice();
      if (questions.every((item,i) => Q.correct(item,p.result[i]))) { p.passed = true; A.U.stamp = true; }
    }
    A._focus = '.topic-feedback';
  };
  // 重练时只在本轮错题之间翻页。查看作答时可以逐题翻回，不更改原答案。
  const order = p => p.round || bank().map((_,i) => i);
  A.acts.topicPrev = () => {
    const p = A.topicProgress();
    if (!p || p.page !== 1) return false;
    const ids = order(p), pos = ids.indexOf(p.index);
    if (pos <= 0) return false;
    p.index = ids[pos-1];
    A._top = true;
  };
  A.acts.topicNext = () => {
    const p = A.topicProgress();
    if (!p || p.page !== 1 || p.answers[p.index] == null) return false;
    const ids = order(p), next = ids[ids.indexOf(p.index)+1];
    if (next == null) return goPage(2);
    p.index = next;
    A._top = true;
  };
  A.acts.topicReview = () => {
    const p = A.topicProgress();
    if (!p?.result || !complete(p)) return false;
    delete p.round;
    p.index = 0;
    goPage(1);
  };
  A.acts.topicRetry = ({ mode }) => {
    const p = A.topicProgress();
    if (!p?.result || !complete(p)) return false;
    const questions = bank();
    const round = questions.map((_,i) => i).filter(i => mode !== 'wrong' || !Q.correct(questions[i],p.result[i]));
    if (!round.length) return false;
    p.round = round;
    p.answers = p.result.slice();
    for (const i of round) {
      p.answers[i] = null;
      p.layouts[i] = Q.shuffle(questions[i], p.layouts[i]);
    }
    p.index = round[0];
    goPage(1);
  };

  A.topicRail = () => {
    const p = A.topicProgress();
    return `<nav class="rail topic-rail" aria-label="学习步骤"><div class="rail-t">短课速览 · 3 步</div><ol>
      ${steps.map((s,i) => `<li class="${p.page === i ? 'cur' : i < p.page ? 'done' : ''}">
        <button data-act="topicPage" data-page="${i}" ${i === 2 && !p.result ? 'disabled' : ''} ${p.page === i ? 'aria-current="step"' : ''}><span class="no">${i + 1}</span>${s}</button></li>`).join('')}
      </ol><div class="rail-flagship"><p>想体验完整 8 步诊断闭环？</p><button data-act="topicOpen" data-id="bsearch">前往「二分查找」${A.icon('arrow', 13)}</button></div>
      <button class="rail-back" data-act="home">${A.icon('back',14)}返回知识地图</button></nav>`;
  };

  // 可操作的互质示例，结果由最大公约数计算，φ(1) 也为 1。
  function gcd(a,b) {
    while (b) [a,b] = [b,a % b];
    return a;
  }
  A.acts.eulerN = ({ v }) => {
    const n = Number(v);
    if (A.U.topicId !== 'euler' || !Number.isInteger(n) || n < 1 || n > 36) return false;
    A.U.eulerN = n;
  };
  function eulerDemo() {
    const n = A.U.eulerN || 12;
    const values = Array.from({length:n}, (_, i) => i + 1);
    const hits = values.filter(x => gcd(x,n) === 1);
    const adjust = (value, label, text) => `<button data-act="eulerN" data-v="${value}" aria-label="${label}" ${value<1||value>36?'disabled':''}>${text}</button>`;
    return `<div class="phi-lab">
      <div class="phi-line"><div class="phi-pick">${adjust(n-1,'减小 n','−')}<b>n = ${n}</b>${adjust(n+1,'增大 n','+')}</div>
        <strong aria-live="polite">φ(${n}) = ${hits.length}</strong></div>
      <div class="phi-numbers">${values.map(x => `<span class="${hits.includes(x)?'coprime':''}" aria-label="${x} 与 ${n} ${hits.includes(x)?'互质':'不互质'}">${x}</span>`).join('')}</div>
      <p>紫色的 ${hits.length} 个数与 ${n} 互质，它们和 ${n} 的最大公约数都是 1。</p>
    </div>`;
  }

  function reading(n, lesson, p) {
    const pre = (n.pre || []).map(id => lessonBtn(id, byId.get(id).name, 'plain')).join('');
    const finished = complete(p);
    const label = finished ? '查看学习报告' : p.answers.length || p.draft != null ?
      '继续练习' : p.previous?.answers.length ? '试试新题' : '开始练习';
    return `<article class="card topic-read">
      <p class="topic-intro">${esc(lesson.intro)}</p>
      ${n.id === 'euler' ? eulerDemo() : ''}
      <section class="topic-example">
        <h2>${esc(lesson.example)}</h2>
        <ol>${lesson.steps.map((line,i) => `<li><span>${i+1}</span>${esc(line)}</li>`).join('')}</ol>
      </section>
      <p class="topic-tip"><b>留意</b>${esc(lesson.tip)}</p>
      <details class="fold topic-code-fold"><summary>查看核心代码（C++）</summary><div class="fold-b"><div class="code-card"><div class="code-card-h"><span>C++ · 核心模板</span><span class="faint">含思路注释</span></div><pre><code>${esc(lesson.code)}</code></pre></div></div></details>
      <div class="actions">${pageBtn(finished ? 2 : 1,label + A.icon('arrow',16))}
        ${pre ? `<span class="topic-pre">复习相关知识${pre}</span>` : ''}</div>
    </article>`;
  }
  function practice(p) {
    const i = p.index, questions = bank(), q = questions[i];
    const submitted = p.answers[i] != null, value = submitted ? p.answers[i] : p.draft;
    const layout = p.layouts[i];
    const ids = order(p), pos = ids.indexOf(i);
    const prev = pos>0 ? button('topicPrev', A.icon('back',16)+'上一题','','ghost') : '';
    const next = pos === ids.length-1 ? '查看学习报告' : '下一题';
    const retry = ids.length < questions.length;
    const sequence = q.mode === 'order' && value ? value.map(j => q.options[j]) : [];
    return `<section class="card topic-practice">
      ${A.qhead(pos+1,ids.length,(retry ? '错题重练 · ' : '') + esc(q.type))}
      <h2>${esc(q.stem)}</h2>
      ${Q.exhibit(q,sequence,!submitted)}
      ${Q.options(q,layout,value,submitted)}
      ${submitted ? Q.feedback(q,value) : ''}
      <div class="actions">${prev}${pageBtn(0,'返回讲解','plain')}
        ${submitted ? button('topicNext',next) : button('topicSubmit','提交答案',Q.ready(q,value)?'':'disabled')}</div>
    </section>`;
  }
  function review(p, n) {
    const questions = bank(), total = questions.length;
    const count = questions.filter((q,i) => Q.correct(q,p.result[i])).length;
    const next = catalog[catalog.indexOf(n)+1];
    const retrying = !complete(p);
    const sealed = !retrying && count === total;
    return `<section class="card topic-report${sealed ? ' is-sealed' : ''}">
      ${sealed ? `<span class="stamp sm${A.U.stamp ? ' drop' : ''}">已<br>完成</span>` : ''}
      <h2>${retrying ? '上次学习报告' : '学习报告'}<span>答对 ${count} / ${total} 题</span></h2>
      <p>${count === total ? '本节练习全部答对。' : '建议重练　' + questions.filter((q,i) => !Q.correct(q,p.result[i])).map(q => esc(q.type)).join('、')}</p>
      <div class="actions">
        ${retrying ? pageBtn(1,'继续练习') : count < total ? button('topicRetry','重练错题','data-mode="wrong"')
          : next ? lessonBtn(next.id, '下一节 · ' + next.name) : button('home','返回知识地图')}
        ${!retrying ? button('topicRetry','全部重练','','ghost') : ''}
        ${!retrying ? button('topicReview','回看作答','','plain') : ''}
        ${pageBtn(0,'返回讲解','plain')}
      </div>
      <ol>${questions.map((q,i) => {
        const ok = Q.correct(q,p.result[i]);
        return `<li>
          <h3>${A.mark(ok ? 1 : 0)}${i+1}. ${esc(q.stem)}</h3>
          ${q.rows || q.graph || q.code ? `<details class="quiz-context"><summary>查看题目材料</summary>${Q.exhibit(q)}</details>` : ''}
          <p>你的${q.mode === 'order' ? '顺序' : '选择'}　${esc(Q.describe(q,p.result[i]))}${ok?'':`<br>正确答案　${esc(Q.describe(q,q.answer))}`}</p>
          <p>${esc(q.why)}</p></li>`;
      }).join('')}</ol>
    </section>`;
  }

  A.views.topic = () => {
    const n = A.activeTopic(), lesson = A.topics[n.id], p = progress(n.id);
    const view = p.page === 0 ? reading(n,lesson,p) : p.page === 1 ? practice(p) : review(p,n);
    return `<div class="page-h topic-h"><span class="eyebrow">${esc(n.chapter.name)} · 3 步速览短课</span>${A.courseTitle(n.name)}</div>` + view;
  };
  const recorded = () => catalog.filter(n => progress(n.id)?.history.length);
  A.topicRecordCount = () => recorded().reduce((total,n) => total + progress(n.id).history.length, 0);
  const records = n => `<ol class="evlist">${[...progress(n.id).history].reverse().map(r => {
    if (r.version !== 2) return `<li class="evi"><div class="evi-h">${A.mark(r.ok ? 1:0)}原练习 · 第 ${r.idx+1} 题<span class="sp"></span>${A.fmtTime(r.time)}</div>
      <p>当时选择了 ${'ABC'[r.pick]}　${r.ok ? '答对' : '答错'}</p></li>`;
    const q = A.challenges[n.id][r.idx];
    return `<li class="evi"><div class="evi-h">${A.mark(r.ok ? 1:0)}第 ${r.idx+1} 题<span class="sp"></span>${A.fmtTime(r.time)}</div>
      <p>${esc(q.stem)}</p><p>你的${q.mode === 'order' ? '顺序' : '选择'}　${esc(Q.describe(q,r.pick))}</p></li>`;
  }).join('')}</ol>`;
  A.topicRecords = () => {
    const n = A.activeTopic();
    return { title:'作答记录', sub:n.name, body:progress(n.id).history.length ? records(n)
      : '<p class="empty">完成一道随堂练习后，这里会显示你的作答。</p>' };
  };
  A.topicOverview = () => recorded().map(n => `<details class="fold">
    <summary>${n.name} · ${progress(n.id).history.length} 条</summary>
    <div class="fold-b">${records(n)}</div></details>`).join('');
})();
