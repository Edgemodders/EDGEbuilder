---
title: Arena generator
---

# <span class="y">Arena generator</span>: research

Draft 2, 2026-12-02. For the team building generated arena maps. The idea: a REDnode app, or a tool inside EDGEbuilder, that makes a new random arena from your existing map pieces, with a few settings, while the game runs, and lets you walk it right away. This page is about how to get there from what exists today: what already works, what is missing, the two ways to build it, and what we would need to learn first. **The approach is agreed on our side (2026-12-02, see [Decided](#decided)); nothing is built yet.**

Where your current requests stand is on [Arena maps](arena.md).

## The short answer

It can be done, and most of the pieces exist. One question decides the shape: **can a new layout be walked without restarting the game?** Spawning thousands of objects live is slow and gives no collision on most of your pieces. Baking is fast and gives full collision, but whether a re-baked sector replaces the old one in a running game is not yet known. We think the answer is a mix: generate and preview live, then bake and swap in to walk.

| Step | State |
|---|---|
| Your generator writes a scene EDGEbuilder reads | **Works today** (scene format 1, `generator` and `meta`) |
| Baking 3,500 objects, game closed | **Works today**: 5.8 s for the club map, 9.2 s with checks and packing |
| Your meshes and collision in the game | **Works today**, from your own archives and your own collision sector |
| A REDnode app with a settings panel that runs a program and swaps archives in | **Works today**: the parts are all in REDnode |
| A tool drawer inside EDGEbuilder | **Designed, probe built**, not yet a feature (Tools, phases T1 to T3) |
| A re-baked sector replacing the old one while the game runs | **Works, checked in the game on 2026-12-04** (R1): the game uses the new sector once it streams out and in again, for example after V goes far away and back. Not while V stands in it |
| Thousands of objects spawned live | **Not measured at that size**: about 46 ms an object, so roughly 2½ minutes for a club-sized map, and a frame-rate cost |
| Collision on objects spawned live | **Not tried**: most of your walls and floors have no collision of their own |
| A navmesh for a new layout | **Open**: needed only if NPCs fight in the arena |

## What your maps are made of

From the club map you sent (3,501 objects):

| | Count |
|---|---|
| Different files used | 482: 311 of yours, 171 of the game's |
| Placements on your files | 910 |
| Placements stretched (non-uniform scale) | 1,199 |
| Lights | 206 |
| Collision boxes for the club | 1,035, in your own collision sector |

The objects' names show how your generator thinks: by room. The biggest groups are `kit_hall` (597), `kit_galleries` (435), `kit_pit` (262), and smaller ones such as `kit_vip`, `kit_locker`, `kit_loading`, `kit_roof`. The game pieces you lean on most are from one modular kit, `int_ent_industrial_a`, whose walls and floors come in fixed lengths (100, 300 and 600 cm). That is a good sign: rooms built on a grid from a modular kit are what random layout generators handle best.

## The building blocks we have

### On EDGEbuilder's side

| Piece | What it gives a generator |
|---|---|
| [Scene format](scene.md) and its JSON Schemas | The file your generator already writes. `generator` (name, version, build) can hold the seed; `meta` on each object can hold its room and rule |
| The command line (`check`, `bake --pack`, `--json`) | Turns a scene into a packed archive and its `.xl` with the game closed, in seconds. A REDnode app can run it as a program |
| The bake (`sector.build` through REDbridge) | Meshes, entities and lights in one streaming sector. Solid meshes where a mesh has collision data |
| **Tools** ([design](tools.md)) | EDGEbuilder's plugins: a REDnode package that shows its own drawer inside EDGEbuilder's window and works on the scene through an API (add objects as one undo step, raycast, draw lines and boxes in the viewport, move the camera). The design is agreed and a probe is built; the Tools tab and the API are phases T1 to T3, not built yet |
| Assemblies (planned, B3b) | A group of objects saved as one piece and placed many times. A natural home for "a room module" |

### On REDnode's side

| Piece | What it gives |
|---|---|
| A Node half in every package | Plain Node.js: it can run your generator as a program, read and write files, and call REDbridge |
| `ui` and pages | A window or drawer with sliders, switches and a Generate button |
| `world.spawn`, `world.load` | Objects placed live, from a mesh, an entity or a scene file. About 46 ms each, one after another; far from V too (`alwaysSpawned`) |
| `archives.reload` | Swaps changed archives into the running game. 89 ms for your club map's bake |
| `game.player.teleport`, `world.ray` | Put V in the new arena, on its floor |
| Pins and the overlay | Labels and drawings over the game, for a quick layout preview without spawning anything |

## Two ways to make a map live

### A. Spawn it live

The app spawns every piece as a live object, as EDGEbuilder's previews do.

| For | Against |
|---|---|
| No restart, no archives, nothing written to the game folder | Slow at your size: opening your club map in EDGEbuilder (3,501 objects, one at a time) took over 5 minutes on 2026-12-04. Faster if spawns can overlap: not measured |
| Easy to change one room and see it | Costs frame rate: 200 live objects took a scene from 76 to 70 fps; thousands are untried (our G-4 check) |
| | **No collision on most pieces.** In the club map, 907 placements of game meshes have no collision data, including three of the four floor pieces, and your own meshes' collision is unchecked. Live collision would need box colliders added to spawned objects, which nobody has tried yet in our setup. You told us your earlier runtime-collider attempt did not work |
| | Decals and particles cannot be placed this way yet |

### B. Bake and swap it in

The app writes a scene, bakes it, packs it, and swaps it into the running game.

| For | Against |
|---|---|
| Fast to build: seconds, not minutes | The game uses a re-baked sector only after it streams out and in (R1, checked 2026-12-04). So Build swaps the map in while V is away from the slot, or sends V away and back before **Go**. No restart is needed |
| Plays like your shipped maps: native streaming, no frame-rate cost (200 baked solid crates cost nothing measurable) | ArchiveXL reads `.xl` files at game start. So the generated map needs **fixed slots**: sector names and a place in the world registered once, whose contents change |
| **Collision works**: your own baked boxes already do. Your generator can write the collision sector for the new layout the way it does today, and EDGEbuilder's own box colliders (B5-4) are coming | |

### Our recommendation: both, in two steps

1. **Preview** the layout live and cheaply: room outlines drawn over the game (lines and boxes, no spawning), or the rooms as plain blocks. Change the settings and the seed until it looks right.
2. **Build**: bake the map and its collision into the fixed slots, swap them in, and put V at the start point to walk it.

This rested on one check, R1 below, which passed in the game on 2026-12-04: the swap works once the map streams out and in, so step 2 needs no restart.

## Where the generator lives

The rules that make a good arena are yours, and you already have a generator. We would not rewrite it.

| Option | How | Notes |
|---|---|---|
| **1. Your generator as a program (recommended to start)** | The app's Node half runs your generator with the settings and a seed. It writes a scene file and a collision file, as today | Nothing to port. We need to know what it is written in and how it is started |
| 2. Your rules ported to JavaScript | The generator runs inside the app | Faster to call, and the preview can update as a slider moves. Worth it later, if at all |

Either way, the seed and the settings go into the scene's `generator` field, so any map can be made again, and each object's room and rule go into `meta`, which also prepares the round trip (hand edits kept across rebuilds, G3).

## An app now, or a tool in EDGEbuilder later

| | **A REDnode app** | **An EDGEbuilder tool** |
|---|---|---|
| What it is | Its own window with settings and Generate | A drawer inside EDGEbuilder's window |
| Can start | Now: everything it needs is in REDnode and EDGEbuilder's command line | After Tools T1 and T2 are built |
| Gets for free | Nothing of EDGEbuilder's | EDGEbuilder's camera, viewport drawing, undo, opening the result as a scene to touch up by hand |
| Who could write it | You, with REDnode's documentation, or us | You or us, against a published API |

Agreed: **start as a small app**, since it can start now, and **move it into EDGEbuilder as a tool** when the Tools API is out. We build the app's frame and you plug in your generator; see [Decided](#decided).

## What the app would do

A first sketch of the settings. Which ones matter is yours to say.

| Setting | Example |
|---|---|
| Seed | A number, and a "random" button. The same seed and settings always give the same map |
| Size | Number of rooms, or a footprint such as 60 × 60 m |
| Room mix | Which room types, and how many of each (hall, pit, galleries, VIP, loading) |
| Levels | One floor, or upper galleries and roofs |
| Cover and props | Density, from bare to cluttered |
| Lighting | A preset per room type |
| Slot | Which fixed slot to build into, so several maps can be kept side by side |

Buttons: **Preview** (outlines over the game), **Build** (bake, swap, and report), **Go** (V to the start point), **Save** (keep the scene file, with its seed, in the Library), **Open in EDGEbuilder** (to touch it up by hand).

## What we must find out first

Each is a short test, and none needs a big build.

| # | Question | How | Who |
|---|---|---|---|
| R1 | **Does a re-baked sector replace the old one in a running game?** | Our G-5 check, extended: one slot registered at start, re-baked with a room moved, swapped in; V away and back, or a teleport | Us, in the game. This decides A or B. **Answered on 2026-12-04: yes, once the sector streams out and in.** In your club map, one crate was raised 3 m, re-baked (16 s) and swapped in with V beside it. It stayed put until V went about 5 km away and came back, then it floated. So B works without a restart |
| R2 | Does the same work for your collision sector? | As R1, with your collision written for a changed layout | Us, with your collision file for two layouts |
| R3 | How fast can thousands of objects be spawned, and what do they cost? | Our G-4 check: your club map opened as live objects. On 2026-12-04 that took over 5 minutes for 3,501 objects, one at a time; the frame rate with all of them in was not measured | Us, in the game |
| R4 | Can a spawned object carry a box collider V can stand on? | Part of B5-4's probe, the live half | Us, in the game |
| R5 | Can a slot's place and size be fixed once, big enough for any map you would generate? | A streaming box large enough for the biggest map, at a fixed place | Us, offline, then in the game |
| R6 | Does a generated map need a new navmesh? | Your answer: do NPCs fight in these arenas? | You |

## What we would need from you

| What | Why |
|---|---|
| A description of your generator: what it is written in, how it is started, what it reads (room templates? rules?) and what it writes | To know whether the app can run it as it is |
| How rooms join: doorways, sockets, a grid size | The preview draws rooms and their joins |
| How you make the collision sector and the navmesh for a layout | Collision is what makes a map walkable; a navmesh is what NPCs walk on. If your navmesh is made by hand or by an external tool, a generated map is a harder problem |
| Two layouts of the same rooms, with their collision files | For R1 and R2 |
| Which settings you want | To shape the panel |

## What is not covered yet

| Gap | When |
|---|---|
| Decals, particles and fog volumes (917 decals and 168 particle systems in your build) | B5-2 and B5-3. Until then a baked map has none of them, unless your own archives carry them |
| Light shadow-fade settings | B5-1 |
| Full detail at a distance (your `forceLODLevel` 0) | B4-4, next in our order |
| Hand edits kept when a map is rebuilt | G3 |
| Running under Mod Organizer 2 | Your check (G-6). An app that swaps archives must write where the game reads them, which under MO2 is not the game folder |

## Decided

Agreed on our side on 2026-12-02:

| Question | Decision |
|---|---|
| A REDnode app first, or wait for EDGEbuilder's Tools? | **An app first**, moved into EDGEbuilder as a tool once Tools T1 and T2 are built |
| Who writes it? | **We build the app's frame**: the settings panel, Preview, Build (bake, pack, swap), Go, Save, Open in EDGEbuilder. **You plug in your generator**, run as a program with the settings and a seed, writing a scene file and a collision file as it does today. The rules stay yours |
| When? | **R1 rides on our in-game look at your club map**, which is next anyway. The rest (R2 to R5, then the frame) comes **after B5-4 Colliders**, since walking a map needs collision |

In our roadmap the work is three steps:

| Step | What | When |
|---|---|---|
| A0 Checks | R1 to R5 above | R1 passed on 2026-12-04, in the club map's look; R2 to R5 after B5-4 |
| A1 The app | The frame, with your generator plugged in | After A0, once we know how a map is walked (swap or restart) and have your answers on the generator |
| A2 The tool | The app moved into EDGEbuilder's Tools drawer | After Tools T1 and T2 |
