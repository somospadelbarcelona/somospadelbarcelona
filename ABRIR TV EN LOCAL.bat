@echo off
title Servidor Local TV + Voz ElevenLabs - SomosPadel BCN
echo Iniciando servidor local con proxy de Voz Somospadel 1 en http://localhost:8080 ...
start "" "http://localhost:8080/tv.html"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tv-local-server.ps1"
pause
