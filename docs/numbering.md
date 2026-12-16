# 机体 ID 与作品号

一件作品从私人草稿到官网收录，可能改名、换风格，作者也可能改用另一个 GitHub 账号。机体 ID 应当保持稳定，让网址、涂装和动作始终指向同一台机体。与此同时，两位作者应当能离线创作各自的第一台，双方都无需向维护者领号。

这两个需求分别由机体 ID 和作品号承担。**Agent 创建机体 ID，作者选择公开署名，维护者决定是否收录。** 网页上的「开始创作」已包含取号指令。

## 公开目录

| 作品号 | 机体 ID | 名称 |
| --- | --- | --- |
| `vv4k3r/001` | [`V4-001`](https://maplewaker.github.io/MECHAIDOLL/v4-001.html) | 白隼 Gyrfalcon |
| `vv4k3r/002` | [`V4-002`](https://maplewaker.github.io/MECHAIDOLL/v4-002.html) | 渊鲸 Leviathan |
| `vv4k3r/003` | [`V4-003`](https://maplewaker.github.io/MECHAIDOLL/v4-003.html) | 青鸾 Azurewing |
| `vv4k3r/004` | [`V4-004`](https://maplewaker.github.io/MECHAIDOLL/v4-004.html) | 赤凰 Firebird |

`V4` 是[原作者 vv4k3r](../ASSETS.md) 的个人系列代号。新建与衍生机体由 Agent 在本地生成 `M-XXXXXXXX`，每位作者的作品号都可以从 `001` 开始。机库可按作品号、作者、机体 ID 或中英文名称搜索。收录后固定机体 ID 和作品号，调整机库顺序、首页精选或标题都不重新编号。

## 一台机体只维护一份身份记录

每件作品的 `machine.json` 记录以下字段。仅示意编号字段，示例是另一位作者基于青鸾的第一件衍生作。

```json
{
  "id": "M-H7K4P9W2",
  "author": "sky-works",
  "serial": 1,
  "derivedFrom": "V4-003"
}
```

- **机体 ID** 决定源码目录、网址、存档和导出文件。新 ID 由本机安全随机源生成，`M-` 后接八个字符，排除 I、L、O、U。在原有 10 位长度内有 2 的 40 次方种组合。随机数降低并行冲突概率，仍须查重。白隼主配置仍在 `source/src/machine.json`。退役机体的 ID 保留不用。
- **作品号** 由 `author` 和 `serial` 计算，例为 `sky-works/001`。作者使用自己认可的持久公开署名，1 至 39 个小写英文字母或数字，组间可用单个连字符。序号是作者自己的正整数，显示至少三位，`999` 之后为 `1000`。可跳号，本地未署名时省略这两个字段。署名归属需要维护者核对，自动查重无法证明身份或授权。
- **源自** 用 `derivedFrom` 记录直接来源的机体 ID。独立原创省略。改稿保留当前记录，在同一机体上继续。衍生作独立取号，保留原件，另按许可注明作者和改动。候选图版本、零件编号、风格和世界观有各自的含义，不编进作品号。

## Agent 如何操作

新建或衍生时先执行一次 `node source/mech.mjs id`。示例中的 `M-H7K4P9W2` 换成这次的输出。取号和预览都不会创建机体目录，也不会向外部服务占号。

```sh
node source/mech.mjs prompt M-H7K4P9W2 苍鹭 HERON 180 --from V4-003
```

作者选定概念图后，使用同一个 ID 和选项创建机体。已知公开署名时，可在两条命令上加 `--author sky-works`，按本地该作者最大序号加一分配。需要指定序号时加 `--serial 7`。

```sh
node source/mech.mjs new M-H7K4P9W2 苍鹭 HERON 180 --from V4-003
```

创作可以一直留在本地。作者决定[申请官网收录](../CONTRIBUTING.md#申请官网收录)后，Agent 先核对最新主线、相关待合并 PR 和作品署名。对于上面未署名的草稿，执行以下命令。

```sh
node source/mech.mjs credit M-H7K4P9W2 sky-works
node source/mech.mjs catalog M-H7K4P9W2
```

`catalog` 检查本地源码中的重复编号、作品号和衍生链。省略参数显示整份目录，指定作品时还会检查它是否已署名。它不联网，不能发现尚未同步的投稿。已有公开作品号后，`catalog`、`check`、`build` 和本地机库的追加参数也接受 `sky-works/001`。档案和链接仍然保存机体 ID。

## 投稿冲突怎么处理

| 情况 | Agent 的操作 |
| --- | --- |
| 两位作者都用 `001` | 各自保留，如 `sky-works/001` 与 `river/001`。 |
| 同一作者两条分支都取了 `001` | 把已接收的作品同步到本地后，只对未发表的那台重跑 `credit`。也可显式指定空闲序号。重新运行 `catalog`。机体目录、存档和衍生引用都不动。 |
| 不同作者使用同一公开署名 | 由维护者核对原有署名。新作者先选择不同的公开署名，不能靠换序号冒用他人身份。 |
| 两件无关作品碰巧得到同一机体 ID | 停止覆盖或合并目录。先核实是否为改稿。独立新稿在自己的分支重新取号，核对目录、配置、衍生引用和已生成的本地存档后再投稿。 |
| 作品已在官网收录 | 保留机体 ID 与作品号。维护者在 [catalog.mjs](../source/catalog.mjs) 的 `published` 中锁定两者，官网只构建该清单。作者无需改公共清单。 |

编号校验与创作验收分别进行。命令入口见 [mech.mjs](../source/mech.mjs)，并行投稿示例见[工作流测试](../source/workflow.test.mjs)。
