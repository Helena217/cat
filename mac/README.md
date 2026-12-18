# Mac 试用版 · macOS 13 起

最终用户直接使用合包中的「Mac版」目录。把原始 ZIP 交给 Mac 测试者，用 Finder 解压后按「试用说明.txt」操作。系统界面、不同 Dock 方向、菜单栏、桌面空间、登录项授权和首次运行提示仍需在 Mac 上实际观察。本地签名用于试用，苹果公证和 Developer ID 签名尚未完成。

## 在 Mac 上原生编译

开发者需要包含 macOS 13 或更新 SDK 的 Xcode 命令行工具。从项目根目录运行 `bash mac/build.sh`。脚本会执行行为测试，用系统 SDK 编译双架构程序，调用 codesign 做本地签名和检查，并在 build 下的新目录打包。当前 Windows 环境无法执行此脚本。

在 Mac 上检查已经解压的版本时，可将应用放到「应用程序」，运行以下只读命令。第一条检查签名结构，第二条查看程序架构。信任与公证状态须另行确认。

```sh
codesign --verify --deep --strict --verbose=2 "/Applications/攘夷猫猫观察日记.app"
file "/Applications/攘夷猫猫观察日记.app/Contents/MacOS/JouiCats"
```

## 在 Windows 上重建测试包

主程序用 Objective-C 和 AppKit 编写，Behavior.h 定义运动、碰面和小睡。跨平台构建用 cross/Interfaces.h 声明必要的接口，compile.ps1 生成链接所需的系统库描述。Mac 运行时使用系统框架。此方式无法验证所有系统接口和实机行为，请在公开分发前按上节用苹果 SDK 复核。

开发机使用 Zig 0.13.0、Node.js 24 与 apple-codesign 0.29.0。工具无需随桌宠分发。将这三个命令加入开发环境 PATH 后，在项目根目录的 PowerShell 中按顺序执行，每一步确认成功后再继续。

```powershell
.\mac\cross\compile.ps1 -Zig (Get-Command zig.exe).Source
zig cc -target x86_64-windows-gnu -O1 -UNDEBUG mac/BehaviorTest.c -o build/mac/BehaviorTest.exe
.\build\mac\BehaviorTest.exe
node mac/cross/bundle.cjs
rcodesign sign build/mac/JouiCats.app
node mac/cross/check.cjs
node mac/cross/archive.cjs
```

最后一条读取 release/Setup.exe、tools/安装版说明.txt 和已签名的 Mac 应用，生成 build/mac/combined.zip，保留 Unix 可执行权限。更新 Mac 程序后需重新编译、签名、检查再打包。Windows 的 build.ps1 在已有 Mac 构建及 Node.js 时会一起合包，否则单独输出 Windows 安装版，避免覆盖现有双平台 ZIP。

## 本次 Windows 侧检查

- 从同一份 Behavior.h 编译 Windows 测试程序，15 种布局共 450000 步。另核对了手动睡眠、拖拽后的重力、暂停、唤醒、召唤和随机互动开关。
- 从打包结果读取两种架构的 Mach-O 头、系统依赖、入口、最低系统版本及资源清单。核对了图标、七张 PNG、两份 CodeDirectory 的 30 个代码页哈希和各自的三个特殊槽位。独立校验脚本为 cross/check.cjs。
- rcodesign 的 verify 子命令在两个架构都报告 CMS error: missing further values。本地 ad hoc 签名没有开发者身份，工具输出显示 CMS 为空。此项未通过，不宣称已通过苹果签名校验或公证。按[苹果关于本地签名的说明](https://developer.apple.com/documentation/lightweightcoderequirements/processcodesigningflags/valueset/isadhocsigned)，本地签名包含代码目录和页哈希，没有 CMS 签名。有关首次打开的提示请参阅[苹果官方说明](https://support.apple.com/zh-cn/102445)。
- 实机验证仍待完成。不要在 Windows 解压后重新压缩 Mac 应用，普通 Windows 压缩工具可能会丢失执行权限。

