@echo off
chcp 65001 >nul
title ARCHIRIDION - ponte do chat (NAO FECHE durante a sessao)
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (py -3 ponte-chat.py) else (python ponte-chat.py)
if errorlevel 1 pause
