$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:8080/')
$listener.Start()
Write-Host 'Servidor TV + Voz Somospadel 1 activo en http://localhost:8080/tv.html (no cierres esta ventana)' -ForegroundColor Green

$mime = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.svg'  = 'image/svg+xml'
    '.mp3'  = 'audio/mpeg'
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

while ($listener.IsListening) {
    try {
        $ctx = $listener.GetContext()
        $path = $ctx.Request.Url.AbsolutePath

        if ($path -eq '/api/tts' -and $ctx.Request.HttpMethod -eq 'POST') {
            $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [Text.Encoding]::UTF8)
            $bodyJson = $reader.ReadToEnd()
            $payload = $bodyJson | ConvertFrom-Json
            $vid = if ($payload.voiceId) { $payload.voiceId } else { 'w2aoLOMSUpDt3YQislu1' }
            $apiKey = if ($payload.apiKey) { $payload.apiKey } else { 'sk_759dba07c1397f1e268adebedc7524a34374e2091633eb50' }
            $elBody = @{
                text = [string]$payload.text
                model_id = 'eleven_flash_v2_5'
                voice_settings = @{ stability = 0.42; similarity_boost = 0.82; style = 0.55; use_speaker_boost = $true }
            } | ConvertTo-Json -Compress
            $elBytes = [Text.Encoding]::UTF8.GetBytes($elBody)
            $res = Invoke-WebRequest -Uri "https://api.elevenlabs.io/v1/text-to-speech/$vid" -Method Post -Headers @{ 'xi-api-key' = $apiKey; 'Accept' = 'audio/mpeg' } -ContentType 'application/json; charset=utf-8' -Body $elBytes -UseBasicParsing
            $ms = New-Object System.IO.MemoryStream
            $res.RawContentStream.CopyTo($ms)
            $audioBytes = $ms.ToArray()
            Write-Host "[ElevenLabs OK] Voz Somospadel ($vid) -> $($audioBytes.Length) bytes" -ForegroundColor Cyan
            $ctx.Response.ContentType = 'audio/mpeg'
            $ctx.Response.ContentLength64 = $audioBytes.Length
            $ctx.Response.OutputStream.Write($audioBytes, 0, $audioBytes.Length)
            $ctx.Response.OutputStream.Close()
            continue
        }

        $rel = [Uri]::UnescapeDataString($path.TrimStart('/'))
        if (-not $rel) { $rel = 'tv.html' }
        $file = Join-Path $root $rel
        if (Test-Path $file -PathType Leaf) {
            $ext = [IO.Path]::GetExtension($file).ToLower()
            $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
            $bytes = [IO.File]::ReadAllBytes($file)
            $ctx.Response.ContentLength64 = $bytes.Length
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $ctx.Response.StatusCode = 404
        }
        $ctx.Response.OutputStream.Close()
    } catch {
        Write-Host "[Servidor ERR] $_" -ForegroundColor Red
        try {
            $ctx.Response.StatusCode = 500
            $ctx.Response.OutputStream.Close()
        } catch {}
    }
}
