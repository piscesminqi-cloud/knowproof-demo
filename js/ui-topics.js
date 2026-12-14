/* 知识地图中的独立短课。二分查找仍沿用原有的诊断、检测和学习路径。 */
(function () {
  const A = window.A, { D, esc } = A;
  const steps = ['知识讲解', '随堂练习', '学习报告'];
  const catalog = D.TREE.flatMap(chapter => chapter.nodes.map(node => ({ ...node, chapter })));
  const byId = new Map(catalog.map(n => [n.id, n]));
  const entry = id => byId.has(id) && A.topics[id] ? byId.get(id) : null;
  const score = (lesson, answers) => lesson.quiz.filter((q, i) => answers[i] === q[2]).length;
  const progress = id => A.S.courses?.[id];
  const complete = (p, lesson) => p.answers.length === lesson.quiz.length && !p.answers.includes(null);
  const letter = i => 'ABC'[i];
  const button = (act, label, extra = '', cls = '') =>
    `<button class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
  const pageBtn = (page, text, cls) => button('topicPage', text, `data-page="${page}"`, cls);
  const lessonBtn = (id, text, cls) => button('topicOpen', text, `data-id="${id}"`, cls);

  A.topicNode = entry;
  A.activeTopic = () => entry(A.U.topicId);
  A.topicProgress = () => progress(A.U.topicId);
  A.topicStatus = id => {
    const p = progress(id);
    if (!p) return 'open';
    if (p.passed) return 'sealed';
    return p.result ? 'review' : 'live';
  };

  function open(id) {
    if (id === 'bsearch') {
      if (A.S.started) A.acts.resume();
      else A.go('material');
      return;
    }
    if (!entry(id)) return false;
    if (A.S.stage !== 'home') A.go('home');
    A.U.drawer = null;
    A.U.toast = null;
    A.U.topicId = A.S.lastTopic = id;
    A.S.courses ||= {};
    A.S.courses[id] ||= { page:0, index:0, answers:[], history:[] };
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
  A.acts.topicAnswer = ({ v }) => {
    const p = A.topicProgress(), lesson = A.topics[A.U.topicId], pick = Number(v);
    if (!p || p.page !== 1 || p.answers[p.index] != null || ![0,1,2].includes(pick)) return false;
    const idx = p.index, ok = lesson.quiz[idx][2] === pick;
    p.answers[idx] = pick;
    p.history.push({ idx, pick, ok, time:Date.now() });
    if (p.history.length > 60) p.history.shift();
    if (complete(p, lesson)) {
      p.result = p.answers.slice();
      if (score(lesson, p.result) === lesson.quiz.length) p.passed = true;
    }
    A._focus = '.topic-feedback';
  };
  // 重练时只在本轮错题之间翻页。查看作答时可以逐题翻回，不更改原答案。
  const order = p => p.round || A.topics[A.U.topicId].quiz.map((_,i) => i);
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
    if (!p?.result || !complete(p,A.topics[A.U.topicId])) return false;
    delete p.round;
    p.index = 0;
    goPage(1);
  };
  A.acts.topicRetry = ({ mode }) => {
    const p = A.topicProgress(), lesson = A.topics[A.U.topicId];
    if (!p?.result) return false;
    p.answers = lesson.quiz.map((q, i) => mode === 'wrong' && p.result[i] === q[2] ? q[2] : null);
    p.round = lesson.quiz.map((_,i)=>i).filter(i=>p.answers[i]==null);
    if (!p.round.length) { delete p.round; p.answers = []; }
    p.index = order(p)[0];
    goPage(1);
  };

  A.topicRail = () => {
    const p = A.topicProgress();
    return `<nav class="rail topic-rail" aria-label="学习步骤"><div class="rail-t">学习步骤</div><ol>
      ${steps.map((s,i) => `<li class="${p.page === i ? 'cur' : i < p.page ? 'done' : ''}">
        <button data-act="topicPage" data-page="${i}" ${i === 2 && !p.result ? 'disabled' : ''} ${p.page === i ? 'aria-current="step"' : ''}><span class="no">${i + 1}</span>${s}</button></li>`).join('')}
      </ol><button class="rail-back" data-act="home">${A.icon('back',14)}返回知识地图</button></nav>`;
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
    const finished = complete(p, lesson);
    const label = finished ? '查看学习报告' : p.answers.length ? '继续练习' : '开始练习';
    return `<article class="topic-read">
      <p class="topic-intro">${esc(lesson.intro)}</p>
      ${n.id === 'euler' ? eulerDemo() : ''}
      <section class="topic-example">
        <h2>${esc(lesson.example)}</h2>
        <ol>${lesson.steps.map((line,i) => `<li><span>${i+1}</span>${esc(line)}</li>`).join('')}</ol>
      </section>
      <p class="topic-tip"><b>留意</b>${esc(lesson.tip)}</p>
      <details class="fold"><summary>查看伪代码</summary><div class="fold-b"><pre><code>${esc(lesson.code)}</code></pre></div></details>
      <div class="actions">${pageBtn(finished ? 2 : 1,label + A.icon('arrow',16))}
        ${pre ? `<span class="topic-pre">复习相关知识${pre}</span>` : ''}</div>
    </article>`;
  }
  function practice(lesson, p) {
    const i = p.index, [q, choices, key, explanation] = lesson.quiz[i];
    const pick = p.answers[i], answered = pick != null, ok = pick === key;
    const ids = order(p), pos = ids.indexOf(i);
    const prev = pos>0 ? button('topicPrev', A.icon('back',16)+'上一题','','ghost') : '';
    const next = pos === ids.length-1 ? '查看学习报告' : '下一题';
    return `<section class="card topic-practice">
      ${A.qhead(i+1,lesson.quiz.length,'随堂练习')}
      <h2>${esc(q)}</h2>
      <div class="opts">${choices.map((s,j) => `<button class="opt ${answered ? j===key?'correct':j===pick?'mistake':'' : ''}" data-act="topicAnswer" data-v="${j}" ${answered?'disabled':''}>
        <span class="k">${letter(j)}</span><span>${esc(s)}${j === pick ? '（你的选择）' : ''}</span></button>`).join('')}</div>
      ${answered ? `<div class="topic-feedback" role="status"><b>${ok ? '答对了' : '正确答案是 ' + letter(key)}</b>${esc(explanation)}</div>` : ''}
      <div class="actions">${prev}${pageBtn(0,'返回讲解','plain')}${answered ? button('topicNext',next) : ''}</div>
    </section>`;
  }
  function review(lesson, p, n) {
    const total = lesson.quiz.length, count = score(lesson,p.result);
    const next = catalog[catalog.indexOf(n)+1];
    const retrying = !complete(p,lesson);
    return `<section class="card topic-report">
      <h2>${retrying ? '上次学习报告' : '学习报告'}<span>答对 ${count} / ${total} 题</span></h2>
      <p>${count === total ? '本节练习全部答对。' : '再看看没答对的题，试着用自己的话解释一遍。'}</p>
      <div class="actions">
        ${retrying ? pageBtn(1,'继续练习') : count < total ? button('topicRetry','重练错题','data-mode="wrong"')
          : next ? lessonBtn(next.id, '下一节 · ' + next.name) : button('home','返回知识地图')}
        ${!retrying ? button('topicRetry','全部重练','','ghost') : ''}
        ${!retrying ? button('topicReview','回看作答','','plain') : ''}
        ${pageBtn(0,'返回讲解','plain')}
      </div>
      <ol>${lesson.quiz.map(([q, opts, key, why],i) => `<li>
        <h3>${A.mark(key === p.result[i] ? 1 : 0)}${i+1}. ${esc(q)}</h3>
        <p>你的选择　${esc(opts[p.result[i]])}${p.result[i]===key?'':`<br>正确答案　${esc(opts[key])}`}</p>
        <p>${esc(why)}</p></li>`).join('')}</ol>
    </section>`;
  }

  A.views.topic = () => {
    const n = A.activeTopic(), lesson = A.topics[n.id], p = progress(n.id);
    const view = p.page === 0 ? reading(n,lesson,p) : p.page === 1 ? practice(lesson,p) : review(lesson,p,n);
    return A.courseTitle(n.name) + view;
  };
  const recorded = () => catalog.filter(n => progress(n.id)?.history.length);
  A.topicRecordCount = () => recorded().reduce((total,n) => total + progress(n.id).history.length, 0);
  const records = n => `<ol class="evlist">${[...progress(n.id).history].reverse().map(r => {
    const [q,choices] = A.topics[n.id].quiz[r.idx];
    return `<li class="evi"><div class="evi-h">${A.mark(r.ok ? 1:0)}第 ${r.idx+1} 题<span class="sp"></span>${A.fmtTime(r.time)}</div>
      <p>${esc(q)}</p><p>你的选择　${esc(choices[r.pick])}</p></li>`;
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
