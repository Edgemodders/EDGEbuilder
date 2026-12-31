// World edits (D1): the game's own objects a scene changes, here removals of doors, painted-on doors and
// meshes. REDnode-free, so the smoke test runs it. The mod finds the objects through REDnode (world.near
// for doors, the world node registry for their nodes and for meshes) and hides them live with
// world.setVisible; the bake (D1b) writes them as ArchiveXL node deletions. See docs/world-objects.md,
// "Doors first", and D0's answers there.

import type { DoorState, WorldEdit, WorldKind, WorldNodeRef } from "./protocol";

/** The game classes of interactive doors (shutter windows among them: they are `Door`s), from D0. */
export const DoorClasses = new Set(["Door", "BunkerDoor", "MovableWallScreen", "Window"]);

/**
 * The node classes a mesh pick looks at, as REDnode's registry names them (it matches the class exactly): static meshes,
 * and instanced destructibles, which is what a bake writes for a solid object and what the game uses for many props.
 */
export const MeshNodeKinds = [
  "worldMeshNode",
  "worldInstancedMeshNode",
  "worldInstancedDestructibleMeshNode",
  "worldCookedStaticMeshNode",
  "worldStaticMeshNode",
  "worldBendedMeshNode",
  // 2.51 cooks bent meshes too (walls by R0's bench; 1,422 in the registry, none of worldBendedMeshNode): 2026-12-28.
  "worldCookedBendedMeshNode",
  "worldFoliageNode",
  // R1 point 4 (agreed 2026-12-22): destruction nodes, baked and physical. R0 found the trash cans' concrete
  // frame (baked) hides live but could not be picked, and the ad stand's physical one (PlayerBlocker) blocks V.
  "worldBakedDestructionNode",
  "worldPhysicalDestructionNode",
];

/** Which kind of the picker's list a game class is, or none. */
export function kindOfClass(type: string): WorldKind | undefined {
  if (type === "FakeDoor") return "fakeDoor";
  if (DoorClasses.has(type) || /door/i.test(type)) return "door";
  return undefined;
}

/** A sector record's entry as gathering needs it (REDbridge's `sector.nodes` with `bounds`). */
export interface RecordItem {
  index: number;
  kind: string;
  resource?: string | null;
  transform?: { position: V3 };
  bounds?: { min: V3; max: V3 } | null;
  actors?: { position: V3 }[] | null;
  /** An instanced entry's copies and each copy's box. */
  instances?: { position: V3 }[] | null;
  instanceBounds?: { min: V3; max: V3 }[] | null;
}

/** What a removal can take along with a picked entry, found in its sector's record (R1 point 1). */
export type Gathered =
  | { kind: "entry"; index: number; nodeKind: string; resource?: string; position: V3; why: "on it" | "in it" | "same place" | "stands on it"; instances?: number[] }
  | { kind: "actors"; index: number; nodeKind: string; position: V3; actors: number[] };

/** Collision node classes whose actors a removal can take along (ArchiveXL's `actorDeletions`). */
export const CollisionNodeKinds = ["worldCookedCollisionNode", "worldCollisionNode"];

/** How near two entries' places are for one object, in metres: R0's crate and its lid share x and y exactly. */
export const PartReach = 0.05;

/** The largest footprint, in m², whose standing things a removal takes along: a prop, not a pavement (3 x 3 m). */
export const StandArea = 9;

/**
 * The entries that belong with a picked one, from its sector's record (R1 point 1, from R0 in the game): entries of the
 * mesh kinds at the same x and y whose boxes touch it (a lid on a crate, a player blocker under an ad stand), and the
 * actors of collision entries whose places lie in its box (the collision kept apart for it). `box` is the picked
 * object's box in the world (one copy's, for one copy of an instanced entry).
 */
