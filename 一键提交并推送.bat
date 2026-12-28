@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul

cd /d "%~dp0" || (
  echo [错误] 无法进入项目目录。
  pause
  exit /b 1
)

where git >nul 2>nul || (
  echo [错误] 未检测到 Git，请先安装 Git for Windows：https://git-scm.com/download/win
  pause
  exit /b 1
)

git rev-parse --is-inside-work-tree >nul 2>nul || (
  echo [错误] 当前目录不是 Git 仓库。
  pause
  exit /b 1
)

for /f "delims=" %%b in ('git branch --show-current 2^>nul') do set "BRANCH=%%b"
if not defined BRANCH set "BRANCH=main"

echo ========================================
echo   知证 KnowProof · 一键提交并推送到 GitHub
echo   当前分支：%BRANCH%
echo ========================================
echo.

set "ORIGIN_URL="
for /f "delims=" %%u in ('git remote get-url origin 2^>nul') do set "ORIGIN_URL=%%u"

set "IS_UPSTREAM=0"
if not defined ORIGIN_URL set "IS_UPSTREAM=1"
echo "!ORIGIN_URL!" | findstr /i "dxpython/knowproof" >nul && set "IS_UPSTREAM=1"

if "!IS_UPSTREAM!"=="1" (
  echo [安全保护] 当前远程 origin 指向原仓库（!ORIGIN_URL!）。
  echo 为避免误覆盖原版线上网站，请先在自己的 GitHub 新建一个【空仓库】，
  echo 然后把仓库地址粘贴到下面（例如 https://github.com/你的用户名/knowproof.git）：
  echo.
  set /p "NEW_URL=你的 GitHub 仓库地址: "
  set "NEW_URL=!NEW_URL: =!"
  if not defined NEW_URL (
    echo [错误] 未输入仓库地址，已取消操作。
    pause
    exit /b 1
  )
  echo "!NEW_URL!" | findstr /i "dxpython/knowproof" >nul && (
    echo [错误] 不能继续指向原作者仓库 dxpython/knowproof，请使用你自己的仓库地址。
    pause
    exit /b 1
  )
  git remote get-url origin >nul 2>nul && (
    git remote get-url upstream >nul 2>nul && (
      git remote remove origin
    ) || (
      git remote rename origin upstream
      echo ^>^>^> 已将原仓库保留为 upstream。
    )
  )
  git remote add origin "!NEW_URL!" || (
    echo [错误] 绑定远程仓库失败。
    pause
    exit /b 1
  )
  set "ORIGIN_URL=!NEW_URL!"
  echo ^>^>^> 已绑定你的远程仓库：!ORIGIN_URL!
) else (
  echo 目标远程仓库：!ORIGIN_URL!
)

set "GIT_NAME="
for /f "delims=" %%n in ('git config user.name 2^>nul') do set "GIT_NAME=%%n"
if not defined GIT_NAME (
  set /p "GIT_NAME=未设置 Git 用户名，请输入你的名字或 GitHub ID: "
  if not defined GIT_NAME (
    echo [错误] 用户名不能为空。
    pause
    exit /b 1
  )
  git config user.name "!GIT_NAME!"
)

set "GIT_EMAIL="
for /f "delims=" %%e in ('git config user.email 2^>nul') do set "GIT_EMAIL=%%e"
if not defined GIT_EMAIL (
  set /p "GIT_EMAIL=未设置 Git 邮箱，请输入你的邮箱: "
  if not defined GIT_EMAIL (
    echo [错误] 邮箱不能为空。
    pause
    exit /b 1
  )
  git config user.email "!GIT_EMAIL!"
)

echo.
echo ^>^>^> 正在整理待提交文件（自动排除 .env、.claude 与未引用临时图片）...
git add -u || (
  echo [错误] 暂存已修改文件失败。
  pause
  exit /b 1
)

if exist "css\material.css" git add -- "css/material.css"
if exist "Mac一键测试与启动.command" git add -- "Mac一键测试与启动.command"
if exist "一键提交并推送.command" git add -- "一键提交并推送.command"
if exist "一键提交并推送.bat" git add -- "一键提交并推送.bat"
for %%f in ("体验记录\compare-0*.jpg") do git add -- "%%f"

rem 确保 Mac .command 脚本在 Git 索引里保留可执行权限（+x）
if exist "启动知证.command" git update-index --chmod=+x -- "启动知证.command" >nul 2>nul
if exist "Mac一键测试与启动.command" git update-index --chmod=+x -- "Mac一键测试与启动.command" >nul 2>nul
if exist "一键提交并推送.command" git update-index --chmod=+x -- "一键提交并推送.command" >nul 2>nul

if exist "docs" (
  set "ADD_DOCS="
  set /p "ADD_DOCS=是否一并提交 docs/ 需求文档目录？(y/N，默认不提交以减小仓库体积): "
  if /i "!ADD_DOCS!"=="y" git add -- docs/
)

git reset -q HEAD -- .env .claude dist >nul 2>nul

echo.
echo === 本次即将提交的文件清单 ===
git status -s --untracked-files=no
echo ==============================
echo.

git diff --cached --quiet
if errorlevel 1 (
  set "DEFAULT_MSG=更新知证优化版本与新旧版实图交付对照"
  set "COMMIT_MSG="
  set /p "COMMIT_MSG=请输入本次提交说明（直接回车使用默认）: "
  if not defined COMMIT_MSG set "COMMIT_MSG=!DEFAULT_MSG!"

  set "CONFIRM="
  set /p "CONFIRM=确认提交并推送到 !ORIGIN_URL! 的 %BRANCH% 分支吗？(Y/n): "
  if /i "!CONFIRM!"=="n" (
    echo 已取消推送。
    pause
    exit /b 0
  )
  git commit -m "!COMMIT_MSG!" || (
    echo [错误] git commit 失败，请检查上方输出。
    pause
    exit /b 1
  )
) else (
  echo 没有新的本地改动需要提交，将直接尝试推送当前分支到远程。
)

echo.
echo ^>^>^> 正在推送到 origin/%BRANCH% ...
git push -u origin "%BRANCH%"
if errorlevel 1 (
  echo.
  echo [错误] 推送失败。如果弹出 GitHub 登录窗口，请完成登录（或使用 Personal Access Token）后重试。
  pause
  exit /b 1
)

echo.
echo ^>^>^> 推送成功！现在可以直接去 Vercel 导入你的仓库进行部署：
echo     !ORIGIN_URL!
pause
exit /b 0
