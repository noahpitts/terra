{
'use strict';
const $ = id => document.getElementById(id);

// kind: line = white line on black, grid = coarse cells, tone = greys that carry meaning
const MODELS = [
  { id: 'hydro',      name: 'Streams',              kind: 'line', hint: 'Draw streams in white. The ground falls toward them.' },
  { id: 'grid16grad', name: 'Fine grid, four greys',   kind: 'grid', n: 16, c: 4, hint: 'Paint squares. White is high, black is low.' },
  { id: 'grid8grad',  name: 'Coarse grid, four greys', kind: 'grid', n: 8,  c: 4, hint: 'Paint squares. White is high, black is low.' },
  { id: 'grid16bin',  name: 'Fine grid, black and white',   kind: 'grid', n: 16, c: 2, hint: 'Paint squares. White is high, black is low.' },
  { id: 'grid8bin',   name: 'Coarse grid, black and white', kind: 'grid', n: 8,  c: 2, hint: 'Paint squares. White is high, black is low.' },
  { id: 'contour',    name: 'Contours',             kind: 'line', hint: 'Draw contour lines in white. This model often guesses wrong about which side is up.' },
  { id: 'aspect',     name: 'Aspect',               kind: 'tone', hint: 'Shade each slope by the way it faces: north is black, then east, south and west get lighter.' },
  { id: 'hillshade',  name: 'Hillshade',            kind: 'tone', hint: 'Shade it as if the sun were at the top left. Sunny slopes are light.' },
  { id: 'slope',      name: 'Slope',                kind: 'tone', hint: 'Light is steep, dark is flat. This model can’t tell a hill from a hole.' },
];
const SCORES = [['Aspect', .88], ['Hillshade', .70], ['Contours', .37], ['Slope', .30], ['Fine grid, four greys', .96], ['Coarse grid, four greys', .93], ['Fine grid, black and white', .88], ['Coarse grid, black and white', .86]];
const N = 256, SIZE = 512;
let cur = MODELS[0], shade = 255, heights = new Float32Array(N * N), undo = [], busy = false, again = false, edited = false;

/* ---------- drawing ---------- */
const pad = $('pad'), px = pad.getContext('2d', { willReadFrequently: true });
const grey = v => `rgb(${v},${v},${v})`;
const snap = () => { undo.push(px.getImageData(0, 0, SIZE, SIZE)); if (undo.length > 20) undo.shift(); };
function at(e) { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SIZE, (e.clientY - r.top) / r.height * SIZE]; }
let last = null;
function mark([x, y]) {
  if (cur.kind === 'grid') {
    const s = SIZE / cur.n, a = last || [x, y], steps = Math.max(1, Math.ceil(Math.hypot(x - a[0], y - a[1]) / (s / 2)));
    px.fillStyle = grey(shade);
    for (let i = 0; i <= steps; i++) px.fillRect(Math.floor((a[0] + (x - a[0]) * i / steps) / s) * s, Math.floor((a[1] + (y - a[1]) * i / steps) / s) * s, s, s);
  } else {
    px.strokeStyle = px.fillStyle = grey(shade); px.lineWidth = +$('size').value; px.lineCap = px.lineJoin = 'round';
    px.beginPath(); px.moveTo(...(last || [x, y])); px.lineTo(x + .01, y); px.stroke();
  }
  last = [x, y]; edited = true; drape();
}
pad.addEventListener('pointerdown', e => { if (e.button) return; pad.setPointerCapture(e.pointerId); snap(); last = null; mark(at(e)); e.preventDefault(); need(); });
pad.addEventListener('pointermove', e => { if (!last) return; for (const p of (e.getCoalescedEvents?.() || [e])) mark(at(p)); });
const up = () => { if (last) { last = null; run(); } };
pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
$('undo').onclick = () => { const u = undo.pop(); if (u) { px.putImageData(u, 0, 0); edited = true; drape(); run(); } };
$('clear').onclick = () => { snap(); px.fillStyle = '#000'; px.fillRect(0, 0, SIZE, SIZE); edited = true; drape(); status('Blank. Draw something.'); };
$('example').onclick = () => { snap(); example(); };
$('upload').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let b; try { b = await createImageBitmap(f); } catch { status('That file isn’t an image I can read.'); return; }
  snap(); const s = Math.min(b.width, b.height); px.filter = 'grayscale(1)';
  px.drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, SIZE, SIZE); px.filter = 'none'; tidy(); edited = true; drape(); run();
};
// Turn any picture into something this model understands
function tidy() {
  const d = px.getImageData(0, 0, SIZE, SIZE), a = d.data, g = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < g.length; i++) g[i] = .299 * a[4 * i] + .587 * a[4 * i + 1] + .114 * a[4 * i + 2];
  if (cur.kind === 'grid') {
    const s = SIZE / cur.n;
    for (let r = 0; r < cur.n; r++) for (let c = 0; c < cur.n; c++) {
      let t = 0; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) t += g[(r * s + y) * SIZE + c * s + x];
      const k = Math.min(cur.c - 1, Math.floor(t / (s * s) / 256 * cur.c));
      px.fillStyle = grey(Math.round(k * 255 / (cur.c - 1))); px.fillRect(c * s, r * s, s, s);
    }
    return;
  }
  // Line models want white on black, so dark ink on pale paper is flipped
  const flip = cur.kind === 'line' && g.reduce((t, v) => t + v, 0) / g.length > 127;
  for (let i = 0; i < g.length; i++) { const v = flip ? 255 - g[i] : g[i]; a[4 * i] = a[4 * i + 1] = a[4 * i + 2] = v; a[4 * i + 3] = 255; }
  px.putImageData(d, 0, 0);
}

