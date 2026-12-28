# 知证 KnowProof · 真实 API 接入与公网上线指南（Vercel 一键部署）

> 本项目已内置通用 **OpenAI 兼容后端代理**（`server.mjs`、`api/assistant.mjs`、`api/evaluate.mjs`）与全套确定性教学规则（`engine.js`、`cmini.js`）。
> 上线后，分享网址给老师或同学即可完整体验与期末汇报 PPT 完全一致的闭环效果。

---

## 一、上线后真正在运行的 4 处大模型能力 + 确定性规则防线

| 环节 | 真实大模型负责 | 确定性规则负责 |
|---|---|---|
| **右侧并排「问小证」**（`/api/assistant`） | 结合当前小节、推演步骤与最近 3 轮对话进行启发式追问与答疑 | 独立检测阶段自动停用并拦截 AI 辅助；频控保护 |
| **AI 主动介入「小证想问你」**（`/api/evaluate` · `nudge`） | 全 8 节阅读停顿实时生成新鲜思考题（支持一键「和小证聊聊这题」）；猜数字/推演/代码/排错/针对辅导连错 2 次及进入辅导建议时，结合学生真实错法现场生成点拨 | 严格遵守「主动陪伴 / 卡住再提醒 / 仅手动提问」三档偏好；同一时刻最多 1 个弹窗；练习与独立检测期间硬拦截（HTTP 403）且绝不直接透答案 |
| **进阶练习文字解释题**（`/api/evaluate` · `rubric`） | 理解学生自然语言作答，按要点语义评判并给出针对性点评 | 严格按标准要点白名单过滤与算分；断网或未配 Key 时自动回退本地核对 |
| **练习结果诊断解读**（`/api/evaluate` · `diagnose`） | 结合 5 题快测与高自信错题反思，生成个性化诊断说明与学习建议 | 五维等级（L1–L4 / 尚未评估）与题库白名单全部由规则锁定，模型无权改分 |

---

## 二、3 分钟公网上线（GitHub + Vercel 免费 HTTPS 链接）

### 第 1 步：把代码推到你的 GitHub 仓库
- 仓库已配置 `.gitignore`，会自动排除 `.env` 密钥、本地日志和构建缓存，放心推送。
- 推送前可先在本机验证：`npm run build && npm test`（全部 106 项测试全绿）。

### 第 2 步：在 Vercel 导入并配置大模型 API
1. 打开 [vercel.com](https://vercel.com/) 用 GitHub 登录 → 点击 **Add New… → Project** → 选择你的仓库点击 **Import**。
2. 构建参数已写在 `vercel.json` 中，**全部保持默认即可**（`Build Command: npm run build`，`Output Directory: dist`）。
3. 展开 **Environment Variables**，按你手头的大模型平台填入下面 3 个变量：

| 变量名 | 必填 | 示例值（按所选平台任选一行） |
|---|:---:|---|
| `LLM_API_KEY` | ✅ | 你的 API Key（如 `sk-...`，也兼容旧变量名 `DEEPSEEK_API_KEY`） |
| `LLM_BASE_URL` | 推荐 | 见下表（留空则默认使用 DeepSeek 官方接口） |
| `LLM_MODEL` | 推荐 | 见下表（如 `deepseek-chat`） |
| `ASSISTANT_DAILY_LIMIT` | 可选 | `2000`（公网每日总调用上限，小规模展示无需抠搜 token） |

#### 常见大模型平台填写速查

| 平台 | `LLM_BASE_URL` | `LLM_MODEL` 示例 |
|---|---|---|
| **DeepSeek 官方** | `https://api.deepseek.com/v1` | `deepseek-chat` |
| **硅基流动 SiliconFlow** | `https://api.siliconflow.cn/v1` | `deepseek-ai/DeepSeek-V3` |
| **火山方舟（豆包）** | `https://ark.cn-beijing.volces.com/api/v3` | 填你的推理接入点 ID（如 `ep-...`）或模型名 |
| **阿里百炼（通义千问）** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| **OpenAI 官方** | `https://api.openai.com/v1` | `gpt-4o-mini` |

4. 点击 **Deploy**，等待约 1 分钟即可拿到永久 HTTPS 链接（如 `https://你的项目名.vercel.app`），直接发给老师和同学就能打开体验！

---

## 三、本地先测试真实 API（可选）

1. 复制 `.env.example` 为 `.env`，填入 `LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`；
2. 运行：
   ```bash
   npm start
   ```
3. 浏览器打开 `http://127.0.0.1:8787/`：
   - 点右上角「问小证」发一句问题 → 顶部显示在线并收到启发式回答；
   - 进入二分查找「基础练习」完成 5 题 → 查看「练习结果」与「查看决策依据」中的个性化诊断解读；
   - 进入「进阶练习」文字解释题提交作答 → 收到语义要点核对与点评；
   - 进入「独立检测」→ 确认 AI 辅助自动停用，且已过题目支持绿色封章增量复验。
