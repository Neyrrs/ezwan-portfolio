import { FRAG, SHAPE, VERT, type ShapeName } from "./shaders";

export type Vec4 = [number, number, number, number];
export type RGB = [number, number, number];

export interface Frame {
  a: ShapeName;
  b: ShapeName;
  t: number;
  intro: number;
  placeA: Vec4;
  placeB: Vec4;
  rectA: Vec4;
  rectB: Vec4;
  strA: Vec4;
  strB: Vec4;
  texA: number;
  texB: number;
  look: [number, number];
  ink: RGB;
  wood: RGB;
  level: number;
  solid: number;
  still: boolean;
}

const WAKE_W = 48;
const WAKE_H = 28;

/** Small deterministic generator, so the picture is identical on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function loadImage(src: string) {
  // Not img.decode(): Chromium holds that back until the page paints, so a tab
  // opened in the background would sit without its dots.
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
  return img;
}

/**
 * Reads a three-plane portrait (density, tint, depth) and places exactly
 * `count` dots with error diffusion, which spaces them the way an engraver would.
 */
async function samplePortrait(src: string, count: number, rand: () => number) {
  const img = await loadImage(src);
  const scale = Math.min(1, Math.sqrt(count / 90000));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round((img.naturalHeight / 3) * scale);
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h * 3;
  const cx = cv.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(img, 0, 0, w, h * 3);
  const px = cx.getImageData(0, 0, w, h * 3).data;
  const n = w * h;
  const dens = new Float32Array(n);
  for (let i = 0; i < n; i++) dens[i] = px[i * 4] < 7 ? 0 : px[i * 4] / 255;

  // Bright areas saturate at one dot per cell, so solve for the gain that lands on `count`.
  let lo = 0.1;
  let hi = 12;
  for (let k = 0; k < 18; k++) {
    const mid = (lo + hi) / 2;
    let s = 0;
    for (let i = 0; i < n; i++) s += Math.min(1, dens[i] * mid);
    if (s < count) lo = mid;
    else hi = mid;
  }
  const gain = (lo + hi) / 2;

  const err = new Float32Array(n + w + 2);
  const pts: number[] = [];
  const aspect = w / h;
  for (let y = 0; y < h; y++) {
    const dir = y % 2 ? -1 : 1;
    for (let q = 0; q < w; q++) {
      const x = dir > 0 ? q : w - 1 - q;
      const i = y * w + x;
      const v = Math.min(1, dens[i] * gain) + err[i];
      const on = v > 0.5;
      const e = on ? v - 1 : v;
      const ahead = x + dir >= 0 && x + dir < w;
      const behind = x - dir >= 0 && x - dir < w;
      if (ahead) err[i + dir] += e * 0.4375;
      if (y + 1 < h) {
        err[i + w] += e * 0.3125;
        if (behind) err[i + w - dir] += e * 0.1875;
        if (ahead) err[i + w + dir] += e * 0.0625;
      }
      if (on && dens[i] > 0) {
        const jx = x + 0.5 + (rand() - 0.5) * 0.75;
        const jy = y + 0.5 + (rand() - 0.5) * 0.75;
        const tone = Math.max(0.02, Math.min(1, dens[i] * 1.15));
        const maple = px[(i + n) * 4] > 110;
        pts.push((jx / w - 0.5) * 2 * aspect, 1 - (jy / h) * 2, px[(i + n * 2) * 4] / 255, maple ? -tone : tone);
      }
    }
  }
  return pts;
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "Shader failed to compile");
  return s;
}

export class Field {
  readonly gl: WebGL2RenderingContext;
  readonly count: number;
  aspect = 1;
  height = 1;
  dpr = 1;
  /** Share of the dots drawn. Lowered by the stage when frames run long. */
  density = 1;
  plucks = [0, 1, 2, 3].map(() => ({ x: 0.5, age: 99, amp: 0 }));

  private prog: WebGLProgram;
  private loc = new Map<string, WebGLUniformLocation | null>();
  private wake = new Float32Array(WAKE_W * WAKE_H * 2);
  private wakeTex: WebGLTexture;
  private textures: WebGLTexture[] = [];
  private blank: WebGLTexture;
  private time = 0;
  private maxDpr = 2;

