# Asset-build utility; no changes to the application dependency graph.
param([string]$Python = '')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$repoRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
if (!$Python) { $Python = Join-Path $repoRoot '.cache/icon-vector-tools/Scripts/python.exe' }
$root = Join-Path $repoRoot 'assets/icons/military/v1'
$catalog = Get-Content -Raw (Join-Path $root 'manifest.json') | ConvertFrom-Json
$temporary = Join-Path $repoRoot '.cache/icon-vector-input'
New-Item -ItemType Directory -Force $temporary | Out-Null

function Get-TraceColor($pixel) {
    if ($pixel.A -lt 128) { return [Drawing.Color]::Transparent }
    if (($pixel.R+$pixel.G+$pixel.B) -ge 384) { return [Drawing.Color]::White }
    return [Drawing.Color]::Black
}

foreach ($entry in $catalog.icons) {
    $source = [Drawing.Bitmap]::FromFile((Join-Path $root $entry.file))
    $scaled = New-Object Drawing.Bitmap ($source.Width*4),($source.Height*4),([Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [Drawing.Graphics]::FromImage($scaled)
    try {
        # Enlarge before thresholding to retain subpixel edges and thin detail.
        $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::Half
        $graphics.CompositingMode = [Drawing.Drawing2D.CompositingMode]::SourceCopy
        $graphics.DrawImage($source,[Drawing.Rectangle]::new(0,0,$scaled.Width,$scaled.Height))
        for ($y=0; $y -lt $scaled.Height; $y++) {
            for ($x=0; $x -lt $scaled.Width; $x++) {
                $pixel = $scaled.GetPixel($x,$y)
                $color = Get-TraceColor $pixel
                $scaled.SetPixel($x,$y,$color)
            }
        }
        $name = $entry.id.Replace('/','--') + '.png'
        $scaled.Save((Join-Path $temporary $name),[Drawing.Imaging.ImageFormat]::Png)
    } finally { $graphics.Dispose(); $scaled.Dispose(); $source.Dispose() }
}
& $Python (Join-Path $PSScriptRoot 'trace_military_icons.py')
if ($LASTEXITCODE -ne 0) { throw 'Vector tracing failed.' }
