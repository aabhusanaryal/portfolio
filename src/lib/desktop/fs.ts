// The desktop's file tree as something you can walk and delete from. Pure: no DOM, nothing stored.
// Deleting hides an item and everything under it and lists it in the bin; a reload starts over.
import type { DesktopItem } from '../../content/desktop';

export interface Fs {
  get(id: string): DesktopItem | undefined;
  has(id: string): boolean;                          // known and not deleted
  parent(id: string): DesktopItem | undefined;       // the first folder that lists it
  path(id: string): string;                          // 'C:\WINDOWS\system32'
  children(id: string): DesktopItem[];               // what is left in a folder
  resolve(path: string): DesktopItem | undefined;    // case-insensitive, '\' or '/'
  remove(id: string): DesktopItem[];                 // the item and all under it; [] if it can't be deleted
  restore(id: string): boolean;                      // only for something listed in binned()
  restoreAll(): void;
  binned(): DesktopItem[];                           // oldest first
  onChange(fn: () => void): () => void;
}

export function createFs(root: DesktopItem, protect: string[] = []): Fs {
  const nodes = new Map<string, DesktopItem>(), parents = new Map<string, string>();
  const keep = new Set(protect), hidden = new Set<string>(), listeners = new Set<() => void>();
  let bin: { id: string; ids: string[] }[] = [];

  // an item can sit in two folders (and a folder can lead back to itself), so every walk remembers where it has been
  const walk = (from: DesktopItem, visit: (it: DesktopItem, parent?: DesktopItem) => boolean | void) => {
    const seen = new Set<string>();
    const go = (it: DesktopItem, parent?: DesktopItem) => {
      if (seen.has(it.id)) return;
      seen.add(it.id);
      if (visit(it, parent) === false) return;
      it.children?.forEach((c) => go(c, it));
    };
    go(from);
  };
  walk(root, (it, parent) => { nodes.set(it.id, it); if (parent) parents.set(it.id, parent.id); });

  const norm = (p: string) => p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
  const changed = () => listeners.forEach((fn) => fn());
  const path = (id: string): string => {
    const it = nodes.get(id);
    if (!it) return '';
    if (it.path) return it.path;
    const up = parents.get(id);
    return up ? `${path(up)}\\${it.label}` : it.label;
  };

  return {
    get: (id) => nodes.get(id),
    has: (id) => nodes.has(id) && !hidden.has(id),
    parent: (id) => nodes.get(parents.get(id) ?? ''),
    path,
    children: (id) => (nodes.get(id)?.children ?? []).filter((c) => !hidden.has(c.id)),
    resolve: (p) => { const want = norm(p); for (const id of nodes.keys()) if (norm(path(id)) === want) return nodes.get(id); return undefined; },
    remove(id) {
      const it = nodes.get(id);
      if (!it || hidden.has(id) || keep.has(id)) return [];
      const gone: DesktopItem[] = [];
      walk(it, (x) => { if (keep.has(x.id) || hidden.has(x.id)) return false; gone.push(x); });
      gone.forEach((x) => hidden.add(x.id));
      bin.push({ id, ids: gone.map((x) => x.id) });
      changed();
      return gone;
    },
    restore(id) {
      const entry = bin.find((b) => b.id === id);
      if (!entry) return false;
      entry.ids.forEach((x) => hidden.delete(x));
      bin = bin.filter((b) => b !== entry);
      changed();
      return true;
    },
    restoreAll() { if (!bin.length) return; hidden.clear(); bin = []; changed(); },
    binned: () => bin.map((b) => nodes.get(b.id)!),
    onChange(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
}

/** join `also` references (an item listed in a second folder) to the real items. run once on a fresh copy of the tree */
export function link(tree: DesktopItem): DesktopItem {
  const byId = new Map<string, DesktopItem>(), all: DesktopItem[] = [];
  const walk = (it: DesktopItem) => { if (byId.has(it.id)) return; byId.set(it.id, it); all.push(it); it.children?.forEach(walk); };
  walk(tree);
  for (const it of all) if (it.also) { it.children = [...(it.children ?? []), ...it.also.map((id) => byId.get(id)).filter((x): x is DesktopItem => !!x)]; delete it.also; }
  return tree;
}

/** does `id` hold `inner` somewhere under it (or is it the same item)? */
export function holds(fs: Fs, id: string, inner: string): boolean {
  const seen = new Set<string>();
  const go = (x: string): boolean => x === inner || (!seen.has(x) && (seen.add(x), fs.children(x).some((c) => go(c.id))));
  return go(id);
}
