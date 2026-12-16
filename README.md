# MECHAIDOLL · 机偶工坊

[中文手册](README.zh-CN.md) · [Quick start](#quick-start) · [Hangar](#explore-the-hangar) · [Styles](#styles) · [Worlds](#worlds) · [Design your own](#design-an-original-mecha) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Licenses](#licenses)

MECHAIDOLL is an **open-source platform for creating original mecha** by <a href="https://www.maplewaker.com/"><img src="source/templates/maplewaker.svg" width="20" height="20" align="absmiddle" alt=""> MapleWaker (枫唤)</a>. Work with an AI assistant to imagine a world, develop its visual language, or turn a chosen concept into an articulated 3D model.

| Start with | What you can do |
| --- | --- |
| [Hangar](#explore-the-hangar) | Browse finished designs by style. Open a machine to inspect its parts, drawings and movement. |
| [Styles](#styles) | Define silhouettes, panel lines and materials. Compare machines or preview finishes on the current model. |
| [Worlds](#worlds) | Write a history, define factions and set the limits of technology. Choose a style for each machine in the story. |

Styles and worlds can each stand on their own. You can share a setting before building its first machine, or reuse a visual style across several stories.

**[Open MECHAIDOLL](https://maplewaker.github.io/MECHAIDOLL/?lang=en)** · [Choose a mecha](https://maplewaker.github.io/MECHAIDOLL/?lang=en#hangar) to open its workbench, [try Kestrel’s R03 assembly experiment](https://maplewaker.github.io/MECHAIDOLL/kx-07.html?assembly=R03&lang=en), or [watch Galeplume spread its wings](https://maplewaker.github.io/MECHAIDOLL/ay-05.html?lang=en#motion?clip=fly).

**We want mecha to do for 3D games what pixel art does for 2D games.**

A few blocks of color can give a sprite a distinctive silhouette. In 3D, armor plates and moving parts can do the same. Even from behind, you can tell Cetus by its twin thrusters and Galeplume by its layered wings.

<p align="center">
  <a href="models/AY-05/AY-05-demo-en.mp4?raw=true"><img src="models/AY-05/AY-05-preview-en.webp" width="96%" alt="Galeplume comes apart, changes colors, spreads its wings and flies through the training rings"></a><br>
  <strong>AY-05 Galeplume</strong> · <a href="models/AY-05/AY-05-demo-en.mp4?raw=true">Watch the full demo</a> · 27.5 s · 1080p60 · MP4
</p>

Start with one of the four included designs, or use the [`$mechaidoll` skill](.agents/skills/mechaidoll/SKILL.md) to explore concepts for your own. Once you choose a concept, define its parts and joints in JavaScript and test how they move in the Three.js workbench.

> [!TIP]
> For better results when designing a new mecha, we recommend **Astra6.3 + nano banana3**. You can explore the included models offline without an AI account or API key.

## Quick start

Install Node.js 24, npm, Google Chrome and Chinese fonts. Run these commands from the repository root.

```sh
npm --prefix source ci
npm --prefix source run dev
```

Open the [local home page](http://127.0.0.1:8788/?lang=en) in a WebGL 2 browser. The default interface is Chinese. Select **EN** for English or use the same control to switch back. The URL keeps your language as you open models. The command builds the four included machines, starts or reuses the local server, then checks the live site in Chrome. Leave the server running. After editing the source, rerun the command in a second terminal and refresh the same address once the checks pass.

Start with the [hangar](http://127.0.0.1:8788/?lang=en#hangar), [styles](http://127.0.0.1:8788/?lang=en#style) or [worlds](http://127.0.0.1:8788/?lang=en#world). Browse all three before loading any 3D model. Select a machine and choose **Open workbench**. **Home** takes you home. On your next visit, **Resume** links to the last workbench you opened in this browser.

Choose **Create** to [prepare a brief for your AI assistant](#send-a-brief-to-your-ai-assistant). Starting from a style or world page fills in that choice for you.

Use `npm --prefix source run preview` to serve and retest the latest verified hangar without rebuilding. To include an additional model, run `npm --prefix source run dev -- ML-02` with its ID. The separate `npm --prefix source run build` command generates Kestrel’s offline file and single-model `dist/` for compatibility tests.

### Send a brief to your AI assistant

1. Choose **Create → Mecha**. Choose **New mecha** to start fresh, **Revise design** to keep a model’s ID, or **Make a variant** to give the result its own ID. For a revision or variant, select **Source mecha** and describe what to preserve under **Keep**.
2. Enter your idea, choose a style and world if you like, and select **Prepare brief**. Review the text, then use **Copy brief** or **Download TXT**. The browser prepares the brief locally.
3. Open this repository in an AI assistant that supports the [`$mechaidoll` skill](.agents/skills/mechaidoll/SKILL.md). Paste the text or attach the file and ask the assistant to use it. The assistant checks IDs against the repository and shows numbered concepts. Choose one before modeling begins.
4. Open the local workbench link the assistant returns. Compare the result with your chosen concept. For revisions, check the parts you asked to keep and load a previous paint file.

For a standalone profile and sample prompt, choose **Style** or **World**. When the assistant returns the JSON file, open [Styles](http://127.0.0.1:8788/kx-07.html?lang=en#style) or [Worlds](http://127.0.0.1:8788/kx-07.html?lang=en#world) in the local workbench and select **Import JSON**. No AI account or API key is required to browse, edit or export a brief. The [phase one plan](docs/phase-one.md) describes the handoff and test cases in Chinese.

### Try KX-07 Kestrel

<p align="center">
  <a href="models/KX-07/KX-07-Concept.jpg"><img src="models/KX-07/KX-07-Concept.jpg" width="66%" alt="KX-07 Kestrel concept sheet with front, side, rear, and exploded views"></a>
  <a href="models/KX-07/KX-07-Reference.png"><img src="source/fallback.png" width="29%" alt="Three-quarter view of the assembled Kestrel 3D model"></a>
</p>
<p align="center">
  <strong>KX-07 Kestrel</strong> · 160 mm · 96 paint groups<br>
  <a href="models/KX-07/KX-07-Concept.jpg">Concept</a> · <a href="models/KX-07/KX-07-Reference.png">Drawing</a> · <a href="models/KX-07/KX-07.glb">Model (GLB)</a> · <a href="models/KX-07/KX-07-Parts.csv">Parts (CSV)</a>
</p>

Open the [Kestrel workbench](http://127.0.0.1:8788/kx-07.html?lang=en). Start with the front plate on Kestrel's left shoulder, marked `E04` in the parts list.

| Task | Workbench controls |
| --- | --- |
| Inspect a part | Select `E04`, change its color, and drag **Explode** to see how the plate fits over the shoulder frame. Undo and redo paint changes beside **Part paint**. |
| Check dimensions | Open **Drawings → Part details** to see the selected part with its current paint and dimensions. |
| Pose the model | Open **Motion**, pause a walk cycle, and drag a hand to move the arm. |
| Pilot a mecha | Open **Battle** and choose **Flight** for the ring course, **Target practice** for practice, or **AI battle** for a match. On desktop the pointer disappears and the camera follows the mouse. Press Esc to release the pointer, F to capture it again, or P to pause. |
| Save your work | Open **Export** to save a PNG, a GLB model, or a CSV parts list. Choose **Save paint** to back up the paint scheme as JSON. |
| About the project | Click the MECHAIDOLL logo in the upper left to see the version and project details. Follow the link to visit MapleWaker in a new tab (internet access required). |

On Kestrel, follow **Mounted on** from the shoulder plate `E04` through the frame `E02` and pivot `E01` to the chassis `B02`. Each part lists its purpose and factory material. All four models show finish samples rendered in the selected color. Choose **Factory** to restore the part’s own surface without losing that color. Older paint files still load.

Motion previews and animated GLB exports use each model's own parts by default. The optional elbow and knee linkages are visual aids. They do not affect the stride or foot placement. Flexible parts can also carry animated mesh weights in the GLB.

MECHAIDOLL saves paint and motion separately for each model in your browser. It starts with factory settings and only loads its own saves. Export JSON backups before switching devices, browsers, or sites.

[Back up and restore your work](README.zh-CN.md#备份与恢复存档) · [Edit and export animations](README.zh-CN.md#动作试玩) · [Try flight training](README.zh-CN.md#第三人称驾驶与单人战斗)

### Optional Kestrel R03 assembly experiment

Run `npm --prefix source run dev:assembly` to enable the [R03 assembly bench](http://127.0.0.1:8788/kx-07.html?assembly=R03&lang=en). Choose **Assembly** beside **Drawings** on Kestrel’s workbench or select **Assembly** on its hangar card. The original workbench and its paint files stay separate. Choose **Bare frame** to expose the frame. Select an orange mounting point, fit the matching part, then use **Inspect fit** to section the joint. The [11-piece trial](http://127.0.0.1:8788/kx-07.html?assembly=R03&stage=trial&lang=en) uses the same parts as the assembled machine. In **Test joints**, inspect the thigh pad lifting the front panel, change the assumed joint preload, then release the hinge under gravity with the chest supported.

The [experiment notes](source/assembly/README.md) cover the 119 solids, reverse assembly paths, fit assumptions, editable sources and exports. After the hangar passes its checks, `npm --prefix source run book:assembly` optionally builds a searchable illustrated assembly manual with ReportLab and pypdf. The checks cover nominal geometry and sampled motion. With the shoulder swung 45° forward, the shoulder and forearm plates start to intersect at about 72° of elbow flexion. Physical fit, holding force and durability still need bench tests.

## Explore the hangar

The workbench’s **Hangar** panel groups models by style. All four included models use **Facet**. A new group appears when you add the first model in another style. Machines with a world on file link directly to its story.

| Model | Paint groups | Details to explore |
| --- | ---: | --- |
| [KX-07 Kestrel](models/KX-07) | 96 | Compare the shoulder plates with the assembly drawing. |
| [DS-02 Cetus](models/DS-02/notes.md) | 126 | Tilt the twin thrusters and open the nozzle petals. |
| [AY-05 Galeplume](models/AY-05/notes.md) | 169 | Watch the twelve wing feathers sweep back in sequence. |
| [SF-06 Solflare](models/SF-06/notes.md) | 171 | Fold the upper and lower wings and inspect the crystal inserts. |

In the local hangar, select **Hangar** to switch models or [watch Galeplume spread its wings](http://127.0.0.1:8788/ay-05.html?lang=en#motion?clip=fly). To check one model in isolation, use its ID in the build command.

```sh
node source/mech.mjs build AY-05 --test
```

After changing a model, run `npm --prefix source run dev` to test it alongside the others. See [the hangar build guide](README.zh-CN.md#构建和发布机库) for the full release checks.

## Styles

Open **Styles** to explore the [six built-in styles](source/templates/styles). They describe shapes, panel lines and materials. Choose body proportions for each design. A tall survey mecha and a compact rover can share the same armor style.

From a workbench, open [Styles](http://127.0.0.1:8788/kx-07.html?lang=en#style) and use **Style models** to compare models that share a style. Choose **Preview on this model** to preview materials on the current machine. You can also load a front view for measurement or save a custom style as JSON. **Export prompt** prepares a prompt for an image tool. Select the intended use first so a new design gets its own ID.

## Worlds

Open **Worlds** and read [Age of Aureon](http://127.0.0.1:8788/?lang=en#world/aureon), a setting where a network can predict the outcome of every uprising. In the [workbench’s world panel](http://127.0.0.1:8788/kx-07.html?lang=en#world/aureon), choose **Pair with Aureon** to compare porcelain white and eclipse black finishes. The preview preserves the current model’s shape and paint. Solstice is still a concept.

Choose **Use world only** to keep your current style and include the setting in the design prompt. This leaves the machine’s recorded world unchanged. Create or copy a setting, edit its history and factions, and export its JSON separately from the style.

## Design an original mecha

If your AI assistant supports [project skills](.agents/skills/mechaidoll/SKILL.md), try this request.

> Use `$mechaidoll` to design ML-02 Heron, a 180 mm wetland survey mecha in mist blue. Show me numbered concepts and wait for my choice before modeling.

Start with a distinctive silhouette, balanced proportions and a clear focal point. Use curves selectively. On Kestrel, the sweep of the helmet sets off the sharp brow and draws the eye to the sensors. Keep a curve when it improves the outline, carries a highlight or serves a mechanical purpose.

Give each part a plausible attachment and a finish that reads clearly in the light. New projects require each paint group to declare its purpose, mounting point and [material](source/src/materials.js). The build checks the attachment chain and lists smooth surfaces and gaps for visual review. See the [shoulder example in section 3](.agents/skills/mechaidoll/references/workflow.md).

> [!TIP]
> **For games, try SD (super-deformed) proportions.** A larger head and compact body often look more balanced from above or at a distance. Compare two designs at their actual size on screen. Which makes it easier to see where the mecha faces and how it moves?

To write your own brief, list the styles and preview a prompt for Heron.

```sh
node source/mech.mjs style list
node source/mech.mjs prompt ML-02 苍鹭 HERON 180 --style facet
```

The preview runs locally without creating files or calling an AI service. Fill in the design details in the prompt and use your preferred image tool to create the concepts.

Choose a [setting](source/templates/worlds/aureon.json) independently of the [visual style](source/templates/styles/aureon.json). For a machine in the Aureon universe, try the following example.

```sh
node source/mech.mjs world list
node source/mech.mjs prompt AR-02 巡星 ORBITER 160 --style aureon --world aureon
```

The optional `--world` adds history, factions and physical rules to the prompt. Omit `--style` to keep Facet. After choosing a concept, use the same options with `new` to keep a snapshot of the setting alongside the model.

**Choose a final concept before modeling.** Then follow the [build guide](.agents/skills/mechaidoll/references/workflow.md) to define parts, [bind joints](.agents/skills/mechaidoll/references/mechanisms.md), and compare the model with the artwork. The dimensions describe a digital model. Physical fit and manufacturing tolerances require separate checks.

## Improve the skill

If two parts intersect during a pose, share the model ID, motion, and frame. If a style rule produces the wrong silhouette, share the prompt and the result. The [contributing guide](CONTRIBUTING.md) includes a sample experiment and a [map of the source files](CONTRIBUTING.md#project-map--文件导航).

Run `npm --prefix source run check` to rebuild Kestrel, verify its geometry, and run the unit tests. See [all checks](CONTRIBUTING.md#checks) for browser and workflow tests.

## The name

**MECHAIDOLL** combines *mecha*, *AI*, *idol*, and *doll*. The Chinese name 机偶工坊 means "mechanical doll workshop." The character 偶 appears in both 玩偶 (doll) and 偶像 (idol).

The original mecha series is called **AIDA** (矮达, "EYE-dah"). The name is a Mandarin pun. Take Gāodá (高达), the Chinese name for Gundam, and switch *gāo* (tall) to *ǎi* (short).

## Licenses

- [MIT](LICENSE) covers the project's code, including the JavaScript that builds each mecha, configuration files, skill, prompts, and documentation. The [comparison tool](source/compare/LICENSE) retains its ISC license.
- [CC BY 4.0](ASSETS.md) covers the four example designs and their models, drawings, parts tables, concept art, previews, and demo video. When sharing or adapting these assets, credit **vv4k3r**, link to the license, retain the notices, and describe any changes.
- [Third-party notices](THIRD_PARTY_NOTICES.md) list asset sources and dependency licenses.