export function gatherParts(picked: { index: number; position: V3; box: { min: V3; max: V3 } }, items: RecordItem[]): Gathered[] {
  const out: Gathered[] = [];
  const b = picked.box;
  const touches = (o: { min: V3; max: V3 }) =>
    [0, 1, 2].every((i) => o.min[i] <= b.max[i] + PartReach && o.max[i] >= b.min[i] - PartReach);
  for (const it of items) {
    if (it.index === picked.index) continue;
    if (MeshNodeKinds.includes(it.kind) && it.transform && it.bounds) {
      const p = it.transform.position;
      if (Math.abs(p[0] - picked.position[0]) > PartReach || Math.abs(p[1] - picked.position[1]) > PartReach) continue;
      if (!touches(it.bounds)) continue;
      // A lid sits on top; a bin's sand and rubbish lie inside its box (R1's check on 2026-12-30, trash can 3229).
      const inside = [0, 1, 2].every((i) => it.bounds!.min[i] >= b.min[i] - PartReach && it.bounds!.max[i] <= b.max[i] + PartReach);
      out.push({ kind: "entry", index: it.index, nodeKind: it.kind, resource: it.resource ?? undefined, position: p, why: it.bounds.min[2] >= b.max[2] - PartReach ? "on it" : inside ? "in it" : "same place" });
    } else if (CollisionNodeKinds.includes(it.kind) && it.actors?.length) {
      // An actor has a place and no size: in the box from above, and up to 30 cm below it (R0's ad stand's actor sat
      // 24 cm under its box).
      const actors = it.actors
        .map((a, i) => ({ a, i }))
        .filter(({ a }) => a.position[0] >= b.min[0] - PartReach && a.position[0] <= b.max[0] + PartReach && a.position[1] >= b.min[1] - PartReach && a.position[1] <= b.max[1] + PartReach && a.position[2] >= b.min[2] - 0.3 && a.position[2] <= b.max[2] + PartReach)
        .map(({ i }) => i);
      if (actors.length) out.push({ kind: "actors", index: it.index, nodeKind: it.kind, position: it.transform?.position ?? [0, 0, 0], actors });
    }
  }
  // Things standing on it, or on what it takes along, at another x and y: their bottom at its top, their middle over
  // it (a milk crate on a crate's lid hung in the air after the bake, EDGEweb's R1 run, 2026-12-31). Two layers up.
  // Only for a prop (up to StandArea m² across): a pavement or a floor would take everything standing on it.
  const area = (o: { min: V3; max: V3 }) => (o.max[0] - o.min[0]) * (o.max[1] - o.min[1]);
  const taken = new Set([picked.index, ...out.map((g) => g.index)]);
  let bases = area(b) > StandArea ? [] : [b, ...out.flatMap((g) => (g.kind === "entry" ? [items.find((i) => i.index === g.index)?.bounds].filter((x): x is { min: V3; max: V3 } => !!x) : []))];
  for (let layer = 0; layer < 2 && bases.length; layer++) {
    const next: { min: V3; max: V3 }[] = [];
    const standsOn = (o: { min: V3; max: V3 }) => {
      const mid = [(o.min[0] + o.max[0]) / 2, (o.min[1] + o.max[1]) / 2];
      return bases.some((base) => Math.abs(o.min[2] - base.max[2]) <= PartReach && mid[0] >= base.min[0] && mid[0] <= base.max[0] && mid[1] >= base.min[1] && mid[1] <= base.max[1] && area(o) <= area(base) + 0.01);
    };
    for (const it of items) {
      if (taken.has(it.index) || !MeshNodeKinds.includes(it.kind) || !it.transform || !it.bounds) continue;
      // An instanced entry's copies stand each on their own: its box holds them all (a milk crate on the lid, its
      // other copy on the ground beside the crate; the bottles in each).
      const copies = it.instanceBounds && it.instanceBounds.length > 1 ? it.instanceBounds : undefined;
      const on = copies ? copies.map((o, i) => (standsOn(o) ? i : -1)).filter((i) => i >= 0) : standsOn(it.bounds) ? [0] : [];
      if (!on.length) continue;
      taken.add(it.index);
      next.push(...(copies ? on.map((i) => copies[i]) : [it.bounds]));
      const some = copies && on.length < copies.length ? on : undefined;
      const position = some && it.instances?.[some[0]] ? it.instances[some[0]].position : it.transform.position;
      out.push({ kind: "entry", index: it.index, nodeKind: it.kind, resource: it.resource ?? undefined, position, why: "stands on it", ...(some ? { instances: some } : {}) });
    }
    bases = next;
  }
  return out;
}

/**
 * The exterior sectors whose grid cells a box touches, at levels 0 to 6, beside the picked one: an object's collision
 * can be kept at several levels (R1, 2026-12-31: the crate's at levels 0, 1 and 2). A level L cell is 64 x 2^L m, and
 * the sector is named for its cell: `exterior_<x>_<y>_<z>_<L>`. Empty when the picked sector is not an exterior one.
 */
