# MECHAIDOLL · 机偶工坊

[中文手册](README.zh-CN.md) · [Quick start](#quick-start) · [Hangar](#explore-the-hangar) · [Styles](#styles) · [Worlds](#worlds) · [Design your own](#design-an-original-mecha) · [Submit a design](CONTRIBUTING.md#submit-a-design) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Licenses](#licenses)

MECHAIDOLL is an **open-source platform for creating original mecha** by <a href="https://www.maplewaker.com/"><img src="source/templates/maplewaker.svg" width="20" height="20" align="absmiddle" alt=""> MapleWaker (枫唤)</a>. Describe your idea to an AI agent that can work with local files and run commands. You choose the design. Your agent sets up the project, builds the model and gives you a link to try it.

[Open MECHAIDOLL](https://maplewaker.github.io/MECHAIDOLL/?lang=en) and choose **Create**. Describe your idea, select **Copy creation prompt** and paste it into your agent. The prompt includes setup. Creators and maintainers use the same [`$mechaidoll` skill](.agents/skills/mechaidoll/SKILL.md) in [MapleWaker/MECHAIDOLL](https://github.com/MapleWaker/MECHAIDOLL).

To start directly in chat, copy this example and change the idea.

```text
Reuse my local MECHAIDOLL project or get it from https://github.com/MapleWaker/MECHAIDOLL.
Follow AGENTS.md and .agents/skills/mechaidoll/SKILL.md in the project. Set up the environment and start the local hangar.
Use $mechaidoll to design Heron, a mist-blue wetland survey mecha with a folding sensor mast.
Show numbered concepts. Wait for me to choose before modeling.
Then build and test the model, and send me its local workbench link. Keep the work local.
```

| Start with | What you can do |
| --- | --- |
| [Hangar](#explore-the-hangar) | Browse finished designs by style. Open a machine to inspect its parts, drawings and movement. |
| [Styles](#styles) | Define silhouettes, panel lines and materials. Compare machines or preview finishes on the current model. |
| [Worlds](#worlds) | Write a history, define factions and set the limits of technology. Choose a style for each machine in the story. |

Styles and worlds can each stand on their own. You can share a setting before building its first machine, or reuse a visual style across several stories.

[Choose a mecha](https://maplewaker.github.io/MECHAIDOLL/?lang=en#hangar) to open its workbench, [try Gyrfalcon’s R03 assembly experiment](https://maplewaker.github.io/MECHAIDOLL/v4-001.html?assembly=R03&lang=en), or [watch Azurewing spread its wings](https://maplewaker.github.io/MECHAIDOLL/v4-003.html?lang=en#motion?clip=fly).

**We want mecha to do for 3D games what pixel art does for 2D games.**

A few blocks of color can give a sprite a distinctive silhouette. In 3D, armor plates and moving parts can do the same. Even from behind, you can tell Leviathan by its twin thrusters and Azurewing by its layered wings.

<p align="center">
  <a href="models/V4-003/V4-003-demo-en.mp4?raw=true"><img src="models/V4-003/V4-003-preview-en.webp" width="96%" alt="Azurewing comes apart, changes colors, spreads its wings and flies through the training rings"></a><br>
  <strong>V4-003 Azurewing</strong> · <a href="models/V4-003/V4-003-demo-en.mp4?raw=true">Watch the full demo</a> · 27.5 s · 1080p60 · MP4
</p>

> [!TIP]
> For better results when designing a new mecha, we recommend **Astra6.3 + nano banana3**. You can explore the included models offline without an AI account or API key.

## Quick start

### Send a brief to your AI assistant

1. On the [home page](https://maplewaker.github.io/MECHAIDOLL/?lang=en), select **Create**. Choose **Mecha**, **Style** or **World**. Starting from a style or world page carries that choice into your prompt.
2. Select **New mecha** to start fresh. **Revise design** keeps the model ID, creator and work number. **Make a variant** gives your design its own model ID and records the source under **Derived from**. For revisions and variants, choose **Source mecha** and describe what to preserve under **Keep**.
3. Enter your idea, select **Copy creation prompt** and paste it into your agent. You can also use **Download TXT** and attach the file. The page prepares the text locally. Your agent handles setup and generates IDs locally for new mecha and variants.
4. For a model, choose a numbered concept. Your agent then builds it and sends a local workbench link. Try the joints, inspect the parts and ask for changes. For a standalone style or world, the agent returns a JSON file and a sample prompt. You can continue editing with **Import JSON** in the workbench’s [Styles](http://127.0.0.1:8788/v4-001.html?lang=en#style) or [Worlds](http://127.0.0.1:8788/v4-001.html?lang=en#world) panel.

**Just want to explore locally?** In **Guide**, select **Copy setup prompt**, or send this to your agent.

```text
Reuse my local MECHAIDOLL project or get it from https://github.com/MapleWaker/MECHAIDOLL.
Read AGENTS.md and .agents/skills/mechaidoll/SKILL.md in the project. Prepare the environment, start or reuse the full local hangar and send me a working link in English. Keep the server running.
```

**Want to share your finished work?** Your work stays local. You can add a public handle when you submit a mecha. When you want to [submit a design](CONTRIBUTING.md#submit-a-design), send your agent a separate instruction from **Guide → Copy submission prompt**. Your agent opens a pull request for the current work and returns its link. Only the original repository’s maintainers decide what to merge and publish.

The [phase one plan](docs/phase-one.md) describes the handoff and test cases in Chinese.

<details>
<summary>Local development commands and preview options</summary>

For agents and developers running the project directly, use Node.js 24, npm, Google Chrome and Chinese fonts. Run these commands from the repository root.

```sh
npm --prefix source ci
npm --prefix source run dev
```

Open the [local home page](http://127.0.0.1:8788/?lang=en) in a WebGL 2 browser. The default interface is Chinese. Select **EN** for English or use the same control to switch back. The URL keeps your language as you open models. The command builds the four included machines, starts or reuses the local server, then checks the live site in Chrome. Leave the server running. After editing the source, rerun the command in a second terminal and refresh the same address once the checks pass.

Start with the [hangar](http://127.0.0.1:8788/?lang=en#hangar), [styles](http://127.0.0.1:8788/?lang=en#style) or [worlds](http://127.0.0.1:8788/?lang=en#world). Browse all three before loading any 3D model. Select a machine and choose **Open workbench**. **Home** takes you home. On your next visit, **Resume** links to the last workbench you opened in this browser.

Use `npm --prefix source run preview` to serve and retest the latest verified hangar without rebuilding. To include an additional model, run `npm --prefix source run dev -- ML-02` with its ID. The separate `npm --prefix source run build` command generates Gyrfalcon’s offline file and single-model `dist/` for compatibility tests.

</details>

### Try V4-001 Gyrfalcon

<p align="center">
  <a href="models/V4-001/V4-001-Reference.png"><img src="source/fallback.png" width="39%" alt="V4-001 Gyrfalcon with 01 on the left shoulder"></a>
  <a href="models/V4-001/V4-001-Exploded.png"><img src="models/V4-001/V4-001-Exploded.png" width="54%" alt="Exploded view of the V4-001 Gyrfalcon assemblies"></a>
</p>
<p align="center">
  <strong>V4-001 Gyrfalcon</strong> · 160 mm · 96 paint groups<br>
  <a href="models/V4-001/V4-001-Concept.jpg">Original concept</a> · <a href="models/V4-001/V4-001-Reference.png">Drawing</a> · <a href="models/V4-001/V4-001.glb">Model (GLB)</a> · <a href="models/V4-001/V4-001-Parts.csv">Parts (CSV)</a>
</p>

Open the [Gyrfalcon workbench](http://127.0.0.1:8788/v4-001.html?lang=en). Start with the front plate on Gyrfalcon's left shoulder, marked `E04` in the parts list.

| Task | Workbench controls |
| --- | --- |
| Inspect a part | Select `E04`, change its color, and drag **Explode** to see how the plate fits over the shoulder frame. Undo and redo paint changes beside **Part paint**. |
| Check dimensions | Open **Drawings → Part details** to see the selected part with its current paint and dimensions. |
| Pose the model | Open **Motion**, pause a walk cycle, and drag a hand to move the arm. |
| Pilot a mecha | Open **Battle** and choose **Flight** for the ring course, **Target practice** for practice, or **AI battle** for a match. On desktop the pointer disappears and the camera follows the mouse. Press Esc to release the pointer, F to capture it again, or P to pause. |
| Save your work | Open **Export** to save a PNG, a GLB model, or a CSV parts list. Choose **Save paint** to back up the paint scheme as JSON. |
| About the project | Click the MECHAIDOLL logo in the upper left to see the version and project details. Follow the link to visit MapleWaker in a new tab (internet access required). |

On Gyrfalcon, follow **Mounted on** from the shoulder plate `E04` through the frame `E02` and pivot `E01` to the chassis `B02`. Each part lists its purpose and factory material. All four models show finish samples rendered in the selected color. Choose **Factory** to restore the part’s own surface without losing that color.

Motion previews and animated GLB exports use each model's own parts by default. The optional elbow and knee linkages are visual aids. They do not affect the stride or foot placement. Flexible parts can also carry animated mesh weights in the GLB.

The four V4 models use new URLs and start with fresh saves. Links and saves from before the renumbering do not carry over.

MECHAIDOLL saves paint and motion separately for each model in your browser. It starts with factory settings and only loads its own saves. Export JSON backups before switching devices, browsers, or sites.

[Back up and restore your work](README.zh-CN.md#备份与恢复存档) · [Edit and export animations](README.zh-CN.md#动作试玩) · [Try flight training](README.zh-CN.md#第三人称驾驶与单人战斗)

### Optional Gyrfalcon R03 assembly experiment

Run `npm --prefix source run dev:assembly` to enable the [R03 assembly bench](http://127.0.0.1:8788/v4-001.html?assembly=R03&lang=en). Choose **Assembly** beside **Drawings** on Gyrfalcon’s workbench or select **Assembly** on its hangar card. The original workbench and its paint files stay separate. Choose **Bare frame** to expose the frame. Select an orange mounting point, fit the matching part, then use **Inspect fit** to section the joint. The [11-piece trial](http://127.0.0.1:8788/v4-001.html?assembly=R03&stage=trial&lang=en) uses the same parts as the assembled machine. In **Test joints**, inspect the thigh pad lifting the front panel, change the assumed joint preload, then release the hinge under gravity with the chest supported.

The [experiment notes](source/assembly/README.md) cover the 119 solids, reverse assembly paths, fit assumptions, editable sources and exports. After the hangar passes its checks, `npm --prefix source run book:assembly` optionally builds a searchable illustrated assembly manual with ReportLab and pypdf. The checks cover nominal geometry and sampled motion. With the shoulder swung 45° forward, the shoulder and forearm plates start to intersect at about 72° of elbow flexion. Physical fit, holding force and durability still need bench tests.

## Explore the hangar

Search the [Hangar](https://maplewaker.github.io/MECHAIDOLL/?lang=en#hangar) by public work number (`vv4k3r/003`), creator (`vv4k3r`), model ID (`V4-003`) or name (Azurewing). **Every creator can start at `001`.** A work number pairs your lowercase public handle with your own positive serial number, shown with at least three digits.

`V4` is vv4k3r’s personal series code. Your agent generates an `M-XXXXXXXX` ID for each new mecha or variant. The [model ID](docs/numbering.md) stays with the model through revisions and determines its files, URL and saves.

The workbench’s **Hangar** panel groups models by style. All four included models use **Facet**. A new group appears when you add the first model in another style. Machines with a world on file link directly to its story.

| Work number | Model ID and name | Paint groups | Details to explore |
| --- | --- | ---: | --- |
| `vv4k3r/001` | [V4-001 Gyrfalcon](models/V4-001) | 96 | Compare the shoulder plates with the assembly drawing. |
| `vv4k3r/002` | [V4-002 Leviathan](models/V4-002/notes.md) | 126 | Tilt the twin thrusters and open the nozzle petals. |
| `vv4k3r/003` | [V4-003 Azurewing](models/V4-003/notes.md) | 169 | Watch the twelve wing feathers sweep back in sequence. |
| `vv4k3r/004` | [V4-004 Firebird](models/V4-004/notes.md) | 171 | Fold the upper and lower wings and inspect the crystal inserts. |

In the local hangar, select **Hangar** to switch models or [watch Azurewing spread its wings](http://127.0.0.1:8788/v4-003.html?lang=en#motion?clip=fly). To check one model in isolation, use its model ID in the build command.

```sh
node source/mech.mjs build V4-003 --test
```

For local playtesting, run `npm --prefix source run dev`.

**For maintainers.** During rapid iteration, `npm --prefix source run build:pages` builds the full site with Gyrfalcon R03 and skips automated playtests. Chrome still renders the model images. This command leaves local previews intact and does not push to GitHub. Push source to `main` and publish the contents of the newly printed `dist/` directory to the root of `codex/gh-pages`. Once Pages deploys, share the site for manual review. The [hangar build guide](README.zh-CN.md#构建和发布机库) includes optional full checks.

## Styles

Open **Styles** to explore the [six built-in styles](source/templates/styles). They describe shapes, panel lines and materials. Choose body proportions for each design. A tall survey mecha and a compact rover can share the same armor style.

From a workbench, open [Styles](http://127.0.0.1:8788/v4-001.html?lang=en#style) and use **Style models** to compare models that share a style. Choose **Preview on this model** to preview materials on the current machine. You can also load a front view for measurement or save a custom style as JSON. **Export prompt** prepares a prompt for an image tool. Select the intended use first so a new design gets its own ID.

## Worlds

Open **Worlds** and read [Age of Aureon](http://127.0.0.1:8788/?lang=en#world/aureon), a setting where a network can predict the outcome of every uprising. In the [workbench’s world panel](http://127.0.0.1:8788/v4-001.html?lang=en#world/aureon), choose **Pair with Aureon** to compare porcelain white and eclipse black finishes. The preview preserves the current model’s shape and paint. Solstice is still a concept.

Choose **Use world only** to keep your current style and include the setting in the design prompt. This leaves the machine’s recorded world unchanged. Create or copy a setting, edit its history and factions, and export its JSON separately from the style.

## Design an original mecha

Once your agent has the project, you can refine the [quick start](#quick-start) example with a height or other design details.

> Use `$mechaidoll` to design Heron, a 180 mm wetland survey mecha in mist blue. Generate a new model ID locally. Show numbered concepts and wait for my choice before modeling.

Start with a distinctive silhouette, balanced proportions and a clear focal point. Use curves selectively. On Gyrfalcon, the sweep of the helmet sets off the sharp brow and draws the eye to the sensors. Keep a curve when it improves the outline, carries a highlight or serves a mechanical purpose.

Give each part a plausible attachment and a finish that reads clearly in the light. New projects require each paint group to declare its purpose, mounting point and [material](source/src/materials.js). The build checks the attachment chain and lists smooth surfaces and gaps for visual review. See the [shoulder example in section 3](.agents/skills/mechaidoll/references/workflow.md).

> [!TIP]
> **For games, try SD (super-deformed) proportions.** A larger head and compact body often look more balanced from above or at a distance. Compare two designs at their actual size on screen. Which makes it easier to see where the mecha faces and how it moves?

For a new mecha or variant, the agent runs `node source/mech.mjs id` once. It prints a model ID in the form `M-XXXXXXXX` with eight random, easy-to-read characters. Both `id` and `prompt` run locally without writing files. Use the returned ID in place of `M-H7K4P9W2` below.

```sh
node source/mech.mjs style list
node source/mech.mjs prompt M-H7K4P9W2 苍鹭 HERON 180 --style facet
```

Use the prompt to prepare the concepts. **After approval**, keep the same ID and options for `node source/mech.mjs new M-H7K4P9W2 苍鹭 HERON 180 --style facet`. Explicit IDs such as `ML-02` still work.

- For a variant, add `--from V4-003` to both commands, using the model ID of the original. To revise an existing model, edit it in place and skip `new`.
- If you have chosen a public handle, add `--author sky-works` to both commands, replacing the example with your own handle. The project assigns your next serial automatically. Add `--serial 7` to request a specific available number. You can also [add credit before submission](CONTRIBUTING.md#submit-a-design).

Choose a [setting](source/templates/worlds/aureon.json) independently of the [visual style](source/templates/styles/aureon.json). For a machine in the Aureon universe, try the following example.

```sh
node source/mech.mjs world list
node source/mech.mjs prompt AR-02 巡星 ORBITER 160 --style aureon --world aureon
```

The optional `--world` adds history, factions and physical rules to the prompt. Omit `--style` to keep Facet. Using the same options with `new` saves a snapshot of the setting alongside the model.

Once you have chosen a concept, follow the [build guide](.agents/skills/mechaidoll/references/workflow.md) to define parts, [bind joints](.agents/skills/mechaidoll/references/mechanisms.md), and compare the model with the artwork. The dimensions describe a digital model. Physical fit and manufacturing tolerances require separate checks.

## Improve the skill

If two parts intersect during a pose, share the model ID, motion, and frame. If a style rule produces the wrong silhouette, share the prompt and the result. The [contributing guide](CONTRIBUTING.md) includes a sample experiment and a [map of the source files](CONTRIBUTING.md#project-map--文件导航).

Run `npm --prefix source run check` to rebuild Gyrfalcon, verify its geometry, and run the unit tests. See [all checks](CONTRIBUTING.md#checks) for browser and workflow tests.

## The name

**MECHAIDOLL** combines *mecha*, *AI*, *idol*, and *doll*. The Chinese name 机偶工坊 means "mechanical doll workshop." The character 偶 appears in both 玩偶 (doll) and 偶像 (idol).

The original mecha series is called **AIDA** (矮达, "EYE-dah"). The name is a Mandarin pun. Take Gāodá (高达), the Chinese name for Gundam, and switch *gāo* (tall) to *ǎi* (short).

## Licenses

- [MIT](LICENSE) covers the project's code, including the JavaScript that builds each mecha, configuration files, skill, prompts, and documentation. The [comparison tool](source/compare/LICENSE) retains its ISC license.
- [CC BY 4.0](ASSETS.md) covers the four example designs and their models, drawings, parts tables, concept art, previews, and demo video. When sharing or adapting these assets, credit **vv4k3r**, link to the license, retain the notices, and describe any changes.
- [Third-party notices](THIRD_PARTY_NOTICES.md) list asset sources and dependency licenses.
