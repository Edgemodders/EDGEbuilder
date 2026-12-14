// B2c: assets that are not the game's own. Installed mods' archives (archive\pc\mod, and REDmod's
// mods\<name>\archives), read through REDbridge's archive.openMod, and the loose files of the open
// REDcode project's source\archive, read from disk. An archive is read again only when its size or
// time changes; what was read is kept in the data folder beside the game's index.

import * as fs from "node:fs";
import * as path from "node:path";
import type { Bridge } from "./bridge";
import { kindOf } from "./index";
import type { AssetEntry, AssetInfo } from "./protocol";

interface CachedArchive {
  mod: string;
  size: number;
  mtime: number;
  entries: AssetEntry[];
  /** Its streaming sectors' paths, lowercased (a bake's), so a pick in one is read from this archive. Absent in caches before 0.14.1's test 36: read again. */
  sectors?: string[];
  /** What mesh.info said about its files, by path; forgotten with the archive's old version. */
  info?: Record<string, AssetInfo>;
}

/** Said when REDbridge is older than 0.12.0 and reads sizes from the game's archives only. */
export const NeedsNewerBridge = "Its size and appearances need REDbridge 0.12.0 or later (EDGEdeck: Get REDbridge); it can still be dropped, with a 1 m box for the gizmo.";

interface CacheFile {
  format: 1;
  archives: Record<string, CachedArchive>;
}

/** A mod archive in the game folder, and the mod it belongs to. */
export interface ModArchiveFile {
  file: string;
  mod: string;
}

/** Every .archive the game loads from mods: archive\pc\mod\*.archive, and each REDmod's archives folder. */
export function modArchives(gameDir: string): ModArchiveFile[] {
  const out: ModArchiveFile[] = [];
  const loose = path.join(gameDir, "archive", "pc", "mod");
  for (const f of list(loose)) if (f.toLowerCase().endsWith(".archive")) out.push({ file: path.join(loose, f), mod: f.slice(0, -".archive".length) });
  const redmods = path.join(gameDir, "mods");
  for (const m of list(redmods)) {
    const dir = path.join(redmods, m, "archives");
    for (const f of list(dir)) if (f.toLowerCase().endsWith(".archive")) out.push({ file: path.join(dir, f), mod: m });
  }
  return out;
}

/** The folders modArchives reads, for watching. */
export function modFolders(gameDir: string): string[] {
  return [path.join(gameDir, "archive", "pc", "mod"), path.join(gameDir, "mods")];
}

/** Whether a file is a streaming sector. */
export function isSectorPath(p: string): boolean {
  return p.toLowerCase().endsWith(".streamingsector");
}