/* ---------- landscape ---------- */
const land = $('land'); let gl = null, cam, scene, mesh, geo, orbit, tex, side, flat, lit, wires, dirty = true;
try { gl = new THREE.WebGLRenderer({ canvas: land, antialias: true }); } catch { status('This browser can’t show 3D.'); }
if (gl) {
  gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setClearColor(0x1e1e1e);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, 1, 1000); cam.position.set(-92, 128, 178);
  orbit = new THREE.OrbitControls(cam, land); orbit.enablePan = false; orbit.enableZoom = false; orbit.minPolarAngle = .15; orbit.maxPolarAngle = 1.45; orbit.target.set(0, 2, 0); orbit.update();
  land.style.touchAction = 'pan-y'; orbit.addEventListener('change', () => { dirty = true; });
  scene.add(new THREE.HemisphereLight(0xd8efff, 0x35586b, .58)); const sun = new THREE.DirectionalLight(0xfff3dc, .6); sun.position.set(-90, 70, -60); scene.add(sun);
  geo = new THREE.PlaneGeometry(120, 120, N - 1, N - 1); geo.rotateX(-Math.PI / 2);
  tex = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })); tex.anisotropy = 4;
  const push = { map: tex, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  flat = new THREE.MeshBasicMaterial(push); lit = new THREE.MeshLambertMaterial(push);
  mesh = new THREE.Mesh(geo, flat); scene.add(mesh);
  // Triangle wireframe like the proposal's cover: every fifth row and column, plus diagonals
  const g3 = new THREE.BufferGeometry(), li = [], S = 5; g3.setAttribute('position', geo.attributes.position);
  const seg = (y0, x0, y1, x1) => { for (let k = 0; k < S; k++) li.push((y0 + (y1 - y0) * k / S) * N + x0 + (x1 - x0) * k / S, (y0 + (y1 - y0) * (k + 1) / S) * N + x0 + (x1 - x0) * (k + 1) / S); };
  for (let y = 0; y < N; y += S) for (let x = 0; x < N; x += S) { if (x + S < N) seg(y, x, y, x + S); if (y + S < N) seg(y, x, y + S, x); if (x + S < N && y + S < N) seg(y, x + S, y + S, x); }
  g3.setIndex(li); wires = new THREE.LineSegments(g3, new THREE.LineBasicMaterial({ color: 0x808080 })); wires.frustumCulled = false; scene.add(wires);
  // Skirt and base give the block its cut edges
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * N * 2 * 3), 3));
  const ix = []; for (let s = 0; s < 4; s++) for (let i = 0; i < N - 1; i++) { const a = (s * N + i) * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  g2.setIndex(ix); side = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: 0x161616, side: THREE.DoubleSide })); scene.add(side);
  const fit = () => { const w = land.clientWidth, h = land.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1.45 ? 2 * Math.atan(Math.tan(16 * Math.PI / 180) * 1.45 / (w / h)) * 180 / Math.PI : 32; cam.updateProjectionMatrix(); dirty = true; };
  const sizeWatch = new ResizeObserver(fit); sizeWatch.observe(land); fit();
  const tick = () => { if (dirty) { dirty = false; gl.render(scene, cam); } requestAnimationFrame(tick); }; tick();
}
const BASE = -6;
const edge = (s, i) => s === 0 ? i : s === 1 ? i * N + N - 1 : s === 2 ? N * N - 1 - i : (N - 1 - i) * N;
let from = null, to = null, t0 = 0;
const still = matchMedia('(prefers-reduced-motion:reduce)');
function shape(h) {
  heights = h; if (!gl) return;
  const p = geo.attributes.position, k = +$('height').value, q = side.geometry.attributes.position;
  for (let i = 0; i < h.length; i++) p.array[3 * i + 1] = h[i] * k;
  p.needsUpdate = true; geo.computeVertexNormals();
  for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) { const v = edge(s, i), o = (s * N + i) * 6; q.array[o] = q.array[o + 3] = p.array[3 * v]; q.array[o + 1] = p.array[3 * v + 1]; q.array[o + 4] = BASE; q.array[o + 2] = q.array[o + 5] = p.array[3 * v + 2]; }
  q.needsUpdate = true; side.geometry.computeBoundingSphere(); geo.computeBoundingSphere(); dirty = true;
}
function rise(h) {
  if (still.matches || document.hidden) { to = null; shape(h); return; }
  from = heights; const idle = !to; to = h; t0 = performance.now(); if (idle) requestAnimationFrame(grow);
}
function grow(t) {
  if (!to) return; const u = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - (1 - u) ** 3, a = from, b = to;
  shape(Float32Array.from(b, (v, i) => a[i] + (v - a[i]) * e)); if (u < 1) requestAnimationFrame(grow); else { to = null; shape(b); }
}
$('height').oninput = () => shape(heights);
function drape() {
  if (!gl) return; const c = tex.image.getContext('2d'); c.globalAlpha = 1; const w = $('wire').checked; mesh.material = w ? flat : lit; wires.visible = w; c.fillStyle = w ? '#1e1e1e' : '#dcdcdc'; c.fillRect(0, 0, SIZE, SIZE);
  if ($('drape').checked) {
    if (cur.kind === 'line') { // white line becomes blue on the pale ground
      const d = px.getImageData(0, 0, SIZE, SIZE), a = d.data; for (let i = 0; i < a.length; i += 4) { a[i + 3] = a[i]; a[i] = 30; a[i + 1] = 180; a[i + 2] = 240; }
      const t = drape.t ||= Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }); t.getContext('2d').putImageData(d, 0, 0); c.drawImage(t, 0, 0);
    } else { c.globalAlpha = w ? .3 : .28; c.drawImage(pad, 0, 0); c.globalAlpha = 1; }
  }
  tex.needsUpdate = true; dirty = true;
}
$('drape').onchange = $('wire').onchange = drape;
// Two soft passes, so 8-bit steps and speckle don't show in the surface
function smooth(a) {
  const w = [1, 4, 6, 4, 1], b = new Float32Array(a.length), o = new Float32Array(a.length), cl = v => v < 0 ? 0 : v > N - 1 ? N - 1 : v;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0; for (let k = -2; k < 3; k++) t += w[k + 2] * a[y * N + cl(x + k)]; b[y * N + x] = t / 16; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0; for (let k = -2; k < 3; k++) t += w[k + 2] * b[cl(y + k) * N + x]; o[y * N + x] = t / 16; }
  return o;
}

