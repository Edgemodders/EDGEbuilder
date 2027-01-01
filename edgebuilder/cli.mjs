// Built from src/ by build.mjs; edit the TypeScript, not this file.

// src/cli.ts
import * as fs4 from "node:fs";
import * as path4 from "node:path";

// src/bake.ts
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

// src/math.ts
var add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
var mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function qMul(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
}
function qNorm(q) {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
function qRotate(q, v) {
  const u = [q[0], q[1], q[2]];
  const t = mul(cross(u, v), 2);
  return add(add(v, mul(t, q[3])), cross(u, t));
}

// src/paths.ts
function pathInWorld(path5, t) {
  const rot = t.rotation;
  const s = t.scale;
  return {
    closed: path5.closed,
    points: path5.points.map((p) => ({
      position: add(t.position, qRotate(rot, [p.position[0] * s[0], p.position[1] * s[1], p.position[2] * s[2]])),
      ...p.join ? { join: p.join } : {},
      ...p.facing ? { facing: qNorm(qMul(rot, p.facing)) } : {}
    }))
  };
}

// src/arrange.ts
function boxOf(objects) {
  let min;
  let max;
  for (const o of objects) {
    if (o.kind === "path" && o.path?.points.length) {
      for (const pt of pathInWorld(o.path, o.transform).points) {
        const p = pt.position;
        min = min ? [Math.min(min[0], p[0]), Math.min(min[1], p[1]), Math.min(min[2], p[2])] : [...p];
        max = max ? [Math.max(max[0], p[0]), Math.max(max[1], p[1]), Math.max(max[2], p[2])] : [...p];
      }
      continue;
    }
    const b = o.bounds ?? { min: [-0.5, -0.5, 0], max: [0.5, 0.5, 1] };
    const t = o.transform;
    for (let i = 0; i < 8; i++) {
      const local = [(i & 1 ? b.max[0] : b.min[0]) * t.scale[0], (i & 2 ? b.max[1] : b.min[1]) * t.scale[1], (i & 4 ? b.max[2] : b.min[2]) * t.scale[2]];
      const p = add(t.position, qRotate(t.rotation, local));
      min = min ? [Math.min(min[0], p[0]), Math.min(min[1], p[1]), Math.min(min[2], p[2])] : p;
      max = max ? [Math.max(max[0], p[0]), Math.max(max[1], p[1]), Math.max(max[2], p[2])] : p;
    }
  }
  return min && max ? { min, max } : void 0;
}
function collisionKey(resource) {
  return (resource ?? "").replace(/\//g, "\\").toLowerCase();
}

// src/scenes.ts
function slugOf(name) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/^_+|_+$/g, "") || "scene";
}
function refOf(sceneName, o) {
  return o.ref ?? `edgebuilder/${slugOf(sceneName)}/${o.id}`;
}

// src/worldedits.ts
var MeshNodeKinds = [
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
  "worldPhysicalDestructionNode"
];
var CollisionNodeKinds = ["worldCookedCollisionNode", "worldCollisionNode"];
var PartReach = 0.05;
var StandArea = 9;
function gatherParts(picked, items) {
  const out = [];
  const b = picked.box;
  const touches = (o) => [0, 1, 2].every((i) => o.min[i] <= b.max[i] + PartReach && o.max[i] >= b.min[i] - PartReach);
  for (const it of items) {
    if (it.index === picked.index) continue;
    if (MeshNodeKinds.includes(it.kind) && it.transform && it.bounds) {
      const p = it.transform.position;
      if (Math.abs(p[0] - picked.position[0]) > PartReach || Math.abs(p[1] - picked.position[1]) > PartReach) continue;
      if (!touches(it.bounds)) continue;
      const inside = [0, 1, 2].every((i) => it.bounds.min[i] >= b.min[i] - PartReach && it.bounds.max[i] <= b.max[i] + PartReach);
      out.push({ kind: "entry", index: it.index, nodeKind: it.kind, resource: it.resource ?? void 0, position: p, why: it.bounds.min[2] >= b.max[2] - PartReach ? "on it" : inside ? "in it" : "same place" });
    } else if (CollisionNodeKinds.includes(it.kind) && it.actors?.length) {
      const actors = it.actors.map((a, i) => ({ a, i })).filter(({ a }) => a.position[0] >= b.min[0] - PartReach && a.position[0] <= b.max[0] + PartReach && a.position[1] >= b.min[1] - PartReach && a.position[1] <= b.max[1] + PartReach && a.position[2] >= b.min[2] - 0.3 && a.position[2] <= b.max[2] + PartReach).map(({ i }) => i);
      if (actors.length) out.push({ kind: "actors", index: it.index, nodeKind: it.kind, position: it.transform?.position ?? [0, 0, 0], actors });
    }
  }
  const area = (o) => (o.max[0] - o.min[0]) * (o.max[1] - o.min[1]);
  const taken = /* @__PURE__ */ new Set([picked.index, ...out.map((g) => g.index)]);
  let bases = area(b) > StandArea ? [] : [b, ...out.flatMap((g) => g.kind === "entry" ? [items.find((i) => i.index === g.index)?.bounds].filter((x) => !!x) : [])];
  for (let layer = 0; layer < 2 && bases.length; layer++) {
    const next = [];
    const standsOn = (o) => {
      const mid = [(o.min[0] + o.max[0]) / 2, (o.min[1] + o.max[1]) / 2];
      return bases.some((base) => Math.abs(o.min[2] - base.max[2]) <= PartReach && mid[0] >= base.min[0] && mid[0] <= base.max[0] && mid[1] >= base.min[1] && mid[1] <= base.max[1] && area(o) <= area(base) + 0.01);
    };
    for (const it of items) {
      if (taken.has(it.index) || !MeshNodeKinds.includes(it.kind) || !it.transform || !it.bounds) continue;
      const copies = it.instanceBounds && it.instanceBounds.length > 1 ? it.instanceBounds : void 0;
      const on = copies ? copies.map((o, i) => standsOn(o) ? i : -1).filter((i) => i >= 0) : standsOn(it.bounds) ? [0] : [];
      if (!on.length) continue;
      taken.add(it.index);
      next.push(...copies ? on.map((i) => copies[i]) : [it.bounds]);
      const some = copies && on.length < copies.length ? on : void 0;
      const position = some && it.instances?.[some[0]] ? it.instances[some[0]].position : it.transform.position;
      out.push({ kind: "entry", index: it.index, nodeKind: it.kind, resource: it.resource ?? void 0, position, why: "stands on it", ...some ? { instances: some } : {} });
    }
    bases = next;
  }
  return out;
}
function collisionSectors(picked, box) {
  const m = /^(.*\\)exterior_-?\d+_-?\d+_-?\d+_\d+\.streamingsector$/i.exec(picked);
  if (!m) return [];
  const out = /* @__PURE__ */ new Set();
  for (let level = 0; level <= 6; level++) {
    const c = 64 * 2 ** level;
    const lo = box.min.map((v) => Math.floor(v / c));
    const hi = box.max.map((v) => Math.floor(v / c));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) out.add(`${m[1]}exterior_${x}_${y}_${z}_${level}.streamingsector`);
  }
  out.forEach((s) => s.toLowerCase() === picked.toLowerCase() && out.delete(s));
  return [...out].slice(0, 32);
}
var DecalNodeKinds = ["worldCookedStaticDecalNode", "worldStaticDecalNode"];
function editId(label, edits, prefix = "remove") {
  const base = (label.match(/([a-z0-9_]+)\.(ent|mesh)\b/i)?.[1] ?? label).toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "edit";
  const taken = new Set(edits.map((e) => e.id));
  let id = `${prefix}_${base}`;
  for (let n = 2; taken.has(id); n++) id = `${prefix}_${base}_${n}`;
  return id;
}
function editFor(edits, node, action = "remove") {
  return edits.find((e) => e.action === action && e.node.sectorHash.toLowerCase() === node.sectorHash.toLowerCase() && e.node.entry === node.entry);
}
function readableEdits(edits) {
  if (!Array.isArray(edits)) return [];
  return edits.filter(
    (e) => !!e && typeof e === "object" && (e.action === "remove" || e.action === "door" && typeof e.door === "object") && typeof e.node?.sectorHash === "string" && Number.isInteger(e.node?.entry)
  );
}
var FarText = "From far off the game may still draw it: far views are merged meshes of many objects, and a removal cannot change them.";
function removeNotes(kind, copies) {
  const out = [];
  if (/Instanced/.test(kind)) {
    if (copies && copies > 1) out.push(`Its entry places ${copies} copies of this mesh as one: Remove takes all ${copies}, or pick one copy below (that one goes only in a bake).`);
    else if (copies === void 0) out.push("Its entry may place several copies of this mesh as one: Remove takes them all.");
  } else if (/Foliage/.test(kind)) out.push("It holds many plants as one: Remove takes them all.");
  if (/Mesh/.test(kind) && !/Proxy|Occluder|Collision/.test(kind)) out.push(FarText);
  return out;
}

