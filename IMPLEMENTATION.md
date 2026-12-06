# portfolio-tty: implementation plan

Handoff document for building the real site. Read this, then `PLAN.md` (design history and rules), then the three reference sources listed below.

## 1. What is being built

A personal portfolio for Aabhusan Aryal that reads like a terminal session. One page, two panes:

- **Left (560px on desktop):** a terminal. It shows three commands in order, `/whoami`, `/experience`, `/github`, as pages you scroll through like a CV. A prompt at the bottom takes typed commands.
- **Right:** a WebGL view that belongs to the current command. A glyph-shader portrait for `/whoami`, glyph-shader logos for `/experience`, and two 3D commit-graph cities for `/github`.

The design is finished and approved on a prototype board. **The job is to port that board faithfully into an Astro site, not to redesign it.** Where this plan and the board disagree, the board wins; ask before changing behaviour.

## 2. Sources of truth (all in this repo)

| File | What it is |
| --- | --- |
| `reference/session-board.dc.html` | The approved prototype: all markup, copy, CSS, and behaviour logic in one file. Port from this. |
| `src/lib/letterfield.js` | The glyph shader engine (portrait + logos). Working code, plain script that sets `window.Letterfield`. |
| `src/lib/commit-graph.ts` | The commit-graph city renderer. Working code, exports `mountCommitGraph`. Default motion is already `ripple` (the chosen one). |
| `scripts/fetch-contributions.ts` | Fetches both GitHub calendars into `src/data/contributions/*.json`. No token needed. |
| `assets/` | Portrait masks, logo masks, stack icons (see section 6). |
| `PLAN.md` | Decisions and content rules. The "Commands" and "Content rules" sections are binding. |

About the board file: it runs on a prototype runtime (`<x-dc>`, `{{bindings}}`, `<sc-for>`, `<sc-if>`, `class Component extends DCLogic`). That runtime does not exist in the real site. Read it as a spec: the markup shows structure and copy, the `<style>` block is the CSS, and the `Component` class is the behaviour. `/_blob/<id>` URLs in it are prototype asset links; use the local files in `assets/` instead.

## 3. Stack

- Astro + TypeScript, static output. Vercel adapter (needed only for the MCP route in phase 5).
- No UI framework. The session page is one Astro page plus one client script (vanilla TypeScript). The board's logic is about 250 lines; a framework adds nothing.
- Raw WebGL2 through the two existing engines. No three.js.
- Font: IBM Plex Mono 400/500/700, self-hosted (`@fontsource/ibm-plex-mono`), not Google Fonts.
- Start with `git init`. Commit per phase.

## 4. Suggested structure

```
src/
  content/
    whoami.ts          # headline, paragraphs (each with its portrait `age` 0..1), email from env
    experience.ts      # roles: company, timeline rows or date line, bullets, stack line, logo + stack icon names
    commands.ts        # listed commands with descriptions; hidden commands
    themes.ts          # the 10 themes (copy THEMES from the board verbatim)
  lib/
    letterfield.ts     # port of letterfield.js to an ES module exporting mount()
    commit-graph.ts    # as is
    session.ts         # client script: scroll/sections, prompt + menu, themes, effects
  components/
    Terminal.astro, Whoami.astro, Experience.astro, Github.astro, Prompt.astro, ThemePicker.astro, Stage.astro
  pages/
    index.astro        # the session
    [...path].astro    # /whoami, /experience, /experience/<role>, /github: same session, that page first (see 7.8)
    llms.txt.ts        # phase 5
    mcp.ts             # phase 5, prerender = false
  data/contributions/  # generated
public/
  shapes/              # portrait masks, logo masks, stack icons copied from assets/
```

All visible copy lives in `src/content/`. The page, `llms.txt`, and the MCP server read the same objects.

## 5. Copy

Take the copy **verbatim** from `reference/session-board.dc.html` (the `/whoami` article, the five `.job` articles, the `CMDS` array). It was rewritten and approved line by line. Do not rephrase, add facts, or "improve" it.

Binding content rules (also in `PLAN.md`):