/* ---------- models ---------- */
const ready = {}, loading = {}; let tfLoad = null;
function status(t) { $('status').textContent = t; }
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error(src)); document.head.append(s); });
async function bytes(url, tell) {
  const r = await fetch(url); if (!r.ok) throw Error(r.status + ' ' + url);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); tell(b.length); return [b]; }
  const rd = r.body.getReader(), L = []; for (;;) { const { done, value } = await rd.read(); if (done) return L; L.push(value); tell(value.length); }
}
async function load(m) {
  const dir = 'models/' + m.id + '/'; tfLoad ||= script('lib/tf.min.js').catch(e => { tfLoad = null; throw e; });
  const [, j] = await Promise.all([tfLoad, fetch(dir + 'model.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); })]);
  let got = 0; const total = j.bytes, mb = v => Math.round(v / 1e6);
  const tell = n => { got += n; m.done = got / total; if (cur === m) bar(`Loading the ${m.name.toLowerCase()} model, ${mb(got)} of ${mb(total)} MB`, m.done); };
  const parts = await Promise.all(j.weightsManifest[0].paths.map(p => bytes(dir + p, tell)));
  if (got !== total) throw Error('incomplete download');
  const all = new Uint8Array(total); let o = 0; for (const p of parts) for (const c of p) { all.set(c, o); o += c.length; }
  if (cur === m) bar('Starting the model', 1);
  return tf.loadLayersModel({ load: async () => ({ modelTopology: j.modelTopology, weightSpecs: j.weightsManifest[0].weights, weightData: all.buffer, format: 'layers-model' }) });
}
function bar(t, v) { $('load').hidden = !t; $('loadtext').textContent = t || ''; $('bar').style.width = (v || 0) * 100 + '%'; }
function need(m = cur) {
  if (ready[m.id]) return Promise.resolve(ready[m.id]);
  if (cur === m) bar(`Loading the ${m.name.toLowerCase()} model`, m.done || 0);
  return loading[m.id] ||= load(m).then(x => {
    // Keep two at most: each takes about 200 MB of memory
    const old = Object.keys(ready).filter(k => k !== cur.id); if (old.length > 1) { ready[old[0]].dispose(); delete ready[old[0]]; }
    return ready[m.id] = x;
  }).finally(() => { delete loading[m.id]; m.done = 0; if (cur === m) bar(); });
}
async function run() {
  if (busy) { again = true; return; } busy = true; const m = cur;
  try {
    const net = await need(m); if (cur !== m) { again = edited; return; }
    status('Working'); const a = px.getImageData(0, 0, SIZE, SIZE), s = performance.now();
    const y = tf.tidy(() => net.predict(tf.browser.fromPixels(a, 1).toFloat().resizeBilinear([N, N], true).div(127.5).sub(1).expandDims()).mul(.5).add(.5).squeeze());
    const h = await y.data(); y.dispose(); if (cur !== m) { again = edited; return; }
    rise(smooth(h)); const t = (performance.now() - s) / 1000; status(t < .1 ? 'Done' : `Done in ${t.toFixed(1)} s`);
  } catch (e) { console.error(e); bar(); if (cur === m) status(location.protocol === 'file:' ? 'Open this page from a web address, not as a file.' : 'The model didn’t load. Draw again to retry.'); }
  finally { busy = false; if (again) { again = false; run(); } }
}

/* ---------- examples and controls ---------- */
const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function example() {
  const m = cur, [a, b] = await Promise.all([pic(`examples/${m.id}_in.png`), pic(`examples/${m.id}_out.png`)]); if (cur !== m) return;
  px.imageSmoothingEnabled = m.kind !== 'grid'; px.drawImage(a, 0, 0, SIZE, SIZE); edited = false; drape();
  const c = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d'); c.drawImage(b, 0, 0); const d = c.getImageData(0, 0, N, N).data;
  rise(smooth(Float32Array.from({ length: N * N }, (_, i) => d[4 * i] / 255))); status('Example');
}
function shades() {
  const L = cur.kind === 'line' ? [[255, 'draw'], [0, 'erase']] : cur.c === 2 ? [[255, 'high'], [0, 'low']] : cur.kind === 'grid' ? [[255, 'high'], [170, ''], [85, ''], [0, 'low']] : [[255, ''], [191, ''], [128, ''], [64, ''], [0, '']];
  shade = L[0][0]; $('shades').replaceChildren(...L.map(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (!t) b.setAttribute('aria-label', `Grey ${Math.round(v / 2.55)}%`); b.style.setProperty('--c', grey(v)); b.setAttribute('aria-pressed', v === shade);
    b.onclick = () => { shade = v; for (const o of $('shades').children) o.setAttribute('aria-pressed', o === b); }; return b; }));
}
function choose(id) {
  cur = MODELS.find(m => m.id === id) || MODELS[0]; $('model').value = cur.id; undo = []; again = false; $('hint').textContent = cur.hint; $('sizebox').hidden = cur.kind === 'grid'; $('size').value = cur.kind === 'tone' ? 40 : cur.id === 'contour' ? 4 : 8;
  shades(); bar(loading[cur.id] ? `Loading the ${cur.name.toLowerCase()} model` : ''); return example();
}
$('model').append(...MODELS.map(m => new Option(m.name, m.id))); $('model').onchange = e => choose(e.target.value);
$('nine').append(...MODELS.map(m => { const b = document.createElement('button'); b.type = 'button'; for (const k of ['in', 'out']) { const i = new Image(); i.src = `examples/${m.id}_${k}.png`; i.alt = ''; i.loading = 'lazy'; b.append(i); } const s = document.createElement('span'); s.textContent = m.name; b.append(s); b.onclick = () => { choose(m.id); $('tool').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); $('model').focus({ preventScroll: true }); }; return b; }));
for (const [n, v] of SCORES) { const a = document.createElement('span'), i = document.createElement('i'), s = document.createElement('s'), b = document.createElement('b'); a.textContent = n; s.style.width = v * 100 + '%'; i.append(s); if (n === 'Aspect') i.className = 'top'; b.textContent = v.toFixed(2); $('bars').append(a, i, b); }

/* ---------- saving ---------- */
function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
$('png').onclick = () => { const c = Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d'), d = x.createImageData(N, N); heights.forEach((h, i) => { const v = Math.max(0, Math.min(255, h * 255)); d.data.set([v, v, v, 255], 4 * i); }); x.putImageData(d, 0, 0); c.toBlob(b => save(b, 'terra-heights.png')); };
$('stl').onclick = () => save(new Blob([solid(heights, +$('height').value)], { type: 'model/stl' }), 'terra.stl');
// A closed block 120 mm wide: surface, four sides and a flat base
function solid(h, k) {
  const P = (i, z) => [(i % N) / (N - 1) * 120, (N - 1 - (i / N | 0)) / (N - 1) * 120, z], top = i => P(i, h[i] * k - BASE), low = i => P(i, 0), T = [];
  for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const a = y * N + x, b = a + 1, c = a + N, d = c + 1; T.push([top(a), top(c), top(b)], [top(b), top(c), top(d)], [low(a), low(b), low(c)], [low(b), low(d), low(c)]); }
  for (let s = 0; s < 4; s++) for (let i = 0; i < N - 1; i++) { const a = edge(s, i), b = edge(s, i + 1); T.push([top(a), top(b), low(a)], [top(b), low(b), low(a)]); }
  const v = new DataView(new ArrayBuffer(84 + T.length * 50)); v.setUint32(80, T.length, true); let o = 84;
  for (const [a, b, c] of T) { const u = b.map((q, i) => q - a[i]), w = c.map((q, i) => q - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (const q of [n.map(e => e / l), a, b, c]) for (const e of q) { v.setFloat32(o, e, true); o += 4; } o += 2; }
  return v.buffer;
}
window.terra = { solid, heights: () => heights };
choose('hydro');
}
