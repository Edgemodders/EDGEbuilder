---
title: Paths
---

# Paths (B3e)

Draft 1, 2026-12-22. Status: **agreed with the owner on 2026-12-22, all eight recommendations, and placed first in the order, ahead of the rest of R1. B3e-1 and B3e-2 built the same day, passed in game the same day on test 41, and released in 0.14.1 on 2026-12-30** (tests: [B3e-1 Paths in the editor](testing.md#b3e-1-paths-in-the-editor-0141), [B3e-2 Fly along and paths for other tools](testing.md#b3e-2-fly-along-and-paths-for-other-tools-0141)). B3e-3, the request to EDGEdirector, waits for the owner's yes. The owner's idea of the same day: a path builder in EDGEbuilder, for paths in the world that EDGEdirector and other tools use, such as a camera flying along one.

## What a path is

A path is a row of points in the world, joined one to the next. Each point is either **smooth**, where the path curves through it, or a **corner**, where it turns sharply. A path can be open or closed (a loop). It is a new kind of object in a scene, beside meshes, entities, people and vehicles. Points float in the air: nothing rests on the ground unless you put it there.

| | |
|---|---|
| Made in | EDGEbuilder, with Edit on |
| Seen in | EDGEbuilder's view only, drawn over the game like the gizmo. Nothing is spawned in the game |
| Kept in | The scene file, as a `path` object (scene format 3, the draft) |
| Used by | Other tools, through the scene file and EDGEbuilder's service. EDGEdirector first: a camera moves along a path on its timeline |
| Baked | No. A path is numbers for other tools; the bake leaves it out and says so |

## In the scene file

A path is an object like any other: it has an `id`, a `name`, a `transform`, a `group`, and it is selected, moved, turned, grouped, copied and undone like any other. Its points are in the object's own space, so moving or turning the whole path is a change of its `transform`, and everything Arrange does already works on it.

```json
{
  "id": "path_1",
  "kind": "path",
  "name": "Dolly along the bar",
  "transform": { "position": [-1450.2, 1208.0, 21.5], "rotation": [0, 0, 0, 1], "scale": [1, 1, 1] },
  "path": {
    "closed": false,
    "points": [
      { "position": [0, 0, 0], "join": "smooth", "facing": [0, 0, 0.38, 0.92] },
      { "position": [6, 2, 0.5], "join": "smooth" },
      { "position": [9, 8, 0.5], "join": "corner" }
    ]
  }
}
```

| Field | Holds |
|---|---|
| `path.points[].position` | Metres in the path's own space |
| `path.points[].join` | `smooth` or `corner` |
| `path.points[].facing` | Optional: which way the camera faced when the point was set, a quaternion in the path's space. A tool may use it as the camera's look, or ignore it |
| `path.closed` | The last point joins the first |

A new kind needs a new format number by [the rule for change](scene.md#the-schema-and-the-rule-for-change). Format 3 is still a draft, so the kind joins it, and only a scene with a path or a world edit is written as format 3. REDnode's own scene reader skips it, as it does world edits ([REDnode #51](https://github.com/Edgemodders/REDnode/issues/51)).

## The curve

Every tool must draw the same curve from the same points. EDGEbuilder's `src/paths.ts` is REDnode-free and does it; the rule is written here too, for a tool that reads the scene file itself.

| Between | The segment |
|---|---|
| Two corners | A straight line |
| Anything with a smooth end | A cubic Bézier curve. At a smooth point its handle follows the centripetal Catmull-Rom tangent through the neighbours (α = 0.5), so the curve passes through every point without loops or overshoot. At a corner the handle is the point itself. At an open path's end, the missing neighbour is the next point mirrored through the end point |

For a segment from P1 to P2 with neighbours P0 and P3, and d1, d2, d3 the distances P0–P1, P1–P2, P2–P3 each raised to α, the handles are:

```
B1 = (d1²·P2 − d2²·P0 + (2·d1² + 3·d1·d2 + d2²)·P1) / (3·d1·(d1 + d2))     (P1 a corner: B1 = P1)
B2 = (d3²·P1 − d2²·P3 + (2·d3² + 3·d3·d2 + d2²)·P2) / (3·d3·(d3 + d2))     (P2 a corner: B2 = P2)
```

A facing between two points is their facings blended (spherical, by the same parameter); with one point facing, that facing; with none, the tool picks (the way the path goes, for a camera).

The path's length and a place at any distance along it come from the same module, so a tool can move at an even speed.

## In the editor

| Do | How |
|---|---|
| Start a path | **New path** on the Scene tab. The path is added to the open scene, selected and ready for points |
| Add a point | **P** adds a point where the camera is, facing as the camera faces: the way to set a camera path, since a camera path is where a camera goes. **Shift+P** adds one on the surface under the cursor, for a path along the ground |
| Insert, delete | With a point picked, **P** adds the next point after it; **Delete** removes it |
| Move a point | Click a point to pick it: the gizmo moves it (G), and turns its facing (R) |
| Move the path | Click the line between points to pick the whole path: the gizmo moves and turns it, as any object |
| Smooth or corner | **C** on a picked point, or a switch in Selected Object |
| Closed | A switch in Selected Object |
| See it | Lines and points drawn over the game, through walls, with the picked point bright; a short tick at each point shows its facing. Paths are drawn while Edit is on |
| Try it | **Fly along** in Selected Object plays the editor camera along the path at a speed set beside it, facing as the points face (or along the path where none does). Esc stops it |

Every change is one undo step and is saved with the scene, as for any object.

## For other tools

| What | How |
|---|---|
| The scene file | The `path` object above, read with the curve rule |
| EDGEbuilder's service | `paths(scene?)`: each path's id, name and points in world space. `pathSample({ scene, id, step })`: places and facings every `step` metres along it, ready to play. `refs()` lists paths with kind `path` |
| EDGEdirector | A camera shot that follows a path: the shot names the scene and the path's id, and its clip's length is how long the move takes. The shape of that shot is EDGEdirector's, asked of it only with the owner's yes. Playing a moving camera in the game frame by frame needs the REDnode call EDGEdirector already plans to ask for (its D6c, "Moves") |

## Parts

| Part | Delivers |
|---|---|
| **B3e-1 Paths in the editor** | The `path` kind, `src/paths.ts` (the curve, length, place at a distance; in the smoke test), drawing, New path, P and Shift+P, picking points and the line, the gizmo on both, Delete, C, Closed, undo and save, copy and paste. The schema, scene.md and the changelog |
| **B3e-2 Try and share** | Fly along, facing per point (R), `paths` and `pathSample` in the service, `refs()` with paths, the Bake tab's note that paths are not baked |
| **B3e-3 EDGEdirector** | A request to EDGEdirector for shots that follow a path, with the owner's yes |

## Recommendations (to agree)

1. **A path is a scene object of a new kind,** in scene format 3, its points in its own space. So it is saved, undone, grouped and copied like everything else, and other tools find it with the scene.
2. **Each point is smooth or a corner,** with the curve worked out from the points (centripetal Catmull-Rom made into Bézier segments). Handles you drag yourself come later, if this is not enough.
3. **Drawn over the game, not spawned.** Lines cost nothing, show through walls and pack into no mod.
4. **P sets a point at the camera, Shift+P on the surface.** A camera path is set by flying the camera there.
5. **Each point keeps the camera's facing,** for a camera that looks where it looked while the path was set. Tools may ignore it.
6. **Not baked.** The bake leaves paths out and says so; they reach other tools as data. A later option could bake them as markers if a quest needs to point at them (B4c's markers).
7. **Fly along** in EDGEbuilder, to try a path before any other tool uses it.
8. **B3e-1, then B3e-2, then the request to EDGEdirector.**

## Open

- Whether timing belongs on the path (a speed per point) or only in the tool that plays it. Proposed: only in the tool. A path is where, the tool says when.
- Where B3e goes in the order: not placed yet. Today's order is R1, B4c-1, then B4-4 and B5-4.
