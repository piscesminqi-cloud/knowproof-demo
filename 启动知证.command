#!/bin/zsh -f
unsetopt XTRACE VERBOSE

startup_error() {
  print -u2 -r -- "$1"
  exit 1
}

# 从 Finder 双击时，工作目录和 PATH 可能与终端不同。
cd -- "${0:A:h}" || startup_error "无法进入知证项目文件夹，请检查目录权限。"
[[ -f ./server.mjs ]] || startup_error "找不到 server.mjs，请把启动文件和完整项目放在一起。"
export PATH="${PATH:-/usr/bin:/bin}:/opt/homebrew/bin:/usr/local/bin:/opt/homebrew/opt/node@24/bin:/usr/local/opt/node@24/bin:/opt/homebrew/opt/node@22/bin:/usr/local/opt/node@22/bin"
command -v node >/dev/null || startup_error "请先安装 Node.js 22 或更高版本，再双击启动。"

# 与服务使用同一套 .env 解析方式。只通过退出码判断配置，避免打印密钥。
node -e '
  if (Number(process.versions.node.split(".")[0]) < 22) process.exit(20);
  try { process.loadEnvFile(".env"); }
  catch (err) { if (err.code !== "ENOENT") process.exit(22); }
  if (!(process.env.DEEPSEEK_API_KEY || "").trim()) process.exit(21);
' >/dev/null 2>&1
case $? in
  0) ;;
  20) startup_error "当前 Node.js 版本过低，请升级到 22 或更高版本。" ;;
  21)
    if [[ -t 0 && -t 1 ]]; then
      print -n -r -- "仅本次使用的 DeepSeek 密钥（输入不显示，直接回车离线体验） "
      read -rs DEEPSEEK_API_KEY || { print; exit 1; }
      print
      export DEEPSEEK_API_KEY
    fi
    ;;
  22) startup_error "无法读取项目目录的 .env，请检查文件和读取权限。" ;;
  *) startup_error "Node.js 启动失败，请检查安装并使用 22 或更高版本。" ;;
esac

print -r -- "启动后请打开终端显示的网址。保持此窗口开启，按 Control + C 停止。"
exec node ./server.mjs
