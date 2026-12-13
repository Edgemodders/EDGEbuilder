---
title: Quest places
---

# Quest places (B4c): spots, trigger areas, map markers and people for quests

Draft 1, 2026-12-13. Status: **agreed with the owner on 2026-12-13, all ten recommendations.** B4c comes now, ahead of B4-4 Detail and B5-4 Colliders, starting with the probe B4c-0. The test quest is asked of EDGEquest as [EDGEquest #13](https://github.com/Edgemodders/EDGEquest/issues/13). The owner asked on 2026-12-13 to build [EDGEbuilder #3](https://github.com/Edgemodders/EDGEbuilder/issues/3) now. This page says what the game uses for each kind of quest place, what is known and what is not, and how B4c is split.

Everything here was read from the game's own files on game 2.5 through REDcode's tools (REDbridge), from ArchiveXL's source, and from what EDGEquest found in its in-game tests ([EDGEquest's formats page](https://edgemodders.github.io/EDGEquest/design/formats.html)). Nothing comes from World Builder.

## What a quest needs

A quest names a place by its **NodeRef**: the reference of a node in a loaded sector. EDGEbuilder already gives every object a `ref` and bakes it into the node's data. A quest needs four kinds of place, and a happening's stage needs four more parts.

| Quest place | Used for | Asked by |
|---|---|---|
| Spot | Where a person stands or works, or where V is moved to | #3 |
| Trigger area | "When V enters", "while V is inside", "when V leaves" | #3 |
| Map marker | The objective's marker on the map, with its GPS route | #3 |
| Person (NPC spawn) | A quest person who appears at a step | #3 |
| Props shown only while a happening runs | Prefab variants | #3, 2026-11-03 |
| People with looks, numbers and day or night | A community | #3, 2026-11-03 |
| A place cleared of the city's crowd | An empty crowd area | #3, 2026-11-03 |

## What the game uses (read on game 2.5)

Read from V's and Steve's quest sector in Pacifica (`quest_532eba7d3b0ce2d4.streamingsector`, q204's prefab `#q204_pr_apartment_building`: 14 AI spots, 8 trigger areas, an empty crowd area, splines, 4 world boundaries), a Watson quest sector (59 AI spots, 23 trigger areas, a population spawner), and `always_loaded_0` and `_1` (the map's markers, communities and the community registry).

| Quest place | Node | Its fields that matter | Where the game keeps it |
|---|---|---|---|
| Spot | `worldAISpotNode` | `spot` an `AIActionSpot`: `resource` the workspot (`base\workspots\...\generic__stand_ground__wait__03.workspot`), `snapToGround`, `masterNodeRef`; `markings` (names a community's entries use); `lookAtTarget`, `isWorkspotInfinite`, `isWorkspotStatic`. The node's transform is the place and facing. Streaming 150 m, flags `FLAG_Quest` and culling | Quest prefab sectors |
| Trigger area | `worldTriggerAreaNode` | `notifiers`: one `questTriggerNotifier_Quest` (`includeChannels` `TC_Default`, `isEnabled`); `outline` an `AreaShapeOutline` with `height` and a `buffer` (a count, then the corners as x, y, z, w, then one float: the `points` list beside it is a default square and is not the shape); `color`. Flags `FLAG_AllowForceStreamIn, FLAG_Quest`, streaming 40 to 350 m | Quest prefab sectors |
| Map marker | `worldStaticMarkerNode` | `data` a `worldNullMarker`, `isEnabled`, `tags`. Only a place: the marker itself is the journal's, and ArchiveXL fills its position from this node | `always_loaded_0`, streaming 512 m |
| Person | `worldCompiledCommunityAreaNode` | `area` a `communityArea`: per entry (`entryName`), per phase (`default`), per time period (`Day`, `Night`): the spots, by their global node ids | `always_loaded_0` (1,317 of them) |
| The people's template | `worldCommunityRegistryNode` | `communitiesData` (10,324): each a `communityId`, the template data (spawn entries with a character record and appearances, `spawnSetReference` such as `#bella`) and each entry's first state; `workspotsPersistentData` (123,104): every spot's place, yaw and global node id | `always_loaded_1`, one node |
| Empty crowd area | `worldCrowdNullAreaNode` | `outline` as a trigger area's; `permanentlyEnabledByDefault`; `IsForBlockade` | Quest prefab sectors |
| Prefab variants | The sector's node ranges, and in the streaming block's descriptor `variants`: `name`, `nodeRef` (the prefab), `variantId`, `rangeIndex`, `enabledByDefault` | City scenes' env prefabs (`cs_goons_bbq_env_002_prefab...`) | The world's streaming block |

**A quest prefab** is a sector whose streaming block descriptor has `category` `Quest` and `questPrefabNodeRef` the prefab's NodeRef (`$/03_night_city/c_pacifica/.../#q204_pr_apartment_building`). EDGEquest found that the game loads such a sector only while a running phase lists the prefab in `phasePrefabs`, and that a mod's phase can list a game prefab and use its trigger area (EDGEquest test 3). Each node's entry keeps only the hash of its path: FNV-1a 64 of the whole path with every `#` left out.

**What ArchiveXL does** (read from its source, not tried): `streaming: blocks:` patches a mod's block into the world, as EDGEbuilder's bakes already use. It hooks the game's AI workspot manager so that spots registered by a second registry are merged with the first instead of replacing them. That is how a mod's own spots and communities can join the game's, and EDGEquest's notes date communities in mod sectors to ArchiveXL 1.17.0. A mod's community therefore needs its own registry node beside its spots and community area. This is unverified in game.

**What REDbridge writes today:** `sector.build` makes one sector with `worldMeshNode` (or the solid kind), `worldEntityNode` and `worldStaticLightNode`, and a block descriptor with `category` `Exterior` and no prefab. None of the nodes above, and no Quest category.

## The key unknowns

Every one of these is answered by the probe, B4c-0.

| | Question |
|---|---|
| Q-1 | Does a trigger area in a mod's **Exterior** sector work for a quest (`questTriggerCondition`, `IsInside` and `Entered`, `triggerAreaRef` its NodeRef), with nothing in `phasePrefabs`? If yes, a quest place needs no prefab at all |
| Q-2 | Does a mod's sector with `category` `Quest` and **its own new** `questPrefabNodeRef` load when a phase lists that prefab in `phasePrefabs`, and stay out when none does? (A game prefab listed by a mod's phase works: EDGEquest test 3) |
| Q-3 | Does a new quest map marker show at a mod's `worldStaticMarkerNode`, with its GPS route, when V is far away (beyond the node's streaming distance)? |
| Q-4 | Does a NodeRef written by EDGEquest in a quest file match the node's global id that REDbridge writes from the same string? Which form of the string: EDGEbuilder's `edgebuilder/<scene>/<id>`, or a game-style path `$/mod/edgebuilder/<scene>/#<id>`? |
| Q-5 | The trigger area's `buffer`: is it the count, the corners as x, y, z, w, then the height? A written box is checked by walking in and out at each side |
| Q-6 | A spot: does a person sent to a mod's `worldAISpotNode` (by a community or by a quest's workspot command) stand at it and play its workspot? |
| Q-7 | A community: does a mod sector with its own `worldCommunityRegistryNode`, a `worldCompiledCommunityAreaNode` and spots spawn its person when a phase switches it on (`questSpawnManager`)? Day and night? |
| Q-8 | An empty crowd area: does it clear the crowd when a phase enables it, and only then? |
| Q-9 | Prefab variants in a mod's block: does `questTogglePrefabVariant` show and hide a variant's props? |

