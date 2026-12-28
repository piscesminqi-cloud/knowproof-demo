/* 知识地图定位。搜索只更新当前输入框和候选列表，不写入学习记录。 */
(function () {
  const A = window.A;
  const aliases = {
    m1: 'basic algorithms', m2: 'data structures', m3: 'graph theory',
    m4: '数论 mathematics', m5: '动规 DP dynamic programming', m6: '贪心算法 greedy',
    qsort: '快排 quicksort', msort: '归并 mergesort', bsearch: '折半查找 binarysearch',
    bsans: '答案二分 binarysearchonanswer', presum: 'prefixsum differencearray',
    twoptr: '双指针法 twopointers', bigint: '大整数 biginteger', bitop: '位操作 bitwise',
    discrete: '坐标压缩 coordinatecompression', merge: '区间并 mergeintervals',
    stackq: 'stack queue', linked: 'linkedlist', mono: '单调队列 单调栈 monotonicstack monotonicqueue',
    kmp: '模式匹配 stringmatching', trie: '前缀树 prefixtree', dsu: 'unionfind disjointset',
    heap: '优先队列 priorityqueue', hash: '散列 哈希 hashtable',
    dfs: '深搜 深度搜索 depthfirstsearch', bfs: '广搜 宽搜 宽度优先搜索 breadthfirstsearch',
    graph: '图遍历 treetraversal', topo: '拓扑 DAG topologicalsort',
    dijkstra: '最短路径 迪杰斯特拉 shortestpath', mst: 'Kruskal Prim minimumspanningtree',
    bipart: '二部图 染色法 bipartite', prime: '素数 因数 divisor',
    qpow: '二进制幂 快速乘方 fastpower', euler: '欧拉 φ ϕ phi totient',
    exgcd: '扩欧 扩展欧几里得算法 贝祖等式 extendedgcd', comb: '组合数 杨辉三角 combination',
    game: '博弈 取石子 gametheory', bag: '01背包 背包 knapsack',
    lineardp: '线性动态规划 最长递增子序列 最长上升子序列 LIS',
    rangedp: '区间动态规划 石子合并 intervaldp', bitdp: '状压 状压DP bitmask',
    treedp: '树形动态规划 树上DP', memo: '记搜 记忆化递归 memoization',
    greedyrange: '活动安排 区间调度 intervalscheduling', huffman: '哈夫曼 赫夫曼 最优合并',
    ineq: '排队 等待时间 rearrangement', formula: '叠箱 堆箱 推导公式'
  };
  const compact = text => text.normalize('NFKC').toLowerCase().replace(/[\s_-]+/g, '');
  const rows = A.D.TREE.flatMap(chapter => chapter.nodes.map(({ id, name }) => ({
    id, name, chapter: chapter.name,
    keys: [name, id, chapter.name, aliases[chapter.id], ...(aliases[id] || '').split(' ')].map(compact)
  })));

  function search(text) {
    const terms = text.trim().split(/\s+/).map(compact);
    const matches = rows.filter(row => terms.every(term => row.keys.some(key => key.includes(term))));
    // 精确命中节点名或简称时放在首位，其余保留地图顺序。
    const key = compact(text);
    return matches.sort((a, b) => Number(b.keys.includes(key)) - Number(a.keys.includes(key)));
  }

  A.atlasSearch = () => '<div class="atlas-search" role="search">' +
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/></svg>' +
    '<input id="atlas-search-input" type="search" placeholder="搜索知识点" aria-label="搜索知识点或章节" role="combobox" aria-autocomplete="list" aria-controls="atlas-options" aria-expanded="false" autocomplete="off" spellcheck="false" enterkeyhint="search">' +
    '<div class="atlas-results" popover="manual" hidden>' +
    '<ul id="atlas-options" role="listbox" aria-label="知识点搜索结果"></ul>' +
    '<p role="status" hidden>没有找到知识点，换个关键词试试。</p></div></div>';

  let dispose;
  A.atlasSearchMount = () => {
    dispose?.();
    dispose = null;
    const root = document.querySelector('.atlas-search');
    if (!root || A.tour || A.isModalDrawer?.()) return;

    const input = root.querySelector('input');
    const panel = root.querySelector('.atlas-results');
    const list = root.querySelector('ul');
    const empty = root.querySelector('p');
    const controller = new AbortController();
    const { signal } = controller;
    dispose = () => controller.abort();
    let hits = [], active = -1;

    function close() {
      if (panel.hidden) return;
      panel.hidePopover?.();
      panel.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }

    // 软键盘弹出后，以当前可见视口为准。在下方空间不足时向上展开。
    function position() {
      if (panel.hidden) return;
      const box = input.getBoundingClientRect();
      const view = window.visualViewport;
      const x = view?.offsetLeft || 0, y = view?.offsetTop || 0;
      const width = view?.width || document.documentElement.clientWidth;
      const height = view?.height || window.innerHeight;
      if (box.bottom < y || box.top > y + height) return close();
      const bar = document.querySelector('.gbar') || document.querySelector('.top');
      const above = box.top - Math.max(y, bar?.getBoundingClientRect().bottom || 0) - 14;
      const below = y + height - box.bottom - 14;
      const up = below < Math.min(180, Math.max(1, hits.length) * 44 + 12) && above > below;
      const w = Math.min(Math.max(282, box.width), width - 16);
      Object.assign(panel.style, {
        width: w + 'px', left: Math.max(x + 8, Math.min(box.left, x + width - w - 8)) + 'px',
        top: (up ? box.top - 6 : box.bottom + 6) + 'px',
        transform: up ? 'translateY(-100%)' : 'none',
        maxHeight: Math.max(0, Math.min(296, up ? above : below)) + 'px'
      });
    }

    function highlight(index) {
      list.children[active]?.setAttribute('aria-selected', 'false');
      active = index;
      const item = list.children[index];
      if (!item) return input.removeAttribute('aria-activedescendant');
      item.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', item.id);
      // 只滚动搜索结果，避免浏览器把整张地图一起滚走。
      if (item.offsetTop < panel.scrollTop) panel.scrollTop = item.offsetTop;
      else if (item.offsetTop + item.offsetHeight > panel.scrollTop + panel.clientHeight) {
        panel.scrollTop = item.offsetTop + item.offsetHeight - panel.clientHeight;
      }
    }
    function show() {
      hits = search(input.value);
      list.innerHTML = hits.map((item, index) =>
        '<li role="option" id="atlas-hit-' + item.id + '" data-index="' + index + '" aria-selected="false">' +
        '<span>' + A.esc(item.name) + '</span><small>' + A.esc(item.chapter) + '</small></li>').join('');
      empty.hidden = hits.length !== 0;
      if (panel.hidden) {
        panel.hidden = false;
        panel.showPopover?.();
        input.setAttribute('aria-expanded', 'true');
      }
      position();
      panel.scrollTop = 0;
      highlight(hits.length && input.value.trim() ? 0 : -1);
    }
    function choose(index) {
      const item = hits[index];
      if (!item || A.tour || A.isModalDrawer?.()) return;
      input.value = item.name;
      close();
      input.blur();
      A.locateTopic(item.id);
    }
    input.addEventListener('focus', () => { input.select(); show(); }, { signal });
    input.addEventListener('click', () => { if (panel.hidden) show(); }, { signal });
    input.addEventListener('input', show, { signal });
    input.addEventListener('blur', close, { signal });
    input.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (panel.hidden) input.value = '';
        close();
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (panel.hidden) show();
        else choose(active);
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const opening = panel.hidden;
        if (opening) show();
        if (!hits.length) return;
        const down = e.key === 'ArrowDown';
        if (opening || active < 0) highlight(down ? 0 : hits.length - 1);
        else highlight((active + (down ? 1 : -1) + hits.length) % hits.length);
      }
    }, { signal });
    // 延迟失焦到鼠标点击完成，不阻止触屏滑动候选列表。
    panel.addEventListener('mousedown', e => e.preventDefault(), { signal });
    panel.addEventListener('click', e => {
      const item = e.target.closest('[role="option"]');
      if (item) choose(Number(item.dataset.index));
    }, { signal });
    document.addEventListener('pointerdown', e => { if (!root.contains(e.target)) close(); }, { signal, capture: true });
    for (const target of [window, window.visualViewport]) {
      target?.addEventListener('resize', position, { signal });
      target?.addEventListener('scroll', position, { signal, passive: true });
    }
  };
})();
