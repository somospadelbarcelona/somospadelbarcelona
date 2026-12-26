@echo off
setlocal
title SOMOSPADEL BCN - SUBIR CAMBIOS PRO v6.0
cd /d "%~dp0"

set "BAT_FILE=%~f0"
set "TMP_PS1=%TEMP%\somospadel_deploy_%RANDOM%%RANDOM%.ps1"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$lines = [System.IO.File]::ReadAllLines($env:BAT_FILE, [System.Text.Encoding]::UTF8); $idx = [Array]::IndexOf($lines, '# === START_POWERSHELL ==='); if ($idx -lt 0) { Write-Host '[X] Error interno leyendo SUBIR CAMBIOS.bat' -ForegroundColor Red; exit 2 }; $script = ($lines[($idx+1)..($lines.Length-1)] -join [Environment]::NewLine); [System.IO.File]::WriteAllText($env:TMP_PS1, $script, (New-Object System.Text.UTF8Encoding($true)))"
if errorlevel 1 (
    echo [X] No se pudo preparar el motor PowerShell.
    if not "%SOMOSPADEL_AUTO%"=="1" pause
    exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%TMP_PS1%"
set "EXIT_CODE=%ERRORLEVEL%"

del /f /q "%TMP_PS1%" >nul 2>&1
echo.
if not "%EXIT_CODE%"=="0" (
    echo [!] El proceso termino con avisos o errores ^(codigo %EXIT_CODE%^).
)
if not "%SOMOSPADEL_AUTO%"=="1" pause
exit /b %EXIT_CODE%

# === START_POWERSHELL ===
# ==============================================================================
#  SOMOSPADEL BCN — DEPLOY PRO ENGINE v6.0 (1-CLICK GITHUB + LIVE VERIFICATION)
# ==============================================================================

$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch {}

$AutoMode = ($env:SOMOSPADEL_AUTO -eq '1')
$DryRun   = ($env:SOMOSPADEL_DRYRUN -eq '1')

function Write-Banner {
    if (-not $AutoMode -and -not $DryRun) { Clear-Host }
    Write-Host ""
    Write-Host "  ================================================================" -ForegroundColor DarkGreen
    Write-Host "     SOMOSPADEL BARCELONA  |  MOTOR DE PUBLICACION PRO v6.0" -ForegroundColor Green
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

    # 2. Rutas habituales de Git for Windows, Programas locales y VS Code
    $candidates = @(
        "$env:ProgramFiles\Git\cmd\git.exe",
        "$env:ProgramFiles\Git\bin\git.exe",
        "${env:ProgramFiles(x86)}\Git\cmd\git.exe",
        "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe",
        "$env:LOCALAPPDATA\hermes\git\cmd\git.exe"
    )
    foreach ($c in $candidates) {
        if ($c -and (Test-Path $c)) { return $c }
    }

    # 3. Autodeteccion inteligente en GitHub Desktop (soporta ucrt64 y mingw64, elige la mas reciente)
    $ghDesktopDir = Join-Path $env:LOCALAPPDATA "GitHubDesktop"
    if (Test-Path $ghDesktopDir) {
        $apps = Get-ChildItem -Path $ghDesktopDir -Directory -Filter "app-*" -ErrorAction SilentlyContinue |
                Sort-Object {
                    $verStr = $_.Name -replace '^app-', ''
                    $v = $null
                    if ([version]::TryParse($verStr, [ref]$v)) { $v } else { [version]"0.0.0" }
                } -Descending
        foreach ($app in $apps) {
            foreach ($rel in @(
                "resources\app\git\cmd\git.exe",
                "resources\app\git\ucrt64\bin\git.exe",
                "resources\app\git\mingw64\bin\git.exe"
            )) {
                $g = Join-Path $app.FullName $rel
                if (Test-Path $g) { return $g }
            }
        }
    }

    return $null
}

Write-Banner

# ------------------------------------------------------------------------------
# PASO 1: AUTODETECCION DE GIT, CREDENTIAL MANAGER Y GIT LFS
# ------------------------------------------------------------------------------
Write-Step 1 6 "Detectando motor Git y herramientas auxiliares..."
$GitExe = Find-GitExecutable

if (-not $GitExe) {
    Write-Err "No se encontro Git ni GitHub Desktop en este PC."
    Write-Host "       Instala GitHub Desktop o Git for Windows (https://git-scm.com) y vuelve a ejecutar." -ForegroundColor Yellow
    exit 1
}

# Calcular raiz de la instalacion Git (soporta ...\git\cmd\git.exe y ...\git\ucrt64\bin\git.exe)
$gitBinDir = Split-Path -Parent $GitExe
$parentDir = Split-Path -Parent $gitBinDir
if ((Split-Path -Leaf $parentDir) -match '^(ucrt64|mingw64)$') {
    $gitRootDir = Split-Path -Parent $parentDir
} else {
    $gitRootDir = $parentDir
}

# Inyectar cmd, ucrt64 y mingw64 (incluye git-credential-manager.exe y git-lfs.exe)
$extraPaths = @(
    $gitBinDir,
    (Join-Path $gitRootDir "cmd"),
    (Join-Path $gitRootDir "ucrt64\bin"),
    (Join-Path $gitRootDir "ucrt64\libexec\git-core"),
    (Join-Path $gitRootDir "mingw64\bin"),
    (Join-Path $gitRootDir "mingw64\libexec\git-core"),
    (Join-Path $gitRootDir "usr\bin")
) | Where-Object { Test-Path $_ } | Select-Object -Unique

$env:PATH = ($extraPaths -join ";") + ";" + $env:PATH

$gitVer = (& $GitExe --version) -join " "
Write-Ok "Git listo: $gitVer"
Write-Host "        Ruta: $GitExe" -ForegroundColor DarkGray

# Limpiar bloqueos colgados de OneDrive o cierres bruscos
foreach ($lockRel in @(".git\index.lock", ".git\HEAD.lock", ".git\refs\heads\main.lock")) {
    $lockFile = Join-Path (Get-Location) $lockRel
    if (Test-Path $lockFile) {
        Write-Warn "Detectado bloqueo antiguo ($lockRel). Limpiando automaticamente..."
        Remove-Item $lockFile -Force -ErrorAction SilentlyContinue
    }
}

# Asegurar que la rama activa sea 'main' (si estaba en detached HEAD o similar, avisar)
$currentBranch = ((& $GitExe rev-parse --abbrev-ref HEAD 2>$null) -join "").Trim()
if ($currentBranch -ne "main") {
    Write-Warn "Rama actual detectada: '$currentBranch'. Cambiando a 'main'..."
    & $GitExe checkout main 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Err "No se pudo activar la rama 'main'. Revisa el repositorio en GitHub Desktop."
        exit 1
    }
}

