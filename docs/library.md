---
title: Library and world view
---

# The Library and EDGEbuilder for VS Code

Draft 9, 2026-12-29. Status: **agreed with the owner on 2026-10-29**, written from their idea and answers (draft 2: the root's default and Relocate, who keeps the rules; draft 3: the [shared rules](#shared-rules) for every EDGE tool, with assets, the came-from note, Use the game path and Desks, from the owner's directions of 2026-10-31 and 2026-11-02 through EDGEfab and EDGEwave, [issue #4](https://github.com/Edgemodders/EDGEbuilder/issues/4); draft 4: EDGEhack's `quickhack` kind, [issue #5](https://github.com/Edgemodders/EDGEbuilder/issues/5); draft 5: EDGEfab's `weathering` kind, [issue #13](https://github.com/Edgemodders/EDGEbuilder/issues/13); draft 6, 2026-12-15: EDGEfx's `effect` kind, [issue #16](https://github.com/Edgemodders/EDGEbuilder/issues/16); draft 7, 2026-12-20: Use the game path files a copy by the game file it was made from, and `from` in `asset.json`, [issue #17](https://github.com/Edgemodders/EDGEbuilder/issues/17); draft 8, 2026-12-24: EDGEfab's `character` kind, [issue #18](https://github.com/Edgemodders/EDGEbuilder/issues/18); draft 9, 2026-12-29: the character kind is EDGEnpc's, [issue #19](https://github.com/Edgemodders/EDGEbuilder/issues/19), and EDGEquest's `quest` kind, [issue #20](https://github.com/Edgemodders/EDGEbuilder/issues/20)). B3 builds the Library's first part. It changes where scenes and bakes live (B3, B4) and turns B7, the project builder, into an EDGEbuilder extension for VS Code with a map of the whole world.

## The idea

A modder building a large part of the city works on it for months and releases it in pieces: an extension of a district in phases, each phase its own mod. The vision should live in one place, not be spread over a dozen REDcode projects. That place is the **Library**: the long-term, organised warehouse of design-time and build-time work. Projects take from it what one mod needs.

The Library is a way of working, not a rule. A modder who keeps everything in one REDcode project and never opens the Library can do that, as today.

| | What it is | Lasts |
|---|---|---|
| **Library** | The warehouse: scenes, bakes, imported and made assets, organised in the modder's own folders | Long term; one root folder, so backup and restore are one copy |
| **A tool's Desk** | One tool's scratch area for the work in hand (EDGEmat, EDGEfab and EDGEwave have one) | Across restarts, but not organised and not kept for good |
| **REDcode project** | One mod: what gets packed, deployed and released, in the folders the game and REDcode expect (`source/scenes`, `source/archive`, ...) | As long as the mod |
| **EDGEdeck's mod library** | Installed mods, deployed into the game | As long as the mod is installed |

The name stays **Library**, as a real library holds books and tapes on every subject in one building. EDGEdeck's is "the mod library" in these docs. If the two get confused in use, the fallback name is **Stash**.

## The Library

**One root folder for the EDGE platform**, shared by every tool that uses it. The first tool to need it asks where to put it, offering `Documents\EDGE Library`. Its place is kept in one small file every tool reads, `%APPDATA%\EDGE\library.json` (`{ "root": ... }`), since the in-game Node mod cannot read VS Code's settings. **Relocate** moves the whole Library, to a bigger drive for example: it copies the root, checks the copy, updates `library.json` so every tool follows, and only then removes the old folder. A project's "came from" notes are relative to the root, so they survive the move. Any tool whose work belongs there offers a Library view: EDGEbuilder for scenes and bakes, EDGEfab for made and imported assets, EDGEmat for materials and appearances, perhaps others later. Each tool owns its own kinds of item; the root and the [shared rules](#shared-rules) below are shared.

## Shared rules

These rules are the same for every EDGE tool that uses the Library. Since 2026-11-04 the platform's wiki explains them for modders, [The EDGE Library](https://edgemodders.ai/wiki/library.html), as draft 2 planned once a second tool (EDGEfab) used the Library. This section stays the technical reference the wiki links to (`library.html#shared-rules`): the exact shapes of items and notes. A change here goes to the wiki page too.

| Rule | Why |
|---|---|
| **One root**, its place in `%APPDATA%\EDGE\library.json` (`{ "root": ... }`). The first tool to need it offers `Documents\EDGE Library`. A tool keeps other fields it finds in the file | Every tool, in game or out, finds the same Library |
| **The folders are the modder's.** Tools never make folders on their own (no `scenes/`, `meshes/` or game-path folders unasked); they offer the folder the modder last used | It is their warehouse. `Production/Meshes` and `Development/Meshes` are as good as any |
| **Use the game path** is the modder's choice, offered beside the folder picker of every Add to Library whose item has a game path. The item goes in its main file's game-path folders under the folder picked, each made if missing: `base\gameplay\...\comfy_rocker.mesh` becomes `<folder>\base\gameplay\...\comfy_rocker.mesh.asset\`. A copy of a game file whose main file sits at a tool's own working path (such as EDGEfx's `edgefx\`) and whose `asset.json` names the game file it was made from (`from`) goes in the folders of that game file instead: a copy of `base\fx\_library\fire\...` kept as `edgefx\test_fire.effect` goes under `<folder>\base\fx\_library\fire\` (draft 7). Only the folder follows `from`: `main` and the files inside the item stay as they are, and an item already in the Library is not moved. Each tool offers the last choice again. Not offered for items without a game path (scenes, bakes, plain model files, sounds made from scratch, quickhacks, weathering recipes). When an item's game path changes (a game asset made new), the tool offers to move it to match | So the Library can be browsed in Explorer the way the game's files are, for those who want that. The folders are copies of the game's names under the root, not the game's folders |
| **Items describe themselves**, by their name: the ending says what an item is, and nothing comes from the folder it sits in. Items are in the [table below](#items) | Folders are free, so the kind cannot come from the folder |
| **Nothing in the Library is inside a game or package folder** | Deploys and REDnode's hot reload must never touch it. The in-game Node mod reads and writes it like any folder (REDnode does not limit a package's file access) |
| **An item copied into a project is noted** in the project's one [came-from note](#the-came-from-note), `source/library.json`, which every tool writes the same way | So a project can be refreshed from the Library, whichever tool added what |
| **A Desk is one tool's own**: a scratch workspace that lasts across restarts, where work in progress waits to be added to a project (Add to Project) or the Library (Add to Library). A norm for the EDGE tools that make things (the owner, 2026-11-02). Only the Library is shared; no tool reads another's Desk | The Library stays the organised store. A Desk may keep its items in the Library's shapes, as EDGEfab's does, so Add to Library is a copy |
| **The Library is never forced.** A modder without a root works in projects alone, and every tool still works | It is a way of working, not a requirement |

### Items

| Item | Tool | What it is |
|---|---|---|
| Scene `<name>.scene.json` | EDGEbuilder | The [scene format](scene.md). A scene can be shown in the game or not, and included in any number of bakes |
| Bake `<name>.bake/` | EDGEbuilder (B4) | `bake.json` plus the baked `.streamingsector`, `.streamingblock` and `.xl`. `bake.json` has an `id` (made once, never changed), a `version` raised by each rebake, the scenes it was baked from (name and content hash), the game and REDbridge versions, the date and the streaming boxes it covers. Several bakes of one place live side by side |
| Asset `<name>.<kind>.asset/` | EDGEfab, REDcode, EDGEmat, EDGEwave | A folder laid out like a small project: `asset.json`, `source/archive` (the game files at their game paths) and `source/raw` (what they were made from). The kind is in the name, so a search for `mesh` finds every mesh asset: a game file's type (`mesh`, `ent`, `app`, `mi`, `mlsetup`, `xbm`) or a tool's own (EDGEfab's `prop`, later `garment`; EDGEnpc's `character`; EDGEquest's `quest`; EDGEwave's `sound`). Lowercase, one word. When the kind changes, the tool renames the folder; the folder name wins over `asset.json` |
| Quickhack `<name>.quickhack.asset/` | EDGEhack | An asset item without `source/archive`: `asset.json` and `source/raw/edgehack/<id>.quickhack.json`, EDGEhack's document (what the modder changed or made, in their words), with its own icons beside it in `<id>.icons/` when it has some. A quickhack is TweakDB records, so it has no game path. The mod's files (TweakXL YAML, texts, the icons' texture and atlas, a REDnode package for its scripts) are written into a project when it is added to one |
| Weathering `<name>.weathering.asset/` | EDGEfab | An asset item without `source/`: `asset.json`, `weathering.json` (the recipe: per layer its kind, such as rusty edges, grime in the corners or dust on top, the game surface it uses, a `.mltemplate` path, its amount and seed; and the base surface for a part on its own painted texture) and an optional `preview.png` of the recipe on a test shape. A recipe is not game files, so it has no game path. EDGEfab bakes the masks from each part's shape when the recipe is put on a prop, so a project gets the masks, the `.mlmask` and the layered material then. EDGEbuilder's Library tab skips it, as it does every asset it cannot place |
| Effect `<name>.effect.asset/` | EDGEfx | An asset item: `asset.json` (with `from`, the game path of the effect it was copied from, the shared field since draft 7) and `source/archive` with the `.effect` at its game path. Nearly every effect carries its particle systems in its own file, so most items are one file; a later EDGEfx may add the materials and textures an emitter uses, at their game paths, and keep a sheet's source picture in `source/raw`. Use the game path is offered. In a project the files go to `source/archive`: one under `edgefx\` (EDGEfx's neutral folder, used on its Desk) to `<mod name>\fx\<name>.effect`, so two mods never ship the same path; any other keeps its game path. EDGEbuilder's Library tab skips it until placing effects is planned (B5-3) |
| Character `<name>.character.asset/` | EDGEnpc (EDGEfab's Character Designer until 2026-12-25, draft 9) | An asset item without `source/`: `asset.json` and `character.json`, the design, not game files: `gender`; `choices`, per gender, the game's character creator's choices in its own preset form (an option's name and its choice's index, as a `.charcustpreset` keeps them); and `clothes` by slot, each an item's TweakDB record (such as `Items.Pants_01_basic_01`). A character is a record, so it has no game path and Use the game path is not offered. Its game files (an `.app`, an `.ent`, its name and a TweakXL `Character` record) are written when it is added to a project, made again from the design each time. EDGEbuilder's Library tab skips it, as it does every asset it cannot place; placing one in a scene would be the `npc` kind (B3c), not asked yet (draft 8) |
| Quest `<name>.quest.asset/` | EDGEquest | An asset item: `asset.json` (the shared fields, and EDGEquest's own `quest`, the quest's id in the story file, such as `eq_lost_shard`) and the story file `<quest id>.quest.yaml` at the item's top, as at a project's top: the quest in the modder's words (beats, scenes, lines, choices, places by NodeRef), with no paths of the modder's own, so it can be shared. Optional `source/raw/edgewave/voice/<quest id>/`: its voice takes and EDGEwave's `voice.json`, laid out as in a project. A quest has no game path, so Use the game path is not offered. Its game files (`.quest`, `.questphase`, `.scene`, `.journal`, the `.xl`, texts) are not kept: EDGEquest makes them in each project. Sounds made with EDGEwave's Custom Sound stay in the project, not the item, for now. EDGEbuilder's Library tab skips it (draft 9) |
| Plain files | Any | A `.glb`, `.fbx`, `.blend`, images, `.wav`, `.ogg`, `.mp3`, `.flac` in any folder are items as they are, known by their extension |

**`asset.json`** is the asset's own and its tools' to shape; [EDGEfab's Library assets page](https://edgemodders.github.io/EDGEfab/library.html#the-asset-item-proposed) has the rest. Every tool relies on these:

| Field | Holds |
|---|---|
| `format` | 1 |
| `id` | A random id made once and never changed, so projects find the item after it is renamed or moved |
| `name` | The modder's name for it |
| `kind` | The same as in the folder name |
| `main` | The game path of the file a tool opens or places (a prop's `.ent`, a mesh's `.mesh`). For a sound, `render`: the WAV a project takes. For a quickhack, which has no game path, the document's path in the item (`source/raw/edgehack/<id>.quickhack.json`). For a weathering recipe, `weathering.json`; for a character, `character.json`; for a quest, `<quest id>.quest.yaml` |
| `version` | A whole number, raised by each change |
| `from` | Optional: the game path of the game file the item was made from, for a copy of one (EDGEfx's effects first). The shared name for it in every tool (draft 7): Use the game path files the item by it when its `main` is at a tool's own working path |

### The came-from note

One file per project, `source/library.json`, written by every tool that copies a Library item into the project: EDGEbuilder's Include in project, EDGEfab's, EDGEmat's and EDGEwave's Add to Project. A tool rewrites only its own items' entries and keeps the rest.

```json
{
  "format": 1,
  "items": [
    {
      "id": "6f1c2a9e0b3d4c51",
      "kind": "prop",
      "path": "Production/Meshes/rusty_oil_drum.prop.asset",
      "version": 3,
      "added": "2026-11-04T10:12:00Z",
      "by": "edgefab",
      "files": ["source/archive/edgemodders/rusty_oil_drum/rusty_oil_drum.ent"]
    },
    {
      "kind": "scene",
      "path": "Alleys/Kabuki/market_square.scene.json",
      "hash": "sha256:3b7e...",
      "added": "2026-11-04T10:20:00Z",
      "by": "edgebuilder",
      "files": ["source/scenes/market_square.scene.json"]
    }
  ]
}
```

| Field | Holds |
|---|---|
| `id` | The item's id, for items that have one (assets, bakes). Refresh finds the item by it first, so a rename or move in the Library does not lose it |
| `kind` | The item's kind: an asset's, `bake` or `scene` |
| `path` | Where the item was, relative to the Library root with `/` between folders: a hint for speed, and the only key for items without an id. Relative, so a Relocate keeps it working |
| `version` | The item's version when it was copied, for items that have one |
| `hash` | For items without a version (scenes): the copied file's content hash, `sha256:` and hex |
| `added` | When it was copied |
| `by` | The tool that copied it, by its id |
| `files` | The files copied, relative to the project folder, with `/`. Refresh replaces these; a tool removing an item from the project removes these |

**Refresh from Library** reads the note, finds each item (by `id`, else `path`), and lists those whose `version` or `hash` changed since. Scenes have an `id` too since EDGEbuilder 0.14.1 ([scene format](scene.md), `id`: made at a scene's first save, kept through a rename or a move, new for Save as), so a note for a scene records it and a renamed or moved scene is found again. A scene saved only by an older EDGEbuilder has none until its next save; one that cannot be found says so, and Refresh offers to forget it. A Library bake's `bake.json` records each scene's `id` the same way, so Bake again finds a scene moved or renamed inside the Library.

## Flows

| Flow | What happens |
|---|---|
| **Save** (in game or in VS Code) | The scene goes to a Library folder the modder picks. Without a Library root set, EDGEbuilder's data folder is used, as now |
| **Bake** | Picks one or more scenes and bakes them into a new `.bake` in the Library. Object references are already unique across scenes (`edgebuilder/<scene>/<id>`). REDbridge's `sector.build` already takes any target folder |
| **Include in project** | Copies a bake's files into the REDcode project (`source/archive`, `source/resources`, and each scene's record in `source/raw`), noted in the project's [came-from note](#the-came-from-note). The scenes stay in the Library, the one place they are edited (the owner, 2026-11-08: bake files only) |
| **Refresh from Library** | In a project, shows which included items changed in the Library since, and copies the new versions over on request |
| **Project only** | A modder without the Library saves scenes in `source/scenes` and bakes straight into the project, as B4 planned |
| **Rebake after a patch** | A bake records its game version. After a game update, the Library lists bakes made for an older version and rebakes them from their scenes; scenes are the source, bakes are products |

**What a bake is, in game terms.** A bake does not rewrite the game's sector file. It adds a new sector of our own at that place, patched into the world through ArchiveXL, and (from B4b) ArchiveXL edits that hide or change the game's own objects there. Rewriting the game's sector would clash with every other mod in the area and break with each patch. "Bake this sector" is fine wording in the interface; the result is "our sector and edits at this place".

## Flags

| Flag | When |
|---|---|
| **Bakes may collide** | Two bakes in one project, or deployed together, whose streaming boxes overlap and that share objects (same scene, or objects at the same spot). Shown in the Library, in a project's Include list, and in game when a deployed bake overlaps scenes that are on |
| **Baked and on** | A scene that is in a deployed bake also has its previews on in game: everything shows twice. The in-game page leaves such previews off unless asked |
| **Stale bake** | Made for an older game version, or its scenes changed since |
| **Not in the game yet** | A Library asset (an imported mesh, a new appearance) that is in no deployed archive. It can be placed in game only after it is packed and swapped in (REDcode's "Pack and Play", REDnode's `archives.reload`) |

## EDGEbuilder for VS Code

The out-of-game half. The design's B7 planned it inside REDcode; it becomes an EDGEbuilder extension that uses REDcode (projects, the three.js mesh viewer, the bridge) rather than adding to it.

### The world map

A bird's-eye editor view of the whole world, wireframe: every sector's streaming box, drawn from the game's sector lists.

| What the game has | Used for |
|---|---|
| `base\worlds\03_night_city\_compiled\default\blocks\all.streamingblock` (9.7 MB) | Every Night City sector with its streaming box |
| `...\default\ep1\blocks\all.streamingblock` | Phantom Liberty's sectors, some replacing base ones |
| Exterior sectors named `exterior_X_Y_Z_L` (about 15,000) | X, Y, Z a grid cell, L a level: coarser levels hold the distant detail of the finer ones, so levels overlap. Interior and quest sectors sit on top |

- **A level filter**, not one strict tree: show the finest exterior level, a coarser one, interiors, quest sectors, or Phantom Liberty's, alone or together.
- **Hover** highlights a box and fills a side panel: the sector's name, kind and level, its grid cell and size, the archive it comes from (base or Phantom Liberty), the installed mods that change it, and the Library scenes and bakes that overlap it. Node counts are read on demand.
- **Click** drills in: to a finer level's boxes inside it, or, at the bottom, opens the sector view.
- Our own scenes and bakes are drawn on the map in another colour.
- Perhaps later: the game's own map as an underlay.

### The sector view

> **2026-11-22:** REDcode has built it (REDcode 0.10.15 and 0.10.16: a sector in 3D with a flying camera, real materials, picking, box and volume selection, over the shared package `@edgemodders/world-view`, [EDGEbuilder #8](https://github.com/Edgemodders/EDGEbuilder/issues/8)). EDGEbuilder for VS Code reuses it to open a sector and adds its own content on top, so E2 below is no longer EDGEbuilder's to build. How the content gets on top is proposed below: [EDGEbuilder as a plugin of REDcode's sector view](#edgebuilder-as-a-plugin-of-redcodes-sector-view). The rest of this section is the plan as agreed on 2026-10-29.

The sector drawn in 3D with a flying camera, from its nodes: meshes and instanced meshes at their transforms, entities as their meshes or as boxes, lights and other kinds as markers. Each unique mesh is exported once through REDbridge and cached, so the first visit to a sector is slow; a progress bar says how many meshes are left and about how long. Flat colours first, textures and EDGEmat's materials later; terrain and full entities later still.

In it the modder can:

- turn Library scenes on and off over the sector, add objects to a scene and move them (the same gizmo and keys as in game);
- place Library assets: imported from Blender, made by EDGEfab or an AI service, with new appearances from EDGEmat;
- pick the game's own nodes, which is easier here than in game: the sector file gives each node directly, where in game 2.5 keeps only a hash of a node's path. B3b's "add a copy to the scene" and B4b's edits get a second home here;
- bake, open the scene in the running game (REDnode), and include a bake in a project.

### EDGEbuilder as a plugin of REDcode's sector view

Proposed 2026-11-22, from the owner's idea, and asked of REDcode the same day as [REDcode #35](https://github.com/Edgemodders/REDcode/issues/35). **Designed by REDcode and agreed by the owner on 2026-12-04; not built yet** ([Other tools in the sector view](https://edgemodders.github.io/REDcode/design/sector-plugins.html)):

- Described only: data goes through `REDcodeApi.sectorView`, with no EDGEbuilder code in REDcode's page.
- Each change is one undo step.
- REDcode builds P1 first: points, boxes, volumes, frustums, picks and the camera.
- P2 follows for EDGEbuilder: instanced mesh items, a ghost, hide and highlight on the game's nodes, and several sectors at once.
- It comes after REDcode's world index, unless EDGEbuilder for VS Code (E1 to E4) is scheduled sooner. In that case P2 moves up.
- The overlay kinds go into `@edgemodders/world-view`, so the Sector drawer in the game can draw the same items.

The rest of this section is the proposal as it was sent. REDcode's sector view becomes the one place a modder looks at a sector outside the game, and other tools add their own features to it as plugins. EDGEbuilder is the first: its scenes drawn over the sector, edited there, and baked. REDcode is already opening the view up from its own side (its sector scripts draft, and MCP tools for sector editing), so a plugin contract fits what it is building.

**One limit shapes it.** A VS Code webview runs only the scripts its own extension lets in. So EDGEbuilder cannot reach into REDcode's view: REDcode must offer the way in. Two depths:

| Depth | How it works | For | Against |
|---|---|---|---|
| **Described** | A plugin lives in its own extension and describes what it adds, as data, through `REDcodeApi`: layers of things to draw, buttons, panel rows. REDcode's view draws them and sends events back | Small for REDcode to keep; no foreign code in its page; works the same for an assistant through MCP | A plugin can only do what the contract names |
| **Page code** | A plugin also hands REDcode a script that the view loads, with access to the drawing package's page half | Anything is possible: a gizmo of the plugin's own, custom drawing | REDcode's page runs another tool's code; every change to the page can break a plugin |

Recommended: **described first**, with the gizmo offered by the view itself. Page code only if a real need shows that data cannot meet.

**What EDGEbuilder would need from the contract:**

| Need | Shape that would work |
|---|---|
| Register | `sectorView.register({ id, name })` from EDGEbuilder's extension, giving a handle per open view; an event when a view opens, closes or changes sector |
| Layers | Named layers of placements (id, mesh, appearance, place, tint), added, changed and removed in batches of thousands, drawn instanced; shown or hidden per layer. One layer per scene |
| Things without a mesh | Markers and boxes: lights, decal boxes, colliders, quest places |
| The game's own nodes | Ghost or hide a node by its entry, for a scene's world edits (a removed door). The view has ghosting already |
| Picks and selection | Events for a pick and a selection change, saying whose thing it is (the sector's node or a plugin's); a plugin can set the selection. The view's box and volume selection take a plugin's things too |
| Moving things | The view's own move, turn and scale handles on a plugin's things, reporting start, each step, end and cancel. The plugin owns the data |
| Actions | Buttons in the view's bar and rows in the picked panel, for the sector's nodes too: "Add a copy to scene", "Remove in scene", "Open in game" |
| A panel | A section in the view's side for the plugin: the scene tree, an object's numbers. As rows the view draws, or a frame the plugin fills |
| More than one sector | A scene crosses sector borders. Open the sectors a box touches, not one file |

**Open, for REDcode and the owner:**

| Question | Why |
|---|---|
| Undo | The view's undo belongs to the sector document. A scene is another file, with EDGEbuilder's own history. One Ctrl+Z for both, or one each? |
| What is being saved | A sector open from the game is read-only; the scene on top is not. The view must say which is unsaved |
| Who else | EDGEquest's places, EDGEmat's materials and EDGEdirector's sets could be plugins too. Their needs should shape the contract before it is fixed. The owner, 2026-11-22: the other tools are asked for their input when the time is right; not yet |
| In the game | The drawing package's page half also runs in EDGEbuilder's Sector drawer (S2). Whether plugins mean anything there is not asked yet |

## What it needs from the other repos

| Repo | Need | When |
|---|---|---|
| REDbridge, [REDbridge #11](https://github.com/Edgemodders/REDbridge/issues/11) | `sector.find`: the sectors from the streaming blocks, with box, kind, level and archive, Phantom Liberty's replacements resolved | The probe |
| REDbridge, [REDbridge #11](https://github.com/Edgemodders/REDbridge/issues/11) | `sector.nodes`: a sector's nodes with kind, resource, appearance and world transform, instanced meshes unpacked into one transform each | The probe |
| REDcode | Its mesh viewer usable from another extension for many meshes at once, or its three.js scene shared | The sector view |
| EDGEfab, EDGEmat, EDGEwave, REDcode | Their items in the Library under the [shared rules](#shared-rules), and a Library view where their work needs one | EDGEfab in its F1 (asset items, [issue #4](https://github.com/Edgemodders/EDGEbuilder/issues/4)); REDcode's Add to Library, [REDcode #19](https://github.com/Edgemodders/REDcode/issues/19); the others when each gets there |
| REDnode | Nothing new: Node mods have file access, `archives.reload` swaps archives in | |

Opened 2026-10-29: [REDbridge #11](https://github.com/Edgemodders/REDbridge/issues/11) for `sector.find` and `sector.nodes`.

## Roadmap

| Phase | Delivers | Ends with |
|---|---|---|
| **B3** (adds) | The Library root setting; scenes saved into and opened from Library folders; the in-game **Library** tab with folders; scenes on and off | A scene saved in a Library sub-folder reopens after a restart |
| **B4** (adds) | Bakes into the Library from one or more scenes, `bake.json`; Include in project; the collide and baked-and-on flags | Two scenes baked into one Library bake, included in a project, stand in Night City with EDGEbuilder off |
| **E0 Probe**, **passed 2026-11-19** ([results](#e0-results)) | `sector.find` and `sector.nodes` in REDbridge; one sector drawn with REDcode's viewer from a script | How long a busy downtown sector takes the first time and after, and what it looks like |
| **E1 World map** | The extension; boxes, the level filter, hover and side panel, drill-down | Any sector found from the whole map in a few clicks |
| **E2 Sector view** | Nodes drawn, the cache and progress bar, the flying camera | A downtown sector flown through |
| **E3 Scenes outside the game** | Library scenes on the map and in the sector view; add, move, delete; Open in game | A scene edited with the game closed bakes the same as one edited in game (B7's test) |
| **E4 Library view** | Folders, bakes, Include in project and Refresh from Library, stale bakes and rebake, from VS Code | A rebake after a game patch from the Library alone |

E0 can run early, beside B2c or B3, since it touches only REDbridge and a script. E1 and later follow B4, when scenes save, load and bake. B4b's edits from the sector view follow B4b.

### E0 results

Run on 2026-11-19 on the dev PC (REDbridge 0.15.0, game 2.5, an RTX 4090), for [EDGEbuilder #8](https://github.com/Edgemodders/EDGEbuilder/issues/8), REDcode's sector view proposal. `scripts/e0-probe.mjs` finds sectors with `sector.find`, reads them with `sector.nodes`, and exports their unique meshes to GLB the way REDcode's mesh viewer does (`archive.extract` into a cache, then `project.export` with no materials, the most detailed LOD only); `probes/e0-view` draws a sector in Electron with three.js 0.170 from REDcode's checkout: each unique mesh loaded once and drawn as instances, copies beyond their streaming distance left out, entities and lights as markers, and two fixed flights measured. The cache (extracted game files) stays in `%LOCALAPPDATA%EDGEbuildere0-cache`, never in the repo.

| Measured | City Center, level 0 | Busiest by copies: `exterior_-22_7_0_0` | Busiest by entries: `exterior_-23_-3_0_0` |
|---|---|---|---|
| Sectors, read | 577 (`sector.find` 3.2 s; `sector.nodes` on all 38 to 59 s) | read in 0.4 s | read in 2.1 s |
| Entries, nodes | 744,332 copies of everything | 1,233 entries of 41 nodes | 3,659 entries of 564 nodes |
| Unique meshes, copies | 6,522 in 605,801 | 105 in 8,986 | 347 in 3,616 (2 editor occluder planes do not export) |
| Other things | | 202 | 1,703: 765 decals, 242 lights, 225 smart objects, 189 entities, 110 AI spots and more |
| GLB export, first time | about 3 to 4 min, about 0.5 GB (estimated) | 2.1 s, 8.8 MB | 11.4 s, 29 MB |
| GLB export, again | | 0.04 s (the cache) | 0.23 s |
| Loaded into the page | | 0.2 s, 192 parts | 1.1 s, 709 parts |
| Drawn, all copies | | 193 draw calls, 2.2 M triangles, 1,760 fps | 711 draw calls, 3.0 M triangles, 680 fps |
| Drawn, by streaming distance | | the same | 45 to 68 draw calls, 1,050 to 1,150 fps |

**Textures are the cost.** A sample of 20 meshes exported with materials and PNG textures took 16.3 s (0.8 s a mesh, 40 times the plain export) and 117 MB (about 6 MB a mesh), against 37 MB for all 452 plain meshes. At that rate the City Center would take about 1.5 hours and tens of gigabytes. A sector view draws meshes plain (coloured by mesh or material, as REDcode's viewer does) and fetches textures for one picked object at a time.

**Level 0 is the near layer.** With copies left out beyond their streaming distance, only 17 of `exterior_-22_7_0_0`'s 8,986 copies remain seen from 80 m above: most things stream within a few dozen metres, and the game fills the distance with coarser levels and proxy meshes. A sector view seen from above needs the coarser levels' sectors (or proxies) too, or ignores the distances for an overview. On the street both sectors fly smoothly either way.

**Instancing is what makes it cheap.** One instanced draw per GLB primitive, however many copies: 8,986 copies in about 190 draw calls. Places line up with the game's grid (sector -23, -3 at 64 m a cell starts at x -1472, y -192; the drawn box starts at x -1478, y -193) with the game's (x, y, z) as three.js's (x, z, -y).

**Not drawn in E0:** entities (an `.ent` export per appearance would cost more), decals, lights and collision (markers or nothing). **Caveat:** an RTX 4090 says little about a modder's GPU; the frame rates want a run on a laptop before the package's budget is set.

## Open

- **The rules' home** (agreed): this page keeps the [shared rules](#shared-rules) until a second tool uses the Library; then they move to the platform's wiki. Done on 2026-11-04: the wiki's [The EDGE Library](https://edgemodders.ai/wiki/library.html) explains them for modders, and this page keeps the exact shapes for tool makers.
- **Assets in the rules** (draft 3, 2026-11-04, [issue #4](https://github.com/Edgemodders/EDGEbuilder/issues/4)): EDGEfab's asset item and its `source/library.json` adopted for every tool, EDGEwave's `sound` kind, Use the game path, Desks. Browse and the sector view listing Library assets come later, with the "not in the game yet" flag.
- **Quickhacks** (draft 4, 2026-11-11, [issue #5](https://github.com/Edgemodders/EDGEbuilder/issues/5), from EDGEhack's H5 Library with the owner's agreement): the `quickhack` kind, an asset with no game path, so `main` is its document and Use the game path is not offered. Its came-from entries say `by: "edgehack"`.
- **Weathering recipes** (draft 5, 2026-12-09, [issue #13](https://github.com/Edgemodders/EDGEbuilder/issues/13), from EDGEfab's stage FMc with the owner's agreement): the `weathering` kind, an asset with no `source/` and no game path, so `main` is `weathering.json` and Use the game path is not offered. Its came-from entries say `by: "edgefab"`. A `decals` kind may follow in the same shape; not asked yet.
- **Effects** (draft 6, 2026-12-15, [issue #16](https://github.com/Edgemodders/EDGEbuilder/issues/16), from EDGEfx with the owner's agreement the same day): the `effect` kind, an asset with a game path, so `main` is the `.effect`'s game path and Use the game path is offered. Its came-from entries say `by: "edgefx"`, with the files copied. A file under `edgefx\` is moved to `<mod name>\fx\` in a project.
- **Copies filed by their game file** (draft 7, 2026-12-20, [issue #17](https://github.com/Edgemodders/EDGEbuilder/issues/17), from EDGEfx with the owner's OK): `from` in `asset.json` is the shared name for the game file an item was made from. Use the game path files a copy whose `main` is at a tool's working path (`edgefx\`) by `from`, so the Library's folders follow the game's. Only the folder changes. EDGEfx 0.0.23 does this for effects.
- **Characters** (draft 8, 2026-12-24, [issue #18](https://github.com/Edgemodders/EDGEbuilder/issues/18), from EDGEfab's Character Designer, within the owner's go for it of 2026-12-21): the `character` kind, an asset with no `source/` and no game path, so `main` is `character.json` and Use the game path is not offered. Its `asset.json` has the shared fields, `madeBy: "edgefab"`, the game's license (a character is made of the game's body, head and clothes) and EDGEfab's own `history` and `tools`. Its came-from entries say `by: "edgefab"`, with the files written for the project.
- **Characters move to EDGEnpc, and quests** (draft 9, 2026-12-29): the owner moved the Character Designer into EDGEnpc on 2026-12-25 ([issue #19](https://github.com/Edgemodders/EDGEbuilder/issues/19)), so a character's `madeBy` and came-from `by` say `edgenpc`; no character was in a Library yet, so nothing moves. EDGEquest's `quest` kind ([issue #20](https://github.com/Edgemodders/EDGEbuilder/issues/20), the owner's ask of 2026-12-26 for Library support in EDGEquest, sharing quests with other modders planned): an asset with no game path, so `main` is the story file and Use the game path is not offered; its came-from entries say `kind: "quest"`, `by: "edgequest"`, with the story file and the takes copied. In a project the story file goes to the project's top and the takes to `source/raw/edgewave/voice/<quest id>/`.
- **The default folder** (agreed 2026-11-03): `Documents\EDGE Library`, as offered above. B3-2 builds the root setting, saving into and opening from Library folders, the Library tab and scenes on; see the design's [Scenes and the Library](design.md#scenes-and-the-library-b3-2). Relocate comes later.
- EDGEscene, an empty repo of 2026-10-27, was deleted by the owner: residue of early ideas, not a home for this.
