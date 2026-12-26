<# :
@echo off
title SOMOSPADEL BCN - DEPLOY PRO ENGINE
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = [System.IO.File]::ReadAllText('%~f0', [System.Text.Encoding]::UTF8); Invoke-Expression $s"
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if not "%EXIT_CODE%"=="0" echo [!] El proceso termino con avisos o errores ^(codigo %EXIT_CODE%^).
if not "%SOMOSPADEL_AUTO%"=="1" pause
exit /b %EXIT_CODE%
#>

# ==============================================================================
#  SOMOSPADEL BCN — DEPLOY PRO ENGINE (1-CLICK GITHUB + LIVE VERIFICATION)
# ==============================================================================

$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$AutoMode = ($env:SOMOSPADEL_AUTO -eq '1')

function Write-Banner {
    Clear-Host
    Write-Host ""
    Write-Host "  ================================================================" -ForegroundColor DarkGreen
    Write-Host "     SOMOSPADEL BARCELONA  |  MOTOR DE PUBLICACION PRO v5.0" -ForegroundColor Green
    Write-Host "  ================================================================" -ForegroundColor DarkGreen
    Write-Host "     Web Oficial : https://somospadelbarcelona.github.io/somospadelbarcelona/" -ForegroundColor Gray
    Write-Host "     Panel Admin : https://somospadelbarcelona.github.io/somospadelbarcelona/admin.html" -ForegroundColor Gray
    Write-Host "     Modo TV     : https://somospadelbarcelona.github.io/somospadelbarcelona/tv.html" -ForegroundColor Gray
    Write-Host "  ================================================================" -ForegroundColor DarkGreen
    Write-Host ""
}

function Write-Step($num, $total, $text) {
    Write-Host ("  [{0}/{1}] {2}" -f $num, $total, $text) -ForegroundColor Cyan
}

function Write-Ok($text) {
    Write-Host ("   [OK] {0}" -f $text) -ForegroundColor Green
}

function Write-Warn($text) {
    Write-Host ("   [!]  {0}" -f $text) -ForegroundColor Yellow
}

function Write-Err($text) {
    Write-Host ("   [X]  {0}" -f $text) -ForegroundColor Red
}

function Find-GitExecutable {
    # 1. Buscar en PATH estandar
    $cmd = Get-Command git.exe -ErrorAction SilentlyContinue
    if ($cmd -and (Test-Path $cmd.Source)) { return $cmd.Source }

    # 2. Rutas habituales de Git for Windows y Hermes
    $candidates = @(
        "$env:ProgramFiles\Git\cmd\git.exe",
        "$env:ProgramFiles\Git\bin\git.exe",
        "${env:ProgramFiles(x86)}\Git\cmd\git.exe",
        "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe",
        "$env:LOCALAPPDATA\hermes\git\cmd\git.exe"
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) { return $c }
    }

    # 3. Autodeteccion inteligente en GitHub Desktop (elige siempre la version mas reciente instalada)
    $ghDesktopDir = Join-Path $env:LOCALAPPDATA "GitHubDesktop"
    if (Test-Path $ghDesktopDir) {
        $apps = Get-ChildItem -Path $ghDesktopDir -Directory -Filter "app-*" -ErrorAction SilentlyContinue |
                Sort-Object { [version]($_.Name -replace '^app-', '') } -Descending
        foreach ($app in $apps) {
            $g = Join-Path $app.FullName "resources\app\git\cmd\git.exe"
            if (Test-Path $g) { return $g }
            $gMingw = Join-Path $app.FullName "resources\app\git\mingw64\bin\git.exe"
            if (Test-Path $gMingw) { return $gMingw }
        }
    }

    return $null
}

if (-not $AutoMode) { Write-Banner }

# ------------------------------------------------------------------------------
# PASO 1: AUTODETECCION DE GIT Y ENTORNO
# ------------------------------------------------------------------------------
Write-Step 1 6 "Detectando motor Git en este equipo..."
$GitExe = Find-GitExecutable

if (-not $GitExe) {
    Write-Err "No se encontro Git ni GitHub Desktop en este PC."
    Write-Host "       Instala GitHub Desktop o Git for Windows (https://git-scm.com) y vuelve a ejecutar." -ForegroundColor Yellow
    exit 1
}

# Inyectar carpetas auxiliares de Git (credential-manager, git-lfs, mingw64) en el PATH de esta sesion
$gitCmdDir = Split-Path -Parent $GitExe
$gitRootDir = Split-Path -Parent $gitCmdDir
$extraPaths = @(
    $gitCmdDir,
    (Join-Path $gitRootDir "mingw64\bin"),
    (Join-Path $gitRootDir "mingw64\libexec\git-core"),
    (Join-Path $gitRootDir "usr\bin")
) | Where-Object { Test-Path $_ }
$env:PATH = ($extraPaths -join ";") + ";" + $env:PATH

$gitVer = (& $GitExe --version) -join " "
Write-Ok "Git listo: $gitVer"
Write-Host "        Ruta: $GitExe" -ForegroundColor DarkGray

