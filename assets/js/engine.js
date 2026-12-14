/* Engine: the renderer of the particle film. WebGL2, no libraries.

   Every shape is stored once in a texture array (one layer per shape). Each frame the vertex
   shader reads a particle's place in shape A and in shape B and works out where it is now:
   on its way between the two, with a delay that follows the order the target shape is built
   in, along a path that depends on the transition style. Nothing is simulated on the CPU,
   so scrubbing the film backwards is exactly as cheap as playing it forwards.

   Each shape also has a small animation of its own in the shader (a Reel that plays on a
   phone, a radar that sweeps, lit hotel windows, ships on their routes, a signal running
   through a network, an eye that follows the cursor).

   The particles are drawn as additive points into a half-float target, then a bloom chain
   (13-tap down, tent up), an anamorphic streak, and a composite with zoom blur, chromatic
   aberration, ACES tone mapping, vignette and film grain.

   engine.js only draws. reels.js decides what is on screen and passes it in as one object. */
(function () {
  'use strict';

  var ZERO4 = new Float32Array(4);
  var HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DArray;\n';

  var LIB = [
    'uint hu(uint x){ x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; x ^= x >> 16u; return x; }',
    'float hf(uint x){ return float(hu(x) >> 8u) * (1.0 / 16777216.0); }',
    'float hq(float x){ return hf(uint(int(floor(x * 64.0 + 0.5)) + 100000)); }',
    'mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }',
    // A divergence-free field (each component ignores its own axis): swirls without clumping.
    'vec3 flow(vec3 p, float t){',
    '  return vec3(sin(p.y * 1.7 + t * 0.9) + 0.5 * sin(p.z * 2.3 - t * 0.7),',
    '              sin(p.z * 1.9 + t * 0.8) + 0.5 * sin(p.x * 2.1 + t * 0.6),',
    '              sin(p.x * 1.6 - t * 0.7) + 0.5 * sin(p.y * 2.4 + t * 0.9));',
    '}'
  ].join('\n');

  /* ---------- particles ---------- */
  var VS_PART = HEAD + LIB + `
uniform sampler2DArray uPos;
uniform sampler2DArray uAux;
uniform int uW, uLA, uLB, uFA, uFB, uStyle;
uniform mat4 uMA, uMB, uView, uProj;
uniform vec3 uA1, uA2, uB1, uB2, uMid, uLook;
uniform float uGA, uGB, uMorph, uTime, uPx, uSize, uFocus, uAperture, uBright, uMaxPt, uChaos, uTanHalf, uPipe, uClearK;
uniform vec4 uMouse, uClear;
uniform vec4 uStory;               // the explainer reels' own values (story.js): see fx 40-49
uniform vec4 uTrail[8];
uniform vec4 uShock[2];
out vec3 vCol;
out float vSoft;

float sweep(float b, float speed){ float s = fract(uTime * speed) * 2.2 - 0.6; return exp(-pow((b - s) * 6.0, 2.0)); }

// The shapes' own animations. p is in model space; writes colour and brightness.
vec3 fx(int f, vec3 p, vec4 X, vec3 c1, vec3 c2, float h, out vec3 col, out float br) {
  int k = int(X.r * 255.0 + 0.5);
  float a = X.g, b = X.b, c = X.a, t = uTime;
  col = mix(c1, c2, h); br = 1.0;
  if (f == 0) {                       // galaxy
    float r = length(p.xz);
    p.xz = rot(t * 0.1 / (0.4 + r * 0.45)) * p.xz;
    p.y += sin(t * 0.7 + r * 3.0) * 0.015;
    col = mix(mix(vec3(1.0, 0.86, 0.7), c1, smoothstep(0.1, 1.3, r)), c2, smoothstep(1.3, 3.0, r));
    br = 0.4 + 1.2 * exp(-r * 1.5);
    if (b > 0.996) br = 0.2;
  } else if (f == 1) {                // text
    float g = sweep(b, 0.12);
    col = mix(mix(c1, c2, b), vec3(1.0), g * 0.55);
    br = (k == 1 ? 1.2 : 0.72) * (1.0 + g * 1.5);
    p.z += sin(b * 9.0 + t * 1.1) * 0.012;
  } else if (f == 2) {                // hotel
    if (k == 1) {
      float room = a * 196.0, cyc = floor(t * 0.4 + hq(room) * 8.0);
      float on = step(0.42, hq(room * 3.1 + cyc * 17.0));
      float scan = exp(-pow((b - (fract(t * 0.09) * 1.5 - 0.25)) * 5.0, 2.0));
      col = mix(mix(vec3(0.16, 0.26, 0.55), c1, on), vec3(1.0, 0.95, 0.85), scan * 0.5);
      br = mix(0.26, 1.35, on) + scan * 0.8;
    } else if (k == 2) {
      col = c2 * 0.5 + 0.1; br = 0.38 * (1.0 - a) * (0.65 + 0.35 * sin(a * 18.0 - t * 1.5));
    } else if (k == 3) {
      col = vec3(1.0, 0.2, 0.12); br = 0.3 + 3.0 * pow(max(0.0, sin(t * 2.6)), 12.0);
    } else {
      col = mix(c2, vec3(0.75, 0.85, 1.0), 0.55); br = 0.6;
    }
  } else if (f == 3) {                // globe
    if (k == 0) { col = mix(c1, c2, clamp(b * 1.3 - 0.15, 0.0, 1.0)); br = 0.72; }
    else if (k == 2) { col = c2 * 0.7; br = 0.15; }
    else if (k == 1) {
      float head = fract(t * 0.09 + b * 5.37), d = head - a; d += step(d, 0.0);
      float g = exp(-d * 9.0);
      col = mix(c1 * 0.8, vec3(1.0, 0.95, 0.8), g); br = 0.16 + g * 2.6;
    } else { col = vec3(1.0, 0.78, 0.4); br = 0.7 + 2.0 * pow(0.5 + 0.5 * sin(t * 2.2 + a * 31.0), 6.0); }
  } else if (f == 4) {                // 98% with speed lines
    if (k == 2) {
      float L = floor(c * 36.0), sp = 0.3 + hq(L + 1.0) * 0.45, len = 0.5 + hq(L + 2.0) * 1.1;
      float head = fract(t * sp + hq(L + 3.0));
      p.x = -2.4 + head * (4.8 + len) - a * len;
      p.y = ((L + 0.5) / 36.0 * 2.0 - 1.0) * 0.62 + (b - 0.5) * 0.006;
      p.z = (hq(L + 4.0) - 0.5) * 1.2;
      float edge = smoothstep(-2.3, -1.3, p.x) * smoothstep(2.3, 1.3, p.x);
      col = mix(c2, vec3(1.0), (1.0 - a) * 0.6); br = pow(1.0 - a, 1.5) * 1.6 * edge;
    } else {
      float g = sweep(b, 0.2);
      col = mix(c1, vec3(1.0), g * 0.6); br = (k == 1 ? 1.2 : 0.75) * (1.0 + g * 1.4);
    }
  } else if (f == 5) {                // network: a signal passes layer by layer
    float wave = fract(t * 0.28) * 1.5 - 0.2;
    if (k == 0) { float g = exp(-pow((a - wave) * 7.0, 2.0)); col = mix(c1, vec3(1.0), g * 0.6); br = 0.85 + g * 2.4; }
    else { float g = exp(-pow((b + a / 3.0 - wave) * 10.0, 2.0)); col = mix(c2, c1, g); br = 0.2 + g * 2.2; }
  } else if (f == 6) {                // house, solar panels, photos circling
    if (k == 3) {
      p.xz = rot(t * 0.2) * p.xz; p.y += sin(t * 0.8 + a * 6.283) * 0.025;
      col = vec3(1.0, 0.95, 0.88); br = 0.8;
    } else if (k == 1) {
      float s = fract(t * 0.15) * 1.8 - 0.4, g = exp(-pow((b - s) * 4.0, 2.0));
      col = mix(c2 * 0.7 + vec3(0.0, 0.05, 0.15), vec3(0.85, 0.95, 1.0), g); br = 0.6 + g * 2.0;
    } else if (k == 2) { col = c2 * 0.5 + 0.08; br = 0.34 * (1.0 - a); }
    else {
      float sy = fract(t * 0.13) * 2.4 - 1.2, g = exp(-pow((p.y - sy) * 9.0, 2.0));
      col = mix(c1, c2, g); br = (c > 0.5 ? 0.22 : 0.85) + g * 1.1;
    }
  } else if (f == 7) {                // eye: looks at the cursor and blinks
    float open = uLook.z;
    if (k == 1 || k == 2 || k == 5) {
      if (k == 2) p.xy *= 1.0 + 0.07 * sin(t * 1.1);
      if (k != 5) p.xy = rot(t * 0.05) * p.xy;
      p.xy += uLook.xy * vec2(0.22, 0.11);
      if (k == 1) { col = mix(c1, c2, a); br = 0.7 + 0.35 * sin(b * 56.5 + t * 0.4); }
      else if (k == 2) { col = c1; br = a > 0.9 ? 1.3 : 0.05; }
      else { col = vec3(1.0); br = 2.2; }
      float lid = pow(max(0.0, 1.0 - p.x * p.x * 1.1), 0.85);
      if (p.y > 0.49 * lid * open + 0.004 || p.y < -0.42 * lid * open - 0.004) br = 0.0;
      p.y *= mix(0.4, 1.0, open);
    } else if (k == 3 || k == 4) {
      p.y *= open; col = mix(c2, vec3(1.0), 0.3); br = k == 3 ? 1.0 : 0.7;
    } else { col = c1 * 0.6; br = 0.12; }
  } else if (f == 8) {                // git tree: commits flow from the root to the tips
    float g = exp(-pow((a - (fract(t * 0.2) * 1.3 - 0.15)) * 12.0, 2.0));
    if (k == 0) { col = mix(c1, c2, a); br = 0.5 + g * 2.0; }
    else if (k == 1) { float tw = step(0.93, hq(b * 211.0 + floor(t * 1.5))); col = mix(c1, vec3(1.0), 0.4); br = 0.85 + g * 1.6 + tw * 1.5; }
    else { col = c2; br = 0.7 + g * 1.5; }
  } else if (f == 9) {                // bricks: the ghost of the next piece drops into place
    if (k == 3) {
      float cyc = fract(t * 0.14), drop = smoothstep(0.45, 0.62, cyc), land = exp(-pow((cyc - 0.63) * 30.0, 2.0));
      p.y -= drop * 0.35; p.y += (1.0 - drop) * sin(t * 1.6) * 0.03;
      float fade = smoothstep(0.0, 0.1, cyc) * (1.0 - smoothstep(0.85, 1.0, cyc));
      col = mix(c2, vec3(1.0), land); br = (0.55 + land * 2.5) * fade;
    } else if (k == 1) { col = mix(c1, c2, a) * 1.1; br = 1.1; }
    else if (k == 2) { col = c2 * 0.5 + 0.08; br = 0.34 * (1.0 - a); }
    else { col = mix(c1, c2, a); br = 0.7; }
  } else if (f == 10) {               // knowledge graph: a query ripples outwards
    float g = exp(-pow((length(p) - fract(t * 0.2) * 2.0) * 7.0, 2.0));
    if (k == 0) {
      col = a < 0.17 ? c1 : a < 0.5 ? c2 : a < 0.83 ? mix(c1, c2, 0.5) : mix(c1, vec3(1.0), 0.35);
      br = 0.8 + g * 2.0 + 0.25 * sin(t * 1.3 + b * 40.0);
    } else {
      col = c > 0.5 ? mix(c1, vec3(1.0), 0.4) : mix(c2, c1, 0.3);
      br = (c > 0.5 ? 0.34 : 0.24) + g * 1.8;
    }
  } else if (f == 11) {               // monogram in a ring
    if (k == 3) { float g = exp(-fract(a - t * 0.1) * 5.0); col = mix(c1, vec3(1.0), g * 0.6); br = 0.45 + g * 2.4; }
    else if (k == 4) { float tw = pow(0.5 + 0.5 * sin(t * (1.5 + b * 3.0) + b * 50.0), 8.0); col = mix(c2, vec3(1.0), 0.5); br = 0.15 + tw * 1.8; }
    else { float g = sweep(b, 0.12); col = mix(mix(c1, c2, b), vec3(1.0), g * 0.55); br = (k == 1 ? 1.2 : 0.72) * (1.0 + g * 1.5); }
  } else if (f == 12) {               // xsta: a Reel plays on a phone; replies arrive, the voice speaks
    float cyc = fract(t * 0.14);
    if (k == 0) { float g = sweep(b, 0.09); col = mix(c1, vec3(1.0), 0.2 + g * 0.6); br = 0.62 + g * 1.5; }
    else if (k == 1) { col = mix(vec3(0.92, 0.94, 1.0), c1, 0.18); br = a > 0.5 ? 0.9 : 0.62; }
    else if (k == 2) {
      float s0 = 0.12 + a * 0.5;
      float show = smoothstep(s0, s0 + 0.06, cyc) * (1.0 - smoothstep(0.92, 0.99, cyc));
      float wipe = smoothstep(b - 0.15, b, (cyc - s0) * 9.0);
      p.x -= (1.0 - show) * 0.06;
      col = mix(c2, vec3(1.0), 0.4); br = 0.85 * show * wipe;
    } else if (k == 3) {
      float w = floor(fract(t * 0.6) * 4.0) / 4.0, on = 1.0 - step(0.1, abs(a - w));
      col = mix(vec3(1.0), c2, on * 0.8); br = 0.5 + on * 1.4;
    } else if (k == 4) {
      float e = 0.14 + 0.86 * pow(abs(sin(t * 3.3 + a * 6.0) * sin(t * 2.1 + a * 15.0 + 1.3)), 0.8) * (0.6 + 0.4 * sin(t * 0.8 + a * 2.0));
      p.y = -0.64 + (b * 2.0 - 1.0) * 0.11 * e;
      col = mix(c1, c2, a); br = 0.75 + e * 0.9;
    } else if (k == 5) {               // likes float up and out of the screen
      float ph = fract(t * 0.3 + a);
      p.y += ph * 0.45; p.x += ph * 0.22 + sin(ph * 9.0 + a * 20.0) * 0.03; p.z += ph * 0.35;
      col = mix(c1, vec3(1.0, 0.25, 0.4), 0.5); br = sin(3.14159265 * ph) * 1.5;
    } else if (k == 6) { float pr = fract(t * 0.07); col = a < pr ? mix(c1, vec3(1.0), 0.3) : vec3(0.7); br = a < pr ? 1.3 : 0.22; }
    else if (k == 7) {
      float pulse = a < 0.1 ? pow(0.5 + 0.5 * sin(t * 4.0), 6.0) : 0.0;
      col = mix(vec3(0.9), c1, a < 0.1 ? 0.8 : 0.1); br = 0.6 + pulse * 0.9;
    } else { col = c1 * 0.7; br = 0.08 + 0.06 * (p.y + 1.0) * 0.5; }
  } else if (f == 14 || f == 62) {    // support copilot: an email crosses the board while the AI works on it
    // (62, its explainer: uStory.x says how far the email has got, 0-1)
    float cyc = f == 62 ? clamp(uStory.x, 0.0, 0.999) : fract(t * 0.1);
    float land = exp(-pow((cyc - 0.79) * 22.0, 2.0));
    if (k == 3) {
      // the travelling email: in from the top left, read by the AI in the inbox, taken by an
      // owner (in progress), answered, done. a = across the card, b = part (0 outline,
      // 0.25 envelope, 0.5 text, 0.75 owner, 1 check)
      float inn = smoothstep(0.0, 0.12, cyc), m1 = smoothstep(0.35, 0.45, cyc), m2 = smoothstep(0.68, 0.78, cyc);
      vec3 off = vec3(0.68, -0.52, 0.0) * m1 + vec3(0.68, -0.26, 0.0) * m2 + vec3(-0.62, 0.42, 0.4) * (1.0 - inn);
      off.z += 0.14 * (sin(3.14159265 * clamp((cyc - 0.35) / 0.1, 0.0, 1.0)) + sin(3.14159265 * clamp((cyc - 0.68) / 0.1, 0.0, 1.0)));
      p += off;
      float scan = cyc > 0.13 && cyc < 0.35 ? exp(-pow((a - fract((cyc - 0.13) / 0.11) * 1.3 + 0.15) * 9.0, 2.0)) : 0.0;
      float write = cyc > 0.47 && cyc < 0.68 ? exp(-pow((a - fract((cyc - 0.47) / 0.105) * 1.3 + 0.15) * 9.0, 2.0)) : 0.0;
      float vis = inn * (1.0 - smoothstep(0.93, 1.0, cyc));
      if (b > 0.9) vis *= smoothstep(0.76, 0.8, cyc);
      else if (b > 0.7) vis *= smoothstep(0.43, 0.47, cyc);
      col = mix(mix(c1, c2, m1), vec3(1.0), 0.3 + (scan + write) * 0.6 + land * 0.5);
      br = (b < 0.1 ? 1.1 : 0.85) * (1.0 + (scan + write) * 2.2 + land * 1.6) * vis;
    } else if (k == 1) { col = mix(c1, c2, a); br = 0.7; }
    else if (k == 2) {
      float g = a > 0.4 && a < 0.6 ? sweep(b, 0.1) : 0.0;
      col = mix(vec3(0.85, 0.88, 1.0), c1, 0.25 + g * 0.3); br = 0.42 + g * 1.2;
    } else if (k == 4) { col = mix(c2, vec3(1.0), 0.35 + land * 0.5); br = 0.95 + land * 1.8; }
    else if (k == 5) { col = mix(c1, vec3(1.0), 0.3); br = 0.8 + 0.4 * sin(t * 2.0 + a * 6.0); }
    else if (k == 6) { col = mix(c1, vec3(1.0, 0.4, 0.3), 0.5); br = 0.3 + 2.4 * pow(max(0.0, sin(t * 3.1 + a * 4.0)), 10.0); }
    else if (k == 7) { col = mix(c1, c2, a) * 0.6; br = 0.07; }
    else { col = mix(c2, c1, a) * 0.8 + 0.08; br = b > 0.5 ? 0.75 : 0.3; }
  } else if (f == 40) {               // story: a clock whose hands race round (uStory.x: the minute hand's angle)
    if (k == 1 || k == 2) {
      float ang = k == 1 ? uStory.x : uStory.x / 12.0 + 0.9;
      p.xy = rot(-ang) * p.xy;
      col = k == 1 ? mix(c2, vec3(1.0), 0.55) : mix(c1, vec3(1.0), 0.25);
      br = (k == 1 ? 1.5 : 1.25) * (0.6 + 0.4 * a);
    } else if (k == 3) {               // the ticks flare as the minute hand passes them
      float g = exp(-fract(uStory.x / 6.2831853 - a) * 9.0);
      col = mix(c1, vec3(1.0), g * 0.7); br = (b > 0.5 ? 0.85 : 0.45) + g * 2.2;
    } else if (k == 0) {               // light chases round the ring behind the hand
      float g = exp(-fract(uStory.x / 6.2831853 - a) * 4.0);
      col = mix(mix(c1, c2, a), vec3(1.0), g * 0.4); br = 0.55 + g * 1.4;
    } else { col = mix(c1, c2, 0.5); br = a > 0.5 ? 1.6 : 0.06; }
  } else if (f == 41) {               // story: jobs queue at a gate, then run on parallel lanes
    // uStory.y: how many pairs of lanes are open (0-4, from the middle out); uStory.w: holding back (0-1)
    float lane = floor(b * 8.0 + 0.5), ly = (lane - 3.5) / 3.5 * 0.62;
    float open = clamp(uStory.y - (abs(lane - 3.5) - 0.5), 0.0, 1.0);
    if (k == 2) {
      float sp = 0.42 + hq(lane * 1.7 + c * 3.1) * 0.2, hd = fract(t * sp + c + lane * 0.13) - a * 0.07;
      if (hd < 0.25) { float q = clamp(hd / 0.25, 0.0, 1.0); p.x = -0.2 + q * 0.3; p.y = ly * q * q * (3.0 - 2.0 * q); }
      else { p.x = 0.1 + (hd - 0.25) / 0.75 * 0.95; p.y = ly; }
      float edge = smoothstep(-0.25, -0.12, p.x) * smoothstep(1.06, 0.92, p.x);
      col = mix(c2, vec3(1.0), (1.0 - a) * 0.65); br = pow(1.0 - a, 1.4) * 2.0 * edge * open;
    } else if (k == 1) {
      float g = exp(-pow((a - fract(t * 0.5 + lane * 0.21)) * 8.0, 2.0));
      col = mix(c1, c2, a); br = (0.1 + 0.35 * open) * (1.0 + g * open);
    } else if (k == 3) {
      float pulse = 0.5 + 0.5 * sin(t * 7.0 + a * 12.0);
      col = mix(mix(c1, vec3(1.0), 0.3), vec3(1.0, 0.62, 0.18), uStory.w); br = 0.9 + pulse * 0.6 * (1.0 - uStory.w) + uStory.w * 0.5;
    } else {                           // the queue: jobs drift in to the gate, and bunch up when it holds back
      float ph = fract(t * (0.3 - uStory.w * 0.22) + c), x = mix(-1.02 + ph * 0.78, -0.34 - a * 0.36, uStory.w * 0.75);
      p.x = x; p.y += (b - 0.5) * 0.05 * (1.0 + uStory.w * 2.0);
      col = mix(c1, vec3(1.0), 0.3); br = 0.7 * smoothstep(-1.02, -0.9, x) * (0.4 + 0.6 * ph);
    }
  } else if (f == 42) {               // story: a spreadsheet read by a scan line (uStory.z: 0 top, 1 bottom)
    float s = uStory.z * 1.1 - 0.05, near = exp(-pow((b + 0.05 - s) * 9.0, 2.0)) * step(0.001, uStory.z) * step(uStory.z, 0.999);
    float past = smoothstep(b, b + 0.08, s);
    if (k == 1) { col = mix(c1, c2, a) * 0.8 + 0.05; br = 0.18 + near * 1.2; }
    else if (k == 3) { col = mix(c1, vec3(1.0), 0.5); br = 0.85 + near; }
    else if (k == 4) { col = mix(mix(vec3(0.75, 0.8, 0.9), c1, past), vec3(1.0), near * 0.5); br = 0.45 + past * (1.1 + 0.3 * sin(t * 4.0 + b * 30.0)) + near * 1.4; }
    else if (k == 5) { col = mix(vec3(0.75, 0.8, 0.9), vec3(1.0, 0.55, 0.15), past); br = 0.45 + past * (1.4 + 0.8 * sin(t * 8.0)) + near * 1.4; }
    else { col = mix(vec3(0.7, 0.76, 0.86), vec3(1.0), near * 0.6); br = 0.4 + near * 1.6; }
  } else if (f == 43) {               // story (xsta): thirty feeds to fill. uStory.x: how many phones are in (one per unit),
    // uStory.y: how far their work has got (0-1), uStory.w: the strain (0-1, amber then red), uStory.z: all done (0-1)
    float idx = floor(b * 32.0 + 0.5), rank = floor(c * 32.0 + 0.5);
    vec2 ctr = vec2((mod(idx, 6.0) - 2.5) * 0.31, (2.0 - floor(idx / 6.0)) * 0.5);
    float on = k == 6 ? 1.0 : clamp(uStory.x - rank, 0.0, 1.0), pop = on * (1.0 + 0.3 * sin(3.14159265 * on));
    p.xy = ctr + (p.xy - ctr) * pop;
    float sh = uStory.w * uStory.w * 0.014 * (1.0 - uStory.z);
    p.x += sin(t * 41.0 + idx * 3.1) * sh; p.y += cos(t * 37.0 + idx * 1.7) * sh;
    float st = clamp(uStory.w * 2.0, 0.0, 1.0) * (1.0 - uStory.z);
    vec3 warm = mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.16, 0.14), clamp(uStory.w * 2.0 - 1.0, 0.0, 1.0));
    vec3 cc = mix(mix(mix(c1, c2, hq(idx * 0.37)), vec3(1.0), 0.12), warm, st);
    if (k == 3) {                      // the progress bar: each phone at its own (slow) pace; full once it is all done
      float fill = mix(uStory.y * (0.18 + 0.5 * hq(idx * 1.3 + 0.5)), 1.0, uStory.z), lit = step(a, fill);
      col = mix(vec3(0.55, 0.6, 0.7), cc, lit); br = (0.18 + 1.2 * lit + uStory.z * 0.5) * on;
    } else if (k == 4) {               // the warning badge, once the strain shows
      col = vec3(1.0, 0.2, 0.16); br = 1.8 * on * smoothstep(0.35, 0.75, uStory.w) * (1.0 - uStory.z) * (0.55 + 0.45 * sin(t * 9.0 + idx));
    } else if (k == 1) { col = mix(cc, vec3(1.0), uStory.z * 0.25); br = (0.9 + uStory.z * 0.35) * on; }
    else if (k == 2) {                 // the post on the screen scrolls by while it is done by hand
      float ly = p.y - ctr.y, sc = (1.0 - uStory.z) * on;
      float ny = mod(ly + 0.06 + t * 0.32 + hq(idx * 2.3), 0.32) - 0.12;
      p.y = ctr.y + mix(ly, ny, sc);
      float edge = mix(1.0, smoothstep(-0.12, -0.08, ny) * smoothstep(0.2, 0.16, ny), sc);
      col = mix(cc, vec3(1.0), 0.35); br = 0.55 * on * edge;
    }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 45) {               // story (xsta): the corpus, a globe of posts. uStory.y, in three stages: Claude sorts it
    // (0-1, from the top down: each card takes the colour of its kind), only the jokes stay lit (1-2), the best of
    // them, the picks, light up (2-3). uStory.z: the data trains a model (0-1): the cards spiral into a bright core
    float spin = t * 0.16;
    p.xz = rot(spin) * p.xz;
    float tr = uStory.z, hh = hq(a * 97.0 + c * 13.0);
    if (tr > 0.0 && k != 4) {
      float q = clamp(tr * 1.6 - hh * 0.6, 0.0, 1.0), e = q * q * (3.0 - 2.0 * q);
      p.xz = rot(e * 3.2) * p.xz;
      p *= mix(1.0, 0.16 + hh * 0.08, e);
    }
    // the far side of the globe is dimmer, so the near cards read as cards
    float face = mix(mix(0.24, 1.0, smoothstep(-0.55, 0.45, p.z)), 1.0, tr);
    // a band of light that reads through the corpus, up and down (Claude reading it)
    float band = exp(-pow((c - (0.5 + 0.46 * sin(t * 0.9))) * 14.0, 2.0));
    vec3 paper = mix(vec3(0.72, 0.8, 1.0), mix(c1, c2, c), 0.35);
    // each card's kind, in the corpus's real shares (of 3,239 posts): politics 943, sport 885, jokes 355, mood 196,
    // seven more kinds 430, not usable 430. The picks are jokes.
    float kq = k == 3 ? 0.62 : hq(a * 517.0 + 3.1), joke = step(0.5643, kq) * step(kq, 0.6739);
    vec3 kc = kq < 0.2911 ? vec3(0.116, 0.384, 0.957) : kq < 0.5643 ? vec3(0.03, 0.659, 0.325)
      : kq < 0.6739 ? mix(c1, c2, hq(a * 31.0)) : kq < 0.7344 ? vec3(0.394, 0.263, 0.957)
      : kq < 0.8672 ? vec3(0.606, 0.673, 0.759) : vec3(0.06, 0.089, 0.142);
    float dull = kq >= 0.8672 ? 0.5 : 1.0;
    float sorted = clamp((clamp(uStory.y, 0.0, 1.0) * 1.3 - (1.0 - c)) * 6.0, 0.0, 1.0);
    float only = clamp(uStory.y - 1.0, 0.0, 1.0), pk = clamp(uStory.y - 2.0, 0.0, 1.0);
    if (k == 3) {
      float pulse = 0.75 + 0.25 * sin(t * 6.0 + a * 40.0);
      p *= 1.0 + pk * 0.07 * (1.0 - tr);
      col = mix(mix(paper, kc, sorted), mix(c1, vec3(1.0), 0.35), pk);
      br = ((0.5 + band * 0.8) * (1.0 + 0.3 * sorted + 0.5 * only) + pk * 2.4 * pulse) * face;
    } else if (k == 4) {
      float core = smoothstep(0.2, 1.0, tr);
      p *= mix(1.0, 0.14, core);
      col = mix(c1 * 0.6, mix(c1, vec3(1.0), 0.5), core); br = 0.05 + core * 2.2;
    } else {
      col = mix(mix(paper, vec3(1.0), band * 0.5), mix(kc, vec3(1.0), band * 0.2), sorted);
      br = (k == 1 ? 0.5 : 0.34) * (1.0 + band * 1.6) * mix(1.0, 1.3 * dull, sorted)
        * mix(1.0, joke * 1.5 + (1.0 - joke) * 0.14, only) * (1.0 - 0.3 * pk * joke) * face;
    }
  } else if (f == 44) {               // story (xsta): my review in Telegram. uStory.y: Publish pressed (0-1),
    // uStory.z: the Reel leaves for Instagram (0-1)
    float bi = floor(a * 3.0 + 0.5), press = uStory.y, fly = uStory.z;
    if (k == 2) {                      // the video plays (light runs down it), then flies up and away
      p.y += fly * fly * 1.7; p.z += fly * 0.7;
      float g = sweep(b, 0.3);
      col = mix(mix(c1, c2, b), vec3(1.0), 0.25 + g * 0.45); br = (a > 0.5 ? 1.15 : 0.32) * (1.0 + g) * (1.0 - smoothstep(0.55, 1.0, fly));
    } else if (k == 3 || k == 4) {     // the buttons: Publish lights up when pressed, the others step back
      float me = step(bi, 0.5), lit = me * press;
      col = mix(vec3(0.78, 0.82, 0.92), mix(c1, vec3(1.0), 0.35), lit);
      br = (k == 4 ? 1.05 : 0.62) * (1.0 - 0.55 * press * (1.0 - me)) + lit * (k == 4 ? 1.6 : 1.1);
    } else if (k == 5) {               // the ripple of the tap
      float rr = clamp((press - 0.15) / 0.85, 0.0, 1.0);
      vec2 o2 = vec2(-0.42, -0.9);
      p.xy = o2 + (p.xy - o2) * (0.55 + rr * 1.9);
      col = mix(c1, vec3(1.0), 0.5); br = 1.7 * (1.0 - rr) * step(0.02, press);
    } else if (k == 1) { col = mix(c1, c2, a) * 0.85 + 0.08; br = 0.72; }
    else if (k == 6) { col = vec3(0.86, 0.9, 1.0); br = 0.42; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 46) {               // story (JobScanner): fifteen job sites, searched by hand. uStory.x: how many windows
    // are open (one per unit), uStory.y: how fast they are searched (0-1), uStory.w: the strain (0-1, amber then red)
    float idx = floor(b * 16.0 + 0.5), rank = floor(c * 16.0 + 0.5);
    vec2 ctr = vec2((mod(idx, 3.0) - 1.0) * 0.31, (2.0 - floor(idx / 3.0)) * 0.25);
    float on = k == 6 ? 1.0 : clamp(uStory.x - rank, 0.0, 1.0), pop = on * (1.0 + 0.3 * sin(3.14159265 * on));
    p.xy = ctr + (p.xy - ctr) * pop;
    float sh = uStory.w * uStory.w * 0.012;
    p.x += sin(t * 41.0 + idx * 3.1) * sh; p.y += cos(t * 37.0 + idx * 1.7) * sh;
    float st = clamp(uStory.w * 2.0, 0.0, 1.0);
    vec3 warm = mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.16, 0.14), clamp(uStory.w * 2.0 - 1.0, 0.0, 1.0));
    vec3 cc = mix(mix(mix(c1, c2, hq(idx * 0.37)), vec3(1.0), 0.12), warm, st);
    // the one being searched now: one window after another, in the order they opened
    float nOpen = max(floor(uStory.x), 1.0), cur = mod(floor(t * 2.5), nOpen);
    float act = (1.0 - step(0.5, abs(rank - cur))) * step(0.99, on) * (1.0 - st * 0.7);
    if (k == 1) { col = mix(cc, vec3(1.0), act * 0.4); br = (0.78 + act * 0.9) * on; }
    else if (k == 5) { col = mix(cc, vec3(1.0), 0.3); br = (0.5 + act * 0.5) * on; }
    else if (k == 3) {                 // the search field: the one being searched is typed into
      float typ = max(act, step(0.5, uStory.x) * (1.0 - step(1.5, uStory.x))) * step(a, fract(t * 0.9));
      col = mix(vec3(0.7, 0.75, 0.85), cc, 0.5 + typ * 0.5); br = (0.32 + typ * 1.3) * on;
    } else if (k == 2) {               // the listings scroll by while it is searched
      float ly = p.y - ctr.y, sp = (0.025 + uStory.y * 0.06) * (1.0 + act * 2.5);
      float ny = -0.085 + mod(ly + 0.085 + t * sp + hq(idx * 2.3) * 0.1, 0.105);
      p.y = ctr.y + ny;
      float edge = smoothstep(-0.09, -0.074, ny) * smoothstep(0.025, 0.012, ny);
      col = mix(cc, vec3(1.0), 0.3); br = (0.5 + act * 0.45) * on * edge;
    } else if (k == 4) {               // a rejection, once the strain shows
      col = vec3(1.0, 0.2, 0.16); br = 1.8 * on * smoothstep(0.3, 0.7, uStory.w) * step(0.35, hq(idx * 5.3 + 0.7) + uStory.w * 0.5) * (0.55 + 0.45 * sin(t * 9.0 + idx));
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 47) {               // story (JobScanner): the corpus, a cloud of jobs fed by fifteen sources.
    // uStory.x: the streams run (0-1); uStory.y: the copies flash and go (0-1, each at its own moment, c)
    float spin = t * 0.1, flow = clamp(uStory.x, 0.0, 1.0);
    if (k == 1) {                      // down its stream: from the source, spiralling into the cloud
      float s = floor(b * 16.0 + 0.5), th0 = s / 15.0 * 6.2831853 + 0.2;
      float u = fract(a + t * (0.2 + 0.12 * hq(s * 1.7)));
      float th = th0 + spin + u * 1.25, rad = mix(1.05, 0.12, u * u * (3.0 - 2.0 * u));
      float j1 = hq(a * 173.0) - 0.5, j2 = hq(a * 211.0) - 0.5;
      p = vec3(cos(th) * rad + j1 * 0.025, j2 * 0.025 + sin(u * 3.14159265) * (hq(s * 3.3) - 0.5) * 0.3, sin(th) * rad + j1 * 0.02);
      col = mix(mix(c1, c2, hq(s * 1.3)), vec3(1.0), 0.25 + 0.5 * (1.0 - u));
      br = flow * (0.25 + 1.1 * sin(3.14159265 * u)) * (1.0 - u * 0.4);
    } else if (k == 2) {               // a source: it turns with the ring, faces you, and pulses as it sends
      float s = floor(b * 16.0 + 0.5), th0 = s / 15.0 * 6.2831853 + 0.2;
      vec3 c0 = vec3(cos(th0), 0.0, sin(th0)) * 1.05, lo = p - c0;
      vec2 cz = rot(spin) * c0.xz;
      p = vec3(cz.x, 0.0, cz.y) + lo;
      float pulse = pow(0.5 + 0.5 * sin(t * 4.0 + s * 1.7), 4.0);
      col = mix(mix(c1, c2, hq(s * 1.3)), vec3(1.0), 0.35 + pulse * 0.3); br = 0.75 + flow * pulse * 1.2;
    } else {
      p.xz = rot(spin) * p.xz;
      float face = mix(0.35, 1.0, smoothstep(-0.5, 0.45, p.z));
      float tw = 0.75 + 0.25 * sin(t * 2.0 + a * 40.0);
      vec3 paper = mix(vec3(0.75, 0.85, 1.0), mix(c1, c2, a), 0.45);
      if (k == 3) {                    // a copy: a flash, and it is gone
        float q = uStory.y - c, fl = exp(-pow(q * 12.0, 2.0)), gone = smoothstep(0.0, 0.06, q);
        p *= 1.0 + fl * 0.05;
        col = mix(paper, vec3(1.0, 0.9, 0.7), clamp(fl * 1.5, 0.0, 1.0)); br = (0.5 * tw + fl * 3.2) * (1.0 - gone) * face;
      } else if (k == 0) { col = paper; br = 0.46 * tw * face; }
      else { col = mix(c1, c2, a) * 0.6; br = 0.04; }
    }
  } else if (f == 48) {               // story (JobScanner): the filters, a funnel. uStory.z: how many filters are on (0-5,
    // ring after ring; a filter coming on catches more and more of its jobs); uStory.w: the list at the bottom lights (0-1)
    float spin = t * 0.25;
    if (k == 0) {
      float v = fract(t * 0.14 + a);                      // 0 at the top, 1 at the spout
      float y = mix(0.95, -0.5, v), R = 0.12 + (y + 0.5) / 1.45 * 0.68;
      float th = c * 6.2831853 + spin + v * 2.4, rr = R * (0.25 + 0.65 * hq(a * 37.0 + c * 11.0));
      float ri = floor(b * 8.0 + 0.5), ringY = 0.72 - ri * 0.26, vr = (0.95 - ringY) / 1.45;
      float onF = ri < 4.5 ? clamp(uStory.z - ri, 0.0, 1.0) : 0.0, hit = step(hq(a * 53.0 + 1.3), onF);
      float e = hit * clamp((v - vr) * 5.0, 0.0, 1.0);
      rr += e * 0.75; y = mix(y, ringY - e * 0.2, hit * step(vr, v));
      p = vec3(cos(th) * rr, y, sin(th) * rr);
      float face = mix(0.45, 1.0, smoothstep(-0.6, 0.5, p.z));
      col = mix(mix(vec3(0.85, 0.92, 1.0), mix(c1, c2, a), 0.4), vec3(1.0, 0.22, 0.16), e);
      br = 0.6 * (1.0 - e * 0.9) * face * smoothstep(0.0, 0.05, v) * (1.0 - smoothstep(0.93, 1.0, v));
    } else if (k == 1) {               // a ring: it lights as its filter comes on
      float ri = floor(b * 8.0 + 0.5), onF = clamp(uStory.z - ri, 0.0, 1.0);
      p.xz = rot(spin * 0.5) * p.xz;
      float g = exp(-fract(a - t * 0.2) * 4.0);
      col = mix(mix(c1, c2, ri / 4.0), vec3(1.0), 0.2 + g * 0.3 * onF); br = 0.2 + onF * (0.6 + g * 1.0);
    } else if (k == 2) {               // the list: what is left, best first
      float row = floor(b * 8.0 + 0.5), lit = clamp(uStory.w * 5.0 - row, 0.0, 1.0), g = sweep(a, 0.3);
      col = mix(mix(c1, c2, row / 4.0), vec3(1.0), 0.25 + g * 0.4); br = (0.1 + lit * (1.1 - row * 0.12)) * (1.0 + g * 0.6);
    } else if (k == 3) { p.xz = rot(spin * 0.5) * p.xz; col = mix(c1, c2, 0.5) * 0.7; br = 0.06; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 49) {               // story (JobScanner): a CV tailored to one job. uStory.y: its lines move into the
    // order the job cares about, and the skills it asks for light up (0-1); uStory.z: each line is checked, top down (0-1)
    vec3 paper = mix(vec3(0.86, 0.9, 1.0), c1, 0.12);
    float scan = step(0.001, uStory.z) * (1.0 - step(0.999, uStory.z)), sy = mix(0.27, -0.24, uStory.z);
    if (k == 4) {
      float sk = step(0.5, c), org = floor(b * 16.0 + 0.5), tgt = floor((c - sk * 0.5) * 16.0 + 0.5);
      float sg = clamp(uStory.y * 1.6 - org * 0.06, 0.0, 1.0), e = sg * sg * (3.0 - 2.0 * sg);
      float y0 = 0.24 - org * 0.05, y1 = 0.24 - tgt * 0.05, off = p.y - y0, arc = sin(3.14159265 * e);
      p.y = mix(y0, y1, e) + off; p.x += arc * 0.05 * sign(y1 - y0 + 0.0001); p.z += arc * 0.08;
      float lit = sk * smoothstep(0.35, 0.8, uStory.y), g = exp(-pow((p.y - sy) * 18.0, 2.0)) * scan;
      col = mix(mix(paper, mix(c1, c2, a), lit * 0.85), vec3(1.0), g * 0.6); br = (0.55 + lit * 0.7) * (1.0 + g * 1.6);
    } else if (k == 5) {               // the check by each line, as the scan passes it
      float sl = floor(b * 16.0 + 0.5), on = smoothstep(0.04 + sl * 0.1, 0.1 + sl * 0.1, uStory.z);
      col = mix(c1, vec3(1.0), 0.3); br = on * 1.5;
    } else if (k == 6) {
      float lit = c * smoothstep(0.4, 0.85, uStory.y);
      col = mix(paper, mix(c1, c2, b * 2.0), lit); br = 0.4 + lit * 0.9;
    } else if (k == 7) { col = mix(c1, c2, a) * 0.6; br = 0.035; }
    else { col = k == 3 ? mix(c1, c2, 0.5) : paper; br = k == 1 ? 0.5 : k == 2 ? 0.75 : 0.85; }
  // ---- Icontact's explainer (stories/icontact.js): begin, effects 78-81 ----
  } else if (f == 78) {               // story (Icontact): a call as you see it (Shapes.icCall). uStory.y: the spot your eyes
    // are on is marked (0-1); uStory.z: the gap from it up to the camera is drawn (0-1); uStory.x: so nobody gets
    // eye contact (0-1: the mark, the gap and the camera turn red)
    float seen = clamp(uStory.y, 0.0, 1.0), gap = clamp(uStory.z, 0.0, 1.0), bad = clamp(uStory.x, 0.0, 1.0);
    vec3 RED = vec3(1.0, 0.16, 0.15);
    if (k == 1) { float g = sweep(a, 0.11); col = mix(vec3(0.6, 0.68, 0.9), c1, 0.3 + g * 0.3); br = 0.36 + g * 0.35; }
    else if (k == 2) {
      float pl = 0.6 + 0.4 * sin(t * 4.2);
      col = mix(mix(c2, vec3(1.0), 0.3), RED, bad); br = (a < 0.5 ? 1.5 : 0.6) * (0.55 + gap * pl * 1.1);
    } else if (k == 3) { col = mix(vec3(0.74, 0.82, 1.0), c1, 0.3); br = 0.5 + 0.08 * sin(t * 1.4 + p.y * 9.0); }
    else if (k == 4) {
      vec2 o2 = vec2(0.0, 0.22); float pop = seen * (1.0 + 0.3 * sin(3.14159265 * seen));
      p.xy = o2 + rot(t * 0.5) * (p.xy - o2) * pop * (1.0 + 0.05 * sin(t * 5.0));
      col = mix(mix(c1, vec3(1.0), 0.5), RED, bad * 0.85); br = 1.5 * seen;
    } else if (k == 5) {
      float on = step(a, gap), dash = step(0.45, fract(a * 8.0 - t * 0.7));
      float head = exp(-pow((a - gap) * 14.0, 2.0)) * step(0.001, gap) * (1.0 - step(0.999, gap));
      col = mix(mix(c2, vec3(1.0), 0.35), RED, bad); br = on * (0.3 + dash * 0.9) + head * 2.0;
    } else if (k == 6) { col = b > 0.3 ? vec3(1.0, 0.25, 0.25) : mix(vec3(0.7, 0.78, 0.95), c1, 0.3); br = b > 0.05 ? 0.6 : 0.4; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 79) {               // story (Icontact): a face as the tracker sees it, 478 points (Shapes.icFace).
    // uStory.x: the head turns away (an angle); uStory.y: how much of the face is still to be found (1 none of it yet,
    // 0 all of it: the points are found from the top of the face down); uStory.z: only the two eyes are Icontact's to
    // change (0-1: they are boxed, and the rest dims)
    float reg = floor(b * 8.0 + 0.5), eye = reg > 0.5 && reg < 2.5 ? 1.0 : 0.0, only = clamp(uStory.z, 0.0, 1.0);
    float got = clamp(1.0 - uStory.y, 0.0, 1.0), s = got * 1.14 - 0.06, found = smoothstep(c - 0.03, c + 0.01, s);
    float near = exp(-pow((c - s) * 13.0, 2.0)) * step(0.001, got) * (1.0 - step(0.999, got));
    float dim = mix(1.0, mix(0.2, 1.0, eye), only);
    if (k == 1) {
      float tw = pow(0.5 + 0.5 * sin(t * (1.4 + a * 2.2) + a * 40.0), 6.0);
      col = mix(mix(vec3(0.78, 0.86, 1.0), c1, 0.3), mix(c2, vec3(1.0), 0.45), eye);
      col = mix(col, vec3(1.0), near * 0.6);
      br = (0.1 + found * (0.7 + tw * 0.55) * (reg > 1.5 && reg < 2.5 ? 1.5 : 1.0) + near * 1.8) * dim * (1.0 + eye * only * 0.7);
    } else if (k == 2) { col = mix(vec3(0.5, 0.6, 0.86), c1, 0.3); br = (0.04 + found * 0.2 + near * 0.7) * dim; }
    else if (k == 3) { float g = exp(-fract(a - t * 0.3) * 5.0); col = mix(c2, vec3(1.0), 0.4 + g * 0.4); br = only * (0.6 + g * 1.5); }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
    p.xz = rot(uStory.x) * p.xz;
  } else if (f == 80) {               // story (Icontact): two eyes (Shapes.icEyes). uStory.xy: where they really look, to
    // the right and up (1: about 30 degrees); uStory.z: how much of that Icontact turns back (0-1); uStory.w: how
    // open they are (1 open, 0 shut). uPipe, here the eye model's stage: 0-1 the patch it is given is boxed; 1-2
    // the pixels it moves show, and a faint ring where the iris really is; 2-3 the reflection is picked out; 3-4
    // all of that goes again
    float side = c < 0.5 ? -1.0 : 1.0, open = clamp(uStory.w, 0.05, 1.0), turn = clamp(uStory.z, 0.0, 1.0);
    vec2 ctr = vec2(side * 0.52, 0.0), SH = vec2(0.17, 0.115);
    vec2 real = uStory.xy + vec2(sin(t * 1.3), cos(t * 1.7)) * 0.012, look = real * (1.0 - turn);
    float gone = 1.0 - clamp(uPipe - 3.0, 0.0, 1.0);
    float boxed = clamp(uPipe, 0.0, 1.0) * gone, moving = clamp(uPipe - 1.0, 0.0, 1.0) * gone, refl = clamp(uPipe - 2.0, 0.0, 1.0) * gone;
    // (the lids follow the gaze: lower when the eyes look down)
    float up = 0.2 * (1.0 + 0.32 * look.y) * open, lo = 0.14 * (1.0 - 0.25 * look.y) * open;
    vec2 q = p.xy - ctr;
    if (k == 1 || k == 2 || k == 5 || k == 9) {
      if (k != 9) q += look * SH;
      if (k == 1) { col = mix(mix(c1, c2, a), vec3(1.0), 0.12 + 0.2 * turn); br = (0.62 + 0.3 * sin(b * 100.5 + t * 0.4)) * (0.8 + 0.5 * turn); }
      else if (k == 2) { col = mix(c1, vec3(0.6, 0.7, 1.0), 0.5); br = a > 0.9 ? 0.9 : 0.04; }
      else if (k == 5) {
        vec2 hc = look * SH + vec2(0.055, 0.06);
        q = hc + (q - hc) * (1.0 + refl * 0.5 * (0.6 + 0.4 * sin(t * 6.0)));
        col = vec3(1.0); br = 2.0 + refl * 2.2;
      } else { col = vec3(0.8, 0.86, 1.0); br = 0.07; }
      float ld = pow(max(0.0, 1.0 - q.x * q.x / 0.16), 0.85);
      if (q.y > up * ld + 0.004 || q.y < -lo * ld - 0.004) br = 0.0;
    } else if (k == 3 || k == 4) {
      float ld = pow(max(0.0, 1.0 - q.x * q.x / 0.16), 0.85);
      q.y = k == 3 ? up * ld + (b - 0.5) * 0.022 : -lo * ld + (b - 0.5) * 0.01;
      col = mix(c2, vec3(1.0), 0.35); br = k == 3 ? 1.0 : 0.6;
    } else if (k == 6) { q.y += look.y * 0.02 - (1.0 - open) * 0.03; col = mix(c2, c1, a * 0.4); br = 0.3 + 0.4 * a; }
    else if (k == 7) {
      float g = exp(-fract(a - t * 0.22 - side * 0.25) * 6.0);
      col = mix(c1, vec3(1.0), 0.45 + g * 0.4); br = boxed * (0.5 + g * 1.5);
    } else if (k == 8) {
      // (a pixel is fetched from where the iris really is, and laid where the iris is shown)
      float ph = fract(t * 0.8 + a * 7.0 + b), e = ph * ph * (3.0 - 2.0 * ph);
      q += mix(real, look, e) * SH;
      float ld = pow(max(0.0, 1.0 - q.x * q.x / 0.16), 0.85);
      col = mix(c1, vec3(1.0), 0.6);
      br = moving * sin(3.14159265 * ph) * 1.5 * smoothstep(0.01, 0.05, length((real - look) * SH));
      if (q.y > up * ld || q.y < -lo * ld) br = 0.0;
    } else if (k == 10) {
      q += real * SH;
      col = vec3(1.0, 0.45, 0.4);
      br = moving * 0.9 * step(0.5, fract(b * 14.0 + t * 0.2)) * smoothstep(0.01, 0.05, length((real - look) * SH));
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
    p.xy = ctr + q;
  } else if (f == 81) {               // story (Icontact): its training data, a wall of rendered eyes (Shapes.icWall).
    // uStory.x: how many pictures are in (one per unit); uStory.y: a clock on which each eye looks another of its
    // eight ways (a step per unit); uStory.z: the model turns every one of them to the camera (0-1)
    float idx = floor(b * 64.0 + 0.5), rank = floor(c * 64.0 + 0.5);
    vec2 ctr = vec2((mod(idx, 5.0) - 2.0) * 0.37, (3.0 - floor(idx / 5.0)) * 0.26);
    float on = k == 7 ? 1.0 : clamp(uStory.x - rank, 0.0, 1.0), pop = on * (1.0 + 0.3 * sin(3.14159265 * on));
    float st = uStory.y + hq(idx * 1.7) * 8.0, g0 = floor(st), fr = smoothstep(0.0, 0.3, st - g0);
    float ja = mod(g0 + idx * 3.0, 8.0), jb = mod(g0 + 1.0 + idx * 3.0, 8.0);
    vec2 da = ja < 0.5 ? vec2(0.0) : vec2(cos(ja * 0.8976), sin(ja * 0.8976));
    vec2 db = jb < 0.5 ? vec2(0.0) : vec2(cos(jb * 0.8976), sin(jb * 0.8976));
    float tz = clamp(uStory.z * 1.5 - hq(idx * 4.3) * 0.5, 0.0, 1.0); tz = tz * tz * (3.0 - 2.0 * tz);
    vec2 look = mix(da, db, fr) * (1.0 - tz);
    float hue = hq(idx * 2.9 + 0.4);
    vec3 iris = hue < 0.4 ? vec3(0.62, 0.36, 0.16) : hue < 0.6 ? vec3(0.3, 0.55, 1.0) : hue < 0.78 ? vec3(0.35, 0.8, 0.5)
      : hue < 0.9 ? vec3(0.6, 0.66, 0.74) : vec3(0.8, 0.6, 0.25);
    float up = 0.055 * (1.0 + 0.3 * look.y), lo = 0.042 * (1.0 - 0.25 * look.y);
    vec2 q = p.xy - ctr;
    if (k == 4 || k == 5) {
      q += look * vec2(0.05, 0.026);
      float ld = pow(max(0.0, 1.0 - q.x * q.x / 0.013225), 0.85);
      col = k == 4 ? mix(iris, vec3(1.0), 0.15 + tz * 0.25) : vec3(0.85, 0.9, 1.0);
      br = k == 4 ? (a > 0.92 ? 1.0 : 0.6) * (1.0 + tz * 0.6) : 0.5;
      if (q.y > up * ld + 0.002 || q.y < -lo * ld - 0.002) br = 0.0;
    } else if (k == 2 || k == 3) {
      q.y *= k == 2 ? up / 0.055 : lo / 0.042;
      col = vec3(0.86, 0.9, 1.0); br = k == 2 ? 0.8 : 0.5;
    } else if (k == 1) { col = mix(vec3(0.5, 0.58, 0.8), c1, 0.3 + tz * 0.4); br = 0.3 + tz * 0.35; }
    else if (k == 6) { col = vec3(0.95, 0.86, 0.62); br = 0.75; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
    p.xy = ctr + q * pop; br *= on;
  // ---- Icontact's explainer: end ----
  } else if (f == 50) {               // story (HotelOps): the pilot hotel, floor by floor (Shapes.floors). uStory.x: the
    // hotel's clock, in hours (guests come and go on it); uStory.y: the waste, empty rooms cooled anyway (0-1), then
    // alerts nobody sees, in red (1-2); uStory.z: one system sees every room (0-1: a scan rises through the floors,
    // and behind it every device reports and every room shows what it is); uStory.w: one room, A-318 (0-1: found,
    // the rest dim; 1-2: put right, in eco; 2-3: the rest come back, and it stays put right)
    float room = floor(a * 255.0 + 0.5), fl = floor(b * 8.0 + 0.5);
    float hr = uStory.x + hq(room * 1.7) * 30.0, stay = floor(hr / (9.0 + hq(room * 2.3) * 20.0));
    float occ = step(0.42, hq(room * 3.1 + stay * 7.3));
    float oos = room == 29.0 || room == 88.0 || room == 137.0 ? 1.0 : 0.0;   // out of order: A-204, A-411, B-108
    occ *= 1.0 - oos;
    float wr = hq(room * 5.9 + 0.3), waste = (1.0 - occ) * (1.0 - oos) * step(wr, uStory.y) * step(wr, 0.55);
    float alarm = waste * step(hq(room * 8.1 + 0.7), uStory.y - 1.0);
    float sy = uStory.z * 1.5 - 0.62, seen = smoothstep(p.y + 0.02, p.y - 0.02, sy - 0.04);
    float scan = exp(-pow((p.y - sy) * 16.0, 2.0)) * step(0.001, uStory.z) * (1.0 - step(0.999, uStory.z));
    float me = room == 69.0 ? 1.0 : 0.0, foc = clamp(uStory.w, 0.0, 1.0) * (1.0 - clamp(uStory.w - 2.0, 0.0, 1.0)), fixd = clamp(uStory.w - 1.0, 0.0, 1.0);
    if (me > 0.5) { waste = max(waste, foc * (1.0 - fixd)); occ *= 1.0 - foc; alarm = 0.0; }
    float dim = mix(1.0, mix(0.16, 1.0, me), foc * (k == 5 ? 0.0 : 1.0));
    vec3 ICE = vec3(0.3, 0.82, 1.0), RED = vec3(1.0, 0.13, 0.11), WARM = mix(c1, vec3(1.0, 0.95, 0.82), 0.35), COOL = vec3(0.17, 0.24, 0.42);
    float blink = 0.55 + 0.45 * sin(t * 9.0 + room);
    vec3 sc = mix(mix(COOL, WARM, occ), ICE, waste);
    sc = mix(sc, RED, alarm * blink);
    sc = mix(sc, mix(c2, vec3(0.4), 0.3), oos);
    if (k == 1) {                      // a room's edge: faint, and red while its alert waits
      float flag = waste * seen * (0.6 + 0.4 * sin(t * 6.0 + room)) + me * foc * (1.0 - fixd) * (0.5 + 0.5 * sin(t * 7.0));
      col = mix(mix(vec3(0.5, 0.56, 0.74), sc, 0.5), RED, clamp(flag * (1.0 - me * fixd), 0.0, 1.0));
      col = mix(col, mix(c1, vec3(1.0), 0.3), me * fixd);
      br = (0.1 + seen * 0.1 + flag * 1.4 + alarm * blink * 1.0 + me * foc * 1.2 + scan * 1.0) * dim;
    } else if (k == 2) {               // its light: who is in, or the cooling nobody needs
      col = mix(sc, vec3(1.0), scan * 0.4 + me * foc * 0.2);
      br = (0.045 + occ * 0.62 + waste * (0.82 + 0.18 * sin(t * 2.0 + room)) + alarm * blink * 1.0 + oos * 0.3 + scan * 0.7) * dim;
      if (me > 0.5) { br += foc * 0.7 * (1.0 - fixd); col = mix(col, mix(vec3(0.3, 0.9, 0.62), c1, 0.25), fixd); br = mix(br, 0.55, fixd); }
    } else if (k == 4) {               // its devices: each reports now and then, once the system sees it
      float dv = floor(c * 8.0 + 0.5), ph = hq(room * 7.0 + dv * 13.0);
      float rep = pow(0.5 + 0.5 * sin(t * (1.6 + ph * 1.8) + ph * 40.0), 18.0) * seen;
      col = mix(mix(vec3(0.6, 0.9, 1.0), c1, dv / 6.0), vec3(1.0), 0.3 + rep * 0.5); br = (0.06 + seen * 0.12 + rep * 2.6 + scan) * dim;
    } else if (k == 3) {               // the floors and the corridors: a light runs along each, once seen
      float g = exp(-fract(a - t * 0.25 - fl * 0.13) * 7.0) * seen;
      col = mix(mix(vec3(0.55, 0.62, 0.85), mix(c1, c2, 0.5), 0.35), vec3(1.0), g * 0.4 + scan * 0.5); br = (0.13 + g * 0.55 + scan * 1.4) * mix(dim, 1.0, 0.4);
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 51) {               // story (HotelOps): the cleaning board (Shapes.board). uStory.x: the hotel's clock (the
    // board runs at 0.45 of it: each card moves on a column every unit, Dirty, Pick-up, Clean, Inspected, and then a new
    // card comes in; phased so that the top card has just come in when it explains itself, 52.4 beats in);
    // uStory.y: the top card explains itself, the rest dim (0-1)
    float row = floor(b * 8.0 + 0.5), hi = (1.0 - step(0.5, row)) * uStory.y;
    float dimR = mix(1.0, row < 0.5 ? 1.0 : 0.3, uStory.y);
    if (k == 3 || k == 4 || k == 6) {
      float ph = mod(uStory.x * 0.45 + row * 1.37 + 3.99, 5.0), st = floor(ph), hop = smoothstep(0.72, 1.0, ph - st), colp = st + hop, vis = 1.0;
      if (st > 3.5) { colp = -0.25 * (1.0 - hop); vis = hop; } else if (st > 2.5) { colp = 3.0 + hop * 0.25; vis = 1.0 - hop; }
      p.x += colp * 0.46; p.y += sin(3.14159265 * hop) * 0.025 * step(st, 2.5);
      float cc = clamp(colp, 0.0, 3.0);
      vec3 cs = cc < 1.0 ? mix(vec3(1.0, 0.36, 0.3), c1, cc) : cc < 2.0 ? mix(c1, vec3(0.35, 0.8, 1.0), cc - 1.0) : mix(vec3(0.35, 0.8, 1.0), vec3(0.4, 1.0, 0.62), cc - 2.0);
      float arrive = sin(3.14159265 * hop);
      if (k == 3) { col = mix(cs, vec3(1.0), 0.25 + hi * 0.3); br = (0.5 + arrive * 0.8 + hi * 0.8) * vis * dimR; }
      else if (k == 4) { col = mix(vec3(0.85, 0.9, 1.0), cs, 0.3); br = (c < 0.06 ? 0.8 : 0.42) * (1.0 + hi * 0.6) * vis * dimR; }
      else { vec3 pc = row < 1.5 ? vec3(1.0, 0.25, 0.22) : row < 3.5 ? c1 : vec3(0.55, 0.62, 0.8); col = pc; br = (1.1 + hi * 0.8) * vis * dimR; }
    } else if (k == 1) { float g = sweep(a, 0.08); col = mix(vec3(0.45, 0.52, 0.72), mix(c1, c2, b * 2.0), 0.3); br = 0.22 + g * 0.25; }
    else if (k == 2) { col = mix(c1, c2, b * 2.0); br = 0.85; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 52) {               // story (HotelOps): the camera wall (Shapes.cams). uStory.y: the main lobby's camera
    // picked, the rest dim (0-1); uStory.z: the privacy blur on every camera (0-1); uStory.w: the lobby's camera
    // unmasked (0-1)
    float cam = floor(b * 8.0 + 0.5), un = cam < 0.5 ? uStory.w : 0.0, bl = uStory.z * (1.0 - un);
    float pick = mix(1.0, cam < 0.5 ? 1.0 : 0.14, uStory.y);
    if (k == 2) {
      vec2 j = vec2(hq(a * 91.0 + c * 7.0) - 0.5, hq(c * 53.0 + a * 3.0) - 0.5);
      p.xy += j * bl * vec2(0.13, 0.08) + vec2(sin(t * 0.9 + a * 30.0), cos(t * 0.7 + c * 30.0)) * 0.006 * bl;
      col = mix(mix(vec3(0.78, 0.85, 1.0), mix(c1, c2, cam / 5.0), 0.3), vec3(0.45, 0.5, 0.66), bl * 0.6);
      br = (0.62 - bl * 0.3 + un * 0.25) * pick;
    } else if (k == 1) { col = mix(vec3(0.5, 0.56, 0.74), mix(c1, vec3(1.0), 0.2), un); br = (0.32 + un * 0.7) * pick; }
    else if (k == 3) { col = vec3(1.0, 0.16, 0.14); br = (0.4 + 1.6 * step(0.5, fract(t * 0.8 + cam * 0.17))) * pick; }
    else if (k == 4) { col = vec3(0.8, 0.85, 0.95); br = 0.35 * pick; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 53) {               // story (HotelOps): three hotels and a hospital (Shapes.sites). uStory.w: their lights
    // come on, building after building (0-4)
    float s = floor(b * 8.0 + 0.5), on = clamp(uStory.w - s, 0.0, 1.0);
    if (k == 2) {
      float lit = step(0.3, hq(a * 61.0 + floor(t * 0.5 + a * 9.0) * 3.0)), tw = 0.8 + 0.2 * sin(t * 3.0 + a * 50.0);
      col = mix(vec3(0.3, 0.38, 0.6), s > 2.5 ? mix(vec3(0.75, 0.95, 1.0), c1, 0.2) : mix(c1, vec3(1.0, 0.95, 0.85), 0.3), on);
      br = (0.1 + on * lit * 0.95 * tw);
    } else if (k == 3) { float pl = 0.75 + 0.25 * sin(t * 2.4); col = mix(vec3(1.0, 0.2, 0.25), vec3(1.0), 0.15); br = 0.25 + on * 1.6 * pl; }
    else if (k == 1) { col = mix(vec3(0.55, 0.62, 0.85), mix(c1, c2, s / 3.0), 0.45 * on); br = 0.3 + on * 0.35; }
    else if (k == 4) { col = mix(c1, c2, a) * 0.7; br = 0.3; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 54) {               // story (logistics): nine sources, each its own kind of window (Shapes.doors).
    // uStory.x: how many windows are open (one per unit); uStory.y: they answer (0-1: a line of light reads down
    // each window, at its own pace); uStory.z: the guards on two of them (0-1); uStory.w: the strain (0-1, amber
    // then red), and from 1 to 2 a change: what the windows show jumps, one window after another.
    // (Values past their range count as the range's end, so the clocks' can come in while this still shows.)
    float w = floor(b * 16.0 + 0.5), rank = floor(c * 16.0 + 0.5), ans = clamp(uStory.y, 0.0, 1.0);
    float on = k == 5 ? 1.0 : clamp(uStory.x - rank, 0.0, 1.0), pop = on * (1.0 + 0.3 * sin(3.14159265 * on));
    vec2 ctr = vec2((mod(w, 3.0) - 1.0) * 0.6, (1.0 - floor(w / 3.0)) * 0.52);
    float st = uStory.w > 1.0 ? 0.0 : clamp(uStory.w, 0.0, 1.0), chg = clamp(uStory.w - 1.0, 0.0, 1.0);
    vec3 warm = mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.16, 0.14), clamp(st * 2.0 - 1.0, 0.0, 1.0));
    float ty = (w == 1.0 || w == 5.0 || w == 6.0) ? 1.0 : w > 6.5 ? 2.0 : 0.0;
    vec3 cc = ty < 0.5 ? c1 : ty < 1.5 ? mix(c2, vec3(0.75, 0.85, 1.0), 0.45) : mix(vec3(0.55, 1.0, 0.85), c1, 0.3);
    float grd = (w == 2.0 || w == 5.0) ? uStory.z : 0.0;
    if (k != 5) {
      p.xy = ctr + (p.xy - ctr) * pop;
      p.xy += vec2(hq(w * 3.0 + floor(t * 30.0)) - 0.5, hq(w * 5.0 + floor(t * 30.0) + 7.0) - 0.5) * st * st * 0.012;
    }
    if (k == 2) {
      float pace = 0.22 + hq(w * 1.7) * 0.2, rd = fract(t * pace + hq(w * 3.3)) * 1.4 - 0.2, g = exp(-pow((a - rd) * 7.0, 2.0)) * ans * (1.0 - grd);
      float cw = chg * 1.5 - w / 9.0 * 0.9, jump = chg > 0.0 && chg < 1.0 ? exp(-pow((cw - 0.1) * 9.0, 2.0)) : 0.0;
      p.x += (hq(a * 37.0 + w) - 0.5) * 0.07 * jump;
      col = mix(mix(vec3(0.6, 0.66, 0.8), cc, 0.35 + 0.65 * ans), vec3(1.0), g * 0.7);
      col = mix(col, warm, max(st, jump) * 0.85);
      br = (0.34 + 0.4 * ans + g * 1.9 + jump * 1.2) * on * (1.0 - grd * 0.7);
    } else if (k == 1) { col = mix(mix(vec3(0.5, 0.56, 0.74), cc, 0.5), warm, st * 0.8); br = (0.5 + 0.25 * ans) * on; }
    else if (k == 3) { col = mix(vec3(0.8, 0.85, 0.95), warm, st * 0.6); br = 0.4 * on; }
    else if (k == 4) { col = mix(vec3(1.0, 0.72, 0.2), vec3(1.0), 0.15 + 0.2 * sin(t * 4.0 + w)); br = uStory.z * on * (1.3 + 0.5 * sin(t * 5.0 + w)); }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 55) {               // story (logistics): two clocks, the port's own and UTC (Shapes.clocks). uStory.x: the
    // port's clock, in hours; uStory.y: the other clock, in hours; uStory.z: the other clock is wrong (0, in red) or
    // put right (1); uStory.w: the link from the first to the second is lit (0-1). (Both past 1 count as 1.)
    float which = floor(c * 8.0 + 0.5), hrs = which < 0.5 ? uStory.x : uStory.y, okk = clamp(uStory.z, 0.0, 1.0), lnk = clamp(uStory.w, 0.0, 1.0);
    vec2 ctr = vec2(which < 0.5 ? -0.5 : 0.5, 0.0);
    vec3 tint = which < 0.5 ? mix(c1, vec3(1.0), 0.25) : mix(vec3(1.0, 0.2, 0.16), mix(vec3(0.3, 0.95, 0.62), c1, 0.35), okk);
    if (k == 1 || k == 2) {
      float ang = (k == 1 ? fract(hrs) : fract(hrs / 12.0)) * 6.2831853, cs = cos(ang), sn = sin(ang);
      vec2 q = p.xy - ctr; p.xy = ctr + vec2(q.x * cs + q.y * sn, -q.x * sn + q.y * cs);
      col = mix(tint, vec3(1.0), 0.55); br = k == 1 ? 1.15 : 1.35;
    } else if (k == 0) { float g = exp(-fract(a - t * 0.08 - which * 0.5) * 5.0); col = mix(tint, vec3(1.0), g * 0.5); br = 0.5 + g * 1.1; }
    else if (k == 3) {
      float d = abs(fract(a - fract(hrs / 12.0) + 0.5) - 0.5), near = exp(-d * d * 900.0);
      col = mix(mix(vec3(0.7, 0.75, 0.9), tint, 0.4), vec3(1.0), near); br = (b > 0.9 ? 0.9 : 0.5) + near * 1.6;
    } else if (k == 4) { col = a > 0.5 ? vec3(1.0) : tint * 0.6; br = a > 0.5 ? 1.4 : 0.06; }
    else if (k == 5) { float g = exp(-fract(t * 0.45 - a) * 5.0); col = mix(c1, vec3(1.0), 0.3 + g * 0.5); br = lnk * (0.25 + g * 1.5); }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 56) {               // story (logistics): the globe (Shapes.globe) with every port on its own clock. uStory.x:
    // how far it has turned; uStory.w: the time zones show (0-1, from the west), then the routes and their ships
    // take their place (1-2). Noon is a band of light that moves west with the reel's clock.
    // (uStory.y and z are left alone: the clocks keep their hands and their state there, so this and the clocks
    // can follow each other.)
    float lon = atan(p.x, p.z), zf = lon / 0.2617994 + 12.0, zone = floor(zf);
    float zin = clamp(uStory.w, 0.0, 1.0), rts = clamp(uStory.w - 1.0, 0.0, 1.0);
    float show = clamp(zin * 1.6 - zone / 24.0 * 0.6, 0.0, 1.0) * (1.0 - rts);
    float dl = lon - (12.0 - mod(2.0 + (t - 54.4) * 1.46, 24.0)) * 0.2617994; dl = atan(sin(dl), cos(dl));
    float noon = exp(-dl * dl * 9.0) * show;
    if (k == 0) {
      vec3 base = mix(c1, c2, clamp(b * 1.3 - 0.15, 0.0, 1.0)), zc = mod(zone, 2.0) < 0.5 ? mix(c1, vec3(1.0), 0.25) : mix(c2, vec3(0.2, 0.3, 0.9), 0.3);
      col = mix(mix(base, zc, show * 0.85), vec3(1.0, 0.93, 0.75), noon * 0.75); br = 0.66 + noon * 1.1;
    } else if (k == 2) {              // the dust settles on the lines between the zones
      float sl = (floor(zf + 0.5) - 12.0) * 0.2617994;
      p.xz = mix(p.xz, vec2(sin(sl), cos(sl)) * length(p.xz), show);
      col = mix(c2 * 0.7, mix(c1, vec3(1.0), 0.45), show); br = 0.15 + show * 0.42 + noon * 0.5;
    } else if (k == 1) {
      float head = fract(t * 0.09 + b * 5.37), d = head - a; d += step(d, 0.0);
      float g = exp(-d * 9.0);
      col = mix(c1 * 0.8, vec3(1.0, 0.95, 0.8), g); br = (0.16 + g * 2.6) * mix(0.2, 1.0, rts);
    } else { col = mix(vec3(1.0, 0.78, 0.4), vec3(1.0), noon); br = 0.7 + 2.0 * pow(0.5 + 0.5 * sin(t * 2.2 + a * 31.0), 6.0) + noon * 2.0 + show * 0.6; }
    p.xz = rot(uStory.x) * p.xz;
  } else if (f == 57) {               // story (logistics): one sailing, from the side (Shapes.sail). uStory.z: where the ship
    // is (1 the port of loading, 2 the stop on the way, 3 the port of discharge, where it has arrived);
    // uStory.w: its boxes come on board, one after another (1-2); then the stop on the way is taken for the arrival,
    // in red (2-3), and that is put right (3-4). (Both start at 1, and x and y are left alone, so that this can
    // follow the clocks, whose last values are 1 there.)
    float gap = 0.66, s = clamp(uStory.z - 1.0, 0.0, 2.0), sx = s * gap, bob = sin(t * 1.5 + s * 4.0) * 0.004, lq = uStory.w - 1.0;
    float wrong = clamp(lq - 1.0, 0.0, 1.0) * (1.0 - clamp(lq - 2.0, 0.0, 1.0)), arrived = smoothstep(1.92, 2.0, s);
    vec3 RED = vec3(1.0, 0.16, 0.14), GOOD = mix(vec3(0.3, 0.95, 0.62), c1, 0.3);
    if (k == 4) { p.x += sx; p.y += bob; col = mix(vec3(0.85, 0.9, 1.0), c1, 0.3); br = 0.34; }
    else if (k == 5) {
      float idx = floor(c * 16.0 + 0.5), onb = clamp(clamp(lq, 0.0, 1.0) * 9.0 - idx, 0.0, 1.0), e = onb * onb * (3.0 - 2.0 * onb);
      p.x += sx; p.y += bob + (1.0 - e) * 0.16;
      col = a > 0.5 ? mix(vec3(1.0, 0.8, 0.3), vec3(1.0), 0.2) : mix(c2, vec3(0.7, 0.8, 1.0), hq(idx * 3.7) * 0.7);
      br = (a > 0.5 ? 0.95 + 0.3 * sin(t * 4.0) : 0.36) * e;
    } else if (k == 1) {
      float stern = sx - gap - 0.26, wake = exp(-max(0.0, stern - p.x) * 6.0) * step(p.x, stern) * step(b, 0.05) * step(0.02, s);
      p.y += sin(p.x * 9.0 + t * 1.2 + b * 30.0) * 0.008;
      col = mix(mix(c2, vec3(0.2, 0.3, 0.6), 0.3), vec3(1.0), wake * 0.6); br = 0.2 * (1.0 - b * 1.3) + wake * 0.7;
    } else if (k == 2) {
      float port = floor(b * 8.0 + 0.5), reached = clamp((s - port) * 6.0 + 1.0, 0.0, 1.0);
      float bad = port == 1.0 ? wrong : 0.0, done = port == 2.0 ? arrived : 0.0;
      col = mix(mix(mix(vec3(0.55, 0.62, 0.85), mix(c1, vec3(1.0), 0.3), reached), RED, bad), GOOD, done);
      if (c > 0.06) {
        vec2 rc = vec2((port - 1.0) * gap, 0.24);
        p.xy = rc + (p.xy - rc) * (1.0 + (bad + done) * (0.45 + 0.12 * sin(t * 6.0)));
        br = 0.3 + reached * 0.4 + bad * 1.2 + done * 1.0;
      } else br = 0.16 + reached * 0.14 + (bad + done) * 0.12;
    } else if (k == 3) { float passed = step(a, s / 2.0); col = mix(vec3(0.6, 0.66, 0.85), mix(c1, vec3(1.0), 0.4), passed); br = 0.16 + passed * 0.3; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 66) {               // story (AI assistant): the people in customer support and their questions (Shapes.askers).
    // uStory.x: the floor's clock; uStory.y: the questions come, one person after another (0-1), then the strain, in
    // red (1-2); uStory.z: the assistant answers them, a wave from the middle (0-1), and from then on questions come
    // and are answered, each person at their own pace (1-2); uStory.w: the two kinds of question, insurance business
    // picked out (0-1), then the technical ones (1-2), then both (2-3)
    float id = floor(b * 64.0 + 0.5), row = floor(id / 6.0), cl = id - row * 6.0;
    vec2 ctr = vec2((cl - 2.5 + (mod(row, 2.0) > 0.5 ? 0.25 : -0.25)) * 0.31 - 0.02, (2.0 - row) * 0.37);
    float h1 = hq(id * 1.7 + 0.3), h2 = hq(id * 3.1 + 0.9), tech = mod(id + row, 2.0);
    float live = clamp(uStory.z - 1.0, 0.0, 1.0), strain = clamp(uStory.y - 1.0, 0.0, 1.0);
    float dd = length(ctr) / 1.2, wave = smoothstep(dd, dd + 0.18, uStory.z * 1.2);
    float ph = fract(uStory.x * (0.1 + h2 * 0.08) + h1);
    float asks = mix(smoothstep(h1 * 0.86, h1 * 0.86 + 0.1, uStory.y), smoothstep(0.0, 0.04, ph) * (1.0 - smoothstep(0.86, 0.94, ph)), live);
    float done = mix(wave, smoothstep(0.3, 0.36, ph), live);
    float cOn = clamp(uStory.w, 0.0, 1.0);
    float dimK = tech > 0.5 ? cOn * (1.0 - clamp(uStory.w - 1.0, 0.0, 1.0)) : clamp(uStory.w - 1.0, 0.0, 1.0) * (1.0 - clamp(uStory.w - 2.0, 0.0, 1.0));
    float dim = mix(1.0, 0.14, dimK), blink = 0.6 + 0.4 * sin(t * 8.0 + id);
    vec3 AMB = vec3(1.0, 0.62, 0.18), RED = vec3(1.0, 0.13, 0.11), TEC = vec3(0.3, 0.85, 1.0), INS = mix(c1, vec3(1.0), 0.1);
    vec3 qc = mix(mix(AMB, RED, strain), mix(vec3(0.9, 0.92, 1.0), tech > 0.5 ? TEC : INS, cOn), step(0.001, uStory.z));
    if (k == 3 || k == 4 || k == 6) {  // the bubble pops up from its tail, and shakes under the strain
      vec2 an = ctr + vec2(-0.015, -0.01);
      p.xy = an + (p.xy - an) * (0.3 + 0.7 * asks * (2.0 - asks));
      p.xy += vec2(sin(t * 31.0 + id), cos(t * 27.0 + id * 2.0)) * 0.004 * strain;
      if (k == 3) { col = mix(qc, vec3(1.0), done * 0.15); br = asks * (0.62 + done * 0.2 + strain * blink * 0.5) * dim; }
      else if (k == 4) { col = mix(qc, vec3(1.0), 0.3); br = asks * (1.0 - done) * (1.15 + strain * blink * 0.6) * dim; }
      else { col = mix(mix(vec3(0.4, 1.0, 0.7), qc, cOn), vec3(1.0), 0.4); br = asks * done * 1.3 * dim; }
    } else if (k == 1 || k == 2) {     // the person: lit once they have their answer
      float got = done * asks;
      col = mix(mix(vec3(0.5, 0.56, 0.74), RED, strain * 0.35), mix(c1, vec3(1.0), 0.5), got);
      br = (k == 1 ? 0.5 : 0.4) * (0.6 + 0.6 * got) * dim;
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 67) {               // story (AI assistant): the chat (Shapes.chat). uStory.x: how far the talk has got: the
    // first question comes in (0-1), the assistant types (1-2) and writes its answer (2-3), the second question
    // (3-3.5), it types (3.5-4) and writes (4-5)
    float m = floor(b * 8.0 + 0.5), P = uStory.x;
    if (k == 4 || k == 5) {
      float me = m == 0.0 || m == 2.0 ? 1.0 : 0.0, st = m < 0.5 ? 0.15 : m < 1.5 ? 2.0 : m < 2.5 ? 3.0 : 4.0;
      float inn = clamp((P - st) / (me > 0.5 ? 0.4 : 0.22), 0.0, 1.0), e = 1.0 - pow(1.0 - inn, 3.0);
      p.y -= (1.0 - e) * 0.07; p.x += (1.0 - e) * (me > 0.5 ? 0.06 : -0.03);
      if (k == 4) { col = me > 0.5 ? mix(c2, vec3(1.0), 0.3) : mix(c1, vec3(1.0), 0.25); br = 0.7 * e; }
      else {
        float w = me > 0.5 ? e * 1.05 : clamp((P - st) / 0.92, 0.0, 1.0) * 1.05, on = smoothstep(a - 0.015, a + 0.015, w);
        float head = (1.0 - me) * exp(-pow((a - w) * 16.0, 2.0)) * step(w, 1.04);
        col = mix(me > 0.5 ? vec3(1.0, 0.93, 0.97) : vec3(0.88, 0.9, 1.0), vec3(1.0), head); br = (0.62 * on + head * 1.1) * e;
      }
    } else if (k == 6) {
      float st = m < 2.0 ? 2.0 : 4.0, t0 = m < 2.0 ? 1.0 : 3.5;
      float vis = smoothstep(t0, t0 + 0.1, P) * (1.0 - smoothstep(st - 0.06, st, P)), di = floor(a * 3.0 + 0.5);
      p.y += max(0.0, sin(t * 7.0 - di * 0.9)) * 0.028;
      col = mix(c1, vec3(1.0), 0.55); br = vis * 1.2;
    } else if (k == 1) { float g = sweep(a, 0.07); col = mix(vec3(0.5, 0.56, 0.76), mix(c1, c2, a), 0.35); br = 0.3 + g * 0.3; }
    else if (k == 2) { col = mix(c1, c2, 0.5 + 0.5 * sin(t * 1.3)); br = 0.95 + 0.25 * sin(t * 2.6); }
    else if (k == 3) { col = vec3(0.85, 0.88, 1.0); br = 0.6; }
    else if (k == 7) { col = a > 0.99 ? mix(c1, vec3(1.0), 0.3) : vec3(0.5, 0.56, 0.76); br = a > 0.99 ? 0.8 : 0.3; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 68) {               // story (AI assistant): a person's record inside a shield (Shapes.guard). uStory.y: the
    // record is out in the open, its lines hot (0-1); the shield closes round it, from its top down both sides
    // (1-2); the lock shuts (2-3)
    float ex = clamp(uStory.y, 0.0, 1.0), sh = clamp(uStory.y - 1.0, 0.0, 1.0), lk = clamp(uStory.y - 2.0, 0.0, 1.0);
    vec3 HOT = vec3(1.0, 0.36, 0.3), SAFE = mix(c1, vec3(1.0), 0.3);
    if (k == 1 || k == 7) {
      float v = min(a, 1.0 - a) * 2.0, on = smoothstep(v - 0.03, v + 0.03, sh * 1.06);
      float head = exp(-pow((v - sh * 1.06) * 14.0, 2.0)) * step(0.001, sh) * step(sh, 0.999), run = exp(-fract(v - t * 0.22) * 6.0) * lk;
      col = mix(mix(vec3(0.5, 0.56, 0.74), mix(c1, c2, v), on), vec3(1.0), clamp(head + run * 0.5, 0.0, 1.0));
      br = k == 1 ? 0.1 + on * 0.55 + head * 1.6 + run * 0.6 : (0.04 + lk * 0.22 + run * 0.2) * on;
    } else if (k == 4) {
      float jit = ex * (1.0 - sh), bl = 0.7 + 0.3 * sin(t * 7.0 + b * 50.0);
      p.xy += vec2(sin(t * 23.0 + a * 40.0 + b * 60.0), cos(t * 19.0 + a * 31.0)) * 0.004 * jit;
      col = mix(mix(vec3(0.82, 0.86, 1.0), HOT, jit), SAFE, sh); br = 0.55 + jit * bl * 0.8 + sh * 0.15;
    } else if (k == 2) { col = mix(mix(vec3(0.6, 0.66, 0.85), HOT, ex * (1.0 - sh) * 0.6), SAFE, sh * 0.6); br = 0.5; }
    else if (k == 3) { col = mix(vec3(0.8, 0.85, 1.0), SAFE, sh * 0.5); br = 0.7; }
    else if (k == 6) {
      float pop = lk * (1.0 - lk) * 4.0;
      p.xy = vec2(0.0, -0.4) + (p.xy - vec2(0.0, -0.4)) * (1.0 + pop * 0.12);
      col = mix(mix(vec3(0.5, 0.56, 0.74), mix(c2, vec3(1.0), 0.4), lk), vec3(1.0), pop * 0.6); br = 0.12 + lk * 0.8 + pop * 1.0;
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 84) {               // story (turkic-git): the repository's history as a git graph (Shapes.gitgraph); time
    // runs upwards. a: when a point is (0 c. 200 BCE, 1 today); b: its branch (/ 64; the branches of one language
    // group share a colour: floor(branch / 8)). uStory.x: how far the history has been told (the same scale):
    // behind it the graph is lit, each commit flaring as it lands, and ahead of it a faint ghost. uStory.y: what is
    // picked (1-4 a merge and its two lines: Kazan Tatars, Uzbeks, Uyghurs, Kyrgyz; 5 every merge; 6 the archived
    // branch, the Danube Bulgars; 7 one people's line back to the root, the Kazakhs'; 8 the Organization of Turkic
    // States and its members' last centuries) and uStory.w: how far the rest dims for it (0-1). uStory.z: the octopus merge (0-1:
    // four states' links rise and join; 1-2: Uzbekistan joins, then the new name)
    float now = uStory.x, bid = floor(b * 64.0 + 0.5), grp = floor(bid / 8.0 + 0.01), pk = floor(uStory.y + 0.5), foc = uStory.w, zz = uStory.z;
    vec3 gc = grp < 0.5 ? mix(vec3(0.81, 0.83, 0.89), c2, 0.2) : grp < 1.5 ? vec3(0.56, 0.39, 1.0) : grp < 2.5 ? vec3(0.09, 0.67, 0.73) : grp < 3.5 ? vec3(0.92, 0.56, 0.08)
      : grp < 4.5 ? vec3(1.0, 0.2, 0.17) : grp < 5.5 ? vec3(0.19, 0.49, 1.0) : grp < 6.5 ? vec3(0.59, 0.47, 0.26) : vec3(0.21, 0.8, 0.25);
    bool lane = k == 1 || k == 2 || k == 8 || k == 9;
    float inS = 0.0, mid = floor(c * 8.0 + 0.5);
    if (pk > 0.5) {
      if (pk < 4.5) {
        vec2 mb = pk < 1.5 ? vec2(17.0, 10.0) : pk < 2.5 ? vec2(25.0, 16.0) : pk < 3.5 ? vec2(26.0, 48.0) : vec2(21.0, 41.0);
        if (k == 3) inS = mid == pk ? 1.0 : 0.0; else if (lane) inS = bid == mb.x || bid == mb.y ? 1.0 : 0.0;
      } else if (pk < 5.5) inS = k == 3 || k == 8 ? 1.0 : 0.0;
      else if (pk < 6.5) inS = k == 5 || (lane && bid == 9.0) ? 1.0 : 0.0;
      else if (pk < 7.5) inS = lane && (bid == 0.0 || bid == 16.0 || bid == 20.0) ? 1.0 : 0.0;
      else inS = k == 4 ? 1.0 : lane && (bid == 20.0 || bid == 21.0 || bid == 25.0 || bid == 35.0 || bid == 36.0) ? smoothstep(0.6, 0.8, a) : 0.0;
    }
    float sel = mix(1.0, mix(0.13, 1.0, inS), foc), hi = inS * foc;
    // (before the telling starts, a band of light drifts up through the ghost, so that it can be made out)
    float ghost = 0.035 + 0.11 * exp(-pow((a - (fract(t * 0.16) * 1.5 - 0.25)) * 7.0, 2.0)) * (1.0 - smoothstep(0.0, 0.08, now));
    if (k == 1 || k == 3) {            // a branch's line, or a merge's link: a light at its head, and light running up it
      float on = clamp((now - a) / 0.012, 0.0, 1.0), head = exp(-pow((a - now) * 80.0, 2.0)) * smoothstep(0.004, 0.012, now) * step(now, 1.0);
      float run = exp(-fract(a * 7.0 - t * 0.22 + bid * 0.37) * 7.0);
      col = mix(gc, vec3(1.0), clamp(head * 0.8 + hi * 0.25 + run * 0.25 * on, 0.0, 1.0));
      br = (ghost * (1.0 - on) + on * (k == 1 ? 0.36 : 0.3) * (1.0 + run * 1.1) + head * 2.4) * sel + hi * on * (0.35 + 0.5 * run);
    } else if (k == 2 || k == 8) {     // a commit: it flares as it lands (a merge: a ring)
      float on = clamp((now - a) / 0.01, 0.0, 1.0), flare = on * (1.0 - on) * 4.0, tw = 0.5 + 0.5 * sin(t * 2.2 + a * 60.0 + bid);
      p.z += flare * 0.05;
      col = mix(gc, vec3(1.0), clamp((k == 8 ? 0.5 : 0.28) + flare * 0.6 + hi * 0.3, 0.0, 1.0));
      br = (ghost * 1.3 * (1.0 - on) + on * (0.95 + 0.2 * tw) + flare * 2.6) * sel + hi * on * (0.6 + 0.5 * sin(t * 5.0));
    } else if (k == 9) {               // the tip of a branch that lives today
      float on = clamp((now - 0.985) / 0.015, 0.0, 1.0), tw = pow(0.5 + 0.5 * sin(t * 2.6 + bid * 1.7), 3.0);
      col = mix(gc, vec3(1.0), 0.45); br = on * (0.7 + 0.9 * tw) * sel + hi * on * 0.5;
    } else if (k == 5) {               // the cross on the archived branch
      float on = clamp((now - a) / 0.01, 0.0, 1.0);
      col = vec3(1.0, 0.13, 0.11); br = on * (0.9 + hi * (0.8 + 0.8 * sin(t * 6.0))) * sel;
    } else if (k == 4) {               // the crown: links rise from the members' lanes to the octopus merge
      float id = floor(b * 16.0 + 0.5), on = 0.0, head = 0.0;
      if (id < 3.5) { float g = zz * 1.25; on = clamp((g - a) * 8.0, 0.0, 1.0); head = exp(-pow((a - g) * 9.0, 2.0)) * step(0.001, zz) * step(zz, 0.8); }
      else if (id < 4.5) { float g = (zz - 1.0) * 1.6; on = clamp((g - a) * 8.0, 0.0, 1.0); head = exp(-pow((a - g) * 9.0, 2.0)) * step(1.001, zz) * step(zz, 1.62); }
      else if (id < 5.5) on = clamp((zz - 1.5 - a * 0.4) * 10.0, 0.0, 1.0);
      else if (id < 8.5) on = clamp((zz - 0.8) * 6.0, 0.0, 1.0);
      else if (id < 9.5) on = clamp((zz - 1.62) * 7.0, 0.0, 1.0);
      else if (id < 10.5) on = clamp((zz - 1.86) * 7.0, 0.0, 1.0);
      else on = clamp((zz * 1.25 - 0.5) * 8.0, 0.0, 1.0);
      float flare = id > 7.5 ? on * (1.0 - on) * 4.0 : 0.0;
      col = mix(vec3(0.21, 0.8, 0.25), vec3(1.0), clamp(0.2 + head * 0.7 + flare * 0.6, 0.0, 1.0));
      br = (on * (id > 7.5 ? 1.15 : 0.5) + head * 2.2 + flare * 2.8) * sel + hi * on * 0.3;
    } else {                           // the centuries, behind
      col = vec3(0.5, 0.56, 0.74); br = (0.05 + 0.05 * clamp((now - a) / 0.02, 0.0, 1.0)) * mix(1.0, 0.5, foc);
    }
  } else if (f >= 90 && f <= 92) {    // story (BrickTrack): its build (Shapes.btBuild), manual (btManual) and test photos (btPhotos)
    // (a piece's step and colour are in c: step * 8 + colour)
    float code = floor(c * 255.0 + 0.5), st = floor(code / 8.0), ci = code - st * 8.0;
    vec3 PAPER = vec3(0.5, 0.56, 0.74);
    vec3 bc = ci < 0.5 ? mix(c1, c2, 0.5) : ci < 1.5 ? vec3(0.42, 0.85, 0.05) : ci < 2.5 ? vec3(0.78, 0.62, 0.38) : ci < 3.5 ? c1 : vec3(0.05, 0.5, 1.0);
    if (k == 5) { col = mix(c1, c2, a) * 0.6; br = 0.035; }
    else if (f == 90) {
      // the build, in 3D, on a desk. uStory.x: how many steps are built (the next step's pieces come down as it grows:
      // 6.5 is step 7 on its way); uStory.y: the next step's pieces wait over their places as a ghost (0-1);
      // uStory.z: the photo is read (0-1: a band of light crosses the build); uStory.w, 0-1: what else is in the
      // photo, the desk's grain and loose pieces (1: all there, 0: cut down to the build); 2-3: the last two steps'
      // small pieces come and go (builds that differ by them alone); 4: low light, 5: harsh light, 6: another
      // background, 7 and up: as it was
      float w = uStory.w, clut = clamp(w, 0.0, 1.0) * clamp(2.0 - w, 0.0, 1.0), wd = clamp(w - 2.0, 0.0, 1.0) * clamp(4.0 - w, 0.0, 1.0);
      float wl = max(0.0, 1.0 - abs(w - 4.0)), wh = max(0.0, 1.0 - abs(w - 5.0)), wa = max(0.0, 1.0 - abs(w - 6.0));
      if (k == 4) { col = mix(vec3(0.62, 0.4, 0.22), vec3(0.1, 0.4, 0.95), wa); br = 0.34 * max(clut, wa * 1.5) * (0.55 + 0.45 * sin(a * 37.0 + b * 90.0)); }
      else if (k == 6) { col = mix(bc, vec3(1.0), 0.1); br = 0.62 * clut; }
      else {
        float n = floor(uStory.x + 0.001), fr = uStory.x - n;
        float on = step(st + 0.5, n), next = (1.0 - on) * step(st - 0.5, n);
        float e = smoothstep(0.0, 0.62, fr), land = next * step(0.62, fr) * exp(-(fr - 0.62) * 9.0);
        float gh = next * (1.0 - e), vis = on + next * mix(uStory.y, 1.0, e);
        // (b: the step whose pieces hide this point, once they are down)
        float cov = floor(b * 16.0 + 0.5);
        if (cov > 0.5) vis *= 1.0 - step(cov + 0.5, n);
        p.y += next * (1.0 - e) * (0.2 + 0.01 * sin(t * 3.0));
        float blink = wd * step(7.5, st) * (0.5 + 0.5 * sin(t * 4.2));
        gh = max(gh, blink);
        float sx = mix(-0.85, 0.85, uStory.z), scan = exp(-pow((p.x - sx) * 8.0, 2.0)) * step(0.001, uStory.z) * (1.0 - step(0.999, uStory.z));
        float dash = step(fract(a * 6.0 + t * 0.4), 0.55);
        vec3 lit = mix(bc, vec3(1.0), 0.1);
        if (k == 1) { col = mix(lit, vec3(1.0), 0.2); br = mix(1.0, 0.9 * dash, gh); }
        else if (k == 2) { col = bc; br = (0.14 + 0.5 * a) * (1.0 - gh); }
        else { col = mix(lit, vec3(1.0), 0.18); br = 0.78 * (1.0 - gh * 0.6); }
        col = mix(col, vec3(1.0), min(1.0, gh * 0.7 + scan * 0.8 + land * 0.6));
        br = br * vis * (1.0 + land * 1.6) + scan * 2.4 * vis;
        br *= mix(1.0, st > 7.5 ? 1.3 : 0.38, wd) * (1.0 - blink * 0.8);
      }
      col = mix(col, vec3(0.3, 0.36, 0.6), wl * 0.65); br *= 1.0 - wl * 0.8;
      col = mix(col, vec3(1.0, 0.98, 0.92), wh * 0.8); br *= 1.0 + wh * (k == 2 ? 2.2 : 0.5);
    } else if (f == 91) {
      // the manual: ten panels, a step each (b: the panel), with the pieces the step adds in a box. uStory.x, from
      // 20 to 30: how many panels are in (below 20, the build's steps: all ten are); uStory.y: the steps the
      // closest photos are of stand out, 5 to 7 (0-1; the rest dim); uStory.z, from 1: the panel the photo is
      // being compared with (6.5: the sixth); uStory.w, from 7 to 8: the match, step 6, locks (up to 7 is the build's)
      float pn = floor(b * 16.0 + 0.5), near5 = abs(pn - 5.0) < 1.5 ? 1.0 : 0.0, me = pn == 5.0 ? 1.0 : 0.0;
      float lk = clamp(uStory.w - 7.0, 0.0, 1.0);
      vec2 ctr = vec2(mod(pn, 2.0) < 0.5 ? -0.44 : 0.44, 0.72 - floor(pn / 2.0) * 0.36);
      float shown = uStory.x < 19.5 ? 1.0 : clamp(uStory.x - 20.0 - pn, 0.0, 1.0), pop = shown * (1.0 + 0.25 * sin(3.14159265 * shown));
      p.xy = ctr + (p.xy - ctr) * mix(0.8, 1.0, pop);
      float cur = step(1.001, uStory.z) * (1.0 - smoothstep(0.42, 0.58, abs(uStory.z - 1.5 - pn)));
      float isNew = st == pn ? 1.0 : 0.0;
      vec3 ink = mix(bc, vec3(1.0), 0.12);
      if (k == 1) { col = mix(PAPER, mix(c1, c2, 0.5), 0.3); br = 0.55; }
      else if (k == 2) { col = ink; br = 0.5 + isNew * 0.55; }
      else if (k == 3) { col = bc; br = (0.07 + 0.22 * a) * (0.7 + isNew * 0.6); }
      else if (k == 6) { col = PAPER; br = 0.34; }
      else { col = ink; br = 0.9; }
      col = mix(col, vec3(1.0), cur * 0.5); br *= 1.0 + cur * (k == 1 ? 3.0 : 0.8);
      float sel = mix(1.0, near5 > 0.5 ? 1.0 : 0.2, uStory.y);
      sel = mix(sel, me > 0.5 ? 1.0 : 0.16, lk);
      if (k == 1) {
        col = mix(col, vec3(1.0), uStory.y * near5 * 0.45); br *= 1.0 + uStory.y * near5 * 1.3;
        col = mix(col, mix(c2, vec3(1.0), 0.3), lk * me); br *= 1.0 + lk * me * (1.5 + 0.6 * sin(t * 5.0));
      }
      br *= sel * shown;
    } else {
      // the 310 labeled test photos, a tile each: a: across, b: the row (the step), c: what the baseline made of it
      // (0 the exact step, 1/4 one step off, 2/4 further). uStory.x, from 40: how many tiles of a row are in
      // (40-77, the lower rows a little later; below 40, the build's steps: all are); uStory.y: the results show,
      // from the left (0-1); uStory.z: within one step (0-1: the exact ones and those one off light up
      // together); uStory.w: steps 8 to 10 alone (0-1: the other rows dim)
      float cl = floor(a * 31.0), row = floor(b * 16.0 + 0.5), res = floor(c * 4.0 + 0.5);
      float on = uStory.x < 39.5 ? 1.0 : clamp(uStory.x - 40.0 - cl - row * 0.6, 0.0, 1.0), pop = on * (1.0 + 0.4 * sin(3.14159265 * on));
      vec2 ctr = vec2(-0.76 + cl * 0.0545, 0.72 - row * 0.16);
      p.xy = ctr + (p.xy - ctr) * mix(0.3, 1.0, pop);
      float rv = clamp((uStory.y * 1.25 - a) * 8.0, 0.0, 1.0), flare = rv * (1.0 - rv) * 4.0;
      vec3 rc = res < 0.5 ? vec3(0.05, 0.7, 0.34) : res < 1.5 ? vec3(1.0, 0.47, 0.02) : vec3(0.95, 0.06, 0.07);
      float in1 = uStory.z * (res < 1.5 ? 1.0 : 0.0), late = mix(1.0, row > 6.5 ? 1.0 : 0.14, clamp(uStory.w, 0.0, 1.0));
      col = mix(PAPER, rc, rv);
      col = mix(col, vec3(1.0), flare * 0.5 + in1 * 0.22 * (0.5 + 0.5 * sin(t * 4.0 - a * 9.0)));
      br = ((k == 1 ? 0.5 : 0.16) + rv * (k == 1 ? 0.45 : 0.62)) * on * late * (1.0 + flare * 1.2 + in1 * 0.45);
      if (res > 1.5) br *= 1.0 + rv * 0.5;
    }
  } else if (f == 72) {               // story (Site Visit Copilot): the checklist (Shapes.svList). uStory.y: how far it is
    // filled, row by row (0-1); uStory.z: who fills it (0: a person, from memory, and some rows stay empty; 1: the
    // copilot, and every row gets its status: filled, needs a look, missing, conflict); uStory.w: from memory, the
    // empty rows show up, in red (0-1), and press (1-2); with the copilot, the open rows are closed on site, the most
    // important first (0-3), and the ones that needed a look are confirmed (3-4); uStory.x: the guide picks the open
    // rows out and the rest dim (0 to 1), or the statuses stand out, the part that code decides (0 to -1)
    float row = floor(b * 16.0 + 0.5), st = floor(c * 8.0 + 0.5), cp = clamp(uStory.z, 0.0, 1.0);
    float got = clamp(uStory.y * 13.0 - row, 0.0, 1.0), gap = step(0.5, st), open = step(1.5, st);
    float rank = row < 5.0 ? 1.0 : row < 8.0 ? 0.0 : 2.0;
    float closed = max(open * clamp(uStory.w - rank, 0.0, 1.0), (gap - open) * clamp(uStory.w - 3.0, 0.0, 1.0)) * cp;
    float strain = uStory.w * (1.0 - cp), red = gap * clamp(strain, 0.0, 1.0) * got, urg = clamp(strain - 1.0, 0.0, 1.0);
    float guide = clamp(uStory.x, 0.0, 1.0), boxes = clamp(-uStory.x, 0.0, 1.0);
    float pick = open * (1.0 - closed) * guide, dimr = mix(1.0, 0.3, guide * (1.0 - open * (1.0 - closed)));
    float blink = 0.6 + 0.4 * sin(t * 7.0 + row * 1.3);
    vec3 PAPER = vec3(0.8, 0.86, 1.0), GREEN = mix(c2, vec3(1.0), 0.12), RED = vec3(1.0, 0.16, 0.14), VIO = vec3(0.74, 0.5, 1.0);
    vec3 sc = mix(st < 0.5 ? GREEN : st < 1.5 ? c1 : st < 2.5 ? RED : VIO, GREEN, closed);
    float has = st > 1.5 && st < 2.5 ? closed : 1.0;      // a missing row has no answer and no evidence until it is closed
    if (k == 1) { col = mix(PAPER, c1, 0.2); br = 0.24; }
    else if (k == 2) { col = mix(c1, c2, a); br = 0.75; }
    else if (k == 3) {
      col = mix(mix(PAPER, RED, red), sc, cp);
      br = (mix(0.16 + 0.3 * got + red * (0.9 + urg * blink), 0.95 * got, cp) + pick * blink * 1.3 + boxes * 0.5) * dimr;
    } else if (k == 4) {
      float m0 = (1.0 - gap) * got * 0.7, m1 = st < 0.5 ? 0.95 : st < 1.5 ? 0.6 : st < 2.5 ? 0.0 : 0.5 + 0.4 * blink;
      m1 = mix(m1, 0.95, closed) * got;
      col = mix(PAPER, sc, cp); br = (mix(m0, m1, cp) + boxes * 0.5 * step(0.01, m1)) * dimr;
    } else if (k == 5) {
      col = mix(PAPER, RED, red * 0.7 * (1.0 - cp)); br = (0.2 + 0.36 * got + red * urg * blink * 0.5 + pick * 0.5) * dimr * (1.0 - boxes * 0.35);
    } else if (k == 6) {
      col = mix(mix(PAPER, c1, 0.25), mix(sc, vec3(1.0), 0.35), cp); br = mix((1.0 - gap) * 0.8, has * 0.9, cp) * got * dimr * (1.0 - boxes * 0.3);
    } else if (k == 7) { col = mix(c1, vec3(1.0), 0.3); br = (0.04 + cp * has * got * 0.85) * dimr * (1.0 - boxes * 0.3); }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 73) {               // story (Site Visit Copilot): the visit's photos (Shapes.svPile). uStory.y: they are
    // sorted, from an unsorted pile into the grid of photo slots (0-1, one after another); uStory.z: each is read
    // once (0-1: a light goes from photo to photo); uStory.w: the bad ones are put aside, in red (0-1), and the
    // good ones get their tick (1-2)
    float idx = floor(b * 16.0 + 0.5), bad = step(0.25, c), blurd = bad * step(c, 0.75);
    vec2 ctr = vec2((mod(idx, 3.0) - 1.0) * 0.52, 0.66 - floor(idx / 3.0) * 0.44);
    float sg = clamp(uStory.y * 1.5 - idx * 0.04, 0.0, 1.0), e = sg * sg * (3.0 - 2.0 * sg);
    float flag = bad * clamp(uStory.w, 0.0, 1.0), ok = (1.0 - bad) * clamp(uStory.w - 1.0 - idx * 0.03, 0.0, 1.0);
    if (k != 5) {
      vec2 lo = p.xy - ctr;
      if (k == 2 && blurd > 0.5) lo += (vec2(hq(a * 91.0), hq(a * 53.0 + 0.3)) - 0.5) * vec2(0.075, 0.055);
      vec2 pc = (vec2(hq(idx * 1.7 + 0.2), hq(idx * 2.9 + 0.6)) - 0.5) * vec2(0.9, 1.12);
      float ang = (hq(idx * 4.3 + 0.9) - 0.5) * 1.5 + sin(t * 0.6 + idx) * 0.03;
      vec2 pl = pc + rot(ang) * lo + vec2(0.0, sin(t * 0.8 + idx * 1.3) * 0.012);
      p.xy = mix(pl, ctr + lo * (1.0 - 0.16 * flag), e);
      p.z += (1.0 - e) * (idx / 12.0 - 0.5) * 0.35;
    }
    float cur = uStory.z * 12.6 - 0.3, now = exp(-pow((cur - idx - 0.5) * 2.2, 2.0)) * step(0.001, uStory.z) * step(uStory.z, 0.999), seen = clamp(cur - idx, 0.0, 1.0);
    vec3 PAPER = vec3(0.8, 0.86, 1.0), RED = vec3(1.0, 0.16, 0.14), tint = mix(c1, c2, hq(idx * 0.37));
    if (k == 1) { col = mix(mix(mix(PAPER, tint, 0.3 + 0.3 * seen), RED, flag), vec3(1.0), now * 0.6); br = (0.6 + now * 1.6 + ok * 0.25) * (1.0 - 0.4 * flag); }
    else if (k == 2) { col = mix(mix(PAPER, tint, 0.2), vec3(1.0), now * 0.5); br = (0.52 + now * 1.2) * (1.0 - 0.62 * flag) * (1.0 - 0.3 * blurd); }
    else if (k == 3) { col = mix(tint, vec3(1.0), 0.25); br = 0.7 * e * e * (1.0 - bad); }
    else if (k == 4) { col = mix(mix(c2, vec3(1.0), 0.2), RED, bad); br = 1.7 * max(flag, ok); }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 74) {               // story (Site Visit Copilot): one answer, two sources (Shapes.svVersus). uStory.y: the
    // conversation is read, and the sentence a fact is quoted from stays lit (0-1); uStory.z: the photo is read, top
    // to bottom (0-1); uStory.w: code finds that the two facts disagree (0-1), and the photo's is pre-selected (1-2)
    float q = clamp(uStory.y, 0.0, 1.0), ph = clamp(uStory.z, 0.0, 1.0), cf = clamp(uStory.w, 0.0, 1.0), pre = clamp(uStory.w - 1.0, 0.0, 1.0);
    float side = floor(b * 8.0 + 0.5), on = side < 0.5 ? smoothstep(0.7, 1.0, q) : smoothstep(0.75, 1.0, ph);
    float pulse = 0.6 + 0.4 * sin(t * 7.0), wait = mix(0.34, 1.0, smoothstep(0.0, 0.1, ph));   // (the photo's side waits, dim, until it is read)
    vec3 PAPER = vec3(0.8, 0.86, 1.0), AMB = vec3(1.0, 0.5, 0.1);
    if (k == 1) { col = mix(PAPER, c1, 0.3 + 0.3 * q); br = 0.5 * (1.0 - 0.4 * pre); }
    else if (k == 2) {
      float isq = 1.0 - step(0.5, abs(side - 3.0)), rd = q * 5.8 - 0.4;
      float now = exp(-pow((rd - side) * 1.5, 2.0)) * step(0.001, q) * (1.0 - smoothstep(0.82, 1.0, q)), lock = isq * smoothstep(0.5, 0.85, q);
      col = mix(mix(PAPER, vec3(1.0), now * 0.5), mix(c1, vec3(1.0), 0.15), lock);
      br = (0.42 * (1.0 - 0.45 * q * (1.0 - isq)) + now * 0.9 + lock * 1.0) * (1.0 - 0.4 * pre);
    } else if (k == 3) { col = mix(PAPER, c2, 0.3 + 0.4 * ph); br = (0.5 + 0.3 * ph + pre * 0.5) * wait; }
    else if (k == 4) {
      float sy = mix(0.56, -0.24, ph), g = exp(-pow((p.y - sy) * 14.0, 2.0)) * step(0.001, ph) * step(ph, 0.999);
      float rd2 = smoothstep(sy - 0.02, sy + 0.06, p.y) * step(0.001, ph);
      col = mix(mix(PAPER, c2, 0.2 + 0.45 * rd2), vec3(1.0), g * 0.6); br = (0.4 + 0.32 * rd2 + g * 1.5 + pre * 0.25) * wait;
    } else if (k == 5) {
      vec3 own = side < 0.5 ? c1 : c2;
      col = mix(mix(PAPER, own, on), AMB, cf * (1.0 - pre));
      col = mix(col, side < 0.5 ? own : mix(own, vec3(1.0), 0.3), pre);
      br = (0.22 + 0.7 * on + cf * (1.0 - pre) * pulse * 0.6) * (side < 0.5 ? 1.0 - 0.5 * pre : (1.0 + 0.6 * pre) * wait);
    } else if (k == 6) { col = mix(PAPER, side < 0.5 ? c1 : c2, on); br = (0.12 + 0.5 * on) * (side < 0.5 ? 1.0 : wait); }
    else if (k == 7) { col = mix(AMB, vec3(1.0, 0.2, 0.14), 0.35); br = cf * (1.5 + 0.8 * pulse) * (1.0 - 0.45 * pre); }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 75) {               // story (Site Visit Copilot): the guided camera (Shapes.svCam). uStory.y: the subject
    // comes into the outline and into focus, and the light comes up (0-1); uStory.z: the photo is taken (0-1)
    float foc = clamp(uStory.y, 0.0, 1.0), cap = clamp(uStory.z, 0.0, 1.0), bl = 1.0 - foc;
    float fl = exp(-pow((cap - 0.3) * 5.0, 2.0)) * step(0.001, cap);
    vec3 PAPER = vec3(0.8, 0.86, 1.0), AMB = vec3(1.0, 0.55, 0.12);
    if (k == 3) {
      vec2 j = vec2(hq(a * 91.0 + c * 7.0), hq(c * 53.0 + a * 3.0)) - 0.5, o2 = vec2(0.0, 0.16);
      p.xy = o2 + (p.xy - o2) * mix(1.0, 0.8, bl) + (vec2(0.12, -0.07) + vec2(sin(t * 2.3), cos(t * 1.9)) * 0.014) * bl;
      p.xy += j * bl * vec2(0.1, 0.085);
      col = mix(mix(vec3(0.45, 0.5, 0.66), mix(PAPER, c1, 0.25), foc), vec3(1.0), fl * 0.7);
      br = 0.2 + 0.5 * foc + fl * 1.6 + cap * 0.12;
    } else if (k == 1) { col = mix(PAPER, mix(c2, vec3(1.0), 0.2), smoothstep(0.7, 1.0, foc)); br = 0.75 + fl * 2.2; }
    else if (k == 2) {
      float dash = step(0.5, fract(a * 26.0 - t * 0.35));
      col = mix(c1, mix(c2, vec3(1.0), 0.2), smoothstep(0.7, 1.0, foc)); br = (0.3 + 0.5 * smoothstep(0.7, 1.0, foc)) * mix(dash, 1.0, cap) + fl * 1.2;
    } else if (k == 4) {
      float which = floor(b * 8.0 + 0.5), fill = (0.18 + 0.78 * smoothstep(0.0, 1.0, foc)) * (which < 0.5 ? 1.0 : 0.86), lit = step(a, fill);
      col = mix(vec3(0.5, 0.55, 0.68), mix(AMB, mix(c2, vec3(1.0), 0.15), smoothstep(0.55, 0.85, foc)), lit); br = 0.16 + lit * 0.95;
    } else if (k == 5) { col = mix(PAPER, vec3(1.0), 0.3 + fl * 0.7); br = (a > 0.5 ? 0.55 + 0.4 * smoothstep(0.8, 1.0, foc) : 0.8) + fl * 2.6; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 76) {               // story (Site Visit Copilot): the chat with the homeowner (Shapes.svChat). uStory.y: its
    // messages arrive, one per unit (0-5); the homeowner's first photo is too dark
    float bi = floor(b * 8.0 + 0.5), on = clamp(uStory.y - bi, 0.0, 1.0), pop = on * (1.0 + 0.22 * sin(3.14159265 * on));
    vec2 ctr = bi < 0.5 ? vec2(-0.1, 0.5) : bi < 1.5 ? vec2(0.2, 0.2) : bi < 2.5 ? vec2(-0.1, -0.09) : bi < 3.5 ? vec2(0.2, -0.37) : vec2(-0.2, -0.65);
    float mine = step(0.5, mod(bi, 2.0)), dark = 1.0 - step(0.5, abs(bi - 1.0));
    vec3 PAPER = vec3(0.8, 0.86, 1.0);
    if (k == 2 || k == 3 || k == 4) p.xy = ctr + (p.xy - ctr) * pop;
    if (k == 1) { col = mix(PAPER, c2, 0.2); br = 0.5; }
    else if (k == 2) { col = mine > 0.5 ? mix(c2, vec3(1.0), 0.25) : mix(PAPER, c1, 0.35); br = 0.85 * on * (1.0 - 0.35 * dark); }
    else if (k == 3) {
      if (dark > 0.5) p.xy += (vec2(hq(a * 91.0 + c * 7.0), hq(c * 53.0 + a * 3.0)) - 0.5) * vec2(0.06, 0.05) * on;
      col = dark > 0.5 ? vec3(0.42, 0.46, 0.62) : mix(PAPER, mine > 0.5 ? c2 : c1, 0.2);
      br = (dark > 0.5 ? 0.24 : mine > 0.5 ? 0.9 : 0.6) * on;
    } else if (k == 4) { col = mix(c2, vec3(1.0), 0.3); br = 1.8 * on; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f >= 96 && f <= 99) {    // story (Knowledge graph): the same dots by time (96), as a flat list (97), by
    // content (98) and by citation (99) (Shapes.kgTime, kgList, kgTopic, kgCite; a dot stands for about 500 papers).
    // uStory.x: by time, how much of the year is still to come (1-0: the months fill in, oldest first); by content, the first clustering's trouble: the dots
    // it left in no cluster go grey (0-1), and the topics change with every run (1-2). uStory.y: by citation, one dot
    // is picked (0-1) and its sources light up, hop by hop (1-4); by content, one loose dot and its 15 nearest cluster
    // members (0-1), and it takes their topic (1-2). uStory.z: the dots take their topics' colours (0-1). uStory.w: a
    // question: the closest dots light as a ripple passes (0-1), then what they cite (1-2)
    int kd = k - (k / 8) * 8, tpi = k / 8 - (k / 64) * 8, vt = k / 64;
    float vb = floor(b * 255.0 + 0.5), lo = mod(vb, 16.0), hi = floor(vb / 16.0);
    vec3 TCS[5] = vec3[5](c1, c2, vec3(1.0, 0.22, 0.5), vec3(0.12, 0.85, 0.45), vec3(1.0, 0.55, 0.08));
    vec3 GREY = vec3(0.5, 0.55, 0.7), PALE = vec3(0.62, 0.68, 0.88), TC = TCS[tpi];
    float pick = f == 99 ? clamp(uStory.y, 0.0, 1.0) : 0.0, ask = clamp(uStory.w * 2.0, 0.0, 1.0);
    float vote = f == 98 ? clamp(uStory.y, 0.0, 1.0) : 0.0;
    if (kd == 1 || kd == 2 || kd == 5) {
      float id = a * 255.0, vc = floor(c * 255.0 + 0.5), loose = floor(vc / 64.0), rk = mod(vc, 16.0);
      float sel = 0.0, shine = 0.0;
      if (f == 98) {
        float grey = clamp(uStory.x, 0.0, 1.0), un = clamp(uStory.x - 1.0, 0.0, 1.0);
        if (un > 0.0) {
          float run = floor(t * 1.15), jump = step(0.88, hq(id * 1.7 + run * 5.3));
          TC = mix(TC, TCS[int(mod(float(tpi) + run * 2.0 + jump * (1.0 + floor(hq(id * 2.9 + run) * 4.0)), 5.0))], un);
        }
        float took = vt == 1 ? clamp(uStory.y - 1.0, 0.0, 1.0) : 0.0;
        TC = mix(TC, GREY, grey * loose * (1.0 - took));
        if (vt > 0) { sel = vote; shine = vt == 1 ? vote * (0.55 + 0.45 * sin(t * 6.0)) * (1.0 - took * 0.6) : 0.0; }
      }
      float chain = f == 99 && hi > 0.5 ? clamp(uStory.y - (hi - 1.0), 0.0, 1.0) : 0.0;
      float hit = rk > 0.5 ? (rk < 7.5 ? clamp(uStory.w * 7.6 - (rk - 1.0), 0.0, 1.0) : clamp((uStory.w - 1.0) * 2.4 - (rk - 8.0) * 0.3, 0.0, 1.0)) : 0.0;
      sel = max(sel, max(chain, hit));
      float dim = mix(1.0, 0.15, max(max(pick, vote), ask) * (1.0 - sel)), tw = 0.85 + 0.15 * sin(t * 1.7 + id * 1.3);
      col = mix(mix(mix(c1, c2, h), TC, uStory.z), vec3(1.0), kd == 2 ? 0.35 : 0.1);
      col = mix(col, vec3(1.0), sel * 0.4);
      br = (kd == 1 ? 0.62 : kd == 2 ? 0.95 : 0.1) * tw * (1.0 + sel * 1.3 + shine * 1.6) * dim;
      if (f == 96) {                    // its month has come: it drops into its column
        float on = clamp((1.0 - uStory.x) * 14.0 - lo, 0.0, 1.0);
        p.y += (1.0 - on) * (1.0 - on) * 0.3; br *= on * (1.0 + (1.0 - on) * on * 6.0);
      } else if (f == 97) {             // the list scrolls by, and every row looks the same
        p.y = mod(p.y + 0.9 + t * 0.05, 1.8) - 0.9;
        col = mix(col, PALE, 0.55); br *= smoothstep(0.9, 0.72, abs(p.y)) * (kd == 2 ? 0.75 : kd == 5 ? 3.5 : 1.0);
      }
    } else if (kd == 3) {               // a citation: light runs from the dot to the one it cites
      float chainE = hi > 1.5 ? clamp(uStory.y - (hi - 2.0), 0.0, 1.0) : 0.0, askE = lo > 0.5 ? clamp((uStory.w - 1.0) * 1.6, 0.0, 1.0) : 0.0;
      float drawn = max(chainE > 0.0 ? step(a, chainE * 1.05) : 0.0, askE > 0.0 ? step(a, askE * 1.05) : 0.0);
      float u = fract((t * 0.3 - a) * 1.5 + c * 94.0), g = exp(-u * 7.0) * smoothstep(0.0, 0.08, a) * smoothstep(1.0, 0.92, a);
      col = mix(mix(mix(c1, c2, h), TC, uStory.z), PALE, 0.4);
      col = mix(col, vec3(1.0), g * 0.6 + drawn * 0.55);
      br = (0.12 + g * 0.7 + drawn * 1.2) * mix(1.0, 0.12, max(pick, ask) * (1.0 - drawn));
    } else if (kd == 4) {
      if (f == 96) { col = PALE; br = 0.34 * clamp((1.0 - uStory.x) * 14.0 - a * 13.0 + 1.0, 0.0, 1.0); }
      else if (f == 98) {               // a topic's ring
        float g = exp(-fract(a - t * 0.06 - float(tpi) * 0.2) * 6.0), calm = 1.0 - clamp(uStory.x, 0.0, 1.0) * 0.8;
        col = mix(PALE, TC, uStory.z * calm); br = (0.08 + 0.16 * uStory.z * calm + g * 0.22) * mix(1.0, 0.3, max(vote, ask));
      } else { col = PALE; br = 0.16; }
    } else if (kd == 6) {               // the question: its mark, and the ripple that goes out from it
      float w1 = clamp(uStory.w, 0.0, 1.0), onq = step(0.001, uStory.w);
      if (b > 0.002) { col = mix(c1, vec3(1.0), 0.7); br = onq * (1.3 + 0.5 * sin(t * 6.0)); }
      else {
        float band = exp(-pow((a - w1 * 1.08) * 10.0, 2.0)) * (1.0 - smoothstep(0.9, 1.0, w1));
        col = mix(c2, vec3(1.0), 0.5); br = onq * (band * 1.3 + step(a, w1 * 1.08) * 0.05 * (1.0 - clamp(uStory.w - 1.0, 0.0, 1.0)));
      }
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 60) {               // story (Support copilot): the support inbox (Shapes.inbox). uStory.x: how many emails
    // have come in (the list moves down a row per unit, and the one that leaves comes back in at the top as a new
    // one); uStory.y: most of them lead nowhere, and grey out (0-1); uStory.w: the strain (0-1, amber then red);
    // uStory.z: the copilot reads them (0-1: a scan runs down the list, and behind it every email is read and ticked)
    if (k >= 1 && k <= 5) {
      float row = floor(b * 16.0 + 0.5), q = row + uStory.x, s = mod(q, 11.0), id = row + floor(q / 11.0) * 11.0;
      p.y += (row - s) * 0.17;
      float vis = smoothstep(0.0, 0.45, s) * (1.0 - smoothstep(10.2, 10.8, s));
      p.z += (1.0 - smoothstep(0.0, 0.6, s)) * 0.25;
      float going = step(0.001, uStory.z), done = step(0.999, uStory.z), sy = mix(1.0, -1.12, uStory.z);
      float read = max(done, going * smoothstep(sy - 0.03, sy + 0.03, p.y));
      float scan = exp(-pow((p.y - sy) * 14.0, 2.0)) * going * (1.0 - done);
      float noise = step(hq(id * 0.37 + 0.11), 0.64) * uStory.y;
      float st = clamp(uStory.w * 2.0, 0.0, 1.0) * (1.0 - read), sh = uStory.w * uStory.w * 0.012 * (1.0 - read);
      p.x += sin(t * 41.0 + id * 3.1) * sh; p.y += cos(t * 37.0 + id * 1.7) * sh;
      vec3 warm = mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.16, 0.14), clamp(uStory.w * 2.0 - 1.0, 0.0, 1.0));
      vec3 cc = mix(mix(mix(c1, c2, hq(id * 0.53)), vec3(1.0), 0.15), warm, st);
      cc = mix(cc, vec3(0.42, 0.46, 0.6), noise * 0.85);
      float dimN = mix(1.0 + 0.3 * uStory.y, 0.42, noise);
      if (k == 1) { col = mix(cc, vec3(1.0), scan * 0.5); br = (0.6 + scan * 1.4) * dimN; }
      else if (k == 2) { col = mix(cc, vec3(1.0), 0.3 + scan * 0.4); br = (0.75 + scan * 1.2) * dimN; }
      else if (k == 3) { col = mix(vec3(0.85, 0.88, 1.0), cc, 0.3); br = (0.44 + scan * 1.0) * dimN; }
      else if (k == 4) {               // not read yet
        col = mix(mix(c1, vec3(1.0), 0.25), warm, st); br = (1.3 + 0.5 * sin(t * 5.0 + id) * st) * (1.0 - read) * mix(1.0, 0.55, noise);
      } else { col = mix(vec3(0.4, 1.0, 0.62), vec3(1.0), 0.2); br = 1.15 * read * mix(1.0, 0.45, noise); }
      br *= vis;
    } else if (k == 6) { float g = sweep(a, 0.07); col = mix(vec3(0.45, 0.52, 0.72), mix(c1, c2, a), 0.3); br = 0.2 + g * 0.22; }
    else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 61) {               // story (Support copilot): one email, investigated (Shapes.probe): the email on top, and
    // under it the source code, the logs and the past tickets. uStory.x: they come in, one per unit (0-3); uStory.y:
    // the search (0-1: a scan runs down all three, and what matches the email lights up behind it); uStory.z: an
    // error that comes and goes (0-1: the logs alone, the rest dim, and its lines blink in and out); uStory.w: the
    // finding (0-1: light runs back up to the email, and the words about the error turn from red to green)
    float pn = floor(b * 8.0 + 0.5), mine = k >= 3 && k <= 6 ? 1.0 : 0.0;
    float on = mix(1.0, clamp(uStory.x - pn, 0.0, 1.0), mine);
    float going = step(0.001, uStory.y), done = step(0.999, uStory.y), sy = mix(0.16, -0.88, uStory.y);
    float seen = max(done, going * smoothstep(sy - 0.02, sy + 0.02, p.y));
    float scan = exp(-pow((p.y - sy) * 16.0, 2.0)) * going * (1.0 - done) * mine;
    float dim = mix(1.0, mine > 0.5 && pn == 1.0 ? 1.0 : 0.2, uStory.z);
    vec3 PAPER = vec3(0.8, 0.84, 1.0), RED = vec3(1.0, 0.2, 0.16), GREEN = vec3(0.4, 1.0, 0.62);
    vec3 pc = pn < 0.5 ? c2 : pn < 1.5 ? mix(c1, c2, 0.5) : c1;
    p.z += (1.0 - on) * 0.3;
    if (k == 1) { col = mix(mix(c1, c2, 0.3), vec3(1.0), 0.2 + uStory.w * 0.4); br = (0.7 + uStory.w * 0.7) * dim; }
    else if (k == 2) {
      float hot = step(0.5, c);
      col = mix(PAPER, mix(RED, GREEN, uStory.w), hot);
      br = (0.5 + hot * (0.55 + 0.3 * sin(t * 5.0)) * (1.0 - uStory.w) + hot * uStory.w * 0.9) * dim;
    } else if (k == 3) { col = mix(vec3(0.5, 0.56, 0.74), pc, 0.4 + scan * 0.6); br = (0.42 + scan * 1.2) * on * dim; }
    else if (k == 4) { col = mix(PAPER, pc, 0.25); br = (0.34 + scan * 0.9) * on * dim; }
    else if (k == 5) {                 // what matches: lit once the scan has passed; in the logs, the error comes and goes
      float line = floor(c * 32.0 + 0.5);
      float blink = pn == 1.0 ? mix(1.0, step(0.5, hq(line * 0.91 + floor(t * 2.6) * 0.37)), uStory.z) : 1.0;
      vec3 mc = pn == 1.0 ? RED : mix(pc, vec3(1.0), 0.35);
      col = mix(mix(PAPER, pc, 0.25), mc, seen);
      br = (0.34 + seen * (1.0 + 0.25 * sin(t * 4.0 + pn * 2.0)) + scan * 0.9) * on * dim * mix(1.0, blink, seen);
    } else if (k == 6) {               // a link: light runs down it while the search is on, and back up with the finding
      float back = step(0.001, uStory.w), aa = mix(a, 1.0 - a, back);
      float u = fract((t * 0.6 - aa) * 2.0 + pn * 0.37), g = exp(-u * 6.0);
      col = mix(pc, vec3(1.0), g * 0.6); br = (0.13 + g * (0.5 + going * 0.5 + uStory.w * 0.8)) * on * dim;
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 63) {               // story (Support copilot): the reply (Shapes.reply), rough notes rewritten in corporate
    // language. uStory.y: the rewrite (0-1, line by line from the top: each line straightens, then the letterhead and
    // the signature come in); uStory.w: the engineer's tick (0-1); uStory.z: sent (0-1: it leaves to the right)
    if (k >= 1 && k <= 5) {
      float l = floor(c * 16.0 + 0.5);
      float e = k == 2 ? smoothstep(0.0, 1.0, clamp(uStory.y * 1.6 - l * 0.06, 0.0, 1.0)) : smoothstep(0.62, 1.0, uStory.y);
      if (k == 2) {
        float r1 = hq(l * 1.7 + 0.3), r2 = hq(l * 2.9 + 0.7), r3 = hq(l * 4.3 + 0.1), r4 = hq(l * 5.1 + 0.5), x0 = -0.47;
        float xr = x0 + (p.x - x0) * (0.42 + 0.5 * r4) + (r1 - 0.2) * 0.2;
        float yr = p.y + (r2 - 0.5) * 0.07 + (p.x - x0) * (r3 - 0.5) * 0.2 + sin(p.x * 46.0 + l * 2.0) * 0.008;
        p.x = mix(xr, p.x, e); p.y = mix(yr, p.y, e);
        float fl = e * (1.0 - e) * 4.0;
        col = mix(mix(vec3(0.66, 0.68, 0.78), vec3(0.88, 0.9, 1.0), e), vec3(1.0), fl * 0.6); br = 0.4 + e * 0.12 + fl * 1.3;
      } else if (k == 1) { col = mix(vec3(0.5, 0.56, 0.74), mix(c1, c2, a), 0.3 + e * 0.35); br = 0.42 + e * 0.25 + sweep(a, 0.09) * 0.2 * e; }
      else if (k == 3) { col = mix(c1, c2, clamp(a, 0.0, 1.0)); br = e * 1.05; p.x -= (1.0 - e) * 0.06; }
      else if (k == 4) { col = mix(c2, vec3(1.0), 0.3); br = 0.95 * step(a, e * 1.05) * step(0.001, e); }
      else {
        float w = uStory.w, pop = w * (1.0 + 0.35 * sin(3.14159265 * w));
        p.xy = vec2(0.36, -0.66) + (p.xy - vec2(0.36, -0.66)) * pop;
        col = mix(vec3(0.4, 1.0, 0.62), vec3(1.0), 0.2); br = 1.5 * w;
      }
      float zz = clamp(uStory.z * 1.4 - hq(a * 3.7 + b * 1.1) * 0.4, 0.0, 1.0);
      p.x += zz * zz * 2.6; p.y += zz * 0.22; p.z += sin(3.14159265 * zz) * 0.25;
      br *= 1.0 - smoothstep(0.55, 1.0, zz);
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f == 64) {               // story (Support copilot): where the model runs (Shapes.onprem): its server, what it
    // reads round it, a wall round them all, and a cloud outside. uStory.y: the wall closes (0-1; until it has, data
    // leaves for the cloud, in red); uStory.z: the way out is crossed (0-1), and the cloud goes dark
    float wall = uStory.y;
    vec3 RED = vec3(1.0, 0.2, 0.16), STEEL = vec3(0.55, 0.62, 0.85);
    if (k == 1) {                      // the wall: drawn round, and then a light runs along it
      float drawn = smoothstep(a - 0.02, a, wall * 1.03) * step(0.001, wall), g = exp(-fract(a - t * 0.1) * 6.0);
      col = mix(c2, vec3(1.0), 0.25 + g * 0.5); br = drawn * (0.5 + g * 1.5);
    } else if (k == 2) {
      float srv = step(3.5, floor(b * 8.0 + 0.5));
      col = mix(STEEL, mix(c2, c1, srv), 0.45); br = 0.5 + srv * 0.25;
    } else if (k == 3) {
      float on = step(0.35, hq(a * 31.0 + floor(t * 3.0 + a * 7.0) * 0.37));
      col = mix(mix(c1, vec3(1.0), 0.3), vec3(0.4, 1.0, 0.62), step(0.5, fract(a * 4.0))); br = 0.3 + on * 1.5;
    } else if (k == 4) {               // an email, some code, a log line: to the model and back, never further
      float idx = floor(b * 8.0 + 0.5), sx = mod(idx, 2.0) < 0.5 ? -1.0 : 1.0, sv = idx < 1.5 ? 1.0 : -1.0;
      vec2 A = vec2(sx * 0.42, -0.24 + sv * 0.3), B2 = vec2(sx * 0.23, -0.24 + sv * 0.13);
      float u = fract(a + t * 0.42), uu = mix(u, 1.0 - u, step(0.5, c));
      p.xy = mix(A, B2, uu) + (vec2(hq(a * 7.7), hq(a * 5.5 + 0.3)) - 0.5) * 0.024;
      col = mix(mix(c1, c2, step(0.5, c)), vec3(1.0), 0.4); br = sin(3.14159265 * u) * 1.25;
    } else if (k == 5) { col = mix(mix(STEEL, RED, (1.0 - wall) * 0.55), vec3(0.4, 0.44, 0.58), uStory.z); br = mix(0.8, 0.22, uStory.z); }
    else if (k == 6) {
      float z = uStory.z, pop = z * (1.0 + 0.4 * sin(3.14159265 * z));
      p.xy = vec2(0.3, 0.38) + (p.xy - vec2(0.3, 0.38)) * pop;
      col = mix(RED, vec3(1.0), 0.15); br = z * (1.5 + 0.4 * sin(t * 6.0));
    } else if (k == 7) {               // the way out: dashes that run outwards, until the wall is there
      float dash = step(0.5, fract(a * 9.0 - t * 0.8 * (1.0 - wall)));
      col = mix(RED, STEEL, wall); br = dash * mix(0.75, a > 0.5 ? 0.07 : 0.22, wall);
    } else if (k == 8) {               // what would leave on it: out to the cloud, or only as far as the wall, and back
      float u = fract(a + t * 0.4), out1 = u, in1 = (1.0 - abs(2.0 * u - 1.0)) * 0.44, uu = mix(out1, in1, wall);
      vec2 S0 = vec2(0.1, 0.06), S1 = vec2(0.3, 0.38), S2 = vec2(0.4, 0.68);
      p.xy = (uu < 0.5 ? mix(S0, S1, uu * 2.0) : mix(S1, S2, uu * 2.0 - 1.0)) + (vec2(hq(a * 7.7), hq(a * 5.5 + 0.3)) - 0.5) * 0.02;
      col = mix(RED, mix(c1, vec3(1.0), 0.4), wall); br = sin(3.14159265 * u) * mix(1.5, 1.0, wall);
    } else { col = mix(c1, c2, a) * 0.6; br = 0.035; }
  } else if (f >= 15) {               // a pipeline: its steps light up one by one, and light runs along the links
    // b: the step a point belongs to (/ 8). uPipe: how far the case study has got (2.4: step 2
    // lit, step 3 on its way). The newest step is the brightest.
    float st = b * 8.0, idx = c * 16.0;
    float on = clamp(uPipe - st + 1.0, 0.0, 1.0), cur = on * (1.0 - clamp(uPipe - st, 0.0, 1.0)), flare = on * (1.0 - on) * 4.0;
    if (k == 3) {                     // a link: packets of light run from its source to its target
      float u = fract((t * 0.5 - a) * 2.2 + idx * 0.37), g = exp(-u * 6.5) * smoothstep(0.0, 0.06, a) * smoothstep(1.0, 0.94, a);
      col = mix(mix(c1, c2, a) * 0.5 + 0.04, mix(c1, vec3(1.0), 0.5), g * on);
      br = 0.07 + 0.2 * on + g * on * (0.8 + 1.3 * cur);
    } else if (k == 1 || k == 2) {    // a node: dim until its step, then lit; a light runs round it
      float sh = pow(0.5 + 0.5 * sin(a * 6.2831853 * 2.0 - t * 2.4 + idx * 1.7), 6.0);
      vec3 lit = k == 1 ? mix(c1, c2, 0.3) : mix(c2, vec3(1.0), 0.35);
      col = mix(vec3(0.38, 0.42, 0.58), lit, on);
      col = mix(col, vec3(1.0), clamp(cur * 0.25 + flare * 0.5 + sh * 0.3 * on, 0.0, 1.0));
      br = (k == 1 ? 0.95 : 0.8) * (0.15 + 0.85 * on) * (1.0 + cur * 0.22 * sin(t * 3.0 + idx)) + flare * 1.6 + sh * on * 0.6;
    } else if (k == 4) {              // a node's halo
      col = mix(c1, c2, a); br = 0.03 + 0.12 * on + 0.22 * cur + flare * 0.5;
    } else if (k == 5) {              // the fence: nothing gets out
      float g = exp(-fract(a - t * 0.12) * 5.0);
      col = mix(c2, vec3(1.0), 0.25 + g * 0.45); br = on * (0.3 + g * 1.5) + flare * 0.8;
    } else {                          // a faint grid of dots behind
      col = mix(c1, c2, a) * 0.6 + 0.06; br = 0.035 + 0.025 * sin(t * 0.7 + b * 40.0);
    }
  } else {                            // JobScanner: a radar sweeps for openings; the matches light up
    float sw = t * 1.3;
    if (k == 1) {
      float th = sw - b * 1.1;
      p.xz = vec2(cos(th), sin(th)) * a; p.y = 0.003;
      col = mix(c1, vec3(1.0), (1.0 - b) * 0.5); br = pow(1.0 - b, 2.5) * (0.4 + 0.8 * a) * 1.5;
    } else {
      float th = k == 4 ? atan(p.z, p.x) : a * 6.2831853;
      float d = fract((sw - th) / 6.2831853), g = exp(-d * 7.0);
      if (k == 0) { col = mix(c1, vec3(1.0), g * 0.4); br = (0.18 + c * 0.45) * (1.0 + g * 2.2); }
      else if (k == 2) { col = mix(c1 * 0.8, vec3(1.0), g * 0.6); br = 0.16 + g * 2.8; }
      else if (k == 3) {
        float rise = smoothstep(0.0, 0.05, d) * (1.0 - smoothstep(0.8, 1.0, d));
        p.y *= rise; col = mix(c2, vec3(1.0), g * 0.5); br = (0.55 + g * 2.0) * (0.25 + 0.75 * rise);
      } else if (k == 4) {
        p.xz += vec2(cos(a * 6.2831853), sin(a * 6.2831853)) * (0.03 + d * 0.22);
        col = c2; br = pow(1.0 - d, 2.0) * 1.6;
      } else if (k == 5) { col = mix(c1, vec3(1.0), 0.5); br = 0.9; }
      else { col = c1 * 0.5; br = 0.05 + g * 0.3; }
    }
  }
  br *= 0.82 + 0.36 * h;
  return p;
}

void main() {
  int id = gl_VertexID;
  ivec2 uv = ivec2(id % uW, id / uW);
  uint u = uint(id);
  float h0 = hf(u * 4u + 1u), h1 = hf(u * 4u + 2u), h2 = hf(u * 4u + 3u);
  vec3 P = vec3(0.0), col = vec3(0.0), cA = vec3(0.0), cB = vec3(0.0);
  float br = 0.0, bA = 0.0, bB = 0.0;
  if (uMorph < 1.0) {
    vec4 pa = texelFetch(uPos, ivec3(uv, uLA), 0);
    vec3 q = fx(uFA, pa.xyz, texelFetch(uAux, ivec3(uv, uLA), 0), uA1, uA2, h0, cA, bA);
    P = (uMA * vec4(q, 1.0)).xyz; col = cA; br = bA * uGA;
  }
  if (uMorph > 0.0) {
    vec4 pb = texelFetch(uPos, ivec3(uv, uLB), 0);
    vec3 q = fx(uFB, pb.xyz, texelFetch(uAux, ivec3(uv, uLB), 0), uB1, uB2, h0, cB, bB);
    vec3 WB = (uMB * vec4(q, 1.0)).xyz;
    if (uMorph >= 1.0) { P = WB; col = cB; br = bB * uGB; }
    else {
      vec3 WA = P;
      // (the glide to a case study keeps the shape together: a short stagger, in random order)
      float sp = uStyle == 5 ? 0.22 : 0.5, ord = uStyle == 5 ? h1 : mix(h1, pb.w, 0.7);
      float t = clamp((uMorph - ord * sp) / (1.0 - sp), 0.0, 1.0);
      float e = t * t * t * (t * (t * 6.0 - 15.0) + 10.0), arc = sin(3.14159265 * t), fade = 1.0;
      if (uStyle == 4) {              // dissolve, for reduced motion: no flight at all
        P = t < 0.5 ? WA : WB; fade = abs(1.0 - 2.0 * t); e = step(0.5, t); arc = 0.0;
      } else {
        vec3 q2 = mix(WA, WB, e) - uMid;
        if (uStyle == 0) { q2.xz = rot(arc * (1.8 + h2 * 2.2)) * q2.xz; q2 *= 1.0 + arc * 0.22; q2.y += arc * (h0 - 0.5) * 0.7; }
        else if (uStyle == 1) { q2 += normalize(q2 + (vec3(h0, h1, h2) - 0.5) * 1.2 + 1e-4) * arc * (0.7 + h2 * 1.9); }
        else if (uStyle == 2) { q2.z += arc * (0.9 + h2 * 2.6); q2.xy *= 1.0 + arc * 0.3; }
        else if (uStyle == 5) { q2.z += arc * (0.1 + h2 * 0.36); q2.y += arc * (h0 - 0.5) * 0.16; }
        else { q2.y += arc * (0.6 + h2 * 1.6); q2.x += arc * (h0 - 0.5) * 1.2; }
        P = uMid + q2;
        P += flow(P * 1.2 + h0, uTime * 0.7) * arc * (0.1 + h1 * 0.22) * (1.0 + uChaos) * (uStyle == 5 ? 0.35 : 1.0);
      }
      col = mix(cA, cB, e);
      br = mix(bA * uGA, bB * uGB, e) * (1.0 + arc * 0.7) * fade;
    }
  }
  P += flow(P * 1.6 + h2 * 3.0, uTime * 0.45) * (0.006 + uChaos * 0.05);

  vec4 V = uView * vec4(P, 1.0);
  float z = -V.z;
  if (z < 0.08 || br <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vCol = vec3(0.0); vSoft = 0.0; return; }

  // The cursor, its trail and click shockwaves, in screen space (units of half the screen height).
  vec2 s = V.xy / (z * uTanHalf), disp = vec2(0.0);
  float glow = 0.0;
  { vec2 d = s - uMouse.xy; float f = exp(-dot(d, d) * 38.0); disp += d * f * 0.55 + uMouse.zw * f * 0.035; glow += f; }
  for (int i = 0; i < 8; i++) {
    vec4 T = uTrail[i]; vec2 d = s - T.xy; float f = exp(-dot(d, d) * 70.0) * T.w;
    disp += (vec2(-d.y, d.x) * 1.4 + d * 0.5) * f; glow += f * 0.4;
  }
  for (int i = 0; i < 2; i++) {
    vec4 S = uShock[i]; vec2 d = s - S.xy; float r = length(d);
    float band = exp(-pow((r - S.z) * 12.0, 2.0)) * S.w;
    disp += d / max(r, 1e-3) * band * 0.09; glow += band * 1.6;
  }
  // A clearing for words laid over the picture (uClear: centre and half size, in the same units;
  // uClearK: how far it is in): the particles under them fade and draw back a little, so the words
  // sit inside the picture and stay easy to read.
  float clr = 0.0;
  if (uClearK > 0.0) {
    vec2 q = abs(s - uClear.xy) - uClear.zw;
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    clr = (1.0 - smoothstep(-0.05, 0.08, sd)) * uClearK;
    disp += (s - uClear.xy) * clr * 0.16;
  }
  V.xy += disp * z * uTanHalf;
  gl_Position = uProj * V;

  // Size from distance; out-of-focus points grow into soft discs with the same energy.
  float sz = uSize * uPx / z, coc = abs(z - uFocus) * uAperture * uPx / z;
  float S = clamp(sz + coc, 1.0, uMaxPt);
  float en = min(1.0, (sz * sz) / (S * S));
  if (sz + coc < 1.0) en = (sz + coc) * (sz + coc);
  vSoft = clamp(coc / (sz + 1.5), 0.0, 1.0);
  vCol = col * br * uBright * en * (1.0 + glow * 0.9) * (1.0 - 0.86 * clr);
  gl_PointSize = S;
}`;

  var VS_DUST = HEAD + LIB + `
uniform mat4 uView, uProj;
uniform vec3 uC1, uC2;
uniform float uTime, uPx, uSize, uFocus, uAperture, uBright, uMaxPt;
out vec3 vCol;
out float vSoft;
void main() {
  uint u = uint(gl_VertexID);
  float a = hf(u * 5u + 11u), b = hf(u * 5u + 12u), c = hf(u * 5u + 13u), d = hf(u * 5u + 14u);
  vec3 p = (vec3(a, b, c) - 0.5) * vec3(16.0, 10.0, 15.0);
  p.y = mod(p.y + 5.0 + uTime * (0.02 + d * 0.05), 10.0) - 5.0;
  p += flow(p * 0.3 + d * 5.0, uTime * 0.15) * 0.35;
  vec4 V = uView * vec4(p, 1.0);
  float z = -V.z;
  if (z < 0.25) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vCol = vec3(0.0); vSoft = 0.0; return; }
  gl_Position = uProj * V;
  float sz = uSize * (0.5 + d) * uPx / z, coc = abs(z - uFocus) * uAperture * uPx / z;
  float S = clamp(sz + coc, 1.0, uMaxPt);
  float en = max(min(1.0, (sz * sz) / (S * S)), 0.03);
  float tw = 0.55 + 0.45 * sin(uTime * (0.4 + d * 1.6) + a * 40.0);
  vCol = mix(uC1, uC2, b) * uBright * tw * en;
  vSoft = clamp(coc / (sz + 1.0), 0.0, 1.0);
  gl_PointSize = S;
}`;

  var FS_POINT = HEAD + `
in vec3 vCol;
in float vSoft;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  float sharp = exp(-r2 * 5.0);
  float disc = (1.0 - smoothstep(0.8, 1.0, r)) * (0.62 + 0.38 * smoothstep(0.35, 0.95, r)) * 0.5;
  o = vec4(vCol * mix(sharp, disc, vSoft), 1.0);
}`;

  /* ---------- post ---------- */
  var VS_QUAD = HEAD + `
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

  var DOWN13 = `
uniform sampler2D uTex;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 o;
vec3 S(float x, float y) { return texture(uTex, vUv + vec2(x, y) * uTexel).rgb; }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 kar(vec3 a, vec3 b, vec3 c, vec3 d) {
  float wa = 1.0 / (1.0 + lum(a)), wb = 1.0 / (1.0 + lum(b)), wc = 1.0 / (1.0 + lum(c)), wd = 1.0 / (1.0 + lum(d));
  return (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);
}`;

  // First step of the bloom chain: 13-tap downsample with a Karis average (tames single bright
  // particles that would otherwise flicker), then a soft threshold.
  var FS_PRE = HEAD + DOWN13 + `
uniform vec2 uTh;
uniform float uDec, uEnc;
void main() {
  vec3 a = S(-2.0, 2.0), b = S(0.0, 2.0), c = S(2.0, 2.0), d = S(-2.0, 0.0), e = S(0.0, 0.0), f = S(2.0, 0.0);
  vec3 g = S(-2.0, -2.0), h = S(0.0, -2.0), i = S(2.0, -2.0), j = S(-1.0, 1.0), k = S(1.0, 1.0), l = S(-1.0, -1.0), m = S(1.0, -1.0);
  vec3 c0 = (kar(j, k, l, m) * 0.5 + (kar(a, b, d, e) + kar(b, c, e, f) + kar(d, e, g, h) + kar(e, f, h, i)) * 0.125) * uDec;
  float br = max(c0.r, max(c0.g, c0.b));
  float rq = clamp(br - uTh.x + uTh.y, 0.0, 2.0 * uTh.y);
  rq = rq * rq / (4.0 * uTh.y + 1e-4);
  c0 *= max(rq, br - uTh.x) / max(br, 1e-4);
  o = vec4(c0 * uEnc, 1.0);
}`;

  var FS_DOWN = HEAD + DOWN13 + `
void main() {
  vec3 a = S(-2.0, 2.0), b = S(0.0, 2.0), c = S(2.0, 2.0), d = S(-2.0, 0.0), e = S(0.0, 0.0), f = S(2.0, 0.0);
  vec3 g = S(-2.0, -2.0), h = S(0.0, -2.0), i = S(2.0, -2.0), j = S(-1.0, 1.0), k = S(1.0, 1.0), l = S(-1.0, -1.0), m = S(1.0, -1.0);
  vec3 r = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  o = vec4(r, 1.0);
}`;

  var FS_UP = HEAD + `
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uK;
in vec2 vUv;
out vec4 o;
vec3 S(float x, float y) { return texture(uTex, vUv + vec2(x, y) * uTexel).rgb; }
void main() {
  vec3 r = (S(-1.0, 1.0) + S(1.0, 1.0) + S(-1.0, -1.0) + S(1.0, -1.0)) + (S(0.0, 1.0) + S(0.0, -1.0) + S(-1.0, 0.0) + S(1.0, 0.0)) * 2.0 + S(0.0, 0.0) * 4.0;
  o = vec4(r / 16.0 * uK, 1.0);
}`;

  // Anamorphic streak: wide horizontal blur in a few passes with growing steps.
  var FS_STREAK = HEAD + `
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uStep;
in vec2 vUv;
out vec4 o;
void main() {
  vec3 r = texture(uTex, vUv).rgb * 0.2;
  float w[3] = float[3](0.17, 0.13, 0.1);
  for (int i = 0; i < 3; i++) {
    vec2 off = vec2(float(i + 1) * uStep * uTexel.x, 0.0);
    r += (texture(uTex, vUv + off).rgb + texture(uTex, vUv - off).rgb) * w[i];
  }
  o = vec4(r, 1.0);
}`;

  var FS_COMP = HEAD + LIB + `
uniform sampler2D uScene, uBloom, uStreak;
uniform vec2 uRes, uCenter, uGlow;
uniform vec3 uBg0, uBg1, uFlashCol, uStreakCol;
uniform float uAspect, uTime, uBloomK, uStreakK, uExposure, uZoom, uAberr, uFlash, uGrain, uVig, uFade, uDec;
in vec2 vUv;
out vec4 o;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 uv = vUv, dc = uv - uCenter;
  float ab = uAberr * (0.35 + dot(dc, dc) * 2.5);
  vec3 col = vec3(0.0);
  if (uZoom > 0.001) {
    for (int i = 0; i < 10; i++) {
      vec2 u = uCenter + dc * (1.0 - uZoom * float(i) / 9.0);
      col += vec3(texture(uScene, u + dc * ab).r, texture(uScene, u).g, texture(uScene, u - dc * ab).b);
    }
    col *= 0.1;
  } else {
    col = vec3(texture(uScene, uv + dc * ab).r, texture(uScene, uv).g, texture(uScene, uv - dc * ab).b);
  }
  col = (col + texture(uBloom, uv).rgb * uBloomK + texture(uStreak, uv).rgb * uStreakK * uStreakCol) * uDec;
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) * 2.0;
  float dg = length(p - uGlow);
  col = col * uExposure + uBg0 + uBg1 * exp(-dg * dg * 0.9);
  col += uFlashCol * uFlash;
  col = aces(col);
  float v = length((uv - 0.5) * vec2(uAspect * 0.8, 1.0));
  col *= mix(1.0, smoothstep(1.05, 0.25, v), uVig);
  col = pow(col, vec3(1.0 / 2.2));
  uint gx = uint(gl_FragCoord.x), gy = uint(gl_FragCoord.y), fr = uint(uTime * 60.0);
  col += (hf(gx * 1973u + gy * 9277u + fr * 26699u) - 0.5) * uGrain;
  o = vec4(col * uFade, 1.0);
}`;

  /* ---------- small matrix helpers (column-major) ---------- */
  function perspective(o, fovy, aspect, n, f) {
    var t = 1 / Math.tan(fovy / 2);
    o.fill(0); o[0] = t / aspect; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
  }
  function lookAt(o, e, c, roll) {
    var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz) || 1;
    zx /= l; zy /= l; zz /= l;
    var ux = Math.sin(roll || 0), uy = Math.cos(roll || 0), uz = 0;
    var xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1;
  }
  function mul3(A, B) {
    var r = new Array(9);
    for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) r[j * 3 + i] = A[i] * B[j * 3] + A[3 + i] * B[j * 3 + 1] + A[6 + i] * B[j * 3 + 2];
    return r;
  }
  // model = translate * Rx(pitch) * Rz(roll) * Ry(yaw) * scale
  function modelMatrix(o, T) {
    var y = T.rot[0], x = T.rot[1], z = T.rot[2], s = T.scale;
    var cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
    var R = mul3(mul3([1, 0, 0, 0, cx, sx, 0, -sx, cx], [cz, sz, 0, -sz, cz, 0, 0, 0, 1]), [cy, 0, -sy, 0, 1, 0, sy, 0, cy]);
    for (var c = 0; c < 3; c++) { for (var r = 0; r < 3; r++) o[c * 4 + r] = R[c * 3 + r] * s; o[c * 4 + 3] = 0; }
    o[12] = T.pos[0]; o[13] = T.pos[1]; o[14] = T.pos[2]; o[15] = 1;
  }

  /* ---------- the engine ---------- */
  function Engine(canvas, opts) {
    this.canvas = canvas;
    this.opts = opts || {};
    this.N = this.opts.N || 65536;
    this.W = 512;
    this.H = Math.ceil(this.N / this.W);
    this.layers = this.opts.layers || 12;
    this.count = this.opts.count || this.N;
    this.quality = 1;
    this.maxDpr = this.opts.maxDpr || 2;
    this.maxPixels = this.opts.maxPixels || 2.4e6;
    this.w = this.h = 0;
    this.view = new Float32Array(16); this.proj = new Float32Array(16);
    this.mA = new Float32Array(16); this.mB = new Float32Array(16);
    this.tanHalf = 0.27;
    var self = this;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.lost = true; }, false);
    canvas.addEventListener('webglcontextrestored', function () { self.lost = false; self.init(); }, false);
    this.ok = this.init();
  }

  Engine.prototype.init = function () {
    var gl = this.canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: !!this.opts.preserve, powerPreference: 'high-performance'
    });
    if (!gl) return false;
    this.gl = gl;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float');
    var progs = {
      part: [VS_PART, FS_POINT], dust: [VS_DUST, FS_POINT], pre: [VS_QUAD, FS_PRE], down: [VS_QUAD, FS_DOWN],
      up: [VS_QUAD, FS_UP], streak: [VS_QUAD, FS_STREAK], comp: [VS_QUAD, FS_COMP]
    };
    this.P = {};
    for (var k in progs) {
      var p = this.program(progs[k][0], progs[k][1]);
      if (!p) return false;
      this.P[k] = p;
    }
    this.vao = gl.createVertexArray();
    // shape storage: positions (xyz + build order) and parameters (kind, a, b, c)
    this.texPos = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texPos);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, this.W, this.H, this.layers);
    this.nearest(gl.TEXTURE_2D_ARRAY);
    this.texAux = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texAux);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, this.W, this.H, this.layers);
    this.nearest(gl.TEXTURE_2D_ARRAY);
    var range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
    this.maxPoint = Math.min(range ? range[1] : 64, 64);
    this.w = this.h = 0;
    if (this.gl.isContextLost()) return false;
    // After a lost context the shapes are gone from the GPU: reels.js regenerates them (they are seeded).
    if (this.restored && this.onRestore) this.onRestore();
    this.restored = true;
    return true;
  };

  Engine.prototype.nearest = function (target) {
    var gl = this.gl;
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  Engine.prototype.program = function (vs, fs) {
    var gl = this.gl;
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        console.warn('[engine] shader:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    var p = gl.createProgram();
    gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      console.warn('[engine] link:', gl.getProgramInfoLog(p));
      return null;
    }
    return { p: p, u: {} };
  };

  Engine.prototype.use = function (prog) { this.gl.useProgram(prog.p); this.cur = prog; };
  Engine.prototype.loc = function (name) {
    var u = this.cur.u;
    if (!(name in u)) u[name] = this.gl.getUniformLocation(this.cur.p, name);
    return u[name];
  };
  Engine.prototype.f1 = function (n, v) { this.gl.uniform1f(this.loc(n), v); };
  Engine.prototype.i1 = function (n, v) { this.gl.uniform1i(this.loc(n), v); };
  Engine.prototype.f2 = function (n, a, b) { this.gl.uniform2f(this.loc(n), a, b); };
  Engine.prototype.f3 = function (n, v) { this.gl.uniform3f(this.loc(n), v[0], v[1], v[2]); };
  Engine.prototype.f4v = function (n, v) { this.gl.uniform4fv(this.loc(n), v); };
  Engine.prototype.m4 = function (n, m) { this.gl.uniformMatrix4fv(this.loc(n), false, m); };

  // Put a shape ({pos: Float32Array(N*4), aux: Float32Array(N*4)}) in layer i of the texture array.
  Engine.prototype.setShape = function (i, shape) {
    if (!this.gl || this.lost) return;
    var gl = this.gl, n = this.W * this.H, pos = shape.pos, aux = shape.aux;
    if (pos.length < n * 4) { var p2 = new Float32Array(n * 4); p2.set(pos); pos = p2; }
    var a8 = new Uint8Array(n * 4), m = Math.min(aux.length, n * 4);
    for (var j = 0; j < m; j += 4) {
      a8[j] = aux[j];
      a8[j + 1] = Math.max(0, Math.min(255, Math.round(aux[j + 1] * 255)));
      a8[j + 2] = Math.max(0, Math.min(255, Math.round(aux[j + 2] * 255)));
      a8[j + 3] = Math.max(0, Math.min(255, Math.round(aux[j + 3] * 255)));
    }
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texPos);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, this.W, this.H, 1, gl.RGBA, gl.FLOAT, pos);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texAux);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, this.W, this.H, 1, gl.RGBA, gl.UNSIGNED_BYTE, a8);
  };

  Engine.prototype.target = function (w, h) {
    var gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, this.hdr ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, w: w, h: h };
  };

  Engine.prototype.alloc = function () {
    var gl = this.gl, self = this;
    function free(r) { if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); } }
    free(this.scene); (this.mips || []).forEach(free); (this.streaks || []).forEach(free);
    this.scene = this.target(this.w, this.h);
    if (this.hdr && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      // half-float targets advertised but not usable: fall back to 8-bit with headroom
      free(this.scene); this.hdr = false; this.scene = this.target(this.w, this.h);
    }
    this.mips = [];
    var w = this.w, h = this.h;
    for (var i = 0; i < 6; i++) {
      w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
      this.mips.push(this.target(w, h));
      if (w < 8 || h < 8) break;
    }
    var m1 = this.mips[Math.min(1, this.mips.length - 1)];
    this.streaks = [self.target(m1.w, m1.h), self.target(m1.w, m1.h)];
  };

  Engine.prototype.resize = function () {
    var c = this.canvas, cw = c.clientWidth || window.innerWidth, ch = c.clientHeight || window.innerHeight;
    var s = Math.min(window.devicePixelRatio || 1, this.maxDpr) * this.quality;
    var cap = Math.sqrt(this.maxPixels / Math.max(1, cw * ch));
    if (s > cap) s = cap;
    var w = Math.max(2, Math.round(cw * s)), h = Math.max(2, Math.round(ch * s));
    if (w === this.w && h === this.h) return;
    c.width = w; c.height = h; this.w = w; this.h = h; this.cssH = ch;
    this.alloc();
  };

  // World point to screen, in the units the shader uses for the cursor (y from -1 to 1).
  Engine.prototype.project = function (p, out) {
    var v = this.view;
    var x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], z = v[2] * p[0] + v[6] * p[1] + v[10] * p[2] + v[14];
    var d = Math.max(0.05, -z);
    out[0] = x / (d * this.tanHalf); out[1] = y / (d * this.tanHalf);
    return out;
  };

  Engine.prototype.quad = function (rt) {
    var gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt ? rt.f : null);
    if (rt) gl.viewport(0, 0, rt.w, rt.h); else gl.viewport(0, 0, this.w, this.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  Engine.prototype.tex = function (unit, t, name) {
    var gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); this.i1(name, unit);
  };

  /* Draw one frame. S is the whole state, see reels.js. */
  Engine.prototype.render = function (S) {
    if (!this.ok || this.lost) return;
    var gl = this.gl;
    this.resize();
    var aspect = this.w / this.h, cam = S.cam;
    this.tanHalf = Math.tan(cam.fov / 2);
    this.aspect = aspect;
    perspective(this.proj, cam.fov, aspect, 0.05, 80);
    lookAt(this.view, cam.pos, cam.target, cam.roll);
    modelMatrix(this.mA, S.A); modelMatrix(this.mB, S.B);
    var px = this.h / (2 * this.tanHalf), enc = this.hdr ? 1 : 0.25, maxPt = Math.min(this.maxPoint, Math.max(24, this.h * 0.045));

    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.f);
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);

    // ambient dust, mostly out of focus
    if (S.dust.count > 0) {
      this.use(this.P.dust);
      this.m4('uView', this.view); this.m4('uProj', this.proj);
      this.f3('uC1', S.dust.c1); this.f3('uC2', S.dust.c2);
      this.f1('uTime', S.time); this.f1('uPx', px); this.f1('uSize', S.dust.size);
      this.f1('uFocus', S.focus); this.f1('uAperture', S.dust.aperture); this.f1('uBright', S.dust.bright * enc); this.f1('uMaxPt', maxPt);
      gl.drawArrays(gl.POINTS, 0, S.dust.count);
    }

    // the swarm
    this.use(this.P.part);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texPos); this.i1('uPos', 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texAux); this.i1('uAux', 1);
    this.i1('uW', this.W);
    this.i1('uLA', S.A.layer); this.i1('uLB', S.B.layer); this.i1('uFA', S.A.fx); this.i1('uFB', S.B.fx); this.i1('uStyle', S.style);
    this.m4('uMA', this.mA); this.m4('uMB', this.mB); this.m4('uView', this.view); this.m4('uProj', this.proj);
    this.f3('uA1', S.A.c1); this.f3('uA2', S.A.c2); this.f3('uB1', S.B.c1); this.f3('uB2', S.B.c2);
    this.f3('uMid', S.mid); this.f3('uLook', S.look);
    this.f1('uGA', S.A.gain); this.f1('uGB', S.B.gain); this.f1('uMorph', S.morph); this.f1('uTime', S.time);
    this.f1('uPx', px); this.f1('uSize', S.size); this.f1('uFocus', S.focus); this.f1('uAperture', S.aperture);
    this.f1('uBright', S.bright * enc * (S.countGain || 1)); this.f1('uMaxPt', maxPt); this.f1('uChaos', S.chaos); this.f1('uTanHalf', this.tanHalf); this.f1('uPipe', S.pipe || 0);
    this.f4v('uMouse', S.mouse); this.f4v('uTrail', S.trail); this.f4v('uShock', S.shock);
    this.f4v('uClear', S.clear || ZERO4); this.f4v('uStory', S.story || ZERO4); this.f1('uClearK', S.clearK || 0);
    gl.drawArrays(gl.POINTS, 0, Math.min(this.count, this.N));
    gl.disable(gl.BLEND);

    // bloom: threshold + downsample chain, then tent upsample back up (additive)
    var P = S.post, mips = this.mips, i;
    this.use(this.P.pre);
    this.tex(0, this.scene.t, 'uTex'); this.f2('uTexel', 1 / this.w, 1 / this.h);
    this.f2('uTh', P.threshold, P.knee); this.f1('uDec', 1 / enc); this.f1('uEnc', enc);
    this.quad(mips[0]);
    this.use(this.P.down);
    for (i = 1; i < mips.length; i++) {
      this.tex(0, mips[i - 1].t, 'uTex'); this.f2('uTexel', 1 / mips[i - 1].w, 1 / mips[i - 1].h);
      this.quad(mips[i]);
    }
    // streak from the 1/4 level, before the upsample adds the wider levels into it
    var src = mips[Math.min(1, mips.length - 1)], st = this.streaks, steps = [1, 3, 9, 27];
    this.use(this.P.streak);
    for (i = 0; i < steps.length; i++) {
      var from = i === 0 ? src : st[(i + 1) & 1], to = st[i & 1];
      this.tex(0, from.t, 'uTex'); this.f2('uTexel', 1 / from.w, 1 / from.h); this.f1('uStep', steps[i]);
      this.quad(to);
    }
    var streakTex = st[(steps.length - 1) & 1].t;
    this.use(this.P.up);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (i = mips.length - 1; i > 0; i--) {
      this.tex(0, mips[i].t, 'uTex'); this.f2('uTexel', 1 / mips[i].w, 1 / mips[i].h); this.f1('uK', 1);
      this.quad(mips[i - 1]);
    }
    gl.disable(gl.BLEND);

    // composite to the screen
    this.use(this.P.comp);
    this.tex(0, this.scene.t, 'uScene'); this.tex(1, mips[0].t, 'uBloom'); this.tex(2, streakTex, 'uStreak');
    this.f2('uRes', this.w, this.h); this.f2('uCenter', P.center[0], P.center[1]); this.f2('uGlow', P.glow[0], P.glow[1]);
    this.f3('uBg0', P.bg0); this.f3('uBg1', P.bg1); this.f3('uFlashCol', P.flashCol); this.f3('uStreakCol', P.streakCol);
    this.f1('uAspect', aspect); this.f1('uTime', S.time); this.f1('uBloomK', P.bloom); this.f1('uStreakK', P.streak);
    this.f1('uExposure', P.exposure); this.f1('uZoom', P.zoom); this.f1('uAberr', P.aberr); this.f1('uFlash', P.flash);
    this.f1('uGrain', P.grain); this.f1('uVig', P.vig); this.f1('uFade', P.fade); this.f1('uDec', 1 / enc);
    this.quad(null);
  };

  Engine.create = function (canvas, opts) {
    try {
      var e = new Engine(canvas, opts);
      return e.ok ? e : null;
    } catch (err) {
      console.warn('[engine]', err);
      return null;
    }
  };

  window.Engine = Engine;
})();
