/* 小证的提问抽屉。只有明确发送的问题才会交给同源服务，聊天内容不写入学习存档。 */
(function () {
  const A = window.A, { esc, K, D } = A;
  const course = () => A.activeTopic() || (A.S.stage === 'home' && A.topicNode(A.S.lastTopic));
  const restricted = () => A.quiet() || A.S.stage === 'verify';
  const scope = () => (course() ? 'topic-' + course().id : A.S.stage) + (A.quiet() ? '-rules' : '');
  const prompts = {
    overview:'这个知识点讲的是什么？', walkthrough:'能把例题再讲一遍吗？',
    pitfalls:'最容易出错的地方在哪里？', algorithm:'可以看看伪代码吗？', rules:'怎样作答和重练？'
  };
  const context = () => {
    const n = course();
    if (!n) return A.courseHelp.context();
    if (A.quiet()) return ['随堂练习中，我可以解释作答规则。', ['rules']];
    return [`正在学习「${n.name}」，可以从例题或易错点问起。`, ['walkthrough','overview','pitfalls','algorithm']];
  };
  const label = id => course() ? prompts[id] : A.courseHelp.label(id);
  const answer = id => {
    const n = course();
    if (!n) return A.courseHelp.answer(id);
    const l = A.topics[n.id];
    if (id === 'rules') return '单选题选一项，多选题至少选两项。排序题按顺序点完所有选项，再点已选项可以移除。提交后看解析，三题做完可以在报告里单独重练错题。';
    if (id === 'walkthrough') return [l.example, ...l.steps].map(esc).join('<br>');
    if (id === 'algorithm') return '<pre><code>' + esc(l.code) + '</code></pre>';
    return esc(id === 'pitfalls' ? l.tip : l.intro);
  };
  const match = text => {
    const n = course();
    if (!n) return A.courseHelp.match(text);
    if (/规则|重练|作答|提交/.test(text)) return {id:'rules'};
    if (/易错|注意|边界|陷阱/.test(text)) return {id:'pitfalls'};
    if (/例|怎么(算|做)|计算|推导/.test(text)) return {id:'walkthrough'};
    if (/代码|实现/.test(text)) return {id:'algorithm'};
    if (text.includes(n.name) || /概念|定义|什么|解释|意思/.test(text)) return {id:'overview'};
  };
  const turns = () => A.U.chat.filter(turn => turn.scope === scope());
  const live = () => !restricted() && A.U.chatMode === 'online';
  const waiting = () => turns().at(-1)?.pending;
  A.chatHasTurns = () => turns().length > 0;
  A.currentChatTurn = () => turns().at(-1);

  // 仅提供课程与进度摘要，不传学生姓名、代码、作答原文、日志或其他页面的对话。
  function learningSummary() {
    const s = A.S, n = course();
    if (n) {
      const l = A.topics[n.id];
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
    u.chatMode = 'offline';
    if (restricted() || !/^https?:$/.test(window.location?.protocol) || !window.fetch) return;
    const check = new AbortController();
    u.check?.abort();
    u.check = check;
    u.chatMode = 'checking';
    const timeout = setTimeout(() => check.abort(), 3500);
    let online = false;
    try {
      const r = await fetch('/api/assistant/status', { cache:'no-store', signal:check.signal, redirect:'error' });
      online = r.ok && (await r.json()).configured === true;
    } catch { /* 静态网站或网络不可用时保留本地讲解 */ }
    finally { clearTimeout(timeout); }
    if (u.check !== check) return;
    delete u.check;
    u.chatMode = online ? 'online' : 'offline';
    update(u);
  }

  A.acts.chat = () => {
    const u = A.U;
    u.drawer = 'chat';
    if (u.chatScope !== scope()) u.ins.chat = '';
    u.chatScope = scope();
    if (!waiting()) checkService(u);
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
    turn.local = '';
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const r = await fetch('/api/assistant', {
        method:'POST', headers:{'Content-Type':'application/json'}, redirect:'error', signal:controller.signal,
        body:JSON.stringify({ question:turn.question, stage:course() ? 'material' : A.S.stage, context:learningSummary(), history:recentHistory() })
      });
      if (!r.ok) {
        // 仅使用服务端返回的已知错误类别，避免把上游响应直接显示在页面。
        const reason = r.status === 502 ? (await r.json()).error : '';
        const status = /未通过认证/.test(reason) ? 401 : /余额不足/.test(reason) ? 402 : r.status;
        throw Object.assign(new Error(), { status });
      }
      const data = await r.json();
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error();
      if (turn.pending === controller) turn.reply = data.answer.trim();
    } catch (e) {
      if (turn.pending !== controller) return;
      turn.error = errorMessage(controller.signal.aborted ? 504 : e.status);
      if (A.U === u && turn.scope === scope()) {
        const hit = match(turn.question);
        if (hit) turn.local = answer(hit.id);
      }
    } finally {
      clearTimeout(timeout);
      if (turn.pending === controller) {
        delete turn.pending;
        update(u);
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
  A.acts.chatRetry = () => {
    const turn = turns().at(-1);
    if (!turn?.error || turn.pending || !live()) return false;
    request(turn);
  };
  A.acts.chatClear = () => {
    if (waiting()) A.acts.chatStop();
    A.U.chat = A.U.chat.filter(t => t.scope !== scope());
  };

  function send(question, id) {
    if (!question || waiting() || A.U.chatMode === 'checking' || question.length > 1000) return false;
    const [, ids] = context();
    const turn = { question, scope:scope() };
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
    const topic = id || match(question)?.id;
    if (A.quiet() && !ids.includes(topic)) {
      turn.local = '答题时我只能说明题意和规则。提交后可以一起看解题思路。';
    } else if (topic && (!course() || ids.includes(topic) || topic === 'rules')) {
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

  const renderTurn = (t, last) => {
    const me = `<div class="msg me"><div class="bub">${esc(t.question)}</div></div>`;
    let content = '';
    if (t.pending) content = '<span class="thinking" role="status">小证正在思考 <span class="think" aria-hidden="true"><i></i><i></i><i></i></span></span>';
    if (t.reply) content = `<span class="reply-source">DeepSeek</span>${format(t.reply)}`;
    if (t.error) content = `<p class="chat-error">${esc(t.error)} ${last && live() ? '<button data-act="chatRetry">重试</button>' : ''}</p>`;
    if (t.local) content += `<span class="reply-source">课程讲解</span>${t.local}`;
    return me + `<div class="msg ai"><div class="bub">${content}</div></div>`;
  };

  A.drawers.chat = () => {
    const [intro, topics] = context(), list = turns(), busy = waiting();
    const checking = A.U.chatMode === 'checking' && !restricted();
    const mode = A.quiet() ? '答题规则' : restricted() ? '课程问答' : checking ? '连接中' : live() ? 'DeepSeek' : '离线问答';
    const remaining = topics.filter(id => !list.some(t => t.question === label(id)));
    const suggestions = !busy && remaining.length ? `<div class="as-qs">
      ${remaining.slice(0, list.length ? 2 : 4).map(id => `<button data-act="ask" data-q="${id}"${checking ? ' disabled' : ''}>${esc(label(id))}${A.icon('chev',15)}</button>`).join('')}
      </div>` : '';
    // 首次问候展示全身，开始对话后跟随抽屉标题，长回答滚动时也能看到。
    const actor = '<span data-xz-slot aria-hidden="true"><img src="assets/xiaozheng.png" width="1254" height="1254" alt=""></span>';
    const greeting = `<div class="chat-welcome">${actor}
      <h3>你好，我是小证</h3><p>${esc(intro)}</p></div>`;
    const body = `<div class="chat" role="log" aria-live="polite">${list.length ? list.map((t,i) => renderTurn(t,i === list.length - 1)).join('') : greeting}</div>${suggestions}`;
    const helper = A.quiet() ? '答题中仅说明题意和规则' : live() ? '提问、最近对话和学习概况会发送给 DeepSeek' : checking ? '正在连接助教' : '由本地课程问答提供讲解';
    const foot = `<div class="chat-in">
        <textarea class="in" rows="2" maxlength="1000" data-in="chat" data-enter="send" placeholder="${A.quiet() ? '想了解哪条规则？' : '输入你的问题…'}" aria-label="输入问题">${esc(A.U.ins.chat || '')}</textarea>
        ${busy ? '<button class="btn sm" data-act="chatStop" aria-label="停止回答">停止</button>' : `<button class="btn sm" data-act="send" aria-label="发送"${checking ? ' disabled' : ''}>${A.icon('send', 18)}</button>`}
      </div><div class="chat-meta"><span>${helper}</span>${list.length && !busy ? '<button data-act="chatClear">清空对话</button>' : ''}</div>`;
    return { title:'问小证', leading:list.length ? actor : '', sub:mode, body, foot, cls:'chatd' + (live() ? ' connected' : '') };
  };
})();
