/** Shape ids shared by the shader and the stage. */
export const SHAPE = {
  dust: 0,
  bass: 1,
  strings: 2,
  hosts: 3,
  slots: 4,
  layers: 5,
  image: 6,
} as const;

export type ShapeName = keyof typeof SHAPE;

export const VERT = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

in vec4 aSeed;   // x: height rank in the portrait, yzw: random
in vec4 aBass;   // xyz, w: tone, negative when the dot belongs to the maple body

uniform int uA, uB;
uniform float uT, uIntro, uTime, uAspect, uDpr, uPx, uCount, uStill, uLevel, uSolid;
uniform vec4 uPlaceA, uPlaceB;       // x, y, scale, unused
uniform vec4 uRectA, uRectB;         // centre x, centre y, half width, half height
uniform vec4 uStrA, uStrB;           // y of the four strings
uniform vec4 uPluck[4];              // position 0..1, age in seconds, amplitude
uniform vec2 uLook;
uniform sampler2D uWake, uTexA, uTexB;
uniform vec3 uInk, uWood;

out vec4 vCol;

const float PI = 3.14159265;
const float CAM = 3.2;

struct Dot { vec3 p; vec3 c; float a; float s; float wake; };

float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

vec3 flow(vec3 p, float t) {
  return vec3(
    sin(p.y * 2.3 + 1.3 * sin(p.z * 1.7 + t)) + 0.5 * sin(p.y * 5.1 - t * 1.3),
    sin(p.z * 2.1 + 1.7 * sin(p.x * 1.9 - t)) + 0.5 * sin(p.x * 4.3 + t),
    sin(p.x * 2.7 + 1.1 * sin(p.y * 2.3 + t))
  );
}

vec3 dustPos() {
  vec3 p = vec3((aSeed.y * 2.0 - 1.0) * uAspect * 1.35, (aSeed.z * 2.0 - 1.0) * 1.35, aSeed.w * 2.2 - 1.6);
  return p + 0.05 * flow(p * 1.4, uTime * 0.12);
}

Dot dust() { return Dot(dustPos(), uInk, 0.10 + 0.25 * aSeed.w * aSeed.w, 1.5, 0.6); }

Dot portrait(vec4 src, vec4 place) {
  float tone = abs(src.w);
  float maple = src.w < 0.0 ? 1.0 : 0.0;
  // Undo the perspective at rest, so the still picture is the photograph itself
  // and depth only shows when the head turns towards the pointer.
  vec3 p = vec3(src.xy * place.z + place.xy, (src.z - 0.42) * 0.62 * place.z);
  p.xy *= (CAM - p.z) / CAM;
  p.xy -= place.xy;
  p.xz = rot(uLook.x * 0.22 + 0.03 * sin(uTime * 0.35)) * p.xz;
  p.yz = rot(uLook.y * 0.09) * p.yz;
  p += 0.0009 * flow(p * 6.0 + aSeed.yzw, uTime * 0.7);
  p.xy += place.xy;
  vec3 c = mix(uInk, uWood, maple);
  return Dot(p, c, 0.26 + 0.9 * tone, 1.42 * place.z, 1.0);
}

Dot strings(vec4 ys) {
  if (aSeed.w > 0.9) return dust();
  float k = min(floor(aSeed.x * 4.0), 3.0);
  int i = int(k);
  float u = aSeed.y;
  vec4 pl = uPluck[i];
  // Every dot sits at its own moment in the cycle, so together they draw the
  // blur a camera records when a real string is moving.
  float phase = aSeed.z * 2.0 * PI + uTime * 3.0;
  float d = 0.0;
  float pick = clamp(pl.x, 0.06, 0.94);
  for (int m = 1; m <= 6; m++) {
    float n = float(m);
    float a = 2.0 * sin(n * PI * pick) / (n * n * PI * PI * pick * (1.0 - pick));
    d += a * sin(n * PI * u) * cos(n * phase) * exp(-pl.y * (0.75 + 0.42 * n));
  }
  d *= pl.z;
  float gauge = 0.0026 + 0.0017 * k;
  float ang = h11(aSeed.w * 91.7 + aSeed.y) * 2.0 * PI;
  float r = sqrt(h11(aSeed.z * 53.3 + aSeed.w));
  float halo = step(0.76, aSeed.w);
  float spread = mix(gauge, 0.03 + 0.012 * k, halo);
  vec3 p = vec3((u * 2.0 - 1.0) * uAspect * 1.12, ys[i] + d + spread * r * cos(ang), spread * r * sin(ang));
  float wound = 0.62 + 0.38 * sin(p.x * (330.0 - 46.0 * k));
  float a = mix(0.86 * wound, 0.13, halo);
  float hot = clamp(pl.z * 9.0 * exp(-pl.y * 1.3), 0.0, 1.0);
  return Dot(p, mix(uInk, uWood, hot * 0.75), a * uLevel, 1.5, 0.0);
}

