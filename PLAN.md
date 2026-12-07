# portfolio-tty: plan

## Concept

**`/dev/tty`, a terminal session that has been running since age 12.**

Direction 08 from the Preamb directions ("/dev/tty") supplies the surface:
- typed characters on green-bar paper
- one theme only, with no day/night toggle; the palette is picked from the prototypes (green-bar / amber phosphor / heat bands)
- IBM Plex Mono
- a lowercase, literal, dry voice

The Aster shader lab supplies what moves: heat-band SDF fields, wobble, ripple and grain.

The story is shown through dated objects, never stated with words like "passion":

> hydraulic dozer + a macromedia flash game (featured in nagarik dainik, age 12)
> → election vote-count bot → senior software engineer.
> same instinct, better error handling.

## The letterfield (signature piece)

Direction 08's ASCII field is rebuilt as a real GPU shader using Aster's field logic.

- **Renderer:** one WebGL2 fullscreen fragment shader, split into a cell grid.
- **Per cell:**
  - The field value at the cell centre combines two parts:
    - an SDF of the current shape, turned into heat bands
    - d08's wave sum (three plane waves plus a radial ripple)
  - That value picks a glyph from a ramp atlas. Either the letters of the name, or a glyph set per era (prototype decides).
  - The atlas is drawn into a canvas in Plex Mono and uploaded as a texture.
  - The glyph is coloured by its band, in the single chosen palette.
- **Shapes per era:** each is a canvas-rasterised SDF, morphing into the next on scroll:
  - dozer silhouette (age 12)
  - Flash-era sprite
  - ballot box with ticking counts (KTMVotes)
  - bus-route graph (Marga)
  - vector-field arrows (Kshetra)
  - MCP / agent node graph (now)
