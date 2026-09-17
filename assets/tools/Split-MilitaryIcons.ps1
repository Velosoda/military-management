# Exact extraction from the supplied sheet; does not redraw or rescale icons.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$assetRoot = Split-Path $PSScriptRoot -Parent
$sourcePath = Join-Path $assetRoot 'source/Transparent-icons.png'
$outputPath = Join-Path $assetRoot 'icons/military/v1'
New-Item -ItemType Directory -Force $outputPath | Out-Null
# Rectangles exclude labels and dividers, using the transparent sheet's coordinates.
$regions = @'
category,name,left,top,right,bottom
personnel,soldier,50,145,135,266
personnel,officer,170,145,235,266
personnel,commander,280,145,350,266
personnel,medic,380,145,455,266
ranks,private,500,170,575,239
ranks,corporal,603,164,679,239
ranks,sergeant,712,150,789,239
ranks,lieutenant,848,154,896,239
ranks,captain,959,154,1038,239
ranks,major,1080,149,1183,244
ranks,colonel,1202,151,1349,243
ranks,general,1365,147,1494,243
infantry-equipment,m16-rifle,38,340,237,428
infantry-equipment,machine-gun,239,340,428,428
infantry-equipment,pistol,448,340,551,428
infantry-equipment,ammunition,587,338,669,430
infantry-equipment,grenade,712,338,788,430
armored-vehicles,main-battle-tank,835,337,1073,430
armored-vehicles,ifv-apc,1085,337,1273,430
armored-vehicles,light-vehicle,1305,337,1502,430
aircraft,fighter-jet,50,506,157,614
aircraft,attack-helicopter,170,502,353,615
aircraft,transport-aircraft,353,502,544,615
aircraft,utility-helicopter,552,510,755,612
naval,warship-destroyer,796,508,984,611
naval,aircraft-carrier,993,505,1269,611
naval,submarine,1275,508,1504,611
logistics,supply-crate,42,692,153,782
logistics,ammunition-crate,184,697,298,782
logistics,fuel,338,688,419,782
logistics,supply-truck,454,696,599,782
logistics,supplies-cargo,638,695,749,782
formations,squad,818,690,920,786
formations,platoon,949,690,1082,786
formations,company,1110,690,1300,786
formations,battalion,1323,690,1497,786
operations,observe,46,866,133,945
operations,move,146,875,226,943
operations,secure,241,868,311,943
operations,hold,329,868,395,943
operations,recon,422,873,508,943
operations,support,524,867,603,944
operations,medical,624,868,699,943
operations,fire-support,727,868,794,943
miscellaneous,communications,873,868,943,944
miscellaneous,location,997,867,1059,944
miscellaneous,objective,1100,867,1170,944
miscellaneous,intelligence,1198,867,1277,944
miscellaneous,maintenance,1304,867,1383,944
miscellaneous,settings,1408,867,1486,944
'@ | ConvertFrom-Csv
$sheet = [Drawing.Bitmap]::FromFile($sourcePath)
$padding = 8
$manifest = @()
$preview = New-Object Drawing.Bitmap 1440,1440
$graphics = [Drawing.Graphics]::FromImage($preview)
$graphics.Clear([Drawing.Color]::White)
$font = New-Object Drawing.Font 'Segoe UI',10
try {
    if ($sheet.Width -ne 1536 -or $sheet.Height -ne 1024) { throw 'Expected the original 1536x1024 sheet.' }
    $index = 0
    foreach ($region in $regions) {
        $left = [int]$region.left; $top = [int]$region.top
        $right = [int]$region.right; $bottom = [int]$region.bottom
        $minX = $right; $minY = $bottom; $maxX = -1; $maxY = -1
        for ($y = $top; $y -lt $bottom; $y++) {
            for ($x = $left; $x -lt $right; $x++) {
                if ($sheet.GetPixel($x,$y).A -eq 0) { continue }
                $minX = [Math]::Min($minX,$x); $minY = [Math]::Min($minY,$y)
                $maxX = [Math]::Max($maxX,$x); $maxY = [Math]::Max($maxY,$y)
            }
        }
        if ($maxX -lt 0) { throw "Empty icon: $($region.name)" }
        $width = $maxX - $minX + 1; $height = $maxY - $minY + 1
        $icon = New-Object Drawing.Bitmap ($width + 2*$padding),($height + 2*$padding),([Drawing.Imaging.PixelFormat]::Format32bppArgb)
        try {
            # Copy pixels directly, preserving alpha and interior white detail.
            for ($y = 0; $y -lt $height; $y++) {
                for ($x = 0; $x -lt $width; $x++) {
                    $icon.SetPixel($x+$padding,$y+$padding,$sheet.GetPixel($minX+$x,$minY+$y))
                }
            }
            $categoryPath = Join-Path $outputPath $region.category
            New-Item -ItemType Directory -Force $categoryPath | Out-Null
            $icon.Save((Join-Path $categoryPath "$($region.name).png"),[Drawing.Imaging.ImageFormat]::Png)
            $manifest += [ordered]@{
                id = "$($region.category)/$($region.name)"
                file = "$($region.category)/$($region.name).png"
                width = $icon.Width; height = $icon.Height
                sourceRegion = @($left,$top,$right,$bottom)
                sourceBounds = @($minX,$minY,($maxX+1),($maxY+1))
            }
            $tileX = ($index % 6)*240; $tileY = [Math]::Floor($index/6)*160
            # Only the preview shrinks wide icons. Delivered PNGs are never scaled.
            $scale = [Math]::Min([double]1,[Math]::Min([double]220/$icon.Width,[double]115/$icon.Height))
            $drawWidth = [int]($icon.Width*$scale); $drawHeight = [int]($icon.Height*$scale)
            $graphics.DrawImage($icon,($tileX+(240-$drawWidth)/2),($tileY+(120-$drawHeight)/2),$drawWidth,$drawHeight)
            $graphics.DrawString($region.name,$font,[Drawing.Brushes]::Black,($tileX+10),($tileY+122))
            $graphics.DrawRectangle([Drawing.Pens]::LightGray,$tileX,$tileY,239,159)
            $index++
        } finally { $icon.Dispose() }
    }
    $preview.Save((Join-Path $outputPath 'preview.png'),[Drawing.Imaging.ImageFormat]::Png)
    $catalog = [ordered]@{
        source = '../../../source/Transparent-icons.png'
        reference = '../../../source/white-bg-icons.png'
        sourceSize = @(1536,1024); padding = $padding; icons = $manifest
    }
    $catalog | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 (Join-Path $outputPath 'manifest.json')
    Write-Output "Exported $($manifest.Count) icons to $outputPath"
} finally {
    $font.Dispose(); $graphics.Dispose(); $preview.Dispose(); $sheet.Dispose()
}
