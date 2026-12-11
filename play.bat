@echo off
rem Double-click to play Uplift Intern. Starts the local game server and opens the browser.
rem Keep the window open while playing; close it to stop.
cd /d "%~dp0"
title Uplift Intern
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY (
  where python >nul 2>nul && set "PY=python"
)
if not defined PY (
  echo Python 3 was not found on this computer. Please install it from https://www.python.org/ and try again.
  pause
  exit /b 1
)
%PY% tools\serve.py 8123 --open %*
if errorlevel 1 pause
