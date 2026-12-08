# Files, the system32 crash, phones, and the Khaata demo: design

Agreed with the owner on 2026-12-08, question by question. Builds on DESKTOP.md and IMPLEMENTATION.md.

## 1. Hover and whoami links

- Every paragraph and bullet in the terminal turns the accent colour on hover, on every page (whoami, experience, contact). Colour only; it drives nothing new.
- In the first whoami paragraph two phrases are clickable: "a national newspaper ran a story on both" opens the clipping in the picture viewer; "a ball game in macromedia flash" opens the game window. Pointer cursor, no underline. They are real buttons (Enter works).
- The clipping image is replaced with the real scan, cropped so the newspaper's name is not visible. Until the owner sends a new scan, use the one pasted earlier in the session history.

## 2. File tree

One tree backs the desktop, My Computer, the address bar, Up/Back and the terminal.

```
My Computer
├─ Local Disk (C:)
│  ├─ Documents and Settings\aabhusan\
│  │  ├─ Desktop            (the desktop's own items)
│  │  ├─ My Documents\      hikes, tinkering, projects\khaata
│  │  └─ My Pictures
│  ├─ Games\                about 35 flash games + "Top Flash Games"
│  ├─ Program Files\        a handful of era folder names
│  └─ WINDOWS\
│     ├─ system32\          about 12 plausible files, drivers\
│     └─ Fonts, Temp
└─ DVD-RAM Drive (D:)       "Please insert a disc"
```

- `projects` is on the desktop and is the same node as `My Documents\projects`.
- Explorer navigates in place: one window, Back, Up, address bar updates. On phones the task pane is hidden and a single tap opens.
- Games: names only, all with the generic `flash` icon, no game artwork. "Top Flash Games" has a yellow disc icon drawn by us. The owner named Aqua Energizer, Tarzan, Crypt Raider, Bubble Trouble, Fire and Ice; the rest are filled from the same era and shown to the owner to strike before shipping. Opening one shows an error dialog with a ding: it cannot be played.
- No My Music folder.

## 3. Delete

- Anything can be deleted: Delete key, right-click > Delete, the task pane's "Delete this file/folder", long-press on touch. A confirm dialog comes first.
- Deleted items go to the Recycle Bin; the bin icon shows as full; items can be restored from the bin.
- Nothing is stored. A reload brings everything back.

## 4. The system32 crash

- Deleting `system32` (from explorer, or typing `rm -rf /`, `del system32` or `rd /s system32` in the terminal): confirm, then a "Deleting..." progress dialog that reaches about 5%, then a screen glitch, then a blue error screen in our own words, then a restart into the landing sequence.
- After the restart system32 is back and the Recycle Bin holds one item, `system32`.
- Sound is synthesized in Web Audio, no files: one original error chord, then it sticks in a 40 ms loop with sagging pitch during the glitch, then silence at the blue screen. No Microsoft sound or wording is used.
- Reduced motion: no glitch; fade to the blue screen.

## 5. Sound

- The tray speaker toggles mute, remembered in `localStorage`. Default: on.
- Other than the crash, the only sound is a soft ding on error dialogs.

## 6. Phones

- Ball game: on-screen buttons on touch devices, left and right at bottom-left, jump at bottom-right, below the canvas. Hold to move, multi-touch. Tap the canvas to start. An 8 ms vibration on jump where supported. Help text mentions the buttons on touch.
- Letterfield: on touch devices the pictures are in 3D by default with a slow automatic sway. The first tap on a picture asks for motion access (needed on iOS); if granted the gyroscope drives the tilt, clamped to ±12° yaw and ±8° pitch, smoothed with a spring, neutral at the angle the phone was held and slowly re-centring. If declined or unavailable: finger drag only. Finger drag always works and overrides the sensor while touching. Reduced motion: flat, drag only. The sensor is off while the picture is off screen or the tab is hidden. Only the letterfield is affected.

