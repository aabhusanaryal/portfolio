import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFs, link, holds, type Fs } from '../src/lib/desktop/fs.ts';
import type { DesktopItem } from '../src/content/desktop.ts';

const n = (id: string, label: string, children?: DesktopItem[], extra: Partial<DesktopItem> = {}): DesktopItem =>
  ({ id, label, icon: 'folder', kind: children ? 'folder' : 'sysfile', children, ...extra });

const tree = (): DesktopItem => {
  const shared = n('shared', 'shared', [n('note', 'note.txt')]);
  return n('root', 'root', [
    n('desk', 'Desktop', [shared, n('bin', 'Recycle Bin', [])], { path: 'C:\\Desktop' }),
    n('c', 'Local Disk (C:)', [
      n('windows', 'WINDOWS', [n('system32', 'system32', [n('a.dll', 'a.dll'), n('drivers', 'drivers', [n('b.sys', 'b.sys')])])]),
      n('games', 'Games', [n('x.swf', 'x.swf'), n('y.swf', 'y.swf'), n('z.swf', 'z.swf')]),
      n('docs', 'docs', [shared]),
    ], { path: 'C:' }),
  ]);
};

let fs: Fs;
beforeEach(() => { fs = createFs(tree(), ['bin']); });
const ids = (a: DesktopItem[]) => a.map((x) => x.id);

test('path joins labels from the drive down', () => assert.equal(fs.path('system32'), 'C:\\WINDOWS\\system32'));
test('an explicit path on an item wins', () => assert.equal(fs.path('desk'), 'C:\\Desktop'));
test('resolve is case-insensitive and accepts forward slashes', () => assert.equal(fs.resolve('c:/windows/SYSTEM32')?.id, 'system32'));
test('resolve of an unknown path is undefined', () => assert.equal(fs.resolve('C:\\nope'), undefined));
test('parent is the first folder that lists the item', () => { assert.equal(fs.parent('shared')?.id, 'desk'); assert.equal(fs.parent('root'), undefined); });
test('remove returns the item and every descendant', () => assert.deepEqual(ids(fs.remove('system32')), ['system32', 'a.dll', 'drivers', 'b.sys']));
test('removing an ancestor takes system32 with it', () => assert.ok(ids(fs.remove('windows')).includes('system32')));
test('removed items leave children() and appear once in binned()', () => {
  fs.remove('system32');
  assert.deepEqual(ids(fs.children('windows')), []);
  assert.deepEqual(ids(fs.binned()), ['system32']);
  assert.equal(fs.has('a.dll'), false);
});
test('removing twice, or an unknown id, returns []', () => {
  fs.remove('x.swf');
  assert.deepEqual(fs.remove('x.swf'), []);
  assert.deepEqual(fs.remove('nope'), []);
});
test('a protected item cannot be removed, and survives its folder', () => {
  assert.deepEqual(fs.remove('bin'), []);
  assert.ok(!ids(fs.remove('desk')).includes('bin'));
  assert.equal(fs.has('bin'), true);
});
test('an item listed in two folders disappears from both', () => {
  fs.remove('shared');
  assert.deepEqual(ids(fs.children('docs')), []);
  assert.deepEqual(ids(fs.children('desk')), ['bin']);
});
test('restore puts items back in their old order whatever the order of restoring', () => {
  fs.remove('x.swf'); fs.remove('z.swf');
  assert.deepEqual(ids(fs.children('games')), ['y.swf']);
  assert.equal(fs.restore('z.swf'), true); assert.equal(fs.restore('x.swf'), true);
  assert.deepEqual(ids(fs.children('games')), ['x.swf', 'y.swf', 'z.swf']);
  assert.deepEqual(fs.binned(), []);
});
test('only what was deleted itself can be restored, not something inside it', () => {
  fs.remove('system32');
  assert.equal(fs.restore('a.dll'), false);
  assert.equal(fs.restore('system32'), true);
  assert.equal(fs.has('a.dll'), true);
});
test('deleting a folder that already holds a deleted file keeps both in the bin', () => {
  fs.remove('x.swf'); fs.remove('games');
  assert.deepEqual(ids(fs.binned()), ['x.swf', 'games']);
  fs.restore('games');
  assert.deepEqual(ids(fs.children('games')), ['y.swf', 'z.swf']);
});
test('restoreAll empties the bin', () => { fs.remove('games'); fs.remove('a.dll'); fs.restoreAll(); assert.deepEqual(fs.binned(), []); assert.equal(fs.has('x.swf'), true); });
test('onChange fires once per remove and per restore, and can be cancelled', () => {
  let k = 0; const off = fs.onChange(() => k++);
  fs.remove('x.swf'); fs.restore('x.swf'); fs.remove('nope');
  assert.equal(k, 2);
  off(); fs.remove('x.swf'); assert.equal(k, 2);
});

test('link joins an `also` reference to the real item and drops the field', () => {
  const t = link(n('r', 'r', [n('a', 'a', [n('leaf', 'leaf')]), n('b', 'b', [], { also: ['leaf', 'r', 'missing'] })]));
  const f = createFs(t);
  assert.deepEqual(ids(f.children('b')), ['leaf', 'r']);
  assert.equal(f.get('b')!.also, undefined);
  assert.deepEqual(ids(f.remove('b')), ['b', 'leaf', 'r', 'a']);   // what a folder lists goes with it, wherever else it lives
});
test('holds finds an item anywhere under a folder, through loops', () => {
  assert.equal(holds(fs, 'c', 'system32'), true);
  assert.equal(holds(fs, 'games', 'system32'), false);
  assert.equal(holds(fs, 'system32', 'system32'), true);
});
