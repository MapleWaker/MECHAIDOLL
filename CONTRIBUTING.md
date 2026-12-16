# Contributing to MECHAIDOLL · 参与机偶工坊

[English](#ways-to-help) · [中文](#如何参与) · [Commands / 验证命令](#checks)

## Ways to help

A useful contribution can be as small as a reproducible example. You can work on any of the following without sharing an account or API key.

The hangar, styles and worlds are three ways into MECHAIDOLL. A [style](source/templates/styles) or [world](source/templates/worlds) can be a complete contribution on its own. Keep shape and material rules in the style profile, and put history, factions and technology in the world profile. A machine can use both. Its drawings, assembly studies, paint and motion belong with that machine.

- **Inspect an existing model.** Build Kestrel and append `#motion?clip=sit&t=0.65&view=side` to its URL. Look at the knee plate G03 and front skirt D05 from several angles. Do the parts intersect, or does one simply hide the other? Report the time, view and neighboring frames. The automated check uses approximate bounds. You can do this without a model subscription.
- **Test a style rule.** Try the [Cangxiang brief](#style-experiment) below. Keep the task fixed and change one instruction. Share the exact input, style ID, model and version if known, number of attempts, and what changed. A single failed attempt is useful too. You can start with the [experiment template](.github/ISSUE_TEMPLATE/experiment.md).
- **Improve the shared [skill](.agents/skills/mechaidoll/SKILL.md).** Keep a one-off calibration in the machine’s notes. Put style-specific guidance in its profile. For a general skill change, explain when the rule helps and try it on another machine or with another model if you can. Add a regression test when the result can be measured.

When you propose a new design or a change to an existing shape, show numbered concepts and wait for the creator’s selection before modeling. Use a final image directly if the creator already chose it. Keep part IDs and paint saves compatible. Update both import and export logic and add tests when introducing persistent settings.

### Reporting and submitting

For bugs, include the version, machine ID, OS, browser, offline or hosted page, steps, expected result and observed result. Keep each change focused. Use a Chinese commit message describing what changed and why. List the commands you ran and any untested cases in the pull request.

Only include material you can redistribute. Record its source, changes and permissions in the [asset inventory](ASSETS.md) or [third-party notices](THIRD_PARTY_NOTICES.md). Exclude private references, credentials, account files, user saves, screenshots and test downloads from commits.

## 如何参与

一个能复现的问题就值得分享。无需提交账号或密钥。

机库、风格和世界观都是创作入口。你可以单独贡献一套[风格](source/templates/styles)或一份[世界观](source/templates/worlds)。轮廓和材质写入风格，时代、阵营和技术规则写入世界观。机体可以组合使用两者，设计图、装配实验、涂装和动作则随具体机体维护。

- **不花模型额度也能帮忙。** 构建红隼，在页面地址末尾加上 `#motion?clip=sit&t=0.65&view=side`。转动视角，检查膝甲 G03 和左前裙甲 D05 是互相遮挡还是发生了相交。记录动作进度、视角和相邻帧的表现。自动检查使用简化包围盒，需要目视复核。
- **验证风格规则。** 试用下方的[藏相示例](#style-experiment)。保留同一任务，每次只改一条描述，记录实际输入、风格 ID、可知的模型名称与版本、尝试次数及前后差异。只有一次失败记录也可以分享。可使用[实验模板](.github/ISSUE_TEMPLATE/experiment.md)。
- **完善共享的 [Skill](.agents/skills/mechaidoll/SKILL.md)。** 单台机体的标定依据写进机体笔记，特定风格的约束写入风格档案。修改通用 Skill 时，请说明适用场景，有条件可换机体或换模型复试。能自动判断的结果可加入回归测试。

新增机体或修改造型时，先展示带版号的概念图，等创作者选定后再建模。已有明确指定的定稿可以直接沿用。保持既有零件编号与涂装存档兼容。新增持久设置时同步更新导入、导出和回归测试。

### 反馈与提交

反馈问题时写明版本、机体编号、系统、浏览器、在线或离线入口、复现步骤、期望结果和实际表现。一次提交聚焦一项改动，用中文说明改动及原因。合并请求中列出验证过的命令和未覆盖的情况。

提交前请确保素材可以再分发，在[素材清单](ASSETS.md)或[第三方许可说明](THIRD_PARTY_NOTICES.md)中补充来源、改动与授权依据。请勿提交私人参考资料、密钥、平台登录文件、个人存档、截图和测试下载。

## Style experiment

```sh
node source/mech.mjs prompt CX-01 刑天 XINGTIAN 160 --style cangxiang
```

The command prints a brief locally. Can a viewer tell where the machine is looking without a separate head? Compare the shape of the load-bearing beam and the placement of the two lenses.

命令只在本地打印提示词。没有独立头部时，能否看出机体朝哪里看？对比承力梁的形状和两枚镜头的位置。更多示例见[社区复现实验](.agents/skills/mechaidoll/references/experiments.md)。

## Project map · 文件导航

| Area / 领域 | Entry points / 入口 |
| --- | --- |
| Hangar / 机库与导航 | [Home / 独立首页](source/home) · [Workbench / 工作台](source/index.html) · [Cards / 机体卡片](source/page.cjs) · [Hangar build / 合站](source/hangar.mjs) |
| Styles / 风格 | [Profiles / 造型规则](source/templates/styles) · [Comparison / 造型对照](source/templates/style-panel.js) · [Previews / 试装](source/templates/style-preview.js) |
| Worlds / 世界观 | [Profiles / 档案](source/templates/worlds) · [Editor / 编辑](source/templates/world-panel.js) · [Schema / 字段](source/templates/world-profile.mjs) · [Examples / 示例](.agents/skills/mechaidoll/references/styles.md#世界观库) |
| Workbench / 选件、涂装、导出 | [main.js](source/src/main.js) · [index.html](source/index.html) · [app.css](source/app.css) |
| Models / 组装与造型 | [kit.js](source/src/kit.js) · [model.js](source/src/model.js) · [KX-07](source/src/geometry.js) · [Other designs / 其他机体](models) |
| Motion / 动作与驾驶 | [motion](source/src/motion) · [flight](source/src/flight) |
| New machines / 新机体 | [templates](source/templates) · [mech.mjs](source/mech.mjs) · [Build guide / 制作手册](.agents/skills/mechaidoll/references/workflow.md) |
| Drawings, assembly and builds / 图纸、装配与构建 | [drawing](source/drawing) · [assembly](source/assembly/README.md) · [build.cjs](source/build.cjs) |

Rebuild after editing the sources. The build generates `MECHAIDOLL.html`, `dist/`, `artifacts/` and `source/src/embedded.js`. When changing Kestrel’s geometry, regenerate the matching model, dimensions and reference sheet using the [KX-07 instructions](README.zh-CN.md#共享工作台与红隼回归测试).

改源文件后重新构建。上述生成文件不直接编辑。修改红隼几何时，按[红隼回归说明](README.zh-CN.md#共享工作台与红隼回归测试)同步更新模型、尺寸和图纸。

## Checks

Run from the repository root with Node.js 24 and npm. The first check builds Kestrel, verifies its geometry and runs the unit tests. Rerun just the unit tests with `npm --prefix source run test:unit`.

在仓库根目录用 Node.js 24 和 npm 运行。以下命令安装依赖、构建红隼、核验几何并运行单元测试。

```sh
npm --prefix source ci
npm --prefix source run check
```

For changes to the shared workbench or build process, also run the following checks. Playwright uses locally installed Google Chrome. Drawing generation requires Chinese fonts. Leave `MECHAIDOLL_URL` unset for the offline checks. The final command builds the full hangar and runs Chrome against the [local server](http://127.0.0.1:8788/).

修改共享工作台或构建流程后，请追加下列检查。浏览器测试使用本机 Google Chrome，绘图需要系统中文字体。单机离线回归时清除 `MECHAIDOLL_URL`。最后一条命令会构建完整机库并在[本地服务](http://127.0.0.1:8788/)上运行 Chrome 验收。

```sh
npm --prefix source test
node source/motion.test.cjs
node source/motion-ui.test.cjs
npm --prefix source run test:workflow
npm --prefix source run dev
```

| Additional changes / 其他改动 | Checks / 验证 |
| --- | --- |
| Paint, styles or world settings / 涂装、风格或世界观 | `node source/style-ui.test.cjs` |
| Language and brief handoff / 语言切换与创作任务交接 | `node --test source/brief.test.mjs` and `MECHAIDOLL_URL=http://127.0.0.1:8788/ node source/language-ui.test.mjs` |
| Local study tool / 本地练习工具 | `node --test source/study/test.mjs` |
| Machine geometry / 机体造型 | `node source/mech.mjs check <ID>` and `node source/mech.mjs build <ID> --test` |
| Hangar or shared machine features / 机库或跨机体功能 | [Hangar build and browser tests / 机库合站与浏览器测试](README.zh-CN.md#构建和发布机库) |
| Kestrel assembly / 红隼实体装配 | `npm --prefix source run test:assembly` · `npm --prefix source run dev:assembly` · [R03](source/assembly/README.md) |
