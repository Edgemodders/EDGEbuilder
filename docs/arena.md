---
title: Arena maps
---

# <span class="y">Arena maps</span>: status

For the team building generated arena maps: where each of your requests to EDGEbuilder stands, what the tests of your scene showed, what comes next, and what we need from you. This page is updated with every change in this line of work.

Last updated 2027-01-01: **the level-of-detail probe ran, and forced full detail works, as an entity.** B4-4 Detail now comes before quest places. Two rounds in the game: a baked mesh's only detail field (`lodLevelScales`) can make it rougher sooner but never finer, so it can't hold full detail. But a baked **entity** whose mesh component has `forceLODLevel` 0 keeps its finest shape at 30 m, where the same mesh baked plainly is already its roughest. So your forced LOD (E4) will be baked as an entity per object. That costs more than a plain mesh; how much at 200, 1,000 and 5,000 objects is the next thing we measure, before the Detail setting is built. See [Detail settings](detail.md).

Earlier, 2026-12-13: **a change in order.** Quest places (spots, trigger areas and map markers for quests, asked for by the quest tool) now come first, starting with a probe. **B4-4 Detail and B5-4 Colliders follow them**, so your boxes in the bake come later than this page said before. Until then the maps are walked with your own collision sectors, as in the look.

Earlier, 2026-12-04: the in-game look ran with your archives. V walks the club map on foot, with no hitch and no frame rate trouble, and the walls stop V. **A re-baked map swapped into the running game is used once it streams out and in again: no restart needed.** That answers the [arena generator](arena-generator.md)'s first check, R1. Opening the whole map in the editor took over 5 minutes, which is too slow. Nothing popped in, flying 200 m out and back. **All three maps in one sector (4,965 objects) behaved the same: no hitch, no frame rate trouble, no pop-in. The look is done.** Mod Organizer 2 (G-6) is the one question left for you.

Earlier, 2026-12-02: [Arena generator](arena-generator.md), on generating new arenas from your pieces in the running game, is agreed on our side. We build the app's frame, and your generator plugs in. Its first check rides on the club map's look, and the rest follows B5-4 Colliders. We will need your answers on the generator (its section "What we would need from you") before the app itself.

## At a glance