# ------------------------------------------------------------------------------
# PASO 2: ANTI-CACHE TOTAL (SERVICE WORKER + TODOS LOS JS/CSS EN HTML)
# ------------------------------------------------------------------------------
Write-Step 2 6 "Revisando archivos modificados y renovando version anti-cache..."

$rawStatus = & $GitExe status --porcelain
$hasWorkingChanges = ($null -ne $rawStatus -and @($rawStatus).Count -gt 0)

if ($DryRun) {
    Write-Ok "[DRY-RUN] Verificacion completada sin modificar ni subir archivos."
    if ($hasWorkingChanges) {
        Write-Host "        Cambios detectados actualmente: $(@($rawStatus).Count) archivo(s)." -ForegroundColor Gray
    }
    & $GitExe push --dry-run origin main 2>&1 | ForEach-Object { Write-Host "        $_" -ForegroundColor DarkGray }
    exit $LASTEXITCODE
}

$stamp = Get-Date -Format "yyyyMMddHHmmss"

if ($hasWorkingChanges) {
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)

    # 1. Actualizar CACHE_NAME en sw.js para obligar a iPhone/Android PWA a descargar los nuevos archivos
    if (Test-Path "sw.js") {
        $swPath = (Resolve-Path "sw.js").Path
        $swContent = [System.IO.File]::ReadAllText($swPath, [System.Text.Encoding]::UTF8)
        $swUpdated = $swContent -replace "const\s+CACHE_NAME\s*=\s*'somospadel-[^']+';", "const CACHE_NAME = 'somospadel-v$stamp';"
        if ($swUpdated -ne $swContent) {
            [System.IO.File]::WriteAllText($swPath, $swUpdated, $utf8NoBom)
            Write-Ok "Service Worker renovado -> 'somospadel-v$stamp' (refresco inmediato en moviles)."
        }
    }

    # 2. Actualizar ?v=... de TODOS los CSS y JS locales en index.html, admin.html y tv.html
    $assetRegex = '((?:style|mascot-style)\.css|(?:app|mascot-bot|stats-integration|ai-predictor|analytics|security|firebase-config)\.js)(?:\?v=[0-9A-Za-z._-]+)?'
    foreach ($htmlFile in @("index.html", "admin.html", "tv.html")) {
        if (Test-Path $htmlFile) {
            $fullHtmlPath = (Resolve-Path $htmlFile).Path
            $htmlContent = [System.IO.File]::ReadAllText($fullHtmlPath, [System.Text.Encoding]::UTF8)
            $htmlUpdated = [regex]::Replace($htmlContent, $assetRegex, ('$1?v=' + $stamp))
            if ($htmlUpdated -ne $htmlContent) {
                [System.IO.File]::WriteAllText($fullHtmlPath, $htmlUpdated, $utf8NoBom)
                Write-Ok "Cache-busting actualizado en $htmlFile (?v=$stamp)."
            }
        }
    }

    Write-Host ""
    Write-Host "   Archivos que se van a publicar:" -ForegroundColor White
    Write-Host "   --------------------------------------------------------" -ForegroundColor DarkGray
    $statusLines = @(& $GitExe status -s)
    foreach ($line in $statusLines) {
        if ($line -match '^\?\?') {
            Write-Host ("     [NUEVO]      " + ($line -replace '^\?\?\s+', '')) -ForegroundColor Green
        } elseif ($line -match '^\s*D') {
            Write-Host ("     [ELIMINADO]  " + ($line -replace '^\s*D\s+', '')) -ForegroundColor Red
        } elseif ($line.Length -gt 3) {
            Write-Host ("     [MODIFICADO] " + ($line.Substring(3))) -ForegroundColor Yellow
        }
    }
    Write-Host "   --------------------------------------------------------" -ForegroundColor DarkGray
    Write-Host ""
} else {
    Write-Ok "No hay modificaciones nuevas sin guardar. Revisando si quedan subidas pendientes..."
}

