# MECHAIDOLL · 机偶工坊

[English](README.md) · [快速开始](#快速开始) · [机库](#机库) · [风格](#选择与开发风格) · [新建机体](#制作下一台机甲) · [工作台](#工作台使用) · [参与贡献](CONTRIBUTING.md#如何参与) · [版本记录](CHANGELOG.md) · [授权范围](#授权范围)

MECHAIDOLL 机偶工坊是 <a href="https://www.maplewaker.com/"><img src="source/templates/maplewaker.svg" width="20" height="20" align="absmiddle" alt=""> 枫唤 MapleWaker</a> 旗下的开源 3D 机甲创作工具。你可以在浏览器里拆解原创机甲、设计涂装和编排动作。

**[在线体验六机机库](https://maplewaker.github.io/MECHAIDOLL/)** · 点击左上角「机库」切换机体，或直接[观看岚翎展翼](https://maplewaker.github.io/MECHAIDOLL/ay-05.html#motion?clip=fly)。

**我们希望机甲之于 3D 游戏，就像像素画之于 2D 游戏。**

几组色块就能勾勒出一个像素角色。在 3D 里，几块装甲和一组会动的零件也能赋予机甲鲜明的个性。只看背影，你就能凭双环推进器认出澜鲸，凭层叠的羽翼认出岚翎。

<p align="center">
  <a href="models/AY-05/AY-05-demo.mp4?raw=true"><img src="models/AY-05/AY-05-preview.webp" width="96%" alt="岚翎在工作台上拆解、重组、换色和展翼，随后进入训练场穿环试飞"></a><br>
  <strong>AY-05 岚翎</strong> · <a href="models/AY-05/AY-05-demo.mp4?raw=true">观看完整实机演示</a> · 27.5 秒 · 1080p60 · MP4
</p>

可以先体验机库里的六台机甲，也可以用 [`$mechaidoll` 技能](.agents/skills/mechaidoll/SKILL.md) 设计自己的机甲。选定概念图后，用 JavaScript 定义参数化零件和关节，再到 Three.js 工作台里检查它们如何联动。

> [!TIP]
> 设计新机体时，建议搭配使用 **Astra6.3 + nano banana3**，以获得更好的创作效果。离线体验已有机体无需 AI 账号或 API 密钥。

## 快速开始

<p align="center">
  <a href="models/KX-07/KX-07-Concept.jpg"><img src="models/KX-07/KX-07-Concept.jpg" width="66%" alt="KX-07 红隼概念图，包含正面、侧面、背面和拆解示意"></a>
  <a href="models/KX-07/KX-07-Reference.png"><img src="source/fallback.png" width="29%" alt="KX-07 红隼三维模型的装配效果"></a>
</p>
<p align="center">
  <strong>KX-07 红隼</strong> · 机高 160 mm · 96 个涂装组<br>
  <a href="models/KX-07/KX-07-Concept.jpg">设定图</a> · <a href="models/KX-07/KX-07-Reference.png">基准图</a> · <a href="models/KX-07/KX-07.glb">GLB 模型</a> · <a href="models/KX-07/KX-07-Parts.csv">CSV 尺寸表</a>
</p>

安装 Node.js 24 和 npm，在项目根目录运行以下命令。

```sh
npm --prefix source ci
npm --prefix source run build
```

用支持 WebGL 2 的浏览器打开根目录的 **`MECHAIDOLL.html`**。这个文件可以单独复制到其他设备上离线使用。构建还会生成用于静态托管的 `dist/` 目录。两者默认都只包含 KX-07 红隼。当前版本见 [source/package.json](source/package.json)。

第一次打开工作台，可以从红隼的左肩甲开始。

1. 在「左臂」中选中 `E04` 肩甲前板，给它换一种颜色。
2. 拖动「拆解度」滑杆，观察前板如何与肩甲内框分离。
3. 打开「设计图 → 零件详图」，查看前板的当前涂装和装配尺寸。
4. 选择「导出 → 保存涂装」，将配色保存为 JSON 文件。

[备份与恢复存档](#备份与恢复存档) · [编排动作](#动作试玩) · [试飞与对战](#第三人称驾驶与单人战斗) · [构建六机机库](#构建和发布机库) · [运行回归测试](#共享工作台与红隼回归测试)

## 机库

六台机体的设计高度均为 160 mm。点击机体名称查看装配数据或建模笔记。

| 机体 | 涂装组 | 值得一试 | 设定图 |
| --- | ---: | --- | --- |
| [KX-07 红隼](#首台机体-kx-07-红隼) | 96 | 对照基准图，拆看肩甲顶盖、前板和内框。 | [初始设定](models/KX-07/KX-07-Concept.jpg) |
| [DS-02 澜鲸](models/DS-02/notes.md) | 126 | 转到背面，分别调整双推进器的转向和喷口瓣甲的开合。 | [第三版](models/DS-02/concept.jpg) |
| [GL-03 镇岳](models/GL-03/notes.md) | 110 | 给胸前三峰山纹上色，再拆看背后铜镜的乳钉和碧玉镜钮。 | [陶釉](models/GL-03/concept.jpg) |
| [QF-04 青钛剑仙](models/QF-04/notes.md) | 127 | 分别涂装云弧胸甲和内外襟，查看腰间的双股束绳、碧玉环与山水纹。 | [02B 定稿](models/QF-04/master-02B.png) · [三视图](models/QF-04/concept.png) |
| [AY-05 岚翎](models/AY-05/notes.md) | 169 | 在「背包」里选取十二片羽翼和白色羽尖，观察展翼时的联动。翼展 275.59 mm。 | [03 定稿](models/AY-05/concept.png) |
| [SF-06 绯曜](models/SF-06/notes.md) | 171 | 分别涂装日轮聚光镜和铜环，观察霞光晶片随上下翼收展。翼展 262.50 mm。 | [01A 定稿](models/SF-06/concept.png) |

### 单独构建一台机体

完成[快速开始](#快速开始)后，安装 Google Chrome 和中文字体。以下命令构建岚翎并运行浏览器测试。构建其他机体时，替换命令中的编号即可。

```sh
node source/mech.mjs build AY-05 --test
```

构建成功后，打开 `artifacts/AY-05/latest/MECHAIDOLL.html`，在地址末尾加上 `#motion?clip=fly` 即可观看岚翎展翼。要对照模型与概念图的轮廓，先运行 `npm --prefix source/compare ci`，再给构建命令加上 `--compare`。

在[六机合站版](#构建和发布机库)中，点击工作台左上方的「机库」即可切换机体。新页面会恢复该机体的涂装。视角、选件、拆解进度与撤销历史只在当前页面保留。

## 选择与开发风格

风格描述轮廓、分件和材质。五种内置风格都不限定头身比、肩宽或站距。高挑的巡检机和低矮的勘探机可以使用同一种装甲风格。

> [!TIP]
> **为游戏设计机甲时，建议试试 SD（Super Deformed）比例。** 头部稍大、身体紧凑的机甲，在俯视或远景镜头下往往更协调。选稿时，把两版机体缩到游戏中的实际显示大小，比较哪一版更容易看清朝向和动作。

在工作台顶部点击「风格」。手机上点击「设计图」左侧的色卡按钮。用 `node source/mech.mjs style list` 可列出本地风格及其 ID。

| 风格与 ID | 造型特征 | 示例机体 |
| --- | --- | --- |
| [棱甲](source/templates/styles/facet.json)（默认）<br>`facet` | 外扩肩线、分层装甲、平面切角 | 红隼、澜鲸、岚翎、绯曜 |
| [流线](source/templates/styles/streamline.json)<br>`streamline` | 水滴形舱体、连续曲面、贴身肩甲 | 暂无 |
| [陶釉](source/templates/styles/glaze.json)<br>`glaze` | 白瓷盖罐的圆肩与圈足、瓷白釉面、黄铜关节 | 镇岳 |
| [青锋](source/templates/styles/qingfeng.json)<br>`qingfeng` | 青钛叠甲、霜银切边、后掠裙甲 | 青钛剑仙 |
| [藏相](source/templates/styles/cangxiang.json)<br>`cangxiang` | 取形于中国神话，眉眼藏在承力梁下，肩翼或机身留出透空的轮廓 | 暂无 |

### 对比风格

正视图有三种查看方式。测量线和读数随画面更新，切换视图会保留工作台的模型、涂装和拆解进度。

- **风格机体**展示采用所选风格的机体，同风格优先显示本机。在合站版中，可从正视图上方的下拉框选择其他机体，点「打开工作台」在新标签页查看模型。
- **本机试装**预览内置风格的材质，保留当前机体的比例和分件。单机版也可试装其他风格。例如，选「藏相」可预览深青金属、旧铜关节与朱红点色。
- **本机原样**按当前涂装显示组装态，方便与试装效果对照。

### 自定义风格

在风格面板中新建或复制风格。需要限定体形时，可以设置比例范围，再用「本机试装」预览变化。只有文字说明时，试装会提示并显示当前机体。手动载入的图片和标点保留在「载入图」中，切换风格只更新对照标准。

将风格导出为 JSON 后，用 `node source/mech.mjs style import <文件路径>` 加入项目。如果自定义风格与内置风格的 ID 相同，选择标有「自定义」的那一项，点「复制为新风格」换用新 ID 后再导出。也可以让 `$mechaidoll` 开发和登记独立风格。详见[风格库使用指南](.agents/skills/mechaidoll/references/styles.md)。

运行 `node --test source/styles.test.mjs` 验证风格库流程。构建后运行 `node source/style-ui.test.cjs` 验证主界面和存档。

## 制作下一台机甲

在支持[项目技能](.agents/skills/mechaidoll/SKILL.md)的工具中，可以直接提出以下请求。手动操作时，按下方步骤和[制作手册](.agents/skills/mechaidoll/references/workflow.md)执行。

> 用 `$mechaidoll` 设计一台雾蓝色的湿地巡检机甲「苍鹭」，编号 ML-02，机高 180 mm。先给我看带版号的概念图，等我选定后再做分件模型、基准图和涂装网页。

### 1. 预览提示词并选稿

在项目根目录运行以下命令。`prompt` 只在本地输出文字，不创建文件，也不调用生图服务。

```sh
node source/mech.mjs prompt ML-02 苍鹭 HERON 180 --style facet
```

将 `--style` 后的值换成其他[风格 ID](#选择与开发风格)即可预览不同方案。例如，运行 `node source/mech.mjs prompt CX-01 刑天 XINGTIAN 160 --style cangxiang` 可查看「藏相」的提示词。

补全任务、造型和配色等细节，用生图工具生成带版号的概念图。**等创作者选定版本后再创建机体。** 修图后需展示新版并重新确认。已有明确指定的定稿时，可直接沿用。

### 2. 创建草模并按定稿建模

使用与选稿时相同的机体编号和风格 ID。已安装主工程依赖时，可以跳过第一条命令。

```sh
npm --prefix source ci
node source/mech.mjs new ML-02 苍鹭 HERON 180 --style facet
```

命令会在 `models/ML-02/` 下创建可编辑的 30 组零件草模。`style.json` 保存创建时的风格规则。将定稿原图按实际格式保存为 `concept.jpg` 或 `concept.png`，把实际提示词写入 `prompt.txt`，再按定稿修改 `geometry.js`。

新双足机体默认使用 `"motion": "auto"`。例如，`bind(forearm, 'fore', elbowPin)` 让前臂绕已有肘轴转动，`bind(cover, 'fore')` 让盖板跟随前臂。构建时会自动换算轴心、归集编号和确定鞋底。详见[动作标定与验收](.agents/skills/mechaidoll/references/motion.md)。

### 3. 核验并构建

安装 Google Chrome 和中文字体后，先检查机体，再构建并运行浏览器测试。

```sh
node source/mech.mjs check ML-02
node source/mech.mjs build ML-02 --test
```

构建成功后，`artifacts/ML-02/latest/` 指向本次生成的目录，包含静态站、离线网页、GLB、尺寸表、基准图和核验记录。每次成功构建都会保留一个新版本。若构建失败，`latest` 仍指向上次成功的版本。

完成标定后，可运行 `npm --prefix source/compare ci` 安装对照工具，再在构建命令末尾加上 `--compare`，检查模型投影与概念图的轮廓差异。数字模型的尺寸仅供建模参考，实体装配与制造公差需要另行验证。

## 工作台使用

| 操作 | 使用方法 |
| --- | --- |
| 选取零件 | 点击模型或展开左侧零件列表。点眼睛图标切换可见性，双击零件可单独查看。手机上使用底部的「零件」和「涂装」按钮。 |
| 调整视角 | 拖动旋转，滚轮或双指缩放，右键拖动平移。按 `0` 恢复默认视角。 |
| 拆解与组装 | 点击「拆解视图」或「组装视图」，拖动「拆解度」滑杆查看中间状态。 |
| 涂装 | 选择颜色、输入 HEX 色值或调整表面材质。「同色联动」按出厂主色同步上色，小型紧固件及标识保留细节色。 |
| 查看图纸 | 打开「设计图」，切换建模基准图、概念设定图和零件详图。零件详图显示当前涂装与装配尺寸。 |
| 导出文件 | 「导出」菜单提供 PNG 视图、GLB 模型、CSV 尺寸表和涂装 JSON。常规 GLB 包含全部零件，位置以当前拆解进度为准。[动作试玩](#动作试玩)另支持导出动画 GLB。 |
| 关于机偶工坊 | 点击左上角的 MECHAIDOLL 标志，查看当前版本和项目组织。联网后可在新标签页打开枫唤官网。 |

零件颜色和材质按机体独立保存。自定义风格可在同一浏览器的同一站点跨机体使用。「风格」面板支持导入和导出 JSON，也可以下载设定提示词。

### 备份与恢复存档

MECHAIDOLL 首次打开时使用出厂设置，之后只自动读取本项目在当前浏览器中的存档。更换设备、浏览器、站点或离线文件前，请先导出备份。恢复涂装和动作时，打开对应编号的机体，再导入备份文件。确认恢复成功后再清理原数据。

涂装备份按零件编号记录颜色和材质。单个动作文件的格式标识为 `MECHAIDOLL.Motion`，包含草稿和收藏的完整备份为 `MECHAIDOLL.MotionBook`，两者的格式版本均为 1。

| 内容 | 备份 | 恢复 |
| --- | --- | --- |
| 每台机体的涂装 | 导出 → 保存涂装 | 导出 → 载入涂装 |
| 动作草稿和收藏 | 动作试玩 → 自编 → 动作收藏 → 备份全部 | 动作试玩 → 自编 → 导入。导入完整备份会替换当前草稿和收藏 |
| 自定义风格 | 在「风格」中选中自定义风格，逐个导出 JSON | 在「风格」中导入 JSON。若 ID 已存在，请先核对内容 |

## 第三人称驾驶与单人战斗

在工作台点「战斗试玩」进入整备页，拖动机体可转动预览。选好机体后，点「试飞」进入穿环训练，也可以选择「射击练习」或「AI 对战」。在场内点右上角的返回箭头，或暂停后点「返回整备」，就能用当前机体切换模式。驾驶沿用工作台涂装，返回工作台时保留当前页面的选件与拆解进度。

六机机库可在整备页直接换机，单机 `MECHAIDOLL.html` 只含本机。换机会加载另一台机体的页面，整备和对局数据不跨页面保存。静态站点用 `ay-05.html#battle` 直达岚翎整备页，单独构建时用 `index.html#battle`。旧的 `#flight` 链接仍可直接进入试飞，退出时回到工作台。

- **射击练习**　不限时。巡游、重卫和飞梭会移动、闪避和重生，练习时不会还击。右键锁定当前视角附近的目标，左键持续攻击。击破后用 Q 选择下一架。建筑能遮挡攻击，长时间失去视线会解除锁定。
- **AI 对战**　90 秒内击败 12 架训练机，消耗完 3 次出击机会或超时判负。每击败 4 架，下一阶段敌机的攻击和重生压力都会提高。敌机蓄力时可横移或升空躲避。连续受击会失衡倒地，复起有短暂保护。4 秒内连续击破可加分，结算显示击败数、得分、用时和命中率。
- **装备**　整备时可选择增幅、轻量或装甲组件，另有四种能量配色。局内可在瞬发的弧光束、带飞行时间的星脉连射和近身横斩的流光刃之间切换。两件远程装备耗尽后各自回充，流光刃在锁定近处目标时能自动突进。
- **穿环训练**　沿中线冲过第一环，按住空格爬升，松开后悬停。橙色是当前环，浅蓝色预告下一环。首次移动开始计时，穿过八环后定格成绩，仍可自由驾驶。穿环补给 20 点能量。所有模式中落地可回充，耗尽时失去动力并下落，回充至 22 点后可再次推进。

| 机体 | 驾驶特点 |
| --- | --- |
| AY-05 岚翎 | 空中能耗低，爬升快 |
| KX-07 红隼 | 远程装备回充时间短 |
| DS-02 澜鲸 | 持续推进消耗低 |
| GL-03 镇岳 | 耐久高，受击后较难倒地 |
| QF-04 青钛剑仙 | 光刃突进距离和伤害提升 |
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

训练场按 120 Hz 固定步长计算，最高离地面基准 47 m。场地按机高 2.4 m 换算，碰撞采用机身和建筑的简化边界，羽尖不单独参与碰撞。以 Node.js 24 和 Chrome 在仓库根目录运行以下测试，首次构建先按下方工作台说明安装主工程依赖。

```sh
node source/mech.mjs build AY-05 --test
node --test source/flight*.test.mjs
node source/flight-ui.test.cjs "$(realpath artifacts/AY-05/latest)"
```

按下方「构建和发布机库」完成本次六机合站后，运行 `node source/battle-ui.test.cjs "$(realpath artifacts/hangar/latest)"` 核对六机出击、触控、胜负结算与返回工作台。截图在 `artifacts/flight-check-*/` 和 `artifacts/battle-check-*/`。

## 动作试玩

点击顶部「动作试玩」或在页面地址后加 `#motion`。在机库版用 `ay-05.html#motion?clip=fly` 查看岚翎展翼，或用 `sf-06.html#motion?clip=fly` 体验绯曜飞行。启用系统「减少动态效果」时，进入后先停在第一帧。

- **直接玩**　动作库分六类，共 38 组基础动作。按 1 至 5 切换行走、奔跑、跳跃、挥手和巡视，空格暂停，拖进度条定格，速度可选 0.25 至 1.5 倍。「叠加动作」可单独换手臂和头部动作。声音默认关闭，点扬声器开启。
- **机构联动**　带可动附件的机体在「姿态」中增加第 39 组预设。转到背面看岚翎逐羽后掠、绯曜上下翼合拢，或从侧面看澜鲸的推进器转向。关节面板上方有三档按钮和连续滑杆，澜鲸还能单独选「喷口瓣甲」。调好后点「记一帧」编排动作。「恢复站姿」回到装配位置。
- **驾驶**　按 WASD 或点「自由驾驶」。Shift 奔跑，空格跳跃。手机用左侧摇杆和右侧跳跃键。开启「平移」可固定朝向侧移、后退。可切换平地、斜坡、台阶和矮障。点「轻推」或按 B 观察重心调整，连续推两次可让机体倒地再起身。
- **摆姿**　拖手掌让肩、肘、腕一起跟随，拖脚可抬腿，拖空白处转视角。选关节调角度，「镜像」同步左右。「锁脚」后移动腰部，或固定一只手再调身体。腕、踝、肩和腰可展开更多调节项，具体取决于分件。「恢复站姿」清除当前姿势和锁定。
- **自编**　摆好姿势点「记一帧」，也可暂停预设取帧。两帧起可循环试播。输入「边走边挥手，然后点头」可将动作库名称组合成关键帧。用拖动、长按拖动或键盘左右键排序，选帧后可调段长、过渡曲线与贝塞尔控制柄。改姿势后点「更新」写回。最多 32 帧，每段 0.2 至 3 秒。支持撤销、重做。
- **保存与迁移**　草稿和最多 12 组收藏按机体自动存入本机浏览器，独立于涂装。用「备份全部」跨设备保留草稿与收藏。导入备份会替换当前内容，可撤销。单个动作 JSON 和 BVH 追加到草稿，文件上限 4 MB。跨机体按腿长换算位移。BVH 按常见英文骨名映射相对首帧的局部旋转，抽取最多 32 帧，不导入根位移。
- **导出和返回**　顶部「导出」可保存 PNG、当前姿势的静态 GLB，或将选中的预设及其叠加动作、自编序列导出为动画 GLB。动画记录机体和连杆随时间的变换。道具、声音、镜头、路面和实时驾驶留在网页中。再次点「动作试玩」或按 Esc 回到工作台。

六台机体共用 14 个主关节、30 个主轴。运动计算从装配态和实际足部网格出发，按可用的腿长求解落脚点。质量和惯性由几何与材料估算。装甲限位使用简化包围盒，极端姿势仍可能相交。跨机体导入或叠加后应复查接触和间隙。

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

浏览器回归默认打开根目录的 `MECHAIDOLL.html`。可用静态文件服务器预览 `dist/`，再用 `MECHAIDOLL_URL` 指定测试站点。核验脚本检查 GLB、尺寸表与完全拆解时的投影间距。

`test:workflow` 在临时目录中检查提示词预览、草模创建、涂装隔离、固定布局、重复编号与构建失败恢复。测试不调用生图服务或发布站点。

### 更新红隼几何与图纸

修改红隼原型几何后，按以下顺序同步模型与图纸。

1. 运行 `npm --prefix source run generate`，核对生成的投影和尺寸数据。
2. 用 `source/drawing/sheet.png` 更新 `models/KX-07/KX-07-Reference.png`，用 `source/drawing/iso.png` 更新 `source/fallback.png`。
3. 重新构建并运行上方回归测试。

如需与红隼原图比较，运行 `npm --prefix source/compare ci` 安装对照工具，再运行 `node source/mech.mjs build KX-07 --test --compare` 在独立目录中生成对照结果。

## 构建和发布机库

以下命令适用于带有 `realpath` 的 Bash 或 Zsh 环境。需要 Node.js 24、Google Chrome 和中文字体。每条命令成功后再继续。合站命令要求传入本次构建的实体目录。第一项 KX-07 对应根路径，其他机体使用小写编号和 `.html` 后缀。

```sh
set -e
npm --prefix source ci
npm --prefix source/compare ci
node source/mech.mjs build KX-07 --test --compare
node source/mech.mjs check DS-02
node source/mech.mjs build DS-02 --test --compare
node source/mech.mjs check GL-03
node source/mech.mjs build GL-03 --test --compare
node source/mech.mjs check QF-04
node source/mech.mjs build QF-04 --test --compare
node source/mech.mjs check AY-05
node source/mech.mjs build AY-05 --test --compare
node source/mech.mjs check SF-06
node source/mech.mjs build SF-06 --test --compare
node source/hangar.mjs "$(realpath artifacts/KX-07/latest)" "$(realpath artifacts/DS-02/latest)" "$(realpath artifacts/GL-03/latest)" "$(realpath artifacts/QF-04/latest)" "$(realpath artifacts/AY-05/latest)" "$(realpath artifacts/SF-06/latest)"
release="$(realpath artifacts/hangar/latest)"
node source/test-hangar.mjs "$release"
```

合站会检查版本、资源摘要、入口冲突，在 Chrome 桌面与模拟触屏中测试选机、拆解、风格、图纸和涂装隔离。核验成功后才更新 `artifacts/hangar/latest`。根目录 `dist` 仅供红隼单机回归，直接发布会丢失机库入口。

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
- 六台示例机体的美术造型、模型、图纸、尺寸表、设定图、预览图和演示视频采用 [CC BY 4.0](ASSETS.md)。分享或改编这些素材时，请署名 **vv4k3r**，附上许可链接，保留相关声明并说明所作修改。
- 素材来源、依赖与随包许可证见[第三方许可说明](THIRD_PARTY_NOTICES.md)。