// One control node in the middle, 360 hosts on the outside.
Dot hosts(vec4 place) {
  if (aSeed.w > 0.93) return dust();
  float H = 360.0;
  float n = float(gl_VertexID % 360);
  float y = 1.0 - 2.0 * (n + 0.5) / H;
  float th = n * 2.39996323;
  vec3 dir = vec3(sqrt(1.0 - y * y) * cos(th), y, sqrt(1.0 - y * y) * sin(th));
  float R = 0.80 + 0.09 * h11(n);
  float lap = uTime * 0.20 + h11(n + 3.0) * 0.30;
  float head = fract(lap) * 1.7;
  float rad; float a; float s; float hot = 0.0;
  vec3 jit = vec3(0.0);
  if (aSeed.y < 0.60) {
    rad = R * (0.07 + 0.93 * aSeed.z);
    hot = exp(-pow((rad / R - head) * 7.0, 2.0));
    a = 0.2 + 0.8 * hot; s = 1.25;
  } else if (aSeed.y < 0.95) {
    rad = R;
    float t2 = 2.0 * PI * aSeed.z, q = aSeed.w * 2.0 - 1.0;
    jit = 0.0088 * vec3(sqrt(1.0 - q * q) * cos(t2), q, sqrt(1.0 - q * q) * sin(t2));
    hot = head > 1.0 ? exp(-(head - 1.0) * 5.0) : 0.0;
    jit *= 1.0 + 1.3 * hot;
    a = 0.5 + 0.5 * hot; s = 1.35;
  } else {
    rad = 0.045 * pow(aSeed.z, 0.5); a = 0.95; s = 1.6; hot = 1.0;
    dir = normalize(vec3(h11(aSeed.y) - 0.5, h11(aSeed.z) - 0.5, h11(aSeed.w) - 0.5));
  }
  vec3 p = dir * rad + jit;
  p.xz = rot(uTime * 0.10 + uLook.x * 0.5) * p.xz;
  p.yz = rot(0.35 + uLook.y * 0.3) * p.yz;
  a *= 0.55 + 0.45 * smoothstep(-0.9, 0.7, p.z);
  p = p * place.z + vec3(place.xy, 0.0);
  return Dot(p, mix(uInk, uWood, hot), a, s, 0.8);
}