| | |
|---|---|
| **Released in 0.14.0** (2026-11-27) | The command line (`check`, `bake`, `--pack`, `--dry-run`, `--json`), a JSON Schema for each scene format, the rule for how the format may change, and `generator` and `meta` fields. [Its test](testing.md#g1-the-command-line-and-the-scene-contract-0140) passed, all 11 steps: it checks and bakes with the game closed, a command-line bake loads in the game, and the editor keeps `generator` and `meta` and leaves them out of the bake. Get it from [Nexus Mods](https://www.nexusmods.com/cyberpunk2077/mods/36627) or the [releases page](https://github.com/Edgemodders/EDGEbuilder/releases/tag/v0.14.0) |
| **Done** (2026-12-04) | The in-game look at your maps, baked by the command line. **Your archives came on 2026-12-01, thank you**: every file matched your checksums, and every object finds its file in them or in the game's. With them, V walks the club map, all three maps in one sector load with no hitch and no pop-in, and a re-baked map swapped in is used after it streams out and in (R1) |
| **Now** | **B4-4 Detail** (level of detail), moved ahead of quest places on 2027-01-01: its probe ran, the cost is measured next |
| **Next** | Quest places (B4c, not yours), then **B5-4 Colliders** (your boxes), then the [arena generator](arena-generator.md)'s other checks and its app |
| **Needed from you** | Later: a check under Mod Organizer 2. For the arena generator: how your generator is written and started, how rooms join, how you make the collision and navmesh, two layouts with their collision files, and the settings you want ([its list](arena-generator.md#what-we-would-need-from-you)). See [What we need from you](#what-we-need-from-you) |

## Your requests

The numbers are the ones on [Requests](requests.md), where each is explained.

| # | Request | Status |
|---|---|---|
| E1 | A versioned scene format with a schema and a changelog | **Released** in 0.14.0. Schemas `scene-1`, `scene-2`, `scene-3`, the rule for change and the format changelog are on [Scene format](scene.md) |
| E2 | Check and bake from a command line, game closed, with a report | **Released** in 0.14.0. See [The command line](#the-command-line). `npx` comes later |
| E3 | Decals and particles in the bake | Planned: B5-2 decals, B5-3 particles and effects. After the Sector Tools and world-object phases. Whether decals come earlier is still open |
| E4 | Forced LOD and a hide distance per object | **Hide distance works today** for meshes: Seen from, since 0.8.1. LOD is **B4-4 Detail**: its probe showed on 2027-01-01 that full detail holds when the object is baked as an entity with `forceLODLevel` 0, not as a mesh node. The cost at scale is measured next, then the setting is built |
| E5 | Collision from your boxes, or none | **None works today**: leave `solid` out. **Boxes are B5-4**. On 2026-11-27 it moved up to come right after B4-4 |
| E6 | Hand edits back as a diff, by stable ids | Planned: G3, last. Ids are yours and stay stable today, and `meta` is kept on each object (built) |
| E7 | Validation: missing appearance, overlaps, floating | **Released** (0.14.0) for appearance pairs and overlaps (`check`). Floating needs the game's collision and comes in G2, in the editor |
| E8 | A fixed "booth" scene with three lights | After B5-1 lights and REDnode's shot list |
| E9 | Decal preview: which faces, which way round | With B5-2 decals |
| E10 | Dry run | **Released** (0.14.0): `check`, and `bake --dry-run`. A dry run on the service's tools comes as they are added |
| E11 | Stable, versioned interfaces | **Written**: the rule on [Scene format](scene.md) also covers the service's tool names |
| E12 | Mod Organizer 2 | Half: `bake --out <folder> --pack` writes the `archive/pc/mod` layout MO2 wants, into any folder you name. What EDGEbuilder sees inside a game run by MO2 needs your check (G-6) |

## What your scene showed

All with your second sample: 4,965 objects, with `bounds` on the 1,191 objects that use your own files.

**Baking, game closed** (G-1, answered):

| | Objects | Time | Result |
|---|---|---|---|
| All three maps | 4,965 | 7.5 s | One sector, streaming box 454 × 361 × 352 m |
| The club map | 3,501 | 5.8 s; 9.2 s with the command line's checks and `--pack` | One sector |

The command line's `check` on the club map gave two warnings: 910 objects use 311 files that are not on our PC (yours, expected), and **two pairs of objects sit in nearly the same box**, one of them a door lintel placed twice. That may be worth a look in your generator.

**With your archives** (2026-12-01): `check` with `--archive` on each of the four that hold your meshes (it reads one at a time) finds every object's file: none is missing. Each run takes about 6 to 8 s. The `.xl`s add your collision, navmesh, environment-area and probe sectors too; your boxes are placed for your current build, not for the r27 scene we have, so the look notes where they do not line up.

**In the game, so far (2026-11-23 and 2026-12-04, partly run):**

| Question | Answer so far |
|---|---|
| Does a sector baked by the command line load? | **Yes.** The club map draws: floor, walls, trusses, chains, sofas, crates, lights and clutter, with shadows. With your archives (2026-12-04) it draws whole |
| G-2: does one sector of this size load, and what does it cost? | **Yes, at no visible cost**, for the club map (3,501) and for all three maps in one sector (4,965, a streaming box of 454 × 361 × 352 m): no hitch and no frame rate trouble. So a scene your size does not need splitting into several sectors |
| G-3: does the far side pop in? | **Not in the club map.** Nothing popped in looking back along the hall, nor flying 200 m out and back. The hall still draws from a few hundred metres away |
| G-4: can the editor open the scene, one preview per object? | **It can, but slowly:** 3,501 previews took over 5 minutes. This shapes G2: a big scene will not be opened as one preview per object |
| G-5: does a new bake come into the running game without a restart? | **Yes, once the map streams out and in again.** We raised one crate 3 m, baked (16 s) and swapped the archive in with V beside it. The crate stayed put until V went about 5 km away and came back; then it floated. A restart is not needed. This is also the arena generator's R1 |
| G-6: Mod Organizer 2 | Needs your setup (below) |

**Collision.** The map stands about 50 m above the desert below it (ground at z 62.4, objects at z 110 to 124). Nothing in the sample is solid, so V falls through, and the look is done with EDGEbuilder's free camera. We baked a copy with `solid` on every mesh to see how far the meshes' own collision gets you:

| Meshes in the club map | Count |
|---|---|
| Game meshes with collision data (can be solid) | 1,476 |
| Game meshes without collision data | 907 |
| Your own meshes (not checked: not on our PC) | 903 |

Three of the four floor pieces and many wall pieces have no collision data. **The map cannot be walked without your collision boxes**, which is why B5-4 moved up.

On 2026-12-04 we deployed that solid copy together with your archives, which add your own collision sector. V could walk the map, and the walls stopped V. Your boxes are placed for your current build rather than the r27 layout, but they lined up well enough here. This test does not show how much of it was your boxes and how much the meshes' own collision.

## The command line

It is in EDGEbuilder 0.14.0 and later, in the package as `edgebuilder/cli.mjs` (installed, under `red4ext\plugins\REDnode\apps\edgebuilder\` in the game folder; or take it from the zip). It runs with Node. It needs REDbridge and the game's folder (it was tested with REDbridge 0.20.0).

```
node edgebuilder/cli.mjs check my_arena.scene.json
node edgebuilder/cli.mjs bake my_arena.scene.json --out build/arena --pack --json
```

| Option | Meaning |
|---|---|
| `--out <folder>` | Bake into a plain folder laid out like a project |
| `--project <path>` | Bake into a REDcode or WolvenKit project, as the Bake tab does |
| `--pack` | With `--out`: pack into `packed/archive/pc/mod/<name>.archive` with its `.xl`. `packed` is then a mod folder for a mod manager |
| `--dry-run` | Everything up to writing. The report lists what would be written |
| `--json` | One JSON report: counts, `errors`, `warnings`, `dropped` (id, kind, why), `needs`, `written`, the streaming box. Exit code 0, 1 for errors, 2 for bad usage |
| `--archive <file>`, `--root <folder>` | A mod's `.archive`, or loose files, to look in before the game's |
| `--overlap <share>` | Report objects that fill nearly the same box (0.98 by default, `off` for none) |
| `--offline` | `check` the file alone, without REDbridge or the game |

Every option, the report's fields and each error and warning code: [Generated scenes, The command line](generated-scenes.md#the-command-line-g1), its part "G1 as built".

In the scene file, `generator` (`name`, `version`, `build`) says which program wrote it, and `meta` on an object holds anything of yours. EDGEbuilder keeps both when it saves, copies `meta` to a duplicate, and never bakes either.

## What comes next

In order:

| # | Step | What it gives you |
|---|---|---|
| ✓ | **0.14.0 released** on 2026-11-27 | The command line and the schemas |
| ✓ | **The in-game look** (G-2 to G-5), done 2026-12-04 | One sector is enough at your size, and a re-baked map can be swapped in without a restart. Opening a big scene as previews is too slow, which shapes G2 | Whether a big scene must be baked as several sectors, and whether big scenes are edited in the game or in REDcode's sector view (G2) |
| 1 | **B4-4 Detail**, now first (2027-01-01): the probe's two rounds ran the same day (a mesh node can't hold full detail; an entity with `forceLODLevel` 0 can); next the cost at 200, 1,000 and 5,000 objects, then a Detail setting per object | Props that keep their finest shape at a distance (E4) |
| 2 | **Quest places** (B4c): a probe, then spots, trigger areas and map markers in the editor and the bake. Its probe waits on a test quest from the quest tool | Nothing for your maps directly; it delays step 3 |
| 3 | **B5-4 Colliders**: a probe of the nine fields where your `worldCollisionNode` differs from ours, then a `collider` kind in the scene and the bake | Your boxes baked by EDGEbuilder (E5), so the maps can be walked |
| 4 | Sector Tools (the 3D view and previews), world objects, editing the world | EDGEbuilder's other planned work |
| 5 | The rest of B5: lights, decals, particles and effects, sounds | E3, E8, E9 |
| 6 | **G2** big scenes in the editor, **G3** the round trip | E6, E7's floating check |

## What we need from you

| What | Why | State |
|---|---|---|
| **Your archives** for the meshes your scene uses | So the in-game look draws all 3,501 objects of the club map, not 2,591, and `check` can read your files | **Received** on 2026-12-01, checked; used for testing only, as you asked |
| **A check under Mod Organizer 2** (G-6), with 0.14.0 | We have no MO2 setup. The question: inside a game run by MO2, does EDGEbuilder see your mods (Assets tab, Mods), and does the Bake tab see a bake installed through MO2 as in the game? | 0.14.0 is out; the steps for this check will be posted here |
| Your view on decals before world objects | Decals (B5-2) moving ahead of world objects is still open. You said decals decide whether you can leave your current tool | Welcome any time |
| Notes on the command line once you try it | Missing report fields, unclear codes, options you need | Welcome any time |

Nothing is needed for the collision probe: your account of your boxes is its starting list.

## More detail

- [Requests](requests.md): each request and where it lands.
- [Generated scenes](generated-scenes.md): the plan for G0 to G3, the command line, and collision.
- [Detail settings](detail.md): B4-4.
- [Scene format](scene.md): formats 1 to 3, the schemas, the rule for change, the format changelog.
- [Tests](testing.md#g0-generated-scenes-the-look): the in-game look's steps and results.
- [Changelog](changelog.md): what each release changes.
