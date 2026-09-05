$ErrorActionPreference = 'Stop'
$failed = $false
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
if (Test-Path -LiteralPath $vswhere) {
    $installation = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if ($installation) { Write-Output "OK | Visual C++ tools | $installation" }
    else { Write-Output 'FAIL | Install Visual Studio Desktop development with C++ workload.'; $failed = $true }
} else { Write-Output 'FAIL | Install Visual Studio Build Tools with Desktop development with C++.'; $failed = $true }
$sdkRoot = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits/10/Lib'
$sdk = Get-ChildItem -LiteralPath $sdkRoot -Directory -ErrorAction SilentlyContinue | Where-Object {
    (Test-Path -LiteralPath (Join-Path $_.FullName 'um/x64/kernel32.lib')) -and
    (Test-Path -LiteralPath (Join-Path $_.FullName 'ucrt/x64/ucrt.lib'))
}
if ($sdk) { Write-Output 'OK | Windows SDK libraries' }
else { Write-Output 'FAIL | Install a Windows 10/11 SDK through Visual Studio Installer.'; $failed = $true }
$client = '{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
$webviewPaths = @(
    "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\$client",
    "HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients\$client",
    "HKCU:\Software\Microsoft\EdgeUpdate\Clients\$client"
)
$webview = $webviewPaths | ForEach-Object { Get-ItemProperty -LiteralPath $_ -ErrorAction SilentlyContinue } | Where-Object { $_.pv -and $_.pv -ne '0.0.0.0' }
if ($webview) { Write-Output 'OK | WebView2 runtime' }
else { Write-Output 'FAIL | Install Microsoft Edge WebView2 Evergreen Runtime.'; $failed = $true }
if ($failed) { exit 1 }
