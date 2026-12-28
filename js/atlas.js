/* 知识地图。经纬点按两幅底图各自的海岸线标定，课程和成绩只读现有数据。 */
(function () {
  const A = window.A;
  const chapters = A.D.TREE;
  const nodes = chapters.flatMap(m => m.nodes);
  const chapterOf = id => chapters.find(m => m.nodes.some(n => n.id === id));
  const state = () => A.U.atlas ||= { view:'map', chapter:'', selected:'', expanded:false };
  const current = () => A.S.lastTopic || 'bsearch';
  const done = m => m.nodes.filter(n => A.nodeStatus(n) === 'sealed').length;
  const serial = n => String(n).padStart(2,'0');
  const names = { sealed:'已完成', live:'学习中', pending:'待检测', review:'待复习', open:'未开始' };
  const art = {
    // 章名锚点、竖屏锚点、局部取景框、岛上各课的站点（取景框内百分比）。
    // 严格对标 AcWing 六大模块顺序，并与两幅底图上各座岛的美术主题一一对应。
    m1: { wide:[293,294], tall:[265,340], crop:[0,0,594,370],
      stops:[[20,68],[34,74],[47,59],[33,49],[46,35],[60,25],[76,36],[87,51],[73,57],[64,75]] },
    m2: { wide:[872,312], tall:[760,350], crop:[594,0,574,372],
      stops:[[19,67],[34,76],[51,66],[39,49],[28,34],[50,25],[69,39],[81,60]] },
    m3: { wide:[1474,314], tall:[265,770], crop:[1172,0,602,370],
      stops:[[20,53],[30,75],[45,60],[36,40],[58,27],[75,41],[66,67]] },
    m4: { wide:[1493,692], tall:[765,1170], crop:[1184,360,590,400],
      stops:[[19,59],[31,42],[47,55],[58,74],[75,58],[69,33]] },
    m5: { wide:[878,661], tall:[260,1160], crop:[588,355,606,399],
      stops:[[21,51],[33,73],[48,56],[38,34],[62,29],[76,53]] },
    m6: { wide:[290,688], tall:[765,755], crop:[0,350,590,411],
      stops:[[22,57],[43,43],[65,49],[52,72]] }
  };
  const paths = {
    wide: 'M293 294 C534 233 549 415 872 312 S1233 402 1474 314 C1772 256 1804 746 1493 692 S1113 760 878 661 S515 792 290 688',
    tall: 'M265 340 C440 400 600 300 760 350 C960 440 120 560 265 770 C470 920 620 1040 765 1170 C590 1280 390 1270 260 1160 C160 1000 560 880 765 755'
  };
  const icons = {
    map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16',
    list:'M4 6h1M9 6h11M4 12h1M9 12h11M4 18h1M9 18h11',
    enter:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    exit:'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5',
    plus:'M5 12h14M12 5v14', minus:'M5 12h14',
    focus:'M12 2v3m0 14v3M2 12h3m14 0h3M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
    reset:'M4 11a8 8 0 1 1 1.4 5.5M4 5v6h6',
    help:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9.2 9.2a2.85 2.85 0 1 1 4 2.6Q12 12.4 12 14m0 3v-.2',
    spark:'M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'
  };
  const icon = (key, size = 17) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
  const route = (d, box, cls) => `<svg class="atlas-route ${cls}" viewBox="${box}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/><path d="${d}"/></svg>`;
  const tools = () => `<div class="atlas-tools">
    <button data-zoom="minus" aria-label="缩小地图" title="缩小">${icon('minus')}</button>
    <button data-zoom="reset" aria-label="还原地图比例" title="还原比例">${icon('reset')}</button>
    <button data-zoom="plus" aria-label="放大地图" title="放大">${icon('plus')}</button>
  </div>`;

  function overview() {
    const here = chapterOf(current());
    const mapSpot = A.U.guideSpot === 'map';
    return `<div class="atlas-window atlas-ocean" aria-label="六章学习路线">
      <div class="atlas-world">
        <picture><source media="(max-width:640px)" srcset="assets/atlas-portrait.webp"><img src="assets/atlas.webp" draggable="false" alt=""></picture>
        ${route(paths.wide,'0 0 1774 887','atlas-wide')}${route(paths.tall,'0 0 1024 1536','atlas-tall')}
        ${chapters.map((m,i) => {
          const {wide:[x,y],tall:[u,v]} = art[m.id], count = done(m);
          const at = here === m;
          const hasReview = m.nodes.some(n => A.nodeStatus(n) === 'review');
          const spot = mapSpot && (at || m.id === 'm2');
          return `<button class="atlas-isle ${at?'is-here':''} ${count===m.nodes.length?'is-done':''} ${hasReview?'has-review':''} ${spot?'is-spot':''}" data-act="atlasChapter" data-id="${m.id}"
            style="--x:${x/17.74}%;--y:${y/8.87}%;--u:${u/10.24}%;--v:${v/15.36}%"
            aria-label="${m.name}，已完成 ${count} / ${m.nodes.length}${hasReview?'，有待复习课程':''}，查看章节" title="${m.desc}">
            ${at ? '<span class="here-ring" aria-hidden="true"></span>' : ''}
            <span class="atlas-label"><i>${count===m.nodes.length?A.icon('ok',14):serial(i+1)}</i>
            <b>${m.name}</b>${at?'<em class="isle-here">当前</em>':''}${hasReview?'<em class="isle-rev">待复习</em>':''}<span>${count}/${m.nodes.length}</span>${A.icon('chev',13)}</span>
          </button>`;
        }).join('')}
      </div>
      <button class="atlas-current" data-act="atlasCurrent" title="定位当前课程">${icon('focus',18)}学习位置</button>
      ${tools()}
    </div>`;
  }

  // 用圆滑的折线路径连接相邻站点，边界始终落在图内。
  function trail(points) {
    const xy = ([x,y]) => [x*10, y*6];
    const path = points.map(xy);
    let d = 'M' + path[0];
    for (let i=1; i<path.length; i++) {
      const [x,y] = path[i-1], [a,b] = path[i];
      const k = i%2 ? 1 : -1;
      d += ` Q${(x+a)/2+(y-b)*.14*k} ${(y+b)/2+(a-x)*.14*k} ${a} ${b}`;
    }
    return route(d, '0 0 1000 600', 'atlas-trail');
  }

  function detail(m) {
    const a = state(), idx = chapters.indexOf(m);
    const {crop,stops} = art[m.id];
    const focus = m.nodes.find(n => n.id === a.selected) || m.nodes[0];
    const nearby = (focus.pre || []).map(id => nodes.find(n => n.id === id));
    const jump = (offset, title) => `<button data-act="atlasChapter" data-id="${chapters[(idx+offset+chapters.length)%chapters.length].id}" title="${title}" aria-label="${title}">${A.icon(offset<0?'back':'arrow',17)}</button>`;
    return `<div class="atlas-detail">
      <div class="atlas-window atlas-local">
        <div class="atlas-world">
          <svg class="atlas-crop" viewBox="${crop.join(' ')}" preserveAspectRatio="none" aria-hidden="true"><image href="assets/atlas.webp" width="1774" height="887"/></svg>
          ${trail(stops)}
          ${m.nodes.map((n,i) => {
            const [x,y] = stops[i];
            return `<button data-act="atlasVisit" data-id="${n.id}" data-from="pin" class="atlas-pin ${A.nodeStatus(n)} ${n===focus?'is-active':''} ${y<34?'below':''}"
              style="left:${x}%;top:${y}%" aria-label="进入${n.name}，${names[A.nodeStatus(n)]}">
              <span>${i+1}</span><b>${n.name}</b>
            </button>`;
          }).join('')}
        </div>
        <button class="atlas-back" data-act="atlasBack">${A.icon('back',16)}全部章节</button>
        ${tools()}
      </div>
      <section class="atlas-syllabus" aria-label="${m.name}课程">
        <div class="atlas-chapter-head"><h3>${m.name}</h3><span>${done(m)} / ${m.nodes.length}</span>
          <div>${jump(-1,'上一章')}${jump(1,'下一章')}</div>
        </div>
        <ol>${m.nodes.map((n,i) => {
          const s = A.nodeStatus(n);
          const flagship = n.id === 'bsearch';
          const hint = s === 'open' ? (flagship ? '8 步诊断 · 推荐' : '') : (flagship && s === 'live' ? '8 步 · 学习中' : names[s]);
          return `<li><button data-act="atlasVisit" data-id="${n.id}" data-from="syllabus" class="atlas-course ${s}${flagship ? ' is-flagship' : ''} ${n===focus?'is-active':''}">
            <i>${i+1}</i><b>${n.name}</b>${hint?`<span>${hint}</span>`:''}${A.icon('chev',15)}</button></li>`;
        }).join('')}</ol>
        ${nearby.length ? `<div class="atlas-related">${focus.name}的基础
          ${nearby.map(n=>`<button data-act="atlasLocate" data-id="${n.id}">${n.name}${A.icon('arrow',13)}</button>`).join('')}</div>` : ''}
      </section>
    </div>`;
  }

  A.atlas = (list, count) => {
    const a = state(), map = a.view === 'map';
    const chapter = chapters.find(m => m.id === a.chapter);
    const mode = (key, name) => `<button data-act="atlasView" data-v="${key}" aria-pressed="${a.view===key}">${icon(key)}${name}</button>`;
    const expand = a.expanded ? '退出大图' : '展开大图';
    return `<section id="map" class="atlas ${a.expanded?'atlas-expanded':''}" aria-label="知识地图" tabindex="-1">
      <header class="atlas-bar">
        <div class="atlas-title"><h2>知识地图</h2><span>已完成 ${count} / ${nodes.length}</span></div>
        ${A.atlasSearch()}
        <div class="atlas-switch" role="group" aria-label="选择浏览方式">${mode('map','地图')}${mode('list','目录')}</div>
        <button class="atlas-help" data-act="drawer" data-v="atlasInfo" title="地图与小证介入说明" aria-label="地图与小证介入说明">${icon('help',18)}</button>
        ${map?`<button class="atlas-expand" data-act="atlasExpand" title="${expand}" aria-label="${expand}">${icon(a.expanded?'exit':'enter',19)}</button>`:''}
      </header>
      ${map ? chapter ? detail(chapter) : overview() : ''}
      <div class="chapters" ${map?'hidden':''}>${list}</div>
      ${!map || chapter ? `<footer class="atlas-foot">
        <div class="atlas-legend">${Object.entries(names).map(([s,name]) => `<span><i class="${s}"></i>${name}</span>`).join('')}</div>
      </footer>` : ''}
    </section>`;
  };

  A.drawers.atlasInfo = () => ({
    title:'小证陪伴模式与地图说明',
    body:`<article class="atlas-info">
      <h3>小证如何带着你学？（四种按需介入）</h3>
      <p class="atlas-info-lead">不同于直接给答案的普通 AI，小证只在合适时机以四种方式出现，帮你定位薄弱点、逐步撤去提示：</p>
      ${A.aiModesGrid()}
      <h3>六座岛怎么学？（对标 AcWing 算法基础课）</h3>
      <p>六座岛按 <b>基础算法 → 数据结构 → 搜索与图论 → 数学知识 → 动态规划 → 贪心</b> 排列。点击岛屿进入站点，虚线为建议学习路径，任意一课都可直接进入。</p>
      <p>点「学习位置」快速回到上次停下的课程；也可搜索课名或切到目录视图，放大后拖动浏览，按 Esc 返回。</p>
      <h3>怎样算真正掌握？</h3>
      <p>短课三题全对后标为已完成。核心课「二分查找」需完成五项能力诊断，并通过<b>无提示独立检测 + 四星迁移任务</b>才盖章记为已掌握——带提示答对只留过程记录。</p>
      <div class="atlas-info-actions">
        <span class="faint small">想重新匹配学习起点或再认一遍路？</span>
        <button class="btn ghost sm" data-act="guideReplay">重看新手引导</button>
      </div>
    </article>`
  });

  // 只改变浏览位置，选定课程后才写入学生的学习记录。
  function redraw(focus) {
    A.render();
    const root = document.getElementById('map');
    if (root) {
      root.querySelector(focus)?.focus({preventScroll:true});
      const box = root.getBoundingClientRect();
      if (!state().expanded && (box.top < 56 || box.bottom > window.innerHeight))
        root.scrollIntoView({block:'start', behavior:'instant'});
    }
    return false;
  }
  function select(m, id) {
    const target = m.nodes.find(n=>n.id===id) || m.nodes.find(n=>n.id===current()) ||
      m.nodes.find(n=>A.nodeStatus(n)!=='sealed') || m.nodes[0];
    Object.assign(state(), {view:'map',chapter:m.id,selected:target.id});
  }
  A.locateTopic = id => {
    const m = chapterOf(id);
    if (!m) return false;
    select(m,id);
    return redraw('.atlas-course.is-active');
  };
  A.acts.atlasLocate = d => A.locateTopic(d.id);
  A.acts.atlasCurrent = () => A.locateTopic(current());
  // 镜头飞行：从全景推近到章节取景框，或从取景框拉回全景。只动 .atlas-world 的 transform，由合成器完成。
  const still = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce), (max-width:640px)').matches;
  let flying = false;
  const cropView = id => {
    const [cx,cy,cw,ch] = art[id].crop, z = Math.min(1774/cw, 887/ch), edge = .5/z;
    const x = clamp((cx+cw/2)/1774, edge, 1-edge), y = clamp((cy+ch/2)/887, edge, 1-edge);
    return `translate(${(.5-x*z)*100}%,${(.5-y*z)*100}%) scale(${z})`;
  };
  const clamp = (v,min,max) => Math.min(max, Math.max(min, v));
  function fly(id, from, to, done) {
    const view = document.querySelector('#map .atlas-ocean');
    const world = view?.querySelector('.atlas-world');
    if (!world || still() || !world.animate) { done?.(); return; }
    flying = true;
    view.classList.add('is-flying');
    const anim = world.animate([{ transform: from ?? getComputedStyle(world).transform }, { transform: to ?? world.style.transform }],
      { duration: done ? 560 : 520, easing: 'cubic-bezier(.65,0,.3,1)', fill: done ? 'forwards' : 'none' });
    const end = () => { flying = false; if (done) done(); else view.classList.remove('is-flying'); };
    anim.onfinish = end;
    anim.oncancel = end;
  }
  A.acts.atlasChapter = d => {
    const m = chapters.find(c=>c.id===d.id);
    if (!m || flying) return false;
    const go = () => {
      A.U.guideSpot = '';
      select(m);
      redraw('.atlas-back');
    };
    fly(m.id, null, cropView(m.id), go);
    return false;
  };
  A.acts.atlasBack = () => {
    const a = state(), id = a.chapter;
    if (flying) return false;
    a.chapter = a.selected = '';
    if (a.cameras) delete a.cameras.world;
    redraw(`.atlas-isle[data-id="${id}"]`);
    if (art[id]) fly(id, cropView(id), null);
    return false;
  };
  A.acts.atlasView = d => {
    if (!['map','list'].includes(d.v)) return false;
    const a = state();
    if (d.v === a.view) return false;
    if (d.v==='list') {
      if (a.chapter) A.U.folds[a.chapter] = true;
      a.expanded = false;
    }
    a.view = d.v;
    return redraw('[data-act="atlasView"][aria-pressed="true"]');
  };
  A.acts.atlasExpand = () => {
    const a = state();
    a.expanded = !a.expanded;
    return redraw('.atlas-expand');
  };
  A.acts.atlasVisit = d => {
    const a = state();
    if (!chapterOf(d.id)) return false;
    a.expanded = false;
    a.selected = d.id;
    return A.acts.topicOpen(d);
  };

  A.restoreMap = id => {
    const m = chapterOf(id);
    if (!m) return;
    A.U.folds[m.id] = true;
    Object.assign(state(), {chapter:m.id,selected:id});
    A._focus = state().view === 'list' ? `.chapters .node[data-id="${id}"]` : '#map';
  };
})();
