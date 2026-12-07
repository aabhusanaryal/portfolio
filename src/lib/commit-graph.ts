// GitHub commit graph as a letterfield city.
// Every active day is a building: one box per storey, each wall textured with that day's glyph, plus a roof.
// The city stands on a slab whose front face carries a label in the same glyphs.
// Walls are opaque (a face tint under the glyph ink) so buildings occlude each other like solids.
// Heights are normalised by percentile rank among active days, so one huge day can't flatten the rest.
// The camera is fixed and faces the year head-on; interaction never moves it. Instead:
//   light     : the pointer is the light source; walls and roofs re-shade as it moves
//   spotlight : the hovered week rises a little and lights up, every other week dims
//   scrub     : the pointer is "now"; weeks after it sink into the slab, sweeping replays the year
//   xray      : hold the pointer down and the walls fade away, leaving only the glyphs
// Interactions can be combined (['light', 'spotlight']). Towers grow in once when first seen.
// view '2d' starts as the flat contribution calendar seen from above. With hover3d, pointing at the canvas
// tips the camera down to the street while the buildings rise out of their tiles week by week, and leaving
// folds it back flat. set3D(true) pins it up (keyboard, touch), set3D(false) unpins. One critically damped
// spring drives the whole move, so reversing mid-way keeps its velocity instead of snapping. The city's own
// interactions only switch on once it is mostly standing, so 2D is a plain calendar with a day hover.
// No dependencies. Reduced motion: no growth, no rise, light and scrub follow the pointer without springs.

export interface CommitDay {
  date: string;     // YYYY-MM-DD
  count: number;
  level: number;    // GitHub bucket 0..4
  week: number;     // column, 0 = oldest
  weekday: number;  // row, 0 = Sunday
}

export type CommitInteraction = 'light' | 'spotlight' | 'scrub' | 'xray';

export interface CommitWeek {
  index: number;
  start: string;    // date of the first day in the week
  total: number;
}

export interface CommitGraphOptions {
  /** 1–6 hex stops, dark to bright */
  palette: string[];
  /** the page colour behind the canvas: walls are tinted from it and distance fades into it */
  bg?: string;
  /** 'height' (default): colour by altitude, so the skyline reads as bands. 'activity': each tower one colour */
  colorBy?: 'height' | 'activity';
  /** opaque walls (default true) or glyph strokes only */
  solid?: boolean;
  /** what the pointer does; several may be combined. default ['light', 'spotlight'] */
  interaction?: CommitInteraction[];
  /** start flat ('2d') or as the city ('3d', default). switch later with set3D */
  view?: '2d' | '3d';
  /** PROTOTYPE: how the 2D -> 3D move is choreographed */
  motion?: 'unfold' | 'reveal' | 'ripple' | 'swell';
  /** rise into 3D while the pointer is over the canvas, fold flat when it leaves (fine pointers only) */
  hover3d?: boolean;
  /** text written across the front of the slab */
  label?: string;
  /** glyph per GitHub level, index 0 = empty day */
  glyphs?: string;
  /** colour of the hovered building */
  hot?: string;
  /** blend between percentile rank (0) and a log scale capped at the 90th percentile (1). default 0.35 */
  logMix?: number;
  /** reports the day and week under the pointer (or nulls), with a tooltip anchor in CSS px of the canvas */
  onHover?: (day: CommitDay | null, x: number, y: number, week: CommitWeek | null) => void;
}

export interface CommitGraph {
  /** pin the city up (true) or unpin it (false: flat again unless the pointer is over it). interruptible */
  set3D(on: boolean): void;
  /** live recolour without remounting (theme previews) */
  setColors(c: { palette?: string[]; bg?: string; hot?: string }): void;
  destroy(): void;
}

type Mat4 = Float32Array;