export function collisionSectors(picked: string, box: { min: V3; max: V3 }): string[] {
  const m = /^(.*\\)exterior_-?\d+_-?\d+_-?\d+_\d+\.streamingsector$/i.exec(picked);
  if (!m) return [];
  const out = new Set<string>();
  for (let level = 0; level <= 6; level++) {
    const c = 64 * 2 ** level;
    const lo = box.min.map((v) => Math.floor(v / c));
    const hi = box.max.map((v) => Math.floor(v / c));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) out.add(`${m[1]}exterior_${x}_${y}_${z}_${level}.streamingsector`);
  }
  out.forEach((s) => s.toLowerCase() === picked.toLowerCase() && out.delete(s));
  return [...out].slice(0, 32);
}

/**
 * R1: a removal's part checked against its sector's record before a bake, as the removal itself is (a game update
 * renumbers entries): at its number when the class, file and place still match; else found by class, file and place
 * within 10 cm; a collision part when its entry is still a collision node with that many actors. "lost" leaves it out.
 */
export function placePart(
  part: { node: { entry: number; type: string }; fingerprint?: { resource?: string; position: V3 }; actors?: number[] },
  items: (RecordItem & { node?: number })[],
): { at: "here" } | { at: "moved"; entry: number; node?: number } | { at: "lost" } {
  const near = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= 0.1;
  if (part.actors?.length) {
    const it = items.find((i) => i.index === part.node.entry);
    return it && it.kind === part.node.type && (it.actors?.length ?? 0) > Math.max(...part.actors) ? { at: "here" } : { at: "lost" };
  }
  const fp = part.fingerprint;
  const fits = (i: RecordItem) => i.kind === part.node.type && (!fp?.resource || !i.resource || i.resource.toLowerCase() === fp.resource.toLowerCase()) && (!fp || !i.transform || near(i.transform.position, fp.position));
  const at = items.find((i) => i.index === part.node.entry);
  if (at && fits(at)) return { at: "here" };
  const moved = fp ? items.find((i) => i.index !== part.node.entry && fits(i)) : undefined;
  return moved ? { at: "moved", entry: moved.index, node: moved.node } : { at: "lost" };
}

/**
 * Kinds the game keeps drawing when REDnode hides them: an instanced mesh on 2.51 (R0; REDnode marks it hidden, the
 * game has no render proxy for it, REDnode #74). A removal of one goes only in the bake, and the messages say so.
 */
export const NotHiddenLive = ["worldInstancedMeshNode"];

/** Whether hiding a node of this kind live takes it out of view. */
export function hidesLive(kind: string): boolean {
  return !NotHiddenLive.includes(kind);
}

/** Bent meshes (roads, curbs, long walls): their boxes are far bigger than their shapes. */
export const BentNodeKinds = ["worldBendedMeshNode", "worldCookedBendedMeshNode"];

/**
 * The mesh a click means, from REDnode's pick (nearest first). With a physics hit: the first node whose box holds it;
 * a bent mesh only when the hit was on its own collision (`fromHit`), since a road's 31 m box held a hit on a wall
 * beside it (EDGEweb's run of test 43, 2026-12-29). With none: the first that is not a bent mesh, or one hit itself.
 */
export function meshUnderRay<T extends { kind: string; holdsHit?: boolean; fromHit?: boolean }>(hits: T[], physicsHit: boolean): T | undefined {
  const fits = (h: T) => !BentNodeKinds.includes(h.kind) || h.fromHit === true;
  return physicsHit ? hits.find((h) => h.holdsHit && fits(h)) : hits.find(fits);
}

/** The node classes a decal pick looks at: graffiti, posters, stains and road markings painted on a surface. */
// Game 2.51 cooks its decals: REDnode's registry knows 44,925 worldCookedStaticDecalNode and no worldStaticDecalNode
// (EDGEweb's run of test 42, 2026-12-28). Its registry gives a cooked decal no resource: the sector's record names it.
export const DecalNodeKinds = ["worldCookedStaticDecalNode", "worldStaticDecalNode"];

/**
 * How far behind the surface the click's line hit a decal may still start, in metres: a decal lies a few
 * millimetres off the wall it is painted on, and its box is only roughly that thin.
 */