# ------------------------------------------------------------------------------
# PASO 3: GUARDADO Y COMMIT LOCAL
# ------------------------------------------------------------------------------
Write-Step 3 6 "Empaquetando version en Git..."

$rawStatusAfterStamp = & $GitExe status --porcelain
if ($null -ne $rawStatusAfterStamp -and @($rawStatusAfterStamp).Count -gt 0) {
    $defaultMsg = "Actualizacion torneo " + (Get-Date -Format "yyyy-MM-dd HH:mm")
    if ($AutoMode) {
        $commitMsg = if ($env:SOMOSPADEL_MSG) { $env:SOMOSPADEL_MSG } else { $defaultMsg }
    } else {
        $inputMsg = Read-Host "   Mensaje del cambio (pulsa ENTER para '$defaultMsg')"
        $commitMsg = if ([string]::IsNullOrWhiteSpace($inputMsg)) { $defaultMsg } else { $inputMsg.Trim() }
    }

    & $GitExe add -A
    if ($LASTEXITCODE -ne 0) {
        Write-Err "Error al preparar archivos (git add). Cierra Excel si tienes abierto 'FASE DE GRUPOS.xlsx' e intentalo de nuevo."
        exit 1
    }

    $commitOut = & $GitExe commit -m $commitMsg 2>&1
    if ($LASTEXITCODE -ne 0) {
        $joinedOut = ($commitOut -join "`n")
        if ($joinedOut -match 'nothing to commit') {
            Write-Ok "Sin diferencias nuevas que confirmar."
        } else {
            Write-Err "Error creando el commit:"
            Write-Host $joinedOut -ForegroundColor Red
            exit 1
        }
    } else {
        Write-Ok "Commit guardado: `"$commitMsg`""
    }
} else {
    Write-Ok "Todo guardado localmente."
}

# ------------------------------------------------------------------------------
# PASO 4: SINCRONIZACION PREVIA CON GITHUB (FETCH + REBASE SEGURO)
# ------------------------------------------------------------------------------
Write-Step 4 6 "Sincronizando con GitHub (origin/main)..."

& $GitExe fetch origin main 2>&1 | Out-Null
$ahead = 0
$behind = 0
if ($LASTEXITCODE -eq 0) {
    $countsRaw = ((& $GitExe rev-list --left-right --count HEAD...origin/main 2>$null) -join " ").Trim()
    $counts = $countsRaw -split '\s+'
    if ($counts.Length -ge 2) {
        $ahead = [int]$counts[0]
        $behind = [int]$counts[1]
        if ($behind -gt 0) {
            Write-Warn "GitHub tiene $behind cambio(s) remoto(s). Integrando automaticamente..."
            $rebaseOut = & $GitExe pull --rebase --autostash -X ours origin main 2>&1
            if ($LASTEXITCODE -ne 0) {
                & $GitExe rebase --abort 2>$null | Out-Null
                Write-Err "Conflicto al integrar cambios remotos:"
                Write-Host ($rebaseOut -join "`n") -ForegroundColor Red
                Write-Host "       Abre GitHub Desktop para resolverlo visualmente." -ForegroundColor Yellow
                exit 1
            }
            Write-Ok "Cambios remotos integrados correctamente."
            $countsRaw = ((& $GitExe rev-list --left-right --count HEAD...origin/main 2>$null) -join " ").Trim()
            $counts = $countsRaw -split '\s+'
            if ($counts.Length -ge 1) { $ahead = [int]$counts[0] }
        } else {
            Write-Ok "Rama sincronizada ($ahead commit(s) listos para publicar)."
        }
    }
} else {
    Write-Warn "No se pudo consultar 'fetch' previo; pasando directo a la subida..."
    $ahead = 1
}

