import Lenis from "lenis";
import { startCursor } from "./cursor";
import { Field, type Frame, type RGB, type Vec4 } from "./field";
import type { ShapeName } from "./shaders";

const NICKEL: RGB = [0.87, 0.885, 0.905];
const MAPLE: RGB = [0.945, 0.62, 0.27];
const ROSEWOOD: RGB = [0.165, 0.071, 0.063];
const SUNBURST: RGB = [0.52, 0.1, 0.07];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Slow to start and slow to land. */
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

interface Scene {
  el: HTMLElement;
  shape: ShapeName;
  /** Scroll range over which the shape stands still. */
  start: number;
  end: number;
  place: Vec4;
  strings: number[];
  shot: HTMLElement | null;
  shotImg: HTMLElement | null;
  tex: number;
  /** A scene that gives way in place, and whether it does so sideways. */
  pinned: boolean;
  across: boolean;
}

/** Stretches one letter of a line and squeezes the rest, so the line keeps its length. */
class Elastic {
  private letters: HTMLElement[];
  private pull: Float32Array;
  private speed: Float32Array;
  private centres: number[] = [];
  private busy = false;
  private base: number[] = [];
  constructor(private el: HTMLElement) {
    this.letters = [...el.querySelectorAll<HTMLElement>(".l")];
    this.pull = new Float32Array(this.letters.length);
    this.speed = new Float32Array(this.letters.length);
  }
  measure() {
    this.base = this.letters.map((l) => parseFloat(getComputedStyle(l).getPropertyValue("--wdth")) || 100);
    this.centres = this.letters.map((l) => {
      const r = l.getBoundingClientRect();
      return r.left + r.width / 2;
    });
  }
  touch(x: number, y: number, force: number) {
    const r = this.el.getBoundingClientRect();
    if (y < r.top - 30 || y > r.bottom + 30) return;
    if (!this.busy) this.measure();
    const reach = Math.max(40, r.width / 11);
    this.letters.forEach((l, i) => {
      // On narrow screens the words stack, so ignore letters on other lines.
      if (l.offsetHeight < r.height * 0.6) {
        const b = l.getBoundingClientRect();
        if (y < b.top - 10 || y > b.bottom + 10) return;
      }
      this.speed[i] += force * Math.exp(-(((this.centres[i] - x) / reach) ** 2));
    });
    this.busy = true;
  }
  step(dt: number) {
    if (!this.busy) return;
    const n = this.pull.length;
    let energy = 0;
    let mean = 0;
    for (let i = 0; i < n; i++) {
      const left = this.pull[i - 1] ?? 0;
      const right = this.pull[i + 1] ?? 0;
      const f = -90 * this.pull[i] + 60 * (left + right - 2 * this.pull[i]) - 3.6 * this.speed[i];
      this.speed[i] += f * dt;
    }
    for (let i = 0; i < n; i++) {
      this.pull[i] = clamp(this.pull[i] + this.speed[i] * dt, -1, 1);
      energy += Math.abs(this.pull[i]) + Math.abs(this.speed[i]) * 0.05;
      mean += this.pull[i] / n;
    }
    this.busy = energy > 0.03;
    this.letters.forEach((l, i) => {
      l.style.fontVariationSettings = this.busy ? `"wdth" ${clamp(this.base[i] + (this.pull[i] - mean) * 48, 50, 150).toFixed(1)}` : "";
    });
  }
}

