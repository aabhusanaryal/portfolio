// The ball game: a canvas rebuild of the Flash 8 platform game from the FlashGames009 tutorials (2013).
// Physics and rules follow the original ActionScript 2 in the video descriptions:
//   char:  grav += 2 each frame, jump sets grav = -12, speed 20, push out of ground 2px at a time
//   vcam:  eases toward the ball by 1/4 of the distance each frame
//   spike: spins 10 degrees a frame, each frame of contact moves the HP bar one frame on (13 frames, then game over)
//   coin:  +10 score;  key: got = 1;  door: with the key, go to the next stage
//   restart box: falling off the level puts the ball back at the stage start
// Movement is retuned for the remake: logic runs at 60 fps with a box-against-box collision, a higher jump,
// a little run-up and a capped fall speed, so the ball can't drop through a platform it lands on.
// Spikes, coins and the camera keep the original per-frame rates, scaled from 12 fps.
// Art is redrawn; the original background photo is not used.

export function mountBallGame(host, opts = {}) {
  const W = 550, H = 400, FPS = 60, STEP = 1000 / FPS, K = 12 / FPS;   // Flash 8 stage size; K turns the original 12 fps rates into per-tick ones
  const GRAVITY = 0.42, JUMP = -8.6, CUT = -3, FALL_MAX = 11, SPEED = 4.2, ACCEL = 0.7, AIR = 0.45, R = 15, HP_FRAMES = 13, T = 14;
  const COYOTE = 6, BUFFER = 7;   // ticks: jump just after leaving a ledge, or just before landing

  const cv = document.createElement('canvas');
  cv.style.cssText = 'display:block;width:100%;height:100%;image-rendering:auto;outline:none';
  cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'the ball game. arrow keys to move, up to jump');
  host.appendChild(cv);
  const g = cv.getContext('2d');

  /* ---------- levels (x, y = top, w); platforms are 14px tall ---------- */
  const STAGES = [
    {
      start: [80, 330],
      ground: [[0, 330, 230], [260, 300, 160], [450, 270, 160], [640, 240, 160], [830, 270, 140], [1000, 240, 160], [1190, 210, 160], [1380, 180, 160], [1570, 210, 200], [1800, 180, 160], [1990, 150, 260]],
      spikes: [[720, 222], [905, 205], [1270, 192], [1670, 192], [1880, 120]],
      coins: [[330, 260], [530, 225], [1080, 195], [1460, 100], [1690, 150], [1840, 150]],
      key: [1460, 130],
      door: [2190, 150],
      fall: 520,
    },
    {
      start: [80, 300],
      ground: [[0, 300, 200], [230, 330, 140], [400, 300, 120], [560, 270, 120], [720, 300, 120], [880, 330, 200], [1120, 300, 120], [1280, 270, 120], [1440, 240, 120], [1600, 210, 120], [1760, 240, 170], [1970, 210, 120], [2130, 180, 260]],
      spikes: [[300, 312], [620, 252], [780, 230], [980, 312], [1180, 230], [1500, 222], [1660, 150], [1890, 222], [2030, 140]],
      coins: [[300, 260], [470, 260], [640, 200], [960, 290], [1340, 230], [1660, 170], [1990, 170], [2250, 150]],
      key: [1800, 190],
      door: [2330, 180],
      fall: 520,
    },
  ];

  /* ---------- state ---------- */
  let scene = 'menu', stage = 0, score = 0, hp = 0, keys = {}, buttons = [];
  let ball, cam, prevBall, prevCam, spikes, coins, key, frame = 0, raf = 0, acc = 0, last = 0, running = false;

  function load(i) {
    stage = i; const S = STAGES[i];
    ball = { x: S.start[0], y: S.start[1], vx: 0, vy: 0, ground: 0, want: 0 };
    cam = { x: ball.x, y: ball.y - 60 };
    prevBall = { ...ball }; prevCam = { ...cam };
    spikes = S.spikes.map(([x, y]) => ({ x, y, rot: 0, prev: 0 }));
    coins = S.coins.map(([x, y]) => ({ x, y, got: false, t: 0 }));
    key = { x: S.key[0], y: S.key[1], got: false };
    scene = 'stage';
  }
  function newGame() { score = 0; hp = 0; load(0); }

  // the ball's box: x is its centre, y its bottom
  const HW = R - 2;
  const hits = (x, y) => STAGES[stage].ground.filter(([gx, gy, gw]) => x + HW > gx && x - HW < gx + gw && y > gy && y - 2 * R < gy + T);

  /* ---------- one Flash frame ---------- */
  function tick() {
    frame++;
    if (scene !== 'stage') return;
    prevBall = { ...ball }; prevCam = { ...cam };
    const S = STAGES[stage], b = ball;

    // run: ease toward the target speed
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), a = b.ground ? ACCEL : AIR;
    b.vx += Math.max(-a, Math.min(a, dir * SPEED - b.vx));
    b.x += b.vx;
    for (const [gx, , gw] of hits(b.x, b.y)) { b.x = b.vx > 0 ? gx - HW : gx + gw + HW; b.vx = 0; }

    // jump: buffered press, a few ticks of grace after a ledge, shorter hop if released early
    if (keys.up && !b.held) b.want = BUFFER;
    b.held = !!keys.up;
    if (b.want > 0) b.want--;
    if (b.want && b.ground) { b.vy = JUMP; b.ground = 0; b.want = 0; if (opts.onJump) opts.onJump(); }
    if (!keys.up && b.vy < CUT) b.vy = CUT;

    // fall, landing on tops and bumping undersides
    b.vy = Math.min(FALL_MAX, b.vy + GRAVITY);
    b.y += b.vy;
    if (b.ground) b.ground--;
    for (const [, gy] of hits(b.x, b.y)) {
      if (b.vy > 0) { b.y = gy; b.vy = 0; b.ground = COYOTE; } else { b.y = gy + T + 2 * R; b.vy = 0; }
    }
    // standing still on a platform keeps it counted as ground
    if (b.vy === 0 && hits(b.x, b.y + 1).length) b.ground = COYOTE;

    // vcam
    const ease = 1 - Math.pow(3 / 4, K);
    cam.x += (b.x - cam.x) * ease; cam.y += (b.y - 60 - cam.y) * ease;

    // restart box
    if (b.y > S.fall) { b.x = S.start[0]; b.y = S.start[1]; b.vx = 0; b.vy = 0; prevBall = { ...b }; }

    // spikes
    for (const s of spikes) {
      s.prev = s.rot; s.rot += 10 * K;
      if (Math.hypot(b.x - s.x, b.y - R - s.y) < R + 16) hp += K;
    }
    if (hp >= HP_FRAMES) { scene = 'gameover'; return; }

    // coins
    for (const c of coins) {
      if (c.got) { c.t += K; continue; }
      if (Math.hypot(b.x - c.x, b.y - R - c.y) < R + 9) { c.got = true; score += 10; }
    }
    // key and door
    if (!key.got && Math.hypot(b.x - key.x, b.y - R - key.y) < R + 16) key.got = true;
    const [dx, dy] = S.door;
    if (key.got && b.x > dx - 22 && b.x < dx + 22 && b.y > dy - 60 && b.y <= dy + 2) {
      if (stage + 1 < STAGES.length) load(stage + 1); else scene = 'end';
    }
  }

  /* ---------- drawing ---------- */
  const lerp = (a, b, t) => a + (b - a) * t;
  const font = (px, bold) => `${bold ? 'bold ' : ''}${px}px "Times New Roman", Times, serif`;

  function backdrop() {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#dfe9f2'); gr.addColorStop(1, '#f8f8f4');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function frameBorder() { g.lineWidth = 8; g.strokeStyle = '#33FFFF'; g.strokeRect(4, 4, W - 8, H - 8); g.lineWidth = 2; g.strokeStyle = '#000'; g.strokeRect(8, 8, W - 16, H - 16); }
  function drawBall(x, y) { g.beginPath(); g.arc(x, y - R, R, 0, Math.PI * 2); g.fillStyle = '#FF0000'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); }
  function drawSpike(s, t) {
    g.save(); g.translate(s.x, s.y); g.rotate(lerp(s.prev, s.rot, t) * Math.PI / 180);
    g.beginPath(); g.moveTo(0, -20); g.lineTo(16, -2); g.lineTo(6, -2); g.lineTo(6, 20); g.lineTo(-6, 20); g.lineTo(-6, -2); g.lineTo(-16, -2); g.closePath();
    g.fillStyle = '#999999'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#555'; g.stroke(); g.restore();
  }
  function drawCoin(c) {
    if (c.got && c.t > 3) return;
    const a = c.got ? 1 - c.t / 4 : 1, lift = c.got ? c.t * 6 : 0;
    g.globalAlpha = a; g.beginPath(); g.arc(c.x, c.y - lift, 9, 0, Math.PI * 2); g.fillStyle = '#FFFF00'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#CC9900'; g.stroke(); g.globalAlpha = 1;
  }
  function drawKey(k) {
    if (k.got) return;
    g.save(); g.translate(k.x, k.y); g.lineWidth = 4; g.strokeStyle = '#000';
    g.beginPath(); g.arc(-12, 0, 7, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(-5, 0); g.lineTo(18, 0); g.moveTo(10, 0); g.lineTo(10, 7); g.moveTo(16, 0); g.lineTo(16, 7); g.stroke(); g.restore();
  }
  function drawDoor([x, y], open) {
    g.fillStyle = open ? '#FFB27A' : '#FF6600'; g.fillRect(x - 18, y - 52, 36, 52); g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeRect(x - 18, y - 52, 36, 52);
    g.fillStyle = '#000'; g.fillRect(x - 10, y - 46, 20, 3); g.beginPath(); g.arc(x, y - 24, 3.5, 0, Math.PI * 2); g.fill();
  }
  function hud() {
    g.fillStyle = '#000'; g.font = font(26); g.textBaseline = 'middle'; g.fillText('HP:', 20, 34);
    const w = 150 * (1 - hp / HP_FRAMES);
    g.fillStyle = '#000'; g.fillRect(70, 22, 158, 24);
    if (w > 0) { g.fillStyle = '#FF0000'; g.fillRect(74, 26, w, 16); }
    g.fillStyle = '#000'; g.font = font(22); g.fillText('SCORE:', 20, 66);
    g.fillStyle = '#FF0000'; g.fillText(String(score), 104, 66);
    if (key.got) drawKey({ x: 500, y: 34, got: false });
  }
  function button(label, x, y, w, h, act) {
    buttons.push({ x, y, w, h, act });
    g.fillStyle = '#FFFF00'; g.fillRect(x, y, w, h); g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeRect(x, y, w, h);
    g.fillStyle = '#000'; g.font = font(24, true); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x + w / 2, y + h / 2 + 1); g.textAlign = 'left';
  }
  function title(text, sub) {
    g.fillStyle = '#000'; g.font = font(48, true); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, 130);
    if (sub) { g.font = font(20); g.fillText(sub, W / 2, 180); }
    g.textAlign = 'left';
  }

  function draw(t) {
    buttons = [];
    backdrop();
    if (scene === 'menu') {
      title('the ball game', opts.touch ? 'use the buttons to move and jump' : 'arrow keys to move, up to jump');
      drawBall(W / 2, 250);
      button('new game', W / 2 - 90, 280, 180, 50, newGame);
      g.fillStyle = '#888'; g.font = font(11); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('a remake of the game i created in macromedia flash when i was a kid', W / 2, 378); g.textAlign = 'left';
    } else if (scene === 'gameover') {
      title('GAME OVER', `score: ${score}`);
      button('play again', W / 2 - 90, 250, 180, 50, newGame);
    } else if (scene === 'end') {
      title('you win', `score: ${score}`);
      button('play again', W / 2 - 90, 250, 180, 50, newGame);
    } else {
      const S = STAGES[stage], cx = lerp(prevCam.x, cam.x, t), cy = lerp(prevCam.y, cam.y, t);
      g.save(); g.translate(Math.round(W / 2 - cx), Math.round(H / 2 - cy));
      drawDoor(S.door, key.got);
      for (const [x, y, w] of S.ground) { g.fillStyle = '#FFFF00'; g.fillRect(x, y, w, 14); g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeRect(x, y, w, 14); }
      coins.forEach(drawCoin); drawKey(key); spikes.forEach((s) => drawSpike(s, t));
      drawBall(lerp(prevBall.x, ball.x, t), lerp(prevBall.y, ball.y, t));
      g.restore();
      hud();
    }
    frameBorder();
  }

  /* ---------- loop, input, sizing ---------- */
  function loop(now) {
    raf = requestAnimationFrame(loop);
    acc += Math.min(250, now - (last || now)); last = now;
    while (acc >= STEP) { tick(); acc -= STEP; }
    draw(scene === 'stage' ? acc / STEP : 1);
  }
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), r = cv.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  }
  const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', a: 'left', d: 'right', w: 'up', ' ': 'up' };
  const down = (e) => {
    const k = KEYMAP[e.key];
    if (k) { keys[k] = true; e.preventDefault(); }
    if (e.key === 'Enter' && scene !== 'stage') newGame();
  };
  const up = (e) => { const k = KEYMAP[e.key]; if (k) keys[k] = false; };
  const click = (e) => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
    const b = buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (b) b.act();
    else if (opts.touch && scene !== 'stage') newGame();   // on a phone, a tap anywhere starts the game
    cv.focus({ preventScroll: true });
  };
  cv.addEventListener('keydown', down); cv.addEventListener('keyup', up); cv.addEventListener('blur', () => { keys = {}; });
  cv.addEventListener('pointerdown', click);
  const ro = new ResizeObserver(resize); ro.observe(cv);

  function start() { if (running) return; running = true; last = 0; acc = 0; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); keys = {}; }
  resize(); start();
  if (opts.autofocus) cv.focus({ preventScroll: true });
  // on-screen buttons call this: the same state the keyboard sets
  const press = (dir, on) => { keys[dir] = !!on; };
  return { start, stop, press, destroy() { stop(); ro.disconnect(); cv.remove(); }, canvas: cv, state: () => ({ scene, stage, ball: { ...ball }, hp, score }) };
}