// src/bake.ts
var Bakeable = /* @__PURE__ */ new Set(["mesh", "entity", "light"]);
function bakeInput(name, game, groups, objects) {
  const kept = objects.filter((o) => Bakeable.has(o.kind));
  return {
    scene: {
      format: 1,
      name,
      ...game ? { game } : {},
      groups,
      // A writer's own `meta` (G1) is never baked.
      objects: kept.map(({ entityId: _entityId, meta: _meta, ...o }) => o)
    },
    skipped: objects.filter((o) => !Bakeable.has(o.kind)).map((o) => ({ id: o.id, kind: o.kind }))
  };
}
function solidForBake(objects, noCollision) {
  return objects.map((o) => {
    if (!o.solid || !noCollision.has(collisionKey(o.resource))) return o;
    const { solid: _solid, ...rest } = o;
    return rest;
  });
}
function bakeRemovals(edits = []) {
  const named = edits.filter((e) => e.action === "remove" && e.node.sector);
  const removalsAsked = edits.filter((e) => e.action === "remove");
  const removals = [];
  for (const e of named) {
    removals.push({ sector: e.node.sector, index: e.node.entry, kind: e.node.type, ...e.node.globalId ? { hash: e.node.globalId } : {}, ...e.instances?.length ? { instances: [...e.instances] } : {} });
    for (const p of e.parts ?? []) {
      if (!p.node.sector) continue;
      removals.push({ sector: p.node.sector, index: p.node.entry, kind: p.node.type, ...p.node.globalId ? { hash: p.node.globalId } : {}, ...p.actors?.length ? { actors: [...p.actors] } : {}, ...p.instances?.length ? { instances: [...p.instances] } : {} });
    }
  }
  return { removals, unnamed: removalsAsked.filter((e) => !named.includes(e)) };
}
function needsPartRemovals(removals) {
  return removals.some((r) => !!r.instances?.length || !!r.actors?.length);
}
function bakeHash(objects, edits = []) {
  const parts = objects.filter((o) => Bakeable.has(o.kind)).map((o) => [o.id, o.kind, o.resource ?? "", o.appearance ?? "", o.transform, o.streaming ?? null, o.ref ?? "", o.props ?? null, ...o.kind === "mesh" && o.solid ? ["solid"] : []]);
  const removals = edits.filter((e) => e.action === "remove").map((e) => [e.action, e.node.sector.toLowerCase(), e.node.entry, e.node.type, ...e.instances?.length ? [{ i: e.instances }] : [], ...e.parts?.length ? [{ p: e.parts.map((p) => [p.node.sector.toLowerCase(), p.node.entry, p.actors ?? null, ...p.instances?.length ? [p.instances] : []]) }] : []]);
  return createHash("sha256").update(JSON.stringify(removals.length ? [parts, removals] : parts)).digest("hex").slice(0, 16);
}
function settleXl(xlFile, slug, blockPath) {
  const text = fs.readFileSync(xlFile, "utf8");
  if (/^streaming:/m.test(text)) return xlFile;
  const file = path.join(path.dirname(xlFile), `${slug}.archive.xl`);
  fs.writeFileSync(file, `# Written by EDGEbuilder: adds the baked sector to the world.
streaming:
  blocks:
    - ${blockPath}
`);
  if (path.resolve(file) !== path.resolve(xlFile)) fs.rmSync(xlFile, { force: true });
  return file;
}
var recordFile = (project, slug) => path.join(project.raw, "edgebuilder", `${slug}.bake.json`);
function writeRecord(project, record) {
  const file = recordFile(project, record.slug);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(record, null, 2));
}
function bakeFilesOf(slug) {
  return [
    `source/archive/edgebuilder/${slug}/${slug}.streamingsector`,
    `source/archive/edgebuilder/${slug}/${slug}.streamingblock`,
    `source/resources/archive/pc/mod/${slug}.archive.xl`,
    `source/raw/edgebuilder/${slug}.bake.json`
  ];
}
var noteFile = (projectDir) => path.join(projectDir, "source", "library.json");
function readNote(projectDir) {
  try {
    const data = JSON.parse(fs.readFileSync(noteFile(projectDir), "utf8"));
    if (Array.isArray(data?.items)) return { ...data, format: 1, items: data.items };
  } catch {
  }
  return { format: 1, items: [] };
}
function writeNote(projectDir, note) {
  fs.mkdirSync(path.dirname(noteFile(projectDir)), { recursive: true });
  fs.writeFileSync(noteFile(projectDir), JSON.stringify(note, null, 2));
}
function forgetInNote(projectDir, slug) {
  const note = readNote(projectDir);
  const mine = new Set(bakeFilesOf(slug));
  let changed = false;
  note.items = note.items.flatMap((i) => {
    if (i.by !== "edgebuilder" || i.kind !== "bake" || !i.files.some((f) => mine.has(f))) return [i];
    changed = true;
    const files = i.files.filter((f) => !mine.has(f));
    return files.length ? [{ ...i, files }] : [];
  });
  if (changed) writeNote(projectDir, note);
}

// src/removals.ts
import * as fs2 from "node:fs";
import * as path2 from "node:path";

