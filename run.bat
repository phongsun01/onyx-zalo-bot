@echo off
TITLE Onyx Zalo Bot - Active
cd /d "%~dp0"

:loop
echo 🚀 Onyx Zalo Bot dang hoat dong...
echo =====================================
call npm start
echo =====================================
echo ⚠️ Bot vua bi tat hoac mat ket noi! Tu dong khoi dong lai sau 5 giay...
timeout /t 5
goto loop
