$port = 8080
$url = "http://127.0.0.1:$port/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)

try {
    $listener.Start()
    Write-Host "--------------------------------------------" -ForegroundColor Cyan
    Write-Host "  THE HORIZON - LOCAL WEB SERVER STARTED  " -ForegroundColor Green
    Write-Host "--------------------------------------------" -ForegroundColor Cyan
    Write-Host "Local Host Link: $url" -ForegroundColor Yellow
    Write-Host "Press Ctrl+C in terminal to stop server." -ForegroundColor DarkGray
    Write-Host "--------------------------------------------" -ForegroundColor Cyan

    # Launch browser automatically
    Start-Process $url

    while ($listener.IsListening) {
        try {
            $context = $listener.GetContext()
            $request = $context.Request
            $response = $context.Response

            $localPath = $request.Url.LocalPath
            if ($localPath -eq "/") {
                $localPath = "/index.html"
            }

            # URL decode to handle spaces/special characters
            $localPath = [System.Uri]::UnescapeDataString($localPath)
            
            # Build local file path
            $filePath = Join-Path (Get-Location) $localPath

            if (Test-Path $filePath -PathType Leaf) {
                $bytes = [System.IO.File]::ReadAllBytes($filePath)
                $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
                
                $contentType = "application/octet-stream"
                switch ($ext) {
                    ".html" { $contentType = "text/html; charset=utf-8" }
                    ".htm"  { $contentType = "text/html; charset=utf-8" }
                    ".css"  { $contentType = "text/css" }
                    ".js"   { $contentType = "application/javascript" }
                    ".json" { $contentType = "application/json" }
                    ".jpg"  { $contentType = "image/jpeg" }
                    ".jpeg" { $contentType = "image/jpeg" }
                    ".png"  { $contentType = "image/png" }
                    ".gif"  { $contentType = "image/gif" }
                    ".svg"  { $contentType = "image/svg+xml" }
                    ".ico"  { $contentType = "image/x-icon" }
                }

                $response.ContentType = $contentType
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $response.StatusCode = 404
                $errorMessage = "404 Not Found: $localPath"
                $errBytes = [System.Text.Encoding]::UTF8.GetBytes($errorMessage)
                $response.ContentType = "text/plain"
                $response.ContentLength64 = $errBytes.Length
                $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
            }
            $response.Close()
        }
        catch {
            Write-Host "Error processing connection/request: $_" -ForegroundColor Yellow
            if ($null -ne $response) {
                try { $response.Close() } catch {}
            }
        }
    }
}
catch {
    Write-Host "Error starting web server: $_" -ForegroundColor Red
}
finally {
    $listener.Stop()
}
