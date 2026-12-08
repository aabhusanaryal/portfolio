# Files, system32 crash, phones and Khaata demo: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the XP desktop a real file tree with delete and a system32 crash, make hover and phones consistent, and add a projects folder whose first entry is a five-tap Khaata demo.

**Architecture:** One file tree in `src/content/files.ts`, indexed by a pure module `src/lib/desktop/fs.ts`, replaces the flat `items`/`places` lookup in `apps.ts`; explorer windows navigate that tree in place. Sound is one small Web Audio module. The Khaata demo is a self-contained module (`src/lib/khaata/`) driven by a step machine, built first as a standalone HTML file and then mounted in a window. Pure logic (tree, split maths, tilt maths) is unit-tested; everything visual is checked in a browser.

**Tech Stack:** Astro 7 static site, TypeScript, plain DOM and Web Animations API, Web Audio, WebGL letterfield (`src/lib/letterfield.js`). Tests: `node --test` on `.ts` files (Node >= 22.23.4 strips types; no new dependency).

**Spec:** `docs/superpowers/specs/2026-12-08-files-crash-khaata-design.md`. Read it with DESKTOP.md before starting.

## Global Constraints

- No new runtime dependencies. No Microsoft, Rockstar or Macromedia assets, sounds or wording.
- Never name a client that DESKTOP.md and the memory notes say must stay unnamed. Nagarik Dainik appears only in the ball game Help dialog.
- The contact email comes only from `PUBLIC_CONTACT_EMAIL`. Do not touch `Dockerfile` or `.env`. Never stage `.claude/scheduled_tasks.lock`.
- Copy: supportable claims only, `[NEED: ...]` where a fact is missing; none of "it's not X, it's Y", negation lists, em dashes, robust, leveraging, seamlessly, passionate. Terminal copy is lower case; XP dialogs are sentence case. `src/content/whoami.ts` and `experience.ts` text is approved verbatim: do not change a word.
- Motion: only `transform` and `opacity`; entrances `cubic-bezier(0.23, 1, 0.32, 1)`; UI under 300 ms; hover styles inside `@media (hover: hover) and (pointer: fine)`; `reduce()` from `wm.ts` gates all movement. Press states `scale(0.97)`.
- Phone breakpoint is `phone()` in `wm.ts` (`max-width: 760px`). Touch is `matchMedia('(pointer: coarse)')`.
- Every task ends with `npx astro check` (0 errors, 0 warnings) and `npm run -s build`.
- One commit per part (five commits), made only after the owner has looked at that part in a browser. Commit messages end with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.

## Review Focus

1. Deleting a folder that has an open window, or a file whose viewer is open: the window closes, nothing throws. (Task 5 test + browser check)
2. Deleting the terminal icon or `Desktop` itself: the terminal window keeps working; only the icon goes. (Task 5)
3. A division that leaves paisa over (100 split three ways): the remainder goes to "you", and shares always sum to the total. (Task 10 test)
4. Motion permission declined, or `DeviceOrientationEvent` missing: no error, finger drag works, no second prompt. (Task 9)
5. Sound before any user gesture, or with audio blocked: `play` is a silent no-op, the crash still runs to the end. (Task 6 test of the mute gate; Task 7 browser check)

---

## Part 1: hover and whoami links

### Task 1: hover colour everywhere, clickable phrases, real clipping

**Files:**
- Modify: `src/styles/global.css:59-60`, `src/content/whoami.ts`, `src/components/Session.astro:61` (and the experience bullets and contact lines in the same file), `src/lib/session/stage.ts`, `src/content/desktop.ts` (clipping `src`)
- Create: `public/desktop/news-clipping.jpg` (replaces `news-clipping.svg`)

**Interfaces:**
- Produces: `paragraphs[n].links?: { phrase: string; open: string }[]` in `whoami.ts`, where `open` is a desktop item id (`'clipping'`, `'game'`); the DOM event `document.dispatchEvent(new CustomEvent('desk:open', { detail: { id, from } }))`, which `src/lib/desktop/index.ts` handles by calling `openItem(id, from)`.

