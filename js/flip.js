// New Windsor Family Restaurant: a pancake in a skillet. When bubbles show, flick up to flip it.
// The flick's speed sets how high it goes AND how fast it spins, so a soft flick under-turns, a hard one over-turns,
// and a crooked one drifts off the pan. Two good sides and it slides onto the stack.

const canvas = document.getElementById('pan');                       // the stage
const ctx = canvas.getContext('2d');                                 // its pen
const hint = document.getElementById('flip-hint');                   // the line that says what to do
const flipBtn = document.getElementById('flip');                     // "Flip"
const handBtn = document.getElementById('hand-on');                  // "Flip with my hand"
const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // people who asked for less motion

let W = 0, H = 0, dpr = 1, px = 0, py = 0, rx = 0, plateX = 0, plateY = 0; // canvas, pan and plate positions
const G = 2000;                                                      // gravity, in px per second squared
let cake, stack = 0, msgTimer = 0;                                   // the pancake, how many are on the plate
function size() {                                                    // fit to the canvas
  const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2); // size
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); // pixels
  rx = Math.min(W * .24, 190); px = W * .4; py = H * .64;            // the skillet
  plateX = W - rx * .85 - 12; plateY = H * .8;                       // the plate, kept inside the right edge
}
function newCake() {                                                 // pour a fresh one
  cake = { x: px, y: py - 6, vx: 0, vy: 0, a: 0, w: 0, phase: 'cook', cook: [0, 0], pour: 0, side: 0, slide: 0 }; // cook[0] is the face on the pan, cook[1] the face up
}
function say(text, ms = 1800) { if (hint.textContent !== text) hint.textContent = text; msgTimer = ms; } // show a message for a while

// ---------- flipping ----------
function flip(vy, vx = 0) {                                          // launch it: vy negative is up
  played = true;                                                     // from now on, pancakes can burn
  if (cake.phase !== 'cook') return;                                 // only from the pan
  if (cake.cook[0] < .6) { say('Not yet. Wait for the bubbles.'); return; } // too early
  cake.phase = 'air'; cake.vy = vy; cake.vx = vx;                    // up it goes
  cake.w = Math.abs(vy) * .00873;                                    // spin speed grows with the flick: 600 px/s is a perfect half turn
}
function land() {                                                    // it came back down
  const onPan = Math.abs(cake.x - px) < rx * .72;                    // did it hit the pan?
  if (!onPan) { cake.phase = 'splat'; say('Splat. Right off the pan. Pour another.'); setTimeout(newCake, 1100); return; } // missed
  const turn = ((cake.a % 6.283) + 6.283) % 6.283;                   // how far it turned, 0 to one full turn
  cake.y = py - 6; cake.vy = 0; cake.vx = 0; cake.x = px;            // settle in the pan
  if (Math.abs(turn - Math.PI) < 1.0) {                              // close to a half turn: flipped
    cake.cook = [cake.cook[1], cake.cook[0]]; cake.a = 0; cake.side++; // the raw face is on the pan now
    say(Math.abs(turn - Math.PI) < .35 ? 'Clean flip.' : 'Folded the edge a little. Still counts.'); // praise
  } else {                                                           // spun too little or too much
    cake.a = 0; say(turn < Math.PI ? 'Not enough. Flick a little harder.' : 'Too much. Flick a little softer.'); // coach
  }
  cake.phase = 'cook';                                               // back to cooking
}

// ---------- each frame ----------
let lastMove = performance.now();                                    // when the visitor last did anything
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'scroll']) addEventListener(ev, () => { lastMove = performance.now(); }, { passive: true }); // any sign of life
const resting = () => still || performance.now() - lastMove > 4500;  // background motion stops by itself within 5 seconds, or right away with reduced motion
let played = false;                                                  // has anyone flipped yet? the first pancake waits for you
let last = performance.now();                                        // frame timing
function frame(t) {                                                  // one frame
  const dt = Math.min(.05, (t - last) / 1000); last = t;             // seconds since last frame
  if (msgTimer > 0) { msgTimer -= dt * 1000; if (msgTimer <= 0) hint.textContent = cake.cook[0] > .6 ? 'Bubbles. Flick it now.' : 'Wait for the bubbles, then flick up on the pan.'; } // messages fade back to the instruction
  if (cake.phase === 'cook') {                                       // in the pan
    cake.pour = Math.min(1, cake.pour + dt * 3);                     // the batter spreads out
    if (played || cake.cook[0] < .66) cake.cook[0] += dt * (cake.side ? .5 : .32);                     // the bottom cooks; the second side is quicker
    if (cake.side && cake.cook[0] >= .95) { cake.phase = 'slide'; }  // both sides done: onto the plate
    else if (!msgTimer && cake.cook[0] > .6 && cake.cook[0] < .64) hint.textContent = 'Bubbles. Flick it now.'; // tell them it's time
    if (cake.cook[0] > 1.7) say('Burning! Flip it.', 900);           // left too long
  } else if (cake.phase === 'air') {                                 // flying
    cake.vy += G * dt; cake.y += cake.vy * dt; cake.x += cake.vx * dt; cake.a += cake.w * dt; // gravity, motion, spin
    if (cake.vy > 0 && cake.y >= py - 6) land();                     // back down at pan height
  } else if (cake.phase === 'slide') {                               // sliding onto the plate
    cake.slide = Math.min(1, cake.slide + dt * (still ? 99 : 1.8));  // move along
    cake.x = px + (plateX - px) * cake.slide; cake.y = py - 6 + (plateY - 8 - stack * 10 - (py - 6)) * cake.slide - Math.sin(cake.slide * Math.PI) * 60; // an arc to the top of the stack
    if (cake.slide >= 1) {                                           // it landed on the stack
      stack++; cake.phase = 'done';                                  // count it
      say(stack === 3 ? 'Short stack. Served all day, 7 AM to close.' : stack > 3 ? `${stack} high. Hungry Man territory.` : `${stack} on the plate. Pour another.`, 2600); // the payoff
      setTimeout(newCake, 700);                                      // next one
    }
  } else if (cake.phase === 'splat') {                               // fell on the flat-top
    cake.vy += G * dt; cake.y = Math.min(H - 20, cake.y + cake.vy * dt); cake.x += cake.vx * dt; // drop to the griddle
  }
  draw(t);                                                           // draw it all
  requestAnimationFrame(frame);                                      // next frame
}

