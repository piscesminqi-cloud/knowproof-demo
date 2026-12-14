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
    m1: { wide:[293,294], tall:[256,355], crop:[0,0,594,370],
      stops:[[20,68],[34,74],[47,59],[33,49],[46,35],[60,25],[76,36],[87,51],[73,57],[64,75]] },
    m2: { wide:[872,312], tall:[767,364], crop:[594,0,574,372],
      stops:[[19,67],[34,76],[51,66],[39,49],[28,34],[50,25],[69,39],[81,60]] },
    m3: { wide:[1474,314], tall:[768,788], crop:[1172,0,602,370],
      stops:[[20,53],[30,75],[45,60],[36,40],[58,27],[75,41],[66,67]] },
    m4: { wide:[1493,692], tall:[248,786], crop:[1184,360,590,400],
      stops:[[19,59],[31,42],[47,55],[58,74],[75,58],[69,33]] },
    m5: { wide:[878,661], tall:[251,1210], crop:[588,355,606,399],
      stops:[[21,51],[33,73],[48,56],[38,34],[62,29],[76,53]] },
    m6: { wide:[290,688], tall:[768,1226], crop:[0,350,590,411],
      stops:[[22,57],[43,43],[65,49],[52,72]] }
  };
  const paths = {
    wide: 'M293 294 C534 233 549 415 872 312 S1233 402 1474 314 C1772 256 1804 746 1493 692 S1113 760 878 661 S515 792 290 688',
    tall: 'M256 355 C415 289 599 437 767 364 C1086 307 1080 851 768 788 S470 884 248 786 C-50 698 -45 1295 251 1210 S606 1303 768 1226'
  };
  const icons = {
    map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16',
    list:'M4 6h1M9 6h11M4 12h1M9 12h11M4 18h1M9 18h11',
    enter:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    exit:'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5',
    plus:'M5 12h14M12 5v14', minus:'M5 12h14',
    focus:'M12 2v3m0 14v3M2 12h3m14 0h3M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
    reset:'M4 11a8 8 0 1 1 1.4 5.5M4 5v6h6',
    help:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9.2 9.2a2.85 2.85 0 1 1 4 2.6Q12 12.4 12 14m0 3v-.2'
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
    return `<div class="atlas-window atlas-ocean" aria-label="六章学习路线">
      <div class="atlas-world">
        <picture><source media="(max-width:640px)" srcset="assets/atlas-portrait.webp"><img src="assets/atlas.webp" draggable="false" alt=""></picture>
        ${route(paths.wide,'0 0 1774 887','atlas-wide')}${route(paths.tall,'0 0 1024 1536','atlas-tall')}
        ${chapters.map((m,i) => {
          const {wide:[x,y],tall:[u,v]} = art[m.id], count = done(m);
          const at = here === m;
          return `<button class="atlas-isle ${at?'is-here':''} ${count===m.nodes.length?'is-done':''}" data-act="atlasChapter" data-id="${m.id}"
            style="--x:${x/17.74}%;--y:${y/8.87}%;--u:${u/10.24}%;--v:${v/15.36}%"
            aria-label="${m.name}，已完成 ${count} / ${m.nodes.length}，查看章节" title="${m.desc}">
            <span class="atlas-label"><i>${count===m.nodes.length?A.icon('ok',14):serial(i+1)}</i>
            <b>${m.name}</b><span>${count}/${m.nodes.length}</span>${A.icon('chev',13)}</span>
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
          const hint = s === 'open' ? (n.id==='bsearch' ? '推荐' : '') : names[s];
          return `<li><button data-act="atlasVisit" data-id="${n.id}" data-from="syllabus" class="atlas-course ${s} ${n===focus?'is-active':''}">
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
        ${map?`<button class="atlas-expand" data-act="atlasExpand" title="${expand}" aria-label="${expand}">${icon(a.expanded?'exit':'enter',19)}</button>`:''}
      </header>
      ${map ? chapter ? detail(chapter) : overview() : ''}
      <div class="chapters" ${map?'hidden':''}>${list}</div>
      <footer class="atlas-foot">
        <div class="atlas-legend">${Object.entries(names).map(([s,name]) => `<span><i class="${s}"></i>${name}</span>`).join('')}</div>
        <button data-act="drawer" data-v="atlasInfo">${icon('help',16)}地图与助教说明</button>
      </footer>
    </section>`;
  };

  A.drawers.atlasInfo = () => ({
    title:'地图与助教说明',
    body:`<article class="atlas-info">
      <h3>怎样选课？</h3><p>六座岛对应六章。点击岛屿，再点站点或课名即可学习。虚线是建议顺序，任何一课都能直接进入。</p>
      <p>点击「学习位置」找到上次学习的课程。也可以搜索课名或切换到目录。放大后拖动查看，按 Esc 返回。</p>
      <h3>怎样算完成？</h3><p>短课三题全对后标为已完成。二分查找需要通过独立检测和四星任务。</p>
      <h3>小证可以帮你什么？</h3>${Object.values(A.MODES).map(([title,,text]) => `<p><b>${title}</b>　${text}。</p>`).join('')}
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
  A.acts.atlasChapter = d => {
    const m = chapters.find(c=>c.id===d.id);
    if (!m) return false;
    select(m);
    return redraw('.atlas-back');
  };
  A.acts.atlasBack = () => {
    const a = state(), id = a.chapter;
    a.chapter = a.selected = '';
    if (a.cameras) delete a.cameras.world;
    return redraw(`.atlas-isle[data-id="${id}"]`);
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
