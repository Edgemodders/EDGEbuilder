// Esc for the page. REDnode gives Esc to a page that asks with the web's Keyboard Lock (REDnode #34,
// 0.52.0); otherwise Esc leaves interactive mode and the page never hears it. Several parts of the page
// want it at times (the viewport during a drag or Drop at click, a dialog while it is open), so the
// lock is held while any of them asks and let go when the last one is done.

const holders = new Set<string>();

export function holdEscape(who: string, on: boolean): void {
  const was = holders.size > 0;
  if (on) holders.add(who);
  else holders.delete(who);
  const now = holders.size > 0;
  if (was === now) return;
  const keyboard = (navigator as Navigator & { keyboard?: { lock(keys?: string[]): Promise<void>; unlock(): void } }).keyboard;
  if (!keyboard) return;
  if (now) keyboard.lock(["Escape"]).catch(() => undefined);
  else keyboard.unlock();
}