- [ ] **Step 1:** In `global.css`, apply the existing `.p` rule (cursor default, `transition: color 160ms ease`, accent on hover inside the hover media query) to experience bullets and contact lines by giving them class `p` in `Session.astro`. Do not add `data-age` to them.
- [ ] **Step 2:** Add `links` to the first whoami paragraph: `{ phrase: 'a national newspaper ran a story on both', open: 'clipping' }` and `{ phrase: 'a ball game in macromedia flash', open: 'game' }`. The paragraph text stays byte-identical.
- [ ] **Step 3:** In `Session.astro`, render each linked phrase as `<button type="button" class="plink" data-open="…">`; CSS: `all: unset; cursor: pointer;` plus a `:focus-visible` outline. No underline, no colour of its own.
- [ ] **Step 4:** In `stage.ts`, on `.plink` click dispatch `desk:open`; in `src/lib/desktop/index.ts` listen and call `openItem`. If the terminal is maximised the viewer opens on top of it.
- [ ] **Step 5:** Find the clipping the owner pasted earlier (search the session transcript named in the spec for the base64 image following the message about the news clipping; if the owner has sent a newer file, use that). Crop to the article only so the masthead and newspaper name are outside the frame, export as JPEG, longest side 1400 px. Point the `clipping` item at it and delete the SVG. If no scan can be found, stop and ask; do not ship the SVG behind the link.
- [ ] **Step 6:** Browser check at `npm run dev`: hover colours on `/whoami`, `/experience/intuji`, `/contact`; both phrases open the right window by click and by Enter; the letterfield still swaps on whoami hover; touch emulation shows no stuck hover.
- [ ] **Step 7:** `npx astro check && npm run -s build`. Stop for owner review, then commit: `Hover colour on every page; whoami phrases open the clipping and the game`.

---

## Part 2: file tree, explorer, delete

### Task 2: the tree model

**Files:**
- Create: `src/lib/desktop/fs.ts`, `tests/fs.test.ts`
- Modify: `package.json` (add `"test": "node --test tests/*.test.ts"`), `src/content/desktop.ts` (`ItemKind`)

**Interfaces:**
- Consumes: `DesktopItem` from `src/content/desktop.ts`. Extend `ItemKind` with `'drive' | 'text' | 'swf' | 'sysfile' | 'app'` and `DesktopItem` with `text?: string` (Notepad body), `app?: string` (program id), `size?: string`, `type?: string` (the Type column).
- Produces:

```ts
export interface Fs {
  get(id: string): DesktopItem | undefined;
  parent(id: string): DesktopItem | undefined;
  path(id: string): string;                    // 'C:\\WINDOWS\\system32'
  children(id: string): DesktopItem[];         // live, excludes binned items
  resolve(path: string): DesktopItem | undefined;   // case-insensitive, '\\' or '/'
  remove(id: string): DesktopItem[];           // the item and all descendants; [] if unknown or already binned
  restore(id: string): boolean;                // back to its original parent and position
  binned(): DesktopItem[];                     // top-level deleted items, oldest first
  onChange(fn: () => void): () => void;
}
export function createFs(root: DesktopItem): Fs;
```

One node may be listed under two parents (the `projects` alias); `parent` returns the first, `remove` hides it from both.

- [ ] **Step 1: Write the failing tests** in `tests/fs.test.ts` against a small fixture tree (`root > c > windows > system32 > [a.dll, drivers > b.sys]`, `root > c > games > [x.swf]`):

```ts
test('path joins labels from the drive down', () => assert.equal(fs.path('system32'), 'C:\\WINDOWS\\system32'));
test('resolve is case-insensitive and accepts forward slashes', () => assert.equal(fs.resolve('c:/windows/SYSTEM32')?.id, 'system32'));
test('remove returns the item and every descendant', () => assert.deepEqual(fs.remove('system32').map((n) => n.id), ['system32', 'a.dll', 'drivers', 'b.sys']));
test('removed items leave children() and appear once in binned()', () => { fs.remove('system32'); assert.deepEqual(fs.children('windows').map((n) => n.id), []); assert.deepEqual(fs.binned().map((n) => n.id), ['system32']); });
test('removing twice, or an unknown id, returns []', () => { fs.remove('x.swf'); assert.deepEqual(fs.remove('x.swf'), []); assert.deepEqual(fs.remove('nope'), []); });
test('restore puts the item back at its old index', …);
test('restoring a child of a binned folder restores nothing and returns false', …);
test('onChange fires once per remove and per restore', …);
```

- [ ] **Step 2:** `npm test`. Expected: fails, `createFs` not found.
- [ ] **Step 3:** Implement `createFs`. Keep deletion as a `Set<string>` of binned ids over an immutable tree, so restore is trivial and nothing is persisted.
- [ ] **Step 4:** `npm test`. Expected: all pass.

### Task 3: tree content

**Files:**
- Create: `src/content/files.ts`, `public/icons/disc-yellow-{16,32,64}.png`, `public/icons/dll-{16,32,64}.png`, `public/icons/exe-{16,32,64}.png`
- Modify: `src/content/desktop.ts` (desktop `items` gain `projects`; export `root`), `scripts/build-icons.mjs` (the three new icons; yellow disc is the Tango optical icon recoloured, credited in `public/icons/CREDITS.txt`)

