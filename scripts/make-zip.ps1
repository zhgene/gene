# 生成可直接上传到 Cloudflare Pages 的压缩包（Windows）
# 用法：在项目根目录执行
#   powershell -ExecutionPolicy Bypass -File scripts\make-zip.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$out = Join-Path $root "deploy"
New-Item -ItemType Directory -Force -Path $out | Out-Null

$items = @("index.html", "404.html", "favicon.svg", "robots.txt", "_headers", "_redirects", "assets", "data")
$paths = $items | ForEach-Object { Join-Path $root $_ }

$zip = Join-Path $out "cn-competition-nav.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }

Compress-Archive -Path $paths -DestinationPath $zip -CompressionLevel Optimal
Write-Host "已生成：$zip" -ForegroundColor Green
Write-Host "注意：zip 的根目录必须直接是 index.html，不要多套一层文件夹。" -ForegroundColor Yellow