- Named: Intuji, Nescafé Dolce Gusto Thailand (linked to `https://www.dolce-gusto.co.th/en`, "helped build"), 108 Capital, Leapfrog Technology, Hostman.
- Not named: the Australian manufacturer, the health department ("australian healthcare data"), the newspaper ("a national newspaper"). No "Kathmandu" in prose.
- "Grade 7", not "age 12". "Revampthon" spelling. IntujiOS is "helped build". The ETL is "built", not "migrated".
- Banned words: robust, leveraging, seamlessly, passionate. No status tags like `[active]`.
- Intuji is one entry with a two-row timeline (senior software engineer, jul 2026 – now; software engineer, backend & ai, mar 2025 – jul 2026).
- No helper or hint text anywhere ("scroll for the next role" and similar were removed on purpose). The only navigation hints are the `↓ /experience` and `↓ /github` lines at the foot of a section.
- Email: read from `PUBLIC_CONTACT_EMAIL` in `.env` (value `aabhusan@ary.al`). Add `.env.example`. Never hardcode any other address.

## 6. Assets

Copy into `public/shapes/` and reference by path.

| Shape name in the board | Local file |
| --- | --- |
| portraits (kid, now) | `assets/masks/kid.png`, `assets/masks/now.png` |
| `108 capital`, `hostman` | `assets/logos/masks/108capital.png`, `assets/logos/masks/hostman.png` |
| `intuji`, `leapfrog` | `assets/logos/raw/intuji-mark.svg`, `assets/logos/raw/leapfrog-mark.svg` (most likely; compare against the board visually, the full wordmark files are the alternative) |
| `coffee` | drawn in code (`{ draw: 'cup' }` in the engine), no file |
| stack icons | `assets/logos/stack/*.svg` (`azure` = `microsoftazure.svg`, `next.js` = `nextdotjs.svg`, `node` = `nodedotjs.svg`, `nest.js` = `nestjs.svg`) |

New logos go through `scripts/prep-logo.swift` (usage is in its header) to get a high-contrast mask.

## 7. Behaviour spec

Every item below exists in the board's `Component` class. Port the logic; keep the numbers.

### 7.1 Sections and snap scroll
- The terminal log is a vertical scroll container with `scroll-snap-type: y mandatory`. Pages: 1 for `/whoami`, 5 for `/experience` (one per role), 1 for `/github`. Each page has `scroll-snap-align: start; scroll-snap-stop: always; min-height: 100%`.
- On scroll (rAF-throttled), the page nearest the top decides the current section and role (`onScroll`, `enter`).
- Entering a new section: header path changes (`aabhusan@tty: ~/experience`), the counter shows `02 / 05` only inside `/experience`, the right pane crossfades to that section's layer (opacity 280ms ease, scale .985 to 1 over 320ms `cubic-bezier(.23,1,.32,1)`), any active effect on the old section is cleared, and prompt output is cleared.
- Each section opens with `$ /command` in the accent colour.
- A page taller than the pane must still be scrollable to its end before the next snap. The owner will review scroll feel on the real build; expect feedback here.

### 7.2 Right pane ("stage")
Three stacked absolutely-positioned layers; only the current one is visible and takes pointer events.
- **whoami:** letterfield with the two portrait masks. Hovering a paragraph calls `blendTo(age)` with that paragraph's `data-age` (0 = kid, 1 = now).
- **experience:** letterfield with the logo and stack shapes. On entering a role: show its logo, then cycle its stack icons (first step after 2400ms, 1500ms per icon, 2600ms pause on the logo), stopping when the section is left (`activate`). In the default `glyphMode: 'context'`, a logo is drawn with that role's own text and an icon with its own name. Text is static: mount with `textCrawl: false`.
- **github:** two commit-graph canvases stacked (personal, work), each with the username label and a hover tooltip (count + date). Mount options: `interaction: ['light']`, `view: '2d'`, `hover3d: true`, motion `ripple`. No slab label, no spotlight.
- The stage canvases are `aria-hidden` (letterfield) or `role="img"` with a label (cities). All content exists as real DOM text on the left.

