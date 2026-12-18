# 最小资源清单

下表对应完整版本的文件依赖。实际提交只保留网页内联矢量图形、样式、背景 site/hills.svg 和本地几何示例脚本。运行示例的方法见[首页](../README.md)。无独立逐帧动画包、字体包或游戏音效文件依赖。

## 共享图片

桌面端放在 assets/，网页放在 site/assets/。七张同名图逐一核对过 SHA-256，内容相同。如果以后获得公开许可，只需维护一份，再在本地复制到对应路径。

|文件|份数与用途|缺失影响|
|---|---|---|
|katsura-walk.png、katsura-sleep.png、katsura-held.png|桂猫 3 个动作，原版透明画布 600 × 552|角色、拖动、睡眠和观战显示异常|
|takasugi-walk.png、takasugi-sleep.png、takasugi-held.png|高杉猫 3 个动作，同一规格|同上，保持绷带方向|
|together.png|关于页双猫合照|Windows 启动时加载，Mac 缺少此图会退出。网页关于页缺图|

Windows 独立编译时应将七个资源按文件名嵌入程序集。现有完整 build.ps1 会先运行 tools/Artwork.cs，要求 art/p1.jpg、p2.jpg、p3.png 的画布和动作位置符合固定裁剪坐标，再生成七张 PNG 及 assets/pair.ico。ICO 用于编译、安装器与快捷方式。单用七张 PNG 不能直接跑完整打包流程。未经许可的原画无需提供。

macOS 原生脚本还要复制 mac/Pair.icns。示例脚本用几何标记生成测试图标。mac/cross 是可选的历史跨平台打包辅助工具，常规原生编译不需要 Zig 或 rcodesign。

## 网页额外依赖

|相对 site/ 的路径|用途及缺失影响|
|---|---|
|icons/180.png、192.png、512.png|主屏幕、页头与安装图标。缺失会影响显示或安装识别|
|assets/justaway.png|讨伐目标、地雷、清理卡牌。缺失会使部分操作难以辨认|
|assets/elizabeth.png|清理卡牌图案|
|assets/milk.png、assets/umbrella.png|养乐多卡牌与补给、相合伞卡牌与任务入口|
|assets/pair.webp|仅用于战报合照，与 together.png 不同。缺失时无法生成完整 PNG 战报|
|assets/ 下四首 MP3|分场景背景音乐，缺失不影响实时合成提示音|
|hills.svg、CSS 和内联 SVG|背景、动画和其余小图案，随代码保留|

完整网页的非代码图片与音频共 19 个文件（7 张共享图、3 个图标、5 张额外图片、4 首曲目），另含 hills.svg。示例生成其中 14 个文件的测试替身。Service Worker 使用 cache.addAll 批量预缓存，任何一个必需请求失败都可能让整批安装失败。当前代码在离线资源未就绪时可能一直显示准备中。要测试完整 PWA，请自行在本地准备有权使用的相应文件。若更换音乐或图片，请同步核对署名和授权声明。

## 原版音乐署名

PeriTune / むつき醒（Sei Mutsuki），[官方使用说明](https://peritune.com/about/)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。以下原版均采用官方循环包里的 MP3，仅更改文件名，未剪辑或转码。播放时调节音量、循环并淡入淡出。仓库不含这些录音。

|场景|官方曲目页|本地文件名|
|---|---|---|
|日常|[Michikusa3](https://peritune.com/blog/2019/11/05/michikusa3/)|michikusa3.mp3|
|任务室|[Michikusa](https://peritune.com/blog/2015/11/23/michikusa/)|michikusa.mp3|
|纪念互动|[Sakuya3](https://peritune.com/blog/2016/10/18/sakuya3/)|sakuya3.mp3|
|夜间|[Shizima4](https://peritune.com/blog/2021/06/06/shizima4/)|shizima4.mp3|

系统字体和 emoji 由设备提供。普通运行不需要单独下载字符或字体库。上述音乐许可不覆盖《银魂》角色、参考图或网页其它素材。