## 7. Khaata

- The app in its own repository is shown as **Khaata**. Folder `projects\khaata\` holds `readme.txt` (opens in Notepad), `khaata.exe` (the demo) and `screenshots\` (mockups, never captures from the owner's phone). No source link; the repository is private.
- Status line for the readme: built for personal use to fix the owner's spending habits and track expenses; now used by a closed circle of friends who asked to join after seeing it; publishing planned soon. It must not read as local-only or as a store product.
- `khaata.exe` opens a window with a phone frame and, beside it, a paper restaurant bill. On screens up to 760 px wide the window is full-bleed, the frame is gone, and the bill is a card that peeks from the bottom until the scan step.
- Deep link `/projects/khaata` boots the desktop with the demo open.

### The demo: five taps

Only the current target is tappable and it pulses. If nothing is touched for 4 s the app performs the step itself with a ghost tap and moves on. At the end it holds for 6 s and loops. Step dots and a restart control sit outside the phone.

1. A notification drops in: `Himal Bank: NPR 4,972.00 spent at Jhamsikhel Kitchen`. Tap it; the transaction opens.
2. Tap "Split by receipt". A viewfinder opens on the paper bill.
3. Tap the shutter. A scan line sweeps the bill (about 1.5 s, skippable by tap), each line is boxed, then items drop into a list (60 ms apart), service charge and VAT last. The total ticks to 4,972.00 and "matches amount paid" appears.
4. Prabigya, Aditya and Nisan are already picked and every item starts ticked for all four. The app first shows the move itself: a ghost tap sets the mocha to Nisan only. Then the visitor unticks Nisan on the espresso lime row. Shares recalculate live.
5. Tap Save. Result screen: "You spent 1,180.85, not 4,972.00", and three people owe you.

After the result the bottom navigation unlocks two static screens, Home and People.

### Demo data

| Item | Qty | Rate | Amount |
| --- | --- | --- | --- |
| Pizza | 1 | 1,100 | 1,100 |
| Pasta | 1 | 700 | 700 |
| Momo | 2 | 300 | 600 |
| Espresso lime on the rocks | 3 | 350 | 1,050 |
| Mocha | 1 | 550 | 550 |
| Subtotal | | | 4,000 |
| Service charge 10% | | | 400 |
| VAT 13% | | | 572 |
| Total | | | 4,972 |

Shares: equal split is 1,243.00 each. Final split: pizza, pasta and momo are shared by all four; the mocha is Nisan's alone; the three espresso limes belong to you, Prabigya and Aditya. That gives Nisan 1,429.45 and Prabigya, Aditya and you 1,180.85 each. Any paisa left by a division stays with you.

The bank and the restaurant are invented. The friends' names are the owner's choice. Screens follow Khaata's own DESIGN.md and the revamp mockups.

Not in this version: teaching an SMS format, dictation.

## 8. Rules that apply to everything

- Copy follows the owner's copywriting rules: supportable claims only, `[NEED: ...]` for missing facts, no "it's not X, it's Y", no negation lists, no em dashes, none of: robust, leveraging, seamlessly, passionate. All site copy is lower case as elsewhere in the terminal; XP dialogs use sentence case.
- No Microsoft, Rockstar or Macromedia assets. Clients that must stay unnamed stay unnamed. Nagarik Dainik is named only in the ball game's Help.
- The contact email comes from `PUBLIC_CONTACT_EMAIL` only.
- Motion: entrances ease-out, UI under 300 ms, only `transform` and `opacity`, hover effects behind `(hover: hover) and (pointer: fine)`, reduced motion respected. The crash and the receipt scan are the two long animations.

## 9. Order

1. Hover and whoami links. 2. File tree, explorer, delete. 3. Crash and sound. 4. Phones. 5. Khaata, built first as one standalone HTML file for review, then moved into the site. One commit per part, reviewed in a browser by the owner before the next starts.
