/* 小证的提问抽屉。只有明确发送的问题才会交给同源服务，聊天内容不写入学习存档。 */
(function () {
  const A = window.A, { esc, K, D } = A;
  const course = () => A.activeTopic() || (A.S.stage === 'home' && A.topicNode(A.S.lastTopic));
  const restricted = () => A.quiet() || A.S.stage === 'verify';
  const canConnect = () => !restricted() && /^https?:$/.test(window.location?.protocol) && !!window.fetch;
  const dynamic = id => ['hint','chk','explain'].includes(id);
  let nextTurnId = 0;
  function scope() {
    const n = course(), p = A.topicProgress(), s = A.S;
    let key = s.stage;
    if (n) {
      key = (p ? 'topic-' : 'home-') + n.id;
      if (p?.page === 1) key += '-question-' + p.index;
      if (p?.page === 2) key += '-report';
    } else if (s.stage === 'material') key += '-' + (s.lessonIndex || 0);
    else if (s.stage === 'support' && s.support.cur) key += '-' + s.support.cur.strategy;
    return key + (A.quiet() ? '-rules' : '');
  }
  function submittedQuestion() {
    const p = A.topicProgress();
    if (p?.page !== 1 || p.answers[p.index] == null) return null;
    return A.challenges[A.U.topicId][p.index];
  }
  const prompts = {
    overview:'这个知识点讲的是什么？', walkthrough:'能把例题再讲一遍吗？',
    pitfalls:'最容易出错的地方在哪里？', algorithm:'可以看看伪代码吗？', rules:'怎样作答和重练？',
    review:'能讲讲这道题的解法吗？'
  };
  const context = () => {
    const n = course();
    if (!n) return A.courseHelp.context();
    if (A.quiet()) return ['随堂练习中，我可以解释作答规则。', ['rules']];
    if (submittedQuestion()) return ['本题已提交，可以问我解题步骤和容易出错的地方。', ['review','pitfalls','walkthrough']];
    return [`正在学习「${n.name}」，可以从例题或易错点问起。`, ['walkthrough','overview','pitfalls','algorithm']];
  };
  const label = id => course() ? prompts[id] : A.courseHelp.label(id);
  const answer = id => {
    const n = course();
    if (!n) return A.courseHelp.answer(id);
    const l = A.topics[n.id];
    if (id === 'rules') return '单选题选一项，多选题至少选两项。排序题按顺序点完所有选项，再点已选项可以移除。提交后看解析，三题做完可以在报告里单独重练错题。';
    if (id === 'review') {
      const q = submittedQuestion();
      return `<b>正确${q.mode === 'order' ? '顺序' : '答案'}　${esc(A.quiz.describe(q,q.answer))}</b><br>${esc(q.why)}`;
    }
    if (id === 'walkthrough') return [l.example, ...l.steps].map(esc).join('<br>');
    if (id === 'algorithm') return '<pre><code>' + esc(l.code) + '</code></pre>';
    return esc(id === 'pitfalls' ? l.tip : l.intro);
  };
  const match = text => {
    const exact = context()[1].find(id => label(id) === text);
    if (exact) return exact;
    const n = course();
    if (!n) return A.courseHelp.match(text)?.id;
    if (/规则|重练|作答|提交/.test(text)) return 'rules';
    if (submittedQuestion() && /这(道)?题|本题|解析|答案|为什么|哪里错|哪[里儿]不对|怎么(算|做|解|选)|解法|选项/.test(text)) return 'review';
    if (/怎么选|多选|单选|排序题/.test(text)) return 'rules';
    if (/易错|出错|注意|边界|陷阱/.test(text)) return 'pitfalls';
    if (/例|怎么(算|做)|计算|推导/.test(text)) return 'walkthrough';
    if (/代码|实现/.test(text)) return 'algorithm';
    if (text.includes(n.name) || /概念|定义|什么|解释|意思/.test(text)) return 'overview';
  };
  const turns = () => {
    const key = scope();
    return A.U.chat.filter(turn => turn.scope === key);
  };
  const live = () => !restricted() && ['ready','online'].includes(A.U.chatMode);
  const waiting = () => turns().at(-1)?.pending;
  A.chatHasTurns = () => turns().length > 0;
  A.currentChatTurn = () => turns().at(-1);

  // 仅提供课程与进度摘要，不传学生姓名、代码、作答原文、日志或其他页面的对话。
  function learningSummary() {
    const s = A.S, n = course();
    if (n) {
      const l = A.topics[n.id], q = submittedQuestion();
      if (q) {
        // 只读题库里的材料和解析。选项按当前题面排列，不标出学生的选择。
        const p = A.topicProgress();
        const options = p.layouts[p.index].map((i,j) => String.fromCharCode(65+j) + '. ' + q.options[i]);
        return [`课程：${n.chapter.name} · ${n.name}。本题已提交。`, q.stem,
          q.rows?.map(row => row.join(' ')).join('\n'), q.graph && JSON.stringify(q.graph), q.code,
          ...options, '正确答案：' + A.quiz.describe(q,q.answer), '课程解析：' + q.why
        ].filter(Boolean).join('\n').slice(0,1200);
      }
      return [`课程：${n.chapter.name} · ${n.name}。${l.intro}`, l.example, ...l.steps, l.tip].join('\n').slice(0,1200);
    }
    const lines = ['课程：二分查找。环节：' + D.STAGES[K.stageIdx(s.stage)].name + '。'];
    if (s.stage === 'home') lines.push('可从猜数字开始，也可在知识地图选择任一知识点。');
    if (s.stage === 'material') {
      const i = s.lessonIndex || 0;
      lines.push(`第 ${i + 1} 节，${A.lesson.titles[i]}。`);
    }
    if (s.rapid.done && !['home','material'].includes(s.stage)) {
      const dims = K.diagnose(s).dims;
      lines.push(D.DIMS.map(d => {
        const v = dims[d.id];
        return d.name + (v.level ? ' L' + v.level + (v.phase === 'seal' ? ' 已验证' : ' 未验证') : ' 未评估');
      }).join('，'));
    }
    if (s.stage === 'support' && s.support.cur) {
      const c = s.support.cur;
      lines.push('辅导内容：' + D.STRATEGIES[c.strategy].name + '。只给思路，保留学生独立思考的机会。');
    }
    if (s.stage === 'report' || s.stage === 'path') {
      const plan = K.pathAdvice(s);
      lines.push('当前学习建议：' + plan.title + '。' + plan.why);
    }
    return lines.join('\n').slice(0,1200);
  }

  function recentHistory() {
    return turns().filter(t => t.reply).slice(-3).flatMap(t => [
      { role:'user', content:t.question },
      { role:'assistant', content:t.reply.slice(0,1500) }
    ]);
  }

  // 先转义，再给三种常用标记加样式。模型返回的 HTML 始终只作文本显示。
  function format(text) {
    return String(text).split('```').map((part, i) => {
      if (i % 2) return '<pre><code>' + esc(part.replace(/^[\w+#.-]*\r?\n/, '').trimEnd()) + '</code></pre>';
      return esc(part).replace(/`([^`\n]+)`/g,'<code>$1</code>')
        .replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
    }).join('');
  }

  function update(u) {
    if (A.U === u && u.drawer === 'chat' && !A.tour) A.render();
  }

  async function checkService(u) {
    u.check?.abort();
    delete u.check;
    u.chatMode = 'offline';
    u.chatIssue = '';
    if (!canConnect()) return;
    const check = new AbortController();
    u.check = check;
    u.chatMode = 'checking';
    const timeout = setTimeout(() => check.abort(), 3500);
    let status;
    try {
      const r = await fetch('/api/assistant/status', { cache:'no-store', signal:check.signal, redirect:'error' });
      if (r.ok) status = await r.json();
    } catch { /* 静态网站或网络不可用时保留本地讲解 */ }
    finally { clearTimeout(timeout); }
    if (u.check !== check) return;
    delete u.check;
    // 配好服务后可以发起请求，收到有效回答才显示在线。
    u.chatIssue = status?.issue === 'auth' ? 401 : status?.issue === 'balance' ? 402 : '';
    u.chatMode = status?.configured === true && !u.chatIssue ? 'ready' : 'offline';
    update(u);
    return u.chatMode === 'ready';
  }

  A.acts.chat = () => {
    const u = A.U;
    u.drawer = 'chat';
    const key = scope();
    if (u.chatScope !== key) u.ins.chat = '';
    u.chatScope = key;
    if (!waiting()) checkService(u);
  };
  A.acts.chatRefresh = () => {
    if (!canConnect() || waiting() || A.U.check) return false;
    checkService(A.U);
  };

  const errorMessage = code => ({
    401:'DeepSeek 的密钥未生效，请联系老师。',
    402:'DeepSeek 额度不足，请联系老师。',
    429:'现在提问的人有点多，稍后再试。',
    503:'暂时无法连接 DeepSeek。',
    504:'这次回答超时了。'
  })[code] || '这次没收到 DeepSeek 的回答。';

  async function request(turn) {
    const u = A.U;
    const controller = new AbortController();
    turn.pending = controller;
    turn.error = '';
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      // 重试保留首次发送的课程摘要和历史，不夹带之后的提问。
      turn.body ||= JSON.stringify({ question:turn.question, stage:course() ? 'material' : A.S.stage, context:learningSummary(), history:recentHistory() });
      const r = await fetch('/api/assistant', {
        method:'POST', headers:{'Content-Type':'application/json'}, redirect:'error', signal:controller.signal,
        body:turn.body
      });
      if (!r.ok) {
        // 仅使用服务端返回的已知错误类别，避免把上游响应直接显示在页面。
        const reason = r.status === 502 ? (await r.json()).error : '';
        const status = /未通过认证/.test(reason) ? 401 : /余额不足/.test(reason) ? 402 : r.status;
        throw Object.assign(new Error(), { status });
      }
      const data = await r.json();
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error();
      if (turn.pending !== controller) return;
      turn.reply = data.answer.trim();
      delete turn.local;
      delete turn.body;
      if (A.U === u && turn.scope === scope()) u.chatMode = 'online';
    } catch (e) {
      if (turn.pending !== controller) return;
      const status = controller.signal.aborted ? 504 : e.status;
      turn.error = errorMessage(status);
      if (A.U === u && turn.scope === scope()) {
        if (!status || [401,402,503,504].includes(status)) {
          u.chatMode = 'offline';
          u.chatIssue = [401,402].includes(status) ? status : '';
        }
        const hit = match(turn.question);
        if (hit) turn.local = answer(hit);
      }
    } finally {
      clearTimeout(timeout);
      if (turn.pending === controller) {
        delete turn.pending;
        if (turn.scope === scope()) update(u);
      }
    }
  }

  A.acts.chatStop = () => {
    const turn = turns().at(-1);
    if (!turn?.pending) return false;
    turn.pending.abort();
    delete turn.pending;
    turn.error = '已停止回答。';
  };
  A.acts.chatRetry = async ({id} = {}) => {
    const u = A.U, list = turns();
    const turn = id ? list.find(t => t.id === Number(id)) : list.at(-1);
    if (!turn?.error || waiting() || u.check || !canConnect()) return;
    const reconnect = !live();
    if (reconnect) {
      if (!await checkService(u)) return;
      if (A.U !== u || u.drawer !== 'chat' || !turns().includes(turn) || !live() || waiting()) return;
    }
    // 旧问题的重试移到最下方，保持停止按钮、滚动和小证动作对应当前请求。
    u.chat.splice(u.chat.indexOf(turn),1);
    u.chat.push(turn);
    request(turn);
    if (reconnect) update(u);
  };
  A.acts.chatClear = () => {
    if (waiting()) A.acts.chatStop();
    const key = scope();
    A.U.chat = A.U.chat.filter(t => t.scope !== key);
  };

  function send(question, id) {
    if (!question || waiting() || A.U.chatMode === 'checking' || question.length > 1000) return false;
    const [, ids] = context();
    id ||= ids.find(item => dynamic(item) && label(item) === question);
    const turn = { question, scope:scope(), id:++nextTurnId };
    A.U.chat.push(turn);
    if (A.U.chat.length > 48) A.U.chat.shift();
    const concept = ['guess','plus1','sorted','tpl','overflow'].includes(id);
    // 课程的评估、判题和分级提示都由原规则执行。网络仅用于自由提问和概念讲解。
    if (live() && (!id || concept)) {
      if (!course()) K.note(A.S, 'ondemand', '向小证提问（DeepSeek）');
      request(turn);
      return;
    }
    if (!course()) K.note(A.S, 'ondemand', '向小证查看课程讲解或规则');
    const topic = id || match(question);
    if (A.quiet() && !ids.includes(topic)) {
      turn.local = '答题时我只能说明题意和规则。提交后可以一起看解题思路。';
    } else if (topic && (topic !== 'review' || submittedQuestion())) {
      turn.local = answer(topic);
    } else {
      turn.local = '课程问答里还没有这个问题。可以试试下面的提问。';
    }
  }

  A.acts.ask = d => send(label(d.q), d.q);
  A.acts.send = () => {
    const q = (A.U.ins.chat || '').trim();
    if (send(q) === false) return false;
    A.U.ins.chat = '';
    A._focusChat = true;
  };

  const renderTurn = (t, canRetry) => {
    const me = `<div class="msg me"><div class="bub">${esc(t.question)}</div></div>`;
    let content = '';
    if (t.pending) content = '<span class="thinking" role="status">小证正在思考 <span class="think" aria-hidden="true"><i></i><i></i><i></i></span></span>';
    if (t.reply) content = `<span class="reply-source online">DeepSeek</span>${format(t.reply)}`;
    if (t.error) content = `<p class="chat-error">${esc(t.error)} ${canRetry ? `<button data-act="chatRetry" data-id="${t.id}">重试</button>` : ''}</p>`;
    if (t.local && !t.pending) content += `<span class="reply-source">${A.quiet() ? '答题规则' : '课程讲解'}</span>${t.local}`;
    return me + `<div class="msg ai"><div class="bub">${content}</div></div>`;
  };

  A.drawers.chat = () => {
    const [intro, topics] = context(), list = turns(), busy = waiting();
    const checking = A.U.chatMode === 'checking' && !restricted();
    const online = live() && A.U.chatMode === 'online';
    const mode = A.quiet() ? '答题规则' : restricted() ? '课程问答' : checking ? '连接中' :
      online ? 'DeepSeek 在线' : live() ? 'DeepSeek' : '离线问答';
    const remaining = topics.filter(id => A.quiet() || dynamic(id) || !list.some(t => t.question === label(id) && (t.reply || t.local)));
    const limit = list.length && !topics.some(dynamic) ? 2 : 4;
    const suggestions = !busy && topics.length ? `<div class="as-qs">
      ${(remaining.length ? remaining : topics).slice(0,limit).map(id => `<button data-act="ask" data-q="${id}"${checking ? ' disabled' : ''}>${esc(label(id))}${A.icon('chev',15)}</button>`).join('')}
      </div>` : '';
    // 首次问候展示全身，开始对话后跟随抽屉标题，长回答滚动时也能看到。
    const actor = '<span data-xz-slot aria-hidden="true"><img src="assets/xiaozheng.png" width="1254" height="1254" alt=""></span>';
    const greeting = `<div class="chat-welcome">${actor}
      <h3>你好，我是小证</h3><p>${esc(intro)}</p></div>`;
    const canRetry = !busy && !checking && canConnect();
    const body = `<div class="chat" role="log" aria-live="polite">${list.length ? list.map(t => renderTurn(t,canRetry)).join('') : greeting}</div>${suggestions}`;
    const helper = A.quiet() ? '答题中仅说明题意和规则' : live() ? '提问、近期对话和学习摘要会发送给 DeepSeek' :
      checking ? '正在检查连接' : A.U.chatIssue ? errorMessage(A.U.chatIssue) : '使用本地课程讲解';
    const refresh = canRetry && !live() ? '<button data-act="chatRefresh">刷新连接</button>' : '';
    const foot = `<div class="chat-in">
        <textarea class="in" rows="2" maxlength="1000" data-in="chat" data-enter="send" placeholder="${A.quiet() ? '想了解哪条规则？' : '输入你的问题…'}" aria-label="输入问题">${esc(A.U.ins.chat || '')}</textarea>
        ${busy ? '<button class="btn sm" data-act="chatStop" aria-label="停止回答">停止</button>' : `<button class="btn sm" data-act="send" aria-label="发送"${checking ? ' disabled' : ''}>${A.icon('send', 18)}</button>`}
      </div><div class="chat-meta"><span role="status">${helper}</span>${refresh}${list.length && !busy ? '<button data-act="chatClear">清空对话</button>' : ''}</div>`;
    return { title:'问小证', leading:list.length ? actor : '', sub:mode, body, foot, cls:'chatd' + (online ? ' connected' : '') };
  };
})();
