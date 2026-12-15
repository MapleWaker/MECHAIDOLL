# MECHAIDOLL · 机偶工坊

[中文手册](README.zh-CN.md) · [Quick start](#try-kx-07-kestrel) · [Models](#explore-the-six-mecha) · [Design your own](#design-an-original-mecha) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Licenses](#licenses)

MECHAIDOLL is an open-source project by <a href="https://www.maplewaker.com/"><img src="source/templates/maplewaker.svg" width="20" height="20" align="absmiddle" alt=""> MapleWaker (枫唤)</a>. Use the 3D workbench to design, paint, and animate original mecha in your browser.

**[Open the six-mecha hangar](https://maplewaker.github.io/MECHAIDOLL/)** · Select **机库** to switch models, or [watch Galeplume spread its wings](https://maplewaker.github.io/MECHAIDOLL/ay-05.html#motion?clip=fly).

**We want mecha to do for 3D games what pixel art does for 2D games.**

A few blocks of color can give a sprite a distinctive silhouette. In 3D, armor plates and moving parts can do the same. Even from behind, you can tell Cetus by its twin thrusters and Galeplume by its layered wings.

<p align="center">
  <a href="models/AY-05/AY-05-demo.mp4?raw=true"><img src="models/AY-05/AY-05-preview.webp" width="96%" alt="Galeplume comes apart, changes colors, spreads its wings and flies through the training rings"></a><br>
  <strong>AY-05 Galeplume</strong> · <a href="models/AY-05/AY-05-demo.mp4?raw=true">Watch the full demo</a> · 27.5 s · 1080p60 · MP4
</p>

Start with one of the six included designs, or use the [`$mechaidoll` skill](.agents/skills/mechaidoll/SKILL.md) to explore concepts for your own. Once you choose a concept, define its parts and joints in JavaScript and test how they move in the Three.js workbench.

> [!TIP]
> For better results when designing a new mecha, we recommend **Astra6.3 + nano banana3**. You can explore the included models offline without an AI account or API key.

## Try KX-07 Kestrel

<p align="center">
  <a href="models/KX-07/KX-07-Concept.jpg"><img src="models/KX-07/KX-07-Concept.jpg" width="66%" alt="KX-07 Kestrel concept sheet with front, side, rear, and exploded views"></a>
  <a href="models/KX-07/KX-07-Reference.png"><img src="source/fallback.png" width="29%" alt="Three-quarter view of the assembled Kestrel 3D model"></a>
</p>
<p align="center">
  <strong>KX-07 Kestrel</strong> · 160 mm · 96 paint groups<br>
  <a href="models/KX-07/KX-07-Concept.jpg">Concept</a> · <a href="models/KX-07/KX-07-Reference.png">Drawing</a> · <a href="models/KX-07/KX-07.glb">Model (GLB)</a> · <a href="models/KX-07/KX-07-Parts.csv">Parts (CSV)</a>
</p>

Install Node.js 24 and npm. From the repository root, run the following commands.

```sh
npm --prefix source ci
npm --prefix source run build
```

Open **`MECHAIDOLL.html`** in a browser that supports WebGL 2. The file works offline on its own. The default build also writes a static site to `dist/`. Both contain Kestrel only.

The interface is in Chinese. Start with the front plate on Kestrel's left shoulder, marked `E04` in the parts list.

| Task | Workbench controls |
| --- | --- |
| Inspect a part | Select `E04`, change its color, and drag **拆解度** to see how the plate fits over the shoulder frame. |
| Check dimensions | Open **设计图 → 零件详图** to see the selected part with its current paint and dimensions. |
| Pose the model | Open **动作试玩**, pause a walk cycle, and drag a hand to move the arm. |
| Pilot a mecha | Open **战斗试玩** and choose **试飞** for the ring course, **射击练习** for practice, or **AI 对战** for a match. On desktop the pointer disappears and the camera follows the mouse. Press Esc to release the pointer, F to capture it again, or P to pause. |
| Save your work | Open **导出** to save a PNG, a GLB model, or a CSV parts list. Choose **保存涂装** to back up the paint scheme as JSON. |
| About the project | Click the MECHAIDOLL logo in the upper left to see the version and project details. Follow the link to visit MapleWaker in a new tab (internet access required). |

MECHAIDOLL saves paint and motion separately for each model in your browser. It starts with factory settings and only loads its own saves. Export JSON backups before switching devices, browsers, or sites.

[Back up and restore your work](README.zh-CN.md#备份与恢复存档) · [Edit and export animations](README.zh-CN.md#动作试玩) · [Try flight training](README.zh-CN.md#第三人称驾驶与单人战斗)

## Explore the six mecha

| Model | Paint groups | Details to explore |
| --- | ---: | --- |
| [KX-07 Kestrel](models/KX-07) | 96 | Compare the shoulder plates with the assembly drawing. |
| [DS-02 Cetus](models/DS-02/notes.md) | 126 | Tilt the twin thrusters and open the nozzle petals. |
| [GL-03 Zhenyue](models/GL-03/notes.md) | 110 | Repaint the three peaks on the chest seal or the jade knob on the bronze mirror. |
| [QF-04 Jianxian](models/QF-04/notes.md) | 127 | Inspect the layered chest plates and the braided waist cords. |
| [AY-05 Galeplume](models/AY-05/notes.md) | 169 | Watch the twelve wing feathers sweep back in sequence. |
| [SF-06 Solflare](models/SF-06/notes.md) | 171 | Fold the upper and lower wings and inspect the crystal inserts. |

To build a model from the table, install Google Chrome and Chinese fonts. Use the model ID in the build command. This example builds Galeplume and runs its browser tests.

```sh
node source/mech.mjs build AY-05 --test
```

After the build succeeds, open `artifacts/AY-05/latest/MECHAIDOLL.html` and append `#motion?clip=fly` to the address. To switch models in the browser, [build the six-model hangar](README.zh-CN.md#构建和发布机库).

## Design an original mecha

If your AI assistant supports [project skills](.agents/skills/mechaidoll/SKILL.md), try this request.

> Use `$mechaidoll` to design ML-02 Heron, a 180 mm wetland survey mecha in mist blue. Show me numbered concepts and wait for my choice before modeling.

The [five built-in styles](source/templates/styles) describe shapes, panel lines, and materials. Choose body proportions for each design. For example, a tall survey mecha and a compact rover can share the same armor style.

> [!TIP]
> **For games, try SD (super-deformed) proportions.** A larger head and compact body often look more balanced from above or at a distance. Compare two designs at their actual size on screen. Which makes it easier to see where the mecha faces and how it moves?

To write your own brief, list the styles and preview a prompt for Heron.

```sh
node source/mech.mjs style list
node source/mech.mjs prompt ML-02 苍鹭 HERON 180 --style facet
```

The preview runs locally without creating files or calling an AI service. Fill in the design details in the prompt and use your preferred image tool to create the concepts.

**Choose a final concept before modeling.** Then follow the [build guide](.agents/skills/mechaidoll/references/workflow.md) to define parts, [bind joints](.agents/skills/mechaidoll/references/mechanisms.md), and compare the model with the artwork. The dimensions describe a digital model. Physical fit and manufacturing tolerances require separate checks.

## Improve the skill

If two parts intersect during a pose, share the model ID, motion, and frame. If a style rule produces the wrong silhouette, share the prompt and the result. The [contributing guide](CONTRIBUTING.md) includes a sample experiment and a [map of the source files](CONTRIBUTING.md#project-map--文件导航).

Run `npm --prefix source run check` to rebuild Kestrel, verify its geometry, and run the unit tests. See [all checks](CONTRIBUTING.md#checks) for browser and workflow tests.

## The name

**MECHAIDOLL** combines *mecha*, *AI*, *idol*, and *doll*. The Chinese name 机偶工坊 means "mechanical doll workshop." The character 偶 appears in both 玩偶 (doll) and 偶像 (idol).

The original mecha series is called **AIDA** (矮达, "EYE-dah"). The name is a Mandarin pun. Take Gāodá (高达), the Chinese name for Gundam, and switch *gāo* (tall) to *ǎi* (short).

## Licenses

- [MIT](LICENSE) covers the project's code, including the JavaScript that builds each mecha, configuration files, skill, prompts, and documentation. The [comparison tool](source/compare/LICENSE) retains its ISC license.
- [CC BY 4.0](ASSETS.md) covers the six example designs and their models, drawings, parts tables, concept art, previews, and demo video. When sharing or adapting these assets, credit **vv4k3r**, link to the license, retain the notices, and describe any changes.
- [Third-party notices](THIRD_PARTY_NOTICES.md) list asset sources and dependency licenses.