// faces: 0 front wall (+z), 1 left wall (-x), 2 right wall (+x), 3 roof (or the ground dot of an empty day),
// 4 slab front, 5 slab top, 6 one letter of the slab label. The camera faces +z head-on, so back walls are never seen.
const VS = `#version 300 es
in vec2 aC;
in vec4 iP;   // week, weekday, storey, glyph   (label letters: world x, 0, 0, glyph)
in vec3 iQ;   // activity 0..1, storeys in this tower, face
uniform mat4 uV, uP;
uniform float uStorey, uW, uGrow, uCols, uRows, uMaxS, uSlabH, uScrub, uRise, uP3;
uniform vec2 uFog;
uniform vec4 uSlab;   // half width, half depth, letter width, letter height
uniform sampler2D uLift;
out vec2 vL; out float vG, vQ, vHot, vFog, vAlt, vFace, vH, vDim, vWx; out vec3 vN;
void main() {
  float f = iQ.z; vec3 p; vec4 lh = vec4(0.);
  vAlt = 0.;
  if (f < 3.5) {
    lh = texelFetch(uLift, ivec2(int(iP.x), int(iP.y)), 0);   // r: rise, g: hovered, b: dim
    float g = clamp((uGrow - iP.x * 0.016) / 0.7, 0., 1.); g = 1. - pow(1. - g, 3.);
    g *= lh.a;   // 2D -> 3D: each building's rise, choreographed on the CPU
    float k = clamp((uScrub - iP.x + 1.) / 2.5, 0., 1.); k = k * k * (3. - 2. * k);   // sunk past the scrub line
    float sy = uStorey * g * k * (1. + uRise * lh.r), hw = uW * .5;
    vec3 c = vec3(iP.x - (uCols - 1.) * .5, 0., iP.y - (uRows - 1.) * .5);
    float y = (iP.z + aC.y + .5) * sy;
    if (f < .5)       { p = c + vec3(aC.x * uW, y, hw);   vN = vec3(0., 0., 1.); }
    else if (f < 1.5) { p = c + vec3(-hw, y, -aC.x * uW); vN = vec3(-1., 0., 0.); }
    else if (f < 2.5) { p = c + vec3(hw, y, aC.x * uW);   vN = vec3(1., 0., 0.); }
    else              { p = c + vec3(aC.x * uW, iQ.y * sy + .003, -aC.y * uW); vN = vec3(0., 1., 0.); }
    vAlt = (f > 2.5 ? iQ.y : iP.z + aC.y + .5) / uMaxS;
  } else if (f < 4.5) { p = vec3(aC.x * 2. * uSlab.x, (aC.y - .5) * uSlabH, uSlab.y);  vN = vec3(0., 0., 1.); }
  else if (f < 5.5)   { p = vec3(aC.x * 2. * uSlab.x, -.002, -aC.y * 2. * uSlab.y);    vN = vec3(0., 1., 0.); }
  else                { p = vec3(iP.x + aC.x * uSlab.z, -uSlabH * .5 + aC.y * uSlab.w * uSlabH / 1.5, uSlab.y + .01); vN = vec3(0., 0., 1.); }
  vec4 v = uV * vec4(p, 1.);
  gl_Position = uP * v;
  vL = aC + .5; vL.y = 1. - vL.y;
  vG = iP.w; vQ = iQ.x; vHot = lh.g; vDim = lh.b; vFace = f; vH = iQ.y; vWx = p.x;
  vFog = clamp((-v.z - uFog.x) / uFog.y, 0., 1.);
}`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform float uSlots, uLightOn, uLx, uX, uBright;
uniform int uN, uBy, uSolid;
uniform vec3 uPal[6], uHotC, uBg, uLight;
in vec2 vL; in float vG, vQ, vHot, vFog, vAlt, vFace, vH, vDim, vWx; in vec3 vN;
out vec4 o;
vec3 pal(float x) {
  if (uN < 2) return uPal[0];
  x = clamp(x, 0., 1.) * float(uN - 1);
  int i = min(int(floor(x)), uN - 2);
  return mix(uPal[i], uPal[i + 1], x - float(i));
}
void main() {
  float a = smoothstep(.25, .6, texture(uAtlas, vec2((vG + vL.x) / uSlots, vL.y)).r);
  // fixed light from the upper front, or the pointer's light: diffuse from its direction plus a pool under it
  float fixedL = vN.y > .5 ? 1.12 : abs(vN.x) > .5 ? .6 : .9;
  float diff = max(dot(vN, normalize(uLight)), 0.);
  float pool = .94 + .22 * exp(-pow(vWx - uLx, 2.) / 90.);
  float light = mix(fixedL, (.45 + .8 * diff) * pool, uLightOn) * mix(.8, 1.12, uBright);   // the whole city brightens as it stands up
  vec3 slabC = mix(uBg, pal(.15), .3);
  if (vFace > 3.5) {
    if (vFace < 4.5) { o = vec4(mix(slabC * light, uBg, vFog * .7), 1.); return; }
    if (vFace < 5.5) { o = vec4(mix(mix(uBg, slabC, .55) * light, uBg, vFog * .7), 1.); return; }
    if (a < .5) discard;
    o = vec4(pal(.7) * light, 1.); return;
  }
  if (vH < .5) {   // empty day: a dot on the slab
    if (a < .5) discard;
    o = vec4(mix(mix(uBg, pal(.2), .6), uBg, vFog * .7 + vDim * .5), 1.);
    return;
  }
  bool roof = vFace > 2.5;
  vec3 ink = uBy == 0 ? pal(.18 + .82 * vAlt) : pal(.3 + .7 * vQ);
  vec2 e = abs(vL - .5);
  float edge = roof ? step(.44, max(e.x, e.y)) : max(step(.45, e.x), .45 * step(.47, e.y));   // corners, roof rim, faint floor lines
  vec3 wall = mix(mix(uBg, ink, .14) * light, uBg, uX);    // x-ray fades the wall into the background
  vec3 col = mix(wall, ink * light, max(a, edge * .7 * (1. - uX)));
  if (uSolid == 0 || uX > .96) { if (a < .5 && (edge < .5 || uX > .96)) discard; col = ink * light; }
  col = mix(col, uBg, vDim * .62);
  col = mix(col, uHotC, vHot * (a > .5 || edge > .5 ? .9 : .3));
  o = vec4(mix(col, uBg, vFog * .7), 1.);
}`;

function hex(h: string): [number, number, number] {
  const s = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as [number, number, number];
}

function perspective(fovY: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far), m = new Float32Array(16);
  m[0] = f / aspect; m[5] = f; m[10] = (far + near) * nf; m[11] = -1; m[14] = 2 * far * near * nf;
  return m;
}

function lookAt(eye: number[], at: number[]): Mat4 {
  const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]);
  const x = norm(cross([0, 1, 0], z)), y = cross(z, x), m = new Float32Array(16);
  m[0] = x[0]; m[4] = x[1]; m[8] = x[2];
  m[1] = y[0]; m[5] = y[1]; m[9] = y[2];
  m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
  m[12] = -dot(x, eye); m[13] = -dot(y, eye); m[14] = -dot(z, eye); m[15] = 1;
  return m;
}
function cross(a: number[], b: number[]) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a: number[], b: number[]) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function norm(a: number[]) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function mul(m: Mat4, p: number[]) {   // column-major mat4 * vec4
  return [0, 1, 2, 3].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r] * p[3]);
}

export function mountCommitGraph(canvas: HTMLCanvasElement, days: CommitDay[], opts: CommitGraphOptions): CommitGraph | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
  if (!gl) return null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const modes = new Set(opts.interaction ?? ['light', 'spotlight']);
  const levelGlyphs = Array.from(opts.glyphs ?? '·-+=#');
  const label = Array.from(opts.label ?? '');
  const glyphs = [...levelGlyphs];
  for (const ch of label) if (!glyphs.includes(ch)) glyphs.push(ch);
  const COLS = Math.max(...days.map((d) => d.week)) + 1, ROWS = 7;
  const STOREYS = 18, STOREY = 0.58, W = 0.94, TOP = STOREYS * STOREY;
  const SLAB_H = 1.5, PAD = 1.2, SLAB = [COLS / 2 + PAD, ROWS / 2 + PAD], LETTER = [1.3, 0.9], LETTER_STEP = 0.78;

  /* ---- program ---- */
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U: Record<string, WebGLUniformLocation | null> = {};
  for (const n of ['uV', 'uP', 'uStorey', 'uW', 'uGrow', 'uCols', 'uRows', 'uMaxS', 'uSlabH', 'uScrub', 'uRise', 'uP3', 'uFog', 'uSlab', 'uLift',
    'uAtlas', 'uSlots', 'uLightOn', 'uLx', 'uX', 'uBright', 'uN', 'uBy', 'uSolid', 'uPal', 'uHotC', 'uBg', 'uLight']) U[n] = gl.getUniformLocation(pr, n);

  /* ---- heights: percentile rank among active days (ties share a rank), blended with a log scale capped at p90 ---- */
  const active = days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const cap = active.length ? active[Math.min(active.length - 1, Math.floor(active.length * 0.9))] : 1;
  const firstOf = new Map<number, number>(), lastOf = new Map<number, number>();
  active.forEach((c, i) => { if (!firstOf.has(c)) firstOf.set(c, i); lastOf.set(c, i); });
  const logMix = opts.logMix ?? 0.35;
  const normOf = (c: number) => {
    if (!c) return 0;
    const rank = active.length > 1 ? (firstOf.get(c)! + lastOf.get(c)!) / 2 / (active.length - 1) : 1;
    return Math.min(1, (1 - logMix) * rank + logMix * Math.log1p(Math.min(c, cap)) / Math.log1p(cap));
  };
  const heightOf = (d: CommitDay) => (d.count ? 1 + Math.round(normOf(d.count) * (STOREYS - 1)) : 0);

  const weeks: CommitWeek[] = [];
  for (const d of days) { const w = weeks[d.week] ?? (weeks[d.week] = { index: d.week, start: d.date, total: 0 }); w.total += d.count; if (d.date < w.start) w.start = d.date; }

  /* ---- instances ---- */
  const inst: number[] = [];
  for (const d of days) {
    const h = heightOf(d), q = normOf(d.count), g = Math.min(levelGlyphs.length - 1, d.level);
    if (!h) { inst.push(d.week, d.weekday, 0, 0, 0, 0, 3); continue; }   // ground dot
    for (let s = 0; s < h; s++) for (const f of [0, 1, 2]) inst.push(d.week, d.weekday, s, g, q, h, f);
    inst.push(d.week, d.weekday, h, g, q, h, 3);                             // roof
  }
  inst.push(0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 5);                       // slab front + top
  label.forEach((ch, i) => inst.push((i - (label.length - 1) / 2) * LETTER_STEP, 0, 0, glyphs.indexOf(ch), 0, 0, 6));
  const N = inst.length / 7;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, 'aC'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(pr, 'iP'), lq = gl.getAttribLocation(pr, 'iQ');
  gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(lp, 1);
  gl.enableVertexAttribArray(lq); gl.vertexAttribPointer(lq, 3, gl.FLOAT, false, 28, 16); gl.vertexAttribDivisor(lq, 1);

  /* ---- glyph atlas: cells match the wall's aspect (W / STOREY) ---- */
  const atlas = gl.createTexture();
  const buildAtlas = () => {
    const cw = 64, ch = 40, a = document.createElement('canvas'); a.width = cw * glyphs.length; a.height = ch;
    const c = a.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, a.width, a.height); c.fillStyle = '#fff';
    c.font = `500 ${ch * 0.86}px "IBM Plex Mono", ui-monospace, monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
    glyphs.forEach((g, i) => c.fillText(g, (i + 0.5) * cw, ch * 0.54));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
  };

  /* ---- per-building rise / hover / dim, as a COLS x 7 texture ---- */
  const rise = new Float32Array(COLS * ROWS), dim = new Float32Array(COLS * ROWS), liftPx = new Uint8Array(COLS * ROWS * 4);
  const liftTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, liftTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, liftPx);

  const pal = new Float32Array(18); opts.palette.slice(0, 6).forEach((c, i) => pal.set(hex(c), i * 3));
  const byCell = new Map<number, CommitDay>(); days.forEach((d) => byCell.set(d.week * ROWS + d.weekday, d));

  /* ---- camera: fixed, head-on, looking slightly down ---- */
  // 2D pose: nearly straight down (exactly straight down would make 'up' degenerate). 3D pose: street level
  const POSE = [{ pitch: 1.5, aim: 0, dist: 80, top: 0, slab: 0 }, { pitch: 0.36, aim: (TOP - SLAB_H) * 0.42, dist: 80, top: TOP, slab: SLAB_H }];
  const FOV = 0.42;
  let dpr = 1, dist = 80, P: Mat4 = new Float32Array(16), V: Mat4 = new Float32Array(16);
  const view = (pitch: number, aim: number, d: number, yaw = 0) => lookAt([Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d + aim, Math.cos(yaw) * Math.cos(pitch) * d], [0, aim, 0]);
  const fit = () => {   // per pose, pull back until the slab (and in 3D the tallest possible tower) fits with a margin
    for (const pose of POSE) {
      pose.dist = 40;
      for (let k = 0; k < 5; k++) {
        const v = view(pose.pitch, pose.aim, pose.dist); let m = 0;
        for (const x of [-SLAB[0], SLAB[0]]) for (const z of [-SLAB[1], SLAB[1]]) for (const y of [-pose.slab, pose.top]) {
          const c = mul(P, mul(v, [x, y, z, 1])); m = Math.max(m, Math.abs(c[0] / c[3]), Math.abs(c[1] / c[3]));
        }
        pose.dist *= m / 0.95;
      }
    }
  };
  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr)); canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    P = perspective(FOV, canvas.width / canvas.height, 1, 1000); fit(); buildAtlas();
  };
  const ro = new ResizeObserver(resize); ro.observe(canvas);

  /* ---- pointer + picking ---- */
  let ptr: [number, number] | null = null, down = false;
  const toScreen = (x: number, y: number, z: number) => {
    const c = mul(P, mul(V, [x, y, z, 1]));
    return [(c[0] / c[3] * 0.5 + 0.5) * canvas.width, (0.5 - c[1] / c[3] * 0.5) * canvas.height];
  };
  const weekX = (w: number) => w - (COLS - 1) / 2;
  // 2D -> 3D progress on a spring. weeks rise in a left-to-right wave inside it, each on ease-out;
  // the wave finishes at p = .88 so the spring's slow tail is spent on the camera settling, not on late towers
  let p3 = opts.view === '2d' ? 0 : 1, v3 = 0, pinned = p3 === 1, hovering = false, hoverT = 0;
  const motion = opts.motion ?? 'ripple';
  const riseW = new Float32Array(COLS).fill(p3);
  const riseOf = (w: number) => riseW[w];
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
  const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
  const easeInOut = (x: number) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  let w0 = (COLS - 1) / 2;   // ripple origin: the week the pointer came in over
  // each variant maps one progress value p (0 flat .. 1 city) to the camera and to each week's rise.
  // reversing p plays the same choreography backwards, so leaving mirrors arriving.
  const DUR = { unfold: [1.4, 0.95], reveal: [1.4, 0.95], ripple: [1.3, 0.9], swell: [0, 0] }[motion];
  const camOf = (p: number) =>
    motion === 'unfold' ? easeInOut(p / 0.6) :          // camera first, then the city builds
    motion === 'reveal' ? easeInOut((p - 0.35) / 0.65) : // the city builds under you, then the camera drops to show it
    motion === 'ripple' ? easeInOut(p / 0.85) : p;
  const riseAt = (p: number, w: number) =>
    motion === 'unfold' ? easeOut((p - 0.42 - w / COLS * 0.3) / 0.28) :
    motion === 'reveal' ? easeOut((p - w / COLS * 0.22) / 0.4) :
    motion === 'ripple' ? easeOut((p - 0.12 - Math.abs(w - w0) / COLS * 0.55) / 0.33) : p;
  const hoverOK = !!opts.hover3d && matchMedia('(hover: hover) and (pointer: fine)').matches;
  // intent delay both ways, so a pointer crossing the canvas on its way elsewhere doesn't set it off
  const onEnter = () => { clearTimeout(hoverT); hoverT = window.setTimeout(() => { if (p3 < 0.05) { const w = pickWeek(); if (w >= 0) w0 = w; } hovering = true; }, 90); };
  const onExit = () => { clearTimeout(hoverT); hoverT = window.setTimeout(() => { hovering = false; }, 160); };
  if (hoverOK) { canvas.addEventListener('pointerenter', onEnter); canvas.addEventListener('pointerleave', onExit); }
  const pickWeek = () => {   // the week column nearest the pointer, measured along the slab's front edge
    if (!ptr) return -1;
    let best = -1, bd = Infinity;
    for (let w = 0; w < COLS; w++) { const d = Math.abs(toScreen(weekX(w), 0, SLAB[1])[0] - ptr[0]); if (d < bd) { bd = d; best = w; } }
    const l = toScreen(-SLAB[0], 0, SLAB[1])[0], r = toScreen(SLAB[0], 0, SLAB[1])[0];
    return ptr[0] < l || ptr[0] > r ? -1 : best;
  };
  const pickDay = (scrub: number) => {   // the building whose projected column passes nearest the pointer
    if (!ptr) return -1;
    let best = -1, bd = 14 * dpr;
    for (const d of days) {
      if (d.week > scrub) continue;
      const i = d.week * ROWS + d.weekday, x = weekX(d.week), z = d.weekday - (ROWS - 1) / 2;
      const a = toScreen(x, 0, z), b = toScreen(x, Math.max(heightOf(d) * STOREY * riseOf(d.week), 0.3), z);
      const abx = b[0] - a[0], aby = b[1] - a[1], t = Math.max(0, Math.min(1, ((ptr[0] - a[0]) * abx + (ptr[1] - a[1]) * aby) / (abx * abx + aby * aby || 1)));
      const dd = Math.hypot(ptr[0] - a[0] - abx * t, ptr[1] - a[1] - aby * t);
      if (dd < bd) { bd = dd; best = i; }
    }
    return best;
  };
  const onMove = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); ptr = [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
  const onLeave = () => { ptr = null; down = false; };
  const onDown = (e: PointerEvent) => { if (e.button === 0) down = true; };
  const onUp = () => { down = false; };
  canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp);

  let visible = true, growing = false;
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) growing = true; });
  io.observe(canvas);

  /* ---- frame ---- */
  const hotC = hex(opts.hot ?? opts.palette[opts.palette.length - 1]), bgC = hex(opts.bg ?? '#0D0B16');
  const REST_LIGHT = [-0.45, 0.25];                                  // where the light sits with no pointer
  let raf = 0, last = performance.now(), grow = reduce || opts.view === '2d' ? 9 : 0;
  let lx = REST_LIGHT[0], ly = REST_LIGHT[1], vlx = 0, vly = 0;      // light, on a spring
  let camX = 0, camY = 0, vcx = 0, vcy = 0;                           // a small camera drift toward the pointer, on a slow spring
  let scrub = COLS + 3, vs = 0, xray = 0, hoverKey = '';
  const spring = (x: number, v: number, target: number, k: number, dt: number) => {
    const c = 2 * Math.sqrt(k); v += (k * (target - x) - c * v) * dt; return [x + v * dt, v];
  };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    if (growing) grow += dt;
    // rising ~650ms, folding ~450ms: arriving can take its time, leaving should get out of the way
    const target3 = pinned || hovering ? 1 : 0;
    if (reduce) { p3 = target3; v3 = 0; }
    else if (motion === 'swell') {   // one slow spring for everything: ~1.3s in, ~0.9s out
      if (Math.abs(target3 - p3) + Math.abs(v3) > 1e-4) {
        const k = target3 > p3 ? 28 : 55, c = 2 * Math.sqrt(k);
        for (let s = 0; s < 4; s++) { const h = dt / 4; v3 += (k * (target3 - p3) - c * v3) * h; p3 += v3 * h; }
        p3 = clamp01(p3);
      } else { p3 = target3; v3 = 0; }
    } else p3 = target3 > p3 ? Math.min(1, p3 + dt / DUR[0]) : Math.max(0, p3 - dt / DUR[1]);
    for (let w = 0; w < COLS; w++) riseW[w] = reduce ? p3 : riseAt(p3, w);
    const t3 = reduce ? p3 : camOf(p3), A = POSE[0], B = POSE[1];
    const bright = easeOut(p3 / 0.7);
    dist = A.dist + (B.dist - A.dist) * t3;
    // in 3D the camera leans a few degrees toward the pointer; it rests centred when the pointer leaves
    const cx = ptr && !reduce ? (ptr[0] / canvas.width * 2 - 1) * t3 : 0, cy = ptr && !reduce ? (ptr[1] / canvas.height * 2 - 1) * t3 : 0;
    [camX, vcx] = spring(camX, vcx, cx, 18, dt); [camY, vcy] = spring(camY, vcy, cy, 18, dt);
    V = view(A.pitch + (B.pitch - A.pitch) * t3 + camY * 0.035, A.aim + (B.aim - A.aim) * t3, dist, camX * 0.07);
    const city = t3 > 0.6;   // interactions wake as the city stands up

    const pw = pickWeek();
    // light: follows the pointer across the city
    if (modes.has('light')) {
      const tx = ptr ? ptr[0] / canvas.width * 2 - 1 : REST_LIGHT[0], ty = ptr ? ptr[1] / canvas.height * 2 - 1 : REST_LIGHT[1];
      if (reduce) { lx = tx; ly = ty; } else { [lx, vlx] = spring(lx, vlx, tx, 40, dt); [ly, vly] = spring(ly, vly, ty, 40, dt); }
    }
    // scrub: weeks after the pointer sink into the slab
    if (modes.has('scrub')) {
      const target = pw >= 0 && city ? pw + 0.5 : COLS + 3;
      if (reduce) scrub = target; else [scrub, vs] = spring(scrub, vs, target, 90, dt);
    }
    // x-ray: slow while held, quick to come back
    if (modes.has('xray')) xray = reduce ? (down && city ? 1 : 0) : down && city ? Math.min(1, xray + dt / 0.3) : Math.max(0, xray - dt / 0.15);

    const hd = pickDay(modes.has('scrub') && city ? Math.floor(scrub) : COLS);
    const spotW = modes.has('spotlight') && city ? (hd >= 0 ? Math.floor(hd / ROWS) : pw) : -1;
    const key = hd + ':' + (modes.has('spotlight') || modes.has('scrub') ? pw : -1);
    if (key !== hoverKey && opts.onHover) {
      hoverKey = key;
      const d = hd >= 0 ? byCell.get(hd) ?? null : null, wk = pw >= 0 ? weeks[pw] : null;
      if (d) { const s = toScreen(weekX(d.week), heightOf(d) * STOREY * riseOf(d.week) + 0.6, d.weekday - (ROWS - 1) / 2); opts.onHover(d, s[0] / dpr, s[1] / dpr, wk); }
      else if (wk && ptr) opts.onHover(null, ptr[0] / dpr, toScreen(0, TOP, 0)[1] / dpr, wk);
      else opts.onHover(null, 0, 0, null);
    }
    const rate = Math.min(1, dt * 16);   // ~150ms to settle
    for (let i = 0; i < rise.length; i++) {
      const w = Math.floor(i / ROWS), d = i % ROWS, on = spotW >= 0;
      rise[i] += ((on && w === spotW && !reduce ? 1 : 0) - rise[i]) * rate;
      dim[i] += ((on && w !== spotW ? 1 : 0) - dim[i]) * (reduce ? 1 : rate);
      const o = (d * COLS + w) * 4;
      liftPx[o] = rise[i] * 255; liftPx[o + 1] = i === hd ? 255 : 0; liftPx[o + 2] = dim[i] * 255; liftPx[o + 3] = riseW[w] * 255;
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, liftTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl.RGBA, gl.UNSIGNED_BYTE, liftPx);

    gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(pr); gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(U.uV, false, V); gl.uniformMatrix4fv(U.uP, false, P);
    gl.uniform1f(U.uW, W); gl.uniform1f(U.uStorey, STOREY); gl.uniform1f(U.uGrow, grow); gl.uniform1f(U.uMaxS, STOREYS);
    gl.uniform1f(U.uCols, COLS); gl.uniform1f(U.uRows, ROWS); gl.uniform1f(U.uSlabH, Math.max(0.001, SLAB_H * t3)); gl.uniform1f(U.uBright, bright);
    gl.uniform4f(U.uSlab, SLAB[0], SLAB[1], LETTER[0], LETTER[1]);
    gl.uniform2f(U.uFog, dist * 0.9, dist * 0.6);
    gl.uniform1f(U.uScrub, scrub); gl.uniform1f(U.uRise, modes.has('spotlight') ? 0.12 * t3 : 0); gl.uniform1f(U.uX, xray);
    gl.uniform1f(U.uLightOn, modes.has('light') ? bright : 0);
    gl.uniform3f(U.uLight, lx * 1.6, 1.0 - ly * 0.7, 1.1); gl.uniform1f(U.uLx, lx * SLAB[0]);
    gl.uniform1f(U.uSlots, glyphs.length); gl.uniform1i(U.uAtlas, 0); gl.uniform1i(U.uLift, 1);
    gl.uniform1i(U.uN, Math.min(6, opts.palette.length));
    gl.uniform1i(U.uBy, opts.colorBy === 'activity' ? 1 : 0); gl.uniform1i(U.uSolid, opts.solid === false ? 0 : 1);
    gl.uniform3fv(U.uPal, pal); gl.uniform3fv(U.uHotC, hotC); gl.uniform3fv(U.uBg, bgC);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
  };

  const ready = document.fonts?.load ? document.fonts.load('500 20px "IBM Plex Mono"').catch(() => undefined) : Promise.resolve();
  ready.then(() => { resize(); raf = requestAnimationFrame(frame); });

  return {
    set3D(on: boolean) { pinned = on; },
    /* live recolour, no remount: theme previews call this on hover */
    setColors(c: { palette?: string[]; bg?: string; hot?: string }) {
      if (c.palette) { opts.palette = c.palette; pal.fill(0); c.palette.slice(0, 6).forEach((x, i) => pal.set(hex(x), i * 3)); }
      if (c.bg) hex(c.bg).forEach((v, i) => { bgC[i] = v; });
      const h = c.hot ?? c.palette?.[c.palette.length - 1]; if (h) hex(h).forEach((v, i) => { hotC[i] = v; });
    },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', onUp);
      clearTimeout(hoverT); canvas.removeEventListener('pointerenter', onEnter); canvas.removeEventListener('pointerleave', onExit);
    },
  };
}
