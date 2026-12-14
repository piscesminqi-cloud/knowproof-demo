/* 题目保留固定选项编号。屏幕上的字母只表示本轮的显示位置。 */
(function () {
  const A = window.A, { esc } = A;
  const list = value => value == null ? [] : [].concat(value);
  const indices = q => q.options.map((_, i) => i);
  const same = (a,b) => a.length === b.length && a.every((v,i) => v === b[i]);
  const modeName = q => ({multi:'多选', order:'排序'})[q.mode] || '单选';
  function ready(q, value) {
    const picks = list(value);
    if (!picks.every(v => Number.isInteger(v) && v >= 0 && v < q.options.length)
      || new Set(picks).size !== picks.length) return false;
    return q.mode === 'order' ? picks.length === q.options.length :
      q.mode === 'multi' ? picks.length >= 2 : picks.length === 1;
  }
  function correct(q, value) {
    if (!ready(q, value)) return false;
    if (q.mode === 'multi') return value.length === q.answer.length && value.every(v => q.answer.includes(v));
    return same(list(value), list(q.answer));
  }
  function shuffle(q, previous) {
    const ids = indices(q);
    for (let i=ids.length-1; i>0; --i) {
      const j = Math.floor(Math.random()*(i+1));
      [ids[i],ids[j]] = [ids[j],ids[i]];
    }
    // 排序题不能直接摆好答案。重练时也不要沿用上次的顺序。
    while ((q.mode === 'order' && same(ids,q.answer)) || (previous && same(ids,previous))) {
      ids.push(ids.shift());
    }
    return ids;
  }
  const describe = (q, value) => list(value).map(i => q.options[i]).join(q.mode === 'order' ? ' → ' : '、');
  // 题面数据表按列对齐，行名保留在左侧，窄屏可横向滚动。
  function matrix(rows) {
    return `<div class="quiz-matrix" tabindex="0" role="region" aria-label="题目数据"><table><tbody>${rows.map(([title,...values]) =>
      `<tr><th scope="row">${esc(title)}</th>${values.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`
    ).join('')}</tbody></table></div>`;
  }

  function diagram({nodes,edges,directed}, sequence, selectable) {
    const points = new Map(nodes.map((name, i) => {
      const angle = 2*Math.PI*i/nodes.length;
      return [name, [180 + 136*Math.sin(angle), 101 - 76*Math.cos(angle)]];
    }));
    const labels = [];
    const links = edges.map(([a,b,weight]) => {
      const [x,y] = points.get(a), [u,v] = points.get(b);
      const dx = u-x, dy = v-y, length = Math.hypot(dx,dy);
      const angle = Math.atan2(dy,dx)*180/Math.PI;
      const shift = directed && edges.some(([s,t]) => s===b && t===a) ? 6 : 0;
      if (weight != null) {
        const ratio = length > 180 ? .32 : .5;
        labels.push(`<text class="quiz-weight" x="${x+dx*ratio}" y="${y+dy*ratio}">${esc(weight)}</text>`);
      }
      const end = length-20;
      return `<g transform="translate(${x} ${y}) rotate(${angle}) translate(0 ${shift})">
        <path d="M18 0 H${end}" stroke="currentColor" stroke-width="2"/>
        ${directed ? `<path d="M${end+1} 0 l-9 -5 v10 Z" fill="currentColor"/>` : ''}</g>`;
    }).join('');
    const vertices = nodes.map(name => {
      const [x,y] = points.get(name), step = sequence.indexOf(name);
      return `<g transform="translate(${x} ${y})" class="quiz-vertex${step<0?'':' visited'}">
        <circle r="18"/><text>${esc(name)}</text>${step<0?'':`<text class="quiz-rank" x="18" y="-14">${step+1}</text>`}</g>`;
    }).join('');
    const alt = (directed ? '有向图' : '无向图') + '，顶点 ' + nodes.join('、') + '，边 ' +
      edges.map(([a,b,w]) => a + (directed?' 到 ':' 与 ') + b + (w==null?'':' 权重 '+w)).join('，');
    const targets = selectable ? selectable.map((name,id) => {
      const [x,y] = points.get(name);
      return `<button class="quiz-node" data-act="topicPick" data-surface="graph" data-v="${id}"
        aria-label="顶点 ${esc(name)}" aria-pressed="${sequence.includes(name)}"
        style="left:${100*x/360}%;top:${100*y/204}%"></button>`;
    }).join('') : '';
    return `<div class="quiz-graph"><div><svg role="img" aria-label="${esc(alt)}" viewBox="0 0 360 204">
      ${links}${labels.join('')}${vertices}</svg>${targets}</div></div>`;
  }
  const onGraph = q => q.mode === 'order' && q.graph && q.options.every(s => q.graph.nodes.includes(s));
  function exhibit(q, sequence=[], interactive=false) {
    return (q.graph ? diagram(q.graph,sequence,interactive && onGraph(q) && q.options) : '') + (q.rows ? matrix(q.rows) : '') + (q.code ? A.code(q.code) : '');
  }

  const shape = options => {
    const width = Math.max(...options.map(text => String(text).replace(/[^\x00-\xff]/g,'xx').length));
    return width <= 7 && options.length <= 4 ? 'tiles' : width <= 34 && options.length%2 === 0 ? 'pairs' : 'lines';
  };
  function options(q, layout, value, submitted) {
    const chosen = list(value), multi = q.mode === 'multi', order = q.mode === 'order';
    const symbol = id => String.fromCharCode(65 + layout.indexOf(id));
    const guide = multi ? '选出所有正确项，至少选两项' : !order ? '选出一个答案' :
      onGraph(q) ? '按顺序点图中顶点或下方选项' : '按顺序点击，再点一次可移除';
    const compact = order && q.options.every(s => String(s).length <= 3);
    const showText = q.options.every(s => String(s).length <= 6);
    const rail = order ? `<div class="quiz-track" aria-live="polite">
      ${layout.map((_,i) => `${i ? A.icon('arrow',14):''}<span class="${i < chosen.length?'filled':''}">${i < chosen.length ?
        esc(showText ? q.options[chosen[i]] : symbol(chosen[i])) : i+1}</span>`).join('')}</div>` : '';
    return `<div class="quiz-instruction"><b>${modeName(q)}</b>
      ${submitted ? (order ? '你的顺序' : '你的作答') : guide}
      ${order && !submitted ? `<button data-act="topicClear" ${chosen.length?'':'disabled'}>重排</button>` : ''}</div>
      ${rail}
      <div class="opts quiz-options ${compact ? 'compact' : shape(q.options)} ${q.mode || 'single'}" role="${order||multi?'group':'radiogroup'}" aria-label="${guide}">
      ${layout.map(id => {
        const rank = chosen.indexOf(id), on = rank >= 0;
        const hit = submitted && (order ? on && q.answer[rank] === id : list(q.answer).includes(id));
        const state = submitted ? hit ? 'correct' : on ? 'mistake' : '' : on ? 'on' : '';
        const status = !submitted ? '' : order ? hit ? '位置正确' : '位置有误' :
          hit ? on ? '选对' : multi ? '漏选' : '正确' : on ? '误选' : '';
        const marker = compact ? (on ? rank+1 : '') : multi ? (on ? A.icon('ok',16) : '') : symbol(id);
        return `<button type="button" class="opt ${state}" data-act="topicPick" data-v="${id}" data-surface="option"
          ${order ? `aria-pressed="${on}"` : `role="${multi?'checkbox':'radio'}" aria-checked="${on}"`} ${submitted?'disabled':''}>
          <span class="k">${marker}</span><span>${esc(q.options[id])}</span>
          ${status ? `<span class="quiz-verdict">${status}</span>` : order && on && !compact ? `<span class="quiz-index">第 ${rank+1} 步</span>` : ''}
        </button>`;
      }).join('')}</div>`;
  }
  function feedback(q,value) {
    const ok = correct(q,value);
    let note = '';
    if (!ok && q.mode === 'order') {
      const i = q.answer.findIndex((v,i) => v !== value[i]);
      note = `第 ${i+1} 步应先选「${esc(q.options[q.answer[i]])}」`;
    } else if (!ok && q.mode === 'multi') {
      const missed = q.answer.filter(id => !value.includes(id)).length;
      const extra = value.filter(id => !q.answer.includes(id)).length;
      note = [missed && `漏选 ${missed} 项`, extra && `误选 ${extra} 项`].filter(Boolean).join('，');
    }
    return `<div class="topic-feedback ${ok?'right':'wrong'}" role="status" tabindex="-1">
      <b>${ok?'答对了':note || '这次没选对'}</b>
      ${ok?'':`<p>正确${q.mode==='order'?'顺序':'答案'}　${esc(describe(q,q.answer))}</p>`}
      <p>${esc(q.why)}</p></div>`;
  }
  A.quiz = { ready, correct, shuffle, describe, exhibit, options, feedback, shape };
})();
