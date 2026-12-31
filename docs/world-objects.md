---
title: World objects
---

# World objects: picking what the game already placed

> **Agreed addition, 2026-10-29:** the [World inspector](world-inspector.md) grows B3b into a full inspector and takes static nodes from a world node registry in REDnode ([REDnode #24](https://github.com/Edgemodders/REDnode/issues/24), ported from RED Hot Tools), not from a REDbridge index matched by position. REDbridge's `sector.near` below became `sector.nodes` ([REDbridge #11](https://github.com/Edgemodders/REDbridge/issues/11)). The rest of this page stands.

Draft 4, 2026-11-19 (draft 3 2026-11-18, draft 2 2026-10-29, draft 1 2026-10-18). Draft 4: D0's answers and the D1 plan, agreed with the owner on 2026-11-19. Status: **agreed with the owner on 2026-10-29**, for phases B3b and B4b of the [roadmap](design.md#roadmap); draft 3, [Doors first](#doors-first-d0-to-d2), agreed on 2026-11-18, comes before the rest of both. B3b's first step is the probes at the end. Draft 2: probe 1 is answered by REDnode's `world.near`, and the sector index is for game 2.5, whose sectors REDbridge 0.11.0 reads with node paths stored only as hashes.

Until now EDGEbuilder picks only what it placed itself: a click is tested against the boxes of its own previews. A modder also wants to point at something the game put there, a vending machine, a bench, a building's sign, and ask what it is, take a copy into the scene, or change the original. This page is how.

## Behaviours

| Behaviour | What the modder does | What happens |
|---|---|---|
| **Pick** | With Edit on, clicks anything in the world | EDGEbuilder's own objects win as now. When the click hits none of them, the game's object under the cursor is picked and outlined in another colour. **Tab** steps through everything else along the click's line, nearest first |
| **Inspect** | Looks at the Selected panel | Kind (entity, device, mesh, decal, light, ...), resource path, appearance, position, rotation, size, the sector and node it comes from, and the mod it comes from when a mod placed it |
| **Add to scene** | Presses **Add to scene** | A copy becomes an EDGEbuilder object with the same asset, appearance and transform, exactly over the original, and is selected. It then moves, turns, scales and bakes like any other object |
| **Try a look** (entities) | Picks another appearance in the Selected panel | The game's entity changes appearance at once. Nothing is saved: to keep it, add it to the scene, or change the original (B4b) |
| **Change the original** (B4b) | Hides, replaces, moves or rescales the game's object | The edit is kept in the scene and baked with it, so the original stays changed with EDGEbuilder off |

Appearance Menu Mod and similar mods pick what V's crosshair looks at. That works for V standing in front of a device, but EDGEbuilder's camera flies free and the cursor is rarely the screen's centre, so picking follows the cursor, as everything else in Edit does.

## Two kinds of world object

| | Examples | Is there a game object to ask? |
|---|---|---|
| **Entities** | Vending machines and other devices, doors, vehicles, NPCs, many props | Yes: a live entity with an id, a template, an appearance and a transform. Its appearance can change while the game runs |
| **Static nodes** | Most buildings, street furniture, decals, lights, foliage, placed in streaming sectors | No. The game streams them in from sector files and draws them; nothing the game API offers names the node a click hit |

## Picking, step by step

1. **The ray.** From the click through the camera: already built for Drop at click (`math.ts`, the page's `armDrop`).
2. **Where it stops.** The game's physics raycast along the ray, across the collision groups: already built for drops (`raycast()` in `mod.ts`), widened to the groups devices, vehicles and NPCs are in (probe 2). The hit says where the ray stops, not what it hit; anything further along is behind a wall and does not count.
3. **What is there.** Candidates near the ray up to that point:
   - **entities** the game has near the hit, each with its bounds: REDnode's `world.near(radius)` lists them, with `world.files(entity)` for their files, read in the plugin in one call (probe 1);
   - **static nodes** from a **sector index**: REDbridge reads the game's streaming blocks and the sectors around the camera, and lists each node's kind, resource, appearance, transform and bounds (mesh bounds from `mesh.info`, as the asset index does). Read once per game version per sector, and cached, like the asset index.
4. **Which one.** The ray is tested against each candidate's oriented box, as EDGEbuilder's own picking does. A candidate whose box holds the physics hit point is preferred; then the nearest. Nodes without collision, such as decals, lights and small props, have no physics hit of their own but still have a box, so they can be picked.
5. **The outline.** An entity is outlined with the game's render highlight; a static node with its box, drawn by the page as for EDGEbuilder's objects.

The sector index also tells which mod placed a node, when ArchiveXL streams that mod's sector: such sectors come from the mod archives B2c indexes.

## Keeping a reference to the original

A world edit has to find its object again after a restart or a game patch. It is stored in the scene file by the sector's path and the node's index, and on 2.5 the node's `globalNodeId.hash` (FNV-1a 64 of the node path with `#` removed; 2.5 sectors keep only the hash), **with a fingerprint**: the node's kind, resource path and transform. Patches can renumber nodes; when the index no longer matches the fingerprint, EDGEbuilder looks for the fingerprint in the same sector and, failing that, says which edits lost their object instead of changing the wrong one. Entities placed by sectors are the same: a node with an entity template. Entities spawned at run time (NPCs from crowds, traffic) have no node and cannot be edited, only copied.

The scene format gets a `worldEdits` list for B4b. That is a format change: it goes into the [scene format](scene.md) page as format 2 when B4b is planned, and B3b's copies need no change.

## Baking the changes (B4b)

The bake writes the scene's own objects into a new sector, as B4 does, and the world edits as **ArchiveXL sector edits** in the same mod's `.xl` file: remove a node, or change it. Replacing an object is a removal plus a new object in the scene. The baked mod then requires ArchiveXL at the version that has those edits, and its install through EDGEdeck says so.

## What it needs

| From | Need | When |
|---|---|---|
| REDbridge | **`sector.near`**: the nodes of the sectors around a position, with kind, resource, appearance, transform, bounds and the sector's source (game or mod); from the streaming blocks and sector files, cached per game version | B3b. A `request` issue once this page is agreed |
| REDnode | Nothing new: `world.near` and `world.files` (REDnode 0.4x) answer probe 1 | B3b |
| ArchiveXL | Sector node removal and mutation, at a known minimum version | B4b |
| Scene format | Format 2 with `worldEdits` | B4b |

## Probes before building

B3b starts with these, in the game and in REDbridge, and records the answers on this page:

| # | Question | Decides |
|---|---|---|
| 1 | Which game API call lists the entities near a point or along a ray, from a free camera rather than V's crosshair | **Answered 2026-10-29:** REDnode's `world.near(radius)`. Left to check: whether it takes a point other than V's, for a camera far from V |
| 2 | Which collision groups devices, doors, vehicles and NPCs answer in | Which groups the pick's raycast asks |
| 3 | How many nodes the sectors around a typical street hold, and how long REDbridge takes to read them | Whether the sector index is read on demand or built ahead per area |
| 4 | Whether a node's sector path and index are stable between two game versions, on a sample | How much the fingerprint matters |
| 5 | Which node edits ArchiveXL supports (remove; change transform, scale, appearance), and from which version | What "change the original" can offer in B4b |
| 6 | Whether an entity's appearance can be switched live through the game API, for devices as well as props | Whether Try a look is in B3b |

## Doors first (D0 to D2)

Agreed with the owner on 2026-11-18 (draft 3), for a modder who wants to remove doors as part of a scene. One thin path through B3b and B4b for one kind, before the rest of either.

**What a door is in game 2.5.** An interactive door is an entity of the class `Door` (or `BunkerDoor`, `MovableWallScreen`, `Window`, which derive from it), placed by a sector's `worldDeviceNode` (a kind of `worldEntityNode`). Its state is in its device's persistent state, `DoorControllerPS`: `isOpened`, `isLocked`, `isSealed`, kept in the player's save, and a starting state in `doorProperties.initialDoorState` (a `DoorSetup`). Its own actions open, close and lock it (`ActionSetOpened`, `ActionSetClosed`, `ActionToggleLock`, queued with the persistency system's `QueuePSDeviceEvent`), as its terminals and quickhacks do. Many apartment doors are not entities: they are meshes on a wall, which REDnode's world node registry already picks ([REDnode #24](https://github.com/Edgemodders/REDnode/issues/24), S24, experimental in REDnode 0.67.3).

**Doors as a kind the picker knows.** Not a mode of their own: the first entry in the picker's list of kinds (the owner's idea of 2026-11-15, a list with checkboxes). Knowing the class is what lets doors come before REDnode's N2, which picks entities in general: the doors around V come from `world.near` by their class, outlined as EDGEbuilder outlines its own objects, and the panel shows a door's state and its actions. A door whose sector node has a reference path is one quests and scripts can address; the panel warns about those, and about doors in the game's `quest` sectors.

| Step | Delivers |
|---|---|
| **D0 Probe** | Questions D1 to D6 below, in game, with a probe package (`probes/door-probe`, in the EDGEdeck library as `edgebuilder-door-probe`) |
| **D1 Remove** | With Edit on, a click picks a door (EDGEbuilder's own objects still win), and a **World** tab lists the doors near the camera (hover outlines, click selects and frames). The Selected panel shows the door's file, state, sector and node, and the warnings. **Remove from world** hides it live and keeps it in the scene as a world edit, with undo; the Scene tab lists the world edits, each with **Restore**. **Bake** writes them as ArchiveXL sector node deletions in the mod's `.xl`, so the door stays gone with EDGEbuilder off; Library bakes too. A fake door, or any mesh REDnode picks, is removed the same way |
| **D2 Open, close, lock** | The door's actions in the panel, kept in the scene as world edits. Baked if D5 says a bake can set a door's starting state; otherwise they need REDnode in the game, as people in a scene do (the owner, 2026-11-18: acceptable) |

The scene file gets `worldEdits`, a format change (format 3), pinned in [the scene format](scene.md) when D1 is built: each edit names its object by sector path, node index, the node's global id and a fingerprint (kind, resource, place), as [above](#keeping-a-reference-to-the-original). REDnode's scene reader learns them later; the bake does not need it.

**D0's questions:**

| # | Question | Decides |
|---|---|---|
| D1 | Is a door entity's id its sector node's global id? If not, does it match by place in REDnode's registry? | How a removal is stored and baked |
| D2 | Can a door be hidden live, its collision too, and does it stay hidden when it streams back in? REDnode's `world.setVisible` on its node, or its components switched off through the game API | Whether D1 waits on REDnode's N2 |
| D3 | Does ArchiveXL's node deletion remove a door cleanly in a mod, and a fake door's mesh? From which ArchiveXL version? Do people still walk through the gap? | The bake |
| D4 | Do the door's own actions open, close and lock it, and does the state stay in the save? | D2 |
| D5 | Can a bake set a door's starting state (its node's instance data, or an ArchiveXL node edit)? | Whether D2 bakes |
| D6 | Which classes and how many doors does `world.near` find around a street, and how far? (It looks around V only; a camera far from V needs N2's `world.near({ at })`) | How the World tab finds doors |

**D0's answers** (passed in game on 2026-11-19; [results](testing.md#d0-doors-probe)):

| # | Answer |
|---|---|
| D1 | Yes: a door entity's id is its node's global id, in REDnode's registry and in the sector file |
| D2 | Yes, through REDnode's `setVisible` on its node (and through its components): the door and its collision go, and it stays hidden after its area streams out and back in (a fast travel away and back). D1 needs nothing from N2 for doors |
| D3 | Yes, from ArchiveXL 1.28.8 at least, once the deletion names a **node data entry** and `expectedNodes` is the sector's **entry count** (ArchiveXL refuses a count of nodes). **An entity also has a proxy mesh** in another sector (`worldEntityProxyMeshNode`, `ownerGlobalId` the entity, shown when the entity is not there): deleting the entity alone leaves its proxy, solid. Both deleted, the doorway is open. A painted-on door's mesh (`worldCookedStaticMeshNode`) goes the same way. People passing through: not seen |
| D4 | Yes: Open, Close and Lock move the door within 1.5 s, and the state stays in the save. A door may close itself again (`automaticallyClosesItself`) |
| D5 | No, not in place: the starting state is in the node's instance data (`persistentState` → `doorProperties.initialDoorState`), and ArchiveXL's node mutations reach position, orientation, scale, resource, appearance, record and proxy counts only. A bake can write a new door node with its own setup, losing the original's id (quest links, saved state); and a save's state wins over a starting state anyway. **D2 runs in the game through REDnode** |
| D6 | `world.near` finds 7 to 10 doors within 25 m of V in about a second: `Door` (shutter windows among them) and `FakeDoor`, which has no device state |

**D1 plan** (agreed with the owner on 2026-11-19, with all four recommendations):

| Part | Delivers |
|---|---|
| **D1a**, built as 0.12.0 | With Edit on, a click that hits none of the scene's objects picks a door along its line (the first one the line reaches, up to the first wall), outlined in the game's highlight; with **Meshes** on, the mesh it hits. A **World** tab: the kinds as switches (Doors and Painted-on doors on, Meshes off, kept in Settings), the doors near V within 30 m with their state, hover outlines, a click picks and flies the camera there; the **Picked in the world** panel with the file, appearance, state, sector, entry, node, reference, proxy and the warnings (a quest addresses it, a quest sector, several meshes as one). **Remove from world** (or Delete) hides it through `world.setVisible` and keeps it in the scene's `worldEdits` (scene format 3, [draft](scene.md#format-3-draft-world-edits)), one undo step; the Scene tab lists the world edits, each with **Restore**. Removals are hidden again after a save loads and when a scene opens, shown again when it closes; the scenes that are on get theirs too. REDnode's world node registry starts as soon as the game is there, before a save loads |
| **D1b** | The bake writes the removals and their entities' proxies as ArchiveXL node deletions through REDbridge's `sector.build` ([REDbridge #18](https://github.com/Edgemodders/REDbridge/issues/18), built on REDbridge's main before D0, so it needs D0's two corrections first: entries and the entry count, and the proxies); Library bakes too; the baked mod needs ArchiveXL |

The four choices: the World tab looks around the camera through REDnode's registry, but REDnode has no query around a point yet (`world.nodes({ at })` and `world.near({ at })` are its N2), so D1a lists the doors around V through `world.near` and moves to the camera with N2; 0.12.0 is released after D1b, not D1a alone; a quest's door is warned about, not refused; `worldEdits` takes any node, so the same entry serves walls, painted-on doors and the owner's new interiors later ([the long-term goal](design.md#the-long-term-goal-new-interiors)).

**What it needs:** REDbridge's `sector.build` to write node deletions into the bake's `.xl` (a `request` issue, [REDbridge #18](https://github.com/Edgemodders/REDbridge/issues/18)); from REDnode, if D2 says so, entities in `setVisible` and `highlight` and `world.near({ at })` moved to the front of N2; the scene format's `worldEdits`.

**Risks:** removing a door a mission locks or opens can break that mission or let V into unfinished space (the warnings above). Opening a door changes the player's save, unlike a hide: D2 says so, and Restore puts the door back as it was. Other mods' sectors stay out, as below.

**D2 plan** (built on 2026-11-20 as EDGEbuilder 0.13.0, the owner having agreed D0 to D2 on 2026-11-18; D5 settled that it runs through REDnode):

| Part | Delivers |
|---|---|
| **The panel** | **Open**, **Close** and **Lock** / **Unlock** in **Picked in the world**, for a door that opens (not a painted-on door, which has no state). Each runs the door's own action (`ActionSetOpened`, `ActionSetClosed`, `ActionToggleLock`, queued with `QueuePSDeviceEvent`, as D0's probe did) and keeps the result in the open scene as a `door` world edit ([scene format 3](scene.md#format-3-draft-world-edits)): only what was set, so Open alone keeps the lock as the game has it. One undo step each |
| **Kept** | EDGEbuilder sets the kept state when the scene opens, after a save loads, and each time the door comes into the world again (a look every 4 s at the doors a scene keeps). In between the player can use the door. A door kept open has its closing by itself switched off while it is kept; if the game refuses that, EDGEbuilder opens it again when it closes |
| **Back** | Restore (on the Scene tab, or in the panel), Undo, closing the scene and switching a scene off put the door back as it was before the scene first set it, closing by itself too |
| **Not baked** | The bake leaves door states out and says so; they never make a bake stale. Scenes that are on keep their doors too |



## Remove anything (R0, R1)

Draft 5, 2026-12-13. Status: **agreed with the owner on 2026-12-13; R0's half outside the game done the same day** (below). The owner asked on 2026-12-13 (through EDGEweb's comparison with another world editor) for a thin "remove anything" step before B4b, as doors were done. Moving and replacing stay in B4b. Designed from the game's data and D0/D1's findings only; nothing comes from other editors' source.

**What already works.** Remove from world is not limited to doors. Any picked node can be removed live: a mesh picked with **Meshes** on (D1a step 11), and a sector entry from the Sector drawer (S1 step 7). The removal is kept in the scene, and the bake writes it as an ArchiveXL node deletion (D1b). The panel already warns when one entry holds several meshes. What was never checked is what else goes with a removed mesh, or stays behind:

| | Question | Why it matters |
|---|---|---|
| R-1 | Per node kind (`worldMeshNode`, `worldInstancedMeshNode`, `worldInstancedDestructibleMeshNode`, `worldCookedStaticMeshNode`, foliage, decals): does a live hide take one copy or the whole entry, and its collision with it? | What the panel says before Remove |
| R-2 | Collision kept apart: the game's static props draw from cooked mesh nodes while their collision sits in `worldCookedCollisionNode`s (B4's survey, 2026-11-05). After a removal, does V still bump into an invisible shape, live and baked? | Whether a removal must take a collision actor along, or warn |
| R-3 | Far stand-ins: coarser-level sectors draw merged meshes for far views. Does a removed object still show from a distance? | Whether a removal must find those too, or say so |
| R-4 | Occluders (`worldStaticOccluderMeshNode`) and navigation: does removing a wall leave a hole that hides what is behind it, and do people walk through the gap? | Warnings, or more nodes to take along |
| R-5 | The bake: does the ArchiveXL in the game delete each kind cleanly, with no crash, on 2.5 and 2.51? Another editor's page claims ArchiveXL 1.28.0 crashes on some deleted objects and loses their collision. Not verified: D1b passed on doors and a painted-on door mesh | Which kinds may be baked |
| R-6 | One copy of many: can a bake remove one placement of a many-copy entry, or only the whole entry? Read from ArchiveXL's own sector-edit options (its source is MIT) and tried in game | Whether the panel offers one copy or the whole entry |
| R-7 | A game patch renumbers a sector's entries (added 2026-12-14, see below). Does ArchiveXL refuse a bake whose `expectedNodes` no longer match, rather than delete the wrong entry? | Whether an old bake is only useless after a patch, or harmful |

**A game patch renumbers entries (REDbridge's finding, 2026-12-14).** The game's own files of 2.5 and 2.51 compared: V's door sector `exterior_-22_19_1_0` went from 853 node-data entries to 895, the door from entry 288 to 238, and only 21 entries kept their index; the proxy's sector did not change. What EDGEbuilder does with that today:

| Where | Today | On a renumbered sector |
|---|---|---|
| The scene | Each removal keeps the entry number, the node's id hash (`node.globalId`, when it has one) and a fingerprint (file, appearance, place), meant for finding it again | Enough to find it again, but nothing does yet |
| Live hide (`hideEdit`) | Hides the registry's node `0x<sector>:<entry>` by number alone | **Hides whatever entry now has that number**: the wrong object |
| The bake | REDbridge's `sector.build` refuses a removal whose entry's id is not the hash given, and checks the kind | Refused, with the reason, when the node has an id; a node with no id (many cooked meshes) and of the same kind is not caught |
| A bake made before the patch | `expectedNodes` is the old count | ArchiveXL should refuse the whole sector's edits (R-7) |

So a removal must be **found again, not kept by number**: by the id hash where there is one, else by the fingerprint (same file and appearance within a few centimetres), and refused with "not found after a game update" when neither finds it. This goes before every live hide and every bake, and the scene keeps the new number once found. Bakes have to be made again after a patch. REDcode's `removals` commands (#15) take an entry number from its view of the game's files as they are, so they are not affected, but the stored number is only a hint.
**Recommendation:** build this "find again" before the first EDGEbuilder that runs on 2.51 is released (0.14.1 waits on 2.51 support anyway), as a fix, since a scene made on 2.5 with a door removed would hide the wrong thing there. The in-game half of R0 adds a step for it.

**Agreed by the owner on 2026-12-15 (EB13), and built the same day as R1's first part.** Live, before a removal is hidden, the node at its number in REDnode's registry is compared with the removal: its global id where it has one, else its class, its file when both are known, and its place within 10 cm (an instanced node also when its box holds the place). When it is something else, the removal is found again among its sector's nodes near its place, else in the whole sector through REDbridge, and keeps its new number; its stand-ins are looked for again. Before a bake, the same against REDbridge's `sector.nodes`. One not found is neither hidden nor baked, and the Scene tab marks it **not found**. On the Library's `removed_doors` scene (made on 2.5), checked against 2.51's sectors: V's door found at 238, where 288 is now a piece of trash packaging; the painted-on door still at 184. Test: testing.md, "Find again after a game update".

**R1's second part, the panel's lines, built on 2026-12-17.** Selected Node says, before Remove, how many copies of its mesh a picked instanced entry places (from its sector's record; "may place several" without REDbridge), that all go with it, and for any mesh that far views may still draw it. A cooked static mesh no longer says it holds several meshes: R0 counted one each. The removal keeps the copy count (`copies`, scene format 3, optional), and the Bake tab says both again. Still to come in R1: one copy and collision actors in a removal (REDbridge's main has `instances` and `actors`), and, after R0 in game, the kinds refused and live hiding of one copy. Test: testing.md, "What Remove says".

**The plan.**

| Part | What | Waits on |
|---|---|---|
| **R0 Probe** | First outside the game: REDbridge reads the sectors around a sample street and counts, per kind, entries with several copies, collision kept apart near them, occluders, and far stand-ins (part of R-1 to R-4, R-6). Then in game, with EDGEbuilder as it is: remove one of each kind live, then bake, deploy and look (R-1 to R-5). Test steps in testing.md | The in-game half: REDnode's world node registry on game 2.51, which Pick under the cursor needs: in REDnode 0.97.0, released 2026-12-14 |
| **R1 Remove anything** | From R0's answers: the panel says what Remove does for the picked kind (the whole entry of N copies, collision left behind, far views); a removal takes along what belongs to it when it can be found per object (its collision actor, its occluder, its far stand-in), as a door takes its proxy; kinds that misbehave are refused, with the reason. A REDbridge request only if the bake needs more than whole-entry deletions. Changelog, and the wiki at the release | R0 |

**Recommendations (to agree together).**

1. **Build it as R0 then R1**, a thin slice of B4b as Doors were. Moving and replacing stay in B4b.
2. **R0's outside-the-game half now**, beside B4c-0 (whose in-game test waits on EDGEquest #13). The in-game half runs when REDnode's registry works on 2.51 (it does in REDnode 0.97.0, released 2026-12-14).
3. **R1 right after R0, then B4c-1.** B4-4 and B5-4 stay after B4c, as agreed on 2026-12-13.
4. **Whole entries first.** One copy of a many-copy entry only if R-6 finds ArchiveXL can do it.
5. **Nothing removed silently half-way:** whatever a removal cannot take along (collision, far stand-ins, occluders) the panel says before Remove, and the Bake tab says again.
6. **Kinds that crash or misbehave in R0 are not offered.** The button stays, disabled, with why.

**Agreed with the owner on 2026-12-13, all six recommendations** (through EDGEweb), and R0 started the same day.

**R0 results outside the game (2026-12-13).** `scripts/remove-probe.mjs` read every sector within 30 m of the Watson street of the bake probes (REDbridge 0.22.0), and ArchiveXL's own sector-edit code was read (MIT; its `WorldStreaming` extension):

| | Found |
|---|---|
| R-1, R-6 copies | At level 0 near the point: 626 `worldCookedStaticMeshNode` entries, one mesh each; 336 `worldInstancedMeshNode` entries placing 1,242 copies (every one more than one); 796 `worldInstancedDestructibleMeshNode` entries placing 1,674 copies; 592 cooked decals. So a whole-entry removal of an instanced mesh takes several copies at once. **ArchiveXL can delete single copies**: a node deletion may carry `instanceDeletions` (copy indexes) with `expectedInstances` (the entry's copy count), for both instanced kinds, since April 2025. Whether REDnode's live hide can take one copy is for the in-game half |
| R-2 collision | A sector's static collision is one `worldCookedCollisionNode` whose entries (31 and 33 in the two street sectors) each hold up to 64 **actors**, each with a world position and shapes: 628 and 396 actors. **ArchiveXL can delete single actors**: `actorDeletions` with `expectedActors` (the entry's actor count). Given to the smallest mesh box that holds it, an actor finds an owner for 47 of 350 cooked static entries and 19 of 193 instanced entries in one sector (28 of 169 and 29 of 131 in the other); 16 and 53 actors lie in no mesh's box. Most props therefore have no collision kept apart, and an instanced destructible mesh almost never does (7 of 436): its physics is in the mesh, as B4 found. Whether "the smallest box that holds it" is the right owner is for the in-game half |
| R-3 far stand-ins | At every level from 1 to 6 the street is drawn from far by merged meshes that show only beyond a distance (`worldCookedGenericProxyMeshNode`, and road, terrain and building proxies): 12 at level 0, 32 at level 1, 22 at level 2, down to 8 at level 6. Each stands for many objects, so a removal cannot take its own part along. The panel must say a removed object may still show from far |
| R-4 occluders | One `worldStaticOccluderMeshNode` near the point at level 0, more at levels 1 to 4 with instanced occluders. Rare for props; worth a warning only when the removed object's box meets one |
| R-5 the bake per kind | In game only |

**What this means for R1, before the in-game half:**
- a removal names its entry and, for an instanced entry, can name one copy;
- it can take its collision actors along when they are found by place;
- far stand-ins and occluders cannot be taken along, so the panel says so.

The bake's `.xl` needs `instanceDeletions` and `actorDeletions` from REDbridge's `sector.build`: a REDbridge request, once the in-game half confirms them. Listing a sector's collision actors with their places also needs REDbridge, since EDGEbuilder should not read a 1.6 MB node as JSON each time. (Both since built on REDbridge's main, 1603254, 2026-12-14, and **released in REDbridge 0.25.0 on 2026-12-22** at EDGEbuilder's ask, with R0 credited as their in-game confirmation: https://github.com/Edgemodders/REDbridge/releases/tag/v0.25.0. The wiki's page on them: https://edgemodders.ai/wiki/redbridge/building.html.)

**R0 results in the game (2026-12-22, the owner, on game 2.51 with REDnode 0.97.0; testing.md, "R0 Remove anything: the probe in game").** Live removals on test 39, the bake on test 40, written with REDbridge's main:

| | Live (REDnode's hide) | Baked (ArchiveXL) |
|---|---|---|
| R-1, a cooked static mesh (the crate) | Hides | Removed |
| R-1, R-6, an instanced mesh (three trash cans, one entry) | **Not hidden**: REDnode marks it hidden, the game keeps drawing it (REDnode has no render proxy for the kind); and **cannot be clicked**: REDnode's registry gives the entry the place 0, 0, 0 and its mesh's own box, not its copies' places | **One copy removed** (`instanceDeletions`), the others standing |
| R-1, R-6, an instanced destructible mesh (four soda cans) | Hides, **the whole entry** (all four); can be outlined | One copy, by the log |
| A baked destruction node (the concrete frame round the cans) | Hides (through REDnode's MCP tools), but EDGEbuilder's picker does not take the kind | Not tried |
| R-2, collision kept apart (the crate's actor) | **Stays**: V stops where the crate stood | Stays unless the bake removes the actor |
| R-2, an actor removed in the bake (the ad stand's) | | Removed: ordinary lines pass through. But a **physical destruction node at the same place with PlayerBlocker collision** still stops V |
| R-3, far views | The crate stayed gone from 300 m | |
| R-5, crashes | | None; ArchiveXL applied every change, no warning |
| Picking | A thin part lying on another (the crate's lid) cannot be clicked; the Sector drawer picks it | |

**What R1 takes from it (to agree with the owner):**
1. **One object is often several entries**: the mesh, a lid or other part, a collision actor kept apart, a destruction node that blocks only the player. A removal gathers the entries at the picked one's place (the same position within a few centimetres; collision actors whose place lies in its box) and lists them, ticked, before Remove.
2. **Instanced meshes**: picked from their copies' places, which REDbridge's `sector.nodes` has (not from REDnode's registry), so a click can pick one copy. One copy is removed in a bake only; the panel says it stays in view until then. A live hide would need REDnode to hide an instanced mesh (a REDnode request, only with the owner's yes).
3. **Collision kept apart and player blockers**: taken along in a bake (`actorDeletions`, the destruction node's entry); live, the panel says V may still bump into it.
4. **The picker takes destruction nodes** (baked and physical) as meshes.
5. Unchanged: whole entries for instanced destructibles live (one copy in a bake), far views cannot be taken, and the bake's REDbridge needs REDbridge's next release (single copies and actors): **REDbridge 0.25.0, released 2026-12-22**, so R1 requires REDbridge 0.25.0 or later for these. **When R1 is built: refuse a bake with single copies or actors on an older REDbridge** (REDbridge, 2026-12-23: 0.24.0 drops `instances` and `actors` without a word and removes the whole entry, as REDcode met). REDbridge offers, on an issue if wanted, `sector.nodes` pointing to the entries that share a place with a given one (R1 point 1 gathers them itself for now).

**Agreed with the owner on 2026-12-22 (points 1 to 4, EB21)**, and a REDnode request filed at the owner's yes the same day for hiding and outlining an instanced mesh live, and its copies' places in the registry ([REDnode #74](https://github.com/Edgemodders/REDnode/issues/74)). R1 builds 1 to 4 after Paths' tests.

**Point 4 built on 2026-12-24 and passed on 2026-12-28; points 1 to 3 built on 2026-12-30** (testing.md, "R1 What a removal takes along, and one copy", 13 steps, not run). Point 1 as built: entries of the mesh kinds within 5 cm in x and y whose boxes touch (on it, in it, same place), and collision actors in the box or up to 30 cm below it; for all copies of an instanced entry, around each copy. Checked on R0's real sector: it also found that a trash can's copy holds sand and rubbish placed as their own entries, now taken along "in it". Point 2 as built: one copy is chosen with buttons on Selected Node, not yet with a click (REDnode #74 gives the copies' places in the registry). Parts are found again before a bake (`placePart`). #15's `removals` command built the same day (generated-scenes.md, "`removals`"), on the same rules (`src/removals.ts`). Still to come: a click picking one copy.

The assistant tools the owner agreed in the same reply (place, move, duplicate, remove, pattern, ground height, measure, each with a dry run and one undo step) are for later planning, with the service's rule for change in scene.md.

## Sector Tools (S1 to S3, EDGEbuilder #9)

REDcode's request ([EDGEbuilder #9](https://github.com/Edgemodders/EDGEbuilder/issues/9), 2026-11-20), answered with the owner's agreement and confirmed by REDcode the same day: Sector Tools live inside EDGEbuilder, under the **World** tab, since they need its camera, Edit, picking, outlines and hiding. The owner's rule for the panel: one tree, **world, sector, node**, with nothing beside a thing that contains it, and big views in a drawer to the left of the window.

| Where | What |
|---|---|
| **World > Nearby** | The doors near V, as D1 made them (the World tab before S1). **Look again** became **Scan Doors**, as in Remove Doors |
| **World > Sectors** | **Near V** and **Near the camera** (REDbridge's `sector.find` with a small box at that place), or a name or grid cell typed (`watson`, `interior`, `-22 19`); the kinds as switches (Exterior, Interior, Quest, Other) and the level (all, 0, 1, 2, 3 and up). At most 200 rows: finest level first, then the sector whose box's middle is nearest (about 3,000 sectors' streaming boxes hold V's flat; the nearest middles are the building's interior cells and V's own exterior cell). **in** marks a sector REDnode's registry has loaded |
| **The Sector drawer** | Opens to the left on a click: the sector's node data entries from `sector.nodes` (853 for V's `exterior_-22_19_1_0`), a filter (class, file, reference, `#288`), at most 300 rows, ● streamed in now and ○ not. A click picks an entry into Picked in the world; two clicks fly there with Edit on; the eye hides it until EDGEbuilder stops (not kept in the scene) |
| **Picked in the world** | One panel under both sub-tabs. An entry that places a door in the world is picked as that door (Open, Close, Lock, Remove from world with its stand-in); any other entry as a node (Remove from world, with its stand-in when it places an entity) |
| **The service** | `select({ sector, entry })` opens the drawer with the entry picked; `focus` also flies there (or says why not: no save loaded, no such entry); `scenesEditing(sector)` names the scenes whose removals are in that sector. Both call forms work: `select({ sector, entry })` from a package, `edgebuilder__select` with `sector` and `entry` through REDnode's MCP server |
| **The Bake tab** | Warns when the open project has its own file for a sector the scene removes from: the sector's entry count changes, so ArchiveXL refuses those removals |

| Stage | Delivers | State |
|---|---|---|
| **S1 Sectors** | The above | Built on 2026-11-20 in 0.13.0; checked against REDbridge 0.15.0 outside the game (V's sector found by its grid cell, its 853 entries, its hash `0x3c9117867951bc5a` as the registry writes it) and in REDnode's host. Test steps in [Tests](testing.md#s1-sectors-0130) |
| **S2 The 3D view** | REDcode's drawing package (`@edgemodders/world-view`, on npm since 2026-11-25) at the top of the drawer | After B4-4, B5-4 and B3d in the order of work |
| **S3 Previews** | `preview` and `clearPreviews` for REDcode's edits | After S1 |

Not in S1: **Open in REDcode**. REDcode's extension has `openSector(path, { select })`, but its REDnode service did not offer it then. Asked in [EDGEbuilder #11](https://github.com/Edgemodders/EDGEbuilder/issues/11); REDcode's `redcode` package 0.4.0 (REDcode 0.10.18) has `openSector({ sector, entry })`, and **0.14.0 adds the buttons** (built 2026-11-25): an arrow in the Sector drawer's title row (the sector, with the picked entry) and **Open in REDcode** in Selected Node, shown when REDcode's service is there. EDGEbuilder's manifest lists `redcode.openSector` in `"calls"` (REDnode 0.66.0 and later ask the player once). **Switched off in the 0.14.0 release** (the owner, 2026-11-27: `Features` in `src/protocol.ts`, the `"calls"` taken out) until its [test](testing.md#open-in-redcode-0140) passes, which waits on REDcode 0.10.18's release.

## Assemblies

REDcode's request for its sector layers ([EDGEbuilder #11](https://github.com/Edgemodders/EDGEbuilder/issues/11) part 2, from a modder's world editor request): **taken by EDGEbuilder, agreed with the owner on 2026-11-28.** EDGEbuilder captures, places and replaces; REDcode opens a saved assembly, draws it in its sector view and edits its values.

| What the modder does | Where it lands |
|---|---|
| Select an installation in the game (vents, ducts, supports), across sectors | B3b's picking: several nodes at once, by cursor and from the Sector drawer |
| Save it as a reusable group that keeps each placement's native data, its source sector and entry | A file of its own, designed with B3b, here; likely a Library item under the [Shared rules](library.md), so it flows into projects like other items |
| Copy or move it | Placed into a scene as one group; moved with the gizmo like any group |
| Replace the originals with a custom sector and exact ArchiveXL removals, previewed before export | B4b: the removals D1 already bakes, and the copies baked as the scene's own nodes |

It is the same step as the [new interiors](design.md#the-long-term-goal-new-interiors) goal's tiles: a tile is an assembly cut from an interior. The file's shape is designed when B3b is planned, and posted on #11 for REDcode.

## Not in this plan

Editing NPCs from crowds and traffic, which have no node; changing a node's materials or components beyond its appearance; and editing objects in other mods' sectors beyond hiding them, until the owner decides how a scene should depend on another author's mod.