// ---------- drawing ----------
function faceColor(c) {                                              // batter → golden → too dark
  const s = [[0, [244, 228, 180]], [.95, [214, 150, 70]], [1.7, [90, 50, 25]]]; // color stops
  const k = c < s[1][0] ? 1 : 2, [a, ca] = s[k - 1], [b, cb] = s[k], m = Math.max(0, Math.min(1, (c - a) / (b - a))); // which stops, how far
  return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * m)).join(',')})`; // mix
}
function drawCake(x, y, ang, top, bottom, scale = 1, bubbles = 0) {  // a pancake seen from the side, tilted by ang
  const rp = rx * .64 * scale, c = Math.cos(ang), ry = rp * .26 * Math.abs(c) + 5; // radius, and how round it looks from this angle
  const up = c >= 0 ? top : bottom;                                  // the face we can see
  ctx.fillStyle = '#a56a32'; ctx.beginPath(); ctx.ellipse(x, y + 5, rp, ry, 0, 0, 7); ctx.fill(); // the edge
  ctx.fillStyle = faceColor(up); ctx.beginPath(); ctx.ellipse(x, y, rp, ry, 0, 0, 7); ctx.fill(); // the face
  if (bubbles > 0 && c >= 0) {                                       // bubbles on the raw side: time to flip
    ctx.fillStyle = 'rgba(140,100,50,.45)';                          // little holes
    for (let i = 0; i < 18; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 18) * .85; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * d * rp, y + Math.sin(a) * d * ry * .9, 3 * bubbles, 1.6 * bubbles, 0, 0, 7); ctx.fill(); } // spread evenly
  }
}
function draw(t) {                                                   // one frame of drawing
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);                            // CSS pixels
  ctx.fillStyle = '#2a2f33'; ctx.fillRect(0, 0, W, H);               // the flat-top
  ctx.fillStyle = '#353b40'; ctx.fillRect(0, H * .86, W, H * .14);   // its front edge
  ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 6; i++) ctx.fillRect(0, H * .86 + i * 6, W, 1); // brushed steel
  // the skillet
  ctx.fillStyle = '#111'; ctx.fillRect(px - rx - 120, py - 10, 130, 18); // the handle, out to the left
  ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.ellipse(px, py + 16, rx, rx * .3, 0, 0, 7); ctx.fill(); // the pan's body
  ctx.fillStyle = '#3b3b3b'; ctx.beginPath(); ctx.ellipse(px, py, rx, rx * .28, 0, 0, 7); ctx.fill(); // its rim
  ctx.fillStyle = '#242424'; ctx.beginPath(); ctx.ellipse(px, py + 2, rx * .9, rx * .24, 0, 0, 7); ctx.fill(); // the cooking surface
  // the plate and the stack
  ctx.fillStyle = '#f4f6f7'; ctx.beginPath(); ctx.ellipse(plateX, plateY + 4, rx * .8, rx * .2, 0, 0, 7); ctx.fill(); // the plate
  ctx.strokeStyle = '#c9d1d7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(plateX, plateY + 4, rx * .6, rx * .14, 0, 0, 7); ctx.stroke(); // its rim line
  for (let i = 0; i < stack; i++) drawCake(plateX, plateY - 4 - i * 10, 0, .95, .95, .95); // the stack so far
  if (stack) { ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.roundRect(plateX - 12, plateY - 18 - (stack - 1) * 10, 24, 10, 3); ctx.fill(); } // a pat of butter on top
  // steam
  if (cake.phase === 'cook' && !resting()) { ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { const sx = px - rx * .4 + i * rx * .27, ph = t / 600 + i; ctx.beginPath(); ctx.moveTo(sx, py - 20); ctx.bezierCurveTo(sx + Math.sin(ph) * 10, py - 50, sx - Math.sin(ph) * 10, py - 75, sx, py - 100); ctx.stroke(); } } // wisps rising
  // the pancake
  if (cake.phase !== 'done') {                                       // there's one in play
    const s = cake.phase === 'cook' ? .4 + .6 * cake.pour : 1;       // it spreads as it's poured
    const bub = cake.phase === 'cook' && !cake.side ? Math.max(0, Math.min(1, (cake.cook[0] - .45) * 4)) : 0; // bubbles on the first side
    drawCake(cake.x, cake.y, cake.a, cake.cook[1], cake.cook[0], s, bub); // draw it
  }
}

// ---------- the flick ----------
let track = [];                                                      // recent pointer positions
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); track = [{ y: e.clientY, x: e.clientX, t: performance.now() }]; }); // start a flick
canvas.addEventListener('pointermove', e => { if (track.length) { track.push({ y: e.clientY, x: e.clientX, t: performance.now() }); track = track.filter(p => performance.now() - p.t < 120); } }); // keep the last 120 ms
canvas.addEventListener('pointerup', e => {                          // let go: was it a flick?
  if (track.length < 2) { track = []; return; }                      // just a tap
  const a = track[0], b = track[track.length - 1], dt = Math.max(16, b.t - a.t) / 1000; // first and last points
  const up = (a.y - b.y) / dt, side = (b.x - a.x) / dt;              // upward speed and sideways speed, px per second
  if (up > 300) flip(-Math.min(1000, 260 + up * .28), Math.max(-260, Math.min(260, side * .12))); // fast enough upward: flip
  track = [];                                                        // done
});
flipBtn.addEventListener('click', () => flip(-600, 0));               // "Flip": a perfect flick
window.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && document.activeElement === canvas) { e.preventDefault(); flip(-600, 0); } }); // Space works too when the pan has focus

// ---------- hand tracking: jerk your hand up ----------
let landmarker = null, camOn = false, lastY = null, lastT = 0;       // hand model, camera, last palm height
handBtn.addEventListener('click', async () => {                      // "Flip with my hand"
  if (camOn) { stopCam(); return; }                                  // pressing again turns it off
  handBtn.textContent = 'Starting camera…';                          // tell them it's working
  try {
    const video = document.getElementById('cam');                    // the hidden video
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } }); // front camera
    await video.play();                                              // start the feed
    if (!landmarker) {                                               // load the hand model once
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'); // MediaPipe
      const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'); // its engine
      landmarker = await vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 }); // one hand
    }
    camOn = true; handBtn.textContent = 'Turn camera off'; // it's on
    say('Hold your hand like the pan handle. Jerk it up to flip.', 3000); // new instruction
    watch(video);                                                    // start watching
  } catch (err) { handBtn.textContent = 'Camera unavailable'; hint.textContent = 'No camera here. The mouse, a finger or the buttons all work.'; }      // no camera, or permission denied
});
function watch(video) {                                              // read the hand every frame
  if (!camOn) return;                                                // stopped
  const now = performance.now(), res = landmarker.detectForVideo(video, now); // find the hand
  const h = res.landmarks && res.landmarks[0];                       // the first hand
  if (h) {                                                           // a hand is in view
    const y = h[9].y;                                                // palm height, 0 top to 1 bottom
    if (lastY !== null) { const up = (lastY - y) / Math.max(.016, (now - lastT) / 1000); if (up > 1.6) flip(-Math.min(1000, 300 + up * 120)); } // a quick upward jerk flips; harder jerk, more spin
    lastY = y; lastT = now;                                          // remember
  } else lastY = null;                                               // no hand
  requestAnimationFrame(() => watch(video));                         // next frame
}
function stopCam() {                                                 // turn the camera off
  camOn = false; const v = document.getElementById('cam');           // stop tracking
  if (v.srcObject) v.srcObject.getTracks().forEach(t => t.stop());   // release the camera
  v.srcObject = null; handBtn.textContent = 'Flip with my hand'; // back to the start
}

// ---------- open now, and today's row ----------
(function openState() {                                              // open, in New York time?
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); // the diner's clock
  const day = now.getDay(), m = now.getHours() * 60 + now.getMinutes(); // weekday, minutes since midnight
  const close = day === 0 ? 1260 : 1320;                             // 9 PM Sundays, 10 PM otherwise
  const badge = document.getElementById('open-badge');               // the badge
  if (m >= 420 && m < close) { badge.classList.add('is-open'); badge.textContent = 'Open now'; } else badge.textContent = 'Opens at 7 AM'; // open or not
  document.querySelectorAll('.week tr').forEach(r => { if (r.dataset.days.split(' ').includes(String(day))) r.classList.add('is-today'); }); // today
})();

// ---------- start ----------
canvas.tabIndex = 0;                                                 // the pan can take keyboard focus (Space flips)
size(); newCake(); addEventListener('resize', () => { if (canvas.getBoundingClientRect().width !== W) size(); }); // fit, and refit when the width changes
requestAnimationFrame(frame);                                        // start
