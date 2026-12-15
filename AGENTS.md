# MECHAIDOLL · 机偶工坊 维护约定

- 开始前检查当前仓库的 Git 状态、近期提交、待处理标记、README.md、README.zh-CN.md 与 CHANGELOG.md。解压后的源码包若无 Git 元数据，跳过 Git 相关步骤。工作限于本仓库。提交只包含本次修改，中文说明改动与原因。
- source/package.json 是版本入口。每次发布更新版本与开发日志并核对构建。使用 Node.js 构建静态站点，不依赖其他项目。
- 维护零件编号及涂装 JSON 的兼容性。新增持久设置时同步更新导入、导出和回归测试。
- 在线与离线版共享 source/src。不要直接改生成的网页或嵌入模块。几何修改同步更新模型、尺寸表与图纸，并运行 README 中的核验与浏览器测试。
- 生产发布仅包含 dist。禁止提交密钥、平台登录文件、用户数据、截图和测试下载。
- 新机体先读 .agents/skills/mechaidoll/SKILL.md，使用 source/mech.mjs 创建和构建。保留已有编号，勿将其他机体写入红隼的源码或生产目标。
- 修改公共流程后运行 npm --prefix source run test:workflow 以及 README 中的红隼回归。只有成功构建的本次实体目录可用于交付。
- 修改共享代码、Skill、界面或交互时同步检查英文首页和中文手册。通用代码、Skill 和文档采用 MIT。机体专属文件按 ASSETS.md 处理，保留第三方和对照工具原许可。新增素材时记录来源、作者和再分发依据。
- 保留旧版存档使用的键名和 JSON 格式标识。新机体按编号独立保存。新项目的离线入口是 MECHAIDOLL.html，浏览器测试目标用 MECHAIDOLL_URL 指定。
