// The book buttons' pages (src/wikiPages.ts, #14): pageForTab over each tab, then every page and heading the buttons
// can open, fetched from the live wiki. Run it when the wiki's EDGEbuilder pages change, and before a release:
//   npm run check:wiki
import { fileURLToPath, pathToFileURL } from "node:url";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as esbuild from "esbuild";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "edgebuilder-wiki-"));
const out = path.join(tmp, "wikiPages.mjs");
esbuild.buildSync({ entryPoints: [path.join(root, "src/wikiPages.ts")], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const w = await import(pathToFileURL(out).href);
fs.rmSync(tmp, { recursive: true, force: true });

let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed++;
};
const tab = (label, sub, want) => {
  const got = w.pageForTab(label, sub);
  check(got === want, `the ${label}${sub ? ` > ${sub}` : ""} tab: ${got}`);
};
tab("Assets", undefined, "edgebuilder/browsing.html");
tab("World", undefined, "edgebuilder/doors.html#finding-a-door");
tab("World", "Sectors", "edgebuilder/sectors.html#finding-sectors");
tab("Tools", undefined, w.WikiHome);
tab(undefined, undefined, w.WikiHome);
check(w.isWikiUrl("https://edgemodders.ai/wiki/edgebuilder/scenes.html#the-scene-tab"), "a wiki page is opened in the browser");
for (const bad of ["https://edgemodders.ai/wiki/x.html&calc", "http://edgemodders.ai/wiki/a.html", "https://evil.example/wiki/a.html", "https://edgemodders.ai/wiki/a.html\" & calc"])
  check(!w.isWikiUrl(bad), `not opened: ${bad}`);

// Every page and heading the buttons can open, from the source, on the live wiki; and every page has a title.
const src = fs.readFileSync(path.join(root, "src/wikiPages.ts"), "utf8");
const pages = [...new Set([...src.matchAll(/"((?:edgebuilder\/)?[a-z-]+\.html(?:#[a-z0-9-]+)?)"/g)].map((m) => m[1]))];
for (const p of pages) {
  const [file, anchor] = p.split("#");
  check(!!w.PageTitles[file], `${file} has a title in PageTitles`);
  const r = await fetch(w.WikiBase + file).catch(() => undefined);
  const html = r?.ok ? await r.text() : "";
  const there = !anchor || html.includes(`id="${anchor}"`);
  check(!!r?.ok && there, `${p} ${r ? (r.ok ? (there ? "" : "(no such heading)") : `(${r.status})`) : "(no answer)"}`);
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
