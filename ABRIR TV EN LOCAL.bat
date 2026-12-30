@echo off
title Servidor Local TV + Voz Neuronal HD (Piper IA) - SomosPadel BCN
echo Cerrando servidores anteriores en el puerto 8080...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
echo Iniciando servidor local TV con Voces IA Local HD en http://localhost:8080 ...
python "%~dp0tv-local-server.py"
pause
