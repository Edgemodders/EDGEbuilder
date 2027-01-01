<p align="center">
  <img src="docs/assets/brand/banner.png" alt="EDGEbuilder: a world builder for Cyberpunk 2077. Pick an asset, drop it into the live game, put it in place, bake it into the world. Browse, Drop, Position, Bake. Runs on REDnode. Bakes real streaming sectors." width="100%">
</p>

<p align="center">
  <a href="https://edgemodders.github.io/EDGEbuilder/"><img src="docs/assets/brand/badges/docs.svg" alt="docs: read the docs"></a>
  <img src="docs/assets/brand/badges/status.svg" alt="status: 0.14.3 released">
  <img src="docs/assets/brand/badges/game.svg" alt="game: Cyberpunk 2077">
  <img src="docs/assets/brand/badges/runtime.svg" alt="runs on: REDnode">
  <a href="LICENSE"><img src="docs/assets/brand/badges/license.svg" alt="license: MIT"></a>
</p>

A world builder for Cyberpunk 2077 that runs inside the game on [REDnode](https://github.com/Edgemodders/REDnode). Pick an asset from the game's own files, drop it into the live world, move it into place, arrange a scene, and bake the scene into a streaming sector that loads like any other mod.

EDGEbuilder is the first mod built on the EDGE platform end to end: the editor is a web page over the game, the logic is Node, [REDbridge](https://github.com/Edgemodders/REDbridge) lists the assets and bakes the sector, the bake lands in a [REDcode](https://github.com/Edgemodders/REDcode) project, and [EDGEdeck](https://github.com/Edgemodders/EDGEdeck) installs both the builder and what it builds. The idea comes from World Builder by keanuWheeze, a Cyber Engine Tweaks mod; EDGEbuilder is a from-scratch design that uses none of its code, files or data.

**[Read the design](https://edgemodders.github.io/EDGEbuilder/design.html)** &middot; [REDnode](https://github.com/Edgemodders/REDnode) &middot; [REDbridge](https://github.com/Edgemodders/REDbridge) &middot; [REDcode](https://github.com/Edgemodders/REDcode) &middot; [EDGEdeck](https://github.com/Edgemodders/EDGEdeck)

> [!NOTE]
> **Status: 0.14.3 released on 2027-01-01, for game 2.5 and 2.51; a public preview.** B1 Browse and drop, B2a Position, B2b Camera, B2c Mod assets, B3-1 Arrange, B3-2 Save, B4-1 Bake to project, B4-2 the Solid switch, B4-3 Library bakes, B3c NPCs, B2d-1 Import a model, Doors D1 Remove and D2 Open, close, lock, S1 Sectors, the project picker, Previews and the Explorer, Pick under the cursor and G1 the command line passed in game. EDGEbuilder reads an index of the meshes and entities in your game, your installed mods and the project open in REDcode through REDbridge, searches it, and drops a picked asset into the world through REDnode's world API. With **Edit** on it flies a camera of its own, hides the game's HUD (and other packages' windows, with Solo allowed), and moves, turns and scales objects with a gizmo or the keys G, R and S. It handles several objects at once, groups, duplicates, copies, cuts and pastes, and undoes and redoes the last 100 changes. It keeps named scenes in the EDGE Library, the open REDcode project or on this PC, saved after every change, and brings the last one back at the next start; another scene can show beside the one you edit. It places the game's people (NPCs), from crowd people to story characters, who stand where they are put, stay friendly to V and come back with the scene; other packages can load them too, through REDnode. It imports a textured GLB (from Blender, a store or an AI model maker) as a prop: EDGEfab's core prepares it, it goes into the open REDcode project and into the running game, ready to Drop. It removes the game's own doors: pick one with Edit on or on the World tab, remove it from the world, and the bake keeps it removed, with the stand-in mesh the game shows in its place. It opens, closes and locks the game's doors, and the scene keeps them that way while it is open in EDGEbuilder (a bake cannot). World > Sectors finds the game's streaming sectors and lists what each one places, to pick, fly to, hide or remove. **The Bake tab turns a scene into a streaming sector in your REDcode project: pack and install the project, and the objects stand in the world with EDGEbuilder uninstalled.** The Solid switch makes a baked mesh stop V, bullets and cars (new meshes start solid), and Seen from sets how far off a baked object is seen. Bakes can also live in the EDGE Library, one or more scenes each, and go into any REDcode project with Include in project, which offers Update when the Library's bake is newer. 0.9.1 was the first public preview, on [Nexus Mods](https://www.nexusmods.com/cyberpunk2077/mods/36627), 0.9.2 hides the window while a game menu is open, 0.10.9 adds NPCs (people are not baked: they show while a package loads the scene), 0.11.1 Import a model, 0.12.5 removes the game's own doors, 0.13.2 opens, closes and locks them and adds World > Sectors, and 0.14.0 shows search results as small 3D pictures, browses the game's folders in the Explorer with a 3D preview, picks any mesh the game placed under the cursor (with whether it is solid), and checks and bakes a scene a program wrote from a command line, with the game closed, and 0.14.1 runs on game 2.51, makes camera paths for EDGEdirector and other tools, picks and removes decals (graffiti, posters), destruction nodes and the game's bent walls, pins objects the game cannot outline, opens the EDGE wiki inside the game, opens a sector in REDcode's 3D view from the Sector drawer, deletes scenes, gives each scene file an id other tools find it by, and lets other REDnode packages add tools in a drawer (a first probe), and 0.14.2 removes an object with what belongs to it (a lid, a bin's contents, things standing on it, and its collision, also where the game keeps it in coarser sectors), removes one copy of a mesh the game places as several, and lets REDcode's sector view add and drop removals through the command line, and 0.14.3 shows a part that asks for a collision box (as EDGEfab's buildings do) as solid once baked; next are level of detail (how finely a baked object is drawn, starting with a probe), quest places (spots, trigger areas and map markers a quest can use), then collision boxes for generated scenes, then lights and the rest of the game's objects. It needs REDnode 0.81.0 or later, 0.97.0 or later on game 2.51 (REDcode 0.10.18 or later for Open in REDcode) and, to bake, REDbridge 0.12.1 or later (0.16.0 or later to bake removals, 0.25.0 or later to bake one copy or collision pieces), and the game needs ArchiveXL for what you bake. Results: [Tests](https://edgemodders.github.io/EDGEbuilder/testing.html). Releases are on Nexus Mods and the [releases page](https://github.com/Edgemodders/EDGEbuilder/releases), each after its in-game test passed; install with Vortex or EDGEdeck, or extract the zip into the game folder. The [design](https://edgemodders.github.io/EDGEbuilder/design.html) says where it goes.

## How it works

```
 Browse        Drop               Position              Arrange           Bake
 ──────        ────               ────────              ───────           ────
 REDbridge     a preview entity   a gizmo drawn by      groups, undo,     REDbridge writes the
 lists the     spawns through     the overlay; each     scene files       streaming sector; REDcode
 game's own    the game API       change sets its       in the project    packs it; EDGEdeck deploys
 assets                           world transform                         it; restart: it is real
```

| Behaviour | What you do | What EDGEbuilder does |
|---|---|---|
| **Browse** | Search the game's meshes, entities, lights and more by kind | REDbridge reads the game's archives once per game version and keeps an index |
| **Drop** | Pick one and it appears in front of you, or on the surface under the cursor | Spawns a preview entity with the right component through REDnode's game API |
| **Position** | Move, rotate, scale with a gizmo or the keys G, R, S; type numbers; drop to the floor | Draws the gizmo over the game and sets the preview's transform |
| **Arrange** | Group, duplicate, hide, undo, save | Keeps the scene tree and writes a scene file |
| **Bake** | Name the scene, pick a REDcode project, press Bake | REDbridge writes the sector, the streaming block and the ArchiveXL file into the project; EDGEdeck installs it |

Two halves share the scene file: the **runtime builder** in the game, where what you see is what you get, and the **project builder** in REDcode, where you tidy, validate and bake with the game closed.

## Layout

| Path | Contents |
|---|---|
| `edgebuilder/` | The REDnode package: `rednode-app.json`, the editor page and the Node mod |
| `src/` | TypeScript for both halves of the package, built into `edgebuilder/` by `npm run build`; `npm run smoke` tests the REDnode-free parts against a real REDbridge and game |
| `docs/` | Documentation site: the design, the scene format, the tests and the dev setup |
| `tools/` | `deploy.ps1` copies the package into the game; `brand/` generates the banner, icon and badges |

## Roadmap

- **B0 Decide.** The design, the repo, a package that installs and opens an empty window. Done.
- **B1 Browse and drop.** The asset index from REDbridge; drop a mesh and an entity; select, delete. Passed in game 2026-10-13.
- **B2a Position.** The Edit switch, the gizmo, picking in the world, G R S, numbers, drop to floor, mesh scale. Passed in game 2026-10-14.
- **B2b Camera.** EDGEbuilder's own camera while Edit is on, builder mode without the game's HUD, drops where the camera looks. Passed in game 2026-10-14.
- **Bake probe.** One crate baked, packed, deployed and loaded on game 2.5, before anything is built on the bake. Passed on 2026-10-30.
- **B2c Mod assets.** Browse also lists mod archives and the open REDcode project. Passed in game on 2026-10-30 (0.4.1).
- **B3 Arrange and save.** Groups, multi-select, duplicate, undo and redo, scene files, a service other packages can ask for scenes. B3-1 Arrange (several objects at once, groups, duplicate, copy, cut and paste, undo and redo) passed in game on 2026-11-02 (0.5.8); B3-2 Save (named scenes, the Library, the service) on 2026-11-05 (0.6.7).
- **B4 Bake.** `sector.build` in REDbridge, the Bake tab, the scene in the REDcode project, install through EDGEdeck. B4-1 Bake to project passed in game on 2026-11-05 and is released as 0.7.3; B4-2 the Solid switch and B4-3 Library bakes follow, then the first public release (a preview).
- **B3c NPCs and scenes through REDnode.** NPCs as a scene kind, and scenes REDnode loads for any package (REDnode's side passed in game).
- **B3b World objects.** Pick, inspect and copy what the game already placed. Agreed.
- **B4b Edit the world.** Hide or change the game's own objects, baked as ArchiveXL sector edits. Agreed.
- **B4c Quest places.** Spots, trigger areas, map markers and NPC spawns for EDGEquest's quests.
- **B5 Lights and more kinds.** Lights, decals, particles, effects, sounds, colliders.
- **B6 Comfort.** Favourites, prefabs, scatter, snapping, templates.
- **B7 Project builder.** The scene in REDcode with the game closed, then a 3D view.

## Legal

MIT. This repository contains no game files, no mod files and no data extracted from the game; the asset index is built on the player's machine from the player's own game. Single-player modding only. World Builder is keanuWheeze's; EDGEbuilder shares its idea, not its code. REDengine and Cyberpunk 2077 are CD PROJEKT's.
