// ---------------------------------------------------------------- wind in the trees
// The forest is painted once into the landscape picture. To let it sway, that picture is laid over itself every frame with the
// crowns pushed sideways a little: nothing at the foot of a tree, most at its top (WIND map: how high above its foot each spot is).
// One small shader does it for all trees at once. Trees painted again around people lean by the same rule (swayAt), so they fit.
// On a device that cannot keep up, or for people who asked for less movement, the forest simply stands still.
const WIND = { on: true, gl: null, C: null, slow: 30, n: 0, live: false, q: .25, hi: 3, k: 0, sh: null, wiped: 0 };
const WIND_MAX = 9e6; // a landscape picture with more points than this is too much to hand over again and again
// how hard it blows now: a breeze, more in a storm
function windNow() { const b = R.band, s = b && b.storm, d = s ? R.day - s.day : 99; return .021 + (s && d >= 0 && d < 9 ? .03 : 0); }
// -1..1.5: the push at a place (in tiles across the screen) at a moment. The same sum stands in the shader
const windWave = (X, Y, t) => (.55 + .45 * Math.sin(t * .37 + X * .33 - Y * .2)) * (Math.sin(t * 1.25 + X * .8 + Y * .5) * .7 + Math.sin(t * 2.1 + X * 1.9 - Y * .7) * .3 + .35);
const swayAt = (px, py, strength = 1) => WIND.live && WIND.k ? -WIND.k * strength * windWave((px + cam.x) / cam.z, (py + cam.y) / cam.z, WIND.t) : 0;
function windStamps() { // a soft crown with a trunk, brighter the higher above the foot, for eight heights
  if (WIND.sh) return WIND.sh; const w = 40, h = 48; WIND.sh = []; for (let n = 1; n <= 8; n++) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const up = 1 - (y + .5) / h * 1.06 + .03, dx = (x + .5) / w * 2 - 1, r = Math.hypot(dx, (up - .56) / .5), a = Math.max(clamp((1.02 - r) * 5, 0, 1), up < .5 && up > 0 ? clamp((.16 - Math.abs(dx)) * 14, 0, 1) : 0), k = (y * w + x) * 4; I.data[k] = 255 * clamp(up, 0, 1) * n / 8; I.data[k + 3] = 255 * a; }
    g.putImageData(I, 0, 0); WIND.sh.push(c); } return WIND.sh; }
function windMap(J, w, h) { if (!WIND.on || cam.z < 38 || J.cv.width * J.cv.height > WIND_MAX) return; let cv = WIND.spare; WIND.spare = null; if (!cv) cv = document.createElement('canvas'); const a = Math.ceil(w * WIND.q), b = Math.ceil(h * WIND.q); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; }
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, a, b); c.setTransform(WIND.q, 0, 0, WIND.q, 0, 0); J.wind = cv; J.windG = c; }
// called for every tree as it is painted into the landscape picture; still: a thing that does not move but hides what does
function windTree(px, py, H, still) { const J = ui.job, c = J && J.windG; if (!c) return; const n = clamp(Math.round(H / (WIND.hi * J.cz) * 8), 1, 8); if (still) return; c.drawImage(windStamps()[n - 1], px - H * .4, py - H * 1.03, H * .8, H * 1.06); }
function windGL() {
  if (WIND.gl) return WIND.gl; const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: false }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 v; uniform sampler2D pic, map; uniform vec2 size, off, full, cam; uniform float z, k, t;
    float wave(vec2 q){ return (.55 + .45 * sin(t * .37 + q.x * .33 - q.y * .2)) * (sin(t * 1.25 + q.x * .8 + q.y * .5) * .7 + sin(t * 2.1 + q.x * 1.9 - q.y * .7) * .3 + .35); }
    void main(){ vec2 s = v * size, u = (s + off) / full; float up = texture2D(map, u).r; if (up < .012) { gl_FragColor = vec4(0.); return; }
      vec2 q = (s + cam) / z; float h = up * ${WIND.hi.toFixed(1)} * z, d = h * k * wave(q) + up * k * 46. * sin(t * 4.6 + q.x * 21. + q.y * 17.) * .7, e = up * k * 30. * sin(t * 3.9 + q.x * 15. - q.y * 23.);
      gl_FragColor = vec4(texture2D(pic, u - vec2(d, e) / full).rgb, 1.); }`)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null; gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'p'), 2, gl.FLOAT, false, 0, 0);
  WIND.u = {}; for (const n of ['pic', 'map', 'size', 'off', 'full', 'cam', 'z', 'k', 't']) WIND.u[n] = gl.getUniformLocation(P, n); WIND.tx = [0, 1].map(n => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }); gl.uniform1i(WIND.u.pic, 0); gl.uniform1i(WIND.u.map, 1);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); WIND.on = false; WIND.k = 0; }); return WIND.gl = gl; }
// right after the landscape picture is on the screen
function drawWind(g, W, H, now) {
  WIND.k = 0; const C = ui.cache; if (!WIND.on || !C || !C.wind || C.cz !== cam.z || cam.z < 38) return; if (WIND.still === undefined) WIND.still = matchMedia('(prefers-reduced-motion: reduce)').matches; if (WIND.still) return;
  const dt = now - (WIND.prev || now); WIND.prev = now; if (dt > 0 && dt < 400) { WIND.slow = WIND.slow * .97 + dt * .03; if (++WIND.n > 120 && WIND.slow > 42) { WIND.on = false; return; } } // too much for this device
  const gl = windGL(); if (!gl || gl.isContextLost()) { WIND.on = false; return; } const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr), cv = gl.canvas, U = WIND.u; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  if (WIND.C !== C) { gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, C.cv); gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, C.wind); WIND.C = C; }
  WIND.f = (WIND.f == null ? windNow() : WIND.f) + (windNow() - (WIND.f || 0)) * .01; WIND.k = WIND.f; WIND.t = now / 1000 % 5000;
  gl.uniform2f(U.size, W, H); gl.uniform2f(U.off, cam.x - C.cx, cam.y - C.cy); gl.uniform2f(U.full, C.W * CACHE_M, C.H * CACHE_M); gl.uniform2f(U.cam, cam.x, cam.y); gl.uniform1f(U.z, cam.z); gl.uniform1f(U.k, WIND.k); gl.uniform1f(U.t, WIND.t); gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(cv, 0, 0, W, H); }
