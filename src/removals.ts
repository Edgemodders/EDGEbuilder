// The `removals` command (#15, for REDcode's sector view) and the rules Remove follows, without REDnode: what a
// node kind allows, a removal made from a sector's record (as Selected Node makes one), and adding, joining and
// dropping removals in a scene's world edits. The mod and the command line share it, so they cannot drift apart.
// docs/world-objects.md, "Remove anything (R0, R1)"; https://github.com/Edgemodders/EDGEbuilder/issues/15.

import * as fs from "node:fs";
import * as path from "node:path";
import type { PartOffer, WorldEdit, WorldEditPart, WorldNodeRef } from "./protocol";
import { placeOf, placesEntity, sectorHash, shortKind } from "./sectors";
import { DecalNodeKinds, FarText, MeshNodeKinds, editFor, editId, gatherParts, removeNotes, type RecordItem } from "./worldedits";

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

/** What a removal of `item` (or one of its copies) takes along, offered ticked: Selected Node's list. */
export function partsFor(item: SectorRecordItem, items: SectorRecordItem[], sector: string, hash: string, copy?: number): PartOffer[] {
  // An instanced entry's own place is the sector's origin: with all its copies taken, gather around each copy.
  const copies = item.instances && item.instances.length > 1 ? item.instances.map((c, i) => ({ position: c.position, box: item.instanceBounds?.[i] })) : [];
  const around = copy !== undefined ? [copies[copy]].filter(Boolean) : copies.length ? copies : [{ position: item.transform?.position, box: item.bounds }];
  const merged = new Map<number, ReturnType<typeof gatherParts>[number]>();
  for (const a of around) {
    if (!a.box || !a.position) continue;
    for (const g of gatherParts({ index: item.index, position: a.position, box: a.box }, items)) {
      const had = merged.get(g.index);
      if (had?.kind === "actors" && g.kind === "actors") had.actors = [...new Set([...had.actors, ...g.actors])].sort((x, y) => x - y);
      else if (!had) merged.set(g.index, g);
    }
  }
  return [...merged.values()].map((g) => {
    const of = items.find((i) => i.index === g.index);
    const node: WorldNodeRef = { sector, sectorHash: hash, entry: g.index, node: of?.node ?? -1, type: g.nodeKind };
    if (g.kind === "actors") return { node, label: `collision, ${g.actors.length} piece${g.actors.length === 1 ? "" : "s"}`, fingerprint: { position: g.position }, actors: g.actors, why: "its collision", on: true };
    return { node, label: `${shortKind(g.nodeKind)} ${g.resource ? path.win32.basename(g.resource) : `#${g.index}`}`, fingerprint: { resource: g.resource, position: g.position }, why: g.why, on: true };
  });
}

/** A part as a world edit keeps it. */
export const keptPart = ({ node, label, fingerprint, actors }: WorldEditPart): WorldEditPart => ({ node, label, fingerprint, ...(actors?.length ? { actors } : {}) });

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
  }
  into.parts = kept.length ? kept : undefined;
  return added;
}

/** A removal of a sector's entry, as Selected Node makes one after a pick from the Sector drawer. */
export function removalOf(item: SectorRecordItem, items: SectorRecordItem[], sector: string, edits: WorldEdit[], opts: { copy?: number; alone?: boolean } = {}): WorldEdit {
  const hash = sectorHash(sector);
  const label = `${shortKind(item.kind)} ${item.resource ? path.win32.basename(item.resource) : `#${item.index}`}`;
  const copies = item.instances?.length ?? 1;
  const position: V3 = opts.copy !== undefined && item.instances?.[opts.copy] ? item.instances[opts.copy].position : (placeOf({ transform: { position: item.transform?.position ?? [0, 0, 0], rotation: [], scale: [] }, instances: item.instances }) as V3);
  const parts = opts.alone ? [] : partsFor(item, items, sector, hash, opts.copy).map(keptPart);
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
  opts: { copy?: number; alone?: boolean } = {},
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
