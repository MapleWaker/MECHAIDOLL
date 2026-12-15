---
name: mechaidoll
description: Design original mecha in MECHAIDOLL, refine style profiles across AI models, and build or validate articulated Three.js models. 用于机偶工坊的原创机甲设定、概念图选稿、分件建模、拆解涂装、关节动作与社区复现实验。
---

# MECHAIDOLL · 机偶工坊

**新建机体或修改已有造型时，先展示带版号的实际概念图，等用户明确选定后再建模。** 选定前只准备和迭代候选稿，不执行 `new`、修改正式机体或构建该机体的交付物。组合不同稿件、变更造型或修图后展示新版并重新确认。风格选择、灵感图和文字认可都不足以确定造型。

用户明确指定已有定稿或沿用已确认的图时，核对版本后直接使用。只做风格、分析偏差、调动作或维护工作台且不改外形时，按任务范围处理。仅测试草模流程时无需生图，按[制作手册](references/workflow.md)标明测试用途。

## 选择入口

在包含 `source/mech.mjs` 和 `.agents/skills/mechaidoll/` 的项目根目录执行命令。技能通过符号链接加载时，沿实际技能目录向上三级找到同一仓库。先看仓库约定、版本与当前改动。使用 Node.js 24，预览提示词和检查风格无需安装依赖。建模前按需运行 `npm --prefix source ci`，构建和网页验收需 Chrome，图纸需要中文字体。

- **设计原创机甲**。从[制作手册](references/workflow.md)第 1 节开始。先提取任务、轮廓、配色、附件和交付范围。未指定时可拟定编号与名称，默认机高 160 mm。保留已有编号，新机体各自放进 `models/<ID>/`。KX-07 红隼的特例在 `source/src/`，其他机体独立标定与存档。
- **开发或比较风格**。查看[风格库](references/styles.md)和 `node source/mech.mjs style list`。默认采用[棱甲](references/style.md)。内置风格不预设头身比例，按机体任务与用户要求设计体形，以选定的概念图为准。复现已有机体时查阅其 `style.json` 与实际提示词。只要求风格时交付独立 JSON 与示例。跨模型尝试或提交失败案例时按[复现实验](references/experiments.md)记录变量、证据与适用范围。
- **标定关节或修改动作**。读[双足动作](references/motion.md)，有可动附件时参照[机械关节与联动](references/mechanisms.md)。只调运动时保留原图、装配外形与涂装编号。

## 从提案到选稿

为游戏设计机甲且用户未指定体形时，可建议试试 [SD 比例](references/styles.md#游戏机甲的比例建议)。把比例作为单机选项，保留内置风格的通用规则。已有明确比例或定稿时沿用用户的选择。

用未占用的编号输出提示词草稿。已有机体改造型时保留原目录，从原稿与本机规则另拟候选。

```sh
node source/mech.mjs prompt ML-02 苍鹭 HERON 180 --style facet
```

把灵感转成可描述的结构与材质，独立设计剪影、传感器和任务附件。逐项确定固定座、活动件、轴心或导轨、收展空间和动作顺序，在提示词中补足任务特征与分件缝。借鉴风格时保留新机体的原创身份，公开示例只使用有权分发的素材。

按用户指定渠道或当前可用的图像工具出图。没有可用工具时，交付完整提示词并说明还需定稿图，保留选稿步骤。探索时可用一张带编号的多款对照图，需要标定时用同机同姿态三视图。展示各版差异，选图不明确时等用户决定。只做概念设计时交付到此。

## 定稿后建模与验证

1. 新机体按确认参数运行 `node source/mech.mjs new ML-02 苍鹭 HERON 180 --style facet`。保留真实格式的 `concept.jpg` 或 `concept.png`、实际提示词、选定版号与来源。在「风格」中测量可见比例，按手册第 2 节记录像素标定、遮挡假设和视图冲突。
2. 按定稿重做 `geometry.js` 的轮廓、面部、关节、装甲分界与背面，补齐 `machine.json` 的色板和默认零件。30 组草模只用于起步。双足机体保留 `"motion": "auto"`。用 `bind(forearm, 'fore', elbowPin)` 复用几何轴件，盖板只需 `bind(cover, 'fore')`。特殊底盘先检查模块与运动模板是否适用。
3. 可动附件用 `kit.js` 的 `mechanism` 声明稳定的功能 ID、父子关系和行程。独立运动的外壳单独分件。让同一轴带动的零件共用绑定。
4. 运行 `node source/mech.mjs check ML-02` 和 `node source/mech.mjs build ML-02 --test`。有概念图和标定时安装 `npm --prefix source/compare ci` 并在构建命令加 `--compare`。按手册第 4 节比对真实投影、拆解图、涂装、接地和间隙。宽翼另查装配层次与转向取景。有可动附件时检查 `checks/report.json` 中的 `motion.mechanisms` 和 `checks/motion.png`，逐项试 0%、50%、100%，再试联动、叠加、恢复站姿和动画 GLB 回读。修改共享流程时另跑红隼和工作流回归。
5. 只交付本次成功构建的 `artifacts/<ID>/latest/` 指向的实体目录。报告机高、可涂装组数、核验结果和推定部位。几何一致性、对定稿的还原程度和实物制造条件分开说明。仅在用户要求上线时按手册第 5 节发布。
