# Contributing to MECHAIDOLL · 参与机偶工坊

[English](#ways-to-help) · [Submit a design](#submit-a-design) · [中文](#如何参与) · [申请官网收录](#申请官网收录) · [Commands / 验证命令](#checks)

## Ways to help

Start on the [home page](https://maplewaker.github.io/MECHAIDOLL/?lang=en). Choose **Create**, describe your idea and select **Copy creation prompt**. Paste it into an agent that can work with local files and run commands. The prompt covers setup. For setup alone, choose **Guide → Copy setup prompt**. The [quick start](README.md#quick-start) also has prompts you can copy directly.

Creators and maintainers use the same [`$mechaidoll` skill](.agents/skills/mechaidoll/SKILL.md). Your agent prepares the project, writes the code and tests it locally. You direct the design and choose which version to keep. [Submission](#submit-a-design) is optional.

The hangar, styles and worlds are three ways into MECHAIDOLL. A [style](source/templates/styles) or [world](source/templates/worlds) can be a complete contribution on its own. Keep shape and material rules in the style profile, and put history, factions and technology in the world profile. A machine can use both. Its drawings, assembly studies, paint and motion belong with that machine.

- **Inspect an existing model.** Build Gyrfalcon and append `#motion?clip=sit&t=0.65&view=side` to its URL. Look at the knee plate G03 and front skirt D05 from several angles. Do the parts intersect, or does one simply hide the other? Report the time, view and neighboring frames. The automated check uses approximate bounds. You can do this without a model subscription.
- **Test a style rule.** Try the [Cangxiang brief](#style-experiment) below. Keep the task fixed and change one instruction. Share the exact input, style ID, model and version if known, number of attempts, and what changed. A single failed attempt is useful too. You can start with the [experiment template](.github/ISSUE_TEMPLATE/experiment.md).
- **Improve the shared [skill](.agents/skills/mechaidoll/SKILL.md).** Keep a one-off calibration in the machine’s notes. Put style-specific guidance in its profile. For a general skill change, explain when the rule helps and try it on another machine or with another model if you can. Add a regression test when the result can be measured.

When you propose a new design or a change to an existing shape, show numbered concepts and wait for the creator’s selection before modeling. Use a final image directly if the creator already chose it. Keep part IDs and paint saves compatible. Update both import and export logic and add tests when introducing persistent settings.

### Reporting and submitting

For bugs, include the version, model ID, OS, browser, offline or hosted page, steps, expected result and observed result. Keep each change focused. Use a Chinese commit message describing what changed and why. List the commands you ran and any untested cases in the pull request.

Only include material you can redistribute. Record its source, changes and permissions in the [asset inventory](ASSETS.md) or [third-party notices](THIRD_PARTY_NOTICES.md). Exclude private references, credentials, account files, user saves, screenshots and test downloads from commits.

## Submit a design

When you want to share a finished mecha, style or world, send your agent a **separate** instruction. Choose **Guide → Copy submission prompt** on the [home page](https://maplewaker.github.io/MECHAIDOLL/?lang=en), or copy the text below into the conversation where you made the work. If you have several designs, name the one to submit.

```text
Please submit just the current work for inclusion on the official MECHAIDOLL site.
Use the project’s $mechaidoll skill. Check the files, run the relevant local checks and verify asset credits and redistribution rights. Exclude private files and unrelated changes.
For a mecha, verify the work number and model ID. Ask me for a public handle if the model needs one. Run node source/mech.mjs catalog with the model ID before submitting.
Commit only this work and push it to a dedicated branch under my GitHub account. Use my fork if needed.
Open a pull request against the main branch of https://github.com/MapleWaker/MECHAIDOLL and return its link.
Leave merging and site publication to the maintainers.
```

**Choose how to sign your mecha.** Each creator can start at `001`, for example `sky-works/001`. Choose a lasting public handle of 1–39 lowercase ASCII letters or digits, with optional single hyphens between groups. It need not match a GitHub account. The agent must never infer it from a private username. A revision keeps its model ID, author and work number. A variant gets a new model ID and work number. **Derived from** records the original model ID. Standalone styles and worlds keep their profile IDs.

Your agent uses your authorized GitHub account to submit the work and fills out the [submission template](.github/pull_request_template.md) with the identifiers, changes, files, local preview instructions, checks and asset credits. If your only copy is a browser save, export it and attach the JSON to your message.

Only the [original repository’s maintainers](https://github.com/MapleWaker/MECHAIDOLL) decide what to merge and publish. Accepted work appears on the site after they include the mecha in the default hangar or the profile in its library and publish a release.

## 如何参与

在[首页](https://maplewaker.github.io/MECHAIDOLL/)点「开始创作」，写下想法，点「复制创作提示词」。粘贴给能读写本地文件、运行命令的 Agent 即可，提示词已包含环境准备。只想先搭好环境，可以点「创作指南 → 复制环境提示词」。[快速开始](README.zh-CN.md#快速开始)里也有可直接复制的示例。

创作者和维护者使用同一份 [`$mechaidoll` 技能](.agents/skills/mechaidoll/SKILL.md)。Agent 负责准备项目、编写代码和本地自测。你决定设计方向和选用哪一稿。是否[投稿](#申请官网收录)由你决定。

机库、风格和世界观都是创作入口。你可以单独贡献一套[风格](source/templates/styles)或一份[世界观](source/templates/worlds)。轮廓和材质写入风格，时代、阵营和技术规则写入世界观。机体可以组合使用两者，设计图、装配实验、涂装和动作则随具体机体维护。

- **不花模型额度也能帮忙。** 构建白隼，在页面地址末尾加上 `#motion?clip=sit&t=0.65&view=side`。转动视角，检查膝甲 G03 和左前裙甲 D05 是互相遮挡还是发生了相交。记录动作进度、视角和相邻帧的表现。自动检查使用简化包围盒，需要目视复核。
- **验证风格规则。** 试用下方的[藏相示例](#style-experiment)。保留同一任务，每次只改一条描述，记录实际输入、风格 ID、可知的模型名称与版本、尝试次数及前后差异。只有一次失败记录也可以分享。可使用[实验模板](.github/ISSUE_TEMPLATE/experiment.md)。
- **完善共享的 [Skill](.agents/skills/mechaidoll/SKILL.md)。** 单台机体的标定依据写进机体笔记，特定风格的约束写入风格档案。修改通用 Skill 时，请说明适用场景，有条件可换机体或换模型复试。能自动判断的结果可加入回归测试。

新增机体或修改造型时，先展示带版号的概念图，等创作者选定后再建模。已有明确指定的定稿可以直接沿用。保持既有零件编号与涂装存档兼容。新增持久设置时同步更新导入、导出和回归测试。

### 反馈与提交

反馈问题时写明版本、机体 ID、系统、浏览器、在线或离线入口、复现步骤、期望结果和实际表现。一次提交聚焦一项改动，用中文说明改动及原因。合并请求中列出验证过的命令和未覆盖的情况。

提交前请确保素材可以再分发，在[素材清单](ASSETS.md)或[第三方许可说明](THIRD_PARTY_NOTICES.md)中补充来源、改动与授权依据。请勿提交私人参考资料、密钥、平台登录文件、个人存档、截图和测试下载。

## 申请官网收录

愿意分享完成的机体、风格或世界观时，再**单独**发出投稿指令。可以在[首页](https://maplewaker.github.io/MECHAIDOLL/)点「创作指南 → 复制投稿提示词」，也可以把下面这段发到创作时使用的 Agent 对话里。有多件作品时，写明这次要提交的名称或编号。

```text
请只为当前作品申请 MECHAIDOLL 官网收录。
使用项目里的 $mechaidoll 技能，检查改动文件，完成相关自测，核对素材署名和再分发许可。排除私人文件和无关改动。
若投稿的是机体，请核对作品号和机体 ID。需要补署名时，请先向我确认公开署名。投稿前用实际机体 ID 运行 node source/mech.mjs catalog ID。
只提交这件作品的相关文件，推送到我 GitHub 账号下的独立分支。需要时使用我的个人仓库副本。
向 https://github.com/MapleWaker/MECHAIDOLL 的 main 分支发起 Pull Request，把链接发给我。
请勿代为合并或上线，这两项交由主仓库维护者决定。
```

**机体由你决定如何署名。** 每位作者都可以从 `001` 开始，例如 `sky-works/001`。选一个愿意长期公开的署名，长度为 1 至 39 个字符，可用小写英文字母、数字，组间可用单个连字符。署名无需绑定 GitHub 账号，Agent 不得从私人用户名推测。改稿沿用机体 ID、作者和作品号。衍生机体独立编号，在「源自」中注明来源机体 ID。单独投稿风格和世界观时沿用档案 ID。

Agent 使用你已授权的 GitHub 账号处理投稿，在[投稿说明](.github/pull_request_template.md)中列出编号、改动文件、本地预览方法、自测情况和素材来源。若作品只保存在浏览器里，先导出 JSON 作为附件交给 Agent。

只有[主仓库维护者](https://github.com/MapleWaker/MECHAIDOLL)能决定是否合入和发布。维护者审阅合并、将机体纳入默认机库或将档案纳入对应资料库并发布后，作品才会在官网出现。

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
| Models / 组装与造型 | [kit.js](source/src/kit.js) · [model.js](source/src/model.js) · [V4-001](source/src/geometry.js) · [Other designs / 其他机体](models) |
| Motion / 动作与驾驶 | [motion](source/src/motion) · [flight](source/src/flight) |
| New machines / 新机体 | [templates](source/templates) · [mech.mjs](source/mech.mjs) · [Build guide / 制作手册](.agents/skills/mechaidoll/references/workflow.md) |
| Drawings, assembly and builds / 图纸、装配与构建 | [drawing](source/drawing) · [assembly](source/assembly/README.md) · [build.cjs](source/build.cjs) |

Rebuild after editing the sources. The build generates `MECHAIDOLL.html`, `dist/`, `artifacts/` and `source/src/embedded.js`. When changing Gyrfalcon’s geometry, regenerate the matching model, dimensions and reference sheet using the [V4-001 instructions](README.zh-CN.md#共享工作台与白隼回归测试).

改源文件后重新构建。上述生成文件不直接编辑。修改白隼几何时，按[白隼回归说明](README.zh-CN.md#共享工作台与白隼回归测试)同步更新模型、尺寸和图纸。

## Checks

**Before submitting a mecha**, the agent checks [work numbers](docs/numbering.md) against the latest upstream `main`. Use the model ID in commands. For an uncredited local design, run `node source/mech.mjs credit <ID> <author> [serial]` with the creator’s approved handle. Omit the serial to use the next number after that author’s highest. `node source/mech.mjs catalog` lists work numbers and model IDs and checks the whole collection for conflicts and valid sources. `node source/mech.mjs catalog <ID>` also requires credit for that submission. If two branches use the same author and serial, rerun `credit` on the unpublished model with the same handle and a free serial, then check again. Never renumber accepted work.

**机体投稿前**，Agent 对照上游最新 `main` 核验[作品号](docs/numbering.md)。命令中的 `<ID>` 填机体 ID。未署名的本地作品用 `node source/mech.mjs credit <ID> <author> [serial]` 补号，署名须经作者认可，省略流水号会自动分配下一个号码。`node source/mech.mjs catalog` 列出作品号与机体 ID，检查全库冲突和衍生来源。`node source/mech.mjs catalog <ID>` 还会要求本次投稿的机体已有署名。同一作者并行投稿撞号时，只对尚未发表的作品重新运行 `credit`，沿用署名，改用空闲流水号并重新检查。上游接收后永久保留原号。

**For agents and developers.** After a model has been approved and built, replace `ML-02` with its model ID in `node source/mech.mjs check ML-02` and `npm --prefix source run dev -- ML-02`. For a standalone profile, match its filename to the ID. Check `mist.json` with `node source/mech.mjs style check mist` or `node source/mech.mjs world check mist` as appropriate.

**供 Agent 和开发者参考。** 选稿并建模后，用实际机体 ID 替换 `node source/mech.mjs check ML-02` 和 `npm --prefix source run dev -- ML-02` 中的 `ML-02`。单独投稿档案时，文件名与 ID 应一致。以 `mist.json` 为例，按类型运行 `node source/mech.mjs style check mist` 或 `node source/mech.mjs world check mist`。

For a routine Pages release during rapid iteration, follow the [quick build instructions](README.zh-CN.md#构建和发布机库). The checks below are for development and optional acceptance testing.

快速迭代期发布 Pages 请用[快速构建](README.zh-CN.md#构建和发布机库)。以下检查用于开发和按需验收。

Run from the repository root with Node.js 24 and npm. The first check builds Gyrfalcon, verifies its geometry and runs the unit tests. Rerun just the unit tests with `npm --prefix source run test:unit`.

在仓库根目录用 Node.js 24 和 npm 运行。以下命令安装依赖、构建白隼、核验几何并运行单元测试。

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
| Gyrfalcon assembly / 白隼实体装配 | `npm --prefix source run test:assembly` · `npm --prefix source run dev:assembly` · [R03](source/assembly/README.md) |
