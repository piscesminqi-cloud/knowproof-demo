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

# 从 Finder 双击时，切回脚本所在项目目录并补全常见 Node PATH
cd -- "${0:A:h}" || fail "无法进入知证项目文件夹，请检查目录权限。"
[[ -f ./server.mjs ]] || fail "找不到 server.mjs，请把这个脚本放在知证项目根目录。"

export PATH="${PATH:-/usr/bin:/bin}:/opt/homebrew/bin:/usr/local/bin:/opt/homebrew/opt/node@24/bin:/usr/local/opt/node@24/bin:/opt/homebrew/opt/node@22/bin:/usr/local/opt/node@22/bin:$HOME/.volta/bin:$HOME/.fnm/current/bin"
if [[ -d "$HOME/.nvm/versions/node" ]]; then
  for _nvm_bin in "$HOME"/.nvm/versions/node/v*/bin(NOn); do
    export PATH="${_nvm_bin}:$PATH"
    break
  done
fi

command -v node >/dev/null 2>&1 || fail "未检测到 Node.js。请先安装 Node.js 22 或 24（https://nodejs.org），再双击本脚本。"

NODE_VER=$(node -p 'process.versions.node' 2>/dev/null || echo "")
NODE_MAJOR=$(node -p 'Number(process.versions.node.split(".")[0])' 2>/dev/null || echo "0")
(( NODE_MAJOR >= 22 )) || fail "当前 Node.js 版本为 v${NODE_VER:-未知}，知证需要 Node.js 22 或更高版本。"

# 读取 .env 中的 PORT（不打印任何密钥）
PORT=$(node -e '
  try { process.loadEnvFile(".env"); } catch (e) { if (e.code !== "ENOENT") process.exit(2); }
  const p = Number(process.env.PORT || 8787);
  console.log(Number.isInteger(p) && p >= 1 && p <= 65535 ? p : 8787);
' 2>/dev/null) || fail "无法读取 .env，请检查文件权限。"

BASE_URL="http://127.0.0.1:${PORT}"
COMPARE_URL="${BASE_URL}/%E6%96%B0%E6%97%A7%E7%89%88%E5%AF%B9%E6%AF%94.html"

print -r -- "========================================"
print -r -- "  知证 KnowProof · Mac 一键测试与启动"
print -r -- "  Node.js v${NODE_VER} | 本地端口 ${PORT}"
print -r -- "========================================"
print -r -- ""
print -r -- "请选择要执行的操作（直接回车默认选 1）："
print -r -- "  [1] 运行自检测试 + 静态构建，然后启动并打开浏览器（推荐）"
print -r -- "  [2] 跳过测试，直接启动并打开首页与新旧版对比页"
print -r -- "  [3] 仅运行自检测试和静态构建（不启动服务）"
print -r -- ""
print -n -r -- "请输入 1 / 2 / 3 [默认 1]: "
read -r CHOICE || exit 1
CHOICE="${CHOICE:-1}"

run_checks() {
  print -r -- ""
  print -r -- ">>> [1/2] 正在运行单元测试（node --test tests/*.test.js）..."
  if node --test tests/*.test.js; then
    print -r -- ">>> 单元测试全部通过！"
  else
    print -r -- ""
    print -r -- "[提示] 有测试未通过（可查看上方日志）。"
    if [[ "$CHOICE" == "3" ]]; then
      pause_exit 1
    fi
    print -n -r -- "是否仍要继续构建并启动预览？(y/N): "
    read -r CONT || exit 1
    [[ "$CONT" == [yY] ]] || pause_exit 1
  fi

  print -r -- ""
  print -r -- ">>> [2/2] 正在执行静态构建（node scripts/build-site.mjs）..."
  if node scripts/build-site.mjs; then
    print -r -- ">>> 静态构建完成（输出在 dist/）。"
  else
    print -r -- "[提示] 静态构建失败（如果 dist/ 里残留了旧文件，可删除 dist/ 目录后重试）。"
    if [[ "$CHOICE" == "3" ]]; then
      pause_exit 1
    fi
    print -n -r -- "是否仍要启动本地开发预览？(y/N): "
    read -r CONT2 || exit 1
    [[ "$CONT2" == [yY] ]] || pause_exit 1
  fi
}

case "$CHOICE" in
  1) run_checks ;;
  2) ;;
  3)
    run_checks
    print -r -- ""
    print -r -- "全部检查已完成。"
    pause_exit 0
    ;;
  *) fail "无效选项：${CHOICE}，请重新运行并输入 1、2 或 3。" ;;
esac

# 如果本地服务已经在运行，直接打开浏览器即可
if curl -fsS --max-time 1 "${BASE_URL}/healthz" >/dev/null 2>&1; then
  print -r -- ""
  print -r -- ">>> 检测到知证服务已在 ${BASE_URL} 运行，正在为你打开浏览器..."
  open "${BASE_URL}/"
  open "${COMPARE_URL}"
  print -r -- "  - 知证首页：${BASE_URL}/"
  print -r -- "  - 新旧版对比页：${BASE_URL}/新旧版对比.html"
  pause_exit 0
fi

print -r -- ""
print -r -- ">>> 正在启动知证本地服务..."
node ./server.mjs &
SERVER_PID=$!

cleanup() {
  if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
    print -r -- ""
    print -r -- ">>> 正在停止知证本地服务..."
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
}
trap cleanup INT TERM EXIT

# 等待服务就绪（最多约 8 秒）
READY=0
for _i in {1..32}; do
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    fail "知证服务启动失败，请查看上方报错信息。"
  fi
  if curl -fsS --max-time 1 "${BASE_URL}/healthz" >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 0.25
done

if (( READY == 1 )); then
  print -r -- ""
  print -r -- ">>> 启动成功！正在打开浏览器..."
  print -r -- "  - 知证首页：${BASE_URL}/"
  print -r -- "  - 新旧版对比页：${BASE_URL}/新旧版对比.html"
  print -r -- ""
  print -r -- "保持此窗口开启即可持续访问；按 Control + C 停止服务。"
  open "${BASE_URL}/"
  open "${COMPARE_URL}"
else
  print -r -- "[提示] 服务尚未在预期时间内响应 /healthz，请查看上方日志后手动打开 ${BASE_URL}/"
fi

wait "$SERVER_PID"
