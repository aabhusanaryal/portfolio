# Desktop plan: the terminal becomes a window on a childhood desktop

Status: built (Dec 2026): shell, viewers, phones, the game, the CV. Content still to come: the clipping scan, folder contents. Builds on the current Astro site (see IMPLEMENTATION.md). Nothing in the session (sections, prompt, themes, shaders, URLs) is thrown away; it moves inside a window.

Added 8 Dec 2026 (spec: docs/superpowers/specs/2026-12-08-files-crash-khaata-design.md): one file tree behind the desktop and My Computer, delete to the Recycle Bin, the system32 crash, synthesized sounds with a working volume toggle, touch controls for the ball game, a 3D letterfield that follows a phone's tilt, and a projects folder with the Khaata demo (`/projects/khaata`).

## 1. The idea

You land on an XP-era desktop: the computer a kid had in the late 2000s. A moment later the terminal window opens over it: `welcome to aabhusan's terminal`. The terminal holds the whole current site. Minimise it and you are looking at that kid's desktop: the newspaper clipping, the flash game, the game shortcuts, the folders of hikes and tinkering. The desktop is the "before"; the terminal is the "now". Same person.

## 2. Decisions (agreed)

| Question | Decision |
| --- | --- |
| Look | Reads as Windows XP at a glance, but every asset is ours. No Bliss, no Luna bitmaps, no Microsoft logo, no XP sounds. A Bliss-like wallpaper in a different mood (cartoonish green hill, drawn by us). Blue taskbar, green start button with our own mark, rounded blue title bars, Tahoma-like system font (a free lookalike). |
| Terminal window | Holds the whole current two-pane session. Maximised it is the current site, edge to edge. |
| Deep links | `/whoami`, `/experience/<role>`, `/contact` open with the terminal maximised on that page. `/` plays the landing sequence. |
| Phones | Terminal first, full screen. Minimise shows the desktop as a home-screen grid; tapping an item opens it full screen. No dragging on phones. |
| News clipping | Shown as is (the image may show the paper's name). The written copy still never names the paper. User will supply a higher-resolution scan. |

## 3. What is on the desktop

| Item | Kind | Opens | Notes |
| --- | --- | --- | --- |
| terminal | app | the terminal window | Always on the taskbar. |
| news clipping (`.png`) | image | image viewer window | User supplies a high-res scan. |
| the flash game | app | game window | Port later. If the original `.swf` exists, Ruffle (a Flash emulator in WebAssembly) can run it in the page as is. |
| GTA Vice City, GTA San Andreas | shortcut | a small "can't open" dialog | Placeholders. Names only, icons drawn by us (Rockstar's art and logos are theirs). |
| folders (hikes, tinkering, ...) | folder | explorer window with a grid of files | Photos open in the image viewer. |
| recycle bin | folder | explorer window | Optional joke slot. |

All desktop content comes from one file, `src/content/desktop.ts` (tree of folders and files: name, icon, kind, src, caption), so adding a photo or folder never touches the window code.

## 4. Window system

- One small window manager in plain TypeScript, no UI framework (same rule as the session).
- Window: title bar (icon, title, minimise, maximise/restore, close), body, resize handle.
- Drag by the title bar with pointer capture, 1:1 with the pointer; clamp so a title bar never leaves the screen.
- Focus: click raises a window (z-order); the active window gets the bright title bar, others go pale.
- Taskbar: start button, one button per open window (click = focus or minimise), clock on the right.
- Double-click a title bar = maximise or restore. Double-click an icon = open (single tap on touch).
- The terminal cannot be closed, only minimised (it is the site). Other windows can close.
- Start menu: optional, a short list (terminal, my pictures, the game, links to github and linkedin).
- Window state is not saved between visits; each visit tells the story again. The theme still is.

### The terminal inside a window

- The session root (`.tty`) renders inside the terminal window body instead of the page body.
- Maximised = full viewport minus the taskbar; the session's Tile layout already adapts to any box shape.
- Restored = a centred window about 80% of the viewport, the session reflows to that box (container queries instead of viewport media queries).
- Minimised: WebGL loops pause (stop the letterfield and commit-city rAF), so the desktop stays smooth on old laptops.
- The URL still follows the section and role while the terminal is open; minimising does not change it.

## 5. Motion (Emil's framework)

| Moment | Frequency | Animate? | Spec |
| --- | --- | --- | --- |
| Landing: desktop appears | once per visit | yes | Desktop fades in 300ms `ease-out`, icons stagger 30–60ms (non-uniform), then the terminal opens. Total under 1.2s. |
| Terminal opens on landing | once | yes, delight allowed | Scale 0.96 to 1 plus opacity, 320ms `cubic-bezier(0.23, 1, 0.32, 1)`, origin at its taskbar button. Then `welcome to aabhusan's terminal` types in. |
| Minimise | occasional | yes | Transform toward its taskbar button (translate and scale to the button's rect), 220ms `cubic-bezier(0.77, 0, 0.175, 1)`; opacity to 0 in the last third. |
| Restore from taskbar | occasional | yes | The same path reversed, 260ms `ease-out`. Interruptible (WAAPI or CSS transitions, not keyframes). |
| Maximise / restore size | occasional | yes | FLIP: measure both rects, animate the transform, 220ms `ease-in-out`. The session inside reflows once at the end, not during. |
| Open a file or folder | tens of times | brief | Scale 0.97 to 1 plus opacity, 180ms `ease-out`, origin at the icon that was opened. |
| Close a window | tens of times | brief | Opacity plus scale to 0.98, 140ms (exit faster than enter). |
| Focus / raise | constant | no | Instant. Title bar colour change only. |
| Drag | constant | no | 1:1 with the pointer, no easing. |
| Keyboard shortcuts | constant | no | Instant (never animate keyboard actions). |
| Button press | constant | yes | `scale(0.97)` on `:active`, 120ms. Hover effects behind `(hover: hover) and (pointer: fine)`. |
| Reduced motion | | | Opacity only, no transforms; the landing skips straight to the open terminal. |

## 6. Landing sequence

1. Desktop and taskbar render (no JS needed for this frame; it is the no-JS fallback too, with the terminal content shown as a plain page below).
2. Icons stagger in.
3. Terminal window opens and types `welcome to aabhusan's terminal`, then the /whoami page is there.
4. A second visit in the same session skips straight to step 3's end state.

Deep links skip the sequence: the terminal is already maximised on the requested page.

## 7. Keyboard and accessibility

- Desktop icons are buttons in a grid (arrow keys move, Enter opens). Windows are dialogs with labelled title bars; Esc minimises the focused window (closes non-terminal ones).
- Taskbar buttons carry `aria-pressed` for the focused window.
- New shortcuts: `Ctrl/⌘+M` minimise the terminal. The session's own keys keep working inside it.
- All content (story, clipping caption, photo captions) stays real HTML text, so it is crawlable and readable without the desktop.

## 8. Phones (under ~760px, or coarse pointer with a small screen)

- Terminal full screen on load, with a thin taskbar strip at the bottom (start button, clock).
- Minimise or the start button shows the desktop as a home-screen grid of icons (4 columns).
- Tapping an item opens it full screen with a back button; no dragging, no overlapping windows.

## 9. Build phases

1. **Shell**: desktop, wallpaper, taskbar, clock, icons from `desktop.ts`, window manager (drag, focus, minimise, maximise, close), terminal window wrapping the session. Landing sequence. Pause WebGL when minimised.
2. **Viewers**: image viewer, explorer folder window, "can't open" dialog for the game shortcuts, start menu.
3. **Phones**: home-screen grid and full-screen items.
4. **Content**: wallpaper and icon set drawn, clipping scan, photos, tinkering items. EXIF (GPS) stripped from every photo at build.
5. **The game**: port via Ruffle if a `.swf` exists, otherwise plan a rebuild.

Stop after each phase for review, as before.

## 10. Answers so far

- The game: no `.swf` / `.fla` survives. Rebuilt in canvas from the FlashGames009 tutorial videos and their ActionScript (`src/lib/game/ballgame.js`): same physics constants, 12 fps logic, HP/spikes, coins, key and door, two stages. The original background photo is not used.
- Folders: support folders (open, list, nest); contents come later.
- Wallpaper and icons: drawn by us (SVG).
- Terminal content: /whoami, /experience, /contact stay as they are.
- Look, final: stock Luna only (the cyberpunk mod was dropped). Icons are the Tango icon library (public domain, 2005-09), copied by `npm run build:icons`; see `public/icons/CREDITS.txt`. The Vice City, San Andreas and flash icons are drawn for this site in `scripts/icons/` (no game or Macromedia artwork).
- Look, round 2: XP look rebuilt in CSS (Luna gradients, Tahoma), icons drawn in XP style. Two themes: stock and a cyberpunk mod.
- My Computer icon: explorer with drives; System Properties says Acer Extensa 5620, 512 MB of RAM, 256 GB disk (2007-8).
- GTA shortcuts: "Missing Shortcut" search, then "Problem with Shortcut" (copied from a friend's PC without the game). Yes deletes the icon for the visit.
- CV: `cv.pdf` on the desktop opens a PDF reader window (Save a Copy downloads it, zoom, print). Source `cv/cv.html`, built to `public/cv.pdf` by `npm run build:cv` (email from `PUBLIC_CONTACT_EMAIL`). In the real build the reader shows the CV as real text, not a picture.
- Idle easter egg: after `PUBLIC_IDLE_UPDATE_MINUTES` (default 5) of no input, an "Installing Updates" screen; any input ends it with a tray balloon.