Q-1 to Q-5 decide B4c-1 and B4c-2. Q-6 to Q-9 decide the stage, B4c-3.

## The plan

| Part | What | Waits on |
|---|---|---|
| **B4c-0 Probe** | `scripts/quest-places-probe.mjs` writes one sector per question by hand through REDcode's `cr2w_from_json` (values set by the script, as the solid probe did, never a game file copied): a box trigger area, a spot with a standing workspot, a static marker, a community with one person at that spot, an empty crowd area, a prop in a variant. One Exterior block, one Quest block with its own prefab. A small test quest made with EDGEquest's tools: the marker on our node, a journal update when V enters our area, the person switched on, the variant and the crowd area toggled. Test steps in testing.md, one per question | EDGEquest's test quest (a request, below); a game where a baked sector loads (see "What this costs") |
| **B4c-1 Places in the editor** | Kinds `spot`, `area` and `marker` in the scene (format 3 draft), a **Quest places** kind tab on the Assets tab to place them (Drop at click, as for any asset). Drawn in the viewport: an area as its outline and height, a spot as a standing figure with an arrow for its facing, a marker as a pin. Positioned with the gizmo; an area's width, depth and height in Selected Object. Live help with no REDnode change: "V is inside" shown for an area (V's place against the outline), **Bring V** to a spot, and a person from B3c tried at a spot. The service: `place()` and `refs()` with `prefab` (below) | B4c-0's Q-4 and Q-5 |
| **B4c-2 Bake** | REDbridge's `sector.build` writes the three kinds, and the quest places into a sector of their own: a Quest prefab named for the scene if Q-2 passes, otherwise an Exterior sector. Props stay in the scene's own sector, so they show whether or not a quest runs. The `.xl` lists both blocks | A REDbridge request (below) |
| **B4c-3 The stage** | People (`community`: entries with a character record, appearances, Day or Night, how many, at which spots by marking), the empty crowd area (`crowdArea`) and props in a variant (`variant` on any object). Baked with the registry node and the descriptor's variants | Q-6 to Q-9; EDGEquest's H2 |