- **Pointer:** a spring-smoothed ripple origin. It is decorative, so springs are fine.
- **Cost and fallbacks:**
  - Render only while visible.
  - Cap DPR at 1.5.
  - Reduced motion: one static frame.
  - No WebGL: the CPU fallback (d08's original approach).
  - The canvas is `aria-hidden`, and all content is real DOM text.

## Layout: terminal left, letterfield right

The page is split into two panes. On a phone they stack: the shader becomes a short band on top and the terminal goes below it.

- **Left, the terminal:** a real `<input>` prompt plus a scrollback of command output, all in real DOM.
  - On load it runs `/whoami` automatically, so nobody lands on an empty prompt.
  - Every command also shows as a clickable chip under the prompt. Nobody has to type, and phones work.
  - `Tab` completes and `↑`/`↓` walk the history. Unknown commands get a dry error that points to `/help`.
- **Right, the letterfield:** the shader shows whatever the current command is about. When the command changes, it morphs to a new shape (ease-in-out).
- **Routes:** every command is also a real Astro page (`/whoami`, `/experience`, …), prerendered for SEO, sharing and no-JS. The terminal intercepts navigation and keeps the URL in sync.

### Commands

| command | output (left) | shader (right) |
| --- | --- | --- |
| `/help` | list of commands + shortcuts | name letters, idle |
| `/whoami` | about, written kid → now | photo of me as a kid morphing into me now. Driven by the line being read (hover / scroll position); after a few idle seconds it falls back to a slow timed loop. |
| `/experience` | one entry per role: dates, role, what I did, stack | company logo, then that role's stack logos in turn. The shader follows the entry in view or focused. |
| `/projects` | marga, kshetra, dhwani, ktmvotes | per-project shape (route graph, vector field, waveform, ballot box) |
| `/cv` (also a download button) | generates a CV PDF styled like the site (design TBD) | – |
| `/contact` | email + links, `exit 0` | – |
| `/theme [name]` | lists or switches palettes | palette swap, instant |
| `/clear` | clears scrollback | – |

### Images in the shader

Photos and logos become luminance or alpha masks: preprocessed at build time to grayscale, background removed, contrast pushed. They are sampled exactly like the SDF shapes, so glyph density follows brightness. A morph between two images is a cross-dissolve in glyph space.

Assets needed from me:
- a photo as a kid and one now
- company logos
- stack logos as SVG (simple-icons covers most)

The freelance coffee client stays unnamed: draw a cup shape, not their logo.

### Themes

- A curated set picked from the prototypes (amber phosphor, heat bands, plus a few flat/gradient ones).
- Switch with `/theme` or the `t` key.
- The choice is saved in localStorage. Switching is instant (keyboard action: no animation).

### Commands (decided 2026-12-06)
- Listed (help, prompt): /whoami, /experience, /help, /clear.
- Easter eggs, never listed anywhere but still work when typed: /fall, /explode, /3d, keys g, x, 3.
- /github slab carries no label text.
- Prompt: zsh-style menu (shows on focus or `/`, arrows/tab select, enter runs). No chip buttons.
- Reading order is one scroll session, snapping page by page: /whoami → /experience (one page per role) → /github. /help and /clear never become pages; their output sits above the prompt.
- Crossing into a new command: header path + counter change, the page opens with `$ /cmd`, the right pane crossfades to that command's layer, the previous page ends with `↓ /next`.
- Logo glyph text is static (letterfield `textCrawl: false`), no crawl.
- Themes: header button shows the current palette as coloured blocks plus the name in its accent. It opens a list where each row is drawn in that theme's own bg/accent/palette. Hover or arrow keys preview live (CSS vars + `setColors` on the shaders, no remount); click or enter keeps it (localStorage `tty-theme`); leaving or esc reverts. Also `/theme [name]` and the `t` key.

### Effects (decided 2026-12-06)
- 3D is hover-driven everywhere (decided 2026-12-06): pointer over a shader pane = 3D, leaving = flat again. `3` / `/3d` pins it (also the touch fallback); esc unpins. /github starts as a flat calendar and rises into the city.

- **3D tilt** (`3`, `/3d`): the field becomes a relief that tilts with the mouse and stays live, so morphs keep running.
  - Known issue, parked: the depth mapping is wrong and needs a fix.
- **Fall** (`g`, `/fall`): every glyph drops off-screen. Running it again lifts them back.
- **Explode:** prototyped, cut.
- `t` cycles themes.
- **Key conflict:** while the prompt has focus, keys type. `Esc` leaves the prompt, then single-key shortcuts work, and `/` returns to the prompt.
- All effects are off under reduced motion.

### Glyphs

- Default ramp: dev symbols (`. · : ; - = + * < > / \ | { } [ ] ( ) # $ _ ~`), auto-sorted by ink coverage.
- **Context text mode:** a logo is drawn with its role's copy, and a stack icon with its name.
- **Devanagari:** supported per grapheme cluster, in IBM Plex Sans Devanagari. Use it on /projects (मार्ग, क्षेत्र).

### MCP server

Every terminal command is a tool: `help`, `whoami`, `experience`, `projects`, `contact`.
- The text is written in first person, so an agent connected to it answers as me.
- It uses the same content collections as the terminal, so the two can't drift apart.
- `/help` and `/contact` show the MCP URL plus a copy-paste config snippet.

### Site furniture
- version stamp, "last updated"
- `llms.txt`
- `/mcp` endpoint

## Motion rules (Emil)

- **Letterfield morph:** driven by scroll, ease-in-out `cubic-bezier(.77,0,.175,1)`. Pointer uses a spring.
- **Entrances:** ease-out `cubic-bezier(.23,1,.32,1)`, 200–300ms, staggered 30–60ms per log entry, starting once.
- **Typed text:** only the auto-run `/whoami` on load is typed out. User commands print instantly.
- **Keyboard:** keyboard actions are never animated.
- **Hover:** gated to `(hover:hover) and (pointer:fine)`. Pressables scale to `.97` when pressed.
- **Reduced motion:** opacity only. Static frames, no typing.

## Rules from the inspiration research

**Take:**
- the document metaphor applied everywhere (Seif, Moore)
- career as a log with numbers
- one central interaction
- signals that the site is alive (version, last updated)
- keyboard-first navigation
- first-person headings

**Avoid:**
- loader or ENTER gates
- WebGL with no text behind it
- placeholder content
- toy interactions that destroy content

## Content rules (from the LinkedIn audit)

- Links: github.com/aabhusanaryal, linkedin.com/in/aabhusanaryal. X/Twitter: unconfirmed, leave out for now.
- GitHub graph: `scripts/fetch-contributions.ts` writes `src/data/contributions.json` at build time (public calendar, no token). Rendered by `src/lib/commit-graph.ts`.
- Logo masks: `scripts/prep-logo.swift` turns any logo render into a high-contrast silhouette (`assets/logos/masks/`).

- Copy rewritten 2026-12-06 (first person, lowercase, warm; his words: "fiddler", "curious soul"). Lives in the session board for now.
- Naming (updated 2026-12-06): The coffee client is "a global coffee brand", never named or linked (as on LinkedIn), "helped build". Still unnamed: Cigweld ("a major Australian manufacturer"), the health department ("australian healthcare data"), other Intuji clients.
- /whoami: "a national newspaper", never the paper's name. Grade 7, not "age 12". No new facts beyond the approved draft (no first-computer paragraph). Spelling: Revampthon. No mentoring line, no security-audit line, no KPI-workflows line.
- Intuji is one entry with a two-row promotion timeline (senior jul 2026 – now; software engineer, backend & ai mar 2025 – jul 2026).
- Codecademy: say the CEO mentioned the covid tracker in the ten-year letter (codecademy.com/resources/blog/a-decade-of-learning-with-our-ceo-zach-sims, 2021-08-18). The original feature article is gone.
- Contact email comes from .env in the real build; board shows aabhusan@ary.al (alternative: hello@aabhusan.ary.al).
- Projects section skipped for now.
- Don't mention Kathmandu in prose.
- IntujiOS: "helped build". The ETL is "built", not "migrated".
- Banned words: robust, leveraging, seamlessly, passionate.
- Childhood: concrete objects only, no "prodigy".

## Stack

- Astro + TypeScript. Static by default, zero JS except the letterfield island.
- Raw WebGL2, no three.js. Letterfield is one `<script>` module.
- Content in Astro content collections (`src/content/`), shared by page, `llms.txt` and MCP.
- MCP: Astro server endpoint `src/pages/mcp.ts` (on-demand, `prerender = false`) using `@modelcontextprotocol/sdk` streamable HTTP + zod. Everything else prerendered.
- Vercel adapter.

## References (open and test)

- **Letterfield / ASCII shader:**
  - play.ertdfgcvb.xyz
  - alexharri.com/blog/ascii-rendering (shape-aware glyph choice)
  - offscreencanvas.com/issues/webgl-ascii (glyph-atlas technique)
  - astrodither.robertborghesi.is
  - helloshivam.com (pointer-reactive WebGL hero)
- **Terminal / tty:**
  - ertdfgcvb.xyz (mono restraint)
  - terminal.mariomh.com (an anti-reference: a shell UI gets tedious)
  - int10h.org/oldschool-pc-fonts
- **Man page / changelog:**
  - gyptazy.com (a portfolio as a man page)
  - keepachangelog.com
  - linear.app/changelog
  - mikematas.com (a single dated column)
- **Print / paper metaphor:**
  - niccolomiranda.com (broadsheet)
  - pdp8online.com/images/greenbar.shtml (green-bar specs: 132 cols, 3-line bands)
- **Document / log:**
  - seifrinat.com
  - jonathanmoore.com
  - quentinhocde.com
  - driesbos.com (work as a table)
- **Personality:**
  - mattrothenberg.com
  - oluwatobisalawu.com
  - destroytoday.com
  - blode.co (llms.txt + MCP)
- **Keyboard:** ntch.design

## Phases

1. Letterfield prototypes (done): https://claude.ai/artifact/HYTE5KzWvstfzTBegiCBxm. Pick palette + glyph set.
2. Copy pass: changelog, man page, case files.
3. Build the site sections.
4. Polish: a11y, perf (Lighthouse), reduced motion, mobile.
5. Deploy, plus llms.txt and the MCP server.

## Handoff (2026-12-06)

- City motion decided: **ripple**. `src/lib/commit-graph.ts` now carries the motion code with ripple as default, plus `setColors`.
- Build plan for the implementer: `IMPLEMENTATION.md`. Approved prototype copied to `reference/session-board.dc.html`; shader engine at `src/lib/letterfield.js`.
