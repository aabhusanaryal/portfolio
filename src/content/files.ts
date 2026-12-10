// The file tree behind the desktop and My Computer. One tree: the desktop, the explorer, the address bar
// and the terminal all read it. `also` lists items that live in a second folder as well; link() in src/lib/desktop/fs.ts joins them up.
import { items, type DesktopItem } from './desktop';
import { khaataReadme, khaataShots, kshetraReadme, kshetraShots, margaReadme, margaShots } from './projects';

const home = 'C:\\Documents and Settings\\aabhusan';
const dir = (id: string, label: string, children: DesktopItem[] = [], extra: Partial<DesktopItem> = {}): DesktopItem =>
  ({ id, label, icon: 'folder', kind: 'folder', children, ...extra });
const sys = (label: string, icon = 'dll', type = 'Application Extension'): DesktopItem =>
  ({ id: `sys-${label}`, label, icon, kind: 'sysfile', type });

// flash games from the cd-and-cyber-cafe years. names only; strike any that don't belong.
const GAMES = [
  'Aqua Energizer', 'Tarzan', 'Crypt Raider', 'Bubble Trouble', 'Fire and Ice',
  'Bloons', 'Line Rider', 'Fancy Pants Adventure', 'Stick RPG', 'Bowman',
  'Thing-Thing', 'Motherload', 'Commando', 'Raft Wars', 'Age of War',
  'Max Dirt Bike', 'Electric Man 2', 'Bubble Shooter', 'Heli Attack 3', 'Interactive Buddy',
  'Alien Hominid', 'Gold Miner', 'The Impossible Quiz', 'Curveball', 'Helicopter Game',
  'Desktop Tower Defense', 'Shopping Cart Hero', 'Territory War', 'Sift Heads', 'Yeti Sports',
  'Bloxorz', 'Mini Putt', 'Cubefield', 'Boxhead', 'Stick Cricket',
];

const system32 = dir('system32', 'system32', [
  dir('sys-config', 'config'),
  dir('sys-drivers', 'drivers', ['disk.sys', 'kbdclass.sys', 'mouclass.sys'].map((f) => sys(f, 'dll', 'System file'))),
  ...['gdi32.dll', 'hal.dll', 'kernel32.dll', 'ntdll.dll', 'shell32.dll', 'user32.dll'].map((f) => sys(f)),
  ...['cmd.exe', 'explorer.exe', 'notepad.exe', 'winlogon.exe'].map((f) => sys(f, 'exe', 'Application')),
]);

const c: DesktopItem = {
  id: 'c', label: 'Local Disk (C:)', icon: 'harddisk', kind: 'drive', path: 'C:', children: [
    dir('docset', 'Documents and Settings', [
      dir('all-users', 'All Users', [], { also: ['shared'] }),
      dir('user', 'aabhusan', [dir('pictures', 'My Pictures')], { also: ['desktop', 'docs'] }),
    ]),
    dir('games', 'Games', [
      { id: 'top-flash', label: 'Top Flash Games', icon: 'disc-yellow', kind: 'shortcut', exe: 'TopFlashGames.exe' },
      ...GAMES.map((g): DesktopItem => ({ id: `swf-${g.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, label: `${g}.swf`, icon: 'flash', kind: 'swf', type: 'Flash Movie' })),
    ]),
    dir('progfiles', 'Program Files', ['Archiver', 'Common Files', 'Flash Player 9', 'Media Player', 'Paint', 'Web Browser'].map((f) => dir(`pf-${f.toLowerCase().replace(/ /g, '-')}`, f))),
    dir('windows', 'WINDOWS', [dir('fonts', 'Fonts'), system32, dir('temp', 'Temp')]),
  ],
};

// projects: each one a folder with a readme and something to run
items.find((x) => x.id === 'projects')!.children = [
  dir('khaata', 'khaata', [
    { id: 'khaata-demo', label: 'khaata.exe', icon: 'khaata', kind: 'app', app: 'khaata' },
    { id: 'khaata-readme', label: 'readme.txt', icon: 'text', kind: 'text', text: khaataReadme },
    dir('khaata-shots', 'screenshots', khaataShots.map(([id, label, caption]): DesktopItem => ({ id: `khaata-${id}`, label, icon: 'image', kind: 'image', type: 'PNG Image', src: `/projects/khaata/${id}.png`, caption }))),
  ]),
  dir('marga', 'marga', [
    { id: 'marga-demo', label: 'marga.exe', icon: 'marga', kind: 'app', app: 'marga' },
    { id: 'marga-readme', label: 'readme.txt', icon: 'text', kind: 'text', text: margaReadme },
    dir('marga-shots', 'screenshots', margaShots.map(([id, label, caption]): DesktopItem => ({ id: `marga-${id}`, label, icon: 'image', kind: 'image', type: 'PNG Image', src: `/projects/marga/${id}.png`, caption }))),
  ]),
  dir('kshetra', 'kshetra', [
    { id: 'kshetra-demo', label: 'kshetra.exe', icon: 'kshetra', kind: 'app', app: 'kshetra' },
    { id: 'kshetra-readme', label: 'readme.txt', icon: 'text', kind: 'text', text: kshetraReadme },
    dir('kshetra-shots', 'screenshots', kshetraShots.map(([id, label, caption]): DesktopItem => ({ id: `kshetra-${id}`, label, icon: 'image', kind: 'image', type: 'PNG Image', src: `/projects/kshetra/${id}.png`, caption }))),
  ]),
];

const computer = items.find((x) => x.id === 'computer')!;
computer.path = 'My Computer';
computer.children = [
  dir('shared', 'Shared Documents', [], { icon: 'folder-shared', path: 'C:\\Documents and Settings\\All Users\\Documents' }),
  dir('docs', "aabhusan's Documents", [], { icon: 'home', path: `${home}\\My Documents`, also: ['projects', 'hikes', 'tinkering'] }),
  c,
  { id: 'dvd', label: 'DVD-RAM Drive (D:)', icon: 'optical', kind: 'drive', path: 'D:', type: 'CD Drive' },
];

/** everything, starting at the desktop */
export const root: DesktopItem = dir('desktop', 'Desktop', items, { path: `${home}\\Desktop` });