**B4c-0 round 1, built 2026-12-13** (`scripts/quest-places-probe.mjs`; [Tests, "B4c-0 Quest places probe"](testing.md#b4c-0-quest-places-probe)): two markers, four Exterior areas, a spot and an area in a Quest block with the probe's own prefab, in a row on a Watson street. Checked outside the game: the nodes and the Quest block write and read back, and each node's global id is the FNV-1a 64 of its reference with the `#`s left out. The outline's height is the last float of its buffer: its `height` field reads back as 2 whatever is written. Its in-game test waits on EDGEquest's test quest. Round 2 is the stage (Q-7 to Q-9).

**Scene format.** The three kinds join the format 3 draft (with `worldEdits` and B3d's `vehicle`); a scene says format 3 only when it holds one. Each has `kind`, `id`, `ref`, `transform` and its own `props`:

| Kind | `props` |
|---|---|
| `spot` | `workspot` (a game path; standing and waiting by default), `snapToGround` |
| `area` | `size` [width, depth, height] in metres (a box first; corners later if needed) |
| `marker` | none |
| `community` (B4c-3) | `entries`: each `{ name, record, appearances, period: "Day" or "Night", count, marking }` |
| `crowdArea` (B4c-3) | `size`, as an area's |
| any object (B4c-3) | `variant`: the name of the variant it belongs to |

REDnode's `world.load` ignores kinds it does not know; EDGEbuilder already hands it a format 2 copy of scenes that are on.

**The service** (MCP tools through REDnode, as `scenes()` and `refs()` already are):

| Call | Does | Asks the player? |
|---|---|---|
| `place({ kind, at, near, facing, name, size, workspot, scene })` | Places a spot, area or marker in the open scene (or the named one) at a position, near V, or near a NodeRef; returns `{ id, ref, prefab }` | Yes (it changes a scene) |
| `refs(scene?)` | As now, plus `prefab` (the NodeRef a phase lists in `phasePrefabs`, or null when the places need none) and an area's `size` | No |

**What EDGEquest does on its side.** Reads `refs()`; offers spots, areas and markers in a step ("go to", "wait in", "marker at"); writes the phase's `phasePrefabs` from `prefab`, `triggerAreaRef` from an area's `ref`, a marker's `reference` from a marker's `ref`; ticks its checklist items when the ref exists; and asks `place()` when an assistant works through the checklist (its Q6).

## What this costs

B4c was planned after B4-4 Detail, B5-4 Colliders, S2 and S3 Sector Tools, B3b and B4b. The reason given on #3 (2026-11-27) was that trigger areas and markers are world nodes, baked by B4b. On a closer look that holds only for **changing the game's own** nodes: quest places are new nodes in EDGEbuilder's own sector, baked the way B4 bakes meshes. So B4c does not need B3b or B4b.

What moving it up costs:

| | Cost |
|---|---|
| B4-4 Detail and B5-4 Colliders wait | The arena team's map cannot be walked without their boxes (G0's look); B5-4 was moved up for them on 2026-11-27. They wait longer |
| Game 2.51 | The probe needs a game where a baked sector loads. On 2.5 that is proven; on the owner's 2.51 build it is not tried yet (REDbridge writes 2.5 sectors). If the owner's game is on 2.51, the probe's first step is one ordinary bake |
| EDGEquest | The probe needs a small test quest, and B4c is useful only once EDGEquest reads `prefab` and writes the conditions. Its Q4 lists places as its own work |
| 0.14.1 | Unchanged: B4c ships in a later version, after 0.14.1 |

## Requests

| To | Need | When |
|---|---|---|
| EDGEquest | A test quest for the probe: a map marker on a given NodeRef, a journal update when V enters a given area, a person switched on through a given community, a variant and a crowd area switched on; and later, reading `prefab` from `refs()` | **Filed 2026-12-13** with the owner's yes: [EDGEquest #13](https://github.com/Edgemodders/EDGEquest/issues/13). Before B4c-0 runs |
| REDbridge | `sector.build` writes `spot`, `area` and `marker` (B4c-2), then `community` with its registry node, `crowdArea` and variants (B4c-3); a block descriptor with `category` `Quest` and `questPrefabNodeRef` | After B4c-0, with the probe's written sectors as the reference |
| REDnode | Nothing needed. A live map marker (a mappin shown from the page) would be nice, not needed | Not filed |

## Recommendations (agreed with the owner on 2026-12-13, all ten)

1. **Build B4c now**, ahead of B4-4 and B5-4, starting with the probe B4c-0. Tell the arena team that B5-4 moves back.
2. **Split:** B4c-0 probe, B4c-1 places in the editor, B4c-2 bake, B4c-3 the stage. B4c-1 and B4c-2 are released together, after their in-game test.
3. **First kinds:** `spot`, `area` and `marker`. A quest's person comes as B4c-3's `community`, with the rest of the stage; until then a quest uses B3c's people live, or the game's own.
4. **Where quest places bake:** into a sector of their own, apart from the props. A Quest prefab named for the scene if the probe's Q-2 passes and Q-1 does not; an Exterior sector if Q-1 passes (simpler: nothing to list). `refs()` says which with `prefab`.
5. **Refs:** keep `edgebuilder/<scene>/<id>` unless Q-4 shows quests need the game's form; then the new kinds alone take the new form, and the pinned formats keep theirs.
6. **Areas** start as boxes (width, depth, height, turned only about the vertical); corners later if a quest needs them.
7. **Spots** offer the game's workspots by path, standing and waiting by default; a picker of workspots comes with B4c-3, when people use them.
8. **The service:** `place()` (asks) and `refs()` with `prefab` and `size`, under the rule for change in scene.md.
9. **Requests:** file the EDGEquest request now; file the REDbridge request after the probe, with the sectors it wrote.
10. **Live preview** stays inside EDGEbuilder's page (drawn shapes, "V is inside", Bring V, a B3c person at a spot): no REDnode change.