**Interfaces:**
- Produces: `export const root: DesktopItem` (id `'computer-root'`) whose shape is the tree in spec section 2. Fixed ids used by later tasks: `'c'`, `'dvd'`, `'docs'`, `'desktop'`, `'games'`, `'windows'`, `'system32'`, `'projects'`, `'khaata'`, `'khaata-readme'`, `'khaata-demo'`, `'khaata-shots'`, `'bin'`.

- [ ] **Step 1:** Write `files.ts`. `system32` holds 12 files with plausible generic names (`kernel32.dll`, `user32.dll`, `gdi32.dll`, `hal.dll`, `ntdll.dll`, `shell32.dll`, `winlogon.exe`, `explorer.exe`, `cmd.exe`, `notepad.exe`, `config\`, `drivers\` with three `.sys` files). File names are facts, not assets.
- [ ] **Step 2:** `Games`: 35 entries, kind `'swf'`, icon `'flash'`, label ending `.swf`, plus `Top Flash Games` (kind `'shortcut'`, icon `'disc-yellow'`). Start from Aqua Energizer, Tarzan, Crypt Raider, Bubble Trouble, Fire and Ice; fill with browser/CD flash titles from 2003 to 2009. Put the list in a comment-free array at the top of the file so the owner can strike lines. **Stop and show the owner the list before Part 2 is committed.**
- [ ] **Step 3:** `Program Files`: six empty folders with generic names only, no product or trademark names: `Common Files`, `Web Browser`, `Media Player`, `Flash Player 9`, `Archiver`, `Paint`.
- [ ] **Step 4:** Build the icons (`npm run build:icons`), `npx astro check`.

### Task 4: explorer navigates the tree in place

**Files:**
- Modify: `src/lib/desktop/apps.ts` (replace `item()`, `folder()`, `myComputer()`, `wireTiles()`), `src/components/Desktop.astro` (pass `root`), `src/styles/desktop.css` (list rows, enabled toolbar buttons, phone layout)

**Interfaces:**
- Consumes: `createFs`, `root`.
- Produces: `export const fs: Fs` from `apps.ts`; `explorer(startId: string, o: OpenOpts): Win`, one window per call with its own history; `openItem(id)` now resolves through `fs.get`. Opening rules by kind: `folder`/`drive`/`computer` navigate the current explorer (or open one if called from the desktop or a link); `text` opens Notepad (Task 12); `swf` and `sysfile` open an error dialog; others as today. The DVD drive keeps its "Please insert a disc" message.

- [ ] **Step 1:** Explorer window: toolbar Back, Up are real buttons (disabled when not possible), address bar shows `fs.path(current)`, title and task-bar label follow the folder, status bar shows the object count. My Computer keeps its grouped layout as the view of `computer-root`.
- [ ] **Step 2:** Selection: click selects (`aria-selected`), double-click or Enter opens, arrow keys move, Backspace goes up. On `(pointer: coarse)` a single tap opens.
- [ ] **Step 3:** Navigation swaps the file list with no animation (it is a frequent, often keyboard-driven action). Focus moves to the first item.
- [ ] **Step 4:** Phone: hide `.taskpane`, tiles become full-width rows with 44 px minimum height.
- [ ] **Step 5:** Desktop icons are `fs.children('desktop')`; re-render them on `fs.onChange` so a deleted icon disappears.
- [ ] **Step 6:** Browser check: walk `My Computer > C: > WINDOWS > system32` and back with mouse and with keyboard only; `projects` opens from the desktop and from My Documents and shows the same content; start menu entries still work; all windows from before (cv, clipping, game, mail, shortcuts, System Properties) still open.

### Task 5: delete and the Recycle Bin

**Files:**
- Modify: `src/lib/desktop/apps.ts`, `src/lib/desktop/index.ts` (desktop icon handlers), `src/styles/desktop.css` (context menu), `scripts/build-icons.mjs` + `public/icons/trash-full-{16,32,64}.png`
- Test: `tests/fs.test.ts` (extend)

**Interfaces:**
- Consumes: `fs.remove`, `fs.restore`, `fs.binned`.
- Produces: `requestDelete(id: string, from?: Element | null): void` exported from `apps.ts`. It shows the confirm dialog, and on Yes either calls `crash()` (Task 7) when `id === 'system32'` or any ancestor of it (`'windows'`, `'c'`), or bins the item. Until Task 7 exists, the system32 branch bins it like anything else.

- [ ] **Step 1: Failing test:** `remove('windows')` returns a list containing `'system32'` (the ancestor rule `requestDelete` relies on); `restore` after removing two siblings in one order and restoring in the other keeps original order.
- [ ] **Step 2:** `npm test`, see it fail, implement, see it pass.
- [ ] **Step 3:** Triggers: Delete key on the selected item (explorer and desktop), a context menu on right-click and on 500 ms long-press with items Open and Delete (plus Restore inside the bin), and a task-pane link "Delete this file" / "Delete this folder" that appears when something is selected. The context menu opens at the pointer with `transform-origin` at that corner, 125 ms, scale from 0.97 with opacity; it closes instantly.
- [ ] **Step 4:** Confirm dialog (sentence case, with the warning icon): "Are you sure you want to send 'NAME' to the Recycle Bin?" Yes / No, No is the default button.
- [ ] **Step 5:** On Yes: close every open window whose id is in the removed list (`find(id)` then `close`), except the terminal window, which never closes (deleting its icon only removes the icon). Bin icon switches to `trash-full` while `fs.binned().length > 0`.
- [ ] **Step 6:** The bin window lists `fs.binned()`; Restore puts an item back; "Empty Recycle Bin" is not offered.
- [ ] **Step 7:** Browser check, including Review Focus 1 and 2: delete a folder while its window is open; delete `cv.pdf` while the reader is open; delete the terminal icon; delete everything on the desktop; reload brings it all back.
- [ ] **Step 8:** `npx astro check && npm run -s build && npm test`. Stop for owner review (include the games list), then commit: `One file tree behind the desktop and My Computer; delete to the Recycle Bin`.

---

## Part 3: sound and the crash

### Task 6: sound module, working volume, dings

**Files:**
- Create: `src/lib/desktop/sound.ts`, `tests/sound.test.ts`
- Modify: `src/components/Desktop.astro` (the tray speaker becomes a button with `id="vol"`, `aria-pressed`), `src/lib/desktop/index.ts`, `src/lib/desktop/apps.ts` (`message()` and the shortcut dialog call `play('ding')`), `scripts/build-icons.mjs` + `public/icons/volume-muted-{16,32,64}.png`

**Interfaces:**
- Produces:

```ts
export type Sound = 'ding' | 'stop';
export function muted(): boolean;                 // localStorage 'xp-muted' === '1'; false if storage throws
export function setMuted(on: boolean): void;
export function play(name: Sound): void;          // no-op when muted, when AudioContext is missing, or when resume() rejects
export function stutter(seconds: number): { stop(): void };   // the stuck-buffer loop; same no-op rules
```

- `ding`: one sine at 880 Hz with a partial at 1320 Hz, 6 ms attack, 260 ms exponential decay, peak gain 0.12.
- `stop`: two detuned triangle tones (392 Hz and 415 Hz) with a 180 ms decay, peak gain 0.2. These are our own notes; do not transcribe any Windows sound.
- `stutter`: render `stop` into an `OfflineAudioContext`, loop the 40 ms slice starting at 60 ms with `AudioBufferSourceNode.loop`, ramp `playbackRate` from 1 to 0.82 over `seconds`.

- [ ] **Step 1: Failing test** (`tests/sound.test.ts`, with a stub `globalThis.localStorage` and no `AudioContext`): `muted()` is false by default; `setMuted(true)` then `muted()` is true; with `localStorage` throwing, `muted()` is false and `setMuted` does not throw; `play('ding')` and `stutter(1).stop()` do not throw when `AudioContext` is undefined.
- [ ] **Step 2:** `npm test` fails; implement; passes. Create the `AudioContext` lazily on the first `play`.
- [ ] **Step 3:** Tray button toggles mute, swaps the icon, sets `aria-pressed` and `title` ("Volume" / "Volume (muted)"). Press state `scale(0.97)`.
- [ ] **Step 4:** Ding on: the missing-shortcut dialog, the DVD message, the swf and sysfile error dialogs. Nowhere else.
- [ ] **Step 5:** Browser check: dings play; mute survives reload; no console error in a fresh tab before any click.

### Task 7: the crash

**Files:**
- Create: `src/lib/desktop/crash.ts`
- Modify: `src/lib/desktop/apps.ts` (`requestDelete` calls it), `src/lib/session/prompt.ts` (terminal trigger), `src/lib/desktop/index.ts` (restart hook), `src/styles/desktop.css`

**Interfaces:**
- Consumes: `play`, `stutter`, `fs`, `reduce`, and from `index.ts` a new exported `restart(): void` that clears `sessionStorage['xp-landed']`'s effect for one run and replays the landing sequence without a page load.
- Produces: `export function crash(): void` (idempotent while running) and the DOM event `desk:crash` so the session can trigger it without importing desktop code.

Timeline (ms from confirm), all timers through one `AbortController` so nothing leaks:

| t | What |
| --- | --- |
| 0 | Dialog "Deleting..." titled "system32", a segmented bar, text "Deleting kernel32.dll" cycling through the folder's file names every 120 ms |
| 0–1400 | Bar creeps to 5% (one segment), linear |
| 1400 | `play('stop')`; pointer becomes `wait`; clock stops |
| 1500–3300 | Glitch: `stutter(1.8)`; every 90 ms pick 3 to 6 horizontal bands of the desk (`clip-path: inset()` on stacked clones of `#desk`) and offset them by `translateX` of -40 to 40 px, with brief RGB split via two tinted clones at ±3 px; window titles and icon labels have characters swapped for block glyphs; intensity rises until the last 300 ms, which is a frozen frame |
| 3300 | Sound stops dead. Cut (no fade) to the blue screen |
| 3300–6800 | Blue screen: full-screen `#0a2ca0`, white monospace, our own text, a counter "dumping memory: 0" to 100 over 2.5 s |
| 6800 | Black for 400 ms, then `restart()` |

- Blue screen copy (sentence case, ours): line 1 "A problem has been detected and this computer has been shut down so you can think about what you did."; line 2 "system32 could not be found. It was there a minute ago."; line 3 "If this is the first time you have seen this screen, do not delete system32 again."; last line "dumping memory: N". Run each through the copy rules before shipping; the owner approves the final text.
- After `restart()`: restore every binned item, so system32 is back. The bin then shows one display-only entry labelled `system32` (id `'system32-ghost'`, not part of the tree). Restoring the ghost dings and shows "This item already exists."
- Reduced motion: skip 1500–3300; fade 200 ms to the blue screen; no stutter.
- Any key or tap during the blue screen skips to the restart.

- [ ] **Step 1:** Build `crash()` with the timeline above. Use cloned-layer bands (transform only) for the glitch; do not animate layout properties or use canvas capture.
- [ ] **Step 2:** Terminal: in `prompt.ts`, before "command not found", match `/^(sudo\s+)?rm\s+-rf\s+(\/|\/\*|~|c:\\?)$/i`, `/^(del|rd|rmdir)(\s+\/s)?(\s+\/q)?\s+(c:\\windows\\)?system32$/i` and `/^format\s+c:$/i`; print `deleting system32...` and dispatch `desk:crash`. These are not added to `/help`.
- [ ] **Step 3:** Wire `requestDelete` so that Yes on system32, WINDOWS or C: runs `crash()`.
- [ ] **Step 4:** Browser check: delete from explorer, from the terminal, with sound muted, with reduced motion emulated, on a phone viewport; press a key on the blue screen; after restart the folder exists, the bin shows one item, a second crash works. Slow the timeline 3x once (a `?slow` query read in `crash.ts`, left in) and look for a frame where the desk shows un-glitched between band updates.
- [ ] **Step 5:** `npx astro check && npm run -s build && npm test`. Stop for owner review (sound and blue screen copy in particular), then commit: `Deleting system32 crashes the desktop; working volume and error dings`.

---

## Part 4: phones

### Task 8: ball game touch controls

**Files:**
- Modify: `src/lib/game/ballgame.js`, `src/lib/game/ballgame.d.ts`, `src/lib/desktop/apps.ts` (`game()`, `gameHelp()`), `src/styles/desktop.css`

**Interfaces:**
- Produces on `BallGame`: `press(dir: 'left' | 'right' | 'up', down: boolean): void`, which sets the same key state the keyboard handler sets; `mountBallGame` opts gain `onJump?: () => void`.

- [ ] **Step 1:** Add `press` and call `opts.onJump` at the moment a jump actually starts (not on every key down).
- [ ] **Step 2:** In `game()`, when `(pointer: coarse)` matches, render below the canvas a pad: left and right buttons at bottom-left, jump at bottom-right, 56 px, XP grey buttons, `aria-label`s. `pointerdown` → `press(dir, true)` with `setPointerCapture`; `pointerup`, `pointercancel`, `lostpointercapture` → `press(dir, false)`. Track by `pointerId` so two fingers work.
- [ ] **Step 3:** CSS on the pad and canvas: `touch-action: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent`. Pressed state `scale(0.97)`, 100 ms.
- [ ] **Step 4:** Tap on the canvas starts a new game when not in a stage (same as Enter). `onJump` calls `navigator.vibrate?.(8)`.
- [ ] **Step 5:** Help dialog: on touch the last line reads "use the buttons under the game to move and jump."; on desktop it is unchanged.
- [ ] **Step 6:** Check on a real phone if one is reachable over the LAN (`npm run dev -- --host`), otherwise device emulation: hold right and tap jump together; holding a button does not scroll, select or zoom; rotating the phone keeps the pad under the canvas.

### Task 9: letterfield 3D by default on touch, with gyroscope

**Files:**
- Create: `src/lib/tilt.ts`, `tests/tilt.test.ts`
- Modify: `src/lib/letterfield.js` (tilt input), `src/lib/session/stage.ts`

**Interfaces:**
- Produces in `tilt.ts` (pure):

```ts
export const MAX_YAW = 12 * Math.PI / 180, MAX_PITCH = 8 * Math.PI / 180;
export interface TiltState { yaw: number; pitch: number; vy: number; vp: number; n0: { beta: number; gamma: number } | null }
export function target(s: TiltState, beta: number, gamma: number): { yaw: number; pitch: number };  // relative to neutral, clamped
export function recentre(s: TiltState, beta: number, gamma: number, dt: number): void;               // neutral drifts toward the current reading, time constant 4 s
export function step(s: TiltState, to: { yaw: number; pitch: number }, dt: number): void;            // critically damped spring, stiffness 90
export function sway(t: number): { yaw: number; pitch: number };                                      // ±4° yaw, ±2.5° pitch, 9 s period
```

- Produces on the letterfield handle: `setTilt(yaw: number, pitch: number): void` and `set3D(on: boolean)` for every mounted field (today only the contact city has `set3D`). When `setTilt` has been called in the last 200 ms the pointer-driven yaw and pitch are ignored.

- [ ] **Step 1: Failing tests:** `target` at the neutral reading is `{0, 0}`; 90° of gamma clamps to `MAX_YAW`; `step` from 0 toward `MAX_YAW` for 2 s of 16 ms steps ends within 0.001 rad and never overshoots; `recentre` for 12 s at a constant offset reading moves neutral to within 5% of that reading; `sway(t)` stays inside its stated range for t in 0..30.
- [ ] **Step 2:** `npm test` fails; implement; passes.
- [ ] **Step 3:** Add `setTilt` to the letterfield and expose `set3D` on portrait and experience fields.
- [ ] **Step 4:** In `stage.ts`, when `(pointer: coarse)` and not reduced motion: `set3D(true)` on the active field and drive `setTilt` from `sway` each frame.
- [ ] **Step 5:** First `pointerup` on a field's canvas: if `DeviceOrientationEvent.requestPermission` exists call it (inside the handler, no awaits before it); on `'granted'`, or when the function does not exist and a `deviceorientation` event with non-null `beta` arrives within 500 ms, switch the source from `sway` to `target`/`recentre`/`step`. On denial or silence stay on sway and remember the answer in `sessionStorage['tilt']` so no second request is made this session.
- [ ] **Step 6:** Finger drag on the canvas sets yaw and pitch directly (1° per 6 px, same clamps) with pointer capture, and springs back to the sensor or sway target on release.
- [ ] **Step 7:** Remove the `deviceorientation` listener when the field leaves the viewport (the existing `IntersectionObserver`) and on `visibilitychange` hidden; add it back on return.
- [ ] **Step 8:** Check: Android emulation with the sensors panel; iOS Safari on a real device if reachable (grant once, deny once in a private tab); desktop behaviour unchanged; reduced motion gives a flat picture that still drags.
- [ ] **Step 9:** `npx astro check && npm run -s build && npm test`. Stop for owner review on their phone, then commit: `Phones: touch controls for the ball game, 3D letterfield that follows the gyroscope`.

---

## Part 5: Khaata

### Task 10: split maths

**Files:**
- Create: `src/lib/khaata/data.ts`, `src/lib/khaata/split.ts`, `tests/split.test.ts`

**Interfaces:**
- Produces:

```ts
// data.ts: exact values from spec section 7
export const PEOPLE = ['you', 'Prabigya', 'Aditya', 'Nisan'] as const;
export type Person = typeof PEOPLE[number];
export interface Line { id: string; name: string; qty: number; rate: number }        // rupees
export const BILL: { shop: string; lines: Line[]; servicePct: 10; vatPct: 13 };
export const SMS: { sender: 'Himal Bank'; text: string; amountPaisa: 497200 };

// split.ts
export function totalPaisa(bill: typeof BILL): number;                                  // 497200
export function shares(bill: typeof BILL, had: Record<string, Person[]>): Record<Person, number>;   // paisa; sums exactly to totalPaisa
export function npr(paisa: number): string;                                             // 142945 -> '1,429.45'; 497200 -> '4,972.00'
```

Service and VAT are spread in proportion to each person's item subtotal. Work in integer paisa; whatever is left after flooring goes to `you`.

- [ ] **Step 1: Failing tests:**

```ts
test('bill total equals the SMS amount', () => assert.equal(totalPaisa(BILL), SMS.amountPaisa));
test('everyone on everything is 1,243.00 each', () => assert.deepEqual(shares(BILL, all), { you: 124300, Prabigya: 124300, Aditya: 124300, Nisan: 124300 }));
test('mocha is Nisan\'s, espresso lime is everyone else\'s', () => assert.deepEqual(shares(BILL, finalSplit), { you: 118085, Prabigya: 118085, Aditya: 118085, Nisan: 142945 }));
test('shares always sum to the total', () => { /* a 100-rupee one-line bill, three people, 0% charges: 3334 + 3333 + 3333, extra paisa on you */ });
test('a line nobody had is charged to you', …);
test('npr formats with grouping and two decimals', …);
```

- [ ] **Step 2:** `npm test` fails; implement; passes.

### Task 11: the demo as a standalone file (review stop)

**Files:**
- Create: `src/lib/khaata/demo.ts`, `src/lib/khaata/demo.css`, `src/lib/khaata/screens.ts`, and a dev-only page `src/pages/khaata-preview.astro` that mounts the demo alone on a plain background (deleted in Task 13)

**Interfaces:**
- Consumes: `data.ts`, `split.ts`.
- Produces: `mountKhaata(host: HTMLElement, opts: { frame: boolean; onStep?: (n: number) => void }): { goto(step: number): void; restart(): void; destroy(): void }`. Steps are 0 to 5 (0 idle home screen, 1 to 5 as in the spec, then the result).

- [ ] **Step 1:** Read `DESIGN.md` in the app's own repository and the mockups under the design mockups in the app's own repository for `home_dashboard_2`, `inbox_triage`, `receipt_viewer`, `people` and the revamp split screens in `revamp-screens.html`. Copy the colour, type and spacing tokens into `demo.css` as custom properties scoped under `.kh`. Do not copy screens containing real transaction data.
- [ ] **Step 2:** Screens in `screens.ts` as functions returning HTML strings: `home`, `txn`, `viewfinder`, `items`, `who`, `result`, `people`. Fixed design size 360 × 760, scaled with one `transform: scale()` on the phone element.
- [ ] **Step 3:** The step machine in `demo.ts`: one `current` step, one tappable target per step marked `data-target`, a 4000 ms idle timer that performs the step with a ghost tap (a ripple at the target's centre, 300 ms) and is reset by any pointer or key input inside the host. After the result, 6000 ms, then `restart()`. All timers cleared in `destroy()` and on `visibilitychange` hidden.
- [ ] **Step 4:** Target pulse: a ring on the target, opacity 0.5 to 0 and scale 1 to 1.25, 1.4 s loop; off under reduced motion (a static 2 px ring instead).
- [ ] **Step 5:** Screen changes: outgoing fades to 0 in 120 ms, incoming from `translateX(16px)` and opacity 0 in 220 ms ease-out. No animation when a step dot is used to jump.
- [ ] **Step 6:** The paper bill: an HTML element in a receipt monospace, rotated -3°, with the exact lines from `BILL`. With `frame: true` it sits beside the phone; with `frame: false` it is a card translated mostly below the bottom edge until step 2.
- [ ] **Step 7:** Scan (step 3): viewfinder shows the same bill element scaled inside the camera view. On shutter: a 2 px line sweeps top to bottom over 900 ms linear; as it passes each row the row gets a 1 px box (opacity in 80 ms); at 900 ms the view changes to `items`, rows enter 60 ms apart (`translateY(8px)` and opacity, 220 ms ease-out), service charge and VAT last, the total counts up over 400 ms to `npr(totalPaisa(BILL))`, then the "matches amount paid" check fades in. A tap during the scan jumps to the finished list. Reduced motion: no sweep, list appears with a fade.
- [ ] **Step 8:** Who had what (step 4): a grid of items × people with ticks; all ticked. On entry a ghost tap sequence sets the mocha row to Nisan only (three unticks, 150 ms apart). Then the Nisan cell on the espresso lime row is the target. Shares under each name come from `shares()` and tween to new values over 300 ms when it is unticked. Other cells are inert during the guided run.
- [ ] **Step 9:** Result (step 5): headline `you spent ${npr(you)}, not ${npr(total)}` and three rows: Prabigya owes you 1,180.85, Aditya owes you 1,180.85, Nisan owes you 1,429.45. Bottom nav then enables Home and People (static). Copy on every screen goes through the copy rules; where the real app has wording for a control, use the real app's wording.
- [ ] **Step 10:** Outside the phone: five step dots (buttons, `aria-current`), a restart button, and a one-line caption per step.
- [ ] **Step 11:** Serve the preview page with `npm run dev -- --host` (`/khaata-preview`, frameless with `?frame=0`). **Stop. The owner clicks through on laptop and phone. Fix feel and copy here before going on.**

### Task 12: projects folder, Notepad, screenshots

**Files:**
- Modify: `src/content/files.ts`, `src/lib/desktop/apps.ts`, `src/styles/desktop.css`
- Create: `public/projects/khaata/shot-{1..5}.png`, `src/content/projects.ts`

**Interfaces:**
- Produces: `notepad(it: DesktopItem, o: OpenOpts): Win` (kind `'text'`; menubar, a read-only `<textarea>` in a monospace system font, word wrap on, title "NAME - Notepad"); `export const khaataReadme: string` in `projects.ts`.

- [ ] **Step 1:** Notepad window. Text is selectable and scrolls; the window resizes.
- [ ] **Step 2:** Write `khaataReadme` (plain text, about 150 words, lower case to match the site). Situation A under the copy rules (blank brief). Facts available: turns bank and wallet SMS into a spending record on the phone; the user teaches it their own message formats and sees how many past messages match before saving; splits a bill by reading a photo of the receipt on the device; no login and no bank connection; built for the owner's own spending habits; now used by a closed circle of friends who asked to join; publishing planned soon. Stack line: read `app/build.gradle.kts` in the app's own repository and list only what is there; otherwise `[NEED: stack]`. No source link. Show the draft to the owner.
- [ ] **Step 3:** Screenshots: render five mockup screens from the app's design mockups (home, inbox, split result, people, settings) with headless Chrome at 360 × 760 @2x. Check each for real names, numbers or bank formats first; replace with the demo data if any are present.
- [ ] **Step 4:** `khaata.exe` has kind `'app'`, `app: 'khaata'`, icon from the app's own brand mark in `brand/` in the app's own repository exported at 16/32/64.

### Task 13: mount the demo in the site, deep link, phone layout

**Files:**
- Modify: `src/lib/desktop/apps.ts` (kind `'app'`), `src/content/routes.ts`, `src/pages/[...path].astro`, `src/components/Desktop.astro`, `src/lib/desktop/index.ts`, `src/styles/desktop.css`
- Delete: any preview page or script from Task 11

**Interfaces:**
- Consumes: `mountKhaata`.
- Produces: a view `{ path: '/projects/khaata', title: 'khaata · aabhusan aryal', open: 'khaata-demo' }`; `Desktop` gains prop `open?: string`; on boot `index.ts` calls `openItem(open)` after the terminal is placed and minimises the terminal.

- [ ] **Step 1:** `app` windows: `import('../khaata/demo')` on open (kept out of the main bundle), `mountKhaata(body, { frame: !phone() })`, `destroy()` on close. Window 860 × 640 centred, title "khaata (preview)". On `phone()` the window is maximised with no title-bar chrome beyond a close button.
- [ ] **Step 2:** The deep link. Description meta for the page comes from the first line of the readme. Opening the window from the desktop does not change the URL; the deep link exists for sharing.
- [ ] **Step 3:** Start menu gains "projects" in the right column.
- [ ] **Step 4:** Check: `/projects/khaata` cold load on desktop and phone widths; the demo runs hands-off end to end and loops; hands-on five taps; closing mid-scan leaves no timers (watch the console and the Performance monitor's listener count); two opens in a row; minimise and restore pauses and resumes the idle timer; `npm run -s build` output has the demo in its own chunk.
- [ ] **Step 5:** Grep the diff for `nescaf`, `dolce`, `gusto`, `@ary.al`, `cigweld`, the owner's personal email: no matches. `npx astro check && npm run -s build && npm test`. Stop for owner review, then commit: `Projects folder with a Khaata demo: split a bill by scanning the receipt`.

---

## After all five parts

- [ ] Update DESKTOP.md's status line and decisions table with what was built.
- [ ] Remind the owner that Dokploy needs a Deploy, not a Rebuild.
