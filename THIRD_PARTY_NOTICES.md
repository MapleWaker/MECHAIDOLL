# 素材与第三方许可说明

MECHAIDOLL 的自有代码（含机体建模脚本）、配置、技能、提示词及文档采用 [MIT](LICENSE)。四台示例机体的美术、模型及演示素材采用 [CC BY 4.0](ASSETS.md)，作者署名 vv4k3r。[轮廓对照工具](source/compare/LICENSE)保留 ISC 许可，仅用于本地构建。其他依赖遵循各自许可。

## 组织标志

[枫叶标志](source/templates/maplewaker.svg)来自[枫唤 MapleWaker 官网](https://www.maplewaker.com/assets/logo.svg)，署名 MapleWaker。按项目方要求，原版 SVG 随 MECHAIDOLL 源码、手册和工作台分发，用于标识项目组织。构建时内嵌图像，无需访问官网。标志的使用范围见[素材清单](ASSETS.md#maplewaker--枫唤)。

## 系列设定

[天冕风格](source/templates/styles/aureon.json)与[天冕纪元世界观](source/templates/worlds/aureon.json)由项目方根据原创机甲企划、Antigravity 辅助创作的三张概念图及设定稿整理。配置与工作台自绘的环轨示意图随项目源码采用 MIT。候选原画未收录，也不在上述许可范围内。

## 机体与设定图

四台机体用 JavaScript 描述造型。V4-001 的机体文件位于 `source/src/`，包括 `geometry.js`、`helmet.js`、`body.js`、`arms.js`、`legs.js`、`offsets.js`、`machine.json` 和 `layout.json`。其余三台的造型、配置、提示词与标定说明位于 [models](models)。

| 机体 | 图像输入与来源记录 |
| --- | --- |
| V4-001 白隼 | [设定图](models/V4-001/V4-001-Concept.jpg)经 vv-nb 的 Antigravity 通道生成，见[白隼说明](README.zh-CN.md#首台机体-v4-001-白隼)。 |
| V4-002 渊鲸 | [第三版设定](models/V4-002/notes.md)由 Antigravity 基于第二版调整背部。记录中没有可核实的模型 ID。 |
| V4-003 青鸾 | [03 版定稿](models/V4-003/notes.md)经 Gemini API 生成，结合了两款先前方案的设计。 |
| V4-004 赤凰 | [01A 正视图](models/V4-004/notes.md)截自 Nano Banana 3 API 生成的三案原稿。 |

白隼的 GLB、CSV、基准图、`source/assets/` 组件缩略图和 `source/fallback.png` 由模型导出。构建时会将机体设定图写入静态站并嵌入离线文件。作者已确认上述素材的再分发权限，具体范围见[机体资产许可](ASSETS.md)。生成工具名称只记录来源。

[R03 实体装配实验](source/assembly/README.md)沿用 vv4k3r 的 V4-001 白隼及其 96 个编号。Codex 根据本仓库内的 R03 分件对照重建骨架、配合面、壳件与试动，从同一批网格生成图纸及分件包。机体衍生素材沿用 [CC BY 4.0](ASSETS.md)，保留原作署名和改动说明。

## V4-003 实机演示

[完整视频](models/V4-003/V4-003-demo.mp4)和[动态预览](models/V4-003/V4-003-preview.webp)署名 vv4k3r，按 [CC BY 4.0](ASSETS.md) 分发。视频在 Chrome 中通过脚本操作本仓库构建的 V4-003 青鸾，剪辑了拆装、涂装、羽翼联动和穿环训练。声音来自工坊内置音效。动态预览节选自同一次录制，部分片段加速并移除声音。

英文首页的[完整演示](models/V4-003/V4-003-demo-en.mp4)与[动态预览](models/V4-003/V4-003-preview-en.webp)由 Codex 用相同的脚本流程在英文机库重新录制，保留原作者 vv4k3r 署名及 [CC BY 4.0](ASSETS.md) 许可。画面使用英文工作台与试玩界面，声音来自工坊。

## 随网页分发的依赖

[构建脚本](source/build.cjs)从安装包读取许可原文，并附上 [Three.js 上游组件的署名与许可](source/templates/licenses/three-notices.txt)。静态站保留 `dist/licenses.txt`，离线版将其嵌入 `MECHAIDOLL.html` 的 `#licenses` 元素。图纸渲染使用本机系统字体，构建脚本只打包表中的 Web 字体。

| 组件 | 锁定版本 | 随包许可 |
| --- | --- | --- |
| three | 0.180.0 | MIT |
| n8ao | 2.1.1 | LICENSE 为 CC0-1.0，包元数据为 ISC，见下文 |
| postprocessing | 6.39.6 | Zlib |
| lucide-static | 1.91.0 | ISC，源自 Feather 的图标另附 MIT 声明 |
| @fontsource/barlow、@fontsource/barlow-condensed、@fontsource/space-grotesk | 5.3.1 | OFL-1.1 |
| @fontsource/ibm-plex-mono | 5.3.2 | OFL-1.1 |

Three.js r180 的 [Earcut 实现](https://github.com/mrdoob/three.js/blob/r180/src/extras/lib/earcut.js)复制自 Mapbox Earcut 3.0.1（ISC）。[ConvexHull](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/math/ConvexHull.js) 移植自 Mauricio Poppe 的 quickhull3d（MIT）。[RoomEnvironment](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/environments/RoomEnvironment.js) 基于 Google model-viewer 的 EnvironmentScene（Apache-2.0）。升级 Three.js 时请对照上游源码复核这些声明。

`n8ao` 2.1.1 的 `package.json` 与[锁文件](source/package-lock.json)写有 ISC，随包 `LICENSE`、`README.md` 和[上游许可说明](https://github.com/N8python/n8ao#license)写有 CC0。当前构建完整保留随包的 `LICENSE`。升级依赖时请复核这一差异。

## 仅在构建和测试时使用的直接依赖

| 组件 | 锁定版本 | 包声明 |
| --- | --- | --- |
| esbuild | 0.28.2 | MIT |
| @resvg/resvg-js | 2.6.2 | MPL-2.0 |
| playwright | 1.66.0 | Apache-2.0 |
| manifold-3d，仅 R03 的实体运算与检查 | 4.0.0 | Apache-2.0 |
| fflate，来自 Three.js 的 `examples/jsm/libs`，仅本地压缩及回读分件 | 0.8.2 | MIT |
| jpeg-js | 0.4.4 | BSD-3-Clause |
| pngjs | 7.0.0 | MIT |

完整依赖树见[主工程锁文件](source/package-lock.json)和[轮廓对照工具锁文件](source/compare/package-lock.json)。升级时同步复核版本、许可原文和两个构建目标中的声明。

可选的 [R03 装配手册](source/assembly/handbook.py)在本机使用 ReportLab（验收版本 4.4.10，BSD）排版，使用 pypdf（6.21.4，BSD-3-Clause）回读。手册嵌入排版所需的字形子集，本机验收使用系统黑体和 Menlo。仓库不分发这两个 Python 包或系统字体文件。
