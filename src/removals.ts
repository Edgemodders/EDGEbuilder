// The `removals` command (#15, for REDcode's sector view) and the rules Remove follows, without REDnode: what a
// node kind allows, a removal made from a sector's record (as Selected Node makes one), and adding, joining and
// dropping removals in a scene's world edits. The mod and the command line share it, so they cannot drift apart.
// docs/world-objects.md, "Remove anything (R0, R1)"; https://github.com/Edgemodders/EDGEbuilder/issues/15.

import * as fs from "node:fs";
import * as path from "node:path";
import type { PartOffer, WorldEdit, WorldEditPart, WorldNodeRef } from "./protocol";
import { placeOf, placesEntity, sectorHash, shortKind } from "./sectors";
import { CollisionNodeKinds, DecalNodeKinds, FarText, MeshNodeKinds, editFor, editId, gatherParts, removeNotes, type RecordItem } from "./worldedits";

type V3 = [number, number, number];

/** A sector record's entry, as REDbridge's `sector.nodes` with `bounds` gives it. */
export interface SectorRecordItem extends RecordItem {
  node?: number;
  ref?: string | null;
  hash?: string | null;
  appearance?: string | null;
  instances?: { position: V3 }[] | null;
  instanceBounds?: { min: V3; max: V3 }[] | null;
}

/** What Remove does with a node kind: taken or not (and why not), and whether far views still draw it after. */
export interface KindRule {
  kind: string;
  remove: boolean;
  why?: string;
  far: "gone" | "stays";
}

/** Entity nodes the picker knows: their stand-in meshes go with them (REDbridge finds those at the bake). */
export const EntityNodeKinds = ["worldEntityNode", "worldDeviceNode"];

const Refused: Record<string, string> = {
  worldEntityProxyMeshNode: "A stand-in mesh: it goes with the entity it stands in for. Remove that entity.",
  worldCookedCollisionNode: "Collision kept apart for many objects: its pieces go with the object they lie in. Remove that object.",
  worldCollisionNode: "Collision kept apart for many objects: its pieces go with the object they lie in. Remove that object.",
};

const farOf = (kind: string): "gone" | "stays" => (removeNotes(kind, 1).includes(FarText) ? "stays" : "gone");

/** The rule for one node kind: the picker's kinds are taken, stand-ins and collision are refused, any other kind is not yet. */
export function ruleFor(kind: string): KindRule {
  if (Refused[kind]) return { kind, remove: false, why: Refused[kind], far: "gone" };
  if (MeshNodeKinds.includes(kind) || DecalNodeKinds.includes(kind) || EntityNodeKinds.includes(kind) || placesEntity(kind)) return { kind, remove: true, far: farOf(kind) };
  return { kind, remove: false, why: "EDGEbuilder's Remove does not take this kind yet: it takes meshes, decals, destruction nodes and entities.", far: "gone" };
}

/** One row per node kind R1 knows: what `removals list` gives, from the same rules the panel follows. */
export function removeRules(): KindRule[] {
  return [...MeshNodeKinds, ...DecalNodeKinds, ...EntityNodeKinds, ...Object.keys(Refused)].map(ruleFor);
}

/** The boxes a removal of `item` covers: one copy's, each copy's of an instanced entry (whose own place is the sector's origin), or its own. */
export function boxesOf(item: SectorRecordItem, copy?: number): { position: V3; box: { min: V3; max: V3 } }[] {
  const copies = item.instances && item.instances.length > 1 ? item.instances.map((c, i) => ({ position: c.position, box: item.instanceBounds?.[i] })) : [];
  const around = copy !== undefined ? [copies[copy]].filter(Boolean) : copies.length ? copies : [{ position: item.transform?.position, box: item.bounds }];
  return around.filter((a): a is { position: V3; box: { min: V3; max: V3 } } => !!a.box && !!a.position);
}

const pieces = (n: number) => `collision, ${n} piece${n === 1 ? "" : "s"}`;