// src/sectors.ts
var FnvOffset = 0xcbf29ce484222325n;
var FnvPrime = 0x100000001b3n;
var Mask = 0xffffffffffffffffn;
function sectorHash(depotPath) {
  let h = FnvOffset;
  for (const byte of Buffer.from(depotPath.toLowerCase().replace(/\//g, "\\"), "utf8")) {
    h ^= BigInt(byte);
    h = h * FnvPrime & Mask;
  }
  return `0x${h.toString(16)}`;
}
function shortKind(kind) {
  return kind.replace(/^world/, "").replace(/Node$/, "") || kind;
}
function placeOf(i) {
  const first = i.instances?.[0]?.position;
  const p = first && first.length === 3 ? first : i.transform.position;
  return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0];
}
function placesEntity(kind) {
  return /Entity|Device/.test(kind) && kind !== "worldEntityProxyMeshNode";
}

// src/removals.ts
var EntityNodeKinds = ["worldEntityNode", "worldDeviceNode"];
var Refused = {
  worldEntityProxyMeshNode: "A stand-in mesh: it goes with the entity it stands in for. Remove that entity.",
  worldCookedCollisionNode: "Collision kept apart for many objects: its pieces go with the object they lie in. Remove that object.",
  worldCollisionNode: "Collision kept apart for many objects: its pieces go with the object they lie in. Remove that object."
};
var farOf = (kind) => removeNotes(kind, 1).includes(FarText) ? "stays" : "gone";
function ruleFor(kind) {
  if (Refused[kind]) return { kind, remove: false, why: Refused[kind], far: "gone" };
  if (MeshNodeKinds.includes(kind) || DecalNodeKinds.includes(kind) || EntityNodeKinds.includes(kind) || placesEntity(kind)) return { kind, remove: true, far: farOf(kind) };
  return { kind, remove: false, why: "EDGEbuilder's Remove does not take this kind yet: it takes meshes, decals, destruction nodes and entities.", far: "gone" };
}
function removeRules() {
  return [...MeshNodeKinds, ...DecalNodeKinds, ...EntityNodeKinds, ...Object.keys(Refused)].map(ruleFor);
}
function boxesOf(item, copy) {
  const copies = item.instances && item.instances.length > 1 ? item.instances.map((c, i) => ({ position: c.position, box: item.instanceBounds?.[i] })) : [];
  const around = copy !== void 0 ? [copies[copy]].filter(Boolean) : copies.length ? copies : [{ position: item.transform?.position, box: item.bounds }];
  return around.filter((a) => !!a.box && !!a.position);
}
var pieces = (n) => `collision, ${n} piece${n === 1 ? "" : "s"}`;
function offerOf(g, items, sector, hash, elsewhere = false) {
  const of = items.find((i) => i.index === g.index);
  const node = { sector, sectorHash: hash, entry: g.index, node: of?.node ?? -1, type: g.nodeKind };
  const level = elsewhere ? `, level ${/_(\d+)\.streamingsector$/i.exec(sector)?.[1] ?? "?"}` : "";
  if (g.kind === "actors") return { node, label: `${pieces(g.actors.length)}${level}`, fingerprint: { position: g.position }, actors: g.actors, why: elsewhere ? "its collision, kept in another sector" : "its collision", on: true };
  const copies = g.instances?.length ? `, cop${g.instances.length === 1 ? "y" : "ies"} ${g.instances.map((i) => i + 1).join(", ")}` : "";
  return { node, label: `${shortKind(g.nodeKind)} ${g.resource ? path2.win32.basename(g.resource) : `#${g.index}`}${copies}`, fingerprint: { resource: g.resource, position: g.position }, why: g.why, on: true, ...g.instances?.length ? { instances: g.instances } : {} };
}
function mergeGathered(lists) {
  const merged = /* @__PURE__ */ new Map();
  for (const g of lists.flat()) {
    const had = merged.get(g.index);
    if (had?.kind === "actors" && g.kind === "actors") had.actors = [.../* @__PURE__ */ new Set([...had.actors, ...g.actors])].sort((x, y) => x - y);
    else if (had?.kind === "entry" && g.kind === "entry") {
      if (!had.instances?.length || !g.instances?.length) had.instances = void 0;
      else had.instances = [.../* @__PURE__ */ new Set([...had.instances, ...g.instances])].sort((x, y) => x - y);
    } else if (!had) merged.set(g.index, { ...g, ...g.kind === "entry" && g.instances ? { instances: [...g.instances] } : {} });
  }
  return [...merged.values()];
}
function partsFor(item, items, sector, hash, copy) {
  return mergeGathered(boxesOf(item, copy).map((a) => gatherParts({ index: item.index, position: a.position, box: a.box }, items))).map((g) => offerOf(g, items, sector, hash));
}
function collisionPartsIn(boxes, items, sector) {
  const collision = items.filter((i) => CollisionNodeKinds.includes(i.kind) && i.actors?.length);
  if (!collision.length) return [];
  const hash = sectorHash(sector);
  return mergeGathered(boxes.map((a) => gatherParts({ index: -1, position: a.position, box: a.box }, collision))).map((g) => offerOf(g, items, sector, hash, true));
}
function boxAround(boxes) {
  if (!boxes.length) return void 0;
  const min = [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.box.min[i])));
  const max = [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.box.max[i])));
  return { min, max };
}
var keptPart = ({ node, label, fingerprint, actors, instances }) => ({ node, label, fingerprint, ...actors?.length ? { actors } : {}, ...instances?.length ? { instances } : {} });
function mergeParts(into, parts) {
  const added = [];
  const kept = into.parts ?? [];
  for (const x of parts) {
    const had = kept.find((y) => y.node.entry === x.node.entry && y.node.sector.toLowerCase() === x.node.sector.toLowerCase());
    if (!had) {
      kept.push(keptPart(x));
      added.push(x);
    } else if (had.actors && x.actors) had.actors = [.../* @__PURE__ */ new Set([...had.actors, ...x.actors])].sort((a, b) => a - b);
    else if (had.instances?.length) {
      if (!x.instances?.length) had.instances = void 0;
      else had.instances = [.../* @__PURE__ */ new Set([...had.instances, ...x.instances])].sort((a, b) => a - b);
    }
  }
  into.parts = kept.length ? kept : void 0;
  return added;
}
function removalOf(item, items, sector, edits, opts = {}) {
  const hash = sectorHash(sector);
  const label = `${shortKind(item.kind)} ${item.resource ? path2.win32.basename(item.resource) : `#${item.index}`}`;
  const copies = item.instances?.length ?? 1;
  const position = opts.copy !== void 0 && item.instances?.[opts.copy] ? item.instances[opts.copy].position : placeOf({ transform: { position: item.transform?.position ?? [0, 0, 0], rotation: [], scale: [] }, instances: item.instances });
  const boxes = boxesOf(item, opts.copy);
  const parts = opts.alone ? [] : [...partsFor(item, items, sector, hash, opts.copy), ...(opts.others ?? []).flatMap((o) => collisionPartsIn(boxes, o.items, o.sector))].map(keptPart);
  return {
    id: editId(label, edits),
    action: "remove",
    what: DecalNodeKinds.includes(item.kind) ? "decal" : "mesh",
    label,
    node: { sector, sectorHash: hash, entry: item.index, node: item.node ?? -1, type: item.kind, ...item.hash ? { globalId: item.hash } : {} },
    fingerprint: { ...item.resource ? { resource: item.resource } : {}, ...item.appearance ? { appearance: item.appearance } : {}, position },
    ...item.ref ? { ref: item.ref } : {},
    ...copies > 1 ? { copies } : {},
    ...opts.copy !== void 0 ? { instances: [opts.copy] } : {},
    ...parts.length ? { parts } : {}
  };
}
function addRemoval(edits, item, items, sector, opts = {}) {
  const at = { sector, entry: item.index, ...opts.copy !== void 0 ? { copy: opts.copy } : {} };
  const refuse = (code, why) => ({ done: [], refused: [{ ...at, code, why }] });
  const rule = ruleFor(item.kind);
  if (!rule.remove) return refuse("kind-refused", rule.why);
  const copies = item.instances?.length ?? 1;
  if (opts.copy !== void 0 && copies < 2) return refuse("not-instanced", "This entry places one object: there is no copy to choose. Leave --copy out.");
  if (opts.copy !== void 0 && (opts.copy < 0 || opts.copy >= copies)) return refuse("no-such-copy", `This entry places ${copies} copies, numbered 0 to ${copies - 1}.`);
  const hash = sectorHash(sector);
  const already = editFor(edits, { sectorHash: hash, entry: item.index });
  if (!already) {
    const edit = removalOf(item, items, sector, edits, opts);
    edits.push(edit);
    return { done: [{ did: "added", id: edit.id, ...at, ...edit.parts?.length ? { parts: edit.parts.length } : {} }], refused: [] };
  }
  if (!already.instances?.length) return { done: [], refused: [] };
  const fresh = removalOf(item, items, sector, edits, opts);
  if (opts.copy === void 0) {
    already.instances = void 0;
    const added2 = mergeParts(already, fresh.parts ?? []);
    return { done: [{ did: "all copies", id: already.id, ...at, ...added2.length ? { parts: added2.length } : {} }], refused: [] };
  }
  if (already.instances.includes(opts.copy)) return { done: [], refused: [] };
  already.instances = [...already.instances, opts.copy].sort((a, b) => a - b);
  const added = mergeParts(already, fresh.parts ?? []);
  const all = already.instances.length >= copies;
  if (all) already.instances = void 0;
  return { done: [{ did: all ? "all copies" : "joined", id: already.id, ...at, ...added.length ? { parts: added.length } : {} }], refused: [] };
}
function dropRemoval(edits, sector, entry, copy) {
  const at = { sector, entry, ...copy !== void 0 ? { copy } : {} };
  const edit = editFor(edits, { sectorHash: sectorHash(sector), entry });
  if (!edit) return { done: [], refused: [] };
  const drop = () => edits.splice(edits.indexOf(edit), 1);
  if (copy === void 0) {
    drop();
    return { done: [{ did: "dropped", id: edit.id, ...at }], refused: [] };
  }
  if (!edit.instances?.length) {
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
function listRemovals(edits, sector) {
  const hash = sector ? sectorHash(sector) : void 0;
  return edits.filter((e) => e.action === "remove" && (!sector || e.node.sector.toLowerCase() === sector.toLowerCase() || e.node.sectorHash.toLowerCase() === hash)).map((e) => ({
    id: e.id,
    label: e.label,
    sector: e.node.sector,
    sectorHash: e.node.sectorHash,
    entry: e.node.entry,
    kind: e.node.type,
    ...e.copies ? { copies: e.copies } : {},
    ...e.instances?.length ? { instances: e.instances } : {},
    parts: (e.parts ?? []).map((p) => ({ sector: p.node.sector, entry: p.node.entry, kind: p.node.type, ...p.actors?.length ? { actors: p.actors } : {} })),
    far: ruleFor(e.node.type).far
  }));
}
function replacedSectors(project, edits) {
  const sectors = [...new Set(edits.filter((e) => e.action === "remove" && e.node.sector).map((e) => e.node.sector))];
  return sectors.filter((p) => fs2.existsSync(path2.join(project.archive, ...p.split(/[\\/]/))));
}

// src/scene.ts
import { randomBytes } from "node:crypto";
function formatOf(objects, worldEdits) {
  if (worldEdits?.length || objects.some((o) => o.kind === "path")) return 3;
  return objects.some((o) => o.kind === "npc") ? 2 : 1;
}
function newSceneId() {
  return randomBytes(8).toString("hex");
}

// src/bridge.ts
import { spawn } from "node:child_process";
import * as fs3 from "node:fs";
import * as path3 from "node:path";
var BridgeError = class extends Error {
};
var BridgeClient = class {
  constructor(exe, gameDir, dotnetRoot = defaultDotnetRoot()) {
    this.exe = exe;
    this.gameDir = gameDir;
    this.dotnetRoot = dotnetRoot;
  }
  process;
  buffer = Buffer.alloc(0);
  nextId = 1;
  pending = /* @__PURE__ */ new Map();
  log = [];
  onExit;
  get running() {
    return this.process !== void 0 && this.process.exitCode === null && !this.process.killed;
  }
  start() {
    if (this.running) return;
    const env = { ...process.env };
    if (this.dotnetRoot) env.DOTNET_ROOT = this.dotnetRoot;
    const args = this.gameDir ? ["--game", this.gameDir] : [];
    const child = spawn(this.exe, args, { env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    this.process = child;
    child.stderr.on("data", (chunk) => {
      for (const line of chunk.toString("utf8").split(/\r?\n/)) {
        if (line.trim()) {
          this.log.push(line);
          if (this.log.length > 200) this.log.shift();
        }
      }
    });
    child.stdout.on("data", (chunk) => this.receive(chunk));
    child.on("exit", (code) => {
      for (const p of this.pending.values()) p.reject(new BridgeError(`REDbridge exited (${code ?? "signal"})`));
      this.pending.clear();
      this.onExit?.(code);
    });
    child.on("error", (err) => {
      for (const p of this.pending.values()) p.reject(err);
      this.pending.clear();
    });
  }
  stop() {
    if (this.process && this.process.exitCode === null) {
      this.process.stdin?.end();
      const p = this.process;
      setTimeout(() => {
        if (p.exitCode === null) p.kill();
      }, 2e3).unref();
    }
    this.process = void 0;
  }
  call(method, params) {
    if (!this.running) return Promise.reject(new BridgeError("REDbridge is not running"));
    const id = this.nextId++;
    const body = Buffer.from(JSON.stringify({ jsonrpc: "2.0", id, method, params: params ?? {} }), "utf8");
    return new Promise((resolve3, reject) => {
      this.pending.set(id, { resolve: resolve3, reject });
      this.process.stdin.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r
\r
`, "ascii"), body]));
    });
  }
  receive(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    for (; ; ) {
      const headerEnd = this.buffer.indexOf("\r\n\r\n");
      if (headerEnd < 0) return;
      const header = this.buffer.subarray(0, headerEnd).toString("ascii");
      const m = /content-length:\s*(\d+)/i.exec(header);
      if (!m) {
        this.buffer = this.buffer.subarray(headerEnd + 4);
        continue;
      }
      const length = Number(m[1]);
      const start = headerEnd + 4;
      if (this.buffer.length < start + length) return;
      const text = this.buffer.subarray(start, start + length).toString("utf8");
      this.buffer = this.buffer.subarray(start + length);
      let msg;
      try {
        msg = JSON.parse(text);
      } catch {
        continue;
      }
      if (typeof msg.id !== "number") continue;
      const p = this.pending.get(msg.id);
      if (!p) continue;
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new BridgeError(msg.error.message ?? "REDbridge error"));
      else p.resolve(msg.result);
    }
  }
  info() {
    return this.call("bridge.info");
  }
  list(prefix, offset, limit = 5e3) {
    return this.call("archive.list", { prefix, offset, limit });
  }
  meshInfoMany(paths, from) {
    return this.call("mesh.infoMany", { paths, ...from });
  }
  openMod(archivePath) {
    return this.call("archive.openMod", { path: archivePath });
  }
  sectorBuild(params) {
    return this.call("sector.build", { ...params });
  }
  tweakRecords(query) {
    return this.call("tweakdb.records", { ...query });
  }
};
function defaultDotnetRoot() {
  const root = path3.join(process.env.LOCALAPPDATA ?? "", "Microsoft", "dotnet");
  try {
    const has10 = fs3.readdirSync(path3.join(root, "shared", "Microsoft.NETCore.App")).some((v) => v.startsWith("10."));
    return has10 ? root : void 0;
  } catch {
    return void 0;
  }
}
function compareTags(a, b) {
  const pa = a.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((pb[i] ?? 0) !== (pa[i] ?? 0)) return (pb[i] ?? 0) - (pa[i] ?? 0);
  return 0;
}
function findBridge(setting) {
  if (setting && fs3.existsSync(setting)) return setting;
  const appData = process.env.APPDATA ?? "";
  for (const code of ["Code", "Code - Insiders", "VSCodium"]) {
    const dir = path3.join(appData, code, "User", "globalStorage", "edgemodders.edgedeck", "bridge");
    try {
      const tags = fs3.readdirSync(dir).filter((t) => fs3.existsSync(path3.join(dir, t, "REDbridge.exe")));
      tags.sort(compareTags);
      if (tags.length) return path3.join(dir, tags[0], "REDbridge.exe");
    } catch {
    }
  }
  return void 0;
}
function isGameFolder(dir) {
  return !!dir && fs3.existsSync(path3.join(dir, "bin", "x64", "Cyberpunk2077.exe"));
}

// src/schema.ts
var Site = "https://edgemodders.github.io/EDGEbuilder/schema";
var vec = (n, what) => ({ type: "array", items: { type: "number" }, minItems: n, maxItems: n, description: what });
function sceneSchema(format) {
  const kinds = format === 1 ? ["mesh", "entity", "light"] : format === 2 ? ["mesh", "entity", "light", "npc"] : ["mesh", "entity", "light", "npc", "path"];
  const pathData = {
    type: "object",
    required: ["points"],
    properties: {
      closed: { type: "boolean", description: "The last point joins the first." },
      points: {
        type: "array",
        items: {
          type: "object",
          required: ["position"],
          properties: {
            position: vec(3, "Metres in the path's own space: the object's transform places it"),
            join: { enum: ["smooth", "corner"], description: "How the curve meets this point. Absent means smooth." },
            facing: vec(4, "Optional: the camera's facing when the point was set, a quaternion in the path's space")
          }
        }
      }
    },
    description: "The path kind's points (B3e). Read with the curve rule in docs/paths.md."
  };
  const object = {
    type: "object",
    required: ["id", "kind", "transform"],
    properties: {
      id: { type: "string", pattern: "^[A-Za-z0-9_-]+$", description: "Unique in the scene. The writer's own: EDGEbuilder never renames it." },
      kind: { enum: kinds },
      resource: { type: "string", minLength: 1, description: "The game path of the mesh or entity template. Forward or backward slashes." },
      ...format >= 2 ? { record: { type: "string", minLength: 1, description: "A person's TweakDB record, Character.*" } } : {},
      appearance: { type: "string" },
      solid: { type: "boolean", description: "A mesh that stops V, bullets and cars once baked. Absent means not solid." },
      transform: {
        type: "object",
        required: ["position", "rotation", "scale"],
        properties: {
          position: vec(3, "x, y, z in metres, world space: X east, Y north, Z up"),
          rotation: vec(4, "A quaternion x, y, z, w"),
          scale: vec(3, "x, y, z")
        }
      },
      streaming: {
        type: "object",
        properties: { primary: { type: "number", exclusiveMinimum: 0 }, secondary: { type: "number", exclusiveMinimum: 0 } },
        description: "How far off the baked object is seen, in metres. The game hides it beyond either distance."
      },
      ref: { type: "string", minLength: 1, description: "The node reference, unique in the scene. edgebuilder/<scene>/<id> when missing." },
      bounds: {
        type: "object",
        required: ["min", "max"],
        properties: { min: vec(3, "The file's local box, lowest corner"), max: vec(3, "The file's local box, highest corner") },
        description: "The resource's local bounding box. With it, a bake does not need the file on the PC that bakes."
      },
      group: { type: "string" },
      ...format === 3 ? { name: { type: "string", description: "A name the modder gives, shown in lists (a path's)." }, path: pathData } : {},
      props: { type: "object", description: "The kind's own fields." },
      meta: { description: "The writer's own. Kept untouched, copied to a duplicate, never read, never baked." }
    },
    allOf: [
      { if: { properties: { kind: { enum: ["mesh", "entity"] } } }, then: { required: ["resource"] } },
      ...format >= 2 ? [{ if: { properties: { kind: { const: "npc" } } }, then: { oneOf: [{ required: ["record"] }, { required: ["resource"] }] } }] : [],
      ...format === 3 ? [{ if: { properties: { kind: { const: "path" } } }, then: { required: ["path"] } }] : []
    ]
  };
  const nodeRef = {
    type: "object",
    required: ["sectorHash", "entry"],
    properties: {
      sector: { type: "string" },
      sectorHash: { type: "string" },
      entry: { type: "integer", minimum: 0 },
      node: { type: "integer", minimum: 0 },
      type: { type: "string" },
      globalId: { type: "string" }
    }
  };
  const doorState = { type: "object", properties: { open: { type: "boolean" }, locked: { type: "boolean" }, closesItself: { type: "boolean" } } };
  const worldEdit = {
    type: "object",
    required: ["id", "action", "node"],
    properties: {
      id: { type: "string", minLength: 1 },
      action: { enum: ["remove", "door"] },
      what: { enum: ["door", "fakeDoor", "mesh", "decal"] },
      label: { type: "string" },
      node: { $ref: "#/$defs/nodeRef" },
      fingerprint: { type: "object", properties: { resource: { type: "string" }, appearance: { type: "string" }, position: vec(3, "Where the node is") } },
      proxies: { type: "array", items: { $ref: "#/$defs/nodeRef" } },
      ref: { type: "string" },
      copies: { type: "integer", minimum: 2 },
      instances: { type: "array", items: { type: "integer", minimum: 0 }, description: "R1: only these copies of an instanced entry, by index (baked only)" },
      parts: {
        type: "array",
        description: "R1: other entries taken with it: a lid, a player blocker, the collision kept apart for it (actors, baked only)",
        items: {
          type: "object",
          required: ["node"],
          properties: {
            node: { $ref: "#/$defs/nodeRef" },
            label: { type: "string" },
            fingerprint: { type: "object", properties: { resource: { type: "string" }, position: vec(3, "Where the part is") } },
            actors: { type: "array", items: { type: "integer", minimum: 0 } },
            instances: { type: "array", items: { type: "integer", minimum: 0 } }
          }
        }
      },
      door: { $ref: "#/$defs/doorState" },
      before: { $ref: "#/$defs/doorState" }
    },
    allOf: [{ if: { properties: { action: { const: "door" } } }, then: { required: ["door"] } }]
  };
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: `${Site}/scene-${format}.schema.json`,
    title: `EDGEbuilder scene, format ${format}`,
    description: "A scene file as EDGEbuilder reads, writes and bakes it. Fields the schema does not name are allowed: a later EDGEbuilder may add optional ones within a format. https://edgemodders.github.io/EDGEbuilder/scene.html",
    type: "object",
    required: ["format", "name", "objects"],
    properties: {
      format: { const: format },
      name: { type: "string", minLength: 1 },
      id: {
        type: "string",
        minLength: 1,
        description: "The scene's own id, made once when EDGEbuilder first saves it and never changed (Save as makes a new scene, with a new id). Lets other tools find a scene after a rename or a move. A writer may set its own."
      },
      game: { type: "string", description: "The game version the scene was made against, for information." },
      generator: {
        type: "object",
        required: ["name"],
        properties: { name: { type: "string" }, version: { type: ["string", "number"] }, build: { type: ["string", "number"] } },
        description: "The program that wrote the file. Kept by EDGEbuilder when it saves."
      },
      groups: {
        type: "array",
        items: { type: "object", required: ["id", "name"], properties: { id: { type: "string", minLength: 1 }, name: { type: "string" }, parent: { type: ["string", "null"] } } }
      },
      objects: { type: "array", items: { $ref: "#/$defs/object" } },
      ...format === 3 ? { worldEdits: { type: "array", items: { $ref: "#/$defs/worldEdit" } } } : {}
    },
    $defs: { object, ...format === 3 ? { nodeRef, doorState, worldEdit } : {} }
  };
}
var typeOf = (v) => v === null ? "null" : Array.isArray(v) ? "array" : typeof v === "number" && Number.isInteger(v) ? "integer" : typeof v;
function validate(schema, value, limit = 200) {
  const out = [];
  const defs = schema.$defs ?? {};
  const walk = (s, v, at, into) => {
    if (into.length >= limit) return;
    const say = (text) => {
      into.push({ path: at || "the file", text });
    };
    if (typeof s.$ref === "string") return walk(defs[s.$ref.replace("#/$defs/", "")], v, at, into);
    const t = typeOf(v);
    if (s.type !== void 0) {
      const want = Array.isArray(s.type) ? s.type : [s.type];
      if (!want.includes(t) && !(t === "integer" && want.includes("number"))) return say(`is ${t === "array" || t === "object" || t === "integer" ? "an" : "a"} ${t}, not ${want.join(" or ")}`);
    }
    if ("const" in s && v !== s.const) return say(`is ${JSON.stringify(v)}, not ${JSON.stringify(s.const)}`);
    if (Array.isArray(s.enum) && !s.enum.includes(v)) return say(`is ${JSON.stringify(v)}, not one of ${s.enum.join(", ")}`);
    if (typeof v === "string") {
      if (typeof s.minLength === "number" && v.length < s.minLength) say("is empty");
      if (typeof s.pattern === "string" && !new RegExp(s.pattern).test(v)) say(`${JSON.stringify(v)} does not match ${s.pattern}`);
    }
    if (typeof v === "number") {
      if (typeof s.minimum === "number" && v < s.minimum) say(`is ${v}, below ${s.minimum}`);
      if (typeof s.exclusiveMinimum === "number" && v <= s.exclusiveMinimum) say(`is ${v}, not above ${s.exclusiveMinimum}`);
    }
    if (Array.isArray(v)) {
      if (typeof s.minItems === "number" && v.length < s.minItems) say(`has ${v.length} numbers, not ${s.minItems}`);
      else if (typeof s.maxItems === "number" && v.length > s.maxItems) say(`has ${v.length} numbers, not ${s.maxItems}`);
      if (s.items) v.forEach((item, i) => walk(s.items, item, `${at}[${i}]`, into));
    }
    if (t === "object") {
      const o = v;
      for (const key of s.required ?? []) if (!(key in o)) say(`has no ${key}`);
      for (const [key, sub2] of Object.entries(s.properties ?? {})) if (key in o) walk(sub2, o[key], at ? `${at}.${key}` : key, into);
    }
    for (const sub2 of s.allOf ?? []) walk(sub2, v, at, into);
    if (Array.isArray(s.oneOf)) {
      const passing = s.oneOf.filter((sub2) => {
        const errs = [];
        walk(sub2, v, at, errs);
        return errs.length === 0;
      }).length;
      if (passing !== 1) say(`needs exactly one of: ${s.oneOf.map((sub2) => (sub2.required ?? []).join(" and ")).join("; ")}`);
    }
    if (s.if && s.then) {
      const errs = [];
      walk(s.if, v, at, errs);
      if (errs.length === 0) walk(s.then, v, at, into);
    }
  };
  walk(schema, value, "", out);
  return out;
}
function knownFields(format) {
  const s = sceneSchema(format);
  const object = s.$defs.object;
  return { top: Object.keys(s.properties), object: Object.keys(object.properties), group: ["id", "name", "parent"] };
}

// src/check.ts
var Findings = class {
  list = [];
  byKey = /* @__PURE__ */ new Map();
  add(code, text, more = {}) {
    const key = `${code}
${text}
${more.file ?? ""}`;
    let f = this.byKey.get(key);
    if (!f) {
      f = { code, text, ...more.file ? { file: more.file } : {} };
      this.byKey.set(key, f);
      this.list.push(f);
    }
    if (more.id !== void 0) (f.ids ??= []).push(more.id);
    if (more.among !== void 0 && !f.files?.includes(more.among)) (f.files ??= []).push(more.among);
  }
};
function checkSceneData(data) {
  const errors = new Findings();
  const warnings = new Findings();
  const dropped = [];
  const done = () => ({ errors: errors.list, warnings: warnings.list, dropped });
  const d = data;
  if (!d || typeof d !== "object" || Array.isArray(d)) {
    errors.add("schema", "The file is not a JSON object.");
    return done();
  }
  if (d.format !== 1 && d.format !== 2 && d.format !== 3) {
    errors.add("schema", `format is ${JSON.stringify(d.format)}: this EDGEbuilder reads formats 1, 2 and 3.`);
    return done();
  }
  const objects = Array.isArray(d.objects) ? d.objects : [];
  const idAt = (path5) => {
    const m = /^objects\[(\d+)\]/.exec(path5);
    const id = m ? objects[Number(m[1])]?.id : void 0;
    return typeof id === "string" ? id : void 0;
  };
  for (const e of validate(sceneSchema(d.format), data)) {
    const id = idAt(e.path);
    errors.add("schema", id ? `${e.path.replace(/^objects\[\d+\]\.?/, "") || "The object"} ${e.text}` : `${e.path} ${e.text}`, { id });
  }
  if (errors.list.length) return done();
  const known = knownFields(d.format);
  for (const key of Object.keys(d)) if (!known.top.includes(key)) warnings.add("unknown-field", `${key} (top level) is not a field of format ${d.format}: EDGEbuilder does not read it, and drops it when it saves the scene.`);
  const groups = new Set((Array.isArray(d.groups) ? d.groups : []).map((g) => g.id));
  const ids = /* @__PURE__ */ new Set();
  const refs = /* @__PURE__ */ new Map();
  const name = String(d.name);
  for (const o of objects) {
    for (const key of Object.keys(o)) if (!known.object.includes(key)) warnings.add("unknown-field", `${key} is not a field of an object in format ${d.format}: EDGEbuilder does not read it. A writer's own data goes in meta.`, { id: o.id });
    if (ids.has(o.id)) errors.add("duplicate-id", "Two objects have this id.", { id: o.id });
    ids.add(o.id);
    const ref = refOf(name, o);
    const other = refs.get(ref);
    if (other !== void 0 && other !== o.id) errors.add("duplicate-ref", `The reference ${ref} is used twice.`, { id: o.id });
    refs.set(ref, o.id);
    if (o.group !== void 0 && !groups.has(o.group)) warnings.add("unknown-group", `The group ${o.group} is not in groups: its objects stand on their own.`, { id: o.id });
    const numbers = [...o.transform.position, ...o.transform.rotation, ...o.transform.scale];
    if (numbers.some((n) => !Number.isFinite(n))) errors.add("bad-number", "A position, turn or scale is not a number.", { id: o.id });
    const q = o.transform.rotation;
    const length = Math.hypot(q[0], q[1], q[2], q[3]);
    if (Math.abs(length - 1) > 0.01) warnings.add("rotation-length", "The rotation is not a unit quaternion (its length is not 1): the object may bake skewed or scaled.", { id: o.id });
    if (o.solid && o.kind !== "mesh") warnings.add("solid-not-mesh", `solid is for a mesh: a ${o.kind}'s collision comes from what it is made of.`, { id: o.id });
    if (o.kind === "npc") dropped.push({ id: o.id, kind: "npc", why: "A bake cannot place people: they show only while EDGEbuilder or another package loads the scene." });
    if (o.kind === "path") dropped.push({ id: o.id, kind: "path", why: "A path is data for other tools (EDGEdirector), read from the scene file: nothing the game places." });
  }
  const edits = readableEdits(d.worldEdits);
  const { unnamed } = bakeRemovals(edits);
  for (const e of edits) if (e.action === "door") dropped.push({ id: e.id, kind: "door state", why: "A bake cannot set a door's state: EDGEbuilder keeps it in the running game." });
  for (const e of unnamed) dropped.push({ id: e.id, kind: "removal", why: "Its sector has no name, so the bake cannot find the entry." });
  const baked = objects.filter((o) => o.kind !== "npc" && o.kind !== "path").length + edits.filter((e) => e.action === "remove").length - unnamed.length;
  if (!baked) errors.add("nothing-to-bake", "The scene has nothing a bake can write.");
  return done();
}
var pathKey = collisionKey;
function checkFiles(objects, infos, where) {
  const errors = new Findings();
  const warnings = new Findings();
  const needs = /* @__PURE__ */ new Set();
  const noCollision = /* @__PURE__ */ new Set();
  for (const o of objects) {
    if (!o.resource || o.kind === "npc" || o.kind === "light") continue;
    const info = infos.get(pathKey(o.resource));
    if (!info) continue;
    if (info.error) {
      const missing = /not in |not found|no such/i.test(info.error);
      if (!missing) {
        warnings.add("file-unread", `REDbridge could not read it: ${info.error}`, { file: o.resource, id: o.id });
        continue;
      }
      needs.add(o.resource.replace(/\//g, "\\"));
      if (o.bounds) warnings.add("file-not-here", `Not in ${where}. The scene's bounds are used, and the game needs the mod that has the files.`, { among: o.resource, id: o.id });
      else errors.add("file-missing", `Not in ${where}, and the objects have no bounds. Give each object its bounds, or name the mod's archive (--archive) or folder of loose files (--root).`, { among: o.resource, id: o.id });
      continue;
    }
    const wanted = o.appearance;
    if (wanted && wanted !== "default" && info.appearances.length && !info.appearances.includes(wanted)) {
      const have = info.appearances.slice(0, 8).join(", ") + (info.appearances.length > 8 ? `, and ${info.appearances.length - 8} more` : "");
      warnings.add("appearance", `It has no appearance ${wanted}. It has: ${have}.`, { file: o.resource, id: o.id });
    }
    if (o.kind === "mesh" && o.solid && info.hasCollision === false) {
      noCollision.add(pathKey(o.resource));
      warnings.add("no-collision", "It has no collision data, so V walks through it: it is baked to draw only.", { file: o.resource, id: o.id });
    }
  }
  return { errors: errors.list, warnings: warnings.list, needs: [...needs].sort(), noCollision };
}
function findOverlaps(objects, boundsOf, share) {
  const Thin = 0.01;
  const boxes = [];
  for (const o of objects) {
    if (o.kind === "light" || o.kind === "npc" || o.kind === "path") continue;
    const bounds = boundsOf(o);
    if (!bounds) continue;
    const box = boxOf([{ ...o, bounds }]);
    if (!box) continue;
    const size = [0, 1, 2].map((i) => Math.max(box.max[i] - box.min[i], Thin));
    boxes.push({ id: o.id, min: box.min, max: box.min.map((v, i) => v + size[i]), volume: size[0] * size[1] * size[2] });
  }
  boxes.sort((a, b) => a.min[0] - b.min[0]);
  const out = [];
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length && boxes[j].min[0] < a.max[0]; j++) {
      const b = boxes[j];
      let inside = 1;
      for (let k = 0; k < 3 && inside > 0; k++) inside *= Math.max(0, Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]));
      const s = inside / (a.volume + b.volume - inside);
      if (s >= share) out.push({ a: a.id, b: b.id, share: Math.round(s * 1e3) / 1e3 });
    }
  }
  return out.sort((x, y) => y.share - x.share);
}
function overlapFindings(pairs, objects, share) {
  const byId = new Map(objects.map((o) => [o.id, o]));
  const same = (p) => {
    const a = byId.get(p.a);
    const b = byId.get(p.b);
    return !!a && !!b && pathKey(a.resource) === pathKey(b.resource) && JSON.stringify(a.transform) === JSON.stringify(b.transform);
  };
  const out = [];
  const twins = pairs.filter(same);
  const rest = pairs.filter((p) => !same(p));
  if (twins.length) out.push({ code: "same-place", text: `${twins.length === 1 ? "Two objects are" : `${twins.length} pairs of objects are`} the same file at the same place, turn and scale: one of each pair is likely not meant.`, ids: twins.map((p) => `${p.a} = ${p.b}`) });
  if (rest.length) out.push({ code: "overlap", text: `${rest.length === 1 ? "Two objects fill" : `${rest.length} pairs of objects fill`} nearly the same box (${Math.round(share * 100)} % or more of it is shared).`, ids: rest.map((p) => `${p.a} + ${p.b} (${Math.round(p.share * 100)} %)`) });
  return out;
}
function groupBridgeWarnings(lines) {
  const out = new Findings();
  for (const line of lines) {
    const label = /^object (?:\d+ \(([^)]*)\)|'([^']*)'):\s*/.exec(line);
    const id = label ? label[1] ?? label[2] : void 0;
    let text = label ? line.slice(label[0].length) : line;
    const file = /'([^']+\.[a-z0-9]+)'/i.exec(text)?.[1] ?? /^([^\s:']+\.[a-z0-9]+):\s/i.exec(text)?.[1];
    if (file) text = text.replace(`'${file}'`, "the file").replace(new RegExp(`^${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:\\s*`), "");
    out.add("redbridge", text.charAt(0).toUpperCase() + text.slice(1), { file, id });
  }
  return out.list;
}
function editsOf(data) {
  return readableEdits(data.worldEdits);
}