  static async create(canvas: HTMLCanvasElement, count: number, portrait: string, maxDpr = 2) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) return null;
    const r = rng(7);
    const field = new Field(gl, count, await samplePortrait(portrait, count, rng(11)), r);
    field.maxDpr = maxDpr;
    return field;
  }

  private constructor(gl: WebGL2RenderingContext, count: number, bass: number[], rand: () => number) {
    this.gl = gl;
    this.count = count;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, "aSeed");
    gl.bindAttribLocation(prog, 1, "aBass");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "Program failed to link");
    this.prog = prog;
    gl.useProgram(prog);

    // Shuffled order: any prefix of the buffer is still an even picture.
    const shuffle = (n: number) => {
      const o = new Uint32Array(n);
      for (let i = 0; i < n; i++) o[i] = i;
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const t = o[i];
        o[i] = o[j];
        o[j] = t;
      }
      return o;
    };
    const nb = bass.length / 4;
    const ob = shuffle(nb);
    const buf = new Float32Array(count * 8);
    for (let i = 0; i < count; i++) {
      const b = ob[i % nb];
      const o = i * 8;
      buf[o] = b / nb; // dots were emitted top to bottom, so the index is the height rank
      buf[o + 1] = rand();
      buf[o + 2] = rand();
      buf[o + 3] = rand();
      for (let k = 0; k < 4; k++) {
        buf[o + 4 + k] = bass[b * 4 + k];
      }
    }
    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    for (let k = 0; k < 2; k++) {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16);
    }

    this.wakeTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.wakeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, WAKE_W, WAKE_H, 0, gl.RG, gl.FLOAT, this.wake);
    this.params(gl.LINEAR);
    this.blank = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([120, 100, 90, 255]));
    this.params(gl.LINEAR);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }

  private params(min: number) {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private u(name: string) {
    if (!this.loc.has(name)) this.loc.set(name, this.gl.getUniformLocation(this.prog, name));
    return this.loc.get(name)!;
  }

  async loadShot(index: number, src: string) {
    const img = await loadImage(src);
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.params(gl.LINEAR_MIPMAP_LINEAR);
    this.textures[index] = t;
  }

  resize(w: number, h: number) {
    const c = this.gl.canvas as HTMLCanvasElement;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    c.width = Math.round(w * this.dpr);
    c.height = Math.round(h * this.dpr);
    this.aspect = w / h;
    this.height = h;
    this.gl.viewport(0, 0, c.width, c.height);
  }

  /** One step down in cost: fewer pixels first, then fewer dots. Returns a way back. */
  easeOff(w: number, h: number) {
    const { maxDpr, density } = this;
    if (this.dpr > 1.25) {
      this.maxDpr = this.dpr > 1.5 ? 1.5 : 1.25;
      this.resize(w, h);
    } else this.density = Math.max(0.4, density * 0.8);
    return () => {
      this.maxDpr = maxDpr;
      this.density = density;
      this.resize(w, h);
    };
  }

  pluck(i: number, x: number, amp: number) {
    const p = this.plucks[i];
    p.x = x;
    p.age = 0;
    p.amp = amp;
  }

  /** Pushes dots along the pointer's path. Coordinates are 0..1 from the top left. */
  stir(x: number, y: number, dx: number, dy: number) {
    const gx = x * WAKE_W;
    const gy = (1 - y) * WAKE_H;
    const R = 3.4;
    for (let j = Math.max(0, Math.floor(gy - 8)); j < Math.min(WAKE_H, gy + 8); j++) {
      for (let i = Math.max(0, Math.floor(gx - 8)); i < Math.min(WAKE_W, gx + 8); i++) {
        const d2 = (i + 0.5 - gx) ** 2 + (j + 0.5 - gy) ** 2;
        const f = Math.exp(-d2 / (R * R));
        const o = (j * WAKE_W + i) * 2;
        this.wake[o] = Math.max(-0.22, Math.min(0.22, this.wake[o] + dx * f));
        this.wake[o + 1] = Math.max(-0.22, Math.min(0.22, this.wake[o + 1] - dy * f));
      }
    }
  }

  render(dt: number, f: Frame) {
    const gl = this.gl;
    if (!f.still) this.time += dt;
    const decay = Math.exp(-dt * 2.6);
    for (let i = 0; i < this.wake.length; i++) this.wake[i] *= decay;
    for (const p of this.plucks) p.age += dt;

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.wakeTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WAKE_W, WAKE_H, gl.RG, gl.FLOAT, this.wake);
    gl.uniform1i(this.u("uWake"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[f.texA] ?? this.blank);
    gl.uniform1i(this.u("uTexA"), 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[f.texB] ?? this.blank);
    gl.uniform1i(this.u("uTexB"), 2);

    const n = Math.floor(this.count * this.density);
    gl.uniform1i(this.u("uA"), SHAPE[f.a]);
    gl.uniform1i(this.u("uB"), SHAPE[f.b]);
    gl.uniform1f(this.u("uT"), f.t);
    gl.uniform1f(this.u("uIntro"), f.intro);
    gl.uniform1f(this.u("uTime"), this.time);
    gl.uniform1f(this.u("uAspect"), this.aspect);
    gl.uniform1f(this.u("uDpr"), this.dpr * Math.max(0.82, Math.min(1.35, this.height / 860)));
    gl.uniform1f(this.u("uPx"), (this.height / 2) / Math.max(0.82, Math.min(1.35, this.height / 860)));
    gl.uniform1f(this.u("uCount"), n);
    gl.uniform1f(this.u("uStill"), f.still ? 1 : 0);
    gl.uniform1f(this.u("uLevel"), f.level);
    gl.uniform1f(this.u("uSolid"), f.solid);
    gl.uniform4fv(this.u("uPlaceA"), f.placeA);
    gl.uniform4fv(this.u("uPlaceB"), f.placeB);
    gl.uniform4fv(this.u("uRectA"), f.rectA);
    gl.uniform4fv(this.u("uRectB"), f.rectB);
    gl.uniform4fv(this.u("uStrA"), f.strA);
    gl.uniform4fv(this.u("uStrB"), f.strB);
    gl.uniform4fv(this.u("uPluck[0]"), this.plucks.flatMap((p) => [p.x, p.age, p.amp, 0]));
    gl.uniform2fv(this.u("uLook"), f.look);
    gl.uniform3fv(this.u("uInk"), f.ink);
    gl.uniform3fv(this.u("uWood"), f.wood);
    gl.drawArrays(gl.POINTS, 0, n);
  }

  destroy() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