/** A gathered entry or set of actors as Selected Node offers it, ticked. */
function offerOf(g: ReturnType<typeof gatherParts>[number], items: SectorRecordItem[], sector: string, hash: string, elsewhere = false): PartOffer {
  const of = items.find((i) => i.index === g.index);
  const node: WorldNodeRef = { sector, sectorHash: hash, entry: g.index, node: of?.node ?? -1, type: g.nodeKind };
  const level = elsewhere ? `, level ${/_(\d+)\.streamingsector$/i.exec(sector)?.[1] ?? "?"}` : "";
  if (g.kind === "actors") return { node, label: `${pieces(g.actors.length)}${level}`, fingerprint: { position: g.position }, actors: g.actors, why: elsewhere ? "its collision, kept in another sector" : "its collision", on: true };
  const copies = g.instances?.length ? `, cop${g.instances.length === 1 ? "y" : "ies"} ${g.instances.map((i) => i + 1).join(", ")}` : "";
  return { node, label: `${shortKind(g.nodeKind)} ${g.resource ? path.win32.basename(g.resource) : `#${g.index}`}${copies}`, fingerprint: { resource: g.resource, position: g.position }, why: g.why, on: true, ...(g.instances?.length ? { instances: g.instances } : {}) };
}

/** Merges gathered parts by entry: a collision entry's actors and an instanced entry's copies joined. */
function mergeGathered(lists: ReturnType<typeof gatherParts>[]): ReturnType<typeof gatherParts> {
  const merged = new Map<number, ReturnType<typeof gatherParts>[number]>();
  for (const g of lists.flat()) {
    const had = merged.get(g.index);
    if (had?.kind === "actors" && g.kind === "actors") had.actors = [...new Set([...had.actors, ...g.actors])].sort((x, y) => x - y);
    else if (had?.kind === "entry" && g.kind === "entry") {
      // One copy here, another there: both; the whole entry once any list takes it whole.
      if (!had.instances?.length || !g.instances?.length) had.instances = undefined;
      else had.instances = [...new Set([...had.instances, ...g.instances])].sort((x, y) => x - y);
    } else if (!had) merged.set(g.index, { ...g, ...(g.kind === "entry" && g.instances ? { instances: [...g.instances] } : {}) } as typeof g);
  }
  return [...merged.values()];
}

/** What a removal of `item` (or one of its copies) takes along in its own sector, offered ticked: Selected Node's list. */
export function partsFor(item: SectorRecordItem, items: SectorRecordItem[], sector: string, hash: string, copy?: number): PartOffer[] {
  return mergeGathered(boxesOf(item, copy).map((a) => gatherParts({ index: item.index, position: a.position, box: a.box }, items))).map((g) => offerOf(g, items, sector, hash));
}

/**
 * The collision pieces another sector keeps for the boxes (R1, 2026-12-31: the crate's collision at levels 1 and 2,
 * found when V still stopped there after the bake). Only collision: meshes belong to the picked sector.
 */
export function collisionPartsIn(boxes: { position: V3; box: { min: V3; max: V3 } }[], items: SectorRecordItem[], sector: string): PartOffer[] {
  const collision = items.filter((i) => CollisionNodeKinds.includes(i.kind) && i.actors?.length);
  if (!collision.length) return [];
  const hash = sectorHash(sector);
  return mergeGathered(boxes.map((a) => gatherParts({ index: -1, position: a.position, box: a.box }, collision))).map((g) => offerOf(g, items, sector, hash, true));
}

/** One box holding them all: which sectors to look in. */
export function boxAround(boxes: { box: { min: V3; max: V3 } }[]): { min: V3; max: V3 } | undefined {
  if (!boxes.length) return undefined;
  const min = [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.box.min[i]))) as V3;
  const max = [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.box.max[i]))) as V3;
  return { min, max };
}

/** A part as a world edit keeps it. */
export const keptPart = ({ node, label, fingerprint, actors, instances }: WorldEditPart): WorldEditPart => ({ node, label, fingerprint, ...(actors?.length ? { actors } : {}), ...(instances?.length ? { instances } : {}) });

/** Adds a removal's parts to another's: new entries joined, a collision entry's actors merged. Returns the parts newly added. */
export function mergeParts(into: WorldEdit, parts: WorldEditPart[]): WorldEditPart[] {
  const added: WorldEditPart[] = [];
  const kept = into.parts ?? [];
  for (const x of parts) {
    const had = kept.find((y) => y.node.entry === x.node.entry && y.node.sector.toLowerCase() === x.node.sector.toLowerCase());
    if (!had) {
      kept.push(keptPart(x));
      added.push(x);
    } else if (had.actors && x.actors) had.actors = [...new Set([...had.actors, ...x.actors])].sort((a, b) => a - b);
    else if (had.instances?.length) {
      // Some copies of it already: more of them, or all when this one takes it whole.
      if (!x.instances?.length) had.instances = undefined;
      else had.instances = [...new Set([...had.instances, ...x.instances])].sort((a, b) => a - b);
    }
  }
  into.parts = kept.length ? kept : undefined;
  return added;
}

