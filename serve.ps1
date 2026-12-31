# Runs the Terra page on this computer only, then opens it in your browser. Close this window to stop.
param([int]$Port = 8099, [switch]$NoBrowser)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'docs'))
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='application/javascript'; '.css'='text/css'; '.json'='application/json'; '.png'='image/png'; '.woff2'='font/woff2' }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
try { $l.Start() } catch { Write-Host "Could not start on port $Port. Try: serve.ps1 -Port 8123"; Read-Host 'Press Enter to close'; return }
Write-Host "Terra is running at http://localhost:$Port/  Close this window to stop it."
if (-not $NoBrowser) { Start-Process "http://localhost:$Port/" }
while ($l.IsListening) {
    $c = $l.GetContext()
    try {
        $rel = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
        if (-not $rel) { $rel = 'index.html' }
        $f = [IO.Path]::GetFullPath((Join-Path $root $rel))
        if ($f.StartsWith($root + [IO.Path]::DirectorySeparatorChar) -and [IO.File]::Exists($f)) {
            $t = $types[[IO.Path]::GetExtension($f).ToLower()]; if (-not $t) { $t = 'application/octet-stream' }
            $b = [IO.File]::ReadAllBytes($f); $c.Response.ContentType = $t; $c.Response.ContentLength64 = $b.Length
            $c.Response.OutputStream.Write($b, 0, $b.Length)
        } else { $c.Response.StatusCode = 404 }
    } catch { } finally { $c.Response.Close() }
}
