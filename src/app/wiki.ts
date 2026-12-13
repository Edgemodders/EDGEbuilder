// The book buttons (#14): one on the window, for the open tab, and one on each drawer. Each opens the wiki's page on
// what it shows in the wiki drawer at the screen's left edge, over the other drawers. REDnode gives pages no way to
// open a link, so Open in browser asks the mod, which opens only the wiki's own pages.
//
// The page is an iframe sandboxed without popups: a link with target="_blank" would otherwise open a window of its
// own, which takes the game's focus. Links stay inside the drawer; a page that refuses frames (GitHub) shows blank
// there, and Home goes back.

import type { PageMessage } from "../protocol";
import { Features } from "../protocol";
import { DrawerPages, pageForTab, pageTitle, wikiUrl, type WikiDrawer } from "../wikiPages";

const $ = (id: string) => document.getElementById(id) as HTMLElement;

export function setupWiki(post: (m: PageMessage) => void): void {
  const buttons = [...document.querySelectorAll<HTMLElement>(".wikiBtn")];
  if (!Features.wiki) {
    for (const b of buttons) b.hidden = true;
    return;
  }
  let tab = "Assets";
  let worldSub = "Nearby";
  /** The page the book opened (Home and Open in browser use it: a cross-origin frame's own place cannot be read). */
  let page = "";
  let open = false;

  const pageOf = (b: HTMLElement): string => {
    const which = b.dataset.wiki ?? "";
    if (which === "tab") return pageForTab(tab, worldSub);
    // The Preview drawer at the screen's left is a node picked in the world.
    if (which === "preview" && $("exPreview").classList.contains("world")) return DrawerPages.world;
    return DrawerPages[which as WikiDrawer] ?? pageForTab(undefined);
  };
  const titles = () => {
    for (const b of buttons) {
      const p = pageOf(b);
      const what = b.dataset.wiki === "tab" ? `the ${tab === "World" ? `World tab's ${worldSub}` : `${tab} tab`}` : "this drawer";
      b.title = `The wiki on ${what}: ${pageTitle(p)}. It opens in a drawer at the left`;
      b.setAttribute("aria-pressed", String(open && p === page));
    }
  };
  const show = (on: boolean) => {
    open = on;
    $("wikiDrawer").classList.toggle("open", on);
    titles();
  };
  const go = (p: string) => {
    page = p;
    $("wikiTitle").textContent = `Wiki: ${pageTitle(p)}`;
    $("wikiWhere").textContent = wikiUrl(p);
    (($("wikiFrame") as HTMLIFrameElement).src = wikiUrl(p));
    show(true);
  };

  for (const b of buttons) {
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const p = pageOf(b);
      // The same book again closes the page it opened.
      if (open && p === page) show(false);
      else go(p);
    });
  }
  $("wikiClose").addEventListener("click", () => show(false));
  $("wikiHome").addEventListener("click", () => page && go(page));
  $("wikiBrowser").addEventListener("click", () => page && post({ type: "wiki.browser", url: wikiUrl(page) }));

  $("mainTabs").addEventListener("change", (e) => {
    if (e.target !== $("mainTabs")) return;
    tab = (e as CustomEvent<{ label: string }>).detail.label;
    titles();
  });
  $("worldTabs").addEventListener("change", (e) => {
    if (e.target !== $("worldTabs")) return;
    worldSub = (e as CustomEvent<{ label: string }>).detail.label;
    titles();
  });
  // The Preview drawer moves between the window's side and the screen's left: its book's title follows.
  $("exPreview").addEventListener("mouseenter", titles);
  titles();
}