/** A removal of a sector's entry, as Selected Node makes one after a pick from the Sector drawer. */
export function removalOf(
  item: SectorRecordItem,
  items: SectorRecordItem[],
  sector: string,
  edits: WorldEdit[],
  opts: { copy?: number; alone?: boolean; others?: { sector: string; items: SectorRecordItem[] }[] } = {},
): WorldEdit {
  const hash = sectorHash(sector);
  const label = `${shortKind(item.kind)} ${item.resource ? path.win32.basename(item.resource) : `#${item.index}`}`;
  const copies = item.instances?.length ?? 1;
  const position: V3 = opts.copy !== undefined && item.instances?.[opts.copy] ? item.instances[opts.copy].position : (placeOf({ transform: { position: item.transform?.position ?? [0, 0, 0], rotation: [], scale: [] }, instances: item.instances }) as V3);
  // Its own sector's parts, then the collision pieces other sectors keep for it (`others`, from collisionSectors).
  const boxes = boxesOf(item, opts.copy);
  const parts = opts.alone ? [] : [...partsFor(item, items, sector, hash, opts.copy), ...(opts.others ?? []).flatMap((o) => collisionPartsIn(boxes, o.items, o.sector))].map(keptPart);
  return {
    id: editId(label, edits),
    action: "remove",
    what: DecalNodeKinds.includes(item.kind) ? "decal" : "mesh",
    label,
    node: { sector, sectorHash: hash, entry: item.index, node: item.node ?? -1, type: item.kind, ...(item.hash ? { globalId: item.hash } : {}) },
    fingerprint: { ...(item.resource ? { resource: item.resource } : {}), ...(item.appearance ? { appearance: item.appearance } : {}), position },
    ...(item.ref ? { ref: item.ref } : {}),
    ...(copies > 1 ? { copies } : {}),
    ...(opts.copy !== undefined ? { instances: [opts.copy] } : {}),
    ...(parts.length ? { parts } : {}),
  };
}

/** What `removals add` and `drop` did, one row per removal touched. */
export interface RemovalDone {
  did: "added" | "joined" | "all copies" | "dropped" | "copy dropped";
  id: string;
  sector: string;
  entry: number;
  copy?: number;
  parts?: number;
}

/** Why `removals add` or `drop` did not, by a code a program can read. */
export interface RemovalRefused {
  sector: string;
  entry: number;
  copy?: number;
  code: string;
  why: string;
}

/** Adds a removal of `item` (one copy with `copy`) to `edits`, by R1's rules. Changes `edits` in place. */
export function addRemoval(
  edits: WorldEdit[],
  item: SectorRecordItem,
  items: SectorRecordItem[],
  sector: string,
  opts: { copy?: number; alone?: boolean; others?: { sector: string; items: SectorRecordItem[] }[] } = {},
): { done: RemovalDone[]; refused: RemovalRefused[] } {
  const at = { sector, entry: item.index, ...(opts.copy !== undefined ? { copy: opts.copy } : {}) };
  const refuse = (code: string, why: string) => ({ done: [], refused: [{ ...at, code, why }] });
  const rule = ruleFor(item.kind);
  if (!rule.remove) return refuse("kind-refused", rule.why!);
  const copies = item.instances?.length ?? 1;
  if (opts.copy !== undefined && copies < 2) return refuse("not-instanced", "This entry places one object: there is no copy to choose. Leave --copy out.");
  if (opts.copy !== undefined && (opts.copy < 0 || opts.copy >= copies)) return refuse("no-such-copy", `This entry places ${copies} copies, numbered 0 to ${copies - 1}.`);
  const hash = sectorHash(sector);
  const already = editFor(edits, { sectorHash: hash, entry: item.index });
  if (!already) {
    const edit = removalOf(item, items, sector, edits, opts);
    edits.push(edit);
    return { done: [{ did: "added", id: edit.id, ...at, ...(edit.parts?.length ? { parts: edit.parts.length } : {}) }], refused: [] };
  }
  // Removed whole already: nothing to do.
  if (!already.instances?.length) return { done: [], refused: [] };
  const fresh = removalOf(item, items, sector, edits, opts);
  if (opts.copy === undefined) {
    // Some copies removed, now all of them.
    already.instances = undefined;
    const added = mergeParts(already, fresh.parts ?? []);
    return { done: [{ did: "all copies", id: already.id, ...at, ...(added.length ? { parts: added.length } : {}) }], refused: [] };
  }
  if (already.instances.includes(opts.copy)) return { done: [], refused: [] };
  already.instances = [...already.instances, opts.copy].sort((a, b) => a - b);
  const added = mergeParts(already, fresh.parts ?? []);
  // Every copy taken: the whole entry (REDbridge says as much when it bakes all of an entry's copies one by one).
  const all = already.instances.length >= copies;
  if (all) already.instances = undefined;
  return { done: [{ did: all ? "all copies" : "joined", id: already.id, ...at, ...(added.length ? { parts: added.length } : {}) }], refused: [] };
}

