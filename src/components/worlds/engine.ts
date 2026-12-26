import type { Plan, Shape, World } from './data';
import { asset } from './data';

export interface Light { fill: number; faded: boolean; isNew: boolean }
const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
/**
 * Blends two photographs of the same place, one with nothing learned and one with everything learned.
 * The map says which surah each pixel belongs to. Everything in between, such as walls and water, takes
 * its share of light from the surahs near it.
 */
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v; out vec4 o;
uniform sampler2D night, lit, ids, spill, state;
uniform vec2 scale, centre, plate; uniform float time, rise, motion, glow, gain; uniform vec3 pick; uniform vec2 pickR; uniform vec4 fresh[3]; uniform vec3 ink;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// x: how much of the learned picture shows here, y: 1 on a surah, z: 1 on water
vec3 at(ivec2 q, vec2 uv){
  q = clamp(q, ivec2(0), textureSize(ids, 0) - 1);
  int n = int(texelFetch(ids, q, 0).r * 255. + .5);
  if (n < 1 || n > 114) return vec3(-1., 0., n == 200 ? 1. : 0.);
  vec4 a = texelFetch(state, ivec2(n, 0), 0), b = texelFetch(state, ivec2(n, 1), 0);
  float m = a.x;
  if (rise > .5 && m > 0. && m < 1.) { float h = (b.y + b.w - uv.y) / max(2. * b.w, 1e-4); m = 1. - smoothstep(m - .02, m + .02, h); }
  m *= a.y;
  float flicker = 1. + motion * (1. - rise) * .035 * sin(time * (1.1 + a.w) + a.w * 40.) * sin(time * .63 + a.w * 17.);
  return vec3(m * flicker, 1., 0.);
}
void main(){
  vec2 uv = centre + (vec2(v.x, 1. - v.y) - .5) * scale, outside = max(abs(uv - .5) - .5, 0.);
  uv = 1. - abs(1. - mod(uv, 2.));
  vec2 g = uv * plate - .5, f = fract(g); ivec2 q = ivec2(floor(g));
  vec3 s = at(q, uv);
  if (s.z > .5 && motion > .5) {
    float d = uv.y; uv.x += .0011 * sin(d * 210. - time * 1.1 + sin(uv.x * 40. + time * .4)); uv.y += .0007 * sin(d * 340. - time * 1.5);
    g = uv * plate - .5; f = fract(g); q = ivec2(floor(g));
  }
  float around = texture(spill, uv).r;
  vec3 c0 = at(q, uv), c1 = at(q + ivec2(1, 0), uv), c2 = at(q + ivec2(0, 1), uv), c3 = at(q + ivec2(1, 1), uv);
  float m = mix(mix(c0.y > .5 ? c0.x : around, c1.y > .5 ? c1.x : around, f.x), mix(c2.y > .5 ? c2.x : around, c3.y > .5 ? c3.x : around, f.x), f.y);
  vec3 col = mix(lin(texture(night, uv).rgb), lin(texture(lit, uv).rgb), clamp(m * gain, 0., 1.6));
  // Light spreading in the air around lit glass, taken from a blurred copy of the learned picture.
  if (glow > 0.) for (int i = 0; i < 2; i++) { float l = i == 0 ? 3.6 : 5.4; col += glow * (i == 0 ? .6 : 1.) * around * max(lin(textureLod(lit, uv, l).rgb) - lin(textureLod(night, uv, l).rgb), 0.) * vec3(1., .86, .66); }
  float asp = plate.x / plate.y;
  for (int i = 0; i < 3; i++) { if (fresh[i].z <= 0.) continue; vec2 d = (uv - fresh[i].xy) * vec2(asp, 1.); float r = fresh[i].w; col += vec3(1., .74, .42) * fresh[i].z * (.55 * exp(-dot(d, d) / (r * r * 2.2)) + .10 * exp(-dot(d, d) / (r * r * 26.))); }
  if (pick.z > 0.) { vec2 d = abs(uv - pick.xy) / max(pickR, 1e-4); float k = smoothstep(2.4, .9, max(d.x, d.y)); col *= mix(1., mix(.46, 1.10, k), pick.z); }
  if (motion > .5) for (int i = 0; i < 2; i++) {
    float sz = i == 0 ? 9. : 15.; vec2 w = v * vec2(scale.x / scale.y * asp, 1.) * sz + vec2(time * .05, -time * .07) * float(i + 1); vec2 c = floor(w), r = vec2(hash(c), hash(c + 7.)); float d = length(fract(w) - .2 - .6 * r);
    col += vec3(1., .85, .62) * .075 * step(.70, hash(c + 3.)) * smoothstep(.085, .0, d) * (.5 + .5 * sin(time * .7 + r.x * 30.));
  }
  col = mix(col, lin(ink), smoothstep(0., .07, max(outside.x, outside.y)));
  vec2 e = v - .5; col *= 1. - .20 * smoothstep(.40, .80, length(e));
  o = vec4(pow(max(col, 0.), vec3(1. / 2.2)), 1.);
}`;
const LW = 48, LH = 80, wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function picture(url: string) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`);
  // The map holds surah numbers, so nothing may adjust its values on the way in.
  return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}