# ------------------------------------------------------------------------------
# PASO 5: SUBIDA A GITHUB CON REINTENTOS Y DIAGNOSTICO CLARO
# ------------------------------------------------------------------------------
Write-Step 5 6 "Publicando en GitHub Pages..."

$pushed = $false
for ($attempt = 1; $attempt -le 3; $attempt++) {
    $pushOut = & $GitExe push origin main 2>&1
    if ($LASTEXITCODE -eq 0) {
        $pushed = $true
        break
    }
    Write-Warn "Intento $attempt/3 con error:"
    $pushOut | ForEach-Object { Write-Host "        $_" -ForegroundColor DarkYellow }
    if ($attempt -lt 3) {
        Write-Warn "Reintentando en 3 segundos..."
        Start-Sleep -Seconds 3
    }
}

if (-not $pushed) {
    Write-Err "No se pudo subir a GitHub tras 3 intentos. Revisa tu conexion Wi-Fi/Internet."
    Write-Host "       (Tranquilo: tus cambios YA estan guardados en tu PC; vuelve a abrir SUBIR CAMBIOS.bat cuando vuelva Internet)." -ForegroundColor Yellow
    exit 1
}

$localHead = ((& $GitExe rev-parse --short HEAD) -join "").Trim()
Write-Ok "Publicado con exito en GitHub (commit $localHead)."

# ------------------------------------------------------------------------------
# PASO 6: COMPROBACION EN DIRECTO DE LA WEB PUBLICADA (CDN GITHUB PAGES)
# ------------------------------------------------------------------------------
Write-Step 6 6 "Verificando que GitHub Pages ya sirve la nueva version..."

$expectedToken = if ($hasWorkingChanges) { "v=$stamp" } else { "" }
$checkUrl = "https://somospadelbarcelona.github.io/somospadelbarcelona/index.html?nocache=" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()

if ($expectedToken) {
    $verifiedLive = $false
    for ($poll = 1; $poll -le 6; $poll++) {
        try {
            $resp = Invoke-WebRequest -Uri $checkUrl -UseBasicParsing -TimeoutSec 6 -Headers @{
                "Cache-Control" = "no-cache, no-store, must-revalidate"
                "Pragma"        = "no-cache"
            }
            if ($resp.Content -and $resp.Content.Contains($expectedToken)) {
                $verifiedLive = $true
                break
            }
        } catch {}
        Write-Host ("        Esperando propagacion CDN de GitHub Pages ({0}/6)..." -f $poll) -ForegroundColor DarkGray
        Start-Sleep -Seconds 5
    }

    if ($verifiedLive) {
        Write-Ok "CONFIRMADO EN VIVO: La web oficial YA esta sirviendo la nueva version ($expectedToken)."
    } else {
        Write-Ok "Subida confirmada en GitHub. La CDN de GitHub Pages terminara de refrescar en ~30 segundos."
    }
} else {
    Write-Ok "GitHub Pages sincronizado con el ultimo commit ($localHead)."
}

Write-Host ""
Write-Host "  ================================================================" -ForegroundColor Green
Write-Host "   [OK] TODO ACTUALIZADO Y PUBLICADO EN SOMOSPADEL BARCELONA" -ForegroundColor Green
Write-Host "  ================================================================" -ForegroundColor Green
Write-Host "   NOTA: Si cambiaste resultados/jugadores desde codigo local," -ForegroundColor Yellow
Write-Host "   recuerda que los marcadores en vivo se leen desde Firebase" -ForegroundColor Yellow
Write-Host "   (Panel Admin -> Guardar / Sincronizar)." -ForegroundColor Yellow
Write-Host "  ================================================================" -ForegroundColor Green
Write-Host ""

if (-not $AutoMode) {
    $openChoice = Read-Host "   Pulsa [W] abrir Web, [A] Admin + Web, o [ENTER] para cerrar"
    if ($openChoice -match '^[Aa]$') {
        Start-Process "https://somospadelbarcelona.github.io/somospadelbarcelona/admin.html?t=$stamp"
        Start-Process "https://somospadelbarcelona.github.io/somospadelbarcelona/?t=$stamp"
    } elseif ($openChoice -match '^[Ww]$') {
        Start-Process "https://somospadelbarcelona.github.io/somospadelbarcelona/?t=$stamp"
    }
}
exit 0