// src/cli.ts
var Usage = `EDGEbuilder ${"0.14.3"}: check and bake a scene file with the game closed.

  check <scene>                    Checks the file and says what a bake would leave out. Writes nothing.
  bake <scene> --out <folder>      Bakes into a plain folder laid out like a project (source/archive/...).
  bake <scene> --project <path>    Bakes into a REDcode or WolvenKit project (its folder or .cpmodproj).
  removals list --scene <file> [--sector <path>]
                                   The scene's removals of the game's own objects (all, or in one sector),
                                   and what Remove takes, kind by kind. Needs no REDbridge.
  removals add --scene <file> --sector <path> --entry <n> [--copy <n>] [--alone]
                                   Removes a sector's entry (one copy of an instanced entry with --copy) in
                                   the scene, with what lies at its place (a lid, its collision pieces)
                                   unless --alone. Makes the scene (format 3) when it is not there.
  removals drop --scene <file> --sector <path> --entry <n> [--copy <n>]
                                   Takes the removal (or one copy of it) out of the scene.

Options:
  --pack             With --out: also packs the folder's bakes into packed/archive/pc/mod/, with the .xl.
  --name <name>      With --pack: the archive's name. The scene's name when left out.
  --dry-run          bake: everything up to writing. The report says what would be written.
  --json             Prints one JSON report and nothing else.
  --archive <file>   A mod's .archive to look in before the game's files.
  --root <folder>    A folder of loose files (a project's source/archive) to look in before the game's.
  --overlap <share>  Report pairs of objects that fill nearly the same box: the share of the two
                     boxes that both cover, 0 to 1 (0.98 when left out; off for no overlap check).
  --offline          check: only the file itself, without REDbridge and the game's files.
  --bridge <exe>     REDbridge.exe. Else EDGEBUILDER_BRIDGE, else the one EDGEdeck fetched.
  --game <folder>    The game's folder. Else EDGEBUILDER_GAME, else Steam's default folder.
  --sector <path>    removals: the .streamingsector's game path (base\\worlds\\...).
  --entry <n>        removals: the sector's node data entry, as REDbridge's sector.nodes numbers it.
  --copy <n>         removals: one copy of an instanced entry, from 0. Baked only, with REDbridge 0.25.0 or later.
  --alone            removals add: the entry alone, without what lies at its place.

Exit code: 0 when nothing stops a bake or the removals were done, 1 for errors or refusals, 2 for a command that cannot be read.`;
var UsageError = class extends Error {
};
function readArgs(argv) {
  const [command, ...rest] = argv;
  if (command !== "check" && command !== "bake") throw new UsageError(command ? `${command} is not a command: check, bake or removals.` : "Name a command: check, bake or removals.");
  const o = { command, scene: "", pack: false, dryRun: false, json: false, overlap: 0.98, offline: false };
  const flags = { "--pack": "pack", "--dry-run": "dryRun", "--json": "json", "--offline": "offline" };
  const values = { "--out": "out", "--project": "project", "--name": "name", "--archive": "archive", "--root": "root", "--bridge": "bridge", "--game": "game" };
  const seen = /* @__PURE__ */ new Set();
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a in flags) o[flags[a]] = true;
    else if (a in values || a === "--overlap") {
      const v = rest[++i];
      if (v === void 0 || v.startsWith("--")) throw new UsageError(`${a} needs a value.`);
      if (seen.has(a)) throw new UsageError(a === "--archive" || a === "--root" ? `${a} was given twice: REDbridge looks in one ${a === "--archive" ? "mod archive" : "folder"} at a time.` : `${a} was given twice.`);
      seen.add(a);
      if (a === "--overlap") {
        o.overlap = v === "off" ? void 0 : Number(v);
        if (o.overlap !== void 0 && !(o.overlap > 0 && o.overlap <= 1)) throw new UsageError("--overlap takes a share above 0 and up to 1, or off.");
      } else o[values[a]] = v;
    } else if (a.startsWith("--")) throw new UsageError(`${a} is not an option.`);
    else if (o.scene) throw new UsageError(`One scene at a time: ${o.scene} and ${a} were both given.`);
    else o.scene = a;
  }
  if (!o.scene) throw new UsageError("Name the scene file.");
  if (o.command === "bake") {
    if (o.offline) throw new UsageError("--offline is for check: a bake needs REDbridge.");
    if (!o.out === !o.project) throw new UsageError("bake needs where to write: --out <folder> or --project <path>, one of them.");
    if (o.pack && !o.out) throw new UsageError("--pack goes with --out. A project is packed by REDcode or WolvenKit, which know its settings.");
  } else if (o.out || o.project || o.pack || o.dryRun) throw new UsageError("--out, --project, --pack and --dry-run are for bake.");
  if (o.name && !o.pack) throw new UsageError("--name goes with --pack.");
  return o;
}
function projectOf(given) {
  const full = path4.resolve(given);
  const dir = /\.cpmodproj$/i.test(full) ? path4.dirname(full) : full;
  const source = path4.join(dir, "source");
  return { name: path4.basename(dir), dir, archive: path4.join(source, "archive"), raw: path4.join(source, "raw"), resources: path4.join(source, "resources") };
}
async function run(o) {
  const started = Date.now();
  const file = path4.resolve(o.scene);
  const report = { edgebuilder: "0.14.3", command: o.command, ok: false, scene: { file }, counts: {}, errors: [], warnings: [], dropped: [], needs: [], checked: "file", written: [], ms: {} };
  const stop = (code, text) => {
    report.errors.push({ code, text });
    return report;
  };
  let data;
  try {
    data = JSON.parse(fs4.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch (err) {
    return stop("unreadable", `The scene file could not be read: ${err.message}`);
  }
  const first = checkSceneData(data);
  report.errors.push(...first.errors);
  report.warnings.push(...first.warnings);
  report.dropped.push(...first.dropped);
  if (data && typeof data === "object") {
    const objects2 = Array.isArray(data.objects) ? data.objects : [];
    report.scene = { file, name: typeof data.name === "string" ? data.name : void 0, slug: typeof data.name === "string" ? slugOf(data.name) : void 0, ...typeof data.id === "string" && data.id ? { id: data.id } : {}, format: data.format, ...data.generator ? { generator: data.generator } : {} };
    for (const obj of objects2) if (obj && typeof obj.kind === "string") report.counts[obj.kind] = (report.counts[obj.kind] ?? 0) + 1;
  }
  if (report.errors.length) return report;
  const objects = data.objects;
  const edits = editsOf(data);
  const { removals } = bakeRemovals(edits);
  if (edits.length) report.counts.worldEdits = edits.length;
  report.scene.hash = bakeHash(objects, edits);
  if (o.offline) {
    report.warnings.push({ code: "not-checked", text: "--offline: files, appearances, collision data and overlaps were not checked." });
    report.ok = true;
    return report;
  }
  const exe = findBridge(o.bridge ?? process.env.EDGEBUILDER_BRIDGE);
  if (o.bridge && exe !== o.bridge) return stop("no-redbridge", `${o.bridge} is not there.`);
  if (!exe) return stop("no-redbridge", "REDbridge was not found: name it with --bridge or EDGEBUILDER_BRIDGE, or fetch it with EDGEdeck (Get REDbridge). check --offline looks at the file alone.");
  const named = o.game ?? (process.env.EDGEBUILDER_GAME || void 0);
  const game = named ?? findGame();
  if (!isGameFolder(game)) return stop("no-game", `The game was not found${named ? ` in ${named}` : " in Steam's libraries or GOG's folders"}: name its folder with --game or EDGEBUILDER_GAME.`);
  const from = { ...o.archive ? { archive: path4.resolve(o.archive) } : {}, ...o.root ? { root: path4.resolve(o.root) } : {} };
  for (const [what, p] of Object.entries(from)) if (!fs4.existsSync(p)) return stop("usage", `--${what}: ${p} is not there.`);
  const target = o.project ? projectOf(o.project) : o.out ? projectOf(o.out) : void 0;
  if (o.project && !fs4.existsSync(target.dir)) return stop("usage", `--project: ${target.dir} is not there.`);
  if (o.project && !from.root && fs4.existsSync(target.archive)) from.root = target.archive;
  const bridge = new BridgeClient(exe, game);
  bridge.start();
  try {
    let t = Date.now();
    const info = await bridge.info();
    report.ms.start = Date.now() - t;
    report.redbridge = { version: info.version, exe, game: info.gameDir };
    if (!info.gameLoaded) return stop("no-game", `REDbridge did not load the game from ${game}.`);
    t = Date.now();
    const paths = [...new Map(objects.filter((x) => x.resource && (x.kind === "mesh" || x.kind === "entity")).map((x) => [collisionKey(x.resource), x.resource.replace(/\//g, "\\")])).values()];
    const infos = /* @__PURE__ */ new Map();
    for (let i = 0; i < paths.length; i += 200) {
      const chunk = paths.slice(i, i + 200);
      const answers = await bridge.meshInfoMany(chunk, from);
      answers.forEach((a, n) => infos.set(collisionKey(chunk[n]), a));
    }
    report.ms.files = Date.now() - t;
    report.checked = "files";
    const where = [from.archive ? path4.basename(from.archive) : "", from.root ? from.root : "", "the game's archives"].filter(Boolean).join(", nor in ");
    const files = checkFiles(objects, infos, where);
    report.errors.push(...files.errors);
    report.warnings.push(...files.warnings);
    report.needs = files.needs;
    if (o.overlap !== void 0) {
      const pairs = findOverlaps(objects, (x) => x.bounds ?? infos.get(collisionKey(x.resource))?.bounds ?? void 0, o.overlap);
      report.warnings.push(...overlapFindings(pairs, objects, o.overlap));
    }
    if (removals.length && !atLeast(info.version, [0, 16, 0])) report.errors.push({ code: "redbridge-old", text: `REDbridge ${info.version} cannot bake removals: it needs 0.16.0 or later.` });
    else if (needsPartRemovals(removals) && !atLeast(info.version, [0, 25, 0])) report.errors.push({ code: "redbridge-old", text: `REDbridge ${info.version} would remove whole entries where one copy or one collision piece is asked: it needs 0.25.0 or later.` });
    if (o.project) for (const p of replacedSectors(target, edits)) report.warnings.push({ code: "sector-replaced", text: `The project has its own ${path4.win32.basename(p)}, which replaces the game's: ArchiveXL refuses the removals in it and removes nothing there.` });
    if (report.errors.length) return report;
    if (o.command === "check") {
      report.ok = true;
      return report;
    }
    const slug = report.scene.slug;
    const { scene: input } = bakeInput(data.name, data.game, data.groups ?? [], solidForBake(objects, files.noCollision));
    const wouldWrite = (input.objects.length ? bakeFilesOf(slug) : bakeFilesOf(slug).slice(2)).map((rel) => path4.join(target.dir, ...rel.split("/")));
    if (o.dryRun) {
      report.dryRun = true;
      report.written = wouldWrite;
      report.nodes = input.objects.length;
      report.removals = removals.length;
      report.ok = true;
      return report;
    }
    t = Date.now();
    let built;
    try {
      fs4.mkdirSync(target.dir, { recursive: true });
      built = await bridge.sectorBuild({ project: target.dir, scene: input, ...from, ...removals.length ? { removals } : {} });
    } catch (err) {
      return stop("redbridge", `REDbridge refused the bake: ${err.message}`);
    }
    report.ms.bake = Date.now() - t;
    const said = /the scene's bounds are used|has no collision data|solid is for a mesh/;
    report.warnings.push(...groupBridgeWarnings(built.warnings.filter((w) => !said.test(w))));
    for (const r of built.refused ?? []) report.warnings.push({ code: "removal-refused", text: `A removal was not written (${path4.win32.basename(r.sector)} entry ${r.index}): ${r.why}` });
    if (!built.xl) return stop("redbridge", "Nothing was written.");
    const xl = built.blockPath ? settleXl(built.xl, built.name, built.blockPath) : built.xl;
    const gone = (built.removed ?? []).filter((r) => !r.proxyOf).length;
    const record = {
      slug: built.name,
      name: data.name,
      file,
      hash: report.scene.hash,
      objects: built.nodes,
      ...built.removed?.length ? { removals: gone, standIns: built.removed.length - gone } : {},
      date: (/* @__PURE__ */ new Date()).toISOString(),
      bridge: info.version,
      box: built.streamingBox ?? void 0,
      needs: files.needs
    };
    writeRecord(target, record);
    if (o.project) forgetInNote(target.dir, built.name);
    report.written = [built.sector, built.block, xl, path4.join(target.raw, "edgebuilder", `${built.name}.bake.json`)].filter((f) => !!f);
    report.nodes = built.nodes;
    report.removals = gone;
    report.streamingBox = built.streamingBox;
    if (o.pack) {
      t = Date.now();
      const outDir = path4.join(target.dir, "packed", "archive", "pc", "mod");
      if (fs4.existsSync(target.archive)) {
        try {
          report.packed = await bridge.call("project.pack", { dir: target.archive, outDir, modName: slugOf(o.name ?? data.name) });
        } catch (err) {
          return stop("redbridge", `REDbridge could not pack the bake: ${err.message}`);
        }
        report.written.push(report.packed.archive);
      } else fs4.mkdirSync(outDir, { recursive: true });
      const xlDir = path4.join(target.resources, "archive", "pc", "mod");
      for (const name of fs4.existsSync(xlDir) ? fs4.readdirSync(xlDir) : []) {
        if (!name.toLowerCase().endsWith(".xl")) continue;
        fs4.copyFileSync(path4.join(xlDir, name), path4.join(outDir, name));
        report.written.push(path4.join(outDir, name));
      }
      report.ms.pack = Date.now() - t;
    }
    report.ok = true;
    return report;
  } catch (err) {
    const tail = bridge.log.slice(-6).join(" | ");
    return stop("redbridge", `REDbridge failed: ${err.message}${tail ? ` (${tail.slice(0, 600)})` : ""}`);
  } finally {
    bridge.stop();
    report.ms.total = Date.now() - started;
  }
}
function readRemovalArgs(rest) {
  const [sub2, ...args] = rest;
  if (sub2 !== "list" && sub2 !== "add" && sub2 !== "drop") throw new UsageError(sub2 ? `removals ${sub2} is not a command: list, add or drop.` : "removals needs list, add or drop.");
  const o = { sub: sub2, scene: "", alone: false, json: false };
  const seen = /* @__PURE__ */ new Set();
  const whole = (a, v) => {
    if (!/^\d+$/.test(v)) throw new UsageError(`${a} takes a whole number from 0.`);
    return Number(v);
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--json") o.json = true;
    else if (a === "--alone") o.alone = true;
    else if (["--scene", "--sector", "--entry", "--copy", "--archive", "--root", "--bridge", "--game"].includes(a)) {
      const v = args[++i];
      if (v === void 0 || v.startsWith("--")) throw new UsageError(`${a} needs a value.`);
      if (seen.has(a)) throw new UsageError(`${a} was given twice.`);
      seen.add(a);
      if (a === "--entry") o.entry = whole(a, v);
      else if (a === "--copy") o.copy = whole(a, v);
      else o[a.slice(2)] = v;
    } else throw new UsageError(a.startsWith("--") ? `${a} is not an option of removals.` : `${a}: removals takes its scene as --scene <file>.`);
  }
  if (!o.scene) throw new UsageError("removals needs --scene <file>.");
  if (sub2 !== "list" && (!o.sector || o.entry === void 0)) throw new UsageError(`removals ${sub2} needs --sector <path> and --entry <n>.`);
  if (sub2 === "list" && (o.entry !== void 0 || o.copy !== void 0)) throw new UsageError("removals list takes --sector alone, not --entry or --copy.");
  if (o.alone && sub2 !== "add") throw new UsageError("--alone goes with removals add.");
  if ((o.archive || o.root || o.bridge || o.game) && sub2 !== "add") throw new UsageError("--archive, --root, --bridge and --game go with removals add: list and drop need no REDbridge.");
  if (o.sector) o.sector = o.sector.replace(/\//g, "\\");
  return o;
}
function nameFromFile(file) {
  const base = path4.basename(file).replace(/\.scene\.json$/i, "").replace(/\.json$/i, "").replace(/[_-]+/g, " ").trim() || "Removals";
  return base.charAt(0).toUpperCase() + base.slice(1);
}
function keepUnread(data, edits) {
  const read = new Set(editsOf(data));
  const unread = (Array.isArray(data.worldEdits) ? data.worldEdits : []).filter((e) => !read.has(e));
  return [...edits, ...unread];
}
function writeScene(file, data) {
  data.format = formatOf(data.objects ?? [], data.worldEdits);
  if (!data.worldEdits?.length) delete data.worldEdits;
  const temp = `${file}.${process.pid}.tmp`;
  fs4.writeFileSync(temp, `${JSON.stringify(data, null, 2)}
`, "utf8");
  fs4.renameSync(temp, file);
}
async function runRemovals(o) {
  const file = path4.resolve(o.scene);
  const report = { edgebuilder: "0.14.3", command: `removals ${o.sub}`, ok: false, scene: { file }, done: [], refused: [], errors: [], warnings: [] };
  const stop = (code, text) => {
    report.errors.push({ code, text });
    return report;
  };
  let data;
  if (fs4.existsSync(file)) {
    try {
      data = JSON.parse(fs4.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    } catch (err) {
      return stop("unreadable", `The scene file could not be read: ${err.message}`);
    }
    const first = checkSceneData(data);
    if (first.errors.length) {
      report.errors.push(...first.errors);
      return report;
    }
  } else if (o.sub === "add") {
    if (!fs4.existsSync(path4.dirname(file))) return stop("usage", `--scene: its folder ${path4.dirname(file)} is not there.`);
    data = { format: 3, name: nameFromFile(file), id: newSceneId(), groups: [], objects: [], worldEdits: [] };
    report.scene.created = true;
  } else return stop("no-scene", `${file} is not there.`);
  report.scene.name = data.name;
  if (data.id) report.scene.id = data.id;
  const edits = editsOf(data);
  if (o.sub === "list") {
    report.removals = listRemovals(edits, o.sector);
    report.kinds = removeRules();
    report.perCopy = true;
    report.ok = true;
    return report;
  }
  if (o.sub === "drop") {
    const r = dropRemoval(edits, o.sector, o.entry, o.copy);
    report.done = r.done;
    report.refused = r.refused;
    if (r.done.length) {
      data.worldEdits = keepUnread(data, edits);
      writeScene(file, data);
    }
    report.ok = !r.refused.length;
    return report;
  }
  const exe = findBridge(o.bridge ?? process.env.EDGEBUILDER_BRIDGE);
  if (o.bridge && exe !== o.bridge) return stop("no-redbridge", `${o.bridge} is not there.`);
  if (!exe) return stop("no-redbridge", "REDbridge was not found: name it with --bridge or EDGEBUILDER_BRIDGE, or fetch it with EDGEdeck (Get REDbridge).");
  const named = o.game ?? (process.env.EDGEBUILDER_GAME || void 0);
  const game = named ?? findGame();
  if (!isGameFolder(game)) return stop("no-game", `The game was not found${named ? ` in ${named}` : " in Steam's libraries or GOG's folders"}: name its folder with --game or EDGEBUILDER_GAME.`);
  const from = { ...o.archive ? { archive: path4.resolve(o.archive) } : {}, ...o.root ? { root: path4.resolve(o.root) } : {} };
  for (const [what, p] of Object.entries(from)) if (!fs4.existsSync(p)) return stop("usage", `--${what}: ${p} is not there.`);
  const bridge = new BridgeClient(exe, game);
  bridge.start();
  try {
    const info = await bridge.info();
    report.redbridge = { version: info.version, exe, game: info.gameDir };
    if (!info.gameLoaded) return stop("no-game", `REDbridge did not load the game from ${game}.`);
    let items;
    try {
      items = (await bridge.call("sector.nodes", { path: o.sector, bounds: true, ...from })).items ?? [];
    } catch (err) {
      return stop("no-sector", `REDbridge could not read ${o.sector}: ${err.message}`);
    }
    const item = items.find((i) => i.index === o.entry);
    if (!item) return stop("no-entry", `${path4.win32.basename(o.sector)} has no entry ${o.entry} (it has ${items.length}, from 0).`);
    const others = [];
    const around = o.alone ? void 0 : boxAround(boxesOf(item, o.copy));
    for (const s of around ? collisionSectors(o.sector, around) : []) {
      try {
        others.push({ sector: s, items: (await bridge.call("sector.nodes", { path: s, bounds: true })).items ?? [] });
      } catch {
      }
    }
    const r = addRemoval(edits, item, items, o.sector, { copy: o.copy, alone: o.alone, others });
    report.done = r.done;
    report.refused = r.refused;
    if (r.done.length) {
      data.worldEdits = keepUnread(data, edits);
      writeScene(file, data);
      const touched = edits.find((e) => e.id === r.done[0].id);
      if (touched && needsPartRemovals(bakeRemovals([touched]).removals) && !atLeast(info.version, [0, 25, 0]))
        report.warnings.push({ code: "redbridge-old", text: `A bake of this removal needs REDbridge 0.25.0 or later (one copy or collision pieces); this one is ${info.version}.` });
    }
    report.ok = !r.refused.length;
    return report;
  } catch (err) {
    return stop("redbridge", `REDbridge failed: ${err.message}`);
  } finally {
    bridge.stop();
  }
}
function removalText(r) {
  const lines = [`${r.scene.name ?? path4.basename(r.scene.file)}${r.scene.created ? " (made now)" : ""}`];
  if (r.redbridge) lines.push(`REDbridge ${r.redbridge.version}, game in ${r.redbridge.game}`);
  for (const e of r.errors) lines.push(`  [${e.code}] ${e.text}`);
  for (const d of r.done) lines.push(`  ${d.did}: ${d.id} (${path4.win32.basename(d.sector)} entry ${d.entry}${d.copy !== void 0 ? `, copy ${d.copy}` : ""}${d.parts ? `, with ${d.parts} part${d.parts === 1 ? "" : "s"}` : ""})`);
  for (const x of r.refused) lines.push(`  refused [${x.code}]: ${path4.win32.basename(x.sector)} entry ${x.entry}${x.copy !== void 0 ? `, copy ${x.copy}` : ""}: ${x.why}`);
  for (const w of r.warnings) lines.push(`  [${w.code}] ${w.text}`);
  if (r.removals) {
    lines.push(`${r.removals.length} removal${r.removals.length === 1 ? "" : "s"}:`);
    for (const x of r.removals) lines.push(`  ${x.id}: ${x.label}, ${path4.win32.basename(x.sector) || x.sectorHash} entry ${x.entry}${x.instances ? `, copies ${x.instances.join(", ")} of ${x.copies ?? "?"}` : x.copies ? `, all ${x.copies} copies` : ""}${x.parts.length ? `, ${x.parts.length} part${x.parts.length === 1 ? "" : "s"}` : ""}`);
  }
  if (r.ok && !r.done.length && !r.removals) lines.push("  Nothing to do.");
  return lines.join("\n");
}
function findGame() {
  const dirs = [];
  for (const steam of [path4.join(process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)", "Steam"), path4.join(process.env.ProgramFiles ?? "C:\\Program Files", "Steam")]) {
    dirs.push(path4.join(steam, "steamapps", "common", "Cyberpunk 2077"));
    try {
      const vdf = fs4.readFileSync(path4.join(steam, "steamapps", "libraryfolders.vdf"), "utf8");
      for (const m of vdf.matchAll(/"path"\s+"([^"]+)"/g)) dirs.push(path4.join(m[1].replace(/\\\\/g, "\\"), "steamapps", "common", "Cyberpunk 2077"));
    } catch {
    }
  }
  for (const drive of ["C", "D", "E", "F"]) dirs.push(`${drive}:\\GOG Games\\Cyberpunk 2077`, `${drive}:\\Program Files (x86)\\GOG Galaxy\\Games\\Cyberpunk 2077`);
  return dirs.find(isGameFolder);
}
function atLeast(version, min) {
  const v = version.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < min.length; i++) if ((v[i] ?? 0) !== min[i]) return (v[i] ?? 0) > min[i];
  return true;
}
function textOf(r) {
  const lines = [];
  const many = (n, one, more = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : more}`;
  const s = r.scene;
  const counts = Object.entries(r.counts).map(([k, n]) => `${n.toLocaleString("en-US")} ${k}`).join(", ");
  lines.push(`${s.name ?? path4.basename(s.file)}${s.format ? ` (format ${s.format})` : ""}${counts ? `: ${counts}` : ""}`);
  if (r.redbridge) lines.push(`REDbridge ${r.redbridge.version}, game in ${r.redbridge.game}`);
  const show = (title, list) => {
    if (!list.length) return;
    lines.push("", `${title}:`);
    for (const f of list) {
      const ids = f.ids ?? [];
      const pairs = f.code === "overlap" || f.code === "same-place";
      const n = pairs ? "" : ids.length > 1 ? `${ids.length.toLocaleString("en-US")} objects: ` : ids.length === 1 ? `${ids[0]}: ` : "";
      const files = f.files?.length ? `${f.files.length.toLocaleString("en-US")} file${f.files.length === 1 ? "" : "s"}, ` : "";
      lines.push(`  [${f.code}] ${f.file ? `${f.file}: ` : ""}${files}${n}${f.text}`);
      if (f.files?.length) lines.push(`      ${f.files.slice(0, 3).join(", ")}${f.files.length > 3 ? `, and ${f.files.length - 3} more` : ""}`);
      if (ids.length > 1 || pairs && ids.length) lines.push(`      ${ids.slice(0, 6).join(", ")}${ids.length > 6 ? `, and ${ids.length - 6} more` : ""}`);
    }
  };
  show(many(r.errors.length, "error"), r.errors);
  show(many(r.warnings.length, "kind of warning", "kinds of warning"), r.warnings);
  if (r.dropped.length) {
    lines.push("", `Left out of a bake (${r.dropped.length}):`);
    const byWhy = /* @__PURE__ */ new Map();
    for (const d of r.dropped) byWhy.set(d.why, [...byWhy.get(d.why) ?? [], d.id]);
    for (const [why, ids] of byWhy) lines.push(`  ${ids.slice(0, 6).join(", ")}${ids.length > 6 ? `, and ${ids.length - 6} more` : ""}: ${why}`);
  }
  if (r.needs.length) lines.push("", `The game needs the mod with ${many(r.needs.length, "file")} that ${r.needs.length === 1 ? "is" : "are"} not on this PC: ${r.needs.slice(0, 4).join(", ")}${r.needs.length > 4 ? `, and ${r.needs.length - 4} more` : ""}`);
  if (r.written.length) {
    lines.push("", r.dryRun ? "A bake would write:" : "Written:");
    for (const f of r.written) lines.push(`  ${f}`);
  }
  if (r.nodes !== void 0) lines.push("", `${r.dryRun ? "Would bake" : "Baked"} ${many(r.nodes, "object")}${r.removals ? ` and ${many(r.removals, "removal")}` : ""}${r.ms.bake ? ` in ${(r.ms.bake / 1e3).toFixed(1)} s` : ""}.`);
  if (r.streamingBox) lines.push(`Streaming box: ${r.streamingBox.max.map((v, i) => Math.round(v - r.streamingBox.min[i])).join(" x ")} m.`);
  lines.push("", r.ok ? r.command === "check" ? "Nothing stops a bake." : r.dryRun ? "Nothing was written (--dry-run)." : "Done." : "Stopped: see the errors above.");
  return lines.join("\n");
}
async function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes("--help") || argv.includes("-h")) {
    console.log(Usage);
    return argv.length ? 0 : 2;
  }
  if (argv.includes("--version")) {
    console.log("0.14.3");
    return 0;
  }
  if (argv[0] === "removals") {
    let ro;
    try {
      ro = readRemovalArgs(argv.slice(1));
    } catch (err) {
      if (!(err instanceof UsageError)) throw err;
      if (argv.includes("--json")) console.log(JSON.stringify({ edgebuilder: "0.14.3", ok: false, errors: [{ code: "usage", text: err.message }] }, null, 2));
      else console.error(`${err.message}

${Usage}`);
      return 2;
    }
    const r = await runRemovals(ro);
    console.log(ro.json ? JSON.stringify(r, null, 2) : removalText(r));
    return r.ok ? 0 : r.errors.some((e) => e.code === "usage") ? 2 : 1;
  }
  let options;
  try {
    options = readArgs(argv);
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    if (argv.includes("--json")) console.log(JSON.stringify({ edgebuilder: "0.14.3", ok: false, errors: [{ code: "usage", text: err.message }] }, null, 2));
    else console.error(`${err.message}

${Usage}`);
    return 2;
  }
  const report = await run(options);
  console.log(options.json ? JSON.stringify(report, null, 2) : textOf(report));
  return report.ok ? 0 : report.errors.some((e) => e.code === "usage") ? 2 : 1;
}
main().then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    console.error(err);
    process.exitCode = 1;
  }
);
