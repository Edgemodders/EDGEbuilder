// The scene: the objects placed so far, in EDGEbuilder's scene format 1 (format 2 when it holds a
// person, B3c; format 3 when it changes the game's own world, D1), saved after every change.
// The preview entities in the game are not the truth; this file is. See docs/scene.md.

import { randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { freshId, pruneGroups } from "./arrange";
import type { SceneGroup, SceneObject, SceneTransform, WorldEdit } from "./protocol";
import { readPath } from "./paths";
import { editsDiff, readableEdits } from "./worldedits";

export interface SceneFile {
  /** 3 when the scene changes the game's own world (`worldEdits`, D1); 2 when it holds a person (the `npc` kind, B3c); 1 otherwise, as before. */
  format: 1 | 2 | 3;
  name: string;
  /** The scene's own id, made at its first save and never changed; Save as makes a new one. Optional: older files have none until saved. */
  id?: string;
  game?: string;
  /** The program that wrote the file (G1), kept as it came. */
  generator?: { name: string; [more: string]: unknown };
  groups: SceneGroup[];
  objects: Omit<SceneObject, "entityId">[];
  /** Format 3: what the scene does to the game's own objects (D1: removals). */
  worldEdits?: WorldEdit[];
}

/** The scene at one moment, without previews: what Undo goes back to. */
export interface SceneState {
  objects: Omit<SceneObject, "entityId">[];
  groups: SceneGroup[];
  worldEdits: WorldEdit[];
  /** What was selected then, for Undo to select again when nothing it changes is still there to show. */
  selected?: string[];
}

/** Reads a scene file, or throws why it is not one EDGEbuilder can open. */
export function readSceneFile(file: string): SceneFile {
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as SceneFile;
  if (!knownFormat(data)) throw new Error(`not a format 1, 2 or 3 scene`);
  return data;
}

/**
 * The scene as REDnode's own reader takes it (world.load reads formats 1 and 2): without its world
 * edits, which EDGEbuilder applies itself. Its objects are unchanged.
 */
export function forReader(data: SceneFile): SceneFile {
  const { worldEdits: _edits, ...rest } = data;
  // Paths (B3e) are data for tools, nothing REDnode places: the reader does not know the kind.
  const objects = rest.objects.filter((o) => o.kind !== "path");
  return { ...rest, objects, format: objects.some((o) => o.kind === "npc") ? 2 : 1 };
}

/** The format a scene is written as: 3 with world edits or a path (the draft), 2 with a person, else 1. */
export function formatOf(objects: { kind: string }[], worldEdits: unknown[] | undefined): 1 | 2 | 3 {
  if (worldEdits?.length || objects.some((o) => o.kind === "path")) return 3;
  return objects.some((o) => o.kind === "npc") ? 2 : 1;
}

/** A new scene id: 16 hex digits, as a Library bake's. */
export function newSceneId(): string {
  return randomBytes(8).toString("hex");
}

export class Scene {
  name = "Working scene";
  /** Kept from the file, or made at the first save (`save`); Save as clears it for a new one. */
  id: string | undefined;
  /** The game version the file says it was made against; kept, not set (B3-2). */
  game: string | undefined;
  /** The program that wrote the file, when one did (G1); kept, not set. */
  generator: SceneFile["generator"];
  objects: SceneObject[] = [];
  groups: SceneGroup[] = [];
  /** D1: the game's own objects this scene removes. */
  worldEdits: WorldEdit[] = [];

  /** The file the scene is saved to after every change; another scene opened (B3-2) changes it. */
  constructor(public file: string) {}

  /** Where an unreadable scene file was moved, so the next save does not overwrite it. */
  setAside: string | undefined;

  load(): boolean {
    let text: string;
    try {
      text = fs.readFileSync(this.file, "utf8");
    } catch {
      return false; // no scene yet
    }
    try {
      const data = JSON.parse(text) as SceneFile;
      if (!knownFormat(data)) throw new Error(`not a format 1, 2 or 3 scene`);
      this.take(data);
      return true;
    } catch (err) {
      // A damaged or hand-edited file: keep it beside, start empty, and let the mod say so.
      this.setAside = `${this.file}.unreadable-${new Date().toISOString().replace(/[:.]/g, "-")}`;
      try {
        fs.renameSync(this.file, this.setAside);
      } catch {
        this.setAside = undefined;
      }
      this.loadError = (err as Error).message;
      return false;
    }
  }

  loadError: string | undefined;

  /** Makes this the scene in `data`, saved to `file` from now on. */
  take(data: SceneFile, file = this.file): void {
    this.file = file;
    this.name = data.name || path.basename(file).replace(/\.scene\.json$/i, "");
    this.id = typeof data.id === "string" && data.id ? data.id : undefined;
    this.game = typeof data.game === "string" ? data.game : undefined;
    this.generator = data.generator && typeof data.generator === "object" ? JSON.parse(JSON.stringify(data.generator)) : undefined;
    this.objects = data.objects.map((o) => JSON.parse(JSON.stringify(o)) as SceneObject);
    // A path's points as EDGEbuilder reads them: a broken point is left out, not the whole scene.
    for (const o of this.objects) if (o.kind === "path") o.path = readPath(o.path) ?? { points: [] };
    this.groups = Array.isArray(data.groups) ? data.groups.map((g) => ({ id: g.id, name: g.name, parent: g.parent ?? null })) : [];
    // An object in a group the file does not have stands on its own.
    for (const o of this.objects) if (o.group && !this.groups.some((g) => g.id === o.group)) delete o.group;
    this.worldEdits = readableEdits(data.worldEdits).map((e) => JSON.parse(JSON.stringify(e)));
  }

  /** The scene as its file keeps it. */
  data(): SceneFile {
    return {
      format: formatOf(this.objects, this.worldEdits),
      name: this.name,
      ...(this.id ? { id: this.id } : {}),
      ...(this.game ? { game: this.game } : {}),
      ...(this.generator ? { generator: this.generator } : {}),
      groups: this.groups,
      objects: this.objects.map(({ entityId: _live, ...rest }) => rest),
      ...(this.worldEdits.length ? { worldEdits: this.worldEdits } : {}),
    };
  }

  /** Called after each save, for the service's scene-changed event. */
  onSave: (() => void) | undefined;

  /** No file: the scene was closed, and nothing is open. */
  save(): void {
    if (!this.file) return;
    this.id ??= newSceneId();
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify(this.data(), null, 2));
    this.onSave?.();
  }

  /** A new object; `record` for a person (the `npc` kind), whose id comes from the record's name. */
  add(kind: SceneObject["kind"], resource: string | undefined, transform: SceneTransform, appearance?: string, record?: string): SceneObject {
    const from = resource ? path.basename(resource).replace(/\.[^.]+$/, "") : record ? record.replace(/^Character\./i, "") : "";
    const base = from ? from.replace(/[^a-z0-9_-]+/gi, "_").toLowerCase() : kind;
    const id = freshId(base, new Set(this.objects.map((o) => o.id)));
    const o: SceneObject = { id, kind, ...(resource ? { resource } : {}), ...(record ? { record } : {}), appearance, transform };
    this.objects.push(o);
    this.save();
    return o;
  }

  remove(id: string): SceneObject | undefined {
    const i = this.objects.findIndex((o) => o.id === id);
    if (i < 0) return undefined;
    const [gone] = this.objects.splice(i, 1);
    pruneGroups(this.objects, this.groups);
    this.save();
    return gone;
  }

  /** A copy of the scene as it is now, for Undo. */
  state(): SceneState {
    return JSON.parse(JSON.stringify({ objects: this.objects.map(({ entityId: _live, ...rest }) => rest), groups: this.groups, worldEdits: this.worldEdits }));
  }

  /**
   * Puts the scene back to `s`, keeping the previews of objects that are still there (by id). Returns
   * what the mod has to do: spawn objects that came back, spawn again those whose file, appearance or
   * scale changed, move those that moved, and remove the previews of objects that are gone; and the
   * world edits to apply (`hide`) and to take back (`show`).
   */
  restore(s: SceneState): { spawn: SceneObject[]; respawn: SceneObject[]; move: SceneObject[]; gone: SceneObject[]; hide: WorldEdit[]; show: WorldEdit[] } {
    const before = new Map(this.objects.map((o) => [o.id, o]));
    const edits = editsDiff(this.worldEdits, s.worldEdits ?? []);
    this.worldEdits = JSON.parse(JSON.stringify(s.worldEdits ?? []));
    const out = { spawn: [] as SceneObject[], respawn: [] as SceneObject[], move: [] as SceneObject[], gone: [] as SceneObject[], ...edits };
    this.objects = s.objects.map((saved) => {
      const o: SceneObject = JSON.parse(JSON.stringify(saved));
      const was = before.get(o.id);
      before.delete(o.id);
      // Back in the scene: spawn it. Still there without a preview (a save loaded): Rebuild brings it.
      if (!was) out.spawn.push(o);
      if (!was?.entityId) return o;
      o.entityId = was.entityId;
      const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
      if (was.kind !== o.kind || was.resource !== o.resource || was.record !== o.record || was.appearance !== o.appearance || !same(was.transform.scale, o.transform.scale)) out.respawn.push(o);
      else if (!same(was.transform.position, o.transform.position) || !same(was.transform.rotation, o.transform.rotation)) out.move.push(o);
      return o;
    });
    out.gone = [...before.values()].filter((o) => o.entityId);
    this.groups = JSON.parse(JSON.stringify(s.groups));
    this.save();
    return out;
  }

  get(id: string | undefined): SceneObject | undefined {
    return id ? this.objects.find((o) => o.id === id) : undefined;
  }

  /** Forgets every preview: after a save loads, the entities are gone. */
  forgetPreviews(): void {
    for (const o of this.objects) delete o.entityId;
  }

  /** Clear scene: its objects and groups go. Its world edits stay: they are not objects, and Restore takes each back. */
  clear(): void {
    this.objects = [];
    this.groups = [];
    this.save();
  }
}

/** Format 1, 2 (format 1 plus the `npc` kind) or 3 (plus `worldEdits`), docs/scene.md, with an objects list. */
function knownFormat(data: SceneFile): boolean {
  return (data.format === 1 || data.format === 2 || data.format === 3) && Array.isArray(data.objects);
}

/** A quaternion for a turn around the vertical axis, in degrees. */
export function yawToQuaternion(yawDegrees: number): [number, number, number, number] {
  const half = (yawDegrees * Math.PI) / 360;
  return [0, 0, Math.sin(half), Math.cos(half)];
}

/** The yaw of a quaternion that only turns around the vertical axis, in degrees. */
export function quaternionToYaw(q: [number, number, number, number]): number {
  return (2 * Math.atan2(q[2], q[3]) * 180) / Math.PI;
}
