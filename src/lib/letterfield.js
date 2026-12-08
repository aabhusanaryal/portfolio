/* letterfield engine: heat-band SDF field (aster) sampled into a glyph grid (d08), one WebGL2 pass */

  var ERAS = [
    { id: 'boot',    label: 'boot',        ramp: ' .·:-=aabhusan' },
    { id: 'dozer',   label: 'age 12',      ramp: ' .:-=+*#%@' },
    { id: 'flash',   label: 'flash',       ramp: ' .·oO0@' },
    { id: 'votes',   label: 'ktmvotes',    ramp: ' .:0123456789' },
    { id: 'marga',   label: 'marga',       ramp: ' .·-+=|#' },
    { id: 'kshetra', label: 'kshetra',     ramp: ' ·→↗↑↖←↙↓↘' },
    { id: 'mcp',     label: 'now',         ramp: ' .:<>[]{}/' }
  ];
  var MW = 256, MH = 206;
  /* every glyph the field can draw lives in one atlas row; ramps and text are indices into it */
  var CHARSET = ' ' + Array.from({ length: 94 }, function (_, i) { return String.fromCharCode(33 + i); }).join('') + '\u00b7\u2192\u2197\u2191\u2196\u2190\u2199\u2193\u2198';
  /* GLYPHS grows on demand: any grapheme cluster (a devanagari syllable like \u0930\u094d\u0917 too) gets one atlas cell. max 255: it travels in a byte */
  var GLYPHS = Array.from(CHARSET), CIDX = {}; GLYPHS.forEach(function (ch, i) { CIDX[ch] = i; });
  var ATLAS_COLS = 32;
  var SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  function seg(str) { return SEG ? Array.from(SEG.segment(str), function (x) { return x.segment; }) : Array.from(str); }
  function ensure(cl) { if (!(cl in CIDX)) { if (GLYPHS.length >= 255) return CIDX['?']; CIDX[cl] = GLYPHS.length; GLYPHS.push(cl); } return CIDX[cl]; }
  var DEV = ' .\u00b7:;-=+*<>/\\|{}[]()#$_~';

  /* ---------- shapes, drawn white on black into a 256x206 mask ---------- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); }
  function arrow(c, x, y, a, L) {
    var dx = Math.cos(a) * L, dy = Math.sin(a) * L;
    c.beginPath(); c.moveTo(x - dx / 2, y - dy / 2); c.lineTo(x + dx / 2, y + dy / 2); c.stroke();
    var hx = x + dx / 2, hy = y + dy / 2, s = L * 0.38;
    c.beginPath(); c.moveTo(hx + Math.cos(a) * s * 0.6, hy + Math.sin(a) * s * 0.6);
    c.lineTo(hx + Math.cos(a + 2.4) * s, hy + Math.sin(a + 2.4) * s);
    c.lineTo(hx + Math.cos(a - 2.4) * s, hy + Math.sin(a - 2.4) * s); c.closePath(); c.fill();
  }
  var DRAW = {
    boot: function (c) { c.font = '700 190px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('a', 112, 96); rr(c, 176, 150, 46, 14, 2); },
    dozer: function (c) {
      rr(c, 52, 150, 170, 38, 19);            // tracks
      c.fillStyle = '#000'; [72, 108, 144, 180, 204].forEach(function (x) { c.beginPath(); c.arc(x, 169, 7, 0, 7); c.fill(); }); c.fillStyle = '#fff';
      rr(c, 70, 104, 140, 46, 4);             // body
      rr(c, 136, 52, 64, 54, 4);              // cab
      c.fillStyle = '#000'; rr(c, 146, 60, 44, 26, 2); c.fillStyle = '#fff';
      rr(c, 88, 70, 10, 36, 2);               // exhaust
      c.lineWidth = 12; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(78, 128); c.lineTo(38, 136); c.stroke();
      c.beginPath(); c.moveTo(14, 98); c.quadraticCurveTo(44, 140, 20, 190); c.lineTo(42, 190); c.quadraticCurveTo(62, 140, 34, 98); c.closePath(); c.fill();
    },
    cup: function (c) {             // a cup, and a coffee capsule beside it
      c.save(); c.translate(2, 28); c.scale(0.7, 0.7);
      rr(c, 62, 70, 112, 112, 10); c.fillStyle = '#000'; rr(c, 74, 70, 88, 10, 2); c.fillStyle = '#fff';
      c.lineWidth = 14; c.strokeStyle = '#fff'; c.beginPath(); c.arc(178, 118, 24, -1.3, 1.3); c.stroke();
      rr(c, 40, 184, 156, 12, 6);
      c.lineWidth = 7; [92, 118, 144].forEach(function (x) { c.beginPath(); c.moveTo(x, 58); c.bezierCurveTo(x - 12, 44, x + 12, 34, x, 18); c.stroke(); });
      c.restore();
      rr(c, 160, 88, 84, 11, 5);             // capsule rim
      c.beginPath(); c.moveTo(168, 101); c.lineTo(236, 101); c.lineTo(226, 154); c.quadraticCurveTo(224, 165, 213, 165);
      c.lineTo(191, 165); c.quadraticCurveTo(180, 165, 178, 154); c.closePath(); c.fill();
      c.fillStyle = '#000'; rr(c, 174, 118, 56, 6, 2); c.fillStyle = '#fff';
    },
    tree: function (c) {            // a tree inside a gear, bold enough to read at letter size
      var cx = 128, cy = 103, i, a;
      for (i = 0; i < 10; i++) { a = i * Math.PI / 5; c.save(); c.translate(cx, cy); c.rotate(a); rr(c, -13, -99, 26, 20, 2); c.restore(); }
      c.lineWidth = 11; c.beginPath(); c.arc(cx, cy, 80, 0, 7); c.stroke();
      [[128, 66, 25], [103, 84, 19], [153, 84, 19], [128, 90, 20]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill(); });
      c.beginPath(); c.moveTo(122, 96); c.lineTo(134, 96); c.lineTo(137, 138); c.lineTo(119, 138); c.closePath(); c.fill();   // trunk
      c.lineWidth = 7; c.lineCap = 'round';
      [[92, 152], [108, 162], [128, 166], [148, 162], [164, 152]].forEach(function (r) { c.beginPath(); c.moveTo(128, 134); c.quadraticCurveTo((128 + r[0]) / 2, 140, r[0], r[1]); c.stroke(); });
    },
    express: function (c) { c.font = '700 150px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ex', 128, 96); },
    n108: function (c) { c.font = '700 120px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('108', 128, 108); },
    hostman: function (c) { c.font = '700 200px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('h', 128, 100); },
    flash: function (c) { c.font = 'italic 700 230px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('f', 128, 112); },
    votes: function (c) {
      rr(c, 48, 98, 160, 96, 6);
      c.fillStyle = '#000'; rr(c, 92, 104, 72, 10, 3); c.fillStyle = '#fff';
      c.save(); c.translate(128, 62); c.rotate(-0.12); rr(c, -28, -48, 56, 72, 3);
      c.fillStyle = '#000'; c.lineWidth = 7; c.strokeStyle = '#000'; c.beginPath(); c.moveTo(-14, -14); c.lineTo(-3, -2); c.lineTo(16, -26); c.stroke(); c.restore();
    },
    marga: function (c) {
      var N = [[30, 40], [92, 70], [60, 150], [150, 40], [140, 128], [214, 92], [210, 176], [100, 186]];
      var E = [[0, 1], [1, 3], [1, 2], [2, 7], [1, 4], [4, 5], [3, 5], [4, 6], [5, 6], [7, 4]];
      c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round';
      E.forEach(function (e) { c.beginPath(); c.moveTo(N[e[0]][0], N[e[0]][1]); c.lineTo(N[e[1]][0], N[e[1]][1]); c.stroke(); });
      N.forEach(function (n, i) { c.beginPath(); c.arc(n[0], n[1], i === 4 ? 18 : 12, 0, 7); c.fill(); });
    },
    kshetra: function (c) {
      c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round';
      for (var j = 0; j < 3; j++) for (var i = 0; i < 4; i++) {
        var x = 40 + i * 58, y = 40 + j * 64, a = Math.atan2(y - 103, x - 128) + Math.PI / 2;
        arrow(c, x, y, a, 40);
      }
    },
    mcp: function (c) {
      var cx = 128, cy = 103, R = 74; c.strokeStyle = '#fff'; c.lineWidth = 9;
      for (var k = 0; k < 6; k++) {
        var a = k / 6 * Math.PI * 2 - 0.3, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); rr(c, x - 15, y - 15, 30, 30, 6);
      }
      c.beginPath(); c.arc(cx, cy, 30, 0, 7); c.fill();
    }
  };

  function blur(src, out, ch, r) { /* separable box blur x2 on one channel of RGBA */
    var w = MW, h = MH, tmp = new Float32Array(w * h), a = new Float32Array(w * h), p, x, y, s, n = 2 * r + 1;
    for (p = 0; p < w * h; p++) a[p] = src[p * 4] / 255;
    for (var pass = 0; pass < 2; pass++) {
      for (y = 0; y < h; y++) { s = 0; for (x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))];
        for (x = 0; x < w; x++) { tmp[y * w + x] = s / n; s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
      for (x = 0; x < w; x++) { s = 0; for (y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (y = 0; y < h; y++) { a[y * w + x] = s / n; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
    }
    for (p = 0; p < w * h; p++) out[p * 4 + ch] = Math.min(255, a[p] * 255);
  }
  /* an image (svg/png) becomes a white silhouette, fitted inside the mask with some padding */
  function imageMask(im, pad, lum) {
    var off = document.createElement('canvas'); off.width = MW; off.height = MH; var o = off.getContext('2d');
    var iw = im.naturalWidth || im.width || MW, ih = im.naturalHeight || im.height || MH, k = Math.min(MW * pad / iw, MH * pad / ih);
    o.drawImage(im, (MW - iw * k) / 2, (MH - ih * k) / 2, iw * k, ih * k);
    if (lum) {   // dark ink counts, white shapes drawn on top of it become holes (an H on a shield)
      var d = o.getImageData(0, 0, MW, MH), px = d.data;
      for (var i = 0; i < px.length; i += 4) { var l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255; px[i + 3] = px[i + 3] * (1 - l); px[i] = px[i + 1] = px[i + 2] = 255; }
      var mx = 1; for (i = 3; i < px.length; i += 4) mx = Math.max(mx, px[i]); for (i = 3; i < px.length; i += 4) px[i] = px[i] * 255 / mx;   // a mid-blue mark still reads full strength
      o.putImageData(d, 0, 0);
    } else { o.globalCompositeOperation = 'source-in'; o.fillStyle = '#fff'; o.fillRect(0, 0, MW, MH); }
    return mask(function (c) { c.drawImage(off, 0, 0); });
  }
  function mask(id) {
    var cv = document.createElement('canvas'); cv.width = MW; cv.height = MH;
    var c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, MW, MH); c.fillStyle = '#fff'; c.strokeStyle = '#fff';
    (typeof id === 'function' ? id : DRAW[id])(c);
    var img = c.getImageData(0, 0, MW, MH), src = new Uint8ClampedArray(img.data);
    blur(src, img.data, 0, 2); blur(src, img.data, 1, 11);
    for (var p = 0; p < MW * MH; p++) { img.data[p * 4 + 2] = 0; img.data[p * 4 + 3] = 255; }
    c.putImageData(img, 0, 0); return cv;
  }

  var VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    '#version 300 es', 'precision highp float;',
    'uniform vec2 uRes,uCell,uPtr;uniform float uCrawl,uT,uMorph,uPtrAmp,uLenA,uLenB,uFade,uWave,uImgW,uSlots,uTLenA,uTLenB;uniform int uRampA[16],uRampB[16],uTxtA,uTxtB;uniform sampler2D uTA,uTB;',
    'uniform vec4 uBox;uniform sampler2D uA,uB,uAtlas;uniform int uVar,uN,uMode,uCap,uGrav;uniform float uRowsN;uniform sampler2D uGrid;uniform vec3 uPal[6],uBg,uBg2;out vec4 o;',
    'vec3 pal(float x){if(uN<2)return uPal[0];x=clamp(x,0.,1.)*float(uN-1);int i=min(int(floor(x)),uN-2);return mix(uPal[i],uPal[i+1],x-float(i));}',
    'float sh(sampler2D s,vec2 uv){vec2 q=(uv-uBox.xy)/uBox.zw;if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return 0.;vec4 c=texture(s,q);return mix(.5*c.r+.5*c.g,.9*c.r+.1*c.g,uImgW);}',
    'vec3 hx(float r,float g,float b){return vec3(r,g,b)/255.;}',
    'vec3 heat(float x){vec3 a=hx(59.,42.,122.),b=hx(123.,92.,255.),c=hx(209.,75.,200.),d=hx(255.,106.,61.),e=hx(255.,210.,122.),f=hx(244.,239.,230.);',
    ' x*=5.;return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):x<4.?mix(d,e,x-3.):mix(e,f,x-4.);}',
    'void main(){',
    ' vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);if(uCap==1){vec2 fc=floor(gl_FragCoord.xy);px=vec2(fc.x+.5,uRowsN-1.-fc.y+.5)*uCell;}',
    'vec2 cell=floor(px/uCell),lc=fract(px/uCell);',
    ' vec2 cc=(cell+.5)*uCell,uv=cc/uRes;float m=smoothstep(0.,1.,uMorph);',
    ' float s=mix(sh(uA,uv),sh(uB,uv),m),t=uT;',
    ' float w=(sin(cell.x*.19+t)+sin(cell.y*.42-.7*t)+sin((cell.x+cell.y)*.13+.5*t))/3.;',
    ' float d=length((cc-uPtr)/uCell.x);float rip=uPtrAmp*exp(-d*.075)*(.5+.5*sin(d*.55-t*4.));',
    ' float f=s*1.08+uWave*(.15*w*(1.-.6*s)+.04+.22*sin(m*3.14159)*w)+.32*rip;',
    ' f*=mix(uFade,1.,smoothstep(.16,.44,uv.x));',
    ' bool late=uMorph>.5;float len=late?uLenB:uLenA;',
    ' float k=floor(clamp(f,0.,.999)*len),q=k/max(1.,len-1.);int ki=int(k);',
    ' float g=float(late?uRampB[ki]:uRampA[ki]);',
    /* text mode: inside the shape, cells read a string in order, crawling slowly */
    ' if((late?uTxtB:uTxtA)==1&&f>.34){float L=late?uTLenB:uTLenA,cols=floor(uRes.x/uCell.x)+1.;',
    '  int ix=int(mod(cell.y*cols+cell.x+floor(t*3.*uCrawl),L));float tg=floor((late?texelFetch(uTB,ivec2(ix,0),0):texelFetch(uTA,ivec2(ix,0),0)).r*255.+.5);if(tg<254.5)g=tg;}',
    ' if(uCap==1){o=vec4(g/255.,q,0.,1.);return;}',
    ' if(uGrav==1){vec4 gg=texelFetch(uGrid,ivec2(cell),0);g=floor(gg.r*255.+.5);q=gg.g;}',
    ' float a=texture(uAtlas,vec2((mod(g,32.)+lc.x)/32.,(floor(g/32.)+lc.y)/uSlots)).r;',
    ' vec3 col;',
    ' if(uVar==0){vec3 bg=mod(floor(cell.y/3.),2.)<1.?hx(244.,242.,232.):hx(228.,238.,223.);',
    '  vec3 ink=mix(hx(86.,96.,85.),hx(27.,31.,26.),step(.45,q));col=mix(bg,ink,a);}',
    ' else if(uVar==1){vec3 bg=hx(20.,17.,10.),amb=hx(255.,176.,0.);',
    '  col=bg+amb*a*(.28+.72*q)+amb*.07*s;col*=.9+.1*sin(gl_FragCoord.y*3.14159);',
    '  vec2 v=uv-.5;col*=1.-.55*dot(v,v);}',
    ' else if(uVar==2){vec3 bg=hx(20.,19.,18.);col=mix(bg,heat(q),a);}',
 ' else{vec3 bg=mix(uBg,uBg2,uv.y);float al=a;vec3 ink;',
 '  if(uMode==0){ink=uPal[0];al*=.3+.7*q;}',
 '  else if(uMode==1){ink=pal(q);}',
 '  else{float g=clamp(uv.x*.75+(1.-uv.y)*.35-.05+.12*sin(t*.35+uv.y*3.),0.,1.);ink=pal(g);al*=.35+.65*q;}',
 '  col=mix(bg,ink,al);}',
    ' o=vec4(col,1.);}'
  ].join('\n');

  function mount(cv, opts) {
    opts = opts || {};
    var gl = cv.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) { return null; }
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var variant = opts.variant || 0, eraGlyphs = !!opts.eraGlyphs, cellCss = opts.cell || [12, 18];
    function hex(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
    var palIn = opts.palette || ['#ffffff'], palN = Math.min(6, palIn.length), palArr = new Float32Array(18), mode = opts.mode || 0;
    palIn.slice(0, 6).forEach(function (c, i) { palArr.set(hex(c), i * 3); });
    var bgA = new Float32Array(hex(opts.bg || '#000000')), bgB = new Float32Array(hex(opts.bg2 || opts.bg || '#000000'));
    var box = opts.box || [0.36, 0.06, 0.6, 0.86], fade = opts.fade == null ? 0.35 : opts.fade, stepped = !!opts.stepped;
    /* the box is a share of the canvas; shrink it to the shape's own aspect so nothing is ever stretched */
    function fitBox(m) {
      var W = cv.width || 1, H = cv.height || 1, a = m ? (m.naturalWidth || m.width) / (m.naturalHeight || m.height) : MW / MH;
      var bx = box[0], by = box[1], bw = box[2], bh = box[3], pw = bw * W, ph = bh * H;
      if (pw / ph > a) { var nw = ph * a / W; bx += (bw - nw) / 2; bw = nw; }
      else { var nh = pw / a / H; by += (bh - nh) / 2; bh = nh; }
      return [bx, by, bw, bh];
    }

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['uCrawl', 'uCap', 'uGrav', 'uRowsN', 'uGrid', 'uWave', 'uImgW', 'uN', 'uMode', 'uPal', 'uBg', 'uBg2', 'uRes', 'uCell', 'uPtr', 'uT', 'uMorph', 'uPtrAmp', 'uSlots', 'uTLenA', 'uTLenB', 'uRampA', 'uRampB', 'uTxtA', 'uTxtB', 'uTA', 'uTB', 'uLenA', 'uLenB', 'uFade', 'uBox', 'uA', 'uB', 'uAtlas', 'uVar'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

    function tex(unit, src) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; }

    var masks = opts.blank ? [mask(function () {})] : ERAS.map(function (e) { return mask(e.id); });   // blank: the field alone, no shape
    var dpr = 1, atlasTex = null;
    var COV = null, rampCache = {}, textCache = {}, atlasN = 0, atlasRows = 1;
    function fresh() { if (GLYPHS.length !== atlasN) buildAtlas(); }
    var baseGlyphs = opts.glyphs || DEV;
    /* sprinkle: some letters among the symbols, and one hidden word near the middle of the shape.
       Laid out for the current grid so nothing repeats; a new spot is picked on each load and resize. */
    var SPR = '\u0001sprinkle', sprKey = '', sprText = '', MAXT = Math.min(16384, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    if (opts.sprinkle) opts.text = SPR;
    function sprinkleText() {
      var cw = Math.round(cellCss[0] * dpr), chh = Math.round(cellCss[1] * dpr);
      var cols = Math.floor(cv.width / cw) + 1, rows = Math.ceil(cv.height / chh) + 1, key = cols + 'x' + rows;   // same columns as the shader
      if (key === sprKey) return sprText;
      var SP = opts.sprinkle, ABC = 'abcdefghijklmnopqrstuvwxyz', n = Math.min(cols * rows, MAXT), out = [];
      for (var i = 0; i < n; i++) out.push(Math.random() < (SP.rate || 0.2) ? ABC[Math.floor(Math.random() * 26)] : '\u0000');
      if (SP.word) {
        var r = Math.floor(rows * (0.3 + Math.random() * 0.22)), c = Math.floor(cols * (0.38 + Math.random() * 0.14)), at = r * cols + c;
        if (at + SP.word.length <= n) for (var j = 0; j < SP.word.length; j++) out[at + j] = SP.word[j] === ' ' ? '\u0002' : SP.word[j];   // a real gap, not the '·' text mode uses for spaces
      }
      sprKey = key; return (sprText = out.join(''));
    }
    /* glyph config per shape: { glyphs: 'chars to build a density ramp from', text: 'copy to flow through it' } */
    function cfgFor(i) { return i < ERAS.length && eraGlyphs ? { glyphs: ERAS[i].ramp } : { glyphs: baseGlyphs, text: opts.text }; }
    var cfgA = cfgFor(0), cfgB = cfgA;
    function buildAtlas() {
      var cw = Math.round(cellCss[0] * dpr), ch = Math.round(cellCss[1] * dpr), a = document.createElement('canvas');
      atlasN = GLYPHS.length; atlasRows = Math.ceil(atlasN / ATLAS_COLS);
      a.width = cw * ATLAS_COLS; a.height = ch * atlasRows; var c = a.getContext('2d');
      c.fillStyle = '#000'; c.fillRect(0, 0, a.width, a.height); c.fillStyle = '#fff';
      c.font = '500 ' + Math.round(ch * 0.7) + 'px "IBM Plex Mono", "IBM Plex Sans Devanagari", ui-monospace, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      GLYPHS.forEach(function (g, i) {
        var x = (i % ATLAS_COLS + 0.5) * cw, y = (Math.floor(i / ATLAS_COLS) + 0.54) * ch, w = c.measureText(g).width, k = Math.min(1, cw * 0.96 / Math.max(1, w));
        c.save(); c.translate(x, y); c.scale(k, 1); c.fillText(g, 0, 0); c.restore();   // wide conjuncts squeeze into one cell
      });
      var px = c.getImageData(0, 0, a.width, a.height).data; COV = new Float32Array(atlasN);   // ink per glyph, to order ramps by density
      for (var y = 0; y < a.height; y++) for (var x = 0; x < a.width; x++) { var gi = Math.floor(y / ch) * ATLAS_COLS + Math.floor(x / cw); if (gi < atlasN) COV[gi] += px[(y * a.width + x) * 4]; }
      rampCache = {};
      if (atlasTex) gl.deleteTexture(atlasTex); atlasTex = tex(2, a);
    }
    function rampOf(str) {
      if (rampCache[str]) return rampCache[str];
      var u = Array.from(new Set(seg(' ' + str.toLowerCase()).filter(function (ch) { return ch === ' ' || ch.trim() !== ''; }).map(ensure))); fresh();
      u.sort(function (a, b) { return COV[a] - COV[b]; });
      if (u.length > 16) { var pick = []; for (var i = 0; i < 16; i++) pick.push(u[Math.round(i * (u.length - 1) / 15)]); u = pick; }
      var arr = new Int32Array(16); u.forEach(function (v, i) { arr[i] = v; });
      return (rampCache[str] = { arr: arr, len: u.length });
    }
    function textOf(str) {
      if (textCache[str]) return textCache[str];
      var ch = seg(str.toLowerCase().replace(/\s+/g, ' ')).map(function (c) { return c === '\u0000' ? 255 : c === '\u0002' ? ensure(' ') : c === ' ' ? CIDX['\u00b7'] : ensure(c); }).slice(0, MAXT); fresh();   // \u0000: keep the density glyph
      var data = new Uint8Array(ch.length * 4); ch.forEach(function (v, i) { data[i * 4] = v; data[i * 4 + 3] = 255; });
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ch.length, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      return (textCache[str] = { tex: t, len: ch.length });
    }
    function bindCfg(cfg, rampU, lenU, txtU, tlenU, texU, unit) {
      var r = rampOf(cfg.glyphs || baseGlyphs); gl.uniform1iv(rampU, r.arr); gl.uniform1f(lenU, r.len);
      var txt = cfg.text === SPR ? sprinkleText() : cfg.text;
      var on = !!txt; gl.uniform1i(txtU, on ? 1 : 0);
      var tx = on ? textOf(txt) : textOf(' ');
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx.tex); gl.uniform1i(texU, unit); gl.uniform1f(tlenU, tx.len);
    }
    var texA = tex(0, masks[0]), texB = tex(1, masks[0]);
    var era = 0, next = 0, morph = 0, morphT0 = 0, morphing = false, MORPH_MS = reduce ? 0 : (opts.morphMs || 1400);

    function setTex(unit, t, i) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, masks[i]); }
    function settle() { era = next; cfgA = cfgB; setTex(0, texA, era); morph = 0; morphing = false; dirty = true; }
    function go(i) {
      i = ((i % ERAS.length) + ERAS.length) % ERAS.length; if (i === era && !morphing) return;
      if (morphing) settle();
      next = i; cfgB = cfgFor(i); setTex(1, texB, next); morphT0 = performance.now(); morphing = true; dirty = true;
      if (!MORPH_MS) settle();
      opts.onEra && opts.onEra(i);
    }

    function resize() {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(cv.clientWidth * dpr)); cv.height = Math.max(1, Math.round(cv.clientHeight * dpr));
      gl.viewport(0, 0, cv.width, cv.height); buildAtlas(); dirty = true; if (fx) { var was = fx; fx = null; phase = ''; if (was === 'tilt' && pinned) startFx('tilt'); }
    }
    var ro = new ResizeObserver(resize); ro.observe(cv);

    /* pointer: critically damped spring toward the cursor, amplitude eases in and out */
    var host = opts.host || cv, tgt = [-9999, -9999], pos = [-9999, -9999], vel = [0, 0], amp = 0, ampT = 0;
    function pm(e) { var r = cv.getBoundingClientRect(); tgt = [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; if (pos[0] < -999) pos = tgt.slice(); ampT = reduce ? 0 : 1; }
    function pl() { ampT = 0; }
    host.addEventListener('pointermove', pm); host.addEventListener('pointerleave', pl);

    var visible = true, io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }); io.observe(cv);
    var auto = opts.autoplay !== false && !reduce, lastAuto = performance.now(), AUTO_MS = opts.autoMs || 4200;
    var raf = 0, last = performance.now(), t = 1.3, dirty = true;

    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible) return;
      fresh();
      if (!reduce) t += dt;
      if (auto && now - lastAuto > AUTO_MS) { lastAuto = now; go(era + 1); }
      if (blending) { morph += (blendT - morph) * Math.min(1, dt * (reduce ? 60 : 2.6)); }
      else if (morphing) { var p = Math.min(1, (now - morphT0) / MORPH_MS); morph = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; if (p >= 1) settle(); }
      var k = 140, c = 2 * Math.sqrt(k);
      for (var j = 0; j < 2; j++) { vel[j] += (k * (tgt[j] - pos[j]) - c * vel[j]) * dt; pos[j] += vel[j] * dt; }
      amp += (ampT - amp) * Math.min(1, dt * 4);
      var tt = stepped ? Math.floor(t * 11) / 11 : t;
      gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uCell, Math.round(cellCss[0] * dpr), Math.round(cellCss[1] * dpr));
      gl.uniform2f(U.uPtr, pos[0], pos[1]); gl.uniform1f(U.uT, tt * 1.2); gl.uniform1f(U.uCrawl, opts.textCrawl === false ? 0 : 1); gl.uniform1f(U.uMorph, morph); gl.uniform1f(U.uPtrAmp, amp);
      gl.uniform1f(U.uWave, wave); gl.uniform1f(U.uImgW, imgW); gl.uniform1f(U.uSlots, atlasRows);
      bindCfg(cfgA, U.uRampA, U.uLenA, U.uTxtA, U.uTLenA, U.uTA, 5); bindCfg(morphing || blending ? cfgB : cfgA, U.uRampB, U.uLenB, U.uTxtB, U.uTLenB, U.uTB, 6);
      gl.uniform1f(U.uFade, fade); var fb = fitBox(masks[era]); gl.uniform4f(U.uBox, fb[0], fb[1], fb[2], fb[3]); gl.uniform1i(U.uVar, variant); gl.uniform1i(U.uN, palN); gl.uniform1i(U.uMode, mode); gl.uniform3fv(U.uPal, palArr); gl.uniform3fv(U.uBg, bgA); gl.uniform3fv(U.uBg2, bgB);
      gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1i(U.uAtlas, 2);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(U.uCap, 0); gl.uniform1i(U.uGrid, 3);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, gridTex);
      if (fx && (needCap || fx === 'tilt')) { capture(); needCap = false; }   // 3d stays live; fall and explode freeze the frame
      gl.uniform1i(U.uGrav, fx ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (fx) { stepFx(dt); if (fx) drawParts(); }
      dirty = false;
    }

    /* ---------- effects: the field is snapshotted into one free glyph per cell, then moved on the CPU ---------- */
    var PVS = '#version 300 es\nin vec2 aC;in vec4 iA;in vec4 iB;uniform vec2 uRes,uCell;out vec2 vL,vUv;out vec3 vG;out float vAl;' +
      'void main(){float c=cos(iA.w),s=sin(iA.w);vec2 p=aC*uCell*iA.z;p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);vec2 sp=iA.xy+p;vUv=sp/uRes;' +
      'gl_Position=vec4(sp.x/uRes.x*2.-1.,1.-sp.y/uRes.y*2.,0.,1.);vL=aC+.5;vG=iB.xyz;vAl=iB.w;}';
    var PFS = ['#version 300 es', 'precision highp float;',
      'uniform sampler2D uAtlas;uniform float uSlots,uT;uniform int uVar,uN,uMode;uniform vec3 uPal[6];in vec2 vL,vUv;in vec3 vG;in float vAl;out vec4 o;',
      'vec3 pal(float x){if(uN<2)return uPal[0];x=clamp(x,0.,1.)*float(uN-1);int i=min(int(floor(x)),uN-2);return mix(uPal[i],uPal[i+1],x-float(i));}',
      'vec3 hx(float r,float g,float b){return vec3(r,g,b)/255.;}',
      'vec3 heat(float x){vec3 a=hx(59.,42.,122.),b=hx(123.,92.,255.),c=hx(209.,75.,200.),d=hx(255.,106.,61.),e=hx(255.,210.,122.),f=hx(244.,239.,230.);',
      ' x*=5.;return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):x<4.?mix(d,e,x-3.):mix(e,f,x-4.);}',
      'void main(){float a=texture(uAtlas,vec2((mod(vG.x,32.)+vL.x)/32.,(floor(vG.x/32.)+vL.y)/uSlots)).r,q=vG.z;vec3 ink;',
      ' if(uVar==1){ink=hx(255.,176.,0.);a*=.28+.72*q;}else if(uVar==2){ink=heat(q);}',
      ' else if(uMode==0){ink=uPal[0];a*=.3+.7*q;}else if(uMode==1){ink=pal(q);}',
      ' else{float g=clamp(vUv.x*.75+(1.-vUv.y)*.35-.05+.12*sin(uT*.35+vUv.y*3.),0.,1.);ink=pal(g);a*=.35+.65*q;}',
      ' o=vec4(ink,a*vAl);}'].join('\n');
    var pp = gl.createProgram(); gl.attachShader(pp, sh(gl.VERTEX_SHADER, PVS)); gl.attachShader(pp, sh(gl.FRAGMENT_SHADER, PFS)); gl.linkProgram(pp);
    var UP = {}; ['uRes', 'uCell', 'uAtlas', 'uSlots', 'uT', 'uVar', 'uN', 'uMode', 'uPal'].forEach(function (n) { UP[n] = gl.getUniformLocation(pp, n); });
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
    var la = gl.getAttribLocation(pp, 'aC'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    ['iA', 'iB'].forEach(function (n, j) { var l = gl.getAttribLocation(pp, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, j * 16); gl.vertexAttribDivisor(l, 1); });
    gl.bindVertexArray(null); gl.useProgram(pr);

    var gridTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, gridTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

    var fx = null, phase = '', fxT = 0, N = 0, gCols = 0, gRows = 0, capTex = null, capFb = null, capPx = null, inst = null;
    var HX, HY, X, Y, Z, VX, VY, VZ, R, VR, D, K, Q, RW;
    var yaw = 0, pitch = 0, vyaw = 0, vpitch = 0, ent = 0, vent = 0;
    function alloc() {
      var cw = Math.round(cellCss[0] * dpr), ch = Math.round(cellCss[1] * dpr);
      gCols = Math.ceil(cv.width / cw); gRows = Math.ceil(cv.height / ch); N = gCols * gRows;
      [HX, HY, X, Y, Z, VX, VY, VZ, R, VR, D, K, Q, RW] = Array.from({ length: 14 }, function () { return new Float32Array(N); });
      for (var i = 0; i < N; i++) { HX[i] = X[i] = (i % gCols + .5) * cw; HY[i] = Y[i] = (Math.floor(i / gCols) + .5) * ch; }
      inst = new Float32Array(N * 8); capPx = new Uint8Array(N * 4);
      if (capTex) { gl.deleteTexture(capTex); gl.deleteFramebuffer(capFb); }
      capTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, capTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gCols, gRows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      capFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, capFb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, capTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, gridTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gCols, gRows, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(N * 4)); // empty grid: field draws background only
      gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
    }
    function capture() { /* field uniforms must already be set for this frame */
      gl.bindFramebuffer(gl.FRAMEBUFFER, capFb); gl.viewport(0, 0, gCols, gRows);
      gl.uniform1i(U.uCap, 1); gl.uniform1i(U.uGrav, 0); gl.uniform1f(U.uRowsN, gRows);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, gCols, gRows, gl.RGBA, gl.UNSIGNED_BYTE, capPx);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.uniform1i(U.uCap, 0);
      for (var fy = 0; fy < gRows; fy++) for (var x = 0; x < gCols; x++) {
        var j = (fy * gCols + x) * 4, i = (gRows - 1 - fy) * gCols + x;
        K[i] = capPx[j]; Q[i] = capPx[j + 1] / 255; RW[i] = capPx[j + 2];
      }
    }
    function blast(ox, oy) {
      var Rr = 380 * dpr;
      for (var i = 0; i < N; i++) {
        var dx = X[i] - ox, dy = Y[i] - oy, d = Math.hypot(dx, dy) + 1, f = (1500 * dpr) * Math.exp(-d / Rr) * (0.6 + Math.random() * 0.7);
        VX[i] += dx / d * f + (Math.random() - .5) * 90 * dpr; VY[i] += dy / d * f + (Math.random() - .5) * 90 * dpr;
        VZ[i] += f * (0.2 + Math.random() * 0.5); VR[i] += (Math.random() - .5) * 18 * Math.min(1, f / (600 * dpr)); D[i] = 0;
      }
      phase = 'out'; fxT = 0;
    }
    function startFx(name) {
      if (!fx) { alloc(); fx = name; needCap = true; }
      fx = name; fxT = 0; exiting = false;
      for (var i = 0; i < N; i++) { VX[i] = VY[i] = VZ[i] = VR[i] = 0; }
      if (name === 'fall') {
        phase = 'out';
        for (var i2 = 0; i2 < N; i2++) { var row = Math.floor(i2 / gCols); D[i2] = (gRows - 1 - row) / gRows * 0.55 + Math.random() * 0.3; VX[i2] = (Math.random() - .5) * 60 * dpr; VR[i2] = (Math.random() - .5) * 3; }
      } else if (name === 'explode') {
        blast(pos[0] > -999 ? pos[0] : cv.width / 2, pos[0] > -999 ? pos[1] : cv.height / 2);
      } else { phase = 'in3d'; }
      if (opts.onEffect) opts.onEffect(name);
    }
    function endFx() {
      if (!fx) return;
      phase = 'home'; exiting = true;
      for (var i = 0; i < N; i++) D[i] = Math.random() * 0.25 + (fx === 'fall' ? (Math.floor(i / gCols) / gRows) * 0.35 : 0);
      if (opts.onEffect) opts.onEffect(null);
    }
    var needCap = false, exiting = false;
    function stepFx(dt) {
      fxT += dt;
      var i, G = 2600 * dpr, cx = cv.width / 2, cy = cv.height / 2;
      if (fx === 'tilt' || phase === 'home' && yaw * yaw + pitch * pitch + ent > 1e-4) {
        var on = fx === 'tilt' && phase !== 'home';
        var turn = imgW ? PHOTO_TURN : 1;   // photos turn less with the pointer
        var outside = ext && performance.now() - extAt < 400;   // a phone's tilt or a finger is steering (setTilt)
        var yT = !on ? 0 : outside ? ext[0] : tgt[0] > -999 ? (tgt[0] / cv.width - .5) * 1.3 * turn : Math.sin(fxT * .5) * .4 * turn;
        var pT = !on ? 0 : outside ? ext[1] : tgt[0] > -999 ? -(tgt[1] / cv.height - .5) * 0.9 * turn : Math.sin(fxT * .37) * .15 * turn;
        var ks = !on ? 110 : outside && extFast ? 260 : 60, cs = 2 * Math.sqrt(ks);   // in ~850ms, out ~600ms: leaving is quicker; a dragging finger is followed closely
        vyaw += (ks * (yT - yaw) - cs * vyaw) * dt; yaw += vyaw * dt;
        vpitch += (ks * (pT - pitch) - cs * vpitch) * dt; pitch += vpitch * dt;
        vent += (ks * ((on ? 1 : 0) - ent) - cs * vent) * dt; ent += vent * dt;
      }
      var cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), F = 1100 * dpr, depth = 160 * dpr * (imgW ? PHOTO_DEPTH : 1);   // brightness is a poor guess at depth on a face, so photos stay flatter
      var settled = true;
      for (i = 0; i < N; i++) {
        var o = i * 8, sc = 1, px, py;
        if (fx === 'tilt') {
          var x0 = HX[i] - cx, y0 = HY[i] - cy, z0 = -Q[i] * depth * ent;
          var x1 = x0 * cyw + z0 * syw, z1 = -x0 * syw + z0 * cyw;
          var y1 = y0 * cp - z1 * sp, z2 = y0 * sp + z1 * cp;
          sc = F / (F + z2); px = cx + x1 * sc; py = cy + y1 * sc;
          if (phase === 'home' && (ent > 0.002 || Math.abs(yaw) + Math.abs(pitch) > 0.002)) settled = false;   // only hand back to the flat field once it is truly flat
          inst[o] = px; inst[o + 1] = py; inst[o + 2] = sc; inst[o + 3] = 0;
          inst[o + 7] = Math.min(1, 0.45 + 0.55 * sc * sc);
        } else {
          if (D[i] > 0) { D[i] -= dt; settled = false; }
          else if (phase === 'home') {
            var kk = 70, cc = 2 * Math.sqrt(kk);
            VX[i] += (kk * (HX[i] - X[i]) - cc * VX[i]) * dt; VY[i] += (kk * (HY[i] - Y[i]) - cc * VY[i]) * dt;
            VZ[i] += (kk * -Z[i] - cc * VZ[i]) * dt; VR[i] += (kk * -R[i] - cc * VR[i]) * dt;
            X[i] += VX[i] * dt; Y[i] += VY[i] * dt; Z[i] += VZ[i] * dt; R[i] += VR[i] * dt;
            if (Math.abs(X[i] - HX[i]) + Math.abs(Y[i] - HY[i]) > 0.6 || Math.abs(R[i]) > 0.01 || Math.abs(Z[i]) > 0.6) settled = false;
          } else if (phase === 'idle') {
            /* resting at home, waiting for a click */
          } else if (fx === 'fall') {
            if (Y[i] < cv.height + 40 * dpr) { VY[i] += G * dt; X[i] += VX[i] * dt; Y[i] += VY[i] * dt; R[i] += VR[i] * dt; }
          } else {                                   // explode: drag, a little gravity, depth
            var dr = Math.exp(-2.4 * dt);
            VX[i] *= dr; VY[i] = VY[i] * dr + 500 * dpr * dt; VZ[i] = VZ[i] * dr - 900 * dpr * dt;
            X[i] += VX[i] * dt; Y[i] += VY[i] * dt; Z[i] = Math.max(-200 * dpr, Z[i] + VZ[i] * dt); R[i] += VR[i] * dt; VR[i] *= dr;
          }
          sc = F / (F - Z[i]);
          inst[o] = X[i]; inst[o + 1] = Y[i]; inst[o + 2] = sc; inst[o + 3] = R[i]; inst[o + 7] = 1;
        }
        inst[o + 4] = K[i]; inst[o + 5] = RW[i]; inst[o + 6] = Q[i];
      }
      if (fx === 'explode' && phase === 'out' && fxT > 1.15) { phase = 'home'; for (i = 0; i < N; i++) D[i] = Math.random() * 0.2; }
      if (phase === 'home' && settled) { if (exiting) { fx = null; phase = ''; } else phase = 'idle'; }  // explode stays armed for the next click
    }
    function drawParts() {
      gl.useProgram(pp); gl.bindVertexArray(vao);
      gl.uniform2f(UP.uRes, cv.width, cv.height); gl.uniform2f(UP.uCell, Math.round(cellCss[0] * dpr), Math.round(cellCss[1] * dpr));
      gl.uniform1i(UP.uAtlas, 2); gl.uniform1f(UP.uSlots, atlasRows); gl.uniform1f(UP.uT, t * 1.2);
      gl.uniform1i(UP.uVar, variant); gl.uniform1i(UP.uN, palN); gl.uniform1i(UP.uMode, mode); gl.uniform3fv(UP.uPal, palArr);
      gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
      gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.useProgram(pr);
    }
    var pinned = false, hoverT = 0, ext = null, extAt = 0, extFast = false;
    /* steer the 3D view from outside (radians): a gyroscope, or a finger with `fast` */
    function setTilt(y, p, fast) { ext = [y, p]; extAt = performance.now(); extFast = !!fast; }
    /* 3D on and staying on, or off. unlike effect('tilt') this does not toggle */
    function set3D(on) {
      if (reduce) return;
      pinned = !!on;
      if (on) { if (!(fx === 'tilt' && phase !== 'home')) startFx('tilt'); }
      else if (fx === 'tilt' && phase !== 'home') endFx();
    }
    function effect(name) {
      if (reduce) return null;
      if (name == null || name === fx && phase !== 'home') { pinned = false; endFx(); return null; }
      pinned = name === 'tilt';   // turned on by key or command: stays 3D when the pointer leaves
      startFx(name); return name;
    }
    // hover: 3D while the pointer is over the host, flat when it leaves. a short intent delay on both sides
    // stops a pointer just passing through from flicking it; re-entering mid-exit reverses the same springs.
    function tilt(on) {
      if (reduce) return;
      if (on) { if (fx && fx !== 'tilt') return; if (!(fx === 'tilt' && phase !== 'home')) startFx('tilt'); }
      else if (!pinned && fx === 'tilt' && phase !== 'home') endFx();
    }
    function hEnter() { clearTimeout(hoverT); hoverT = setTimeout(function () { tilt(true); }, 90); }
    function hLeave() { clearTimeout(hoverT); hoverT = setTimeout(function () { tilt(false); }, 160); }
    var hoverOK = opts.hoverTilt && matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (hoverOK) { host.addEventListener('pointerenter', hEnter); host.addEventListener('pointerleave', hLeave); }
    host.addEventListener('pointerdown', onDown);
    function onDown(e) { if (fx === 'explode') { var r = cv.getBoundingClientRect(); blast((e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr); } }

    var ready = document.fonts && document.fonts.load ? document.fonts.load('500 20px "IBM Plex Mono"').catch(function () {}) : Promise.resolve();
    var PHOTO_DEPTH = 0.3, PHOTO_TURN = 0.7;
    var wave = opts.wave == null ? 1 : opts.wave, imgW = 0, blending = false, blendT = 0;
    function loadImg(url) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = url; }); }
    if (opts.portraits) {
      auto = false;
      ready = Promise.all([ready].concat(opts.portraits.map(loadImg))).then(function (r) {
        var a = masks.push(r[1]) - 1, b = masks.push(r[2]) - 1;
        era = a; next = b; cfgA = cfgB = cfgFor(a); setTex(0, texA, a); setTex(1, texB, b); imgW = 1; blending = true; morph = blendT = opts.startBlend || 0;
      });
    }
    if (document.fonts) {
      ready = ready.then(function () { return document.fonts.load('500 20px "IBM Plex Sans Devanagari"', '\u0915').catch(function () {}); });
      document.fonts.addEventListener('loadingdone', function () { atlasN = 0; });   // a late font: redraw the atlas next frame
    }
    ready.then(function () { resize(); raf = requestAnimationFrame(frame); });

    return {
      /* live recolour, no remount: theme previews call this on every hover */
      setColors: function (c) {
        if (c.palette) { palArr.fill(0); palN = Math.min(6, c.palette.length); c.palette.slice(0, 6).forEach(function (x, i) { palArr.set(hex(x), i * 3); }); }
        if (c.bg) { bgA.set(hex(c.bg)); bgB.set(hex(c.bg2 || c.bg)); }
      },
      pick: function (i) { auto = false; blending = false; imgW = 0; go(i); },
      effect: effect,
      gravity: function () { return effect('fall'); },
      /* extra shapes: [{ url, pad } | { draw: 'cup' }] -> mask indices, in order */
      loadShapes: function (list) {
        return ready.then(function () { return Promise.all(list.map(function (it) {
          return it.draw ? Promise.resolve(mask(it.draw)) : loadImg(it.url).then(function (im) { return imageMask(im, it.pad || 0.78, it.lum); });
        })); }).then(function (cvs) { return cvs.map(function (m) { return masks.push(m) - 1; }); });
      },
      show: function (i, cfg) {
        auto = false; blending = false; imgW = 0;
        cfg = cfg || cfgFor(i);
        var cur = morphing ? cfgB : cfgA;
        if (i === (morphing ? next : era) && cfg.glyphs === cur.glyphs && cfg.text === cur.text) return;
        if (morphing) settle();
        next = i; cfgB = cfg; setTex(1, texB, next); morphT0 = performance.now(); morphing = true;
        if (!MORPH_MS) settle();
      },
      /* swap the glyph config of what is on screen now, without a shape morph */
      setGlyphs: function (cfg) { cfgA = cfgB = cfg || cfgFor(era); },
      blendTo: function (m) { blendT = Math.max(0, Math.min(1, m)); },
      setTilt: setTilt, set3D: set3D, canvas: cv,
      destroy: function () { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', pm); host.removeEventListener('pointerleave', pl); host.removeEventListener('pointerdown', onDown); clearTimeout(hoverT); if (hoverOK) { host.removeEventListener('pointerenter', hEnter); host.removeEventListener('pointerleave', hLeave); } }
    };
  }

  export { ERAS, mount };