export const DecalReach = 0.3;

/** A node the registry picks (a mesh or a decal) rather than an entity: hidden by its node, with no proxy of its own. */
export function isNodeKind(what: WorldKind | undefined): boolean {
  return what === "mesh" || what === "decal";
}

/**
 * The decal a click means: the nearest one along the line that starts no further than `DecalReach` behind the
 * first solid surface it hit (any, with none hit). Hits come nearest first, with `distance` along the line.
 */
export function decalUnderRay<T extends { distance?: number; holdsHit?: boolean; bounds?: { min: number[]; max: number[] } }>(
  hits: T[],
  wallAt: number | undefined,
  hitPoint?: V3,
): T | undefined {
  const reached = hits.filter((h) => h.distance !== undefined && (wallAt === undefined || h.distance <= wallAt + DecalReach));
  if (wallAt === undefined) return reached[0];
  // With a hit, the decal's box must hold the hit point: a road patch on the deck above, whose box the line crossed on
  // its way to a beam below, took the click (EDGEweb's runs of tests 44 and 45). REDnode's holdsHit has a tolerance
  // (it said yes 4 cm below the patch's box), so with the hit point the world box is checked here to DecalHold, and of
  // the boxes that hold it, the one it sits most centrally in wins. Without the point or a box, holdsHit decides.
  if (!hitPoint) return reached.find((h) => h.holdsHit !== false);
  let best: { h: T; off: number } | undefined;
  for (const h of reached) {
    if (!h.bounds) {
      if (h.holdsHit !== false && !best) best = { h, off: 1 };
      continue;
    }
    const off = boxOffCentre(h.bounds, hitPoint);
    if (off === undefined) continue;
    if (!best || off < best.off) best = { h, off };
  }
  return best?.h;
}

/** How far a decal's box may miss the click's hit point and still hold it, in metres. */
export const DecalHold = 0.02;

/**
 * Whether a world box holds a point to `DecalHold`, and if so how far off its middle the point is, as the largest share
 * of a half-extent over the three axes (0 at the middle, 1 at a face); undefined when it does not hold it.
 */
export function boxOffCentre(b: { min: number[]; max: number[] }, p: V3): number | undefined {
  let worst = 0;
  for (let i = 0; i < 3; i++) {
    if (p[i] < b.min[i] - DecalHold || p[i] > b.max[i] + DecalHold) return undefined;
    const half = Math.max((b.max[i] - b.min[i]) / 2, DecalHold);
    worst = Math.max(worst, Math.abs(p[i] - (b.min[i] + b.max[i]) / 2) / half);
  }
  return worst;
}

/** What each kind is called on the World tab. */
export const KindLabels: Record<WorldKind, string> = { door: "Doors", fakeDoor: "Painted-on doors", mesh: "Meshes", decal: "Decals" };

/** The kinds a new player starts with: the doors. A click on a wall would pick a mesh, so meshes start off. */
export const DefaultKinds: WorldKind[] = ["door", "fakeDoor"];

/** The id REDnode's world node registry gives a node: `0x<sector path hash>:<node data entry>`. */
export function registryId(n: Pick<WorldNodeRef, "sectorHash" | "entry">): string {
  return `${n.sectorHash}:${n.entry}`;
}

/** A 64-bit id as a decimal string, from decimal, `0x` hex or a number; null when it is none. */
export function idText(id: unknown): string | null {
  if (id === null || id === undefined || id === "") return null;
  try {
    const n = BigInt(id as string | number);
    return n === 0n ? null : n.toString();
  } catch {
    return null;
  }
}

/** Whether two 64-bit ids are the same, whatever form each is in. */
export function sameId(a: unknown, b: unknown): boolean {
  const x = idText(a);
  return x !== null && x === idText(b);
}

/**
 * What the panel warns about before a removal: a door a quest addresses (a `q001_`-like part in its
 * node's reference, as V's door had), or a node in one of the game's quest sectors.
 */
