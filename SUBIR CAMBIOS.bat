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

if not defined HAS_CHANGES (
    echo No hay archivos modificados pendientes de commit.
    echo Comprobando si hay commits locales pendientes de subir...
    git push origin main
    if errorlevel 1 (
        echo.
        echo [ERROR] No se pudo hacer push. Revisa tu conexion o credenciales.
    ) else (
        echo.
        echo [OK] Todo esta actualizado en GitHub.
    )
    echo.
    pause
    exit /b 0
)

set /p "COMMIT_MSG=Mensaje del cambio (pulsa ENTER para mensaje automatico): "
if "%COMMIT_MSG%"=="" (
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

echo [3/3] Subiendo a GitHub (origin/main)...
git push origin main
if errorlevel 1 (
    echo.
    echo [ERROR] Fallo al subir a GitHub.
    echo Prueba a ejecutar "git pull --rebase origin main" si hubo cambios remotos.
    pause
    exit /b 1
)

echo.
echo ==================================================
echo   [OK] CAMBIOS SUBIDOS CON EXITO A GITHUB (main)
echo ==================================================
echo.
pause
