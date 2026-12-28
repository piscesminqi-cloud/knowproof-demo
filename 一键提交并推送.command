#!/bin/zsh -f
unsetopt XTRACE VERBOSE

pause_exit() {
  local code="${1:-0}"
  print
  if [[ -t 0 && -t 1 ]]; then
    print -n -r -- "按回车键关闭窗口..."
    read -r _
  fi
  exit "$code"
}

fail() {
  print -u2 -r -- ""
  print -u2 -r -- "[错误] $1"
  pause_exit 1
}

cd -- "${0:A:h}" || fail "无法进入项目目录。"
export PATH="${PATH:-/usr/bin:/bin}:/opt/homebrew/bin:/usr/local/bin"
command -v git >/dev/null 2>&1 || fail "未检测到 git，请先安装 Git（或运行 xcode-select --install）。"
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "当前目录不是 Git 仓库。"

BRANCH=$(git branch --show-current 2>/dev/null || echo "main")
[[ -n "$BRANCH" ]] || BRANCH="main"

print -r -- "========================================"
print -r -- "  知证 KnowProof · 一键提交并推送到 GitHub"
print -r -- "  当前分支：${BRANCH}"
print -r -- "========================================"
print -r -- ""

# 1. 安全防呆：禁止直接推送到原作者仓库 dxpython/knowproof
ORIGIN_URL=$(git remote get-url origin 2>/dev/null || echo "")
if [[ -z "$ORIGIN_URL" || "$ORIGIN_URL" == *"dxpython/knowproof"* ]]; then
  print -r -- "[安全保护] 当前远程 origin 指向原仓库（${ORIGIN_URL:-未设置}）。"
  print -r -- "为避免误覆盖原版线上网站，请先在自己的 GitHub 新建一个【空仓库】，"
  print -r -- "然后把仓库地址粘贴到下面（例如 https://github.com/你的用户名/knowproof.git）："
  print -r -- ""
  print -n -r -- "你的 GitHub 仓库地址: "
  read -r NEW_URL || exit 1
  NEW_URL="${NEW_URL//[[:space:]]/}"
  [[ -n "$NEW_URL" ]] || fail "未输入仓库地址，已取消操作。"
  [[ "$NEW_URL" != *"dxpython/knowproof"* ]] || fail "不能继续指向原作者仓库 dxpython/knowproof，请使用你自己的仓库地址。"

  if git remote get-url origin >/dev/null 2>&1; then
    if ! git remote get-url upstream >/dev/null 2>&1; then
      git remote rename origin upstream || fail "重命名原远程为 upstream 失败。"
      print -r -- ">>> 已将原仓库保留为 upstream。"
    else
      git remote remove origin || fail "更新 origin 失败。"
    fi
  fi
  git remote add origin "$NEW_URL" || fail "添加新的 origin 失败。"
  ORIGIN_URL="$NEW_URL"
  print -r -- ">>> 已绑定你的远程仓库：${ORIGIN_URL}"
else
  print -r -- "目标远程仓库：${ORIGIN_URL}"
fi

# 2. 检查 Git 用户名和邮箱
GIT_NAME=$(git config user.name 2>/dev/null || echo "")
GIT_EMAIL=$(git config user.email 2>/dev/null || echo "")
if [[ -z "$GIT_NAME" ]]; then
  print -n -r -- "未设置 Git 用户名，请输入你的名字或 GitHub ID: "
  read -r GIT_NAME || exit 1
  [[ -n "$GIT_NAME" ]] || fail "用户名不能为空。"
  git config user.name "$GIT_NAME"
fi
if [[ -z "$GIT_EMAIL" ]]; then
  print -n -r -- "未设置 Git 邮箱，请输入你的邮箱: "
  read -r GIT_EMAIL || exit 1
  [[ -n "$GIT_EMAIL" ]] || fail "邮箱不能为空。"
  git config user.email "$GIT_EMAIL"
fi

# 3. 干净暂存：只加入已追踪修改 + 必需新文件，排除临时图/.claude/.env
print -r -- ""
print -r -- ">>> 正在整理待提交文件（自动排除 .env、.claude 与未引用临时图片）..."
git add -u || fail "暂存已修改文件失败。"

REQUIRED_NEW=(
  "css/material.css"
  "Mac一键测试与启动.command"
  "一键提交并推送.command"
  "一键提交并推送.bat"
  体验记录/compare-0*.jpg(N)
)
for f in "${REQUIRED_NEW[@]}"; do
  if [[ -e "$f" ]]; then
    git add -- "$f"
  fi
done

# 确保 Mac .command 脚本在 Git 中保留可执行权限
for cmd in "启动知证.command" "Mac一键测试与启动.command" "一键提交并推送.command"; do
  if [[ -f "$cmd" ]]; then
    git update-index --chmod=+x -- "$cmd" 2>/dev/null || true
  fi
done

# 询问是否一并提交 docs/
if [[ -d "docs" ]]; then
  print -n -r -- "是否一并提交 docs/ 需求文档目录？(y/N，默认不提交以减小仓库体积): "
  read -r ADD_DOCS || exit 1
  if [[ "$ADD_DOCS" == [yY] ]]; then
    git add -- docs/
  fi
fi

# 二次兜底取消敏感或临时目录暂存
git reset -q HEAD -- .env .claude dist 2>/dev/null || true

print -r -- ""
print -r -- "=== 本次即将提交的文件清单 ==="
git status -s --untracked-files=no
print -r -- "=============================="
print -r -- ""

if git diff --cached --quiet; then
  print -r -- "没有新的本地改动需要提交，将直接尝试推送当前分支到远程。"
else
  DEFAULT_MSG="更新知证优化版本与新旧版实图交付对照"
  print -n -r -- "请输入本次提交说明（直接回车使用默认「${DEFAULT_MSG}」）: "
  read -r COMMIT_MSG || exit 1
  COMMIT_MSG="${COMMIT_MSG:-$DEFAULT_MSG}"

  print -n -r -- "确认提交并推送到 ${ORIGIN_URL} 的 ${BRANCH} 分支吗？(Y/n): "
  read -r CONFIRM || exit 1
  [[ "$CONFIRM" != [nN] ]] || { print -r -- "已取消推送。"; pause_exit 0; }

  git commit -m "$COMMIT_MSG" || fail "git commit 失败，请检查上方输出。"
fi

print -r -- ""
print -r -- ">>> 正在推送到 origin/${BRANCH} ..."
if git push -u origin "$BRANCH"; then
  print -r -- ""
  print -r -- ">>> 推送成功！现在可以直接去 Vercel 导入你的仓库进行部署："
  print -r -- "    ${ORIGIN_URL}"
  pause_exit 0
else
  fail "推送失败。如果 GitHub 提示登录验证，请使用 GitHub Personal Access Token 或 GitHub CLI（gh auth login）登录后重试。"
fi
