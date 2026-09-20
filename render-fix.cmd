@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

set "RENDER=%LOCALAPPDATA%\render-cli\render.exe"
set "SVC=ai-debate-app"

echo ============================================
echo  Render 서비스 빌드/실행 명령 교정
echo ============================================
echo.

if not exist "%RENDER%" goto :err_cli

"%RENDER%" whoami -o text >nul 2>&1
if errorlevel 1 (
  echo 로그인이 필요합니다. 브라우저가 열리면 승인해 주세요.
  "%RENDER%" login
  if errorlevel 1 goto :err_login
)

echo [1/3] 빌드 명령을 "npm run render-build" 로 설정합니다...
"%RENDER%" services update %SVC% --build-command "npm run render-build" --confirm -o text
if errorlevel 1 goto :err_update

echo.
echo [2/3] 실행 명령을 "npm start" 로 설정합니다...
"%RENDER%" services update %SVC% --start-command "npm start" --confirm -o text
if errorlevel 1 goto :err_update

echo.
echo [3/3] 캐시를 비우고 다시 배포합니다. (로그가 실시간으로 나옵니다)
echo.
"%RENDER%" deploys create %SVC% --clear-cache --wait --confirm -o text
if errorlevel 1 goto :err_deploy

echo.
echo ============================================
echo  배포 성공
echo ============================================
echo.
echo  주소 확인 : "%RENDER%" services -o text
echo.
pause
exit /b 0

:err_cli
echo [오류] Render CLI가 없습니다. 먼저 deploy.cmd 를 실행하세요.
pause
exit /b 1
:err_login
echo [오류] 로그인에 실패했습니다.
pause
exit /b 1
:err_update
echo.
echo [오류] 서비스 설정 변경에 실패했습니다.
echo  - 서비스 이름이 %SVC% 가 아니라면 이 파일의 SVC 값을 바꿔주세요.
echo  - 현재 서비스 목록: "%RENDER%" services -o text
pause
exit /b 1
:err_deploy
echo.
echo [오류] 배포에 실패했습니다. 위의 빌드 로그를 확인해 주세요.
pause
exit /b 1
