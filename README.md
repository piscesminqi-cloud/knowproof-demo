# 知证 KnowProof

在知识地图上选择一个知识点，读例题、做练习、看报告。二分查找提供完整诊断与分级辅导，另外 40 节短课提供单选、多选、步骤排序和图上推演。

## 运行

推荐使用 Node.js 24，与云端运行环境保持一致。应用仅依赖 Node.js 内置模块。

```sh
npm test
npm start
```

本机默认打开 [知证](http://127.0.0.1:8787/)。直接打开 `index.html` 也能学习和完成练习，问答使用课程内置讲解。

## 从 GitHub 部署到 Vercel

在 Vercel 中导入 GitHub 上的 `dxpython/knowproof`，选择 Hobby 方案与 Other 框架。仓库内的 [vercel.json](vercel.json) 指定构建命令和输出目录。仅 `dist` 中的网页资源直接对外提供，`api/assistant.mjs` 处理问答和服务状态。

在项目的 Environment Variables 中为 Production 配置 `DEEPSEEK_API_KEY`，然后重新部署。无需密钥也可以使用内置课程讲解。平台使用 Vercel 系统环境变量识别站点地址，额外的自定义域名可以通过 `PUBLIC_ORIGIN` 指定。

## 其他部署方式 · Render

1. 在 [Render 控制台](https://dashboard.render.com/) 选择 **New → Blueprint**，只授权访问本仓库。
2. 选择 `main` 分支，确认使用 [render.yaml](render.yaml) 中的免费 Web Service。构建先执行测试，通过后运行 Node.js，网页和问答接口共用一个 HTTPS 地址。
3. 在服务的 **Environment** 中设置 `DEEPSEEK_API_KEY` 并重新部署。可以先不填，课程和本地问答均可使用。不要把密钥写入源码、工作流或前端配置。
4. 打开服务网址，在讲解页点「问小证」，手动发送一个问题，确认回答标有 DeepSeek。健康检查 `/healthz` 仅验证网站存活。

默认使用 Render 分配的 HTTPS 地址。使用自定义域名或其他服务器时，设置 `PUBLIC_ORIGIN` 为对外的 HTTPS 网址（不带路径），并让反向代理保留 Host 请求头。

## 数据与运行边界

- 学习进度保存在浏览器中，换浏览器或域名不会自动同步。问答内容不写入学习存档。
- 自由提问会使用本课上下文和最多三轮同一环节的对话。未提交的练习和独立检测只提供本地规则说明。
- 云端默认每个服务进程每天最多调用模型 200 次，按 UTC 零点重置。每个云函数实例单独计数，冷启动或进程重启也会重置计数，无法替代供应商的费用控制。若开放给公众，建议设置独立的用量预算。
- [接入和排查](DeepSeek接入.md) · [期末展示](期末展示.md) · [核心使用流程](核心使用流程.md)
