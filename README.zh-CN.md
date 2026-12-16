# MECHAIDOLL · 机偶工坊

[English](README.md) · [快速开始](#快速开始) · [机库](#机库) · [风格](#选择与开发风格) · [世界观](#世界观) · [新建机体](#制作下一台机甲) · [工作台](#工作台使用) · [参与贡献](CONTRIBUTING.md#如何参与) · [版本记录](CHANGELOG.md) · [授权范围](#授权范围)

MECHAIDOLL 机偶工坊是 <a href="https://www.maplewaker.com/"><img src="source/templates/maplewaker.svg" width="20" height="20" align="absmiddle" alt=""> 枫唤 MapleWaker</a> 的**开源原创机甲创作平台**。你可以和 AI 一起构思一个世界，为其中的机甲设计独特的造型语言，或把选定的概念图做成可拆解、可涂装、能活动的三维机体。

| 从哪里开始 | 可以做什么 |
| --- | --- |
| [机库](#机库) | 按风格浏览作品，选一台机体进入三维工作台，拆看结构、查看图纸或试玩。 |
| [风格](#选择与开发风格) | 定义轮廓、分件和材质。比较同风格的机体，或用现有机体试装新材质。 |
| [世界观](#世界观) | 写下时代、阵营与技术规则。为同一世界的不同机体选择各自的风格。 |

风格和世界观都可以独立创作、导出和分享。比如《天冕纪元》可以先有故事，再有第一台机体。「天冕」则是一套造型规则，也可以用在其他故事里。

**[打开机偶工坊首页](https://maplewaker.github.io/MECHAIDOLL/)** · 在[机库](https://maplewaker.github.io/MECHAIDOLL/#hangar)选中机体进入工作台，也可直接体验[红隼实体装配实验 R03](https://maplewaker.github.io/MECHAIDOLL/kx-07.html?assembly=R03)或[观看岚翎展翼](https://maplewaker.github.io/MECHAIDOLL/ay-05.html#motion?clip=fly)。

**我们希望机甲之于 3D 游戏，就像像素画之于 2D 游戏。**

几组色块就能勾勒出一个像素角色。在 3D 里，几块装甲和一组会动的零件也能赋予机甲鲜明的个性。只看背影，你就能凭双环推进器认出澜鲸，凭层叠的羽翼认出岚翎。

<p align="center">
  <a href="models/AY-05/AY-05-demo.mp4?raw=true"><img src="models/AY-05/AY-05-preview.webp" width="96%" alt="岚翎在工作台上拆解、重组、换色和展翼，随后进入训练场穿环试飞"></a><br>
  <strong>AY-05 岚翎</strong> · <a href="models/AY-05/AY-05-demo.mp4?raw=true">观看完整实机演示</a> · 27.5 秒 · 1080p60 · MP4
</p>

用 [`$mechaidoll` 技能](.agents/skills/mechaidoll/SKILL.md) 可以从故事、风格或机体任务出发设计概念图。选定方案后，用 JavaScript 定义参数化零件和关节，再到 Three.js 工作台里检查它们如何联动。

> [!TIP]
> 设计新机体时，建议搭配使用 **Astra6.3 + nano banana3**，以获得更好的创作效果。离线体验已有机体无需 AI 账号或 API 密钥。

## 快速开始

安装 Node.js 24、npm、Google Chrome 和中文字体，在项目根目录运行以下命令。

```sh
npm --prefix source ci
npm --prefix source run dev
```

用支持 WebGL 2 的浏览器打开[本地首页](http://127.0.0.1:8788/)。`dev` 会构建四台机体并合站，启动或复用本机服务，再用 Chrome 通过实际网址验收。保留启动服务的终端。修改源码后，可在另一终端重新运行 `dev`，验收通过后刷新原网址即可。

首页可以直接浏览[机库](http://127.0.0.1:8788/#hangar)、[风格](http://127.0.0.1:8788/#style)和[世界观](http://127.0.0.1:8788/#world)。用左右箭头切换机体预览，点「进入工作台」才加载选中机体的三维模型。在工作台点「首页」可以返回，点「机库」可以换机。再次访问首页时，「继续查看」会指向本浏览器在本站最近打开的工作台。单机版仍直接打开对应机体。

默认显示中文。点顶栏「EN」切换到[英文首页](http://127.0.0.1:8788/?lang=en)，点「中文」切回。网址用 `?lang=en` 保留英文选择，进入工作台、换机或返回首页时沿用。切换语言会重新加载页面，原始设定图和已有档案内容保留原文。

已有通过核验的完整机库时，用 `npm --prefix source run preview` 启动或复用服务并重新验收。要把已确认的新机体加入本次试玩，用 `npm --prefix source run dev -- ML-02`，将示例编号换成实际编号。命令不会自动收录草稿。当前版本见 [source/package.json](source/package.json)。

### 从网页交给 AI 助手

1. 在首页点「开始创作」。也可以从风格或世界观详情发起，自动带入相应档案。
2. 选「机体」后，按目标选「新建」「改稿」或「衍生」。改稿保留原编号，衍生保留原机并分配新编号。后两种都能指定来源机体，在「保留项」中写清不想改的部位。
3. 填入想法，点「整理创作任务」。检查正文后点「复制任务」或「导出 TXT」。网页只在本地整理文字。用支持项目技能的 AI 助手打开仓库，粘贴正文或附上文件，请它按 `$mechaidoll` 执行。
4. 助手核对编号，展示带版号的候选图。明确选定后才进入建模。收到本地机库链接后，按定稿复核外形、保留项和动作。改稿还应试载原涂装。

单独选「风格」或「世界观」时，助手返回对应 JSON 和示例提示词。打开本地工作台的[风格](http://127.0.0.1:8788/kx-07.html#style)或[世界观](http://127.0.0.1:8788/kx-07.html#world)，点「导入 JSON」继续编辑。详见[第一阶段规划与交接示例](docs/phase-one.md)。

### 试用 KX-07 红隼

<p align="center">
  <a href="models/KX-07/KX-07-Concept.jpg"><img src="models/KX-07/KX-07-Concept.jpg" width="66%" alt="KX-07 红隼概念图，包含正面、侧面、背面和拆解示意"></a>
  <a href="models/KX-07/KX-07-Reference.png"><img src="source/fallback.png" width="29%" alt="KX-07 红隼三维模型的装配效果"></a>
</p>
<p align="center">
  <strong>KX-07 红隼</strong> · 机高 160 mm · 96 个涂装组<br>
  <a href="models/KX-07/KX-07-Concept.jpg">设定图</a> · <a href="models/KX-07/KX-07-Reference.png">基准图</a> · <a href="models/KX-07/KX-07.glb">GLB 模型</a> · <a href="models/KX-07/KX-07-Parts.csv">CSV 尺寸表</a>
</p>

打开[红隼工作台](http://127.0.0.1:8788/kx-07.html)，从左肩甲开始。

1. 在「左臂」中选中 `E04` 肩甲前板，给它换一种颜色。
2. 拖动「拆解度」滑杆，观察前板如何与肩甲内框分离。
3. 打开「设计图 → 零件详图」，查看前板的当前涂装和装配尺寸。
4. 选择「导出 → 保存涂装」，将配色保存为 JSON 文件。

还可以在「零件涂装」里连续点击「安装于」，从 `E04` 肩甲前板查到 `E02` 肩甲内框、`E01` 肩部转轴和 `B02` 胸腔主架。前板是缎面装甲漆，内框是喷砂合金，轴件是精加工金属。给它们涂上相同的颜色，转动视角，观察高光的宽度和亮度。

[备份与恢复存档](#备份与恢复存档) · [编排动作](#动作试玩) · [试飞与对战](#第三人称驾驶与单人战斗) · [构建机库](#构建和发布机库) · [运行回归测试](#共享工作台与红隼回归测试)

### 红隼 R03 实体装配实验

运行 `npm --prefix source run dev:assembly` 启用装配实验。在 KX-07 红隼工作台点击「设计图」旁的「实体装配」，或从机库红隼卡片上的「实体装配」进入[装配台](http://127.0.0.1:8788/kx-07.html?assembly=R03)。常规 `dev`、单机和离线构建不含这项实验。试装进度与正式涂装分别导入导出。

选「裸架」，点橙色安装位，沿引导线拖动零件。选 E06 或 D05，在「接口检查」中试合后打开剖面，可见上臂双榫或前裙单耳与横销。从「核验」载入 [11 件试合组](http://127.0.0.1:8788/kx-07.html?assembly=R03&stage=trial)，可接着装完整机。选 D05 后点「查看前裙随动」，在侧剖面观察大腿甲怎样顶起前裙，调节环垫压紧力后松手比较回落角度。目前只验证了数字模型的部分姿势。肩前摆 45° 时，屈肘约 72° 就会出现肩甲与前臂甲相交。尚未打印试装，详见[核验边界、图纸与全部分件](source/assembly/README.md)。

合站验收通过后，可运行 `npm --prefix source run book:assembly`，生成按编号查件的 45 页装配手册。手册用到的 Python 环境和字体见[生成说明](source/assembly/README.md#可选装配手册)。常规构建只需要原有环境。

## 机库

工作台里的「机库」按风格分组，只显示已有机体的风格。当前四台机体均属「棱甲」，设计高度均为 160 mm。加入其他风格的机体后，机库会自动显示对应分组。点击机体名称查看装配数据或建模笔记。

| 机体 | 涂装组 | 值得一试 | 设定图 |
| --- | ---: | --- | --- |
| [KX-07 红隼](#首台机体-kx-07-红隼) | 96 | 对照基准图，拆看肩甲顶盖、前板和内框。 | [初始设定](models/KX-07/KX-07-Concept.jpg) |
| [DS-02 澜鲸](models/DS-02/notes.md) | 126 | 转到背面，分别调整双推进器的转向和喷口瓣甲的开合。 | [第三版](models/DS-02/concept.jpg) |
| [AY-05 岚翎](models/AY-05/notes.md) | 169 | 在「背包」里选取十二片羽翼和白色羽尖，观察展翼时的联动。翼展 275.59 mm。 | [03 定稿](models/AY-05/concept.png) |
| [SF-06 绯曜](models/SF-06/notes.md) | 171 | 分别涂装日轮聚光镜和铜环，观察霞光晶片随上下翼收展。翼展 262.50 mm。 | [01A 定稿](models/SF-06/concept.png) |

### 单独构建一台机体

完成[快速开始](#快速开始)后，可在机库中[观看岚翎展翼](http://127.0.0.1:8788/ay-05.html#motion?clip=fly)。以下命令用于单独构建岚翎并运行浏览器测试。构建其他机体时，替换命令中的编号即可。

```sh
node source/mech.mjs build AY-05 --test
```

要对照模型与概念图的轮廓，先运行 `npm --prefix source/compare ci`，再给构建命令加上 `--compare`。单机构建不会更新机库，修改后用 `npm --prefix source run dev` 进行整站验收。

在[合站版](#构建和发布机库)中，点击工作台左上方的「机库」即可切换机体。新页面会恢复该机体的涂装。视角、选件、拆解进度与撤销历史只在当前页面保留。

## 选择与开发风格

风格描述轮廓、分件和材质。六种内置风格都不限定头身比、肩宽或站距。高挑的巡检机和低矮的勘探机可以使用同一种装甲风格。

> [!TIP]
> **为游戏设计机甲时，建议试试 SD（Super Deformed）比例。** 头部稍大、身体紧凑的机甲，在俯视或远景镜头下往往更协调。选稿时，把两版机体缩到游戏中的实际显示大小，比较哪一版更容易看清朝向和动作。

从首页的[风格](http://127.0.0.1:8788/#style)浏览造型规则和关联机体。选机后，点工作台顶部的[风格](http://127.0.0.1:8788/kx-07.html#style)进入造型对照。用 `node source/mech.mjs style list` 可列出本地风格及其 ID。

| 风格与 ID | 造型特征 | 示例机体 |
| --- | --- | --- |
| [棱甲](source/templates/styles/facet.json)（默认）<br>`facet` | 外扩肩线、分层装甲、平面切角 | 红隼、澜鲸、岚翎、绯曜 |
| [流线](source/templates/styles/streamline.json)<br>`streamline` | 水滴形舱体、连续曲面、贴身肩甲 | 暂无 |
| [陶釉](source/templates/styles/glaze.json)<br>`glaze` | 白瓷盖罐的圆肩与圈足、瓷白釉面、黄铜关节 | 暂无 |
| [青锋](source/templates/styles/qingfeng.json)<br>`qingfeng` | 青钛叠甲、霜银切边、后掠裙甲 | 暂无 |
| [藏相](source/templates/styles/cangxiang.json)<br>`cangxiang` | 取形于中国神话，眉眼藏在承力梁下，肩翼或机身留出透空的轮廓 | 暂无 |
| [天冕](source/templates/styles/aureon.json)<br>`aureon` | 白瓷盲面、中轴启封、交叉浑天环轨，日食时玄黑瓷甲透出白金光脉 | 至点（概念，未建模） |

### 对比风格

正视图有三种查看方式。测量线和读数随画面更新，切换视图会保留工作台的模型、涂装和拆解进度。

- **风格机体**展示采用所选风格的机体，同风格优先显示本机。在合站版中，可从正视图上方的下拉框选择其他机体，点「打开工作台」在新标签页查看模型。
- **本机试装**预览内置风格的材质，保留当前机体的比例和分件。单机版也可试装其他风格。例如，选「藏相」可预览深青金属、旧铜关节与朱红点色。
- **本机原样**按当前涂装显示组装态，方便与试装效果对照。

### 自定义风格

在风格面板中新建或复制风格。需要限定体形时，可以设置比例范围，再用「本机试装」预览变化。只有文字说明时，试装会提示并显示当前机体。手动载入的图片和标点保留在「载入图」中，切换风格只更新对照标准。

将风格导出为 JSON 后，用 `node source/mech.mjs style import <文件路径>` 加入项目。如果自定义风格与内置风格的 ID 相同，选择标有「自定义」的那一项，点「复制为新风格」换用新 ID 后再导出。也可以让 `$mechaidoll` 开发和登记独立风格。详见[风格库使用指南](.agents/skills/mechaidoll/references/styles.md)。

运行 `node --test source/styles.test.mjs` 验证风格库流程。构建后运行 `node source/style-ui.test.cjs` 验证主界面和存档。

## 世界观

点击顶部「世界观」打开[《天冕纪元》](http://127.0.0.1:8788/#world/aureon)。轨道纪元 O.E. 0214，三大共同体用拉普拉斯网推演未来。量产环轨机兵的路线可以预测，天冕启封后，屏幕上只剩一串乱码。

从首页点「在此世界中创作」可以把故事带入机体任务。要试装、编辑或导入导出档案，打开[工作台里的世界观](http://127.0.0.1:8788/kx-07.html#world/aureon)。

- **搭配「天冕」风格**会同时选用这套世界观和造型规则。在「本机试装」切换常态白瓷与日食玄黑，只预览材质，保留原机造型与涂装。至点的圆弧盲面和锐角面甲仍是候选方案。
- **仅选用世界观**保留原来的风格。比如为制式机选择棱甲，为特装机选择天冕。导出设定提示词时会附上背景、规则和阵营，代表机体的型号与实机尺寸仅供阅读。选择「不限定」即可去掉世界观。
- **新建或复制**后可以编辑主题、年代和故事。自定义档案保存在当前浏览器，同一站点下跨机体共用。跨设备使用时分别导出和导入世界观 JSON、风格 JSON。网页中选用世界观仅作用于本页提示词，刷新后按机体归属重新选择。

命令行使用独立的 `--world` 和 `--style`。省略世界观时沿用原流程，省略风格时仍用棱甲。以下是提示词示例。

```sh
node source/mech.mjs world list
node source/mech.mjs world show aureon
node source/mech.mjs world check aureon
node source/mech.mjs prompt AR-02 巡星 ORBITER 160 --style aureon --world aureon
```

可用 `node source/mech.mjs world import <文件路径>` 把网页导出的 [JSON](source/templates/worlds/aureon.json) 加入项目。选稿后用相同参数执行 `new`，机体目录会多一份 `world.json`，与 `machine.json` 的 `world` 编号一致。修改世界观库不会覆盖旧快照。机库按编号列出已归属的机体，点击机体卡片上的世界观名可以回到档案。详见[世界观库](.agents/skills/mechaidoll/references/styles.md#世界观库)。

## 制作下一台机甲

在支持[项目技能](.agents/skills/mechaidoll/SKILL.md)的工具中，可以直接提出以下请求。手动操作时，按下方步骤和[制作手册](.agents/skills/mechaidoll/references/workflow.md)执行。

> 用 `$mechaidoll` 设计一台雾蓝色的湿地巡检机甲「苍鹭」，编号 ML-02，机高 180 mm。先给我看带版号的概念图，等我选定后再做分件模型、基准图和涂装网页。

### 1. 预览提示词并选稿

在项目根目录运行以下命令。`prompt` 只在本地输出文字，不创建文件，也不调用生图服务。

```sh
node source/mech.mjs prompt ML-02 苍鹭 HERON 180 --style facet
```

将 `--style` 后的值换成其他[风格 ID](#选择与开发风格)即可预览不同方案。例如，运行 `node source/mech.mjs prompt CX-01 刑天 XINGTIAN 160 --style cangxiang` 可查看「藏相」的提示词。

**先看造型，再用结构和材质让它可信。** 缩小看剪影、比例和视觉重心，放大看轮廓转折与受光。少用曲面，避免处处鼓起、处处倒圆。像红隼的头盔，饱满的弧线能衬托利落的眉甲，把视线引向双目，值得保留。

给每件安排合理的用途和安装位置，分件缝对应装配、检修或运动边界。连接件可以藏在甲下。给每件指定材质，写清它在同一光源下的高光、反射或发光表现。完整内骨架与打印配合留在[独立装配实验](#红隼-r03-实体装配实验)中验证。

补全任务、造型和配色等细节，用生图工具生成带版号的概念图。**等创作者选定版本后再创建机体。** 修图后需展示新版并重新确认。已有明确指定的定稿时，可直接沿用。

### 2. 创建草模并按定稿建模

使用与选稿时相同的机体编号和风格 ID。已安装主工程依赖时，可以跳过第一条命令。

```sh
npm --prefix source ci
node source/mech.mjs new ML-02 苍鹭 HERON 180 --style facet
```

命令会在 `models/ML-02/` 下创建可编辑的 30 组零件草模。`style.json` 保存创建时的风格规则。将定稿原图按实际格式保存为 `concept.jpg` 或 `concept.png`，把实际提示词写入 `prompt.txt`，再按定稿修改 `geometry.js`。

新草模和红隼启用 `"requireDesign": true`。在 `piece` 或 `part` 的第五个参数中声明用途 `purpose`、直接安装件 `mount` 和[主材质](source/src/materials.js) `material`。整机只设一个主承架，填 `mount: null`。曲面可用 `curve` 说明轮廓、光影或功能上的考虑。平滑面统计只供目视复核。示例见[制作手册](.agents/skills/mechaidoll/references/workflow.md)。其余三台示例机体沿用原有分件，按机体色板指定默认材质，同色异材的零件按编号单独指定。

新双足机体默认使用 `"motion": "auto"`。例如，`bind(forearm, 'fore', elbowPin)` 让前臂绕已有肘轴转动，`bind(cover, 'fore')` 让盖板跟随前臂。构建时会自动换算轴心、归集编号和确定鞋底。详见[动作标定与验收](.agents/skills/mechaidoll/references/motion.md)。

### 3. 核验并构建

安装 Google Chrome 和中文字体后，先检查机体，再构建并运行浏览器测试。

```sh
node source/mech.mjs check ML-02
node source/mech.mjs build ML-02 --test
```

构建成功后，`artifacts/ML-02/latest/` 指向本次生成的目录，包含静态站、离线网页、GLB、尺寸表、基准图和核验记录。每次成功构建都会保留一个新版本。若构建失败，`latest` 仍指向上次成功的版本。

检查会拦截缺少分件声明、未知材质、安装件不存在或安装关系成环等问题。`checks/report.json` 中的 `design.smooth` 按主材质网格上顶点法线变化的三角面面积排序，`design.gaps` 列出安装件之间的包围盒间距。平滑倒角也可能被计入，包围盒重叠也无法证明接合可靠，请对照实际模型复核。

完成标定后，可运行 `npm --prefix source/compare ci` 安装对照工具，再在构建命令末尾加上 `--compare`，检查模型投影与概念图的轮廓差异。数字模型的尺寸仅供建模参考，实体装配与制造公差需要另行验证。

最后运行 `npm --prefix source run dev -- ML-02`，在[本地机库](http://127.0.0.1:8788/)里切换到新机体，检查装配、动作与涂装。下次构建仍需列出要追加的机体编号。

## 工作台使用

工作台围绕当前机体展开。顶部的「组装视图」「拆解视图」「动作试玩」「战斗试玩」切换查看或体验方式，「设计图」「实体装配」「导出」用于查看资料、进入装配实验或保存成果。机体和构建版本决定可用入口。窄屏上，平台导航在第一行，机体操作在第二行，四个模式简写为「组装、拆解、动作、战斗」。

| 操作 | 使用方法 |
| --- | --- |
| 选取零件 | 点击模型或展开左侧零件列表。点眼睛图标切换可见性，双击零件可单独查看。手机上使用底部的「零件」和「涂装」按钮。 |
| 调整视角 | 拖动旋转，滚轮或双指缩放，右键拖动平移。按 `0` 恢复默认视角。 |
| 拆解与组装 | 点击「拆解视图」或「组装视图」，拖动「拆解度」滑杆查看中间状态。 |
| 涂装 | 选色或输入 HEX。在「零件涂装」标题旁撤销、重做或恢复当前零件。表面小样使用当前颜色和工作台灯光。「原厂」保留颜色并恢复零件本身的表面参数。「同色联动」按出厂色键同步，紧固件及标识保留固定细节色。 |
| 查看图纸 | 打开「设计图」，切换建模基准图、概念设定图和零件详图。零件详图显示装配尺寸、主材质、表面处理、粗糙度和金属度。 |
| 导出文件 | 「导出」菜单提供 PNG 视图、GLB 模型、CSV 尺寸表和涂装 JSON。常规 GLB 包含全部零件，位置以当前拆解进度为准。[动作试玩](#动作试玩)另支持导出动画 GLB。 |
| 关于机偶工坊 | 点击左上角的 MECHAIDOLL 标志，查看当前版本和项目组织。联网后可在新标签页打开枫唤官网。 |

零件颜色和材质按机体独立保存。自定义风格可在同一浏览器的同一站点跨机体使用。「风格」面板支持导入和导出 JSON，也可以下载设定提示词。先选「新机体」「本机改稿」或「本机衍生」区分编号用途。这里下载的是绘图提示词草稿，交给 AI 助手的完整任务从首页「开始创作」整理。

### 备份与恢复存档

MECHAIDOLL 首次打开时使用出厂设置，之后只自动读取本项目在当前浏览器中的存档。更换设备、浏览器、站点或离线文件前，请先导出备份。恢复涂装和动作时，打开对应编号的机体，再导入备份文件。确认恢复成功后再清理原数据。

涂装备份沿用版本 1 的编号和颜色、表面处理二元组。旧文件中的默认表面代号会恢复为该件的原厂材质。若手动选择了与旧默认代号相同的处理方式，新文件会用可选的 `finishOverrides` 列出这些编号。旧版工作台会将它们显示为原厂表面。

单个动作文件的格式标识为 `MECHAIDOLL.Motion`，包含草稿和收藏的完整备份为 `MECHAIDOLL.MotionBook`，两者的格式版本均为 1。

| 内容 | 备份 | 恢复 |
| --- | --- | --- |
| 每台机体的涂装 | 导出 → 保存涂装 | 导出 → 载入涂装 |
| 动作草稿和收藏 | 动作试玩 → 自编 → 动作收藏 → 备份全部 | 动作试玩 → 自编 → 导入。导入完整备份会替换当前草稿和收藏 |
| 自定义风格 | 在「风格」中选中自定义风格，逐个导出 JSON | 在「风格」中导入 JSON。若 ID 已存在，请先核对内容 |
| 自定义世界观 | 在「世界观」中选中档案，逐个导出 JSON | 在「世界观」中导入 JSON。配套的自定义风格需单独导入 |

## 第三人称驾驶与单人战斗

在工作台点「战斗试玩」进入整备页，拖动机体可转动预览。选好机体后，点「试飞」进入穿环训练，也可以选择「射击练习」或「AI 对战」。在场内点右上角的返回箭头，或暂停后点「返回整备」，就能用当前机体切换模式。驾驶沿用工作台涂装，返回工作台时保留当前页面的选件与拆解进度。

合站版可在整备页直接换机，单机 `MECHAIDOLL.html` 只含本机。换机会加载另一台机体的页面，整备和对局数据不跨页面保存。静态站点用 `ay-05.html#battle` 直达岚翎整备页，单独构建时用 `index.html#battle`。旧的 `#flight` 链接仍可直接进入试飞，退出时回到工作台。

- **射击练习**　不限时。巡游、重卫和飞梭会移动、闪避和重生，练习时不会还击。右键锁定当前视角附近的目标，左键持续攻击。击破后用 Q 选择下一架。建筑能遮挡攻击，长时间失去视线会解除锁定。
- **AI 对战**　90 秒内击败 12 架训练机，消耗完 3 次出击机会或超时判负。每击败 4 架，下一阶段敌机的攻击和重生压力都会提高。敌机蓄力时可横移或升空躲避。连续受击会失衡倒地，复起有短暂保护。4 秒内连续击破可加分，结算显示击败数、得分、用时和命中率。
- **装备**　整备时可选择增幅、轻量或装甲组件，另有四种能量配色。局内可在瞬发的弧光束、带飞行时间的星脉连射和近身横斩的流光刃之间切换。两件远程装备耗尽后各自回充，流光刃在锁定近处目标时能自动突进。
- **穿环训练**　沿中线冲过第一环，按住空格爬升，松开后悬停。橙色是当前环，浅蓝色预告下一环。首次移动开始计时，穿过八环后定格成绩，仍可自由驾驶。穿环补给 20 点能量。所有模式中落地可回充，耗尽时失去动力并下落，回充至 22 点后可再次推进。

| 机体 | 驾驶特点 |
| --- | --- |
| AY-05 岚翎 | 空中能耗低，爬升快 |
| KX-07 红隼 | 远程装备回充时间短 |
| DS-02 澜鲸 | 持续推进消耗低 |
| SF-06 绯曜 | 推进极速高，星脉连射容量大 |

| 输入 | 动作 |
| --- | --- |
| WASD | 相对镜头移动，双击一个方向短冲 |
| Shift | 轻按短冲，按住持续推进，无方向输入时默认向前 |
| 空格 / C | 轻点空格跳跃，按住升空后松开悬停。C 解除悬停，按住快速下降 |
| 鼠标 / 方向键 | 桌面端进入试飞、射击练习或 AI 对战后会自动隐藏并捕获鼠标。移动鼠标或按方向键可转向和俯仰。锁定目标时镜头自动跟踪，解除后恢复自由视角 |
| Esc / F | Esc 释放鼠标，方便点击工具栏。F 切换捕获状态。暂停或退出时光标恢复，继续驾驶时再次捕获 |
| 左键 / J | 攻击，按住连续使用 |
| 右键 / E / Q | 右键或 E 锁定与解除，Q 切换目标 |
| 1、2、3 / 滚轮 | 切换装备 |
| R / P | 重新开始 / 暂停和查看操作，再按继续 |
| 触屏 | 左侧摇杆移动，拖动场地转向，点装备栏换装，右侧按键支持同时推进、升降和攻击 |

直接打开 `#flight` 或浏览器未允许捕获时，仍可在场地内移动鼠标转动镜头。按 F 可尝试捕获，连续转向不受屏幕边缘限制。

训练场按 120 Hz 固定步长计算，最高离地面基准 47 m。场地按机高 2.4 m 换算，碰撞采用机身和建筑的简化边界，羽尖不单独参与碰撞。按[快速开始](#快速开始)构建并启动机库后，在另一个终端从仓库根目录运行以下测试。

```sh
node --test source/flight*.test.mjs
MECHAIDOLL_URL=http://127.0.0.1:8788/ay-05.html node source/flight-ui.test.cjs "$(realpath artifacts/AY-05/latest)"
```

启动本次机库后，运行 `MECHAIDOLL_URL=http://127.0.0.1:8788/ node source/battle-ui.test.cjs "$(realpath artifacts/hangar/latest)"` 核对四台机体的出击、触控、胜负结算与返回工作台。截图在 `artifacts/flight-check-*/` 和 `artifacts/battle-check-*/`。

## 动作试玩

点击顶部「动作试玩」或在页面地址后加 `#motion`。在机库版用 `ay-05.html#motion?clip=fly` 查看岚翎展翼，或用 `sf-06.html#motion?clip=fly` 体验绯曜飞行。启用系统「减少动态效果」时，进入后先停在第一帧。

- **直接玩**　动作库分六类，共 38 组基础动作。按 1 至 5 切换行走、奔跑、跳跃、挥手和巡视，空格暂停，拖进度条定格，速度可选 0.25 至 1.5 倍。「叠加动作」可单独换手臂和头部动作。声音默认关闭，点扬声器开启。
- **机构联动**　带可动附件的机体在「姿态」中增加第 39 组预设。转到背面看岚翎逐羽后掠、绯曜上下翼合拢，或从侧面看澜鲸的推进器转向。关节面板上方有三档按钮和连续滑杆，澜鲸还能单独选「喷口瓣甲」。调好后点「记一帧」编排动作。「恢复站姿」回到装配位置。
- **驾驶**　按 WASD 或点「自由驾驶」。Shift 奔跑，空格跳跃。手机用左侧摇杆和右侧跳跃键。开启「平移」可固定朝向侧移、后退。可切换平地、斜坡、台阶和矮障。点「轻推」或按 B 观察重心调整，连续推两次可让机体倒地再起身。
- **摆姿**　拖手掌让肩、肘、腕一起跟随，拖脚可抬腿，拖空白处转视角。选关节调角度，「镜像」同步左右。「锁脚」后移动腰部，或固定一只手再调身体。腕、踝、肩和腰可展开更多调节项，具体取决于分件。「恢复站姿」清除当前姿势和锁定。
- **自编**　摆好姿势点「记一帧」，也可暂停预设取帧。两帧起可循环试播。输入「边走边挥手，然后点头」可将动作库名称组合成关键帧。用拖动、长按拖动或键盘左右键排序，选帧后可调段长、过渡曲线与贝塞尔控制柄。改姿势后点「更新」写回。最多 32 帧，每段 0.2 至 3 秒。支持撤销、重做。
- **保存与迁移**　草稿和最多 12 组收藏按机体自动存入本机浏览器，独立于涂装。用「备份全部」跨设备保留草稿与收藏。导入备份会替换当前内容，可撤销。单个动作 JSON 和 BVH 追加到草稿，文件上限 4 MB。跨机体按腿长换算位移。BVH 按常见英文骨名映射相对首帧的局部旋转，抽取最多 32 帧，不导入根位移。
- **导出和返回**　顶部「导出」可保存 PNG、当前姿势的静态 GLB，或将选中的预设及其叠加动作、自编序列导出为动画 GLB。动画记录各零件的运动和柔性部件的网格形变权重。道具、声音、镜头、路面和实时驾驶留在网页中。再次点「动作试玩」或按 Esc 回到工作台。

动作试玩和动画 GLB 默认只显示机体自身的零件。要为某台机体加上演示用的肘膝连杆，可在它的 `machine.json` 顶层设置 `"motionLinkages": true` 后重新构建。连杆跟随关节，不参与步态和接地计算。

四台机体共用 14 个主关节、30 个主轴。运动计算从装配态和实际足部网格出发，按可用的腿长求解落脚点。质量和惯性由几何与材料估算。装甲限位使用简化包围盒，极端姿势仍可能相交。跨机体导入或叠加后应复查接触和间隙。

`node source/mech.mjs build KX-07 --test` 生成动作检查图 `checks/motion.png`。橙色编号提示需目视复核的零件组合。按 `checks/motion-review.json` 中的动作和进度定位，例如 `#motion?clip=sit&t=0.65&view=side`。这些检查文件仅保留在本地。

### 给机体添加机械关节

在 `assemble` 中用 `mechanism` 声明控制项。用已有几何节点绑定转轴、滑轨、父子关系和运动区间。详见 [mechaidoll 机械关节与联动](.agents/skills/mechaidoll/references/mechanisms.md)。[澜鲸](models/DS-02/pack.js)展示了两个独立控制项如何共用一条传动链。[岚翎](models/AY-05/wings.js)和[绯曜](models/SF-06/wings.js)展示了相同的收展控制如何驱动不同结构。

构建后打开本机网页，在地址后加 `#motion?clip=mechanisms&view=back` 播放，加 `&t=0.5` 定格。查看 `checks/motion.png` 和 `checks/report.json` 中的 `motion.mechanisms`，核对零件绑定、装配坐标及采样发现的新增网格交叉。动作 JSON、收藏和备份按功能 ID 迁移百分比，未匹配的控制项回到本机装配位。涂装 JSON 保持不变。

## 首台机体 KX-07 红隼

### 装配数据

整机宽 101.13 mm、高 160.00 mm、深 64.21 mm。GLB 使用米，根节点已应用毫米到米的换算。正视时 +X 向画面右方、+Y 向上、+Z 朝观察者。左右名称以机体自身为准。各零件的尺寸和中心均取装配时的轴对齐包围盒。

| 本地文件 | 内容 |
| --- | --- |
| [KX-07-Concept.jpg](models/KX-07/KX-07-Concept.jpg) | vv-nb 经 Antigravity 生成的原创概念设定 |
| [KX-07-Reference.png](models/KX-07/KX-07-Reference.png) | 从同一模型导出的三视图、组件尺寸和装配视图 |
| [KX-07.glb](models/KX-07/KX-07.glb) | 组装态数字网格，8 个组件，96 个独立涂装组 |
| [KX-07-Parts.csv](models/KX-07/KX-07-Parts.csv) | 每组的外形尺寸、中心、主色与拆解位移 |

概念图无法唯一确定内部结构。装配数据以三维网格为准。此模型用于数字建模、拆解与试色，未定义实体装配公差、卡扣和壁厚。

## 共享工作台与红隼回归测试

离线文件与静态站共用 [source/src](source/src) 的模型和交互逻辑。Node.js 和 esbuild 负责构建，浏览器负责渲染、保存涂装和导出。站点无需常驻后端。

安装依赖后，运行 `npm --prefix source run check` 即可重新构建红隼，核验几何和拆解间距，并执行动作、驾驶和风格单元测试。

修改共享工作台或构建流程时，在项目根目录使用 Node.js 24、npm、Google Chrome 和中文字体执行以下回归测试。

```sh
npm --prefix source ci
npm --prefix source run build
npm --prefix source run verify
npm --prefix source test
node --test source/motion-*.test.mjs
node source/motion.test.cjs
node source/motion-ui.test.cjs
npm --prefix source run test:workflow
```

上述红隼回归保留单机离线兼容检查，未设置 `MECHAIDOLL_URL` 时使用根目录的 `MECHAIDOLL.html`。核验脚本检查 GLB、尺寸表与完全拆解时的投影间距。完成后运行 `npm --prefix source run dev` 验收完整机库。在另一终端用 `MECHAIDOLL_URL=http://127.0.0.1:8788/kx-07.html npm --prefix source test` 可对机库内的红隼执行工作台回归。

`test:workflow` 在临时目录中检查提示词预览、草模创建、涂装隔离、固定布局、重复编号与构建失败恢复。测试不调用生图服务或发布站点。

### 更新红隼几何与图纸

修改红隼原型几何后，按以下顺序同步模型与图纸。

1. 运行 `npm --prefix source run generate`，核对生成的投影和尺寸数据。
2. 用 `source/drawing/sheet.png` 更新 `models/KX-07/KX-07-Reference.png`，用 `source/drawing/iso.png` 更新 `source/fallback.png`。
3. 重新构建并运行上方回归测试。

如需与红隼原图比较，运行 `npm --prefix source/compare ci` 安装对照工具，再运行 `node source/mech.mjs build KX-07 --test --compare` 在独立目录中生成对照结果。

## 构建和发布机库

日常试玩按[快速开始](#快速开始)运行 `dev`。以下是包含轮廓对照的完整发布前检查，适用于带有 `realpath` 的 Bash 或 Zsh 环境。需要 Node.js 24、Google Chrome 和中文字体。每条命令成功后再继续。合站命令要求传入本次构建的实体目录。根路径和 `index.html` 对应独立首页。所有机体使用小写编号和 `.html` 后缀，例如 `kx-07.html`。原先根地址上的 `#motion`、`#flight`、`#battle` 以及启用装配实验时的 `?assembly=R03` 链接会转到红隼并保留参数。

```sh
set -e
npm --prefix source ci
npm --prefix source/compare ci
node source/mech.mjs build KX-07 --test --compare
node source/mech.mjs check DS-02
node source/mech.mjs build DS-02 --test --compare
node source/mech.mjs check AY-05
node source/mech.mjs build AY-05 --test --compare
node source/mech.mjs check SF-06
node source/mech.mjs build SF-06 --test --compare
node source/hangar.mjs "$(realpath artifacts/KX-07/latest)" "$(realpath artifacts/DS-02/latest)" "$(realpath artifacts/AY-05/latest)" "$(realpath artifacts/SF-06/latest)"
release="$(realpath artifacts/hangar/latest)"
npm --prefix source run preview
```

要在手动合站时启用红隼装配实验，将 `--assembly` 放在 `node source/hangar.mjs` 与第一个机体目录之间。

合站会检查版本、资源摘要、入口冲突，在 Chrome 桌面与模拟触屏中测试首页独立加载、整理创作任务、选机与返回、拆解、风格、图纸和涂装隔离。核验成功后才更新 `artifacts/hangar/latest`。服务只监听本机，只提供当前机库清单内的静态文件。`preview` 会通过 HTTP 再跑一次验收。需要保留截图时，另开终端运行 `MECHAIDOLL_URL=http://127.0.0.1:8788/ node source/test-hangar.mjs "$(realpath artifacts/hangar/latest)"`。根目录 `dist` 仅供红隼单机回归，直接发布会丢失机库入口。

运行 `MECHAIDOLL_URL=http://127.0.0.1:8788/ node source/language-ui.test.mjs` 检查中英文切换、创作任务与 TXT 一致性、英文动作指令和跨语言涂装回读。启用 R03 时还会检查装配台往返时的语言。

[GitHub Pages](https://maplewaker.github.io/MECHAIDOLL/) 从 `codex/gh-pages` 分支根目录发布。更新站点时，将该分支的文件同步为本次通过核验的 `$release/dist/` 中的全部文件，移除旧版资源后再推送。推送 `main` 只更新源码。

自行托管时，仅上传本次机库实体目录的 `dist/` 静态内容，包括 `licenses.txt`。离线版、源码、截图和核验记录保留在本地。上线后，可在同一个终端用本次构建的机库核对自托管站点。把下方示例地址换成实际站点根地址，并保留末尾斜杠。

```sh
MECHAIDOLL_URL=https://example.org/ node source/test-hangar.mjs "$release"
```

## 名字的由来

MECHAIDOLL 把 Mecha、AI、Idol 和 Doll 四个词拼在一起。中文名「机偶工坊」中的「偶」，既是玩偶的偶，也是偶像的偶。

原创机甲系列叫 **AIDA（矮达）**。这个名字把「高达」中的「高」换成了「矮」。

## 授权范围

- 项目自有代码（含各机体的 JavaScript 建模脚本）、配置、技能、提示词和文档采用 [MIT](LICENSE)。[轮廓对照工具](source/compare/LICENSE)保留 ISC 许可。
- 四台示例机体的美术造型、模型、图纸、尺寸表、设定图、预览图和演示视频采用 [CC BY 4.0](ASSETS.md)。分享或改编这些素材时，请署名 **vv4k3r**，附上许可链接，保留相关声明并说明所作修改。
- 素材来源、依赖与随包许可证见[第三方许可说明](THIRD_PARTY_NOTICES.md)。
