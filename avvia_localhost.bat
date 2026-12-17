@echo off
cd /d "%~dp0"
where py >nul 2>nul && (py avvia_localhost.py & goto fine)
where python >nul 2>nul && (python avvia_localhost.py & goto fine)
echo Python non trovato. Installalo da https://www.python.org/downloads/ (spunta "Add Python to PATH").
:fine
pause
