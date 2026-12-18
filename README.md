# 攘夷猫猫观察日记

一款以《银魂》为灵感的非官方双猫桌宠，包含 Windows、macOS 和网页三个实现。这里分享项目源码与开发示例，安装包、漫展卡片、二维码和完整美术音乐包均不随仓库分发。

## 为什么做它

我想把自己画的高杉猫和桂猫做成一份能送给同好的电子无料。打开电脑时，它们可以沿着屏幕散步。偶尔停下来，拌两句嘴，再一起睡个觉。后来为了让手机用户也能体验，我增加了网页版。即使一直不投喂，也不影响猫猫正常活动。

## 各版本能做什么

|版本|功能与技术|状态|
|---|---|---|
|Windows 10 / 11 · 0.9.2|C#、.NET Framework、Windows Forms、GDI+ 和 Win32 透明窗口。支持点击睡醒、拖动下落、双猫互动、托盘与开机启动|提供源码及 Windows Installer 构建工具|
|macOS 13+ · 试用版|Objective-C、C、AppKit 和 ServiceManagement。通过桌面窗口显示角色并处理交互|历史版本有启动反馈，尚无完整真机验收和公证|
|网页 · v1.1 web20|原生 HTML、CSS、JavaScript，使用 Pointer Events、Canvas、Web Audio、localStorage 和 Service Worker|在页面内运行。完整离线安装需要补齐缓存资源|

网页提供昼夜和节日场景、双猫对话、喂食、物资兑换、作战战报，以及数字合成、Justaway 讨伐、排雷和叠层三消。进度保存在本机。反馈链接会在用户点击后打开第三方问卷，体验游戏无需填写。

## 目录与阅读建议

```text
src/           Windows 主程序，从 Behavior.cs 和 Diary.cs 开始
tools/         原画处理、MSI 与安装引导程序
tests/         Windows 行为、启动和安装相关测试
mac/           macOS 主程序、行为模型、原生构建与 cross 辅助工具
site/          网页和 PWA，从 index.html、app.js、speech.js 开始
docs/          最小资源清单和几何示例准备脚本
build.ps1      Windows 完整构建脚本
```

要了解小游戏实现，可依次阅读 [games.js](site/games.js)、[mines.js](site/mines.js)、[triples.js](site/triples.js) 与 [supply.js](site/supply.js)。[资源说明](docs/ASSETS.md)列出文件名、用途和缺失影响。

## 在本机运行

在仓库根目录使用 Node.js 22 或更高版本执行一次以下命令。

```sh
node docs/demo.cjs
```

脚本仅在全新的 `build/demo` 中创建独立示例。绿、紫两种几何标记对应桂猫和高杉猫，圆形、扁条和菱形分别表示行走、睡眠与拎起。已有示例目录时脚本会退出。示例无原作立绘、背景音乐和战报合照。

### 网页

用 Python 3 启动仅本机可见的静态服务器，也可以使用自己的静态服务器。

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory build/demo/site
```

访问 [本机示例](http://127.0.0.1:8080/)。部分系统需把 python 换成 python3 或 py。示例可以体验页面交互与小游戏。未补齐音乐和合照时会看到离线准备失败，不能生成带图战报。请勿直接双击 HTML 验证 PWA。

### Windows

在 Windows PowerShell 中从仓库根目录执行以下命令。示例直接编译主程序，跳过原画处理与安装器。

```powershell
Set-Location build/demo
$res = Get-ChildItem assets/*.png | ForEach-Object { "/resource:assets\$($_.Name),$($_.Name)" }
& "$env:WINDIR\Microsoft.NET\Framework\v4.0.30319\csc.exe" /nologo /target:winexe /codepage:65001 /win32manifest:src/app.manifest /out:Demo.exe @res src\*.cs
.\Demo.exe
```

如果已有同一桌宠实例，请先正常退出。测试时勿开启自启动，示例沿用原程序标识。完整构建需按资源说明准备原画，再从仓库根目录运行 `一键打包.cmd`。该流程会重新生成 assets 中的文件，建议使用独立工作副本。

### macOS

安装 Xcode Command Line Tools 和 macOS 13 或更高版本 SDK。在仓库根目录执行 `bash build/demo/mac/build.sh`。按脚本输出找到本地签名的应用。原生构建及签名限制详见 [Mac 说明](mac/README.md)。本项目没有提供已公证的安装包。

## 素材及权利说明

原有双猫动作和合照由我手绘。Justaway、伊丽莎白的 Q 版图片由 ChatGPT 根据参考图生成。相关图片未随此仓库提供。项目未取得《银魂》官方 IP 授权，角色及相关权利归各自权利人所有。项目为免费、非商业同人交流作品。阅读源码不代表取得角色、美术或代码的再分发许可。本仓库目前未指定开源许可证。

原版使用 PeriTune / むつき醒（Sei Mutsuki）的四首官方循环音乐，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权。曲名、来源和处理方式见[资源说明](docs/ASSETS.md)及网页关于页。音乐的许可独立适用。游戏提示音由程序即时合成。

## AI 辅助开发说明

本项目由本人负责创意构思、产品设计、功能规划、素材制作及人工测试，使用 Codex 辅助完成主要代码实现。开发过程中，我根据实际试玩和同好反馈调整需求，并参与测试和验收。