export class Engine {
  private gl: WebGL2RenderingContext; private prog!: WebGLProgram; private loc = new Map<string, WebGLUniformLocation | null>();
  private plan!: Plan; private map!: Uint8Array; private weight!: Float32Array; private stateTex!: WebGLTexture; private spillTex!: WebGLTexture;
  private state = new Float32Array(115 * 2 * 4); private spill = new Uint8Array(LW * LH); private lights: Light[] = []; private raf = 0; private start = 0; private last = 0; private dead = false; private ready = false;
  private cam = { x: 0.5, y: 0.5, z: 1 }; private aim = { x: 0.5, y: 0.5, z: 1 }; private hold = { n: 0, k: 0 }; private moving = true;
  // Without a graphics chip the processor draws every dot, which can leave no time for taps. Such devices get lighter pictures, further apart, and rest when nothing changes.
  private perDot = 0; private lean = false; private gap = 28; private late = 0; private sharp = false; private timer = 0;
  constructor(private canvas: HTMLCanvasElement, private world: World, private shape: Shape, private still: boolean, private onLost: () => void, private cover = false) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) throw new Error('no webgl2'); this.gl = gl;
    canvas.addEventListener('webglcontextlost', this.lost);
  }
  private lost = (e: Event) => { e.preventDefault(); if (!this.dead) this.onLost(); };
  async load(lights: Light[]) {
    const { gl, world, shape } = this, [night, lit, ids, plan] = await Promise.all([picture(asset(world.id, shape, 'night')), picture(asset(world.id, shape, 'lit')), picture(asset(world.id, shape, 'id')), fetch(asset(world.id, shape, 'plan')).then((r) => r.json() as Promise<Plan>)]);
    if (this.dead) return; this.plan = plan;
    const cv = new OffscreenCanvas(ids.width, ids.height), cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(ids, 0, 0); const px = cx.getImageData(0, 0, ids.width, ids.height).data; this.map = new Uint8Array(ids.width * ids.height); for (let i = 0; i < this.map.length; i++) this.map[i] = px[i * 4]!;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
    this.prog = gl.createProgram()!; gl.attachShader(this.prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(this.prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(this.prog); gl.useProgram(this.prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(this.prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const tex = (unit: number, name: string, filter: number, set: () => void) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); set(); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.uniform1i(this.u(name), unit); return t; };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const photo = (b: ImageBitmap) => () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); b.close(); };
    tex(0, 'night', gl.LINEAR_MIPMAP_LINEAR, photo(night)); tex(1, 'lit', gl.LINEAR_MIPMAP_LINEAR, photo(lit));
    tex(2, 'ids', gl.NEAREST, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, ids.width, ids.height, 0, gl.RED, gl.UNSIGNED_BYTE, this.map));
    this.spillTex = tex(3, 'spill', gl.LINEAR, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, LW, LH, 0, gl.RED, gl.UNSIGNED_BYTE, this.spill));
    this.stateTex = tex(4, 'state', gl.NEAREST, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 115, 2, 0, gl.RGBA, gl.FLOAT, this.state));
    gl.uniform2f(this.u('plate'), ids.width, ids.height); gl.uniform1f(this.u('rise'), world.rise ? 1 : 0); gl.uniform1f(this.u('glow'), world.glow); gl.uniform1f(this.u('gain'), world.gain); gl.uniform1f(this.u('motion'), this.still ? 0 : 1);
    const ink = [1, 3, 5].map((i) => parseInt(world.ink.slice(i, i + 2), 16) / 255); gl.uniform3f(this.u('ink'), ink[0]!, ink[1]!, ink[2]!);
    this.weights(); this.measure(); this.lights = lights; this.ready = true; this.start = performance.now(); await wait(0); this.canvas.dataset.ready = 'true'; Object.assign(this.canvas, { hit: (x: number, y: number) => this.hit(x, y) }); document.addEventListener('visibilitychange', this.wake); this.wake();
  }
  private dots() { const dpr = Math.min(devicePixelRatio || 1, 2.5); return this.canvas.clientWidth * this.canvas.clientHeight * dpr * dpr; }
  /** Times a small test picture before the first real one, to learn what this device can manage. */
  private measure() {
    const { gl, canvas } = this, out = new Uint8Array(4); let size = 320;
    const time = (n: number) => { const a = performance.now(); gl.viewport(0, 0, n, n); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out); return performance.now() - a; };
    // The quickest of three, so one hiccup does not make a good phone look slow. Quick devices get a bigger picture, which is easier to time.
    const best = (n: number) => Math.min(time(n), time(n), time(n));
    canvas.width = canvas.height = 960; gl.uniform2f(this.u('scale'), 1, 1); gl.uniform2f(this.u('centre'), 0.5, 0.5);
    time(size); const waiting = best(4); let took = time(size); if (took < 8) took = best((size = 960)); this.perDot = Math.max(0, took - waiting) / size ** 2; if (this.perDot * this.dots() > 24) this.ease();
  }
  private ease() { this.lean = true; this.gap = Math.min(400, Math.max(28, 3 * this.perDot * this.dots() * this.detail(14) ** 2)); this.gl.uniform1f(this.u('motion'), 0); }
  /** How finely to draw so one picture takes about this many milliseconds. */
  private detail(ms: number) { return this.lean ? Math.min(1, Math.max(0.6 / Math.min(devicePixelRatio || 1, 2.5), Math.sqrt(ms / Math.max(0.001, this.perDot * this.dots())))) : 1; }
  private next() { if (this.lean) this.timer = window.setTimeout(() => { this.raf = requestAnimationFrame(this.frame); }, this.gap); else this.raf = requestAnimationFrame(this.frame); }
  private u(n: string) { if (!this.loc.has(n)) this.loc.set(n, this.gl.getUniformLocation(this.prog, n)); return this.loc.get(n)!; }
  /** How much each surah lights each spot on the walls and the water. */
  private weights() {
    const { spots, mirror, width, height } = this.plan, asp = width / height, s2 = 2 * this.world.spread ** 2, w = (this.weight = new Float32Array(LW * LH * 115));
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
      const i = (y * LW + x) * 115, px = (x + 0.5) / LW, py = (y + 0.5) / LH; let sum = 1e-6;
      for (let n = 1; n <= 114; n++) { const s = spots[n]!, m = mirror?.[n]; let g = Math.exp(-(((px - s[0]) * asp) ** 2 + (py - s[1]) ** 2) / s2) + 2e-4; if (m) g += Math.exp(-(((px - m[0]) * asp) ** 2 + (py - m[1]) ** 2) / (s2 * 0.12)); w[i + n] = g; sum += g; }
      for (let n = 1; n <= 114; n++) w[i + n]! /= sum;
    }
  }
  set(lights: Light[]) { this.lights = lights; this.moving = true; this.wake(); }
  focus(n: number | null) {
    if (!this.ready) { this.hold.n = n ?? 0; return; }
    if (n) { const s = this.plan.spots[n]!, big = Math.max(s[2] * this.plan.width / this.plan.height, s[3]); this.hold.n = n; const z = Math.min(2.6, Math.max(1.35, 0.2 / big)); this.aim = { x: s[0], y: s[1] + 0.1 / z, z }; /* a little above the middle, clear of the card */ } else this.aim = { x: 0.5, y: 0.5, z: 1 };
    this.picked = !!n; this.wake();
  }
  private picked = false;
  /** Which surah is under a point on the screen, allowing for small fingers. */
  hit(cx: number, cy: number): number | null {
    if (!this.ready) return null; const r = this.canvas.getBoundingClientRect(), { sx, sy } = this.view(), x = this.cam.x + ((cx - r.left) / r.width - 0.5) * sx, y = this.cam.y + ((cy - r.top) / r.height - 0.5) * sy, { width: W, height: H } = this.plan;
    const mw = this.gl ? this.mapW : W, mh = this.map.length / mw, direct = this.map[Math.round(y * mh) * mw + Math.round(x * mw)]; if (direct && direct <= 114) return direct;
    let best: number | null = null, near = (26 / r.height) * sy; for (let n = 1; n <= 114; n++) { const s = this.plan.spots[n]!, dx = Math.max(0, Math.abs(x - s[0]) - s[2]) * (W / H), dy = Math.max(0, Math.abs(y - s[1]) - s[3]), d = Math.hypot(dx, dy); if (d < near) { near = d; best = n; } } return best;
  }
  private get mapW() { return this.plan.width; }
  /** Fill the screen, but never crop a surah: past that point the edges fall into shadow. As a backdrop it always fills. */
  private view() {
    const { width: W, height: H } = this.plan, screen = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight), plate = W / H, safeX = this.shape === 'tall' ? 0.92 : 0.9, safeY = 0.88;
    let sx = 1, sy = 1; if (screen < plate) sx = screen / plate; else sy = plate / screen; const grow = this.cover ? 1 : Math.max(1, safeX / sx, safeY / sy); return { sx: (sx * grow) / this.cam.z, sy: (sy * grow) / this.cam.z };
  }
  private wake = () => { this.sharp = false; if (!this.raf && !this.timer && !this.dead && this.ready && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } };
  private frame = (now: number) => {
    this.raf = this.timer = 0; if (this.dead) return; const { gl, plan } = this, passed = now - this.last, dt = Math.min(this.lean ? 0.25 : 0.05, passed / 1000), t = (now - this.start) / 1000;
    // Thirty pictures a second is plenty for lamplight, and kinder to a phone battery.
    if (dt < 0.028 && !this.still) { this.raf = requestAnimationFrame(this.frame); return; } this.last = now;
    // If pictures keep arriving late, the device is busier than the test picture suggested.
    this.late = passed > this.gap * 2 + 40 ? this.late + 1 : 0; if (this.late > 5 && !this.still) { this.late = 0; if (this.lean) this.gap = Math.min(400, this.gap * 1.5); else { this.perDot = Math.max(this.perDot, passed / 2 / this.dots()); this.ease(); } }
    const k = this.still ? 1 : 1 - Math.exp(-dt * 4.2), c = this.cam, g = this.aim; c.x += (g.x - c.x) * k; c.y += (g.y - c.y) * k; c.z += (g.z - c.z) * k; this.hold.k += ((this.picked ? 1 : 0) - this.hold.k) * k;
    const dpr = Math.min(devicePixelRatio || 1, 2.5) * this.detail(this.sharp ? 120 : 14), w = Math.round(this.canvas.clientWidth * dpr), h = Math.round(this.canvas.clientHeight * dpr); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } gl.viewport(0, 0, w, h);
    // Learned surahs light one after another when the page opens, and the newest come last.
    const settle = this.still ? 99 : t, news = this.lights.flatMap((l, n) => (l?.isNew ? [n] : [])), ease = this.still ? 1 : 1 - Math.exp(-dt * 5);
    if (this.moving || settle < 3.4 + news.length * 1.1) {
      let i = 0; this.moving = false; for (let n = 1; n <= 114; n++) { const l = this.lights[n]!, s = plan.spots[n]!, nth = news.indexOf(n), at = nth >= 0 ? 2 + nth * 1.1 : 0.25 + Math.min(1.3, i * 0.045), open = settle >= at; if (l.fill > 0 && nth < 0) i++;
        const o = n * 4, floor = l.fill > 0 && l.fill < 1 && !this.world.rise ? 0.14 + l.fill * 0.6 : l.fill, goal = open ? floor : 0, gap = goal - this.state[o]!; if (Math.abs(gap) > 0.003) { this.state[o] = this.state[o]! + gap * ease; this.moving = true; } else this.state[o] = goal; this.state[o + 1] = l.faded ? 0.42 : 1; this.state[o + 3] = (n * 0.618) % 1; this.state.set(s, 115 * 4 + o); }
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.stateTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 115, 2, gl.RGBA, gl.FLOAT, this.state);
      for (let p = 0; p < LW * LH; p++) { let sum = 0; const o = p * 115; for (let n = 1; n <= 114; n++) sum += this.weight[o + n]! * this.state[n * 4]! * this.state[n * 4 + 1]!; this.spill[p] = Math.min(255, sum * 255); }
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.spillTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LW, LH, gl.RED, gl.UNSIGNED_BYTE, this.spill); 
    }
    const { sx, sy } = this.view(), sway = this.still || this.lean ? 0 : 1 / c.z; gl.uniform2f(this.u('scale'), sx, sy); gl.uniform2f(this.u('centre'), c.x + sway * 0.004 * Math.sin(t * 0.21), c.y + sway * 0.003 * Math.sin(t * 0.17)); gl.uniform1f(this.u('time'), t % 3600);
    const s = this.hold.n ? plan.spots[this.hold.n]! : [0.5, 0.5, 0.1, 0.1]; gl.uniform3f(this.u('pick'), s[0]!, s[1]!, this.hold.n ? this.hold.k : 0); gl.uniform2f(this.u('pickR'), s[2]!, s[3]!);
    const glow = new Float32Array(12); news.slice(0, 3).forEach((n, i) => { const x = (settle - 2 - i * 1.1) / 2.6, q = plan.spots[n]!; glow.set([q[0], q[1], x > 0 && x < 1 ? Math.sin(Math.PI * Math.sqrt(x)) : 0, Math.max(q[2] * (plan.width / plan.height), 0.02)], i * 4); }); gl.uniform4fv(this.u('fresh'), glow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.still) return;
    const busy = this.moving || settle < 3.4 + news.length * 1.1 + (news.length ? 2.6 : 0) || Math.abs(g.x - c.x) + Math.abs(g.y - c.y) + Math.abs(g.z - c.z) > 0.002 || Math.abs((this.picked ? 1 : 0) - this.hold.k) > 0.01;
    if (!this.lean || busy) this.next(); else if (!this.sharp) { this.sharp = true; this.next(); } // One last, sharper picture, then rest.
  };
  redraw() { this.wake(); }
  stop() { this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.timer); document.removeEventListener('visibilitychange', this.wake); this.canvas.removeEventListener('webglcontextlost', this.lost); this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