/** Drops the removal of a sector's entry (one copy with `copy`) from `edits`. Changes `edits` in place. */
export function dropRemoval(edits: WorldEdit[], sector: string, entry: number, copy?: number): { done: RemovalDone[]; refused: RemovalRefused[] } {
  const at = { sector, entry, ...(copy !== undefined ? { copy } : {}) };
  const edit = editFor(edits, { sectorHash: sectorHash(sector), entry });
  if (!edit) return { done: [], refused: [] };
  const drop = () => edits.splice(edits.indexOf(edit), 1);
  if (copy === undefined) {
    drop();
    return { done: [{ did: "dropped", id: edit.id, ...at }], refused: [] };
  }
  if (!edit.instances?.length) {
    // Removed whole: keep the other copies removed, when the count is known.
    if (!edit.copies || edit.copies < 2) return { done: [], refused: [{ ...at, code: "whole-entry", why: "This removal takes the whole entry, and how many copies it has is not known: drop the whole removal." }] };
    if (copy < 0 || copy >= edit.copies) return { done: [], refused: [{ ...at, code: "no-such-copy", why: `This entry places ${edit.copies} copies, numbered 0 to ${edit.copies - 1}.` }] };
    edit.instances = Array.from({ length: edit.copies }, (_, i) => i).filter((i) => i !== copy);
    return { done: [{ did: "copy dropped", id: edit.id, ...at }], refused: [] };
  }
  if (!edit.instances.includes(copy)) return { done: [], refused: [] };
  edit.instances = edit.instances.filter((i) => i !== copy);
  if (!edit.instances.length) {
    drop();
    return { done: [{ did: "dropped", id: edit.id, ...at }], refused: [] };
  }
  return { done: [{ did: "copy dropped", id: edit.id, ...at }], refused: [] };
}

/** One removal as `removals list` gives it. */
export interface RemovalRow {
  id: string;
  label: string;
  sector: string;
  sectorHash: string;
  entry: number;
  kind: string;
  copies?: number;
  /** Only these copies; absent: all. */
  instances?: number[];
  parts: { sector: string; entry: number; kind: string; actors?: number[] }[];
  far: "gone" | "stays";
}

/** A scene's removals, all or in one sector (by its path, or its hash for one REDbridge did not name). */
export function listRemovals(edits: WorldEdit[], sector?: string): RemovalRow[] {
  const hash = sector ? sectorHash(sector) : undefined;
  return edits
    .filter((e) => e.action === "remove" && (!sector || e.node.sector.toLowerCase() === sector.toLowerCase() || e.node.sectorHash.toLowerCase() === hash))
    .map((e) => ({
      id: e.id,
      label: e.label,
      sector: e.node.sector,
      sectorHash: e.node.sectorHash,
      entry: e.node.entry,
      kind: e.node.type,
      ...(e.copies ? { copies: e.copies } : {}),
      ...(e.instances?.length ? { instances: e.instances } : {}),
      parts: (e.parts ?? []).map((p) => ({ sector: p.node.sector, entry: p.node.entry, kind: p.node.type, ...(p.actors?.length ? { actors: p.actors } : {}) })),
      far: ruleFor(e.node.type).far,
    }));
}

/** The sectors a scene removes from that the project has a file of its own for: ArchiveXL refuses those removals (the entry count changes). */
export function replacedSectors(project: { archive: string }, edits: WorldEdit[]): string[] {
  const sectors = [...new Set(edits.filter((e) => e.action === "remove" && e.node.sector).map((e) => e.node.sector))];
  return sectors.filter((p) => fs.existsSync(path.join(project.archive, ...p.split(/[\\/]/))));
}
