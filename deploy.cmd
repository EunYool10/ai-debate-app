@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

set "RENDER_DIR=%LOCALAPPDATA%\render-cli"
set "RENDER=%RENDER_DIR%\render.exe"
set "CLI_URL=https://github.com/render-oss/cli/releases/download/v2.28.0/cli_2.28.0_windows_amd64.zip"
set "REPO=https://github.com/EunYool10/ai-debate-app"
set "SVC=ai-debate-app"

echo ============================================
echo  10분 토론 앱 - Render 배포 (CMD)
echo ============================================
echo.

rem ---------- 1) Render CLI ----------
if exist "%RENDER%" goto :has_cli
echo [1/5] Render CLI 다운로드 중... (약 8MB, 시간이 걸릴 수 있습니다)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; New-Item -ItemType Directory -Force '%RENDER_DIR%' > $null; $z=Join-Path $env:TEMP 'render-cli.zip'; Invoke-WebRequest '%CLI_URL%' -OutFile $z -UseBasicParsing; Expand-Archive $z '%RENDER_DIR%' -Force; Remove-Item $z -Force"
if errorlevel 1 goto :err_cli
:has_cli
echo [1/5] Render CLI 준비 완료
echo.

rem ---------- 2) 로그인 ----------
"%RENDER%" whoami -o text >nul 2>&1
if not errorlevel 1 goto :has_login
echo [2/5] Render 로그인이 필요합니다. 브라우저가 열리면 GitHub 계정으로 승인해 주세요.
"%RENDER%" login
if errorlevel 1 goto :err_login
:has_login
echo [2/5] 로그인 확인 완료
echo.

rem ---------- 3) 워크스페이스 ----------
"%RENDER%" workspace current -o text >nul 2>&1
if not errorlevel 1 goto :has_ws
echo [3/5] 사용할 워크스페이스를 선택해 주세요.
"%RENDER%" workspace set
if errorlevel 1 goto :err_ws
:has_ws
echo [3/5] 워크스페이스 확인 완료
echo.

rem ---------- 4) API 키 ----------
set "GKEY="
if not exist ".env" goto :ask_key
for /f "usebackq eol=# tokens=1,* delims==" %%a in (".env") do if /i "%%a"=="GEMINI_API_KEY" set "GKEY=%%b"
:ask_key
if not "!GKEY!"=="" goto :has_key
echo [4/5] .env 에 GEMINI_API_KEY 가 없습니다.
set /p GKEY="    Gemini API 키를 붙여넣고 Enter (지금 없으면 그냥 Enter): "
:has_key
set "ENVARGS=--env-var NODE_ENV=production --env-var NODE_VERSION=22"
if "!GKEY!"=="" goto :no_key
set "ENVARGS=!ENVARGS! --env-var GEMINI_API_KEY=!GKEY!"
echo [4/5] API 키 설정됨
goto :do_create
:no_key
echo [4/5] API 키 없이 진행합니다 ^(AI 기능만 꺼진 상태로 동작^)
echo       주의: 환경 변수는 CLI로는 '생성할 때'만 넣을 수 있습니다.
echo       나중에 키를 넣으시려면 Render 대시보드 - 서비스 - Environment 탭에서 추가하세요.
:do_create
echo.

rem ---------- 5) 서비스 생성 ----------
echo [5/5] Render에 웹 서비스를 생성합니다...
echo.
"%RENDER%" services create --name %SVC% --type web_service --repo %REPO% --branch main --runtime node --plan free --region singapore --build-command "npm run render-build" --start-command "npm start" --health-check-path /api/health %ENVARGS% --confirm -o json
if errorlevel 1 goto :err_create

echo.
echo ============================================
echo  생성 완료. 빌드는 2~4분 정도 걸립니다.
echo ============================================
echo.
echo  배포 상태 보기 : "%RENDER%" services -o text
echo  빌드 로그 보기 : "%RENDER%" logs --resources %SVC% --tail
echo  다시 배포하기  : git push  ^(auto-deploy 켜져 있음^)
echo.
pause
exit /b 0

:err_cli
echo.
echo [오류] Render CLI 다운로드에 실패했습니다. 네트워크를 확인하고 다시 실행해 주세요.
pause
exit /b 1
:err_login
echo.
echo [오류] 로그인에 실패했습니다.
pause
exit /b 1
:err_ws
echo.
echo [오류] 워크스페이스 선택에 실패했습니다.
pause
exit /b 1
:err_create
echo.
echo [오류] 서비스 생성에 실패했습니다.
echo  - "repository not found" 류의 메시지라면: 저장소가 비공개라서 Render가 접근하지 못하는 경우입니다.
echo    https://dashboard.render.com/settings#git 에서 GitHub 연결을 추가하고 ai-debate-app 저장소 접근을 허용한 뒤 다시 실행하세요.
echo  - 같은 이름의 서비스가 이미 있다면 --name 값을 바꿔서 실행하세요.
pause
exit /b 1