// Exactly 16,384 positions: one per Redis Cluster hash slot, split into three shards.
Dot slots(vec4 place) {
  if (float(gl_VertexID) >= floor(uCount / 16384.0) * 16384.0) return dust();
  float slot = float(gl_VertexID % 16384);
  float shard = floor(slot / 5461.4);
  float r = 0.90 * sqrt((slot + 0.5) / 16384.0) + 0.055 * shard - 0.03;
  float th = slot * 2.39996323 + uTime * (0.050 - 0.016 * shard);
  vec3 p = vec3(r * cos(th), r * sin(th), 0.13 - 0.11 * shard);
  p.xy += 0.0012 * (aSeed.yz - 0.5);
  float hot = 0.0;
  for (int k = 0; k < 7; k++) {
    float f = float(k);
    float beat = uTime * 0.55 + f / 7.0;
    float key = floor(h11(floor(beat) * 7.13 + f * 3.7) * 16384.0);
    float age = fract(beat);
    float kr = 0.90 * sqrt((key + 0.5) / 16384.0) + 0.055 * floor(key / 5461.4) - 0.03;
    float kt = key * 2.39996323 + uTime * (0.050 - 0.016 * floor(key / 5461.4));
    float dist = length(p.xy - kr * vec2(cos(kt), sin(kt)));
    hot += exp(-pow((dist - age * 0.16) * 42.0, 2.0)) * (1.0 - age) + exp(-dist * dist * 9000.0) * (1.0 - age);
  }
  hot = clamp(hot, 0.0, 1.0);
  p.z += 0.07 * hot;
  p.yz = rot(-0.74 + uLook.y * 0.25) * p.yz;
  p.xz = rot(0.22 + uLook.x * 0.35) * p.xz;
  p = p * place.z + vec3(place.xy, 0.0);
  return Dot(p, mix(uInk, uWood, hot), 0.36 + 0.6 * hot, 1.55 + 0.9 * hot, 0.8);
}

// Five floors: hardware, kernel, userland, containers, application.
Dot layers(vec4 place) {
  if (aSeed.w > 0.92) return dust();
  float L = floor(aSeed.x * 5.0);
  float g = 44.0;
  vec2 q; float a; float hot = 0.0;
  float base = step(3.0, L);
  float half_ = 0.60;
  float y = (2.0 - L) * 0.33 * (1.0 + 0.05 * sin(uTime * 0.5));
  if (aSeed.w < 0.10) {
    // requests travelling down through the floors
    float col = floor(aSeed.z * 26.0);
    q = floor(vec2(h11(col + 1.0), h11(col + 9.0)) * g) / g * 2.0 - 1.0;
    float s = fract(aSeed.y * 0.22 + uTime * 0.16 + h11(col * 5.1));
    y = mix(0.66, -0.66, s);
    a = 0.85; hot = 1.0;
  } else if (aSeed.y < 0.36) {
    float e = floor(aSeed.y / 0.09); float t = aSeed.z * 2.0 - 1.0;
    q = e < 1.0 ? vec2(t, 1.0) : e < 2.0 ? vec2(t, -1.0) : e < 3.0 ? vec2(1.0, t) : vec2(-1.0, t);
    y += (h11(aSeed.w * 77.0) - 0.5) * (0.018 + 0.034 * base);
    a = 0.78;
  } else {
    q = (floor(vec2(aSeed.z, h11(aSeed.y * 31.0 + aSeed.w)) * g) + 0.5) / g * 2.0 - 1.0;
    a = 0.24 + 0.22 * base;
  }
  vec3 p = vec3(q.x * half_, y, q.y * half_);
  p.xz = rot(0.785 + uTime * 0.07 + uLook.x * 0.4) * p.xz;
  p.yz = rot(-0.52 + uLook.y * 0.2) * p.yz;
  p = p * place.z + vec3(place.xy, 0.0);
  hot = max(hot, 0.8 * base);
  return Dot(p, mix(uInk, uWood, hot), a, 1.4, 0.8);
}

Dot image(vec4 rect, sampler2D tex, float show) {
  vec2 uv = fract(float(gl_VertexID) * vec2(0.7548776662, 0.5698402910) + 0.5);
  vec3 p = vec3(rect.xy + (uv * 2.0 - 1.0) * rect.zw, 0.0);
  float s = sqrt(4.0 * rect.z * rect.w / uCount) * uPx * 1.5;
  return Dot(p, textureLod(tex, vec2(uv.x, 1.0 - uv.y), 1.0).rgb, show, max(s, 1.2), 1.0);
}

Dot shape(int id, vec4 place, vec4 rect, vec4 ys, bool first) {
  if (id == 1) return portrait(aBass, place);
  if (id == 2) return strings(ys);
  if (id == 3) return hosts(place);
  if (id == 4) return slots(place);
  if (id == 5) return layers(place);
  // The real screenshot sits on top once it has formed, so the dots step aside.
  if (id == 6) {
    if (first) return image(rect, uTexA, smoothstep(0.0, 0.02, uT));
    return image(rect, uTexB, 1.0 - smoothstep(0.985, 1.0, uT));
  }
  return dust();
}