### 7.3 Hover 3D
Pointer over a pane tilts it into 3D; leaving returns it flat. Built into both engines (`hoverTilt: true` for letterfield, `hover3d: true` for the graph), with intent delays and interruptible springs. Only on `(hover: hover) and (pointer: fine)`.

### 7.4 Prompt and command menu
- Input with placeholder `type /`. `/` from anywhere focuses it; `Esc` leaves it.
- On focus, or while the text starts with `/`, a zsh-style list appears above the input with the listed commands and descriptions, filtered by what is typed. Arrow keys and Tab move the selection with no animation; Enter runs the selection (or the typed text if it is an exact command); mouse hover selects, mousedown runs.
- Listed commands: `/whoami`, `/experience`, `/github`, `/theme`, `/help`, `/clear`.
- `/whoami`, `/experience`, `/github` jump to that section **instantly** (set `scrollTop`, no smooth scroll: typed and keyed actions never animate).
- `/help` prints the list. `/clear` removes prompt output. Unknown: `<cmd>: command not found. type / for the list`. Output renders in a small block above the prompt, not in the scroll log.
- Hidden commands (work, never listed anywhere): `/fall` (alias `/gravity`), `/explode`, `/3d`, and keys `g`, `x`, `3`. On `/github`, `3` and `/3d` pin the cities in 3D; `Esc` unpins.
- With focus outside the input: `j` / `↓` / `PageDown` next page, `k` / `↑` / `PageUp` previous page, both instant.

### 7.5 Themes
- Ten themes, defined in the board's `THEMES` object: `bg, panel, ink, text, muted, line, accent, hot, pal[]`. Default `dusk`.
- All colours are CSS custom properties on the root (`--bg --panel --ink --text --muted --line --accent --warm`, where `--warm` is the second-to-last palette colour). No hex literals in component CSS.
- Header button, top right: the current palette as a row of `█` characters, then the theme name in its accent colour. It opens a popover list (150ms, scale .97 to 1, origin top right) where each row is drawn in that theme's own background, accent, and palette. `>` marks the current theme.
- Hovering or arrowing through rows previews the theme on the whole page immediately, shaders included, by calling `setColors()` on both letterfields and both graphs (no remount). Leaving the list, blur, or `Esc` reverts. Click or Enter commits and saves to `localStorage['tty-theme']`.
- `t` opens the picker. `/theme` opens it; `/theme <name>` switches directly.
- Apply the saved theme before first paint (inline script in `<head>`) to avoid a flash.

### 7.6 Motion rules (Emil Kowalski's rules; do not relax)
- Easing for UI: `cubic-bezier(.23,1,.32,1)`. Never ease-in.
- No animation on keyboard-initiated or typed actions.
- Hover effects only on fine pointers. Exits faster than entrances.
- `prefers-reduced-motion`: CSS transitions off; both engines already render settled frames.

### 7.7 Fallbacks and small screens
- **No WebGL2 / mount failure:** hide the stage, let the terminal take the full width. Nothing may depend on the canvas.
- **No JavaScript:** the three sections render as one readable page in order; prompt and theme button are hidden.
- **Under ~900px:** stack. Stage becomes a band on top (about 40vh), terminal below. The 560px terminal width and 1280x760 frame in the board are prototype sizes; the real layout fills the viewport (`100dvh`), terminal `clamp()`-ed around 560px.
- Minimum 44px touch targets for the prompt, menu rows, and theme rows on touch devices.
- Pause engines when off-screen or the tab is hidden (both already skip work when not visible; verify). Cap DPR at 1.5.

### 7.8 URLs and metadata

The URL always names what is on screen, so any view can be shared by copying the address bar.

