@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
title SUBIR CAMBIOS - SOMOSPADEL BCN

cd /d "%~dp0"

echo ==================================================
echo      SOMOSPADEL BCN - SUBIR CAMBIOS A GITHUB
echo ==================================================
echo.

where git >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Git no esta instalado o no esta en el PATH.
    pause
    exit /b 1
)

echo Estado actual de los archivos:
echo --------------------------------------------------
git status -s
echo --------------------------------------------------
echo.

set "HAS_CHANGES="
for /f "delims=" %%i in ('git status --porcelain') do set "HAS_CHANGES=1"

if defined HAS_CHANGES (
    set /p "COMMIT_MSG=Mensaje del cambio (pulsa ENTER para mensaje automatico): "
    if "!COMMIT_MSG!"=="" (
        for /f "tokens=1-3 delims=/ " %%a in ('date /t') do set "FECHA=%%c-%%b-%%a"
        for /f "tokens=1-2 delims=: " %%a in ('time /t') do set "HORA=%%a:%%b"
        set "COMMIT_MSG=Actualizacion torneo !FECHA! !HORA!"
    )

    echo.
    echo [1/3] Preparando todos los cambios...
    git add -A
    if errorlevel 1 (
        echo [ERROR] Fallo en git add.
        pause
        exit /b 1
    )

    echo [2/3] Creando commit: "!COMMIT_MSG!"
    git commit -m "!COMMIT_MSG!"
    if errorlevel 1 (
        echo [ERROR] Fallo en git commit.
        pause
        exit /b 1
    )
) else (
    echo No hay archivos nuevos modificados. Subiendo commits pendientes...
)

echo.
echo [3/3] Subiendo a GitHub (origin/main)...
set "RETRY=0"

:PUSH_LOOP
set /a RETRY+=1
git push origin main
if not errorlevel 1 goto PUSH_OK

if !RETRY! LSS 3 (
    echo [AVISO] Microcorte de red/DNS. Reintentando (!RETRY!/3) en 3 segundos...
    timeout /t 3 /nobreak >nul
    goto PUSH_LOOP
)

echo.
echo [ERROR] No se pudo subir a GitHub tras 3 intentos.
echo Revisa tu conexion a Internet (Wi-Fi/red) y vuelve a ejecutar este archivo.
echo (Tus cambios ya estan guardados en tu PC, no se ha perdido nada.)
echo.
pause
exit /b 1

:PUSH_OK
echo.
echo ==================================================
echo   [OK] CAMBIOS SUBIDOS CON EXITO A GITHUB (main)
echo ==================================================
echo.
pause