void main() {
  Dot a = shape(uA, uPlaceA, uRectA, uStrA, true);
  Dot d = a;
  float air = 0.0;

  if (uT > 0.0) {
    Dot b = shape(uB, uPlaceB, uRectB, uStrB, false);
    if (uStill > 0.5) {
      if (uT >= 0.5) d = b;
      d.a *= abs(uT * 2.0 - 1.0);
    } else {
      float wait = 0.48 * (0.55 * aSeed.x + 0.45 * aSeed.z);
      float l = clamp((uT - wait) / 0.52, 0.0, 1.0);
      float e = l * l * l * (l * (l * 6.0 - 15.0) + 10.0);
      air = 4.0 * e * (1.0 - e);
      d.p = mix(a.p, b.p, e);
      d.s = mix(a.s, b.s, e);
      if (uA == 6 || uB == 6) {
        // A picture comes apart into the four strings and is put together again from them.
        float k = floor(fract(float(gl_VertexID) * 0.5698402910 + 0.5) * 4.0);
        float y = -0.6 + 0.4 * k;
        y += 0.030 * sin(d.p.x * 2.1 + k * 1.9 + uTime * 0.8) + (0.016 - 0.003 * k) * (aSeed.w - 0.5);
        float pinch = smoothstep(0.0, 0.8, air);
        d.p.y = mix(d.p.y, y, pinch);
        d.p.x = mix(d.p.x, (aSeed.y * 2.0 - 1.0) * uAspect * 1.1, pinch * 0.8);
        d.s = mix(d.s, 1.5, pinch);
        d.p += air * 0.018 * flow(d.p * 2.0, uTime * 0.2);
      } else {
        d.p += air * (0.13 * flow(d.p * 1.5, uTime * 0.10) + 0.05 * (aSeed.yzw - 0.5));
      }
      d.c = mix(a.c, b.c, smoothstep(0.25, 0.85, e));
      d.a = mix(a.a, b.a, e) * (1.0 - 0.35 * air);
      d.wake = mix(a.wake, b.wake, e);
    }
  }

  if (uIntro < 1.0 && uStill < 0.5) {
    float l = clamp((uIntro - 0.45 * (0.6 * aSeed.z + 0.4 * (1.0 - aSeed.x))) / 0.55, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - l, 4.0);
    vec3 from = d.p + vec3(aSeed.yz - 0.5, aSeed.w) * vec3(2.6, 1.6, 2.0) + 0.5 * flow(d.p * 1.2 + aSeed.z, 0.0);
    d.p = mix(from, d.p, e);
    d.a *= smoothstep(0.0, 0.5, l);
  }

  float w = CAM / max(CAM - d.p.z, 0.2);
  vec2 ndc = vec2(d.p.x / uAspect, d.p.y) * w;
  vec2 push = textureLod(uWake, ndc * 0.5 + 0.5, 0.0).rg * d.wake * (0.35 + 0.95 * aSeed.w);
  ndc += push * vec2(1.0 / uAspect, 1.0);

  gl_Position = vec4(ndc, 0.0, 1.0);
  float size = d.s * w * uDpr;
  float px = max(size, 1.25);
  gl_PointSize = px;
  float alpha = clamp(d.a, 0.0, 1.0) * min(1.0, (size * size) / (px * px));
  // Nickel dots add up to a glint; maple ones must not, or they burn out to yellow.
  vCol = vec4(d.c * alpha, alpha * mix(uSolid, 1.0, clamp((d.c.r - d.c.b) * 2.2, 0.0, 1.0)));
}
`;

export const FRAG = /* glsl */ `#version 300 es
precision mediump float;
in vec4 vCol;
out vec4 o;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float m = smoothstep(0.52, 0.34, r);
  if (m < 0.01) discard;
  o = vCol * m;
}
`;
