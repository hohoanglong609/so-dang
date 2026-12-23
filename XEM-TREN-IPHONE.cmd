@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo May chua co Node.js. Tai ban LTS tai https://nodejs.org, cai xong bam lai file nay.
  pause
  exit /b 1
)
node -e "const v=process.versions.node.split('.').map(Number);process.exit(v[0]*100+v[1]>=2212?0:1)"
if errorlevel 1 (
  echo Node.js tren may cu qua, can ban 22.12 tro len. Tai ban LTS tai https://nodejs.org, cai xong bam lai file nay.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Lan dau chay: dang cai thu vien, khoang mot phut...
  call npm ci
)
if errorlevel 1 (
  echo Cai thu vien bi loi. Chup man hinh nay gui cho Claude.
  pause
  exit /b 1
)
node scripts\xem-iphone.mjs
pause
