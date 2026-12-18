$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
function Invoke-Compiler {
    & $csc /nologo /optimize+ /codepage:65001 @args
    if ($LASTEXITCODE) {throw 'Compilation failed'}
}
New-Item -ItemType Directory -Path assets,build,release -Force | Out-Null
Invoke-Compiler /out:build\Artwork.exe tools\Artwork.cs
& .\build\Artwork.exe
if ($LASTEXITCODE) {throw 'Artwork failed'}
$exe = 'release\攘夷猫猫观察日记.exe'
$res = Get-ChildItem assets\*.png | ForEach-Object {"/resource:assets\$($_.Name),$($_.Name)"}
$flags = '/win32manifest:src/app.manifest','/win32icon:assets/pair.ico'
Invoke-Compiler /target:winexe @flags "/out:$exe" @res src\*.cs
Copy-Item -LiteralPath $exe -Destination build\DiaryExe -Force
Push-Location build
try {
    & "$env:WINDIR\System32\makecab.exe" DiaryExe diary.cab | Out-Null
    if ($LASTEXITCODE) {throw 'Cabinet creation failed'}
} finally {Pop-Location}
Invoke-Compiler /out:build\MakeMsi.exe tools\MakeMsi.cs
& .\build\MakeMsi.exe
if ($LASTEXITCODE) {throw 'MSI failed'}
Invoke-Compiler /target:winexe @flags /out:release\Setup.exe "/resource:build\Diary.msi,Diary.msi" tools\Setup.cs
Invoke-Compiler @flags /out:build\Smoke.exe tests\Smoke.cs
Invoke-Compiler /win32manifest:src/app.manifest /out:build\Launch.exe tests\Launch.cs
Invoke-Compiler /out:build\BehaviorTests.exe src\Behavior.cs tests\BehaviorTests.cs
& .\build\BehaviorTests.exe
if ($LASTEXITCODE) {throw 'Behavior tests failed'}
Copy-Item -LiteralPath '使用说明.txt' -Destination release -Force
Compress-Archive -LiteralPath $exe,'使用说明.txt' -DestinationPath 'release\攘夷猫猫观察日记-免安装.zip' -Force
# A Windows-only rebuild must not overwrite a bundle that also contains the Mac app.
$guideDir = New-Item -ItemType Directory -Force -Path 'build\installer-guide'
$guide = Join-Path $guideDir.FullName '使用说明.txt'
Copy-Item -LiteralPath 'tools\安装版说明.txt' -Destination $guide -Force
$version = [Reflection.AssemblyName]::GetAssemblyName((Resolve-Path 'release\Setup.exe').Path).Version.ToString(3)
if ((Test-Path -LiteralPath 'build\mac\JouiCats.app\Contents\_CodeSignature\CodeResources') -and (Get-Command node.exe -ErrorAction SilentlyContinue)) {
    & node.exe mac/cross/check.cjs
    if ($LASTEXITCODE) {throw 'Mac bundle checks failed. Rebuild the Mac app before sharing.'}
    & node.exe mac/cross/archive.cjs
    if ($LASTEXITCODE) {throw 'Combined ZIP failed'}
    Copy-Item -LiteralPath 'build\mac\combined.zip' -Destination "release\攘夷猫猫观察日记-安装版-v$version.zip" -Force
} else {
    Compress-Archive -LiteralPath 'release\Setup.exe',$guide -DestinationPath "release\攘夷猫猫观察日记-Windows安装版-v$version.zip" -Force
}
Get-ChildItem release | Select-Object Name,Length
