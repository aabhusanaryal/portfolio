// The 2008 desktop around the terminal. Everything on it is listed here; the window code only reads this file.
// Icons are names in public/icons (Tango, public domain; see scripts/build-icons.mjs).

export type ItemKind =
  | 'terminal'      // the session; can be minimised, never closed
  | 'computer'      // My Computer explorer
  | 'mail'          // a New Message window; Send hands the draft to the visitor's own mail program
  | 'image'         // picture viewer
  | 'pdf'           // pdf reader with a download
  | 'game'          // the ball game
  | 'shortcut'      // a shortcut whose program was never copied over
  | 'folder'        // explorer window
  | 'drive'         // a disk in My Computer
  | 'text'          // opens in Notepad
  | 'swf'           // a flash game that can no longer be played
  | 'sysfile'       // a system file: nothing opens it
  | 'app';          // a program of ours (see `app`)

export interface DesktopItem {
  id: string;
  label: string;
  icon: string;
  kind: ItemKind;
  src?: string;          // image / pdf file
  caption?: string;      // image viewer caption
  alt?: string;          // image description when there is no caption
  exe?: string;          // shortcut target
  path?: string;         // folder address bar
  children?: DesktopItem[];
  also?: string[];       // ids of items defined elsewhere that this folder lists too (see src/content/files.ts)
  type?: string;         // the Type shown under the name; a default follows from `kind`
  text?: string;         // Notepad contents
  app?: string;          // which program an 'app' runs
  corner?: boolean;      // sits in the bottom-right corner of the desktop
}

const docs = 'C:\\Documents and Settings\\aabhusan\\My Documents';

export const items: DesktopItem[] = [
  { id: 'computer', label: 'My Computer', icon: 'computer', kind: 'computer' },
  { id: 'terminal', label: "aabhusan's terminal", icon: 'terminal', kind: 'terminal' },
  { id: 'mail', label: 'E-mail', icon: 'mail', kind: 'mail', corner: true },
  { id: 'cv', label: 'cv.pdf', icon: 'pdf', kind: 'pdf', src: '/cv.pdf', corner: true },
  {
    id: 'clipping', label: 'news_clipping.jpg', icon: 'image', kind: 'image', src: '/desktop/news-clipping.jpg?v=2', corner: true,
    alt: 'a newspaper page about a grade 7 student who built a hydraulic dozer and a flash game, with photos of him holding the dozer.',
  },
  { id: 'game', label: 'my flash game', icon: 'flash', kind: 'game' },
  { id: 'vc', label: 'GTA Vice City', icon: 'vc', kind: 'shortcut', exe: 'gta-vc.exe' },
  { id: 'sa', label: 'GTA San Andreas', icon: 'sa', kind: 'shortcut', exe: 'gta_sa.exe' },
  { id: 'projects', label: 'projects', icon: 'folder', kind: 'folder', path: `${docs}\\projects`, children: [] },
  { id: 'hikes', label: 'hikes', icon: 'folder', kind: 'folder', path: `${docs}\\hikes`, children: [] },
  { id: 'tinkering', label: 'tinkering', icon: 'folder', kind: 'folder', path: `${docs}\\tinkering`, children: [] },
  { id: 'bin', label: 'Recycle Bin', icon: 'trash', kind: 'folder', path: 'Recycle Bin', children: [] },
];

/** System Properties, General tab: the family laptop, around 2008 */
export const system = {
  os: ['Microsoft Windows XP', 'Home Edition', 'Version 2002', 'Service Pack 2'],
  owner: 'aabhusan',
  maker: ['Acer', 'Extensa 5620', 'Intel(R) Celeron(R) M CPU', '530 @ 1.73GHz', '1.73 GHz, 512 MB of RAM', '256 GB hard disk'],
  computerName: 'aabhusan-pc',
  workgroup: 'MSHOME',
  disk: { label: 'Local Disk (C:)', freeGB: 141, totalGB: 238 },
};

export const startLinks = [
  { label: 'github', href: 'https://github.com/aabhusanaryal' },
  { label: 'linkedin', href: 'https://www.linkedin.com/in/aabhusanaryal' },
];

/** minutes without input before the "Installing Updates" easter egg; PUBLIC_IDLE_UPDATE_MINUTES, default 5 */
const idleRaw = Number(import.meta.env.PUBLIC_IDLE_UPDATE_MINUTES);
export const idleMinutes = Number.isFinite(idleRaw) && idleRaw > 0 ? idleRaw : 5;

export const welcome = "welcome to aabhusan's terminal";

/** the New Message window: who it goes to (PUBLIC_CONTACT_EMAIL) and what it starts with */
export const mail = { to: import.meta.env.PUBLIC_CONTACT_EMAIL ?? '', subject: 'hello from your terminal', body: 'hi aabhusan,\n\n' };
