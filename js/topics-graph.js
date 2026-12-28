(function () {
  const T = window.A.topics;

  T.kmp = {
    intro: 'KMP 在一段文本里查找指定的短串，这个短串叫模式串。遇到不同的字符时，它利用已经匹配的部分，让文本指针不用回头。',
    example: '在 ABABABAC 中找 ABABAC。下标从 0 开始，第一次匹配成功的起点在哪里？',
    steps: [
      '前五个字符 ABABA 都相同。读到文本下标 5 的 B 时，模式串却需要 C。',
      'ABABA 的开头和结尾都有 ABA。保留末尾这三个字符，再用刚才的 B 接着匹配，得到 ABAB。',
      '余下的 A 和 C 也依次匹配。最后一个字符的下标是 7，起点就是 7 − 6 + 1 = 2。'
    ],
    code: '// pi[] 为模式串 P 的前缀函数（0-based）\nfor (int i = 0, j = 0; i < text.size(); i++) {\n    while (j > 0 && P[j] != text[i]) j = pi[j - 1]; // 失配时沿前缀表回退，文本指针 i 不回退\n    if (P[j] == text[i]) j++;\n    if (j == P.size()) {\n        ans.push_back(i - j + 1);  // 记录匹配起点\n        j = pi[j - 1];             // 继续寻找后续重叠匹配\n    }\n}',
    tip: '上面的模式串 P 非空。π[i] 表示从 P[0] 到 P[i] 这段串中，相同前缀和后缀的最大长度，不能取整段串本身。例如 ABABA 的 π[4] 是 3。'
  };

  T.trie = {
    intro: '字典树从根出发，每沿一条边走一步就读入一个字符。开头相同的单词共用一段路径，到达词尾时给节点做个标记。',
    example: '把 cat、car 和 art 插进空字典树。除根之外，一共要建几个节点？',
    steps: [
      '插入 cat，依次新建 c、ca、cat 对应的三个节点，在 cat 处标记词尾。',
      '插入 car，前两个字符沿原路走，只给 r 新建一个节点。现在共有 4 个非根节点。',
      'art 从根开始就走另一条路，需新建 a、ar、art 三个节点。合计 4 + 3 = 7 个。'
    ],
    code: 'int son[N][26], cnt[N], idx = 0;   // 数组模拟字典树，0 号点为根\nvoid insert(const string& word) {\n    int p = 0;\n    for (char c : word) {\n        int u = c - \'a\';\n        if (!son[p][u]) son[p][u] = ++idx; // 边不存在则新建节点\n        p = son[p][u];\n    }\n    cnt[p]++;                      // 标记单词在此结尾\n}',
    tip: '查一个完整单词时，走完所有字符还要检查词尾标记。只查前缀时，能沿路径走完就够了。'
  };

  T.dsu = {
    intro: '并查集把同组的元素连成一棵树，用树根代表整个组。沿父指针找到根，就能判断两个元素是否同组，也能把两个组并起来。',
    example: '五名同学 A、B、C、D、E 起初各自一组。依次合并 A 和 B、C 和 D、B 和 C，最后还剩几组？',
    steps: [
      '合并 A 和 B 后，得到一组 AB，加上 C、D、E，共 4 组。',
      '合并 C 和 D 后，组别变为 AB、CD、E，共 3 组。',
      'B 和 C 的根不同，合并这两个根就把 AB 和 CD 合为一组。最后剩 ABCD 和 E 两组。'
    ],
    code: 'int p[N];                          // 初始时 p[i] = i，各自成组\nint find(int x) {                  // 查找代表元 + 路径压缩\n    return p[x] == x ? x : p[x] = find(p[x]);\n}\nvoid unite(int a, int b) {         // 合并 a、b 所在集合\n    int ra = find(a), rb = find(b);\n    if (ra != rb) p[ra] = rb;\n}',
    tip: '合并前先找两个根。若直接改某个普通节点的父指针，可能只挪走它和它下面的节点，原来的组就被拆散了。'
  };

  T.heap = {
    intro: '小根堆是一棵二叉树，每层从左到右填满后再开下一层。每个父节点都不大于它的孩子，所以最小值一定在根上。',
    example: '小根堆按层从左到右存成 [2, 5, 4, 9, 7, 8]。取走最小值后，数组怎样变化？',
    steps: [
      '取出根上的 2，把最后一个数 8 移到根，数组暂时变为 [8, 5, 4, 9, 7]。',
      '根的两个孩子是 5 和 4。较小的 4 应该在上面，把它与 8 交换。',
      '8 到达的位置没有孩子，调整结束。现在的堆是 [4, 5, 8, 9, 7]。'
    ],
    code: 'int popMin() {                     // 1-based 小根堆 h[1..sz]\n    int res = h[1];\n    h[1] = h[sz--];                // 用堆尾元素补到根部，再向下调整\n    int u = 1;\n    while (u * 2 <= sz) {\n        int t = u * 2;\n        if (t + 1 <= sz && h[t + 1] < h[t]) t++; // 选值更小的孩子\n        if (h[u] <= h[t]) break;\n        swap(h[u], h[t]);\n        u = t;\n    }\n    return res;\n}',
    tip: '堆的左右两棵子树之间没有大小顺序。向下调整时，如果只有左孩子，就只比较左孩子，别访问不存在的右孩子。'
  };

  T.hash = {
    intro: '哈希表用一个函数把键映射到存放数据的位置，这些位置叫桶。不同的键可能落在同一桶里，可以把它们存成一列，查找时逐个核对键。',
    example: '用非负学号除以 5 的余数作桶号。按顺序放入 12、7、19，怎样查找 7？',
    steps: [
      '12 和 7 除以 5 都余 2，因此 2 号桶按插入顺序保存 [12, 7]。',
      '19 除以 5 余 4，放进 4 号桶。现在要查 7，只需去 2 号桶。',
      '先核对 12，不相等，再核对 7，找到了。两个学号算出同一桶号，叫作哈希冲突。'
    ],
    code: 'vector<pair<int, int>> bucket[5];  // 拉链法：模 5 分桶处理冲突\nvoid put(int key, int val) {\n    auto& b = bucket[key % 5];\n    for (auto& kv : b) {\n        if (kv.first == key) { kv.second = val; return; } // 已存在则更新\n    }\n    b.push_back({key, val});       // 桶尾追加新键值\n}',
    tip: '判断两个键相等时，不能只看桶号。如果很多键都挤在同一桶里，一次查找可能要看完这一桶的全部记录。'
  };

  T.dfs = {
    intro: '深度优先搜索（DFS）沿一个选择一直往下试，直到找到答案或无法继续。然后退回上一个分岔点，尝试另一条路，这一步叫回溯。',
    example: '用 0 和 1 写出所有长度为 3、没有两个 1 相邻的串。每一位都先试 0，再试 1。',
    steps: [
      '从空串开始，先写 0。再写 0 得到 00，最后一位可以选 0 或 1，得到 000、001。',
      '退回前缀 0，第二位改写 1。此时末尾已经是 1，只能接 0，得到 010。',
      '退回空串，第一位改写 1，第二位只能写 0。最后得到 100、101，共找到 5 个串。'
    ],
    code: 'void dfs(string cur) {             // 生成长度为 3、不含相邻 "11" 的二进制串\n    if (cur.size() == 3) {\n        cout << cur << "\\n";\n        return;\n    }\n    dfs(cur + "0");                // 随时可放 0\n    if (cur.empty() || cur.back() == \'0\')\n        dfs(cur + "1");            // 剪枝：仅当前一位不是 1 时放 1\n}',
    tip: '这里每次拼接都会产生一个新串。若改用同一份列表保存路径，递归返回后要删掉刚加入的元素，下一条分支才能从正确的位置开始。'
  };

  T.bfs = {
    intro: '广度优先搜索（BFS）先找一步能到的点，再找两步能到的点，按距离逐层展开。每条边都算一步时，第一次发现某个点就知道到它的最少步数。',
    example: '从 A 出发，只能沿箭头走。已知 A→B、A→C、B→D、C→E、D→F、E→F，到 F 最少走几步？',
    steps: [
      '把 A 的距离记为 0，放进队列。取出 A 后，发现 B、C，距离都记为 1。',
      '依次取出 B、C，分别发现 D、E，距离都等于 1 + 1 = 2。',
      '取出 D 时发现 F，记为 3。轮到 E 时 F 已经入过队，不再重复加入。最少走 3 步。'
    ],
    code: 'fill(dist, dist + n, -1);          // -1 表示未访问\nqueue<int> q;\ndist[start] = 0; q.push(start);\nwhile (!q.empty()) {\n    int u = q.front(); q.pop();\n    for (int v : adj[u]) {         // 按层扩展，首次到达即无权图最短路\n        if (dist[v] == -1) {\n            dist[v] = dist[u] + 1;\n            q.push(v);\n        }\n    }\n}',
    tip: '发现一个点时就标记它。若等到出队才标记，同一层的几个点都可能把它加进队列，造成重复工作。'
  };

  T.graph = {
    intro: '图用顶点表示对象，用边表示它们之间的联系，树则是一种连通且没有环的无向图。遍历无向图时，从一个点出发能走到的全部点组成一个连通分量。',
    example: '六个点 A、B、C、D、E、F 之间只有四条无向边 AB、BC、CA、DE。这张图有几个连通分量？',
    steps: [
      '从 A 出发，沿边可以访问 B 和 C。三个点围成一个环，遇到已访问的邻居就跳过，继续检查其他邻居。遍历完得到第一个分量。',
      '接下来从还没访问的 D 出发，可以到达 E，得到第二个分量。',
      'F 没有邻居，但它自己也算一个分量。现在所有点都访问过了，共有 3 个分量。'
    ],
    code: 'void dfs(int u) {\n    vis[u] = true;\n    for (int v : adj[u])\n        if (!vis[v]) dfs(v);\n}\nint components = 0;                // 统计无向图的连通分量个数\nfor (int u = 0; u < n; u++)\n    if (!vis[u]) { components++; dfs(u); }',
    tip: '用邻接表保存无向边 AB 时，A 的表里要有 B，B 的表里也要有 A。漏掉一个方向，从不同起点遍历就可能得到不同结果。'
  };

  T.topo = {
    intro: '拓扑排序把有先后要求的任务排成一列，每条箭头的起点都要排在终点之前。指向一个任务的边数叫入度，入度为零表示当前没有未完成的前置任务。',
    example: 'A 和 B 都要先于 C，C 要先于 D。若有多个任务可选，先做字母靠前的，顺序是什么？',
    steps: [
      '画出 A→C、B→C、C→D。A 和 B 的入度为 0，C 的入度为 2，D 的入度为 1。',
      '先做 A，删去 A→C，C 的入度降到 1。再做 B，删去 B→C，C 的入度才变成 0。',
      '做完 C 后，D 唯一的前置要求也消失了。最终顺序是 A、B、C、D。'
    ],
    code: 'priority_queue<int, vector<int>, greater<int>> pq; // 小根堆确保字典序最小\nfor (int i = 0; i < n; i++) if (indeg[i] == 0) pq.push(i);\nvector<int> order;\nwhile (!pq.empty()) {\n    int u = pq.top(); pq.pop();\n    order.push_back(u);\n    for (int v : adj[u])\n        if (--indeg[v] == 0) pq.push(v); // 前驱全完成，入度归零后入队\n}\nbool hasCycle = (order.size() < n);',
    tip: '有多个入度为零的点时，通常不止一个合法顺序。按字母先后选择，只是为了得到一个确定的结果。'
  };

  T.dijkstra = {
    intro: '最短路要让沿途的边权之和最小，边权可以表示时间或费用。所有边权都非负时，Dijkstra 每次选出暂定距离最小的未确定顶点，确定从起点到它的最短距离。',
    example: '单向道路的用时为 A→B 8 分钟、A→C 2 分钟、C→B 3 分钟、B→D 1 分钟、C→D 9 分钟。从 A 到 D 最快要多久？',
    steps: [
      '从 A 出发，暂时知道到 B 需要 8 分钟，到 C 需要 2 分钟。先确定更近的 C。',
      '经 C 到 B 只需 2 + 3 = 5 分钟，比 8 分钟短，更新 B。经 C 到 D 的用时暂记为 2 + 9 = 11 分钟。',
      '接着确定 B，经它到 D 只需 5 + 1 = 6 分钟。最终路线为 A→C→B→D，用时 6 分钟。'
    ],
    code: 'fill(dist, dist + n, INF);\ndist[S] = 0;\npriority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq;\npq.push({0, S});\nwhile (!pq.empty()) {\n    auto [d, u] = pq.top(); pq.pop();\n    if (d > dist[u]) continue;     // 跳过已过期的旧距离记录\n    for (auto [v, w] : adj[u]) {\n        if (d + w < dist[v]) {\n            dist[v] = d + w;\n            pq.push({dist[v], v});\n        }\n    }\n}',
    tip: '第一次把点放入堆时，距离还可能缩短。保留旧记录也没关系，取出时若发现它比当前记录更大，直接跳过即可。'
  };

  T.mst = {
    intro: '最小生成树要在带权连通无向图中选一些边，使所有点相连、没有环，且总权值最小。Kruskal 算法从最便宜的边开始看，只连接尚未连通的两组。',
    example: '四个村庄之间可修的路和费用为 AB 1、BC 2、AC 3、CD 4、BD 6。让所有村庄互通，最少花多少？',
    steps: [
      '按费用从小到大，先选 AB 和 BC，花费 1 + 2 = 3。现在 A、B、C 已经互通。',
      '再看 AC。A 可以经 B 到 C，若再修 AC 就会形成一个环，因此跳过。',
      '选 CD 接入最后的 D。四个村庄用三条路全部连通，最小费用为 3 + 4 = 7。'
    ],
    code: 'sort(edges.begin(), edges.end());  // Kruskal：按边权从小到大排序\nint totalCost = 0, used = 0;\nfor (auto [w, u, v] : edges) {\n    if (find(u) != find(v)) {      // 不在同一连通块则选入，避免成环\n        unite(u, v);\n        totalCost += w;\n        used++;\n    }\n}\nbool connected = (used == n - 1);',
    tip: '最小生成树关心整张网的总费用。从某一个点出发，到其他各点的路线不一定是原图中的最短路。'
  };

  T.bipart = {
    intro: '如果能把所有顶点分成两组，让每条边都跨越两组，这张图就是二分图。可以用红蓝两色代表分组，沿边给邻居涂相反的颜色。',
    example: '四个点由无向边 AB、BC、CD、DA 连成一个正方形。再加对角线 AC 后，还能分成两组吗？',
    steps: [
      '先给 A 涂红色。B 和 D 都与 A 相邻，所以它们必须是蓝色。',
      'C 与蓝色的 B、D 都相邻，只能涂红色。此时原来的四条边都连接不同颜色。',
      '新增的 AC 连着两个红点。A、B、C 围成三角形，沿三条边交替换色无法回到原色，因此加边后不再是二分图。'
    ],
    code: '// color[u]: 0 未染色，1 红色，2 蓝色\nfor (int s = 0; s < n; s++) {\n    if (color[s]) continue;\n    queue<int> q;\n    color[s] = 1; q.push(s);\n    while (!q.empty()) {\n        int u = q.front(); q.pop();\n        for (int v : adj[u]) {\n            if (!color[v]) { color[v] = 3 - color[u]; q.push(v); }\n            else if (color[v] == color[u]) return false; // 邻点同色，存在奇环\n        }\n    }\n}\nreturn true;',
    tip: '图可能分成几块，每一块都要检查。所有顶点都处理完且没有同色相邻的情况，才能确认整张图是二分图。'
  };
})();