export function startStage(host: HTMLElement): () => void {
  // Each run owns its canvas, so tearing one down can never take another's context with it.
  const canvas = document.createElement("canvas");
  host.appendChild(canvas);
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(pointer: coarse)").matches;
  const off = new AbortController();
  const on = { signal: off.signal } as const;

  let field: Field | null = null;
  let scenes: Scene[] = [];
  let vw = 1;
  let vh = 1;
  let raf = 0;
  let last = 0;
  let intro = 0;
  let dead = false;

  // Scenes stay put and change in place. Without motion, the page just scrolls.
  const turning = !still;
  if (turning) {
    root.classList.add("turns");
    // The layout just changed under a link that had already jumped.
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
  const cursor = startCursor(still);
  // How much scrolling one scene takes to turn into the next, in screens.
  const turn = parseFloat(getComputedStyle(root).getPropertyValue("--turn")) / 100 || 0.9;

  const $ = <T extends HTMLElement>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
  const bands = $("[data-band]");
  const sheet = $("[data-sheet]")[0];
  const tab = $("[data-tab]")[0];
  const trackEl = $("[data-track]")[0];
  const playheadEl = $("[data-playhead]")[0];
  const verseScene = $("[data-lines]")[0];
  const lines = $(".line", verseScene).map((el) => ({ el, at: Number(el.dataset.at) }));
  const elastics = $("[data-elastic]").map((el) => new Elastic(el));
  const notes = $("[data-note]", trackEl).map((el) => ({
    el,
    label: el.querySelector("b")!,
    id: el.dataset.note!,
    lane: Number(el.dataset.lane),
    from: Number(el.dataset.from),
    to: Number(el.dataset.to),
    fret: Number(el.dataset.fret),
    width: 0,
    labelWidth: 0,
  }));
  const rising = [...$(".kit .row"), ...$(".certs li"), ...$(".sheet h2")];
  // Headings that give under the weight of the scroll.
  const leaners = $("[data-lean]");
  let lean = 0;
  let leaned = "0.00";
  const reads = new Map($("[data-read]").map((el) => [el.dataset.read!, el]));
  const trackEnd = Number(tab.dataset.end);

  const pointer = { x: -1, y: -1, look: [0, 0] as [number, number], lookTo: [0, 0] as [number, number] };

  // Heavy on purpose: a push takes a while to get going and to come to rest.
  // Links travel a little quicker, so the menu does not feel stuck. Touch screens
  // get none of it: its touch listeners make the phone wait on the page before
  // it can scroll.
  const lenis = still || touch
    ? null
    : new Lenis({ autoRaf: false, anchors: { lerp: 0.085 }, lerp: 0.055, wheelMultiplier: 0.75 });

  /* ---------- Layout ---------- */

  let unit = 40;
  let playX = 0;

  function measure() {
    vw = canvas.clientWidth;
    vh = canvas.clientHeight;
    field?.resize(vw, vh);
    const y0 = window.scrollY;
    const inner = window.innerHeight;
    const all = $("[data-scene]");
    // Read every position with the scenes at rest.
    for (const el of all) {
      for (const v of ["--x", "--d", "--in", "--out"]) el.style.removeProperty(v);
      delete el.dataset.state;
    }
    const steps = all.filter((el) => el.matches(".scene:not(.contact)"));
    scenes = all.map((el) => {
      const r = el.getBoundingClientRect();
      const pin = el.querySelector<HTMLElement>(".pin");
      const pr = pin?.getBoundingClientRect();
      const aspect = vw / vh;
      // Positions are read as they will be once the section is pinned to the top.
      const rel = (e: Element) => {
        const b = e.getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top - (pr?.top ?? 0) + b.height / 2, h: b.height };
      };
      const spot = el.querySelector("[data-spot]");
      let place: Vec4 = [0, 0, 1, 0];
      if (spot) {
        const s = rel(spot);
        place = [((s.x / vw) * 2 - 1) * aspect, 1 - (s.y / vh) * 2, s.h / vh, 0];
      }
      const top = r.top + y0;
      const k = turning ? steps.indexOf(el) : -1;
      const screen = k >= 0 && pr ? pr.height : inner;
      let start = top + (k > 0 ? turn * screen : 0);
      let end = top + r.height - screen - (k >= 0 && k < steps.length - 1 ? turn * screen : 0);
      // The last scene waits under the sheet until the sheet has lifted off it.
      if (turning && el.matches(".contact")) start = top + (pr?.height ?? inner);
      else if (end < start) start = end = (start + end) / 2;
      end += Number(el.dataset.out ?? 0) * inner;
      const shot = el.querySelector<HTMLElement>("[data-shot]");
      return {
        el, shape: el.dataset.scene as ShapeName, start, end, place, shot,
        shotImg: shot?.querySelector("img") ?? null,
        strings: $("[data-string]", el).map((s) => rel(s).y),
        tex: Number(el.dataset.tex ?? 0),
        pinned: el.matches(".scene"),
        across: el.matches(".project"),
      };
    });
    scenes[0].start = -Infinity;
    scenes[scenes.length - 1].end = Infinity;

    const lanes = scenes.find((s) => s.el === tab)!.strings;
    bands.forEach((b, i) => {
      const top = i === 0 ? 0 : (lanes[i - 1] + lanes[i]) / 2;
      const bottom = i === 3 ? vh : (lanes[i] + lanes[i + 1]) / 2;
      b.style.top = `${top}px`;
      b.style.height = `${bottom - top + 1}px`;
      b.style.transformOrigin = `50% ${lanes[i] - top}px`;
    });

    const probe = document.createElement("i");
    probe.style.cssText = "position:absolute;visibility:hidden;width:calc(var(--u) * 10)";
    trackEl.appendChild(probe);
    unit = probe.getBoundingClientRect().width / 10;
    probe.remove();
    playX = playheadEl.offsetLeft;
    for (const n of notes) {
      n.width = (n.to - n.from) * unit;
      n.labelWidth = n.label.offsetWidth;
    }
    elastics.forEach((e) => e.measure());
    dirty = true;
  }

  const rectOf = (s: Scene): Vec4 => {
    if (!s.shot) return [0, 0, 0.5, 0.3];
    const r = s.shot.getBoundingClientRect();
    const a = vw / vh;
    return [(((r.left + r.width / 2) / vw) * 2 - 1) * a, 1 - ((r.top + r.height / 2) / vh) * 2, (r.width / vw) * a, r.height / vh];
  };
  const stringsOf = (s: Scene): Vec4 => (s.strings.length === 4 ? (s.strings.map((y) => 1 - (y / vh) * 2) as Vec4) : [0.45, 0.15, -0.15, -0.45]);

  /* ---------- Strings ---------- */

  let liveStrings: number[] | null = null; // pixel rows of the strings on screen, if any
  const energy = [0, 0, 0, 0];

  function pluck(i: number, x: number, amp: number) {
    if (still) return;
    field?.pluck(i, x, 0.035 + 0.075 * amp);
    energy[i] = Math.max(energy[i], amp);
  }

  addEventListener("pointermove", (e) => {
    const { clientX: x, clientY: y } = e;
    if (pointer.x >= 0) {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      if (liveStrings) {
        liveStrings.forEach((sy, i) => {
          if ((pointer.y - sy) * (y - sy) < 0) {
            pluck(i, clamp(x / vw), clamp(Math.abs(dy) / 70, 0.25, 1));
            cursor?.strum();
          }
        });
      } else if (!still) {
        field?.stir(x / vw, y / vh, (dx / vw) * 1.5, (dy / vh) * 1.5);
      }
      // A finger on the name is usually just scrolling past it.
      if (!still && e.pointerType !== "touch") for (const el of elastics) el.touch(x, y, clamp(Math.hypot(dx, dy) / 24, 0, 1) * 2.6);
    }
    pointer.x = x;
    pointer.y = y;
    pointer.lookTo = [(x / vw) * 2 - 1, (y / vh) * 2 - 1];
  }, { ...on, passive: true });

  addEventListener("pointerdown", (e) => {
    if (!liveStrings || (e.target as HTMLElement).closest("a, button")) return;
    let best = -1;
    let d = 34;
    liveStrings.forEach((sy, i) => {
      if (Math.abs(e.clientY - sy) < d) {
        d = Math.abs(e.clientY - sy);
        best = i;
      }
    });
    if (best >= 0) {
      pluck(best, clamp(e.clientX / vw), 0.8);
      cursor?.strum();
    }
  }, { ...on, passive: true });

  document.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = -1;
    pointer.lookTo = [0, 0];
  }, on);

  // Tabbing to a link in another scene turns to that scene.
  addEventListener("focusin", (e) => {
    const el = e.target as HTMLElement;
    if (!turning || !el.matches(":focus-visible")) return;
    const s = scenes.find((s) => s.pinned && s.el.contains(el));
    const y = window.scrollY;
    if (!s || (y >= s.start && y <= s.end)) return;
    const to = Math.max(0, s.start);
    if (lenis) lenis.scrollTo(to, { immediate: true });
    else window.scrollTo({ top: to, behavior: "instant" });
  }, on);

  // A screenshot tips toward the mouse, like a card held in the hand.
  if (!still) {
    for (const shot of $("[data-shot]")) {
      shot.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const r = shot.getBoundingClientRect();
        shot.style.setProperty("--tilt-x", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        shot.style.setProperty("--tilt-y", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      }, on);
      shot.addEventListener("pointerleave", () => {
        shot.style.removeProperty("--tilt-x");
        shot.style.removeProperty("--tilt-y");
      }, on);
    }
  }

  /* ---------- Tab ---------- */

  let head = -1;
  let reading = "";

  function moveTab(q: number, live: boolean) {
    const p = q * (trackEnd - 0.6) + 0.3;
    if (p === head) return;
    trackEl.style.transform = `translate3d(${(playX - p * unit).toFixed(2)}px,0,0)`;
    let current = "";
    for (const n of notes) {
      const sounding = n.from <= p && p < n.to;
      if (n.from <= p) current = n.id;
      n.el.classList.toggle("ringing", sounding);
      n.label.style.transform = `translate3d(${clamp((p - n.from) * unit + 14, 0, Math.max(0, n.width - n.labelWidth - 22)).toFixed(1)}px,0,0)`;
      if (live && head >= 0 && (head - n.from) * (p - n.from) <= 0 && head !== p) pluck(n.lane, clamp(playX / vw), 0.8);
    }
    head = p;
    if (!current) current = notes[0].id;
    if (current !== reading) {
      reads.get(reading)?.classList.remove("now");
      reads.get(current)?.classList.add("now");
      reading = current;
    }
  }

  /* ---------- Frame ---------- */

  let dirty = true;
  let seen = 0;
  let spent = 0;
  let before = 0;
  let settled = false;
  let undo: (() => void) | null = null;
  const idle: Vec4 = [0, 0, 0, 0];

  function frame(ms: number) {
    raf = requestAnimationFrame(frame);
    tick(ms);
  }

  function tick(ms: number) {
    lenis?.raf(ms);
    const now = ms / 1000;
    const dt = Math.min(0.05, Math.max(0.001, now - last));
    const gap = now - last;
    last = now;

    if (lenis) {
      lean += (clamp(lenis.velocity / 38, -1, 1) - lean) * Math.min(1, dt * 9);
      const s = (Math.round(lean * 100) / 100 || 0).toFixed(2);
      if (s !== leaned) {
        leaned = s;
        for (const el of leaners) el.style.setProperty("--vel", s);
      }
    }

    const y = window.scrollY;
    let i = 0;
    while (i < scenes.length - 1 && y >= scenes[i + 1].start) i++;
    const A = scenes[i];
    let B = A;
    let t = 0;
    if (y > A.end && i < scenes.length - 1) {
      B = scenes[i + 1];
      t = clamp((y - A.end) / Math.max(1, B.start - A.end));
    }

    // How present each scene's words are, and how far it is through arriving or leaving.
    const tabScene = scenes.find((s) => s.el === tab)!;
    const across = turning && A !== B && (A.across || B.across);
    // How much of the leaving scene's words are gone. Moving words stay longer.
    const faded = turning ? ramp(0.25, 0.55, t) : ramp(0, 0.38, t);
    for (const s of scenes) {
      const leaving = s === A && A !== B;
      const entering = s === B && A !== B;
      const curtain = turning && entering && s.el.matches(".contact");
      // The tab waits for the maple behind it, so its ink never slides in over the dark.
      const slides = across && (leaving || entering) && s !== tabScene;
      let v = s === A ? 1 : 0;
      if (curtain) v = 1;
      else if (slides) v = leaving && B === tabScene ? 1 - ramp(0.2, 0.55, t) : 1;
      else if (leaving) v = 1 - faded;
      else if (entering) v = turning && s !== tabScene ? ramp(0.45, 0.75, t) : ramp(0.6, 0.97, t);
      let d = 0; // sideways: -1 is one screen to the left, 1 one screen to the right
      let came = 1;
      let went = 0;
      if (across) d = !slides ? 0 : leaving ? -ease(t) : 1 - ease(t);
      else if (turning && entering) came = curtain ? t : ease(clamp((t - 0.4) / 0.6));
      else if (turning && leaving) went = ease(clamp(t / 0.55));
      const state = `${v.toFixed(3)} ${d.toFixed(4)} ${came.toFixed(3)} ${went.toFixed(3)} ${s === A || s === B}`;
      if (s.el.dataset.state !== state) {
        s.el.dataset.state = state;
        s.el.style.setProperty("--v", v.toFixed(3));
        if (turning && s.pinned) {
          s.el.style.setProperty("--x", `${(d * vw).toFixed(1)}px`);
          s.el.style.setProperty("--d", d.toFixed(4));
          s.el.style.setProperty("--in", came.toFixed(3));
          s.el.style.setProperty("--out", went.toFixed(3));
          s.el.classList.toggle("gone", s !== A && s !== B);
          s.el.classList.toggle("away", v < 0.5);
        }
      }
      if (s.shotImg && field) {
        const o = still ? 1 : s === A ? 1 - clamp(t / 0.05) : s === B ? ramp(0.93, 1, t) : 0;
        s.shotImg.style.opacity = o.toFixed(3);
      }
    }

    // The sung line.
    const verse = scenes.find((s) => s.el === verseScene)!;
    const vq = clamp((y - verse.start) / (verse.end - verse.start));
    if (A === verse || B === verse) {
      lines.forEach((l, k) => {
        const gone = A === verse ? 1 - faded : turning ? ramp(0.45, 0.85, t) : 1;
        const o = ramp(l.at - 0.05, l.at + 0.05, still ? 1 : vq + (k === 0 && B !== verse ? 0.06 : 0)) * gone;
        l.el.style.opacity = o.toFixed(3);
        l.el.style.setProperty("--ring", (still ? 0 : Math.max(energy[k], energy[k + 1]) * 0.8).toFixed(3));
      });
    }
    // "You notice when it stops": the strings dim, and light up again for whoever touches them.
    const hush = A === verse || B === verse ? ramp(lines[2].at - 0.05, lines[2].at + 0.02, vq) * (1 - Math.min(1, Math.max(...energy) * 1.6)) : 0;
    for (let k = 0; k < 4; k++) energy[k] *= Math.exp(-dt * 3.2);

    // The tab, and the maple flooding in behind it.
    const inTab = A === tabScene || B === tabScene;
    const flood = B === tabScene && t ? clamp((t - 0.5) / 0.5) : A === tabScene ? 1 : 0;
    bands.forEach((b, k) => {
      const e = clamp((flood * 1.25 - [0.15, 0.05, 0, 0.1][k]) / 1.1);
      b.style.transform = `scaleY(${(e * e * e * (e * (e * 6 - 15) + 10)).toFixed(4)})`;
    });
    const wood = ramp(0.02, 0.3, flood);
    if (inTab) moveTab(clamp((y - tabScene.start) / (tabScene.end - tabScene.start)), A === tabScene);

    const sr = sheet.getBoundingClientRect();
    const covered = sr.top < 40 && sr.bottom > 40;
    root.classList.toggle("on-maple", covered || flood > 0.62);
    root.classList.toggle("on-sheet", covered);

    const aStr = (A === verse || A === tabScene) && t < 0.25 ? A : (B === verse || B === tabScene) && t > 0.9 ? B : null;
    liveStrings = aStr ? aStr.strings : null;
    root.classList.toggle("strings-live", !!aStr);

    // On the sheet, strings and certificates arrive as they scroll up.
    if (turning && !touch && sr.top < vh && sr.bottom > 0) {
      for (const el of rising) el.style.setProperty("--show", ease(clamp((vh - el.getBoundingClientRect().top) / (vh * 0.26))).toFixed(3));
    }

    if (!field) return;
    intro = still ? 1 : Math.min(1, intro + dt / (y > vh * 0.25 ? 0.5 : 2.6));
    const k = 1 - Math.exp(-dt * 4);
    pointer.look[0] += (pointer.lookTo[0] - pointer.look[0]) * k;
    pointer.look[1] += (pointer.lookTo[1] - pointer.look[1]) * k;
    for (const e of elastics) e.step(dt);

    // Nothing is visible behind the maple sheet, so don't draw there.
    if (sr.top <= 0 && sr.bottom >= vh) return;
    if (still && !dirty && y === lastY) return;
    lastY = y;
    dirty = false;

    const f: Frame = {
      a: A.shape, b: B.shape, t, intro,
      placeA: A.place, placeB: B.place,
      rectA: A.shot ? rectOf(A) : idle, rectB: B.shot ? rectOf(B) : idle,
      strA: stringsOf(A), strB: stringsOf(B),
      texA: A.tex, texB: B.tex,
      look: still ? [0, 0] : pointer.look,
      ink: mix(NICKEL, ROSEWOOD, wood), wood: mix(MAPLE, SUNBURST, wood),
      level: 1 - 0.62 * hush,
      solid: A.shape === "image" || B.shape === "image" || wood > 0 ? 1 : 0.62,
      still,
    };
    field.render(dt, f);

    // If the machine can't keep up, trade sharpness and then dots for smoothness.
    // A step that buys nothing means the limit is the screen or the browser: take it back and stop.
    if (intro >= 1 && gap < 0.1 && !settled) {
      spent += gap;
      if (++seen >= 60) {
        const avg = spent / seen;
        if (undo && avg > before * 0.9) {
          undo();
          settled = true;
        } else if (avg > 0.0225 && field.density > 0.41) {
          before = avg;
          undo = field.easeOff(vw, vh);
        } else settled = true;
        seen = spent = 0;
      }
    }
  }
  let lastY = -1;

  /* ---------- Start ---------- */

  measure();
  raf = requestAnimationFrame((ms) => {
    last = ms / 1000;
    frame(ms);
  });
  let lastW = innerWidth;
  addEventListener("resize", () => {
    // Phones resize when the address bar hides; only a change of width moves the layout.
    if (touch && innerWidth === lastW) return;
    lastW = innerWidth;
    measure();
    // Resizing clears the canvas; redraw in the same turn so it never flashes.
    tick(performance.now());
  }, on);
  void document.fonts.ready.then(() => !dead && measure());
  addEventListener("load", measure, on);
  canvas.addEventListener("webglcontextlost", () => {
    root.classList.remove("gl");
    root.classList.add("no-gl");
  }, on);

  const small = Math.min(innerWidth, innerHeight) < 720 || touch;
  // A phone has a fraction of the graphics power, and a screen too small to miss the dots.
  const dots = touch && Math.min(innerWidth, innerHeight) < 600 ? 34000 : small ? 46000 : 92000;
  Field.create(canvas, dots, "/field/bass.webp", touch ? 1.5 : 2)
    .then((f) => {
      if (!f) return root.classList.add("no-gl");
      if (dead) return f.destroy();
      field = f;
      measure();
      root.classList.add("gl");
      for (const s of scenes) if (s.el.dataset.src) void f.loadShot(s.tex, s.el.dataset.src);
    })
    .catch((err) => {
      console.error(err);
      root.classList.add("no-gl");
    });

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    off.abort();
    lenis?.destroy();
    cursor?.destroy();
    field?.destroy();
    canvas.remove();
    root.classList.remove("gl", "no-gl", "turns");
  };
}
