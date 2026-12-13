// Which page of the EDGE wiki covers which part of EDGEbuilder's window, for the book buttons (#14). No REDnode or
// DOM imports: scripts/wiki-check.mjs loads it and fetches every page and heading from the live wiki. Anchors are the
// wiki's own heading ids, so the wiki keeps those headings' names; run `npm run check:wiki` when its pages change.

export const WikiBase = "https://edgemodders.ai/wiki/";
export const WikiHome = "edgebuilder/index.html";

/** Each page the buttons open, with its title on the wiki (the drawer's heading and the buttons' tooltips). */
export const PageTitles: Record<string, string> = {
  "edgebuilder/index.html": "EDGEbuilder",
  "edgebuilder/browsing.html": "Browsing and dropping",
  "edgebuilder/importing.html": "Importing a model",
  "edgebuilder/scenes.html": "Scenes and the Library",
  "edgebuilder/doors.html": "Removing the game's doors",
  "edgebuilder/sectors.html": "Sectors",
  "edgebuilder/baking.html": "Baking a scene into the world",
  "edgebuilder/settings.html": "EDGEbuilder settings and keys",
};

/** The window's tabs, by label; the World tab by its sub-tab, as "World > Nearby". */
const TabPages: Record<string, string> = {
  Assets: "edgebuilder/browsing.html",
  Scene: "edgebuilder/scenes.html#the-scene-tab",
  Library: "edgebuilder/scenes.html#the-library-tab",
  "World > Nearby": "edgebuilder/doors.html#finding-a-door",
  "World > Sectors": "edgebuilder/sectors.html#finding-sectors",
  Bake: "edgebuilder/baking.html",
  Settings: "edgebuilder/settings.html#settings",
  About: WikiHome,
};

/** The drawers, by the name the page gives each (`openLeft`'s, and `sector` for the Sector drawer). */
export const DrawerPages = {
  objects: "edgebuilder/scenes.html#the-objects-drawer",
  sector: "edgebuilder/sectors.html#the-sector-drawer",
  library: "edgebuilder/scenes.html#the-library-tab",
  previews: "edgebuilder/browsing.html#seeing-it-in-3d",
  explorer: "edgebuilder/browsing.html#the-explorer",
  /** The Preview drawer, beside the Explorer, a search result, a picture or an object. */
  preview: "edgebuilder/browsing.html#pick-an-asset",
  /** The same drawer at the screen's left for a node picked with Pick under the cursor. */
  world: "edgebuilder/doors.html#pick-under-the-cursor",
  files: "edgebuilder/importing.html#find-your-model",
  /** Tools are a probe: no page yet. */
  tool: WikiHome,
} as const;
export type WikiDrawer = keyof typeof DrawerPages;

/** The page for the open tab: `tab` is its label, `sub` the World tab's sub-tab. EDGEbuilder's front page for anything else. */
export function pageForTab(tab: string | undefined, sub?: string): string {
  const key = tab === "World" ? `World > ${sub ?? "Nearby"}` : tab ?? "";
  return TabPages[key] ?? WikiHome;
}

export const wikiUrl = (page: string): string => WikiBase + page;

/** "Scenes and the Library", for a page with or without its heading. */
export function pageTitle(page: string): string {
  return PageTitles[page.split("#")[0]] ?? "EDGEbuilder";
}

/** Only the wiki's own pages are opened in the player's browser (the mod checks every URL the page sends). */
export function isWikiUrl(url: string): boolean {
  return /^https:\/\/edgemodders\.ai\/wiki\/[a-z0-9/-]+\.html(#[a-z0-9-]+)?$/.test(url);
}