/** A sector path as the index keeps it: backslashes, lowercased. */
export function sectorKey(p: string): string {
  return p.replace(/\//g, "\\").toLowerCase();
}

function list(dir: string): string[] {
  try {
    return fs.readdirSync(dir);
  } catch {
    return [];
  }
}

export class ModSources {
  /** By archive path. */
  private archives: Record<string, CachedArchive> = {};
  /** The open project's loose files. */
  project: AssetEntry[] = [];
  /** The project's source\archive, where its loose files are read from. */
  private projectRoot: string | undefined;
  /** What mesh.info said about the project's files, by file and its time: they change while the modder works. */
  private projectInfo = new Map<string, AssetInfo>();

  constructor(readonly cacheFile: string) {
    try {
      const data = JSON.parse(fs.readFileSync(cacheFile, "utf8")) as CacheFile;
      if (data.format === 1 && data.archives) this.archives = data.archives;
    } catch {
      // First run.
    }
  }

  get archiveCount(): number {
    return Object.keys(this.archives).length;
  }

  /** The open project's names (its own and its mod name), lowercased: its packed archive is named by one. */
  private projectNames = new Set<string>();

  /**
   * Every mod entry, then the project's. A file the project holds and its own packed archive (Import's
   * pack, REDcode's Pack and Play) also holds is one row: the project's, marked `inGame`.
   */
  entries(): AssetEntry[] {
    const out: AssetEntry[] = [];
    const key = (p: string) => p.replace(/\//g, "\\").toLowerCase();
    const inProject = new Set(this.project.map((e) => key(e.path)));
    const packed = new Set<string>();
    for (const [file, a] of Object.entries(this.archives)) {
      const own = this.projectNames.has(a.mod.toLowerCase()) || this.projectNames.has(path.basename(file).replace(/\.archive$/i, "").toLowerCase());
      for (const e of a.entries) {
        if (own && inProject.has(key(e.path))) packed.add(key(e.path));
        else out.push(e);
      }
    }
    for (const e of this.project) out.push(packed.has(key(e.path)) ? { ...e, source: { ...e.source!, inGame: true } } : e);
    return out;
  }

  get modAssets(): number {
    let n = 0;
    for (const a of Object.values(this.archives)) n += a.entries.length;
    return n;
  }

  /**
   * Reads the mod archives that are new or changed since last time and forgets the ones gone.
   * `isGamePath` says whether a path is one of the game's own files (a mod's file then replaces it).
   * Returns whether anything changed. One unreadable archive is skipped and named in `failed`.
   */
  async refreshMods(bridge: Bridge, files: ModArchiveFile[], isGamePath: (p: string) => boolean, progress?: (text: string) => void): Promise<{ changed: boolean; failed: string[] }> {
    let changed = false;
    const failed: string[] = [];
    const seen = new Set<string>();
    for (const { file, mod } of files) {
      seen.add(file);
      let stat: fs.Stats;
      try {
        stat = fs.statSync(file);
      } catch {
        continue;
      }
      const known = this.archives[file];
      if (known && known.size === stat.size && known.mtime === stat.mtimeMs && known.mod === mod && known.sectors) continue;
      progress?.(`Reading ${path.basename(file)}`);
      try {
        const archive = await bridge.openMod(file);
        const entries: AssetEntry[] = [];
        const sectors: string[] = [];
        for (const item of archive.items) {
          if (isSectorPath(item.name)) sectors.push(sectorKey(item.name));
          const kind = kindOf(item.name);
          if (!kind) continue;
          const entry: AssetEntry = { path: item.name, kind, size: item.size, source: { kind: "mod", name: mod, file } };
          if (isGamePath(item.name)) entry.replaces = true;
          entries.push(entry);
        }
        entries.sort((a, b) => a.path.localeCompare(b.path));
        this.archives[file] = { mod, size: stat.size, mtime: stat.mtimeMs, entries, sectors };
        changed = true;
      } catch (err) {
        failed.push(`${path.basename(file)}: ${(err as Error).message}`);
      }
    }
    for (const file of Object.keys(this.archives)) {
      if (!seen.has(file)) {
        delete this.archives[file];
        changed = true;
      }
    }
    if (changed) this.save();
    return { changed, failed };
  }

  /** Reads the meshes and entities among the project's loose files, as the game paths they will have once packed. */
  scanProject(project: { name: string; modName?: string; archive: string } | null, isGamePath: (p: string) => boolean): void {
    this.project = [];
    this.projectSectors.clear();
    if (project?.archive !== this.projectRoot) this.projectInfo.clear();
    this.projectRoot = project?.archive;
    this.projectNames = new Set([project?.name, project?.modName].filter((n): n is string => !!n).map((n) => n.toLowerCase()));
    if (!project) return;
    const walk = (dir: string, rel: string) => {
      let names: fs.Dirent[];
      try {
        names = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const d of names) {
        const full = path.join(dir, d.name);
        const gamePath = rel ? `${rel}\\${d.name}` : d.name;
        if (d.isDirectory()) walk(full, gamePath);
        else {
          if (isSectorPath(d.name)) this.projectSectors.add(sectorKey(gamePath));
          const kind = kindOf(d.name);
          if (!kind) continue;
          let size = 0;
          try {
            size = fs.statSync(full).size;
          } catch {
            // Gone already.
          }
          const entry: AssetEntry = { path: gamePath, kind, size, source: { kind: "project", name: project.name, file: full } };
          if (isGamePath(gamePath)) entry.replaces = true;
          this.project.push(entry);
        }
      }
    };
    walk(project.archive, "");
    this.project.sort((a, b) => a.path.localeCompare(b.path));
  }

  /** The project's streaming sectors (its bakes), as game paths lowercased. */
  private projectSectors = new Set<string>();

  /**
   * Where REDbridge reads a sector that is not the game's own: the mod archive that holds it (what the game
   * loads), else the project's loose files (a bake not packed yet); undefined for the game's sectors. Without
   * it, sector.nodes looks in the game's archives only and a bake's sector "is not in the loaded archives"
   * (found in game on 2026-12-14).
   */
  sectorSource(sectorPath: string): { archive: string } | { root: string } | undefined {
    const key = sectorKey(sectorPath);
    for (const [file, a] of Object.entries(this.archives)) if (a.sectors?.includes(key)) return { archive: file };
    if (this.projectRoot && this.projectSectors.has(key)) return { root: this.projectRoot };
    return undefined;
  }

  /**
   * The size and appearances of a mod's or the project's file, through REDbridge's mesh.info with
   * the archive or the project folder (REDbridge 0.12.0 and later), asked once per version of the file.
   * An older REDbridge answers with NeedsNewerBridge as the error.
   */
  async lookAt(bridge: Bridge, entry: AssetEntry): Promise<AssetInfo> {
    const from = entry.source;
    if (!from) throw new Error(`${entry.path} is a game file`);
    let cache: Record<string, AssetInfo> | Map<string, AssetInfo>;
    let key = entry.path;
    if (from.kind === "mod") {
      const archive = this.archives[from.file];
      if (!archive) return { appearances: [], error: `${from.name} is no longer installed` };
      cache = archive.info ??= {};
      const known = cache[key];
      if (known && !known.error && known.hasCollision !== undefined) return known;
    } else {
      let mtime = 0;
      try {
        mtime = fs.statSync(from.file).mtimeMs;
      } catch {
        return { appearances: [], error: `${entry.path} is no longer in the project` };
      }
      key = `${from.file}|${mtime}`;
      cache = this.projectInfo;
      const known = cache.get(key);
      if (known && !known.error && known.hasCollision !== undefined) return known;
    }
    let info: AssetInfo;
    try {
      const [r] = await bridge.meshInfoMany([entry.path], from.kind === "mod" ? { archive: from.file } : { root: this.projectRoot });
      // REDbridge before 0.12.0 ignores archive and root, and looks in the game's archives only.
      if (r?.error && /not in the loaded archives/i.test(r.error)) info = { appearances: [], error: NeedsNewerBridge };
      else info = r?.error ? { appearances: [], error: r.error } : { bounds: r?.bounds ?? undefined, appearances: r?.appearances ?? [], hasCollision: r?.hasCollision ?? null };
    } catch (err) {
      const why = (err as Error).message;
      info = { appearances: [], error: /param|argument|signature|method/i.test(why) ? NeedsNewerBridge : why };
    }
    if (cache instanceof Map) cache.set(key, info);
    else {
      cache[key] = info;
      if (!info.error) this.save();
    }
    return info;
  }

  private save(): void {
    try {
      fs.mkdirSync(path.dirname(this.cacheFile), { recursive: true });
      const data: CacheFile = { format: 1, archives: this.archives };
      fs.writeFileSync(this.cacheFile, JSON.stringify(data));
    } catch {
      // A read-only data folder: the archives are read again next time.
    }
  }
}

/**
 * The mods and the project a scene's objects come from, by name, for "This scene needs". An object
 * whose file is both the game's and a mod's (a replacement) needs nothing: the game has the file.
 */
export function sceneNeeds(resources: (string | undefined)[], sources: AssetEntry[]): string[] {
  const byPath = new Map<string, AssetEntry>();
  for (const e of sources) if (!e.replaces) byPath.set(e.path.toLowerCase(), e);
  const needs = new Set<string>();
  for (const r of resources) {
    if (!r) continue;
    const e = byPath.get(r.replace(/\//g, "\\").toLowerCase());
    if (e?.source) needs.add(e.source.kind === "project" ? `${e.source.name} (REDcode project)` : e.source.name);
  }
  return [...needs].sort((a, b) => a.localeCompare(b));
}
