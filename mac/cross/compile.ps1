param([Parameter(Mandatory)][string]$Zig)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Join-Path $PSScriptRoot '..\..')
$dest=(New-Item -ItemType Directory -Path 'build\mac' -Force).FullName
$env:ZIG_GLOBAL_CACHE_DIR=Join-Path $dest 'cache'
$env:ZIG_LOCAL_CACHE_DIR=Join-Path $dest 'local'
function Write-Imports($name,$lib,$classes,$extra) {
    $symbols=@($extra)
    foreach($class in $classes){
        $symbols+="'_OBJC_CLASS_"+'$_'+$class+"'"
        $symbols+="'_OBJC_METACLASS_"+'$_'+$class+"'"
    }
    @"
--- !tapi-tbd
tbd-version: 4
targets: [ arm64-macos, x86_64-macos ]
install-name: '$lib'
exports:
  - targets: [ arm64-macos, x86_64-macos ]
    symbols: [ $($symbols -join ', ') ]
...
"@ | Set-Content -Encoding ascii -LiteralPath "$dest\lib$name.tbd"
}
Write-Imports objc '/usr/lib/libobjc.A.dylib' @('NSObject') @('__objc_empty_cache','_objc_msgSend','_objc_msgSendSuper2','_objc_msgSend_stret','_objc_msgSendSuper2_stret','_objc_retain','_objc_retainAutoreleasedReturnValue','_objc_retainAutorelease','_objc_retainAutoreleaseReturnValue','_objc_autoreleaseReturnValue','_objc_autorelease','_objc_release','_objc_storeStrong','_objc_autoreleasePoolPush','_objc_autoreleasePoolPop','_objc_opt_new','_objc_alloc_init','_objc_alloc','_objc_claimAutoreleasedReturnValue','_objc_unsafeClaimAutoreleasedReturnValue','_objc_retainBlock','___objc_personality_v0','_objc_exception_rethrow','_objc_begin_catch','_objc_end_catch')
foreach($name in 'Foundation','AppKit','ServiceManagement'){
    $classes=switch($name){
        Foundation {'NSBundle','NSProcessInfo','NSTimer','NSString','NSArray'}
        AppKit {'NSApplication','NSWindow','NSPanel','NSScreen','NSEvent','NSImage','NSImageView','NSTextField','NSColor','NSFont','NSStatusBar','NSMenu','NSMenuItem','NSAlert'}
        ServiceManagement {'SMAppService'}
    }
    $version=if($name -eq 'ServiceManagement'){'A'}else{'C'}
    Write-Imports $name "/System/Library/Frameworks/$name.framework/Versions/$version/$name" $classes @()
}
Write-Imports CoreFoundation '/System/Library/Frameworks/CoreFoundation.framework/Versions/A/CoreFoundation' @() @('___CFConstantStringClassReference')
foreach($arch in 'aarch64','x86_64'){
    & $Zig cc -target "$arch-macos.13.0.0" -O2 -g0 -Wall -Wextra -fobjc-arc -DJOUI_CROSS mac/main.m "-Wl,-headerpad,0x400" "-L$dest" -lAppKit -lFoundation -lServiceManagement -lCoreFoundation -lobjc -o "$dest\$arch"
    if($LASTEXITCODE){throw "$arch compile failed"}
    Get-Item "$dest\$arch" | Select-Object Name,Length
}