# Limpiar bloqueo colgado de OneDrive / cierres bruscos (.git/index.lock)
$lockFile = Join-Path (Get-Location) ".git\index.lock"
if (Test-Path $lockFile) {
    Write-Warn "Detectado archivo de bloqueo .git\index.lock antiguo. Limpiando automaticamente..."
    Remove-Item $lockFile -Force -ErrorAction SilentlyContinue
}

# ------------------------------------------------------------------------------
# PASO 2: AUTO-ACTUALIZACION DE CACHE (PWA + NAVEGADORES MOVILES)
# ------------------------------------------------------------------------------
Write-Step 2 6 "Verificando estado de archivos y preparando anti-cache movil..."

$rawStatus = & $GitExe status --porcelain
$hasWorkingChanges = ($null -ne $rawStatus -and ($rawStatus | Measure-Object).Count -gt 0)

if ($hasWorkingChanges) {
    $stamp = Get-Date -Format "yyyyMMddHHmm"

    # Actualizar automaticamente CACHE_NAME en sw.js para que todos los moviles descarguen al instante la nueva version
    if (Test-Path "sw.js") {
        $swContent = [System.IO.File]::ReadAllText((Resolve-Path "sw.js"), [System.Text.Encoding]::UTF8)
        $swUpdated = $swContent -replace "const CACHE_NAME = 'somospadel-[^']+';", "const CACHE_NAME = 'somospadel-v$stamp';"
        if ($swUpdated -ne $swContent) {
            [System.IO.File]::WriteAllText((Resolve-Path "sw.js"), $swUpdated, (New-Object System.Text.UTF8Encoding($false)))
            Write-Ok "Service Worker actualizado a cache 'somospadel-v$stamp' (fuerza refresco en moviles)."
        }
    }

    # Actualizar parametro ?v= de app.js y style.css en index.html, admin.html y tv.html
    foreach ($htmlFile in @("index.html", "admin.html", "tv.html")) {
        if (Test-Path $htmlFile) {
            $fullHtmlPath = Resolve-Path $htmlFile
            $htmlContent = [System.IO.File]::ReadAllText($fullHtmlPath, [System.Text.Encoding]::UTF8)
            $htmlUpdated = $htmlContent `
                -replace 'app\.js\?v=[0-9A-Za-z._-]+', "app.js?v=$stamp" `
                -replace 'style\.css\?v=[0-9A-Za-z._-]+', "style.css?v=$stamp" `
                -replace 'mascot-bot\.js\?v=[0-9A-Za-z._-]+', "mascot-bot.js?v=$stamp" `
                -replace 'stats-integration\.js\?v=[0-9A-Za-z._-]+', "stats-integration.js?v=$stamp" `
                -replace 'ai-predictor\.js\?v=[0-9A-Za-z._-]+', "ai-predictor.js?v=$stamp"
            if ($htmlUpdated -ne $htmlContent) {
                [System.IO.File]::WriteAllText($fullHtmlPath, $htmlUpdated, (New-Object System.Text.UTF8Encoding($false)))
            }
        }
    }

    Write-Host ""
    Write-Host "   Archivos listos para publicar:" -ForegroundColor White
    Write-Host "   --------------------------------------------------------" -ForegroundColor DarkGray
    $statusLines = & $GitExe status -s
    foreach ($line in $statusLines) {
        if ($line -match '^\?\?') {
            Write-Host ("     [NUEVO]      " + ($line -replace '^\?\?\s+', '')) -ForegroundColor Green
        } elseif ($line -match '^\s*D') {
            Write-Host ("     [ELIMINADO]  " + ($line -replace '^\s*D\s+', '')) -ForegroundColor Red
        } else {
            Write-Host ("     [MODIFICADO] " + ($line.Substring(3))) -ForegroundColor Yellow
        }
    }
    Write-Host "   --------------------------------------------------------" -ForegroundColor DarkGray
    Write-Host ""
} else {
    Write-Ok "No hay archivos locales sin guardar. Comprobando si quedan commits pendientes de subir..."
}

# ------------------------------------------------------------------------------
# PASO 3: EMPAQUETADO Y COMMIT SEGURO
# ------------------------------------------------------------------------------
Write-Step 3 6 "Guardando version local en Git..."

if ($hasWorkingChanges) {
    $defaultMsg = "Actualizacion torneo " + (Get-Date -Format "yyyy-MM-dd HH:mm")
    if ($AutoMode) {
        $commitMsg = if ($env:SOMOSPADEL_MSG) { $env:SOMOSPADEL_MSG } else { $defaultMsg }
    } else {
        $inputMsg = Read-Host "   Mensaje del cambio (pulsa ENTER para '$defaultMsg')"
        $commitMsg = if ([string]::IsNullOrWhiteSpace($inputMsg)) { $defaultMsg } else { $inputMsg.Trim() }
    }

    & $GitExe add -A
    if ($LASTEXITCODE -ne 0) {
        Write-Err "Error al preparar los archivos (git add). Verifica que Excel no tenga bloqueado algun archivo."
        exit 1
    }

    & $GitExe commit -m $commitMsg | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Warn "No se creo un nuevo commit (posiblemente sin diferencias efectivas)."
    } else {
        Write-Ok "Commit creado: `"$commitMsg`""
    }
} else {
    Write-Ok "Repositorio local limpio."
}

# ------------------------------------------------------------------------------
# PASO 4: SINCRONIZACION CON GITHUB (FETCH + AUTO-REBASE SI HUBO CAMBIOS EN NUBE)
# ------------------------------------------------------------------------------
Write-Step 4 6 "Sincronizando con GitHub (somospadelbarcelona/main)..."

& $GitExe fetch origin main 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    $counts = (& $GitExe rev-list --left-right --count HEAD...origin/main 2>$null) -split '\s+'
    if ($counts.Length -ge 2) {
        $ahead = [int]$counts[0]
        $behind = [int]$counts[1]
        if ($behind -gt 0) {
            Write-Warn "GitHub tiene $behind cambio(s) nuevo(s). Integrando automaticamente con rebase..."
            & $GitExe pull --rebase --autostash origin main
            if ($LASTEXITCODE -ne 0) {
                Write-Err "Conflicto al fusionar cambios remotos. Revisa GitHub Desktop."
                exit 1
            }
            Write-Ok "Cambios remotos integrados sin conflictos."
        } else {
            Write-Ok "Rama al dia ($ahead commit(s) listos para subir)."
        }
    }
} else {
    Write-Warn "No se pudo consultar 'fetch' previo; intentando subida directa..."
}

