---
title: Design
---

# EDGEbuilder design

Draft 16, 2026-12-22: B3e Paths, the owner's idea, agreed the same day and first in the order: paths of points set with the camera, for EDGEdirector's camera and other tools, drawn over the game and never baked (see [Paths](paths.md)). Draft 15, 2026-12-13: B4c Quest places, planned and agreed with the owner the same day, and moved ahead of B4-4 Detail and B5-4 Colliders (see [Quest places](quest-places.md)). Draft 14, 2026-12-02: the arena generator, A0 to A2 (draft 13 2026-11-28, draft 12 2026-11-22, draft 11 2026-11-19, draft 10 2026-11-18, draft 9 2026-11-12, draft 8 2026-11-11, draft 7 2026-11-08, draft 6 2026-11-05, draft 5 2026-11-03, draft 4 2026-10-29, draft 3 2026-10-23, draft 2 2026-10-18, draft 1 2026-10-13). Status: **B0 to B4 passed in game**, released as 0.9.0 (B4-3 Library bakes passed on 2026-11-08); **0.9.1 is the first public preview** (2026-11-08, the wide-screen check passed, on Nexus Mods), 0.9.2 the same day hides the window in game menus; **B3c NPCs passed in game on 2026-11-12 and is released as 0.10.9**; **B2d-1 Import a model passed in game on 2026-11-18 and is released as 0.11.1** (2026-11-19, with EDGEfab's core 0.1.0 from npm); B2c and later on game 2.5. Draft 13, agreed with the owner on 2026-11-28 for EDGEdirector's and REDcode's requests: B3d Vehicles (see [Vehicles](#vehicles-b3d)), a scene's own `id` ([scene format](scene.md)), and assemblies taken into B3b and B4b ([World objects, Assemblies](world-objects.md#assemblies)). Draft 12 takes on scenes written by a program, agreed with the owner on 2026-11-22 after a modding team's requests ([Requests](requests.md)): phases G0 to G3 ([Generated scenes](generated-scenes.md)), B4-4 Detail ([Detail settings](detail.md)), and B5 split by kind. Draft 11 splits D1 after D0 passed in game (2026-11-19), agreed with the owner the same day: D1a picks doors, lists them on a World tab and removes them live, kept in the scene as world edits (scene format 3, a draft); D1b bakes the removals with their proxy meshes; 0.12.0 is released after both (see [Doors first](world-objects.md#doors-first-d0-to-d2)). Draft 10 pulls a narrow Doors slice (D0 to D2) ahead of the rest of B3b and B4b, agreed with the owner on 2026-11-18 for a modder who wants to remove doors (see [Doors first](world-objects.md#doors-first-d0-to-d2)). Draft 9 plans B2d, importing a GLB from inside EDGEbuilder, agreed with the owner on 2026-11-12 (see [Import a model](#import-a-model-b2d)). Draft 8 plans B3c, agreed with the owner on 2026-11-11 (see [NPCs](#npcs-b3c)); the test found that a person moves only through the AI's teleport command, on release (0.10.2). Draft 7 plans B4-3, agreed with the owner on 2026-11-08: Library bakes are made and changed on the Library tab, and Include in project copies the bake's files only, never its scenes (see [Library bakes](#library-bakes-b4-3)). Draft 6 splits B4, agreed with the owner on 2026-11-05: B4-0 the solid probe (passed), B4-1 Bake to project, B4-2 the Solid switch, B4-3 Library bakes; every question it must settle is on [the test page](testing.md#b4-bake). Draft 5 plans B3-2 Save, agreed with the owner on 2026-11-03 (see [Scenes and the Library](#scenes-and-the-library-b3-2)). Draft 2 added B2c and the release stages, draft 3 B3c, NPCs and scenes through REDnode. Draft 4, after a review of the other EDGE repos agreed with the owner: a bake probe before B2c, the order B3, B4, B3c, B3b, B4b, quest places as B4c, the open REDcode project through a REDnode service, and the public preview without B3b.

EDGEbuilder is a world builder for Cyberpunk 2077: pick an asset from the game's own files, drop it into the live game, move it into place, arrange a scene, and bake the scene into a streaming sector that loads like any other mod. It runs as a [REDnode](https://github.com/Edgemodders/REDnode) package, so the editor is a web page over the game and the logic is Node. [REDbridge](https://github.com/Edgemodders/REDbridge) supplies the asset list and does the baking, [REDcode](https://github.com/Edgemodders/REDcode) holds the project the bake lands in, and [EDGEdeck](https://github.com/Edgemodders/EDGEdeck) installs both EDGEbuilder and what it bakes.

## Where the idea comes from

World Builder by keanuWheeze, a Cyber Engine Tweaks mod, showed that a world editor can live inside the running game, and that its real product is not the preview but the exported streaming sector. EDGEbuilder is a from-scratch design of that idea for the EDGE platform. It uses none of World Builder's code, files, data lists or file formats, which its license reserves. What we took from studying it is understanding (the full findings are on the [study](study.md) page):

| Lesson | What it means for EDGEbuilder |
|---|---|
| The preview is not the product | Objects placed in the live game are previews. The bake is what players install. Preview fidelity matters less than bake correctness |
| The game's own API does the work | Codeware's static entity system spawns preview entities; native components give them a mesh, a light, a decal. Streaming sectors are plain game files. No engine patching |
| The editing model is table stakes | A scene tree with groups, select and multi-select, a gizmo, drop to floor, undo and redo, save and load. Nobody wants less |
| Streaming needs care | Every baked node needs streaming ranges and a stable reference. Get that right or the objects pop or vanish |
| Lists of game paths are a dependency, not an asset | World Builder ships 265,000 lines of extracted paths. REDbridge can read the same from the player's own game files on demand |

## Behaviours

EDGEbuilder is six behaviours. Each is described by what the player does and what happens underneath.

| Behaviour | The player | Underneath | Done by |
|---|---|---|---|
| **Browse** | Searches the game's assets by kind: meshes, entities, lights, decals, effects, sounds | REDbridge lists the game's archives by extension and path, once per game version, cached in the package's data folder. No shipped lists | REDbridge, Node mod |
| **Drop** | Picks an asset and it appears in front of the camera, or on the surface under the cursor | A preview entity spawns through the game API with a component for the kind. Entities from the game's templates spawn as they are | REDnode `api`, Codeware |
| **Position** | Moves, rotates and scales with a gizmo or the keys G, R and S; types numbers; drops to the floor; snaps | The overlay draws the gizmo over the game from projected positions. Each change sets the preview's world transform. Drop to floor is a physics raycast | Overlay app, REDnode `api` |
| **Arrange** | Groups, duplicates, hides, renames; selects many; undoes and redoes | The Node mod owns the scene tree and the history. Saved as a scene file | Node mod |
| **Bake** | Names the scene and presses Bake; after a restart the objects are part of the world | REDbridge writes a streaming sector, a streaming block and an ArchiveXL file into a REDcode project. EDGEdeck installs it | REDbridge, REDcode, EDGEdeck |
| **Return** | Loads a scene, keeps working, bakes again | Scene files are the truth; the preview is rebuilt from them | Node mod |

Everything else, favourites, prefabs, scattering, splines, areas, AI, is a later behaviour built on these.

## Two halves

A world builder has a runtime half and a project-time half. World Builder is only the first; EDGEbuilder is both, around one scene file.

| | Runtime builder | Project builder |
|---|---|---|
| Where | In the game, as a REDnode package | In REDcode, with the game closed |
| The viewport | The game itself: what you see is what you get | None in v1; a tree, a property grid and a map of the sector. A 3D view from meshes REDbridge exports is a later phase |
| Good for | Placing and judging: does the crate sit right in that alley at dusk | Tidying and shipping: renaming, ranges, validation, the bake, versioning the scene with the project, editing without a 2-minute game start |
| Owns | The preview entities and the editing session | The scene file in the project and the baked files |
| Talks to | REDbridge for assets and the bake | REDbridge for the bake, REDnode for "open this scene in the game" |

The scene file is the contract. Saved in a REDcode project it is a project file like a mesh or a script; the runtime builder opens it from there and saves back to it, and the project builder reads and bakes the same file. Without a project the runtime builder keeps scenes in its own data folder, and Bake asks for a project to put them in. "Open in game" from REDcode hands the scene to the running EDGEbuilder through REDnode, the same loop REDcode uses for mods.

The runtime half is v1. The project half starts with what costs little and pays at once: the scene file in the project, validation, Bake from the command palette, and the tree. Its 3D view waits until REDbridge exports meshes.

## The pieces

```
 ┌──────────────────────────── the game ────────────────────────────┐
 │  REDnode plugin ── spawns previews, sets transforms, projects     │
 │        ▲                        points, raycasts, draws windows   │
 └────────┼─────────────────────────────────────────────────────────┘
          │ pipe
 ┌────────┴──────────── REDnode host (outside the game) ────────────┐
 │  EDGEbuilder package                                              │
 │   overlay app ──── editor window: assets, scene, properties, bake │
 │     │ channel          and a transparent canvas for the gizmo     │
 │   Node mod ─────── scene tree, history, scene files, asset index  │
 │     │ JSON-RPC         and the bake                               │
 └─────┼─────────────────────────────────────────────────────────────┘
       ▼
   REDbridge ──── lists assets, reads mesh bounds, writes the sector
       ▼
   REDcode project ──── source/archive/<scene>.streamingsector, .xl
       ▼
   EDGEdeck ──── packs and deploys it; next start, it is the world
```

| Piece | Role in EDGEbuilder | Exists today |
|---|---|---|
| Overlay app (`entry`) | The editor: a panel docked to the right edge with Assets, Scene, Properties and Bake, and a full-screen transparent canvas behind it for the gizmo and selection outlines. Built with the REDnode UI kit | The host, windows, the kit, input, `channel`: yes |
| Node mod (`main`) | Scene state, undo history, scene files in `pkg.dataDir`, the asset index, the REDbridge client, the bake | Node mods, `pkg.dataDir`: yes |
| REDnode `api` | Spawn and despawn previews, set transforms, project world points to the screen, raycast, read the camera | Yes: calls, property reads, `api.$new` and `$set`, game callbacks, resource references from a path, and `world.spawn`/`move`/`remove` (REDnode 0.15.x, W1) |
| Codeware | The static entity system that spawns a preview entity at a transform and reports when it is assembled, so components can be attached | A dependency the player installs, as for most mods |
| REDbridge | `archive.search` for the asset list, CR2W reads for mesh bounds, and a new `sector.build` for the bake | Yes: search, CR2W, `mesh.info` and `sector.build` (0.6.0). REDnode shares one REDbridge with packages through `kernel.bridge()` |
| REDcode | The project the bake lands in; packs it | Projects, REDbridge integration and Pack: yes |
| EDGEdeck | Installs EDGEbuilder as a `rednode` package, and installs the baked mod from the REDcode project | Yes: Add from REDcode project, and the `rednode` kind (0.20.0) |
| ArchiveXL | Loads the baked streaming block into the world | A dependency of the baked mod, as for every custom sector |

EDGEbuilder is a **combined** package: a manifest with both `entry` and `main`. The page is the face, the mod is the brain, and they talk over `channel`. The page never touches files or the bridge; the mod never draws.

## The preview in the game

Every placed object is a preview entity. For the game's own entity templates the preview is the template itself, spawned at a transform with an appearance. For every other kind the preview is EDGEbuilder's own empty entity with one component attached when the entity assembles:

| Kind | Bakes to | Preview component | v1 |
|---|---|---|---|
| Mesh | `worldMeshNode` | `entMeshComponent` with the mesh, an appearance and a scale | yes |
| Entity | `worldEntityNode` | The `.ent` itself, with an appearance | yes |
| Light | `worldStaticLightNode` | `gameLightComponent`: type, colour, intensity, radius, angles | yes |
| NPC | Open: the game uses community and population spawner nodes; skipped by the bake until planned | The character itself, from a `Character` record or a template, spawned through REDnode, standing and friendly ([NPCs](#npcs-b3c)) | B3c, in game only |
| Decal | `worldStaticDecalNode` | `entDecalComponent` from a material instance | later |
| Particles | `worldStaticParticleNode` | `entParticlesComponent` | later |
| Effect | `worldEffectNode` | `entEffectSpawnerComponent` | later |
| Sound | `worldStaticSoundEmitterNode` | `gameaudioSoundComponent` | later |
| Collider | `worldCollisionNode` | `entColliderComponent` with a box, capsule or sphere; drawn by the overlay too | later |
| Reflection probe, fog, occluder | their world nodes | their components | later |
| Areas, splines, AI spots, communities, devices | their world nodes | helpers | not planned for v1 |

The empty entity, and nothing else, ships in a tiny archive of EDGEbuilder's own, authored as JSON in this repo and built by REDbridge. No gizmo meshes: the gizmo is drawn by the overlay.

Rules learned from the game, to be verified in B1:

- Components can be attached only while the entity assembles. The spawn is therefore event-driven: spawn, wait for assemble, attach, wait for attached, then the object is live. Moves requested earlier are queued.
- A moved preview gets a new world transform on the entity. The component follows.
- Selection shows as the game's own render highlight on the entity.
- Mesh bounds come from REDbridge reading the mesh file, not from loading the resource in the game. They are cached with the asset index. Entity bounds are the union of their mesh components' bounds, read the same way.

## The editor

| Part | What it shows |
|---|---|
| **Assets** | A kind picker and a search box over the asset index. Hover shows the path and size; a click or a drag into the viewport drops it. Recent and favourite assets at the top |
| **Scene** | The tree: groups and objects, with visibility and selection. Drag to reorder or regroup |
| **Properties** | The selected object or group: name, position, rotation, scale, appearance, the kind's own fields, streaming ranges with an auto button, the node reference |
| **Bake** | Built in B4-1 as a tab: the scene, the target REDcode project, what the checks say, Bake, what it wrote and what to do next, whether the scene changed since, and the project's bakes, each of which can be taken out |

The panel docks to the right edge. The rest of the screen is the viewport: in REDnode's interactive mode the page gets the mouse and keys, and the transparent canvas behind the panel draws the gizmo, the selection box and the outlines of colliders. In passive mode the game has the controls and the panel stays visible.

| Key or mouse | Does |
|---|---|
| Click | Select. Ctrl+click adds. Click empty space clears |
| Ctrl+drag | Box select |
| G, R, S | Grab, rotate, scale the selection; X, Y, Z lock an axis; digits type a value; Enter confirms; Esc cancels |
| Gizmo handle drag | Move or rotate along that axis |
| Ctrl+E | Drop to the surface below |
| Ctrl+D, Delete | Duplicate, remove |
| Ctrl+G | Group the selection |
| Ctrl+Z, Ctrl+Y | Undo, redo |
| Ctrl+S, Ctrl+Shift+S | Save the scene (it is saved after every change; this confirms it), Save as |
| Shift+A | Drop the last asset under the cursor |

**Viewport (B2a).** The page covers the game view (1920 x 1080 reference pixels) with the panel at the right. An **Edit** switch in the panel's title bar tints the rest by 4%, which puts it above REDnode's click-through threshold (alpha 8 of 255), so the viewport takes the mouse; with Edit off it is see-through and the game has the mouse. Each frame the page reads one value from the game, the first-person camera's local-to-world matrix, and projects everything itself; how the game's screen maps camera space is learned from three `CameraSystem.ProjectPoint` calls whenever the field of view changes, so the gizmo lines up whatever units `ProjectPoint` answers in. Picking is a ray from the cursor against each object's box from the asset index. Moves go to the preview with `world.move`, one waiting at a time; the mod saves the result. A mesh's scale is fixed when its component is built, so a new scale rebuilds the preview.

**Builder mode (B2b).** With Edit on, the screen should show only the world and the editor. EDGEbuilder hides the game's own HUD (minimap, quest tracker, crosshair) through the game API, the way photo mode and scenes do; raising the scene tier is the known route, and it also changes what V can do, so it is tested with the camera. Other packages' overlay windows and HUD widgets need the host: a solo mode asked of REDnode ([REDnode #7](https://github.com/Edgemodders/REDnode/issues/7)), shipped in REDnode 0.18.0 as `ui.solo` and not used by EDGEbuilder yet. Everything comes back when Edit is switched off.

**Camera (B2b).** While Edit is on, EDGEbuilder looks through a camera of its own: an empty entity with a `gameCameraComponent` built by `api.$new`, switched on with `Activate()` at V's view, so nothing jumps. V stays where V is: unlike moving the player as an orbit camera (the approach World Builder verified), nothing happens to V, and V's own camera comes back with `Activate()` on V's first-person camera component. The page flies it (right mouse to look, W A S D Q E to move, the middle mouse to orbit and pan, the wheel to dolly, F to frame) and sends one move a frame; the viewport reads the camera's own matrix, so the gizmo stays true. Drops land where the camera looks. What builder mode changed is written down first, so a stopped EDGEbuilder puts V's camera and scene tier back when it starts again. The B2b test answered the open question: the world stays loaded far from V, so the camera roams freely.

**Picking.** A ray from the cursor, built from the camera's transform and field of view, tested against each object's oriented bounds in the Node mod. The nearest hit wins; an object whose bounds sit inside another's is preferred. Surface hits use the game's physics raycast.

## Files

| File | Where | What |
|---|---|---|
| `<name>.scene.json` | Any folder in the [Library](library.md); the REDcode project, under `source/scenes/`; or `scenes/` in `pkg.dataDir` (B3-2: all three, the player's choice) | A scene: format version, game version, name, groups and objects. The contract between the two halves |
| `index/<game version>.json` | `pkg.dataDir` | The asset index: path, kind, size and, for meshes, bounds and appearances |
| `settings.json` | `pkg.dataDir` | Editor settings |
| `<scene>.streamingsector`, `<scene>.streamingblock`, `<scene>.xl` | The REDcode project, under `source/archive/` and `source/resources/` | The bake |

A scene object, in EDGEbuilder's own shape:

```json
{
  "id": "obj_01J9",
  "kind": "mesh",
  "resource": "base/environment/decoration/.../crate_a.mesh",
  "appearance": "default",
  "transform": { "position": [x, y, z], "rotation": [x, y, z, w], "scale": [1, 1, 1] },
  "streaming": { "primary": 60, "secondary": 48 },
  "ref": "edgebuilder/my_scene/crate_a_01",
  "props": { "shadows": "default" },
  "group": "grp_01J8"
}
```

Rotation is a quaternion in the file and Euler angles in the panel. Streaming ranges default to a function of the object's size and can be edited. The reference is generated and unique within the scene.

## Scenes and the Library (B3-2)

Agreed with the owner on 2026-11-03. Until B3-1 there is one scene, `scenes/working.scene.json` in `pkg.dataDir`. B3-2 makes scenes files the player names, keeps and opens again.

| Part | What |
|---|---|
| **Named scenes, saved as you go** | The Scene tab shows the open scene's name, with **New**, **Open**, **Save as** and **Rename**. Every change is still written to the file at once, so nothing is ever unsaved; Ctrl+S says "Saved", Ctrl+Shift+S is Save as. Undo history belongs to the open scene: opening another starts a new one. A `game` the file already has is kept (EDGEbuilder cannot read the game's version yet) |
| **Three places** | The **Library** (any folder under its root), the **open REDcode project** (`source/scenes`), and **This PC** (`scenes/` in `pkg.dataDir`, always there). The Library is never forced: without a root, scenes go to the project or This PC |
| **The Library root** | Shared by the EDGE tools, kept in `%APPDATA%\EDGE\library.json` as `{ "root": ... }` ([Library](library.md)). Settings offers `Documents\EDGE Library` (the real Documents folder, wherever Windows keeps it) and a **Change** button. Relocate waits for later |
| **The Library tab** | One tree with three sections: Library (the modder's folders), Project: name, This PC. A click opens a scene; each row shows the object count and when it last changed. **New folder** inside the Library. Scenes are found by their `.scene.json` ending, in any folder |
| **Back where you were** | `session.json` in `pkg.dataDir` records the open scene and the scenes that are on; the next start opens the same scene. The old working scene stays under This PC as "Working scene" |
| **Previews after a save** | The open scene's previews come back by themselves once a save is in, as scenes on do (0.6.1, the owner's finding in the B3-2 test). They wait for `game.state().world`: the first OnGameAttached of a game start comes during the load (0.6.7) |
| **Previews far from V** | Every preview, every shown scene and the editor camera spawn with `alwaysSpawned` (0.6.5, [REDnode #41](https://github.com/Edgemodders/REDnode/issues/41), REDnode 0.58.0): the game then brings them in wherever V is, and they stay until removed. This replaced a limit of 300 m from V or the camera. The game's ground is solid only near the camera (step 29), so Drop at click and Drop to floor, which look up to 1000 m, need the camera near the spot |
| **Objects drawer** | The owner's ask in the B3-2 test (0.6.2): **Objects** on the Library tab's Picked panel slides a list out to the left of the window, of the picked scene or else the open one (`scene.peek` reads a scene that is not open). Two clicks on a row: its scene opened if needed, Edit on, the camera in front of the object as Frame does, the object selected, its preview and those near it placed (`scene.goTo`). The trash asks in the row, then deletes: with Undo in the open scene, for good in another, whose file is written (`scene.removeFrom`) |
| **Close** | The owner's ask after the B3-2 test (0.6.4): the scene's previews leave the world and no scene is open (`scene.file` empty, and `open: ""` in `session.json`, so the next start stays that way). Drop, paste and Save as ask for a scene first. Scenes shown beside it stay |
| **Scenes on** | Any scene but the open one can be switched **on**: its objects show in the world while another is edited, and cannot be selected. They are placed by REDnode's `world.load(scene, { wait: false })` (REDnode 0.56.1 and later), which creates each entity without waiting for it to come into the world, so a far scene costs no time and shows when the camera or V gets near. After a save loads they are loaded again. Opening a scene that is on switches it off first |
| **EDGEbuilder's service** | `service.mjs` beside `mod.mjs` (it imports from it, so they share the scene): `scenes()` lists every scene with its name, place, file, object count, and whether it is open or on; `refs(scene)` gives a scene's objects with id, `ref` (generated as `edgebuilder/<scene>/<id>` when missing, as the bake does), kind, resource, position and rotation, for EDGEquest ([issue #3](https://github.com/Edgemodders/EDGEbuilder/issues/3)); the event `scene-changed` after the open scene changes. Both functions are `@tool` and `@readonly`, so assistants read them without asking. Placing quest places stays in B4c |
| **Ultrawide** | `"fill": "screen"` in the manifest (REDnode 0.50.0, [REDnode #32](https://github.com/Edgemodders/REDnode/issues/32)): the page is 1080 high and as wide as the game view. The viewport's canvas follows the page's width and its `resize`, and the panel stays at the right edge |

**Ends with:** a scene saved in a Library sub-folder reopens after a game restart, another scene shows beside it while switched on, and `scenes()` and `refs()` answer through REDnode.

## Baking

`sector.build` is a REDbridge method (0.6.0): it takes a scene file and a target folder and writes, with WolvenKit's own writers, one `worldStreamingSector` with a node per object and a node-data entry carrying position, orientation, scale, bounds and streaming distances; one `worldStreamingBlock` whose descriptor holds the sector's streaming box; and an ArchiveXL `.xl` that registers the block. Into a REDcode project they go under `source/archive` as game files, so the project packs them without conversion.

Validation before the bake: every object has a resource that exists in the game, a unique reference, and finite streaming ranges; the scene is not empty; the target project exists. The bake is repeatable: the same scene bakes to the same files.

After the bake, EDGEdeck's Add from REDcode project puts the packed mod in the library, deploy links it into the game, and the next game start shows the objects for real, with the preview entities gone.

| Part of the bake (B4-1) | How it works |
|---|---|
| **Library bakes (B4-3)** <a id="library-bakes-b4-3"></a> | A folder `<name>.bake` in a Library folder, laid out like a small project: each of its scenes is baked into it exactly as into a project (one sector, block, `.xl` and record per scene, so each loads only near its own place), with `bake.json` on top: `id` (made once), `version` (raised by every change), the scenes with their Library paths and `bakeHash`, the date and REDbridge's version. No REDcode project is needed to make one. The Library tab makes it (Bake into Library on a picked scene) and changes it (Add open scene, a scene's trash icon, Bake again, Delete). **Include in project** copies its files into the open project and writes the came-from note `source/library.json` (`kind: "bake"`, `id`, `path`, `version`, `files`); it stops when the project has a bake of the same scene that is not from it. The scenes stay in the Library (the owner, 2026-11-08). The project's records say `library: { id, name, version }`, so the Bake tab says where a bake came from and offers **Update** when the Library's version is newer; a scene taken out of the bake since leaves the project with the update. Baking a scene straight into the project makes that bake the project's own. Flags: stale (a scene's `bakeHash` differs from the bake's), scene missing, collides (two Library bakes hold the same scene or a scene of the same name), in game, in project. `src/bake.ts` holds it, without REDnode |
| **What a bake leaves in the project** | `source/archive/edgebuilder/<slug>/` (sector and block), `source/resources/archive/pc/mod/<slug>.archive.xl`, and `source/raw/edgebuilder/<slug>.bake.json`, its record: the scene's name and file, a hash of what the bake uses, object count, date, REDbridge version, streaming box, needs. The raw folder is not packed. `src/bake.ts` holds it, without REDnode |
| **Changed since** | The record's hash against the scene's now (`bakeHash`): objects' kind, resource, appearance, transform, streaming, reference and props, so a preview coming or going or a regrouping does not count |
| **Baked and on** | `deployedBakes` reads every `.xl` in `archive\\pc\\mod` and each REDmod's `archives` folder (REDcode's `redcode.pack.redmod`) for an EDGEbuilder streaming block. The open scene whose bake is in the game places no previews by itself, on opening or after a save, and says so; Rebuild previews brings them back to edit it. A shown scene's previews stay off too after a restart, and Show in world still asks for them |
| **A project's and a mod's files** | `sector.build` gets `root`, the project's `source\\archive`. A mod's object gets its bounds from where it is, since `archive` takes one mod only; REDbridge then warns and bakes, and the panel names the mods. REDbridge before 0.12.0 takes no `root` and reads only the game's files |
| **The `.xl`** | `settleXl`: REDbridge before 0.12.0 writes a resource patch, which becomes `streaming: blocks:` |
| **Solid (B4-2)** | A mesh's `solid` in the scene file. A new mesh starts solid (the owner, 2026-11-05); absent means not solid, so older scenes keep what they baked. REDbridge writes the node round 3 proved. `hasCollision` from `mesh.info` tells which meshes cannot be solid: the switch greys out, the Bake tab names them, and `solidForBake` bakes them as plain meshes. Previews stay walk-through until baked. `solid` joins `bakeHash` only when set, so an older bake does not read as changed |
| **Seen from (B4-2)** | An object's `streaming` in the scene file, set in the Selected panel (0.8.1, the owner, 2026-11-08); empty means REDbridge's rule by size, largest side × 11 m, 40 to 400. The game also hides a mesh by its size (about 60 m for a crate), so the node's `forceAutoHideDistance` must match: [REDbridge #16](https://github.com/Edgemodders/REDbridge/issues/16) |

## NPCs (B3c)

Agreed with the owner on 2026-11-11, with the five recommendations below. People stand in a scene beside meshes and entities, in the running game only. Nothing new is needed from the other repos: REDnode 0.58.0 spawns `Character.*` records that hold their spot and stay friendly to V (its H2c, passed in game on 2026-10-26), its `world.load` reads the [format 2 draft](scene.md#format-2-draft-npcs), and REDbridge reads TweakDB offline from 0.8.0 on.

| Part | What the modder sees | How |
|---|---|---|
| **Browse** | **NPCs** in the Assets tab's kind tabs; a search finds the in-game name ("Judy") or the record (`Character.Judy`); each row shows both | REDbridge's `tweakdb.records` of type `Character` with `fullDisplayName`, `displayName`, `entityTemplatePath` and `appearanceName`, paged. Kept: records with a template, without `_inline` in the name. Cached in the index folder as `npcs-<game>.json`, read again when the game changes (the first TweakDB read takes about 12 s) |
| **Drop** | Drop, Drop at click and Drop to floor, as for an entity | `world.spawn({ record, appearance })`; REDnode holds and befriends a `Character.*` record |
| **Appearance** | The picker lists the template's appearances | `mesh.info` on the record's `.ent`. Dropped with none picked: the record's `appearanceName` when it names one, else the one the game picked at random, read back from the entity and kept, so the person looks the same after a restart |
| **Position and arrange** | Gizmo, G and R, select, groups, duplicates, copies, undo. A person-sized box, 0.6 × 0.6 × 1.8 m, shows the selection | `world.move` while dragging. Heading only: a turn keeps the person upright. No scale, Solid or Seen from |
| **Save** | Scenes keep their people | The `npc` kind with `record`, `appearance`, `transform`, `props.behaviour: "idle"`. A file says `format: 2` only when it holds an NPC; others stay format 1. Format 2 is pinned in docs/scene.md once B3c passes in game |
| **Bake** | The Bake tab names the NPCs a bake leaves out: they show only while EDGEbuilder or another package loads the scene | `bakeInput` keeps only the kinds `sector.build` writes, so REDbridge reads format 1 as before, in project and Library bakes alike |
| **People in a baked mod** | A modder bakes the props and has a script (EDGEquest, any REDnode package) load only the scene's people, or keeps people in scenes of their own; the wiki's baking page says how (2026-11-17) | `world.load` spawns every kind, so a script passes the scene with its `npc` objects only; [REDnode #49](https://github.com/Edgemodders/REDnode/issues/49) asks for a `kinds` option |
| **Through REDnode** | Another package, or an assistant through REDnode's `world_load`, loads the scene with EDGEbuilder off | REDnode's own reader; `service.mjs`'s `refs()` lists people too |

| Decision (2026-11-11) | Chosen |
|---|---|
| The open scene's previews through `world.load`? | No: `world.spawn` per object, since EDGEbuilder needs each object's id to move, select and respawn it, and `world.load` makes the same calls inside. Other scenes shown beside the open one already go through `world.load` |
| A dropped person's appearance | The record's own, else the one the game picked, read back and kept |
| Tilting a person | Heading only |
| People that mods add through TweakXL | Later: the offline TweakDB has the game's records only. REDnode reads the live ones, a step of its own |
| One phase or two | One: B3c, 0.10.0 |

What the in-game test answers (N1 to N6) is on [the test page](testing.md#b3c-npcs).

## Vehicles (B3d)

Agreed with the owner on 2026-11-28 ("do all three", on [EDGEbuilder #6](https://github.com/Edgemodders/EDGEbuilder/issues/6), EDGEdirector's ask). Vehicles stand in a scene as people do: on the stage, for EDGEdirector to direct. EDGEdirector needs a vehicle with a record and a place; what it does over time is EDGEdirector's. Built like B3c, one phase.

**V0, the first probe, ran on 2026-11-28** through REDnode's MCP tools in the owner's game (REDnode's `world.spawn`, no REDnode change): `Vehicle.v_standard2_archer_hella_player` spawned 8 m in front of V as a real `vehicleCarBaseObject` with its appearance (`archer_hella__basic_player_01`), settled 15 cm onto its wheels, stayed where it was put (upright, no drift), and went with `world.remove`. So the spawn needs nothing new from REDnode.

| Part | What the modder sees | How |
|---|---|---|
| **Browse** | **Vehicles** in the Assets tab's kind tabs and a Vehicles place in the Explorer, by in-game name ("Archer Hella") or record | REDbridge's `tweakdb.records` of type `Vehicle`, with the display name, the entity template and the appearance, cached beside the people's (`index/vehicles/<game>.json`). Kept: records with a template, without `_inline` |
| **Drop** | Drop, Drop at click and Drop to floor | `world.spawn({ record, appearance })`, as V0 did |
| **Appearance** | The picker lists the template's appearances | `mesh.info` on the record's `.ent`, as for people |
| **Position and arrange** | The gizmo, G and R, groups, duplicates, undo. No scale, Solid or Seen from | `world.move`, or the vehicle's own teleport if a moved car keeps its old physics place (V1) |
| **Save** | Scenes keep their vehicles | The `vehicle` kind: `record`, `appearance`, `transform`, `ref`, `props` (empty for now), the shape EDGEdirector asked for. It joins the format 3 draft, so a scene with a vehicle says `format: 3`; format 3 is pinned once its world edits and vehicles have both passed in game |
| **Bake** | The Bake tab names the vehicles a bake leaves out, as it does people | `bakeInput` keeps only the kinds `sector.build` writes. Whether a parked car can be baked (an entity node with a vehicle's template) is V5, for later |
| **Through REDnode** | Another package (EDGEdirector), or `world_load`, loads the scene with EDGEbuilder off | REDnode's reader takes format 3 already ([REDnode #51](https://github.com/Edgemodders/REDnode/issues/51)) but spawns only the kinds it knows: a request to REDnode for the `vehicle` kind, filed when B3d's shape is built, in step with the format as `npc` was |

| Question | Why it matters |
|---|---|
| V1 | Does `world.move` move a vehicle, or does its physics body stay behind? Decides the move path |
| V2 | Does a placed vehicle stay put through a long wait, a fast travel, traffic passing and V bumping it? |
| V3 | Does it come back with the scene after a save load (EDGEbuilder spawns again, as for people)? |
| V4 | Do AVs and bikes (`Vehicle.av_*`, motorbikes) spawn and stand the same way? |
| V5 | Can a parked vehicle be baked (a `worldEntityNode` with the vehicle's `.ent`), and is it usable then? Later, and not needed by EDGEdirector |

| Decision (2026-11-28) | Chosen |
|---|---|
| A kind of its own or an `entity` | Its own: `record`, not `resource`, as for people, so EDGEdirector finds it by kind |
| Format | The format 3 draft, not a format 4: REDnode already reads 3, and format 3 is not pinned yet |
| Place in the order | After B5-4 Colliders, before S2. A small phase like B3c, and EDGEdirector needs it after its D6 |

## Import a model (B2d)

**Agreed with the owner on 2026-11-12, with the recommendations below.** A textured GLB on this PC becomes a prop in the running game, from inside EDGEbuilder: pick the file, press Import, and a moment later it is picked on the Assets tab, ready to Drop. With **Watch** on, saving the GLB again (from Blender, say) brings the change into the game, and every copy already placed shows it. It waits on EDGEfab's first release, which waits on [EDGEmat #7](https://github.com/Edgemodders/EDGEmat/issues/7).

Nothing in this is new work for the game side. Each step already exists in another EDGE tool; EDGEbuilder strings them together in its Node mod, as REDcode's Pack and Play does in VS Code:

| Step | What the modder sees | How, and whose code |
|---|---|---|
| **Pick** | GLB files on the Library tab: in Library folders, the open project's `source\raw`, and EDGEfab's Desk (a third place, `%LOCALAPPDATA%\EDGEfab\desk`). Or a path typed in | The Library tab's tree, which already lists places and folders; a plain `.glb` is already a Library item (docs/library.md, "Shared rules"). A Desk item (`<name>.prop.asset`) is already prepared |
| **Prepare** | The Picked panel shows its size, parts and levels of detail before Import; a model with no real size asks how tall it is | EDGEfab's `makeModel({ from: "file" })`: real size, standing on its base, facing the game's forward, three levels of detail, textures written out, parts grouped. `setSize` for the height. Skipped for a Desk item |
| **Add to project** | The prop's files go into the open REDcode project under `<modder>\props\<name>\` (EDGEfab's game path, the same in every project), solid by default | EDGEfab's `addToProject`: the mesh imported over a template through REDbridge's `project.import`, materials through EDGEmat's core, an `.ent` with collision (physical mesh, box or none), a came-from note. A second Import of the same name replaces it |
| **Pack and swap** | The busy bar says Packing, then Swapping | REDbridge's `project.pack`, then REDnode's `archives.reload` with the packed archive (the `archives` permission, which the player allows). A new archive is added to `archive\pc\mod` and stays installed |
| **Drop** | The Assets tab opens on the new prop, picked, with Drop where I look and Drop at click | B2c's scan of the project's `source\archive` finds the `.ent`; EDGEbuilder picks it |
| **Watch** (B2d-2) | A Watch switch on an imported model: on save, the same steps run again, and placed copies change in place | A file watcher on the GLB, debounced; REDnode spawns again what uses a swapped file (`world.onRespawn`, which EDGEbuilder already follows) |

| Decision (2026-11-12) | Chosen |
|---|---|
| Where the GLB work runs | **In EDGEbuilder's Node mod, through `@edgemodders/edgefab-core`**, the EDGE rule for one tool using another's functions ([tools together](https://github.com/Edgemodders/EDGEfab/blob/main/docs/tools-together.md), rule 1), with REDnode's `kernel.bridge()` passed in (rule 4). Other ways considered: EDGEfab shipping a REDnode package of its own (its core gets a second home), or handing the file to EDGEfab in VS Code (works only while VS Code runs) |
| A project needed? | **Yes**, as for a bake: the files go into the open REDcode project and Import says so when none is open. Import into the Library (an `.asset` item, then Include in project) is later, with EDGEfab's Add to Library |
| Picking the file | **The Library tab's tree**, with the Desk as a third place, and a typed path for anything else. A real file dialog for pages is a REDnode request, not needed to start |
| Generate from words (Tripo, GPT Image) | **Not in EDGEbuilder**: EDGEfab's. What EDGEfab makes waits on its Desk, which the tree shows, so a generated prop is one Import from the scene |
| Collision | **EDGEfab's default, a physical mesh**, with box and none in the Picked panel |
| Watch | **In the phase, as its second part** (B2d-2), after the first passes in game |
| Phase name and place | **B2d**, beside B2c (Browse and Drop of other files), next after EDGEfab's first release |

**Build plan:**

| Part | Delivers | Ends with |
|---|---|---|
| **B2d-0 Probe**, **passed 2026-11-13** | No interface. A script (`scripts/import-probe.mjs`) runs edgefab-core (from EDGEfab's checkout until it is published) on a GLB into a scratch project with a real REDbridge, packs it, and the swap and a spawn run through REDnode's MCP tools in game. Measures: time per step, the size edgefab-core adds to `mod.mjs`, the pack time of a project with a few props | A GLB's prop stands in the running game with no restart, and the numbers are written down |
| **B2d-1 Import**, **passed 2026-11-18, released as 0.11.1** | GLBs and Desk items on the Library tab; the Picked panel's Import with name, height when needed and collision; the busy bar through the steps, Stop between them; the new prop picked on the Assets tab; a second Import replaces the prop and its placed copies show the change; the `archives` permission; the changelog and the wiki | A Blender GLB is imported, dropped, imported again changed, and the dropped copy shows the change |
| **B2d-2 Watch** | The Watch switch; a save of the GLB runs the steps again, at most one at a time, the last save winning. Needs Add to Project to keep unchanged textures ([EDGEfab #6](https://github.com/Edgemodders/EDGEfab/issues/6)): the probe found a second add of an unchanged model as slow as the first, about two minutes for 4096 px textures | Saving the GLB in Blender changes the prop in the game within seconds |

**What the probe found** (2026-11-13, [Tests](testing.md#b2d-import-a-model)): for Tripo's vending machine with 4096 px textures, prepare 12.6 s, the mesh 2.2 s, the textures 106 s, the pack 0.04 s, the swap 69 ms, the spawn 0.36 s. So B2d-1 shows each step and the texture count as it goes, and loads edgefab-core (1.5 MB with EDGEmat's core) only at the first Import, as a file of its own beside `mod.mjs`, so EDGEbuilder starts as fast as before.

**Questions the test answers** (to be written into the test page with the steps): I1, how long an Import takes and which step is slowest; I2, whether the swap of a new archive is safe in a loaded save every time; I3, whether a replaced prop's placed copies all refresh; I4, the size `mod.mjs` grows by; I5, whether textures and their normal maps' green look right in the game (EDGEfab's open question); I6, whether Watch keeps up with a modder saving often.

## What EDGEbuilder needs from the other repos

For REDnode, the design's assumptions that are not in the SDK today, in the order B1 hits them:

| Need | Why | Shape that would work |
|---|---|---|
| Construct native objects and set properties ([REDnode #1](https://github.com/Edgemodders/REDnode/issues/1)) | A mesh component is `entMeshComponent` with `mesh`, `meshAppearance` and `visualScale` set before it is attached | Shipped in REDnode 0.15.x: `api.$new("entMeshComponent", { mesh: "...", visualScale: {...} })` and `ref.$set(prop, value)` |
| Game callbacks as events ([REDnode #2](https://github.com/Edgemodders/REDnode/issues/2)) | Components attach during Codeware's `Entity/Initialize` callback; the mod must hear it for the entity it spawned | Shipped in REDnode 0.15.x as `world.spawn` with components attached as the entity assembles, and `world.on` events |
| Resource references as arguments ([REDnode #3](https://github.com/Edgemodders/REDnode/issues/3)) | The mesh component's `mesh` is a resource reference, which the bridge refused | Shipped in REDnode 0.15.x: a path string is accepted where a `ResRef`, `raRef` or `rRef` is expected |
| Known per-frame budget | Dragging sets one transform per frame; the gizmo projects a few points per frame | Measured in B1 and B2a: game calls under 1 ms a frame, moves sent once a frame without waiting; no batching needed so far |
| A REDbridge the host can hand out ([REDnode #4](https://github.com/Edgemodders/REDnode/issues/4)) | The asset index and the bake need the bridge | Shipped in REDnode 0.17.0 as `kernel.bridge()` behind the `bridge` permission; EDGEbuilder uses it from 0.2.0, and starts its own REDbridge only with an older REDnode or a path in its settings |
| Scenes, NPCs and refreshes (REDnode's H2c, agreed 2026-10-23) | B3c: NPC previews, scenes other packages can load, previews that show a swapped archive | Shipped in REDnode 0.40.1 (H2c-b passed in game 2026-10-26): `world.load(scene)` and `world.unload(name)` read format 1 and the format 2 draft's `npc` kind; spawned NPCs stand friendly; after `archives.reload` a package's spawns that use a swapped file are spawned again under new ids (`world.onRespawn`). A package's spawns are removed when it stops. See [REDnode's World API page](https://edgemodders.github.io/REDnode/world.html) |
| The open REDcode project (agreed 2026-10-29) | B2c indexes the project's `source\archive`; B4 bakes into the project | Built in REDcode on 2026-10-29, ships in REDcode 0.10.5 after its hand test ([REDcode #18](https://github.com/Edgemodders/REDcode/issues/18)): REDcode installs a `redcode` REDnode package; `(await service.connect('redcode')).project()` gives `{ name, modName, file, dir, archive, raw, resources, packed }` or null, and the event `project-changed` the new value. A failed connect or null means the game and mod archives only |
| Services of EDGEbuilder's own (REDnode 0.34.0 and later) | EDGEquest asks for a scene's places, assistants place and list them ([issue #3](https://github.com/Edgemodders/EDGEbuilder/issues/3)) | A `service.mjs`: `scenes()` and a scene's refs with kinds and positions from B3; placing quest places in B4c. `@tool` exports become MCP tools |
| Dependencies in the manifest ([REDnode #5](https://github.com/Edgemodders/REDnode/issues/5)) | EDGEbuilder needs Codeware at a minimum version | Shipped in REDnode 0.17.0; EDGEbuilder 0.2.0 declares `"requires": { "codeware": ">=1.14" }` |
| Archive swaps (B2d) | Import puts a new prop into the running game | There already: `archives.reload` behind the `archives` permission (REDnode 0.41.0 and later, through REDswap) |
| A file dialog for pages (B2d, optional) | Import of a GLB outside the Library, the project and the Desk without typing its path | To ask REDnode, as a `request` issue, when wanted: something like `ui.pickFile({ filters: [{ name: "glTF", extensions: ["glb"] }] })` resolving to a path or null |

For EDGEfab (B2d): `@edgemodders/edgefab-core` published with EDGEfab's release, as its tools-together rule 1 says, with `makeModel` from a file, `setSize`, `readItem`, `deskItem`, `projectFolders` and `addToProject`, each taking a REDbridge call from the caller. Asked on 2026-11-12 as [EDGEfab #5](https://github.com/Edgemodders/EDGEfab/issues/5).

For REDbridge: `sector.build` as above ([REDbridge #1](https://github.com/Edgemodders/REDbridge/issues/1), done in 0.6.0), a read of a mesh file's bounds and appearances ([REDbridge #2](https://github.com/Edgemodders/REDbridge/issues/2), done in 0.6.0 as `mesh.info`), and building EDGEbuilder's support archive from JSON, which is `project.pack` on a one-file project. The scene file is pinned on the [scene format](scene.md) page.

For REDcode, later: the scene file as a project file, Bake from the command palette, validation ([REDcode #2](https://github.com/Edgemodders/REDcode/issues/2)).

For EDGEdeck: the `rednode` kind, so a zip or folder with `rednode-app.json` deploys to `red4ext/plugins/REDnode/apps/<id>/`. Done in EDGEdeck 0.20.0.

## Risks

| Risk | Plan |
|---|---|
| Round trips make dragging feel late | One transform call per frame is one round trip; measure in B2. Batch if needed. The gizmo itself is drawn locally, so it never lags |
| Attaching components at the wrong moment crashes the game | B1 proves the spawn sequence on one mesh before anything else is built |
| Driving the player as the camera has side effects | Restore everything on exit; block damage while editing; test with saves, menus and fast travel |
| REDbridge beside the game is heavy | WolvenKit in process is a few hundred MB; the game wants 12 to 16 GB. Start the bridge on demand, stop it after the bake |
| The baked sector does not load, or streams wrongly | Answered by the bake probe on 2026-10-30: a baked sector loads on 2.5 through ArchiveXL's `streaming: blocks:` ([REDbridge #13](https://github.com/Edgemodders/REDbridge/issues/13)), streams at the scene's distances, and the default (`max(40, 11 x size)`) matches the game's own crates |
| A baked mesh has no collision | Found by the bake probe: a `worldMeshNode` only draws. Entities with an `entPhysicalMeshComponent` are solid. Answered by round 3 (2026-11-05): a `worldInstancedDestructibleMeshNode`, Kinematic, not destructible, no impulse, is solid, grows with scale, stays put and looks the same. A mesh with no collision data stays not solid, and `worldCollisionNode` boxes as written did nothing, so such a mesh needs an entity with a collider |
| Drifting into World Builder's shapes | Design from behaviours and the game API, as this page does; review for it at each phase |

## Roadmap

| Phase | Delivers | Ends with |
|---|---|---|
| **B0 Decide** | This page, the repo, a package that installs and opens an empty window | The user sees EDGEbuilder in the REDnode launcher |
| **B1 Browse and drop** | The asset index from REDbridge; drop a mesh and an entity in front of the camera; select, delete | A crate spawns and despawns in game |
| **B2a Position** | The viewport layer and Edit switch, the gizmo, picking in the world, G R S with axis locks and typed numbers, the Selected panel's numbers, drop to floor, mesh scale | A crate goes where it is put |
| **B2b Camera** | The editor camera (split from B2 on 2026-10-13: it moves V every frame, the riskiest part), and builder mode: the game's HUD and other overlay windows hidden while Edit is on | A crate can be placed from any angle, with nothing else on screen |
| **Bake probe** (2026-10-29), **passed 2026-10-30** | One crate baked by REDbridge's `sector.build` from a script, packed by REDcode, deployed by EDGEdeck, loaded in game 2.5. No interface: it proves the pipeline before anything is built on it | A baked crate stands in Night City with EDGEbuilder off |
| **B2c Mod assets**, **passed 2026-10-30** (0.4.1) | Browse also indexes mod archives (`archive\pc\mod`) and the open REDcode project's `source\archive` (the project from REDcode's `redcode` service, [REDcode #18](https://github.com/Edgemodders/REDcode/issues/18)), marked with the mod's name and filterable; one archive read again when its file changes; appearances from a mod's mesh; the bake names the mods a scene needs ([issue #1](https://github.com/Edgemodders/EDGEbuilder/issues/1), from EDGEfab and EDGEmat; REDbridge reads mod and loose files for it, [REDbridge #12](https://github.com/Edgemodders/REDbridge/issues/12)). With it: REDnode's solo mode and tool layer while Edit is on, and previews kept after an archive swap (`world.onRespawn`). Built on 2026-10-30 as 0.4.0, in two parts: B2c-1 needs no REDbridge change (REDnode's tool layer needed nothing: its windows and the Test timer already stay above packages); B2c-2 reads a mod's or the project's file's size and appearances through REDbridge #12 (done on REDbridge's main the same day, in 0.12.0). Baking scenes with mod files passes the same `archive` or `root` to `sector.build`, which B4's bake panel does. The test object: EDGEfab's first prop ([EDGEfab #2](https://github.com/Edgemodders/EDGEfab/issues/2) asks for it as an entity with collision) | A custom object from EDGEfab is placed in game |
| **B3 Arrange and save** | Groups, multi-select, duplicate, undo and redo, scene files, return to a scene; EDGEbuilder's first service (`scenes()`, a scene's refs); the page on ultrawide screens. Split on 2026-10-31 like B2c: **B3-1 Arrange** (several objects at once, groups, duplicates, copy, cut and paste, undo and redo; passed in game on 2026-11-02 as 0.5.8) and **B3-2 Save** (named scene files in the Library, the REDcode project or This PC, the Library tab, scenes on, the service, ultrawide; planned on 2026-11-03, see [Scenes and the Library](#scenes-and-the-library-b3-2)). Ultrawide uses REDnode's page that covers the whole game view ([REDnode #32](https://github.com/Edgemodders/REDnode/issues/32), REDnode 0.50.0) | A scene survives a restart |
| **B4 Bake** | `sector.build` in REDbridge, the bake panel, the scene file in the REDcode project, install through EDGEdeck. Split on 2026-11-05: **B4-0** the solid probe (passed 2026-11-05), **B4-1** Bake to project (passed in game on 2026-11-05, released as 0.7.3), **B4-2** the Solid switch and Seen from (passed in game on 2026-11-08 on 0.8.0 and 0.8.1), **B4-3** Library bakes, which stays before the preview (the owner, 2026-11-05), passed in game on 2026-11-08, released as 0.9.0 ([Library bakes](#library-bakes-b4-3)). Bake from REDcode's command palette is [REDcode #2](https://github.com/Edgemodders/REDcode/issues/2)'s | A baked crate stands in Night City with EDGEbuilder uninstalled |
| **B3c NPCs and scenes through REDnode** | NPCs as a scene kind ([format 2 draft](scene.md#format-2-draft-npcs)), picked from the game's `Character` records and dropped like an entity; the open scene's previews through `world.spawn` per object, other scenes and other packages through REDnode's `world.load`, and both refreshed after an archive swap (REDnode's H2c). Planned on 2026-11-11: [NPCs](#npcs-b3c). The bake skips NPCs with a warning until baking them is planned | A scene with a crate and a standing NPC returns after a restart, and loads from another package with EDGEbuilder off |
| **B2d Import a model** (agreed 2026-11-12) | A GLB on this PC, or a prop on EDGEfab's Desk, imported from the Library tab into the open REDcode project through EDGEfab's core, packed and swapped into the running game, then picked for Drop; B2d-2 Watch brings each save of the GLB into the game. See [Import a model](#import-a-model-b2d). After EDGEfab's first release | A GLB from Blender is dropped in game, saved again changed, and the dropped copy shows the change |
| **Doors (D0 to D2)** (agreed 2026-11-18) | A thin path through B3b and B4b for one kind, doors: **D0** a probe, **D1** Remove (pick a door, or a fake door's mesh, hide it live, keep it in the scene as a world edit, bake it as an ArchiveXL node deletion), **D2** open, close and lock kept in the scene. Doors are the first kind in the picker's list of kinds. **D0 passed in game on 2026-11-19**; D1 split the same day into **D1a** (pick, the World tab, Remove from world live, world edits in scene format 3; passed in game on 0.12.1, 2026-11-19) and **D1b** (the bake; passed in game on 0.12.2, 2026-11-19, against REDbridge #18 on REDbridge's main). **D1 is released as 0.12.5** (2026-11-19, with REDbridge 0.16.0). See [Doors first](world-objects.md#doors-first-d0-to-d2) | A door removed in the editor stays gone with EDGEbuilder off |
| **Remove Doors** (agreed 2026-11-19) | A small REDnode app of its own beside EDGEbuilder (`packs/remove-doors/`, its own version, zip, changelog and Nexus page 39060): the doors near V in a list, outlined, the picked one red; Remove takes it and its stand-in out of the world through REDnode, kept and re-applied after every load while the app is on; Bring back. No REDbridge. Released with the workflow's Release Remove Doors box. **Passed in game and released as 0.1.0 on 2026-11-19** (GitHub `remove-doors-v0.1.0`, Nexus 39060). See [Tests](testing.md#remove-doors-010-a-small-rednode-app) | A door removed with it stays gone after a load, and comes back with Bring back |
| **Sector Tools (S1 to S3)** (agreed 2026-11-20, [EDGEbuilder #9](https://github.com/Edgemodders/EDGEbuilder/issues/9)) | REDcode's request: World > Sectors finds the game's sectors near V, near the camera, or by name or grid; a Sector drawer to the left lists a sector's entries, marked when streamed in; pick, fly to, hide; the service's `select`, `focus`, `scenesEditing`. **S1 built on 2026-11-20 in 0.13.0**; S2 the 3D view, S3 REDcode's previews. See [Sector Tools](world-objects.md#sector-tools-s1-to-s3-edgebuilder-9) | REDcode's sector view shows a node in the game with one click |
| **Generated scenes (G0 to G3)** (agreed 2026-11-22) | A scene a program wrote, for modders who build a place with a generator ([Requests](requests.md)): **G0** a probe (a scene of about 5,000 objects through the bake and into the game; the offline half ran on 2026-11-22 with a team's own scene), **G1** the contract and the command line (a JSON Schema per format, a rule for what may change, a format changelog, `check` and `bake` with the game closed, a report, a dry run; its first slice is in `main` since 2026-11-27 and goes out with **0.14.0**, whose release waits for [its test](testing.md#g1-the-command-line-and-the-scene-contract-0140)), **G2** big scenes in an editor (decided after G0: in the game, in the sector view outside it, or both), **G3** the round trip (hand edits as a diff by object id). G0 and G1 come right after 0.13.0's tests. See [Generated scenes](generated-scenes.md) | A scene written by a script is checked and baked with the game closed, loads in the game, and a hand edit to it survives the next generation |
| **B4-4 Detail** (agreed 2026-11-22) | How finely a baked mesh is drawn: a probe of what a mesh node offers (it has no forced LOD level; `lodLevelScales` is untried), then `detail.lod` in the scene file, a Detail row under Seen from, and the bake through REDbridge. After G1, and followed at once by **B5-4 colliders** (moved up on 2026-11-27, below). See [Detail settings](detail.md) | A row of baked props keeps its finest shape from across a square |
| **Arena generator (A0 to A2)** (agreed 2026-12-02) | For the arena team: a new random arena made from their map pieces while the game runs, then walked. **A0** checks (R1, whether a re-baked sector swapped into a running game is used, rides on G0's look; R2 to R5 after B5-4), **A1** a REDnode app of its own whose frame we build (settings, Preview as outlines, Build: bake, pack and swap into fixed slots, Go) and whose generator is the team's program, **A2** the app moved into EDGEbuilder as a tool after T1 and T2. After B5-4 Colliders. See [Arena generator](arena-generator.md) | A map generated from a seed is walked in the game minutes later |
| **B3d Vehicles** (agreed 2026-11-28) | The game's vehicles as a scene kind, for EDGEdirector's sets ([EDGEbuilder #6](https://github.com/Edgemodders/EDGEbuilder/issues/6)): picked from `Vehicle` records, dropped, moved and saved like people, left out of bakes, loaded by REDnode for other packages. V0 passed on 2026-11-28 (a car spawned from its record stands where it is put). After B5-4, before S2. See [Vehicles](#vehicles-b3d) | A parked car in a scene returns after a restart, and loads from another package with EDGEbuilder off |
| **B3b World objects** | Pick anything the game placed with the cursor, inspect it, add a copy to the scene; try an entity's appearances live. **Assemblies** join it (agreed 2026-11-28, [EDGEbuilder #11](https://github.com/Edgemodders/EDGEbuilder/issues/11) part 2): several placements picked together, across sectors, saved as a reusable group that keeps each one's native data and its source sector and entry, copied or moved, and optionally replacing the originals through B4b's removals; REDcode opens and edits a saved one. See [World objects, Assemblies](world-objects.md#assemblies). Agreed 2026-10-29 to grow into a world inspector (Inspect, a World tab that scans, Look up, Hide for the session, streaming around the camera): see [World inspector](world-inspector.md). Entities near the pick from REDnode's `world.near`; a sector index from REDbridge for static nodes, for 2.5's hashed node paths. See [World objects](world-objects.md) | A vending machine is picked, inspected and copied into a scene with its appearance |
| **B4b Edit the world** | Hide, replace, move or rescale the game's own objects, kept in the scene (format 2) and baked as ArchiveXL sector edits. See [World objects](world-objects.md) | A vending machine removed in the editor stays gone with EDGEbuilder off |
| **B4c Quest places** | For EDGEquest ([issue #3](https://github.com/Edgemodders/EDGEbuilder/issues/3)): spots, trigger areas, map markers and NPC spawns as scene kinds with a `ref`, baked into the quest's sector; the prefab that holds a trigger area named for `phasePrefabs`; placing and listing them through EDGEbuilder's service and MCP tools. **Agreed 2026-12-13 and moved ahead of B4-4 and B5-4** ([Quest places](quest-places.md)): B4c-0 a probe with a test quest from EDGEquest ([EDGEquest #13](https://github.com/Edgemodders/EDGEquest/issues/13)), B4c-1 spots, areas and markers in the editor, B4c-2 their bake (a REDbridge request after the probe), B4c-3 the stage (people as a community, an empty crowd area, prefab variants). It needs neither B3b nor B4b: quest places are new nodes in EDGEbuilder's own sector | A quest step waits for V in a trigger area EDGEbuilder placed |
| **B5 Lights and more kinds** | Lights, decals, particles, effects, sounds, colliders. Split by kind on 2026-11-22, each with its own probe, bake change and test: **B5-1** lights (with shadow fade, local shadows and hide distance), **B5-2** decals, **B5-3** particles, effects and fog volumes, **B5-4** colliders (boxes: a team's working recipe is the probe's lead, see [Generated scenes](generated-scenes.md#collision); **moved up on 2026-11-27 at the owner's word to come right after B4-4, ahead of S2, S3, B3b and B4b** (B4c moved ahead of both on 2026-12-13), since G0's look showed the team's map cannot be walked without their boxes (three of the club map's four floor pieces carry no collision data); the owner's idea, 2026-11-24, moves with it: the Solid switch offers **Make solid with a box** for a mesh with no collision data, one box from its size first and fitted boxes or capsules later, drawn in the viewport and adjustable, solid both live (a collider on the preview, untried) and baked (collision nodes); the probe tests both halves), **B5-5** sounds | Each kind bakes and loads |
| **B6 Comfort** | Favourites, prefabs, scatter, snapping, templates | Daily use |
| **B7 Project builder** | The scene tree and properties in REDcode, "Open in game", then a 3D view from meshes REDbridge exports. Agreed 2026-10-29 to become EDGEbuilder for VS Code, with the Library and a map of the whole world: see [Library and world view](library.md) | A scene edited with the game closed bakes the same |

Each phase ends with an in-game test on the owner's PC, with the steps written down in a results page, as REDnode does.

### The long-term goal: new interiors

The owner, 2026-11-19: build interiors for buildings the game leaves shut (most of them behind painted-on doors), with working doors and rooms that are wholly new, made of **tiles**: pieces cut from the game's own interiors (their nodes), copied to another place and joined together. Not designed yet, and no phase of its own yet. The work now lays its ground, so it weighs in planning:

| Now | What the goal takes from it |
|---|---|
| Doors D0 to D2 | Removing a painted-on door and its proxy, then a working door put in its place |
| B3b World objects | Picking the game's nodes and copying them into a scene: a tile is many of them at once |
| B4b Edit the world | Removing what blocks the way in, baked as ArchiveXL node deletions |
| B6 Comfort | Prefabs and snapping, which tiles that join need |

The hope, in the owner's words: analyse an interior (a building with three floors, stairs, rooms, hallways, intersections, stairwells), cut it into prefabs, and paint new layouts with them: a hallway tile four times, then a left, right or T intersection, a hallway with doors on both sides, rooms behind those doors. The seams between tiles are the hard part, perhaps for a Blender tool through MCP; dug into when the time comes.

Leads for then, not decisions:

| Lead | Why it may help |
|---|---|
| The game's own prefab tree survives in node references (D0 saw `loc_megabuilding_a_prefab…/#loc_megabuilding_a_devices/{q001_door_v_flat}_prefab…`) | Tiles may be found as the prefabs the level designers already used, not cut by hand |
| Megabuilding corridors look built from a modular kit | Pieces cut along the kit's grid join without seams; measuring that grid is a first probe |
| Cooked nodes (`worldCookedStaticMeshNode`, `worldCookedCollisionNode`) merge many pieces into one buffer | These cannot be split by nodes; a tile that crosses one needs its mesh cut, where a Blender tool comes in |
| Interiors carry more than meshes: collision, lights, decals, occluders, navigation for NPCs, community spots | A tile is all of these, and NPCs walk a new layout only with navigation |

A first probe, when the time comes: REDbridge's `sector.nodes` over one building's interior sectors, grouping nodes by prefab and measuring the spacing of repeated meshes.

What D0 found that it needs: a deleted entity leaves its proxy mesh behind (a `worldEntityProxyMeshNode` in another sector, its `ownerGlobalId` the entity), and a sector is counted in node data entries, not nodes.

## Release stages

Agreed with the owner on 2026-10-18 (B3b and B4b added the same day). Before the bake, nothing EDGEbuilder places outlasts the session, so there is nothing worth offering players; the first public release follows B4.

| Stage | After | Where | What it promises |
|---|---|---|---|
| **Test builds** (0.1 to 0.x) | Every phase up to B4 | The owner's PC, from the release workflow's artifact; a GitHub release once its in-game test passed | Nothing: each build is for one in-game test |
| **Public preview** (0.x, marked PREVIEW) | B4 Bake | GitHub release and a Nexus page ([36627](https://www.nexusmods.com/cyberpunk2077/mods/36627); the release workflow's Update Nexus Mods step, `nexus/`), installed with EDGEdeck or Vortex | Place game and mod meshes and entities, arrange and save scenes, bake them into a sector that loads with EDGEbuilder off. Picking and copying the game's own objects (B3b) and NPCs (B3c) come in later previews. Scene files may still change between previews; a preview that changes them says so and converts older ones |
| **1.0** | B4b and B5's lights | As the preview, without the PREVIEW mark | Every v1 kind (mesh, entity, light) places and bakes, and the game's own objects can be hidden or changed. The scene format is frozen: every later version opens 1.0 scenes |
| **1.x** | The rest of B5, then B6 and B7 | As 1.0 | Each phase is a minor version; nothing in a 1.x breaks a 1.0 scene or a baked mod |

**Gates for every public release** (the preview, 1.0 and each 1.x):

| Gate | How it is checked |
|---|---|
| The phase's in-game test passed | Its results page, on the owner's PC |
| A baked mod loads with EDGEbuilder uninstalled | Bake a scene, remove EDGEbuilder through EDGEdeck, load a save: the objects are there |
| EDGEdeck installs it from the release zip | Add the zip as a mod, deploy, open it from REDnode's launcher |
| Older scenes open | From 1.0 on: the previous release's scene files open and bake the same. In previews: they open, or are converted, as the release notes say |
| Requirements are declared | The manifest's `requires` (REDnode, Codeware, and any other minimum), and the same list on the Nexus page |
| The clean-room review | Nothing in the release drifts into World Builder's shapes (see the notes for Claude sessions); done at each phase, confirmed before a release |
| Docs | A player guide on the docs site, the changelog, and the Nexus description in the repo, as EDGEdeck keeps its own |

**Before the preview, besides the gates** (agreed with the owner on 2026-10-30, after B2c): ultrawide screens (the page is 1920 x 1080 at the top left; planned in B3); solid meshes (a baked `worldMeshNode` has no collision, found by the bake probe; B4 probes which node type gives a mesh its own collision and adds a Solid switch); REDbridge 0.12.0 released (mod and project sizes, [REDbridge #12](https://github.com/Edgemodders/REDbridge/issues/12)); the Nexus page made by the owner and the release workflow's Nexus step copied from REDnode.

## Not in v1

Baking NPCs (B3c places them in the running game only), communities and AI spots (beyond B4c's quest places), devices and persistent state, splines, areas, variants, imports from other editors, and anything that needs an engine hook rather than the game API.