- Routes: `/` and `/whoami` (same view; `/` is canonical), `/experience`, `/experience/<role>` (`intuji`, `nescafe-dolce-gusto`, `108-capital`, `leapfrog`, `hostman`), `/github`. Each is a real prerendered page: the same session, opened with that page first in view. It must land there with no visible scroll from the top (set the scroll position before first paint).
- Whenever the current page changes, by scrolling, a typed command, the menu, or `j`/`k`, update the address with `history.replaceState` (not `pushState`: scrolling through a CV must not fill the back button). Update `document.title` to match (`/experience: intuji · aabhusan aryal`).
- `/help`, `/clear`, `/theme` and the hidden commands never change the URL. The theme is a personal setting and stays out of it.
- An unknown path renders the session at `/whoami` with the prompt output `<path>: command not found. type / for the list`, served with a 404 status.
- Each route has its own title, description and Open Graph tags, generated from `src/content/`, so a shared link previews the right section. One Open Graph image is enough for now. `lang="en"`, canonical URLs.

### 7.9 Adding a command later

New sections (`/projects` is the next one) must not need changes to the session logic. Keep one registry, `src/content/commands.ts`, where each entry declares: name, description, listed or hidden, whether it is a scroll section, its content source, and which stage layer it mounts (`{ mount(el, theme), setColors(theme), destroy() }`). Scroll order, routes, the menu, `/help`, `llms.txt` and the MCP tools are all derived from that registry. `session.ts` should stay split into small modules (sections, prompt, themes, stage) with one shared state object, not one long file.

## 8. Phases and acceptance

Stop after each phase for review.

**Phase 1: skeleton**
- `git init`, Astro project, fonts, content files filled from the board, `.env.example`.
- Port `letterfield.js` to `letterfield.ts` as an ES module with the same API (`mount(canvas, opts)` returning `setColors, pick, effect, gravity, loadShapes, show, setGlyphs, blendTo, destroy`). Behaviour unchanged.
- Done when: `astro build` and `astro check` pass; a bare page renders all three sections' text with no JavaScript.

**Phase 2: the session page**
- Terminal, snap scroll, stage layers, prompt and menu, theme picker, hidden effects, all per section 7.
- Done when: side by side with the board, each of these matches: scrolling through all 7 pages, section crossfade, role logo and stack cycle, portrait blend on paragraph hover, cities rising on hover (ripple), every listed and hidden command, every key, the address bar following the current page (and each route opening on its page when loaded directly), theme preview/commit/revert on all 10 themes including the light one (`bone`).

**Phase 3: fallbacks and phones**
- Section 7.7 and 7.8.
- Done when: usable at 375px wide, with reduced motion, with WebGL disabled, and with JavaScript disabled; keyboard-only run through the page works with visible focus; Lighthouse accessibility at least 95.

**Phase 4: data and deploy**
- `scripts/fetch-contributions.ts` runs as a prebuild step; a failed fetch keeps the committed JSON and does not fail the build.
- Vercel project, domain, env var.
- Done when: production URL serves the site and the graphs show current data.

**Phase 5: machine-readable**
- `llms.txt` generated from `src/content/`.
- MCP endpoint at `/mcp` (`@modelcontextprotocol/sdk`, streamable HTTP, zod), read-only tools that return the same content (`whoami`, `experience`, `contact`). `prerender = false` for this route only.
- Done when: an MCP client can list and call the tools against the deployed URL.

## 9. Out of scope (parked; do not build)

`/projects`, the CV PDF, any new copy, any new section, changes to the shader look, and the known "3D depth" issue in the letterfield tilt. The old prototype boards on the canvas are not references; only `reference/session-board.dc.html` is.

## 10. Known unverified items

Be aware these were not render-checked by the plan's author; confirm them in phase 2 instead of assuming:

- The board's latest changes (theme recolour of the right pane, static logo text, new copy, node/nest/supabase icons) were only syntax-checked.
- `setColors` in `commit-graph.ts` assigns `opts.palette`; it may need a type tweak under `astro check`.
- Which Intuji and Leapfrog logo files the board used (section 6).
- The light theme (`bone`) on the shaders.

## 11. Working agreements

- Private data: the owner's personal email must never appear in code, commits, or requests to outside services. Only `PUBLIC_CONTACT_EMAIL`.
- Report honestly what was verified and how. A check that was not run is reported as not run.
- When behaviour is unclear, read the board's `Component` class first; ask the owner second.