# ------------------------------------------------------------------------------
# PASO 5: SUBIDA A GITHUB CON REINTENTOS AUTOMATICOS
# ------------------------------------------------------------------------------
Write-Step 5 6 "Subiendo cambios a GitHub Pages..."

$pushed = $false
for ($attempt = 1; $attempt -le 3; $attempt++) {
    & $GitExe push origin main
    if ($LASTEXITCODE -eq 0) {
        $pushed = $true
        break
    }
    if ($attempt -lt 3) {
        Write-Warn "Intento $attempt/3 fallido (microcorte de red). Reintentando en 3 segundos..."
        Start-Sleep -Seconds 3
    }
}

if (-not $pushed) {
    Write-Err "No se pudo subir a GitHub tras 3 intentos. Revisa tu conexion Wi-Fi/Internet."
    Write-Host "       (Tus cambios YA estan guardados en tu PC; vuelve a abrir este archivo cuando tengas red)." -ForegroundColor Yellow
    exit 1
}

$localHead = (& $GitExe rev-parse --short HEAD).Trim()
Write-Ok "Subida completada con exito a GitHub (commit $localHead)."

# ------------------------------------------------------------------------------
# PASO 6: VERIFICACION EN VIVO DE GITHUB PAGES + ACCIONES RAPIDAS
# ------------------------------------------------------------------------------
Write-Step 6 6 "Comprobando publicacion en directo en GitHub Pages..."

$appVersionMatch = ""
if (Test-Path "app.js") {
    $m = Select-String -Path "app.js" -Pattern 'const APP_VERSION\s*=\s*"([^"]+)"' | Select-Object -First 1
    if ($m) { $appVersionMatch = $m.Matches[0].Groups[1].Value }
}

$liveUrl = "https://somospadelbarcelona.github.io/somospadelbarcelona/app.js?ts=" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
try {
    $resp = Invoke-WebRequest -Uri $liveUrl -UseBasicParsing -TimeoutSec 8 -Headers @{ "Cache-Control" = "no-cache" }
    if ($appVersionMatch -and $resp.Content.Contains($appVersionMatch)) {
        Write-Ok "GitHub Pages YA esta sirviendo la version $appVersionMatch en directo."
    } else {
        Write-Ok "GitHub Pages esta compilando el despliegue (tarda unos 30-60 segundos en propagarse por CDN)."
    }
} catch {
    Write-Warn "No se pudo verificar por HTTP en este instante, pero el push en GitHub ya es oficial."
}

Write-Host ""
Write-Host "  ================================================================" -ForegroundColor Green
Write-Host "   [OK] PUBLICACION COMPLETADA - TORNEO ACTUALIZADO EN GITHUB" -ForegroundColor Green
Write-Host "  ================================================================" -ForegroundColor Green
Write-Host "   IMPORTANTE: Si has cambiado jugadores o cuadros de una nueva" -ForegroundColor Yellow
Write-Host "   edicion, abre el Panel Admin y entra con tu clave para que" -ForegroundColor Yellow
Write-Host "   Firebase sincronice los nuevos partidos en todos los moviles." -ForegroundColor Yellow
Write-Host "  ================================================================" -ForegroundColor Green
Write-Host ""

if (-not $AutoMode) {
    $openChoice = Read-Host "   Pulsa [A] para abrir Admin + Web, [W] solo Web, o [ENTER] para salir"
    if ($openChoice -match '^[Aa]$') {
        Start-Process "https://somospadelbarcelona.github.io/somospadelbarcelona/admin.html"
        Start-Process "https://somospadelbarcelona.github.io/somospadelbarcelona/"
    } elseif ($openChoice -match '^[Ww]$') {
        Start-Process "https://somospadelbarcelona.github.io/somospadelbarcelona/"
    }
}
exit 0