export function questWarnings(ref: string | undefined, sector: string | undefined): string[] {
  const out: string[] = [];
  if (ref && /(^|[\\/#{_])(q|sq|mq|ep1_|mws_)\d{2,3}_/i.test(ref)) out.push("A quest addresses this object (its reference names a quest): removing it may break that mission or open unfinished space.");
  if (sector && /\\quest_[0-9a-f]+\.streamingsector$/i.test(sector)) out.push("It is in one of the game's quest sectors, which quests switch on and off: removing it may change a mission.");
  return out;
}

type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/**
 * The closest approach between a ray (origin, unit direction) and a segment from `a` to `b`: how far
 * apart they come, and how far along the ray. For a click near a door: a door's place is its pivot at
 * the floor, so the segment runs up through it.
 */
export function rayToSegment(origin: V3, dir: V3, a: V3, b: V3): { gap: number; along: number } {
  const u = dir;
  const v = sub(b, a);
  const w = sub(origin, a);
  const uu = dot(u, u);
  const uv = dot(u, v);
  const vv = dot(v, v);
  const uw = dot(u, w);
  const vw = dot(v, w);
  const d = uu * vv - uv * uv;
  // The segment's point nearest the ray's line, kept on the segment; then the ray's point nearest that.
  const t = Math.max(0, Math.min(1, d > 1e-9 ? (uu * vw - uv * uw) / d : vv > 0 ? vw / vv : 0));
  const s = Math.max(0, dot(sub(add(a, scale(v, t)), origin), u) / uu);
  const p = add(origin, scale(u, s));
  const q = add(a, scale(v, t));
  return { gap: Math.hypot(...sub(p, q)), along: s };
}
function add(a: V3, b: V3): V3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function scale(a: V3, k: number): V3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

/** How tall a door is taken to be above its pivot, and how far from that line a click still picks it. */
export const DoorHeight = 2.2;
export const DoorReach = 0.8;

/**
 * Whether a point is inside a node's box (REDnode's registry), with a margin. The box is in the world when the node's
 * place is inside it (give or take a metre), else in the mesh's own space: then the point is taken there first.
 */
export function boxHolds(point: V3, box: { min: V3; max: V3 }, position: V3, orientation: [number, number, number, number] = [0, 0, 0, 1], scale: V3 = [1, 1, 1], margin = 0.05): boolean {
  const inside = (p: V3, m: number) => p.every((v, i) => v >= box.min[i] - m && v <= box.max[i] + m);
  if (inside(position, 1)) return inside(point, margin);
  // Into the mesh's space: moved back, turned back by the conjugate, unscaled.
  const [x, y, z, w] = [-orientation[0], -orientation[1], -orientation[2], orientation[3]];
  const v: V3 = [point[0] - position[0], point[1] - position[1], point[2] - position[2]];
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  const r: V3 = [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
  return inside([r[0] / (scale[0] || 1), r[1] / (scale[1] || 1), r[2] / (scale[2] || 1)], margin);
}

/**
 * The door a click means: the first the line reaches, among those whose line comes within `DoorReach`
 * of the ray and no further along than the first solid surface (plus a little: a door is in a wall's
 * opening). Two about as far along: the one nearer the line.
 */
export function doorUnderRay<T extends { position: V3 }>(origin: V3, dir: V3, doors: T[], wallAt: number | undefined): T | undefined {
  let best: { door: T; gap: number; along: number } | undefined;
  for (const door of doors) {
    const top: V3 = [door.position[0], door.position[1], door.position[2] + DoorHeight];
    const r = rayToSegment(origin, dir, door.position, top);
    if (r.gap > DoorReach || r.along <= 0) continue;
    if (wallAt !== undefined && r.along > wallAt + 0.75) continue;
    const better = !best || r.along < best.along - 0.5 || (Math.abs(r.along - best.along) <= 0.5 && r.gap < best.gap);
    if (better) best = { door, ...r };
  }
  return best?.door;
}

/** A new edit's id: its label's file name, made unique among the scene's edits. */
export function editId(label: string, edits: WorldEdit[], prefix = "remove"): string {
  const base =
    (label.match(/([a-z0-9_]+)\.(ent|mesh)\b/i)?.[1] ?? label)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "edit";
  const taken = new Set(edits.map((e) => e.id));
  let id = `${prefix}_${base}`;
  for (let n = 2; taken.has(id); n++) id = `${prefix}_${base}_${n}`;
  return id;
}

/** The scene's edit of this kind on this node, if any: a removal (the default) or a door's state (D2). */
export function editFor(edits: WorldEdit[], node: Pick<WorldNodeRef, "sectorHash" | "entry">, action: WorldEdit["action"] = "remove"): WorldEdit | undefined {
  return edits.find((e) => e.action === action && e.node.sectorHash.toLowerCase() === node.sectorHash.toLowerCase() && e.node.entry === node.entry);
}

/** What a door's state reads as on the Scene tab: `open, locked`. */
export function doorStateText(d: DoorState | undefined): string {
  if (!d) return "";
  return [d.open === undefined ? "" : d.open ? "open" : "closed", d.locked === undefined ? "" : d.locked ? "locked" : "unlocked"].filter(Boolean).join(", ");
}

/**
 * D2: a door's state after one of the panel's actions, from the state it was kept in (or had): open
 * and close set `open`, lock and unlock set `locked`.
 */
export function doorAfter(now: DoorState, act: "open" | "close" | "lock" | "unlock"): DoorState {
  if (act === "open" || act === "close") return { ...now, open: act === "open" };
  return { ...now, locked: act === "lock" };
}

/** The game's door actions that bring a door from `now` to `want`, in order: lock first, then open or close. */
export function doorActions(now: DoorState, want: DoorState): ("ActionToggleLock" | "ActionSetOpened" | "ActionSetClosed")[] {
  const out: ("ActionToggleLock" | "ActionSetOpened" | "ActionSetClosed")[] = [];
  if (want.locked !== undefined && now.locked !== undefined && want.locked !== now.locked) out.push("ActionToggleLock");
  if (want.open !== undefined && now.open !== undefined && want.open !== now.open) out.push(want.open ? "ActionSetOpened" : "ActionSetClosed");
  return out;
}

/** What changes between two lists of edits: the removals to hide (new) and to show again (gone). */
export function editsDiff(before: WorldEdit[], after: WorldEdit[]): { hide: WorldEdit[]; show: WorldEdit[] } {
  // A door's state is part of its key: a changed state is taken back and applied again.
  // R1: so are a removal's copies and parts, so an Undo of a copy joining a removal shows the part it hid.
  const key = (e: WorldEdit) =>
    `${e.action}|${registryId(e.node).toLowerCase()}|${e.action === "door" ? JSON.stringify(e.door ?? {}) : ""}${e.instances?.length ? `|i${e.instances.join(",")}` : ""}${e.parts?.length ? `|p${e.parts.map((p) => `${registryId(p.node).toLowerCase()}:${p.actors?.join(",") ?? ""}`).join(";")}` : ""}`;
  const was = new Set(before.map(key));
  const now = new Set(after.map(key));
  return { hide: after.filter((e) => !was.has(key(e))), show: before.filter((e) => !now.has(key(e))) };
}

/** Whether a scene file's edits are ones this version reads: removals and door states with a node to name. */
export function readableEdits(edits: unknown): WorldEdit[] {
  if (!Array.isArray(edits)) return [];
  return edits.filter(
    (e): e is WorldEdit =>
      !!e && typeof e === "object" && ((e as WorldEdit).action === "remove" || ((e as WorldEdit).action === "door" && typeof (e as WorldEdit).door === "object")) && typeof (e as WorldEdit).node?.sectorHash === "string" && Number.isInteger((e as WorldEdit).node?.entry),
  );
}

// ---- find again (R1, world-objects.md "A game patch renumbers entries") ----
// A removal names a node-data entry by its number, and a game patch renumbers a sector's entries (2.51 did:
// V's door went from 288 to 238). So before a removal is hidden or baked, the node at its number is checked
// against what the removal kept of it, and when it is something else, the removal's node is found again in
// its sector: by its global id where it has one, else by its class, file and place.

/** What a candidate node shows of itself: from REDnode's registry (live) or REDbridge's sector.nodes (the bake). */
export interface NodeLook {
  entry: number;
  node: number;
  kind: string;
  /** Its global node id, in any form `idText` reads. */
  id?: string | null;
  resource?: string | null;
  /** Its places: the entry's own, and each copy's for an instanced node. */
  places: V3[];
  /** Its world box, when known: an instanced node's place is one copy's, or none. */
  bounds?: { min: V3; max: V3 } | null;
}

/** How far, in metres, a node may be from where the removal saw it and still be the same node. */
export const FindNear = 0.1;

/** A depot path for comparing: backslashes, lower case; none when it is only a hash (a path the registry did not know). */
function pathKey(p: string | null | undefined): string | undefined {
  if (!p || !/[\\/]/.test(p)) return undefined;
  return p.replace(/\//g, "\\").toLowerCase();
}

/** Metres from the removal's place to the nearest of the node's places, or Infinity. */
function gapTo(e: Pick<WorldEdit, "fingerprint">, n: NodeLook): number {
  const at = e.fingerprint.position;
  let best = Infinity;
  for (const p of n.places) best = Math.min(best, Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]));
  return best;
}

/**
 * Whether a node is the one a removal names. Its class must match. A global id decides alone where the removal
 * kept one; else the file must match when both are known, and the node must be within `FindNear` of the removal's
 * place (an instanced node also when its box holds that place: which copy's place the removal kept is not known).
 */
export function looksLike(e: Pick<WorldEdit, "node" | "fingerprint">, n: NodeLook): boolean {
  if (n.kind !== e.node.type) return false;
  if (e.node.globalId) return sameId(n.id, e.node.globalId);
  const a = pathKey(e.fingerprint.resource);
  const b = pathKey(n.resource);
  if (a && b && a !== b) return false;
  if (gapTo(e, n) <= FindNear) return true;
  const at = e.fingerprint.position;
  return /Instanced/.test(n.kind) && !!n.bounds && at.every((v, i) => v >= n.bounds!.min[i] - FindNear && v <= n.bounds!.max[i] + FindNear);
}

/** The removal's node among a sector's nodes: by its global id, else the nearest that looks like it. */
export function findAgain(e: Pick<WorldEdit, "node" | "fingerprint">, nodes: NodeLook[]): NodeLook | undefined {
  const same = nodes.filter((n) => looksLike(e, n));
  if (same.length <= 1 || e.node.globalId) return same[0];
  return same.reduce((x, y) => (gapTo(e, y) < gapTo(e, x) ? y : x));
}

/** What the removal's place in a sector says: still at its number, at another one now, or not found. */
export type FoundAgain = { at: "same" } | { at: "moved"; entry: number; node: number } | { at: "lost" };

/** Checks a removal against its sector's nodes (all of them, or those near its place): see `looksLike`. */
export function placeAgain(e: Pick<WorldEdit, "node" | "fingerprint">, nodes: NodeLook[]): FoundAgain {
  const there = nodes.find((n) => n.entry === e.node.entry);
  if (there && looksLike(e, there)) return { at: "same" };
  const found = findAgain(e, nodes);
  return found ? { at: "moved", entry: found.entry, node: found.node } : { at: "lost" };
}

// ---- what Remove does (R1) ----
// The owner's rule for R1 (recommendation 5): nothing removed silently half-way. Whatever a removal takes beyond
// what was clicked, or cannot take, the panel says before Remove, and the Bake tab says again. From R0's half
// outside the game: an instanced entry places several copies (all go with it); a cooked static mesh entry places
// one; far views are merged meshes of many objects (worldCookedGenericProxyMeshNode and kin), not per object.

/** Far views: what the panel and the Bake tab say for a removed mesh. */
export const FarText = "From far off the game may still draw it: far views are merged meshes of many objects, and a removal cannot change them.";

/** What Remove does to a picked node of the game's, beyond taking it away: the panel's lines. `copies` from its sector's record. */
export function removeNotes(kind: string, copies: number | undefined): string[] {
  const out: string[] = [];
  if (/Instanced/.test(kind)) {
    if (copies && copies > 1) out.push(`Its entry places ${copies} copies of this mesh as one: Remove takes all ${copies}, or pick one copy below (that one goes only in a bake).`);
    else if (copies === undefined) out.push("Its entry may place several copies of this mesh as one: Remove takes them all.");
  } else if (/Foliage/.test(kind)) out.push("It holds many plants as one: Remove takes them all.");
  if (/Mesh/.test(kind) && !/Proxy|Occluder|Collision/.test(kind)) out.push(FarText);
  return out;
}

/** What a removal not found says, on the Scene tab and in the log. */
export const LostText = "not found after a game update: its sector changed and nothing in it looks like it any more, so it is not removed. Remove it again from where it is now, then Restore this one.";

/** How many of a scene's edits remove something, and how many keep a door's state. */
export function editCounts(edits: WorldEdit[]): { removals: number; doors: number } {
  return { removals: edits.filter((e) => e.action === "remove").length, doors: edits.filter((e) => e.action === "door").length };
}
