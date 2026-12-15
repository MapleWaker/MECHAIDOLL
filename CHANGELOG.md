# MECHAIDOLL · 开发日志

## 0.1.1 · 2026-12-15 · 六机机库上线

- 在 [GitHub Pages](https://maplewaker.github.io/MECHAIDOLL/) 打开六机机库，无需安装 Node.js 即可切换机体、调整涂装和编排动作。中英文手册均提供在线入口和[岚翎展翼演示](https://maplewaker.github.io/MECHAIDOLL/ay-05.html#motion?clip=fly)。

## 0.1.0 · 2026-12-15 · 初始版本

- 机偶工坊是[枫唤 MapleWaker](https://www.maplewaker.com/) 的开源 3D 机甲创作工具。点击工作台左上角的 MECHAIDOLL 标志，可查看项目介绍、版本和组织信息。
- 机库收录[六台原创机甲](README.zh-CN.md#机库)，可在浏览器中拆解零件、查看图纸、设计涂装、编排动作和试飞。工作台支持静态站点和单文件离线版 `MECHAIDOLL.html`。
- [风格库](source/templates/styles)提供棱甲、流线、陶釉、青锋和藏相五种风格。设计者可以独立选择机体比例。试装内置风格时保留本机比例，自定义风格可指定比例范围。
- MECHAIDOLL 独立保存浏览器存档。涂装、动作草稿和收藏按机体区分，支持用 JSON [备份与恢复存档](README.zh-CN.md#备份与恢复存档)。模型、动画和尺寸表可分别导出为 GLB、动画 GLB 和 CSV。
- 项目技能 [`$mechaidoll`](.agents/skills/mechaidoll/SKILL.md) 指导创作者选定概念图、定义参数化零件和关节、在浏览器中验收模型。[社区实验指南](.agents/skills/mechaidoll/references/experiments.md)提供风格对照和关节动作复核方法。
- 提供[英文首页](README.md)、[中文手册](README.zh-CN.md)和[双语贡献指南](CONTRIBUTING.md)。项目代码（含机体建模脚本）、配置、技能、提示词及文档采用 [MIT](LICENSE)，[轮廓对照工具](source/compare/LICENSE)采用 ISC，六台机体的美术、模型及演示素材采用 [CC BY 4.0](ASSETS.md)。静态站和离线版均附带[第三方许可](THIRD_PARTY_NOTICES.md)，包括 Three.js 内含组件的声明。
