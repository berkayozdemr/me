/* Shapes: the point clouds the particle film morphs between.
   Every shape is N points. pos holds x, y, z and a build order (0 to 1: when the point
   arrives while the shape assembles). aux holds a kind and three parameters that the
   vertex shader in engine.js uses for each shape's own small animation (lit hotel
   windows, ships on their routes, signals in a network, an eye that looks at you).
   Seeded random numbers, so the shapes look the same on every visit. */
(function () {
  'use strict';

  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { return (r() + r() + r() - 1.5) * 2; }
  var TAU = Math.PI * 2;

  /* ---------- builder ---------- */
  function Builder(N, seed) {
    this.N = N; this.n = 0; this.r = rng(seed);
    this.pos = new Float32Array(N * 4); this.aux = new Float32Array(N * 4);
    this.core = new Uint8Array(N);
  }
  // x, y, z, build order, kind, a, b, c, core (counts for the bounding box; default yes)
  Builder.prototype.put = function (x, y, z, o, k, a, b, c, core) {
    if (this.n >= this.N) return;
    var i = this.n * 4, p = this.pos, q = this.aux;
    p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = o < 0 ? 0 : o > 1 ? 1 : o;
    q[i] = k || 0; q[i + 1] = a || 0; q[i + 2] = b || 0; q[i + 3] = c || 0;
    this.core[this.n] = core === false ? 0 : 1;
    this.n++;
  };
  // Centre the points so far and scale them so the larger of width and height spans [-1, 1].
  // Only "core" points count for the box; all points so far are moved.
  Builder.prototype.normalize = function () {
    var p = this.pos, minX = 1e9, minY = 1e9, minZ = 1e9, maxX = -1e9, maxY = -1e9, maxZ = -1e9, i;
    for (i = 0; i < this.n; i++) {
      if (!this.core[i]) continue;
      var x = p[i * 4], y = p[i * 4 + 1], z = p[i * 4 + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
    var s = 2 / Math.max(maxX - minX, maxY - minY, 1e-6);
    for (i = 0; i < this.n; i++) {
      p[i * 4] = (p[i * 4] - cx) * s; p[i * 4 + 1] = (p[i * 4 + 1] - cy) * s; p[i * 4 + 2] = (p[i * 4 + 2] - cz) * s;
    }
    this.box = [(maxX - minX) * s / 2, (maxY - minY) * s / 2];
    return s;
  };
  Builder.prototype.done = function () {
    var r = this.r;
    // Top up (only happens if a generator stopped short): repeat random earlier points.
    while (this.n < this.N) {
      var j = (r() * Math.max(1, this.n)) | 0;
      this.put(this.pos[j * 4], this.pos[j * 4 + 1], this.pos[j * 4 + 2], this.pos[j * 4 + 3],
        this.aux[j * 4], this.aux[j * 4 + 1], this.aux[j * 4 + 2], this.aux[j * 4 + 3], false);
    }
    return { pos: this.pos, aux: this.aux, box: this.box || [1, 1], core: this.core };
  };

  // Points along a segment, with a little thickness.
  function onLine(r, out, x1, y1, z1, x2, y2, z2, th) {
    var t = r();
    out[0] = x1 + (x2 - x1) * t + gauss(r) * th; out[1] = y1 + (y2 - y1) * t + gauss(r) * th; out[2] = z1 + (z2 - z1) * t + gauss(r) * th;
    return t;
  }
  function inBall(r, out, x, y, z, rad) {
    var u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u), k = Math.cbrt(r()) * rad;
    out[0] = x + Math.cos(a) * s * k; out[1] = y + u * k; out[2] = z + Math.sin(a) * s * k;
  }
  // A grid of dots on the ground (y = gy), fading out with distance: an architectural "plinth".
  function groundGrid(b, frac, gy, rad, step) {
    var r = b.r, P = [0, 0, 0], n = Math.round(b.N * frac);
    for (var i = 0; i < n; i++) {
      var along = r() < 0.5, line = Math.round((r() * 2 - 1) * rad / step) * step, t = (r() * 2 - 1) * rad;
      var x = along ? t : line, z = along ? line : t, d = Math.sqrt(x * x + z * z);
      if (d > rad || r() < d / rad * 0.7) { i--; continue; }
      P[0] = x + gauss(r) * 0.003; P[2] = z + gauss(r) * 0.003;
      b.put(P[0], gy, P[2], r() * 0.12, 2, d / rad, r(), 0, false);
    }
  }


  /* ---------- text ---------- */
  // Rasterise lines of text and return the filled pixels and the edge pixels.
  function textPixels(lines, font, px, stretch) {
    var m = document.createElement('canvas').getContext('2d');
    m.font = font.replace('{px}', px + 'px');
    if (stretch) m.fontStretch = stretch;
    var wMax = 0;
    lines.forEach(function (l) { wMax = Math.max(wMax, m.measureText(l).width); });
    var lh = px * 1.08, pad = Math.ceil(px * 0.25);
    var w = Math.ceil(wMax + pad * 2), h = Math.ceil(lh * lines.length + pad * 2);
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.font = m.font; if (stretch) x.fontStretch = stretch;
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach(function (l, i) { x.fillText(l, w / 2, pad + lh * (i + 0.52)); });
    var d = x.getImageData(0, 0, w, h).data, fill = [], edge = [];
    function on(px2, py2) { return px2 >= 0 && py2 >= 0 && px2 < w && py2 < h && d[(py2 * w + px2) * 4 + 3] > 110; }
    for (var py = 0; py < h; py++) for (var px2 = 0; px2 < w; px2++) {
      if (!on(px2, py)) continue;
      fill.push(px2, py);
      if (!on(px2 - 1, py) || !on(px2 + 1, py) || !on(px2, py - 1) || !on(px2, py + 1)) edge.push(px2, py);
    }
    return { w: w, h: h, fill: fill, edge: edge };
  }

  // Fill `count` points of builder b with text. Kind 0 = fill, 1 = outline.
  function putText(b, count, lines, font, opts) {
    opts = opts || {};
    var T = textPixels(lines, font, opts.px || 200, opts.stretch), r = b.r;
    var nf = T.fill.length / 2, ne = T.edge.length / 2, edgeShare = opts.edge == null ? 0.3 : opts.edge;
    for (var i = 0; i < count; i++) {
      var useEdge = ne > 0 && r() < edgeShare, arr = useEdge ? T.edge : T.fill, n = useEdge ? ne : nf;
      var k = (r() * n) | 0, px = arr[k * 2] + r() - 0.5, py = arr[k * 2 + 1] + r() - 0.5;
      var x = (px - T.w / 2) / T.h, y = -(py - T.h / 2) / T.h, z = (r() - 0.5) * (opts.depth || 0.05);
      b.put(x, y, z, (px / T.w) * 0.8 + r() * 0.2, useEdge ? 1 : 0, r(), px / T.w, 0, true);
    }
  }

  /* Natural Earth 1:110m land (public domain), 1 bit per degree, rows from 90N, 45 bytes a row, MSB = west. */
  var LAND = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAP//gAAD//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB//////Hf///8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAf/////////////AAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAAAAAAAAAAAB/////////////wAAAAX/8AAP8AAAAAAfwAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAOB////g////////AAAAD//wAAAAAAAAAAH/gAAAAAAAAAAAAAAAAAAAAAAAeP3vv/7////////+AAAAB//AAAAAAAAAAAAf8AAAAAAAAAAAA' +
    'AAAAAAAAAA8+AL4f/g////////+AAAAAfvgAAAAAAAAAAAF+AAAAAAAAAAAAAAAAAAAAAH/3R////gP////////AAAAAHAAAAAAAf4AAAHP//AAAA8AAAAAA' +
    'AAAAAAAAACP/5///8AAAf/////+AAAAAAAAAAAAf+AAAH////gAAD//gAAAAAAAAAAAAAf4+AN//+AAAP/////+AAAAAAAAAAAAeAAAAP///4AAAA/nAAAAA' +
    'AAAAAAAAAf/B8///3wAAH/////8AAAAAAAAAAAB4AEAP//////H4AfAAAAAAAAAAAAAAA//+5/9//4AAD/////wAAAAAAAAAAAHwAHt////////8Af/AAAAA' +
    '4AABgAAAA///8f8///AAD/////wAAAAAAAiAAAHwA//////////8///gQAADwAA//+gAOYf//1+///+AB/////4AAAAAAH/wAAB8A/v/////////////8AID' +
    'AAD///+P/////v/j///AB////+AAAAAAAf//gAAA+/////////////////P+4Af//////////H/z4f/AAf///4AAAAAAD///4eB/////////////////////' +
    '/AH/////////////45/wA///8AAAAAAAP////e///////////////////////4f/////////////gD/+A///wAycAAAAf///////////////////////////' +
    '///////////////7g/+4Af//AB/+AAAA/+f+X///////////////////////jwf/////////////9//oAf/wAA/8AAAD/8//////////////////////////' +
    'APH////////////PcB/wAP/gAAfgAAAP/3/////////////////////////+gCP////////////A///gAD/AAAAAAAB//H//////////////////////////' +
    'AAf///////////wAG/5AAD/AAAAAAAD//H/////////////////////////gAA////////////wAA/4QAB+AAAAAAAB//n//////////////////////D/+A' +
    'AAb/zwH///////wAA/44AAAAAAAAAAB//D//////////////////////D6IAAAAv4AA///////4AB//8AAAAAAAAA4B5/B///////////////////4AYPgAA' +
    'AAAH8AAD///////AAf/8AAAAAAAAA+AP+H///////////////////gAA/wAAAAAfQAAB///////wAf/+AAAAAAAAB8AO8H///////////////////AAB/wAA' +
    'AAD8AAAA////////x///gAAAAAAAD8AP4H//////////////////+AAB/AAAAAGAAAAD////////z///4AAAAAAAH/AP////////////////////+yAB/gAA' +
    'AAAAAAADP///////x///+AAAAAAAPfj//////////////////////+AB+AAAAAAAAAABv///////5///+AAAAAAAPfz///////////////////////AA4AAA' +
    'AAAAAAAAD///////////+AAAAAAAM/////////////////////////AA4AAAAAAAAAAAH///////////MAAAAAAAA////////////////////////7AAAAAA' +
    'AAAAAAAAH//////////+fgAAAAAAAj///////////////////////7AAAAAAAAAAAAAAA//////////w/wAAAAAAAf///////////////////////+gAAAAA' +
    'AAAAAAAAAf/////////x/wAAAAAAAf////////7//////////////yAAAAAAAAAAAAAAAf/////////9DgAAAAAAAD////////g//////////////nAAAAAA' +
    'AAAAAAAAAP//////////gAAAAAAAAD/////P/+A/////////////+GAAAAAAAAAAAAAAAP/////////4AAAAAAAAAD/////Hf8D/////////////8HQAAAAA' +
    'AAAAAAAAAf////////5gAAAAAAAAP//3z/+AH+D/////////////8PwAAAAAAAAAAAAAAf////////wAAAAAAAAAH/4P5/8HB+A////////////+wfgAAAAA' +
    'AAAAAAAAAf////////4AAAAAAAAAP/8M+f//n/Af///////////8AdAAAAAAAAAAAAAAAf////////gAAAAAAAAAH/gMP/////gf///////////8AcAAAAAA' +
    'AAAAAAAAAP///////8AAAAAAAAAAP/AMH/P///g///////////fwAMAAAAAAAAAAAAAAAP///////8AAAAAAAAAAP/gI/Pv///A//////////+T4AYAAAAAA' +
    'AAAAAAAAAH///////4AAAAAAAAAAH/A3+Hn///g///////////78C4AAAAAAAAAAAAAAAD///////4AAAAAAAAAAH8//MHH///w///////////48D4AAAAAA' +
    'AAAAAAAAAB///////4AAAAAAAAAAB//+AB4P//////////////A8/4AAAAAAAAAAAAAAAB///////wAAAAAAAAAAB//+AAgP//////////////g7/gAAAAAA' +
    'AAAAAAAAAAf//////AAAAAAAAAAAH///AAAB//////////////gH8AAAAAAAAAAAAAAAAAP/////8AAAAAAAAAAAP///8PAD//////////////wHwAAAAAAA' +
    'AAAAAAAAAAH/////4AAAAAAAAAAAP///+f/7//////////////wDAAAAAAAAAAAAAAAAAAH/////4AAAAAAAAAAAP/////////////////////wAAAAAAAAA' +
    'AAAAAAAAAAD////i8AAAAAAAAAAAf/////////////////////4AAAAAAAAAAAAAAAAAAAB///gAcAAAAAAAAAAB//////////v///////////wAAAAAAAAA' +
    'AAAAAAAAAAD//+AAcgAAAAAAAAAD//////////3///////////gAAAAAAAAAAAAAAAAAAAA7/+AAdwAAAAAAAAAH///////+//9///////////AAAAAAAAAA' +
    'AAAAAAAAAAAf/+AANgAAAAAAAAAH///////+//8f//////////QAAAAAAAAAAAAAAAAAAAAc/+AABgAAAAAAAAAP///////+f//4Af///////+wAAAAAAAAA' +
    'AAAAAAAAAAAGf+AAcgAAAAAAAAAf////////P//+Af///////8wAAAAAAAAAAAAIAAAAAAAGf+AB/gAAAAAAAAAf////////n///AH///////wwAAAAAAAAA' +
    'AAAPAAAAAAAAP+B9H4AAAAAAAAA/////////3///AD///v//8AgAAAAAAAAAAAABgAAAAAAAP+B8B8AAAAAAAAAf////////n//+AD//8P/+YAAAAAAAAAAA' +
    'AAABwAAAAAAAP/B4A/4AAAAAAAAf////////z//8AA//wH/88AAAAAAAAAAAAAAAgAAAAAAAD//4B3/gAAAAAAAf////////x//8AAf/AD/+4A4AAAAAAAAA' +
    'AAAAAAAAAAAAB//wAwjgAAAAAAAf////////5//4AAf/AD/+AA4AAAAAAAAAAAAAAAAAAAAAAP/0AAAAAAAAAAAf////////4//gAAf+AD//gB4AAAAAAAAA' +
    'AAAAAAAAAAAAADP/gAAAAAAAAAAf////////8/+AAAf4ADf/gBwAAAAAAAAAAAAAAAAAAAAAAAH/gAAAAAAAAAA///////////wAAAP4AAf/gA4AAAAAAAAA' +
    'AAAAAAAAAAAAAAD/gAAAAAAAAAAf//////////gAAAP4AAP/wA8AAAAAAAAAAAAAAAAAAAAAAAAPgAoAAAAAAAAf/////////8MAAAPwAAP/wAzAAAAAAAAA' +
    'AAAAAAAAAAAAAAAHgH8AAAAAAAAf/////////x8AAAHwAAMfwBfAAAAAAAAAAAAAAAAAAAAAAAADgP//AAAAAAAH//////////8AAADwAAMfADfAAAAAAAAA' +
    'AAAAAAAAAAAAAAAD/f//AAAAAAAH//////////4AAAD4AAMOAGNgAAAAAAAAAAAAAAAAAAAAAAAA////gAAAAAAD//////////4AAAD8AAOEAEPgAAAAAAAA' +
    'AAAAAAAAAAAAAAAAN///wAAAAAAB//////////wAAABcAAOAAAfgAAAAAAAAAAAAAAAAAAAAAAAAA///6AAAAAAA//////////wAAAAcAAHgAMPgAAAAAAAA' +
    'AAAAAAAAAAAAAAAAA////wAAAAAAP/x///////gAAAAIABzgAfBAAAAAAAAAAAAAAAAAAAAAAAAAA////4AAAAAAPuB///////AAAAAAAB7wA+AAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAA////4AAAAAAAAAP/////+AAAAAAAA/wD8AAAAAAAAAAAAAAAAAAAAAAAAAAB////4AAAAAAAAAH/////+AAAAAAAAfwX+AQAAAAAAAA' +
    'AAAAAAAAAAAAAAAAB////+AAAAAAAAAH/////4AAAAAAAAP4f8xYAAAAAAAAAAAAAAAAAAAAAAAAH////8AAAAAAAAAH/////wAAAAAAAAHw//+YAAAAAAAA' +
    'AAAAAAAAAAAAAAAAH/////wAAAAAAAAP/////gAAAAAAAADwf98bwAAAAAAAAAAAAAAAAAAAAAAAH/////8AAAAAAAAP/////AAAAAAAAAD4f58D5gAAAAAA' +
    'AAAAAAAAAAAAAAAAH//////4AAAAAAAH////+AAAAAAAAAD8P7wN78AwAAAAAAAAAAAAAAAAAAAAH//////8AAAAAAAB////+AAAAAAAAAA+H55+//gcAAAA' +
    'AAAAAAAAAAAAAAAAP//////+AAAAAAAB////8AAAAAAAAAA8Ap8A3/wcAAAAAAAAAAAAAAAAAAAAH///////gAAAAAAB////4AAAAAAAAAAfABsAJ/zzAAAA' +
    'AAAAAAAAAAAAAAAAP///////wAAAAAAA////8AAAAAAAAAAH+AAAI//hgAAAAAAAAAAAAAAAAAAAD///////wAAAAAAA////8AAAAAAAAAAD/gAAA/8A4AAA' +
    'AAAAAAAAAAAAAAAAD///////gAAAAAAA////8AAAAAAAAAAAP37wB/OAGAAAAAAAAAAAAAAAAAAAB///////gAAAAAAA////8AAAAAAAAAAAAPnAAGHgHAAA' +
    'AAAAAAAAAAAAAAAAB///////AAAAAAAAf///+AAAAAAAAAAAAAmAACHgBgAAAAAAAAAAAAAAAAAAA//////+AAAAAAAAf///+AAAAAAAAAAAAAAB+HAAAAAA' +
    'AAAAAAAAAAAAAAAAA//////+AAAAAAAAf///+AwAAAAAAAAAAAAD+HAAAAAAAAAAAAAAAAAAAAAAAf/////8AAAAAAAA////+B4AAAAAAAAAAAA3+HAAAAAA' +
    'AAAAAAAAAAAAAAAAAf/////8AAAAAAAA////+B4AAAAAAAAAAAB/8HwAADAAAAAAAAAAAAAAAAAAAP/////8AAAAAAAB////+H4AAAAAAAAAAAD//HwAADAA' +
    'gAAAAAAAAAAAAAAAAD/////4AAAAAAAB////+P4AAAAAAAAAAAH//nwAABADAAAAAAAAAAAAAAAAAA/////4AAAAAAAB////4fwAAAAAAAAAAAP///4AAAAG' +
    'AAAAAAAAAAAAAAAAAAf////4AAAAAAAB////gPwAAAAAAAAAAAf///4AAAAGAAAAAAAAAAAAAAAAAAf////4AAAAAAAA////APwAAAAAAAAAAB////+AAAAA' +
    'AAAAAAAAAAAAAAAAAAf////wAAAAAAAAf//+AfgAAAAAAAAAAP////+AAMAAAAAAAAAAAAAAAAAAAAf////wAAAAAAAAf///AfAAAAAAAAAAA//////AAOAA' +
    'AAAAAAAAAAAAAAAAAAf////gAAAAAAAAP///AfAAAAAAAAAAB//////gADAAAAAAAAAAAAAAAAAAAAf///8AAAAAAAAAP///AfAAAAAAAAAAB//////gAAAA' +
    'AAAAAAAAAAAAAAAAAAf///wAAAAAAAAAP///AfAAAAAAAAAAB//////4AAAAAAAAAAAAAAAAAAAAAAf///AAAAAAAAAAP//8AOAAAAAAAAAAB//////4AAAA' +
    'AAAAAAAAAAAAAAAAAAf///AAAAAAAAAAP//4AAAAAAAAAAAAB//////8AAAAAAAAAAAAAAAAAAAAAAf///AAAAAAAAAAH//4AAAAAAAAAAAAA//////8AAAA' +
    'AAAAAAAAAAAAAAAAAA////AAAAAAAAAAD//4AAAAAAAAAAAAA//////8AAAAAAAAAAAAAAAAAAAAAA///+AAAAAAAAAAB//wAAAAAAAAAAAAAf/////8AAAA' +
    'AAAAAAAAAAAAAAAAAA///8AAAAAAAAAAB//gAAAAAAAAAAAAA//////8AAAAAAAAAAAAAAAAAAAAAA///4AAAAAAAAAAA//gAAAAAAAAAAAAAf/////4AAAA' +
    'AAAAAAAAAAAAAAAAAA///wAAAAAAAAAAB/+AAAAAAAAAAAAAAf/w///4AAAAAAAAAAAAAAAAAAAAAA///wAAAAAAAAAAA/8AAAAAAAAAAAAAAf+AP//wAAAA' +
    'AAAAAAAAAAAAAAAAAA///gAAAAAAAAAAA8AAAAAAAAAAAAAAAfIAH//wAADAAAAAAAAAAAAAAAAAAB//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAD//gAABg' +
    'AAAAAAAAAAAAAAAAAB//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/gAABwAAAAAAAAAAAAAAAAAD//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/AAAA+' +
    'AAAAAAAAAAAAAAAAAD//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8AAAA+AAAAAAAAAAAAAAAAAD/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAB8' +
    'AAAAAAAAAAAAAAAAAD/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+AAADYAAAAAAAAAAAAAAAAAH/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+AAAH4' +
    'AAAAAAAAAAAAAAAAAH/4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAHAAAAAAAAAAAAAAAAAAH/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAA/A' +
    'AAAAAAAAAAAAAAAAAH/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAAAAAAAAH/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4A' +
    'AAAAAAAAAAAAAAAAAP+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAP/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAP/gAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+AAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8D4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAH8BgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAB/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAPwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAAAAAAAAB4AAAAAAA4BAAAEAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAD8AAAAAAAAAAAAAAAAAAP8AAAAGAD//8f///wAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAH//34AP//////////4AAAAA' +
    'AAAAAAAAAAAAAAAAAAT4AAAAAAAAAAAAAAAGD////8A/////////////AAAAAAAAAAAAAAAAAAAAAA/8AAAAAAAAAAAQRwA//////8f/////////////8AAA' +
    'AAAAAAAAAAAAAAAAAA/+AAAAAAAABAH//////////8f///////////////gAAAAAAAAAAAAAB9AAAP/+AAAAAAAA/////////////5////////////////8A' +
    'AAAAAAAAAAAAD/AgAH/+AAAAAAAH//////////////////////////////8AAAAAAAAAD3wgD///////AAAAAAAf//////////////////////////////wA' +
    'AAAAAAB/////H//////+AAAAAAAf//////////////////////////////AAAAAAAH/////////////wAAAAAAP//////////////////////////////4AA' +
    'AAAGAf////////////8AAAAAAf///////////////////////////////wAAAAAH/////////////+AAAAQAP////////////////////////////////4AA' +
    'AAD3/////////////8AAAD+A/////////////////////////////////+AAAAB4/////////////wADAP+A/////////////////////////////////wAA' +
    'AAAAAP////////////h/h/+Af///////////////////////////////+AAAAAAB///////////////5AH9//////////////////////////////////AAA' +
    'AAAAP////////////////////////////////////////////////////8AAACAAP/////////////////////////////////////////////////////wA' +
    '////////////////////////////////////////////////////////////AAA///gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';


  /* ---------- the shapes ---------- */
  var G = {};

  // The opening: a slow spiral galaxy the swarm starts from. Not normalised: it fills the room.
  G.scatter = function (N) {
    var b = new Builder(N, 3), r = b.r, P = [0, 0, 0];
    for (var i = 0; i < N; i++) {
      if (r() < 0.78) {
        var arm = (r() * 3) | 0, t = Math.pow(r(), 0.65), ang = t * 5.2 + arm * TAU / 3 + gauss(r) * 0.18, rad = 0.2 + t * 3.1;
        var sp = 0.1 + (1 - t) * 0.12;
        P[0] = Math.cos(ang) * rad + gauss(r) * sp; P[2] = Math.sin(ang) * rad + gauss(r) * sp; P[1] = gauss(r) * 0.06 * (1.3 - t);
        b.put(P[0], P[1], P[2], t, 0, r(), t, 0);
      } else {
        inBall(r, P, 0, 0, 0, 4.2);
        b.put(P[0], P[1] * 0.6, P[2], 1, 0, r(), 1, 0);
      }
    }
    b.box = [3, 3];
    return b.done();
  };

  G.text = function (N, lines, font, seed, opts) {
    var b = new Builder(N, seed);
    putText(b, N, lines, font, opts);
    b.normalize();
    return b.done();
  };

  // HotelOps: 7 floors x 7 rooms x 4 sides = 196 rooms, each a small window.
  G.hotel = function (N) {
    var b = new Builder(N, 11), r = b.r, P = [0, 0, 0];
    var W = 1.3, H = 1.9, F = 7, C = 7, hw = W / 2, hh = H / 2, cw = W / C, fh = H / F;
    groundGrid(b, 0.08, -hh - 0.02, 1.7, 0.17);
    var rest = N - b.n;
    for (var i = 0; i < rest; i++) {
      var u = r(), x, y, z, kind = 0, a = 0, bb = 0;
      if (u < 0.6) {
        var face = (r() * 4) | 0, col = (r() * C) | 0, fl = (r() * F) | 0;
        var s = -hw + (col + 0.5) * cw + (r() - 0.5) * cw * 0.58;
        y = -hh + (fl + 0.5) * fh + (r() - 0.5) * fh * 0.5 + fh * 0.03;
        if (face === 0) { x = s; z = hw; } else if (face === 1) { x = hw; z = -s; } else if (face === 2) { x = -s; z = -hw; } else { x = -hw; z = s; }
        kind = 1; a = (face * 49 + fl * 7 + col) / 196; bb = fl / (F - 1);
      } else if (u < 0.9) {
        var v = r();
        if (v < 0.3) { x = r() < 0.5 ? -hw : hw; z = r() < 0.5 ? -hw : hw; y = -hh + r() * H; }
        else if (v < 0.78) {
          var lv = (r() * (F + 1)) | 0, side = (r() * 4) | 0, q = (r() * 2 - 1) * hw; y = -hh + lv * fh;
          if (side === 0) { x = q; z = hw; } else if (side === 1) { x = hw; z = q; } else if (side === 2) { x = q; z = -hw; } else { x = -hw; z = q; }
        } else {
          var f2 = (r() * 4) | 0, c2 = 1 + ((r() * (C - 1)) | 0), s2 = -hw + c2 * cw; y = -hh + r() * H;
          if (f2 === 0) { x = s2; z = hw; } else if (f2 === 1) { x = hw; z = -s2; } else if (f2 === 2) { x = -s2; z = -hw; } else { x = -hw; z = s2; }
        }
        x += gauss(r) * 0.004; y += gauss(r) * 0.004; z += gauss(r) * 0.004;
      } else {
        // roof: parapet outline, a plant-room box and an antenna
        var w2 = r();
        if (w2 < 0.45) { var e = r() * 4, q2 = (r() * 2 - 1) * hw; y = hh + 0.04; if (e < 1) { x = q2; z = hw; } else if (e < 2) { x = hw; z = q2; } else if (e < 3) { x = q2; z = -hw; } else { x = -hw; z = q2; } }
        else if (w2 < 0.85) { var bw = 0.32, bh = 0.18, ee = (r() * 12) | 0, t2 = r() * 2 - 1;
          var corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]], c0 = corners[ee % 4], c1 = corners[(ee + 1) % 4];
          if (ee < 4) { x = (c0[0] + (c1[0] - c0[0]) * (t2 * 0.5 + 0.5)) * bw / 2; z = (c0[1] + (c1[1] - c0[1]) * (t2 * 0.5 + 0.5)) * bw / 2; y = hh; }
          else if (ee < 8) { x = (c0[0] + (c1[0] - c0[0]) * (t2 * 0.5 + 0.5)) * bw / 2; z = (c0[1] + (c1[1] - c0[1]) * (t2 * 0.5 + 0.5)) * bw / 2; y = hh + bh; }
          else { x = c0[0] * bw / 2; z = c0[1] * bw / 2; y = hh + r() * bh; } x -= 0.18; z += 0.1; }
        else { x = 0.24; z = -0.2; y = hh + r() * 0.42; kind = 3; }
        x += gauss(r) * 0.004; z += gauss(r) * 0.004;
      }
      b.put(x, y, z, 0.12 + (y + hh) / (H + 0.4) * 0.78 + r() * 0.1, kind, a, bb, r());
    }
    b.normalize();
    return b.done();
  };

  /* ---------- the world, for the logistics globe ---------- */
  // 360 x 180 land mask (1 bit per degree), rasterised from Natural Earth 1:110m land via world-atlas.
  var LANDBITS = null;
  function landAt(lon, lat) {
    if (!LANDBITS) {
      var s = atob(LAND); LANDBITS = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) LANDBITS[i] = s.charCodeAt(i);
    }
    var col = Math.floor(lon + 180) % 360, row = Math.min(179, Math.max(0, Math.floor(90 - lat)));
    if (col < 0) col += 360;
    return (LANDBITS[row * 45 + (col >> 3)] & (0x80 >> (col & 7))) !== 0;
  }
  function sph(lat, lon, rad, out) {
    var la = lat * Math.PI / 180, lo = lon * Math.PI / 180, c = Math.cos(la);
    out[0] = c * Math.sin(lo) * rad; out[1] = Math.sin(la) * rad; out[2] = c * Math.cos(lo) * rad;
    return out;
  }
  // Container ports, roughly: Hamburg, Rotterdam, Shanghai, Singapore, Kaohsiung,
  // Los Angeles, New York, Santos, Jebel Ali. The routes are illustration only.
  var PORTS = [[53.5, 10], [51.9, 4.1], [31.2, 121.5], [1.3, 103.8], [22.6, 120.3], [33.7, -118.3], [40.7, -74], [-24, -46.3], [25, 55.1]];
  var ROUTES = [[0, 2], [1, 3], [4, 5], [0, 6], [2, 5], [7, 1], [8, 0], [3, 8], [4, 0], [6, 7]];

  G.globe = function (N) {
    var b = new Builder(N, 21), r = b.r, P = [0, 0, 0], Q = [0, 0, 0];
    // land dots on a Fibonacci lattice
    var dots = [], M = 16000, ga = Math.PI * (3 - Math.sqrt(5));
    for (var k = 0; k < M; k++) {
      var yy = 1 - (k + 0.5) / M * 2, lat = Math.asin(yy) * 180 / Math.PI, lon = ((k * ga) % TAU) * 180 / Math.PI - 180;
      if (landAt(lon, lat)) dots.push(lat, lon);
    }
    var nd = dots.length / 2;
    // route geometry: great circles, lifted
    var routes = ROUTES.map(function (rt) {
      var A = sph(PORTS[rt[0]][0], PORTS[rt[0]][1], 1, [0, 0, 0]), Bv = sph(PORTS[rt[1]][0], PORTS[rt[1]][1], 1, [0, 0, 0]);
      var dot = Math.max(-1, Math.min(1, A[0] * Bv[0] + A[1] * Bv[1] + A[2] * Bv[2]));
      return { A: A, B: Bv, w: Math.acos(dot) };
    });
    for (var i = 0; i < N; i++) {
      var u = r();
      if (u < 0.6 && nd) {
        var d = (r() * nd) | 0, la2 = dots[d * 2] + gauss(r) * 0.18, lo2 = dots[d * 2 + 1] + gauss(r) * 0.18;
        sph(la2, lo2, 1, P);
        b.put(P[0], P[1], P[2], 0.05 + (lo2 + 180) / 360 * 0.5 + r() * 0.05, 0, r(), (la2 + 90) / 180, 0);
      } else if (u < 0.72) {
        var z0 = r() * 2 - 1, a0 = r() * TAU, s0 = Math.sqrt(1 - z0 * z0);
        b.put(Math.cos(a0) * s0, z0, Math.sin(a0) * s0, r() * 0.4, 2, r(), 0, 0);
      } else if (u < 0.95) {
        var ri = (r() * routes.length) | 0, R = routes[ri], t = r(), w = R.w, sw = Math.sin(w) || 1;
        var ka = Math.sin((1 - t) * w) / sw, kb = Math.sin(t * w) / sw, lift = 1 + (0.06 + 0.22 * w / Math.PI) * Math.sin(Math.PI * t);
        Q[0] = (R.A[0] * ka + R.B[0] * kb) * lift; Q[1] = (R.A[1] * ka + R.B[1] * kb) * lift; Q[2] = (R.A[2] * ka + R.B[2] * kb) * lift;
        b.put(Q[0] + gauss(r) * 0.0025, Q[1] + gauss(r) * 0.0025, Q[2] + gauss(r) * 0.0025, 0.6 + t * 0.4, 1, t, ri / routes.length, r());
      } else {
        var pi = (r() * PORTS.length) | 0, ang = r() * TAU, rr = 0.03 + r() * 0.012;
        sph(PORTS[pi][0] + Math.sin(ang) * rr * 57.3, PORTS[pi][1] + Math.cos(ang) * rr * 57.3 / Math.max(0.2, Math.cos(PORTS[pi][0] * Math.PI / 180)), 1.005, P);
        b.put(P[0], P[1], P[2], 0.55, 3, pi / PORTS.length, r(), 0);
      }
    }
    b.normalize();
    return b.done();
  };

  // Fleet reporting: "98%" with speed lines streaming through it. Kinds: 0/1 text, 2 streaks.
  G.speed = function (N, font) {
    var b = new Builder(N, 31), r = b.r, nText = Math.round(N * 0.64);
    putText(b, nText, ['98%'], font, { px: 220, edge: 0.32, depth: 0.08 });
    b.normalize();
    var hy = b.box[1];
    for (var i = nText; i < N; i++) {
      var lane = (r() * 2 - 1) * (hy * 1.25), ph = r();
      b.put(-1.9 + ph * 3.8, lane, (r() - 0.5) * 0.9, 0.3 + r() * 0.7, 2, ph, r(), r(), false);
    }
    return b.done();
  };

  // AI assistant: a small neural network that passes signals layer by layer.
  G.network = function (N) {
    var b = new Builder(N, 41), r = b.r, P = [0, 0, 0];
    var layers = [4, 7, 7, 4], nodes = [], links = [];
    layers.forEach(function (n, L) {
      for (var j = 0; j < n; j++) nodes.push({ L: L, x: -1.2 + L * 0.8, y: (j - (n - 1) / 2) * 0.33, z: Math.sin(j * 1.9 + L * 1.3) * 0.28 });
    });
    nodes.forEach(function (a) { nodes.forEach(function (c) { if (c.L === a.L + 1) links.push([a, c]); }); });
    for (var i = 0; i < N; i++) {
      if (r() < 0.36) {
        var n = nodes[(r() * nodes.length) | 0], shell = r() < 0.7;
        if (shell) { var u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u), rad = 0.06; P[0] = n.x + Math.cos(a) * s * rad; P[1] = n.y + u * rad; P[2] = n.z + Math.sin(a) * s * rad; }
        else inBall(r, P, n.x, n.y, n.z, 0.05);
        b.put(P[0], P[1], P[2], n.L / 3 * 0.72 + r() * 0.08, 0, n.L / 3, r(), 0);
      } else {
        var Lk = links[(r() * links.length) | 0], t = onLine(r, P, Lk[0].x, Lk[0].y, Lk[0].z, Lk[1].x, Lk[1].y, Lk[1].z, 0.0035);
        b.put(P[0], P[1], P[2], (Lk[0].L + t) / 3 * 0.72 + 0.1, 1, t, Lk[0].L / 3, r());
      }
    }
    b.normalize();
    return b.done();
  };

  // Site Visit Copilot: a house with solar panels, and site-visit photos circling it.
  G.house = function (N) {
    var b = new Builder(N, 51), r = b.r, P = [0, 0, 0];
    var X = 0.8, Y0 = -0.6, Y1 = 0.22, Z = 0.55, RX = 0.9, RY = 0.78, RZ = 0.68;
    groundGrid(b, 0.07, Y0 - 0.01, 1.6, 0.16);
    var edges = [
      [-X, Y0, Z, X, Y0, Z], [-X, Y1, Z, X, Y1, Z], [-X, Y0, -Z, X, Y0, -Z], [-X, Y1, -Z, X, Y1, -Z],
      [-X, Y0, Z, -X, Y1, Z], [X, Y0, Z, X, Y1, Z], [-X, Y0, -Z, -X, Y1, -Z], [X, Y0, -Z, X, Y1, -Z],
      [-X, Y0, -Z, -X, Y0, Z], [X, Y0, -Z, X, Y0, Z], [-X, Y1, -Z, -X, Y1, Z], [X, Y1, -Z, X, Y1, Z],
      [-RX, RY, 0, RX, RY, 0], [-RX, Y1 - 0.02, RZ, RX, Y1 - 0.02, RZ], [-RX, Y1 - 0.02, -RZ, RX, Y1 - 0.02, -RZ],
      [-RX, Y1 - 0.02, RZ, -RX, RY, 0], [RX, Y1 - 0.02, RZ, RX, RY, 0], [-RX, Y1 - 0.02, -RZ, -RX, RY, 0], [RX, Y1 - 0.02, -RZ, RX, RY, 0],
      // door and two windows on the front wall
      [-0.13, Y0, Z, -0.13, -0.18, Z], [0.13, Y0, Z, 0.13, -0.18, Z], [-0.13, -0.18, Z, 0.13, -0.18, Z],
      [-0.62, -0.3, Z, -0.34, -0.3, Z], [-0.62, 0.02, Z, -0.34, 0.02, Z], [-0.62, -0.3, Z, -0.62, 0.02, Z], [-0.34, -0.3, Z, -0.34, 0.02, Z],
      [0.34, -0.3, Z, 0.62, -0.3, Z], [0.34, 0.02, Z, 0.62, 0.02, Z], [0.34, -0.3, Z, 0.34, 0.02, Z], [0.62, -0.3, Z, 0.62, 0.02, Z]
    ];
    var lens = edges.map(function (e) { return Math.hypot(e[3] - e[0], e[4] - e[1], e[5] - e[2]); }), total = lens.reduce(function (s, v) { return s + v; }, 0);
    function pickEdge() { var x = r() * total; for (var k = 0; k < lens.length; k++) { x -= lens[k]; if (x <= 0) return edges[k]; } return edges[0]; }
    var rest = N - b.n;
    for (var i = 0; i < rest; i++) {
      var u = r();
      if (u < 0.34) {
        var e = pickEdge(); onLine(r, P, e[0], e[1], e[2], e[3], e[4], e[5], 0.004);
        b.put(P[0], P[1], P[2], 0.1 + (P[1] - Y0) / (RY - Y0) * 0.5 + r() * 0.06, 0, 0, 0, 0);
      } else if (u < 0.44) {
        // faint wall surfaces
        var f = (r() * 4) | 0, s1 = r() * 2 - 1, yy = Y0 + r() * (Y1 - Y0);
        if (f === 0) { P[0] = s1 * X; P[2] = Z; } else if (f === 1) { P[0] = s1 * X; P[2] = -Z; } else if (f === 2) { P[0] = X; P[2] = s1 * Z; } else { P[0] = -X; P[2] = s1 * Z; }
        b.put(P[0], yy, P[2], 0.1 + (yy - Y0) / (RY - Y0) * 0.5, 0, 0, 0, 1);
      } else if (u < 0.5) {
        // faint back roof plane
        var t1 = r(), q = r() * 2 - 1;
        b.put(q * RX, Y1 - 0.02 + (RY - Y1 + 0.02) * t1, -RZ * (1 - t1), 0.62, 0, 0, 0, 1);
      } else if (u < 0.82) {
        // 5 x 2 solar panels on the front roof plane
        var col = (r() * 5) | 0, row = (r() * 2) | 0, pw = (2 * RX - 0.3) / 5, ph = 0.36;
        var pu = -RX + 0.15 + (col + 0.5) * pw + (r() - 0.5) * pw * 0.86, pv = 0.1 + (row + 0.5) * ph + (r() - 0.5) * ph * 0.82;
        var slope = Math.hypot(RZ, RY - Y1 + 0.02), tt = pv / slope;
        b.put(pu, Y1 - 0.02 + (RY - Y1 + 0.02) * tt + 0.012, RZ * (1 - tt) + 0.012, 0.66 + (col / 5) * 0.2 + r() * 0.04, 1, (col + row * 5) / 9, col / 4, row);
      } else {
        // four photos (outlined frames) circling the house
        var fi = (r() * 4) | 0, fw = 0.3, fh2 = 0.22, ang = fi * TAU / 4 + 0.5, cx = Math.sin(ang) * 1.32, cz = Math.cos(ang) * 1.32, cy = 0.05 + (fi % 2 ? 0.28 : -0.12);
        var side = (r() * 4) | 0, tq = r() * 2 - 1, lx, ly;
        if (side < 2) { lx = tq * fw / 2; ly = (side ? 1 : -1) * fh2 / 2; } else { lx = (side === 2 ? 1 : -1) * fw / 2; ly = tq * fh2 / 2; }
        if (r() < 0.25) { lx = (r() - 0.5) * fw * 0.8; ly = (r() - 0.5) * fh2 * 0.8; }
        var tx = Math.cos(ang), tz = -Math.sin(ang);
        b.put(cx + tx * lx, cy + ly, cz + tz * lx, 0.86 + fi * 0.035, 3, fi / 4, ang / TAU, 0, false);
      }
    }
    b.normalize();
    return b.done();
  };

  // Icontact: an eye. Kinds: 1 iris, 2 pupil, 3 upper lid, 4 lower lid, 5 highlight, 0 glow.
  G.eye = function (N) {
    var b = new Builder(N, 61), r = b.r, w = 1.0, h = 0.52, RI = 0.4, RP = 0.16;
    for (var i = 0; i < N; i++) {
      var u = r(), x, y, z = 0, kind, a = 0, bb = 0, o;
      if (u < 0.3) {
        x = (r() * 2 - 1) * w; var up = r() < 0.55, f = Math.pow(Math.max(0, 1 - (x / w) * (x / w)), 0.85);
        y = (up ? h : -h * 0.86) * f + gauss(r) * 0.007; z = 0.04 * f;
        if (r() < 0.12) y += (up ? 1 : -1) * Math.abs(gauss(r)) * 0.03;
        kind = up ? 3 : 4; o = 0.05 + (x / w * 0.5 + 0.5) * 0.35;
      } else if (u < 0.78) {
        var fib = (r() * 72) | 0, th = (fib / 72) * TAU + gauss(r) * 0.018, rr = RP + (RI - RP) * Math.pow(r(), 0.7);
        if (r() < 0.22) { rr = RI - Math.abs(gauss(r)) * 0.008; th = r() * TAU; }
        x = Math.cos(th) * rr; y = Math.sin(th) * rr; z = 0.12 * (1 - (rr / 0.44) * (rr / 0.44));
        kind = 1; a = (rr - RP) / (RI - RP); bb = th / TAU; o = 0.45 + (1 - a) * 0.35;
      } else if (u < 0.95) {
        var rim = r() < 0.6, th2 = r() * TAU, rp = rim ? RP + gauss(r) * 0.004 : Math.sqrt(r()) * RP * 0.95;
        x = Math.cos(th2) * rp; y = Math.sin(th2) * rp; z = 0.13; kind = 2; a = rp / RP; o = 0.82 + r() * 0.1;
      } else if (u < 0.975) {
        var th3 = r() * TAU, rh = Math.sqrt(r()) * 0.04; x = 0.1 + Math.cos(th3) * rh; y = 0.1 + Math.sin(th3) * rh; z = 0.15; kind = 5; o = 0.95;
      } else {
        x = (r() * 2 - 1) * w * 1.05; y = gauss(r) * 0.3; z = gauss(r) * 0.05; kind = 0; o = r() * 0.3;
      }
      b.put(x, y, z, o, kind, a, bb, r());
    }
    b.normalize();
    return b.done();
  };

  // turkic-git: a history that branches like a git graph, with merge commits.
  G.tree = function (N) {
    var b = new Builder(N, 71), r = b.r, rr = rng(13), P = [0, 0, 0], segs = [], tips = [];
    var MAXD = 6;
    function grow(x, y, z, dx, dy, dz, len, d) {
      var x2 = x + dx * len, y2 = y + dy * len, z2 = z + dz * len;
      segs.push([x, y, z, x2, y2, z2, d]);
      if (d >= MAXD) { tips.push([x2, y2, z2, d]); return; }
      var n = rr() < 0.3 && d > 1 ? 3 : 2, az = rr() * TAU;
      for (var k = 0; k < n; k++) {
        var spread = 0.42 + rr() * 0.28, phi = az + k * TAU / n;
        // tilt the direction by `spread` towards the azimuth phi
        var px = Math.cos(phi), pz = Math.sin(phi);
        var nx = dx * Math.cos(spread) + px * Math.sin(spread), ny = dy * Math.cos(spread), nz = dz * Math.cos(spread) + pz * Math.sin(spread);
        var l = Math.hypot(nx, ny, nz); ny = Math.max(0.25, ny / l); nx /= l; nz /= l; l = Math.hypot(nx, ny, nz);
        grow(x2, y2, z2, nx / l, ny / l, nz / l, len * (0.72 + rr() * 0.1), d + 1);
      }
    }
    grow(0, -1.2, 0, 0, 1, 0, 0.62, 0);
    // merges: link nearby segment ends from different parents
    var merges = [];
    for (var m = 0; m < 120 && merges.length < 8; m++) {
      var s1 = segs[(rr() * segs.length) | 0], s2 = segs[(rr() * segs.length) | 0];
      if (s1 === s2 || Math.abs(s1[6] - s2[6]) > 1 || s1[6] < 2) continue;
      var dd = Math.hypot(s1[3] - s2[3], s1[4] - s2[4], s1[5] - s2[5]);
      if (dd > 0.25 && dd < 0.6) merges.push([s1[3], s1[4], s1[5], s2[3], s2[4] + 0.08, s2[5], Math.max(s1[6], s2[6])]);
    }
    var lens = segs.map(function (s) { return Math.hypot(s[3] - s[0], s[4] - s[1], s[5] - s[2]) * (1.4 - s[6] / MAXD * 0.6); }), total = lens.reduce(function (s, v) { return s + v; }, 0);
    function pick() { var x = r() * total; for (var k = 0; k < lens.length; k++) { x -= lens[k]; if (x <= 0) return segs[k]; } return segs[0]; }
    for (var i = 0; i < N; i++) {
      var u = r();
      if (u < 0.6) {
        var s = pick(), t = onLine(r, P, s[0], s[1], s[2], s[3], s[4], s[5], 0.011 * (1 - s[6] / (MAXD + 2)));
        b.put(P[0], P[1], P[2], (s[6] + t) / (MAXD + 1), 0, (s[6] + t) / (MAXD + 1), 0, 0);
      } else if (u < 0.9) {
        var s3 = pick(), steps = Math.max(1, Math.round(Math.hypot(s3[3] - s3[0], s3[4] - s3[1], s3[5] - s3[2]) / 0.1)), k2 = 1 + ((r() * steps) | 0), t3 = k2 / steps;
        inBall(r, P, s3[0] + (s3[3] - s3[0]) * t3, s3[1] + (s3[4] - s3[1]) * t3, s3[2] + (s3[5] - s3[2]) * t3, 0.026);
        b.put(P[0], P[1], P[2], (s3[6] + t3) / (MAXD + 1), 1, (s3[6] + t3) / (MAXD + 1), r(), 0);
      } else if (merges.length) {
        var mg = merges[(r() * merges.length) | 0], t4 = onLine(r, P, mg[0], mg[1], mg[2], mg[3], mg[4], mg[5], 0.004);
        b.put(P[0], P[1], P[2], (mg[6] + 0.5) / (MAXD + 1), 2, mg[6] / (MAXD + 1), t4, 0);
      } else i--;
    }
    b.normalize();
    return b.done();
  };

  // BrickTrack: three bricks stacked step by step, and a ghost of the next piece.
  G.bricks = function (N) {
    var b = new Builder(N, 81), r = b.r, P = [0, 0, 0];
    var p = 0.32, h = 0.384, sr = 0.096, sh = 0.06;
    var bricks = [
      { x0: -0.64, x1: 0.64, z0: -0.32, z1: 0.32, y: 0, idx: 0, w: 0.36 },
      { x0: 0, x1: 0.64, z0: -0.32, z1: 0.32, y: h, idx: 1, w: 0.22 },
      { x0: -0.32, x1: 0.32, z0: -0.32, z1: 0.32, y: 2 * h, idx: 2, w: 0.2 },
      { x0: -0.32, x1: 0.32, z0: -0.16, z1: 0.16, y: 3 * h + 0.34, idx: 3, w: 0.14, ghost: true }
    ];
    groundGrid(b, 0.06, -0.01, 1.3, 0.16);
    var rest = N - b.n, tw = bricks.reduce(function (s, k) { return s + k.w; }, 0);
    function pickBrick() { var x = r() * tw; for (var k = 0; k < bricks.length; k++) { x -= bricks[k].w; if (x <= 0) return bricks[k]; } return bricks[0]; }
    for (var i = 0; i < rest; i++) {
      var B = pickBrick(), u = r(), kind = B.ghost ? 3 : 0, x, y, z;
      var X0 = B.x0, X1 = B.x1, Z0 = B.z0, Z1 = B.z1, Y0 = B.y, Y1 = B.y + h;
      if (u < 0.5) {
        // edges (dashed on the ghost)
        var e = (r() * 12) | 0, t = r();
        if (B.ghost && (t * 10 % 1) > 0.55) { i--; continue; }
        if (e < 4) { x = X0 + (X1 - X0) * t; y = e & 1 ? Y1 : Y0; z = e & 2 ? Z1 : Z0; }
        else if (e < 8) { z = Z0 + (Z1 - Z0) * t; y = e & 1 ? Y1 : Y0; x = e & 2 ? X1 : X0; }
        else { y = Y0 + (Y1 - Y0) * t; x = e & 1 ? X1 : X0; z = e & 2 ? Z1 : Z0; }
        x += gauss(r) * 0.003; y += gauss(r) * 0.003; z += gauss(r) * 0.003;
      } else if (u < 0.75 && !B.ghost) {
        // faces
        var f = (r() * 5) | 0, s1 = r(), s2 = r();
        if (f === 0) { x = X0 + (X1 - X0) * s1; y = Y0 + (Y1 - Y0) * s2; z = Z1; }
        else if (f === 1) { x = X0 + (X1 - X0) * s1; y = Y0 + (Y1 - Y0) * s2; z = Z0; }
        else if (f === 2) { z = Z0 + (Z1 - Z0) * s1; y = Y0 + (Y1 - Y0) * s2; x = X1; }
        else if (f === 3) { z = Z0 + (Z1 - Z0) * s1; y = Y0 + (Y1 - Y0) * s2; x = X0; }
        else { x = X0 + (X1 - X0) * s1; z = Z0 + (Z1 - Z0) * s2; y = Y1; }
      } else {
        // studs
        var nx = Math.round((X1 - X0) / p), nz = Math.round((Z1 - Z0) / p) || 1, ix = (r() * nx) | 0, iz = (r() * nz) | 0;
        var cx = X0 + (ix + 0.5) * p, cz = Z0 + (iz + 0.5) * p, ang = r() * TAU, top = r() < 0.4;
        var rad = top ? Math.sqrt(r()) * sr : sr;
        x = cx + Math.cos(ang) * rad; z = cz + Math.sin(ang) * rad; y = Y1 + (top ? sh : r() * sh);
        if (!B.ghost) kind = 1;
      }
      b.put(x, y, z, B.ghost ? 0.88 + r() * 0.12 : 0.08 + B.idx * 0.27 + (y - Y0) / h * 0.2, kind, B.idx / 3, r(), 0);
    }
    b.normalize();
    return b.done();
  };

  // Knowledge graph: clusters of papers, linked to their neighbours and across topics.
  G.graph = function (N) {
    var b = new Builder(N, 91), r = b.r, rr = rng(17), P = [0, 0, 0], nodes = [], links = [];
    var centers = [[-0.5, 0.3, 0.1], [0.55, 0.35, -0.2], [0.1, -0.5, 0.35], [-0.2, 0.05, -0.55]];
    for (var k = 0; k < 64; k++) {
      var c = k % 4, C = centers[c], sz = 0.018 + Math.pow(rr(), 3) * 0.06;
      nodes.push({ x: C[0] + gauss(rr) * 0.22, y: C[1] + gauss(rr) * 0.22, z: C[2] + gauss(rr) * 0.22, c: c, s: sz });
    }
    nodes.forEach(function (a, ia) {
      nodes.map(function (q, iq) { return [iq, (a.x - q.x) * (a.x - q.x) + (a.y - q.y) * (a.y - q.y) + (a.z - q.z) * (a.z - q.z)]; })
        .sort(function (m, n) { return m[1] - n[1]; }).slice(1, 4).forEach(function (nb) { if (nb[0] > ia) links.push([a, nodes[nb[0]], 0]); });
    });
    for (var m = 0; m < 12; m++) { var a2 = nodes[(rr() * 64) | 0], b2 = nodes[(rr() * 64) | 0]; if (a2.c !== b2.c) links.push([a2, b2, 1]); }
    var nw = nodes.reduce(function (s, n) { return s + n.s * n.s; }, 0);
    var lw = links.map(function (L) { return Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y, L[0].z - L[1].z); }), lt = lw.reduce(function (s, v) { return s + v; }, 0);
    for (var i = 0; i < N; i++) {
      if (r() < 0.42) {
        var x = r() * nw, n;
        for (var j = 0; j < nodes.length; j++) { x -= nodes[j].s * nodes[j].s; if (x <= 0) { n = nodes[j]; break; } }
        n = n || nodes[0];
        var shell = r() < 0.65, uu = r() * 2 - 1, aa = r() * TAU, ss = Math.sqrt(1 - uu * uu), rad = shell ? n.s : Math.cbrt(r()) * n.s;
        b.put(n.x + Math.cos(aa) * ss * rad, n.y + uu * rad, n.z + Math.sin(aa) * ss * rad, n.c / 4 * 0.6 + r() * 0.15, 0, n.c / 3, r(), n.s / 0.08);
      } else {
        var y2 = r() * lt, L = links[0];
        for (var q = 0; q < links.length; q++) { y2 -= lw[q]; if (y2 <= 0) { L = links[q]; break; } }
        var t = onLine(r, P, L[0].x, L[0].y, L[0].z, L[1].x, L[1].y, L[1].z, 0.0028);
        b.put(P[0], P[1], P[2], 0.25 + L[0].c / 4 * 0.5 + t * 0.2, 1, t, r(), L[2]);
      }
    }
    b.normalize();
    return b.done();
  };

  // A random point on the outline of a rounded rectangle (centre cx, cy; half sizes hw, hh).
  function onRoundRect(r, out, cx, cy, hw, hh, rad) {
    var sw = hw - rad, sh = hh - rad, arc = Math.PI * rad / 2, per = 4 * sw + 4 * sh + 4 * arc, u = r() * per;
    if (u < 2 * sw) { out[0] = cx - sw + u; out[1] = cy + hh; return; } u -= 2 * sw;
    if (u < 2 * sh) { out[0] = cx + hw; out[1] = cy + sh - u; return; } u -= 2 * sh;
    if (u < 2 * sw) { out[0] = cx + sw - u; out[1] = cy - hh; return; } u -= 2 * sw;
    if (u < 2 * sh) { out[0] = cx - hw; out[1] = cy - sh + u; return; } u -= 2 * sh;
    var q = (u / arc) | 0, t = (u - q * arc) / rad, ccx = q === 0 || q === 3 ? cx + sw : cx - sw, ccy = q < 2 ? cy + sh : cy - sh;
    var a0 = [0, Math.PI / 2, Math.PI, Math.PI * 1.5][q];
    out[0] = ccx + Math.cos(a0 + t) * rad; out[1] = ccy + Math.sin(a0 + t) * rad;
  }

  // xsta: a voiced Instagram Reel on a phone. Built at its final size (no normalize), so the
  // shader can move parts by known amounts. Kinds: 0 phone, 1 post card, 2 replies, 3 captions,
  // 4 the voice's waveform, 5 likes floating up, 6 progress bar, 7 side buttons, 8 screen glow.
  G.reel = function (N) {
    var b = new Builder(N, 111), r = b.r, P = [0, 0, 0];
    var W = 0.5625, H = 1, R = 0.13, D = 0.05, Z = D + 0.006;
    var replies = [{ y: 0.1, cx: -0.1, hw: 0.34 }, { y: -0.085, cx: -0.14, hw: 0.3 }, { y: -0.27, cx: -0.08, hw: 0.36 }];
    var words = [], wx = -0.37;
    for (var w = 0; w < 4; w++) { var ww = 0.12 + ((w * 37) % 5) * 0.025; words.push([wx, wx + ww]); wx += ww + 0.04; }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = Z, k = 0, a = 0, bb = 0, c = 0, o = 0, core = true;
      if (u < 0.25) {
        // the phone: front and back outlines, the sides between them, and the screen's edge
        var v = r();
        if (v < 0.62) { onRoundRect(r, P, 0, 0, W, H, R); x = P[0]; y = P[1]; z = r() < 0.6 ? D : -D; }
        else if (v < 0.8) { onRoundRect(r, P, 0, 0, W, H, R); x = P[0]; y = P[1]; z = (r() * 2 - 1) * D; }
        else { onRoundRect(r, P, 0, 0, W - 0.035, H - 0.035, R - 0.03); x = P[0]; y = P[1]; z = D; }
        x += gauss(r) * 0.0025; y += gauss(r) * 0.0025;
        k = 0; bb = (y + 1) / 2; o = 0.04 + (Math.atan2(y, x) / TAU + 0.5) * 0.3;
      } else if (u < 0.43) {
        // the post: a card with an avatar, a name, a handle and three lines of text
        var v2 = r();
        if (v2 < 0.5) { onRoundRect(r, P, 0, 0.5, 0.47, 0.27, 0.06); x = P[0]; y = P[1]; a = 0; }
        else if (v2 < 0.6) { var q = r() * TAU; x = -0.36 + Math.cos(q) * 0.055; y = 0.66 + Math.sin(q) * 0.055; a = 1; }
        else if (v2 < 0.68) { x = -0.27 + r() * 0.3; y = 0.68 + gauss(r) * 0.006; a = 1; }
        else if (v2 < 0.72) { x = -0.27 + r() * 0.18; y = 0.625 + gauss(r) * 0.004; a = 0.3; }
        else { var ln = (r() * 3) | 0, ends = [0.38, 0.3, 0.12]; x = -0.4 + r() * (ends[ln] + 0.4); y = 0.5 - ln * 0.08 + gauss(r) * 0.006; a = 0.7; }
        k = 1; o = 0.3 + (0.78 - y) * 0.3 + r() * 0.04;
      } else if (u < 0.58) {
        // three replies, which arrive one after another (the shader shows them in turn)
        var ri = (r() * 3) | 0, Rp = replies[ri], v3 = r(), left = Rp.cx - Rp.hw;
        if (v3 < 0.58) { onRoundRect(r, P, Rp.cx, Rp.y, Rp.hw, 0.072, 0.05); x = P[0]; y = P[1]; }
        else if (v3 < 0.74) { var q3 = r() * TAU, s3 = Math.sqrt(r()) * 0.03; x = left + 0.06 + Math.cos(q3) * s3; y = Rp.y + Math.sin(q3) * s3; }
        else { x = left + 0.12 + r() * (Rp.hw * 2 - 0.2); y = Rp.y + gauss(r) * 0.006; }
        k = 2; a = ri / 3; bb = (x - left) / (Rp.hw * 2); o = 0.55 + ri * 0.06 + r() * 0.04;
      } else if (u < 0.64) {
        // burned-in captions: four words, lit one at a time as they are spoken
        var wi = (r() * 4) | 0, Wd = words[wi];
        x = Wd[0] + r() * (Wd[1] - Wd[0]); y = -0.45 + gauss(r) * 0.016;
        k = 3; a = wi / 4; o = 0.7 + wi * 0.03;
      } else if (u < 0.77) {
        // the voice: 26 bars whose height the shader drives
        var bi = (r() * 26) | 0, vv = r() * 2 - 1;
        x = -0.4 + bi * 0.032 + gauss(r) * 0.004; y = -0.64 + vv * 0.11;
        k = 4; a = bi / 25; bb = (vv + 1) / 2; o = 0.72 + bi / 25 * 0.1;
      } else if (u < 0.83) {
        // likes: small hearts that rise from the like button
        var hi = (r() * 7) | 0, ht = r() * TAU, hs = 0.032;
        x = 0.43 + 16 * Math.pow(Math.sin(ht), 3) / 16 * hs; y = -0.02 + (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) / 16 * hs;
        k = 5; a = hi / 7; o = 0.9 + r() * 0.1; core = false;
      } else if (u < 0.855) {
        x = -0.46 + r() * 0.92; y = 0.9 + gauss(r) * 0.004;
        k = 6; a = (x + 0.46) / 0.92; o = 0.62;
      } else if (u < 0.9) {
        var si = (r() * 3) | 0, q4 = r() * TAU, s4 = r() < 0.7 ? 0.035 : Math.sqrt(r()) * 0.035;
        x = 0.43 + Math.cos(q4) * s4; y = -0.02 - si * 0.15 + Math.sin(q4) * s4;
        k = 7; a = si / 3; o = 0.82;
      } else {
        x = (r() * 2 - 1) * (W - 0.05); y = (r() * 2 - 1) * (H - 0.05); z = D;
        k = 8; o = r() * 0.4; core = false;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [W, H];
    return b.done();
  };

  // JobScanner: a radar that sweeps for openings; the matches it finds light up. Flat on the
  // ground (y = 0), radius 1, not normalised. Kinds: 0 rings, spokes and ticks, 1 the beam,
  // 2 openings, 3 a match and its pillar of light, 4 a match's ping, 5 the mast, 6 the glow.
  G.radar = function (N) {
    var b = new Builder(N, 121), r = b.r, rr = rng(29), blips = [], matches = [];
    for (var i = 0; i < 70; i++) blips.push({ th: rr() * TAU, rad: 0.14 + Math.sqrt(rr()) * 0.82, s: 0.012 + rr() * 0.013 });
    for (var j = 0; j < 8; j++) matches.push({ th: (j + rr() * 0.6) / 8 * TAU, rad: 0.3 + rr() * 0.6, h: 0.2 + rr() * 0.28 });
    for (var n = 0; n < N; n++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = 0, bb = 0, c = 0, o = 0, core = true;
      if (u < 0.33) {
        var v = r();
        if (v < 0.72) { var ring = 1 + ((r() * 4) | 0), th = r() * TAU, rad = ring / 4 + gauss(r) * 0.0025; x = Math.cos(th) * rad; z = Math.sin(th) * rad; a = th / TAU; bb = ring / 4; c = ring === 4 ? 1 : 0.35; }
        else if (v < 0.86) { var sp = ((r() * 12) | 0) / 12 * TAU, rs = 0.05 + r() * 0.95; x = Math.cos(sp) * rs; z = Math.sin(sp) * rs; a = sp / TAU; bb = rs; c = 0.12; }
        else { var ti = (r() * 72) | 0, tk = ti / 72 * TAU, rt = 1.015 + r() * (ti % 6 === 0 ? 0.06 : 0.028); x = Math.cos(tk) * rt; z = Math.sin(tk) * rt; a = tk / TAU; bb = 1; c = 0.55; }
        k = 0; o = 0.04 + bb * 0.4 + r() * 0.05;
      } else if (u < 0.55) {
        // the beam: a = radius, b = how far behind its leading edge (the shader turns it)
        var rb = Math.sqrt(r()), behind = Math.pow(r(), 1.7);
        x = Math.cos(-behind) * rb; z = Math.sin(-behind) * rb;
        k = 1; a = rb; bb = behind; o = 0.86 + r() * 0.14;
      } else if (u < 0.79) {
        var B = blips[(r() * blips.length) | 0], q = r() * TAU, s = Math.sqrt(r()) * B.s;
        x = Math.cos(B.th) * B.rad + Math.cos(q) * s; z = Math.sin(B.th) * B.rad + Math.sin(q) * s; y = r() * 0.006;
        k = 2; a = B.th / TAU; o = 0.42 + B.rad * 0.3 + r() * 0.05;
      } else if (u < 0.9) {
        var M = matches[(r() * matches.length) | 0], mx = Math.cos(M.th) * M.rad, mz = Math.sin(M.th) * M.rad;
        if (r() < 0.38) { var q2 = r() * TAU, s2 = Math.sqrt(r()) * 0.03; x = mx + Math.cos(q2) * s2; z = mz + Math.sin(q2) * s2; }
        else { x = mx + gauss(r) * 0.004; z = mz + gauss(r) * 0.004; y = Math.pow(r(), 0.8) * M.h; }
        k = 3; a = M.th / TAU; o = 0.7 + r() * 0.1; core = false;
      } else if (u < 0.95) {
        // a ping: stored at the match's centre, the shader spreads it into a growing ring
        var M2 = matches[(r() * matches.length) | 0];
        x = Math.cos(M2.th) * M2.rad; z = Math.sin(M2.th) * M2.rad; y = 0.002;
        k = 4; a = r(); o = 0.8; core = false;
      } else if (u < 0.975) {
        var hq = r() * TAU, hs = r() < 0.6 ? 0.028 : 0.01; x = Math.cos(hq) * hs; z = Math.sin(hq) * hs; y = r() * 0.09;
        k = 5; o = 0.02; core = false;
      } else {
        var gt = r() * TAU, gr = Math.sqrt(r()); x = Math.cos(gt) * gr; z = Math.sin(gt) * gr;
        k = 6; a = gt / TAU; bb = gr; o = r() * 0.3; core = false;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [1.04, 0.62];
    return b.done();
  };

  // The support copilot: a board in the style of Jira (Inbox, In progress, Done) with emails as
  // cards; one email at a time crosses it while the AI reads it, an owner takes it and it is
  // answered (the shader moves it). Built at its final size, so the shader can move the card by
  // known amounts. Kinds: 0 the board, 1 cards, 2 what is on them (envelopes and lines), 3 the
  // travelling email, 4 ticks on the done cards, 5 owners, 6 reminders, 7 glow.
  G.support = function (N) {
    var b = new Builder(N, 71), r = b.r, P = [0, 0, 0];
    var COLX = [-0.68, 0, 0.68], ROWY = [0.38, 0.12, -0.14, -0.4], HW = 0.25, HH = 0.105;
    var cards = [[0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2]];
    var LEN = [[0.26, 0.17], [0.22, 0.12], [0.27, 0.2], [0.24, 0.15], [0.2, 0.18], [0.26, 0.11], [0.23, 0.16], [0.25, 0.19]];
    // a card's contents around its centre: an envelope, two lines of text, and (by part) an owner or a tick
    function content(part, cx, cy, li) {
      var v = r();
      if (part === 'env') {
        var ex = cx - 0.175, ey = cy;
        if (v < 0.55) { onRoundRect(r, P, ex, ey, 0.045, 0.032, 0.006); }
        else { var side = v < 0.775 ? -1 : 1; onLine(r, P, ex + side * 0.045, ey + 0.032, 0, ex, ey - 0.006, 0, 0.002); }
      } else if (part === 'text') {
        var ln = v < 0.55 ? 0 : 1, L = LEN[li % LEN.length][ln];
        P[0] = cx - 0.105 + r() * L; P[1] = cy + (ln ? -0.032 : 0.03) + gauss(r) * 0.0045;
      } else if (part === 'owner') {
        var q = r() * TAU, rr = v < 0.6 ? 0.032 : Math.sqrt(r()) * 0.016;
        P[0] = cx + 0.185 + Math.cos(q) * rr; P[1] = cy + Math.sin(q) * rr + (v < 0.6 ? 0 : 0.006);
      } else {
        var t = r();
        if (t < 0.36) { P[0] = cx + 0.15 + t / 0.36 * 0.028; P[1] = cy - t / 0.36 * 0.03; }
        else { var u = (t - 0.36) / 0.64; P[0] = cx + 0.178 + u * 0.055; P[1] = cy - 0.03 + u * 0.064; }
        P[0] += gauss(r) * 0.003; P[1] += gauss(r) * 0.003;
      }
      return P;
    }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = 0, bb = 0, c = 0, o = 0, core = true;
      if (u < 0.14) {
        // the board: three columns and their headers
        var col = (r() * 3) | 0, cx = COLX[col];
        if (r() < 0.74) { onRoundRect(r, P, cx, 0.02, 0.3, 0.68, 0.06); x = P[0]; y = P[1]; bb = 0; }
        else if (r() < 0.8) { x = cx - 0.22 + r() * 0.24; y = 0.6 + gauss(r) * 0.006; bb = 1; }
        else { var q = r() * TAU, rr = Math.sqrt(r()) * 0.022; x = cx + 0.2 + Math.cos(q) * rr; y = 0.6 + Math.sin(q) * rr; bb = 1; }
        x += gauss(r) * 0.0025; y += gauss(r) * 0.0025; z = gauss(r) * 0.004;
        k = 0; a = col / 2; o = 0.02 + col * 0.12 + (0.7 - y) * 0.06;
      } else if (u < 0.44) {
        var ci = (r() * cards.length) | 0, C = cards[ci], ccx = COLX[C[0]], ccy = ROWY[C[1]];
        onRoundRect(r, P, ccx, ccy, HW, HH, 0.04);
        x = P[0] + gauss(r) * 0.002; y = P[1] + gauss(r) * 0.002; z = 0.02 + gauss(r) * 0.003;
        k = 1; a = C[0] / 2; o = 0.25 + C[0] * 0.14 + C[1] * 0.04 + r() * 0.03;
      } else if (u < 0.66) {
        var cj = (r() * cards.length) | 0, D = cards[cj];
        content(r() < 0.3 ? 'env' : 'text', COLX[D[0]], ROWY[D[1]], cj);
        x = P[0]; y = P[1]; z = 0.022;
        k = 2; a = D[0] / 2; bb = (x - COLX[D[0]] + HW) / (2 * HW); o = 0.45 + D[0] * 0.12 + D[1] * 0.03 + r() * 0.03;
      } else if (u < 0.78) {
        // the travelling email, built in the inbox's first place
        var v = r(), part, cx0 = COLX[0], cy0 = ROWY[0];
        if (v < 0.46) { onRoundRect(r, P, cx0, cy0, HW, HH, 0.04); P[0] += gauss(r) * 0.002; P[1] += gauss(r) * 0.002; part = 0; }
        else if (v < 0.6) { content('env', cx0, cy0, 0); part = 0.25; }
        else if (v < 0.84) { content('text', cx0, cy0, 3); part = 0.5; }
        else if (v < 0.92) { content('owner', cx0, cy0, 0); part = 0.75; }
        else { content('tick', cx0, cy0, 0); part = 1; }
        x = P[0]; y = P[1]; z = 0.05;
        k = 3; a = (x - cx0 + HW) / (2 * HW); bb = part; o = 0.8 + r() * 0.1; core = false;
      } else if (u < 0.83) {
        var dn = (r() * 3) | 0; content('tick', COLX[2], ROWY[dn], 0);
        x = P[0]; y = P[1]; z = 0.025; k = 4; a = dn / 3; o = 0.75 + dn * 0.03;
      } else if (u < 0.87) {
        var ow = (r() * 2) | 0; content('owner', COLX[1], ROWY[ow], 0);
        x = P[0]; y = P[1]; z = 0.025; k = 5; a = ow / 2; o = 0.62 + ow * 0.03;
      } else if (u < 0.88) {
        var rm = (r() * 2) | 0, q2 = r() * TAU, s2 = Math.sqrt(r()) * 0.013;
        x = COLX[0] + 0.215 + Math.cos(q2) * s2; y = ROWY[1 + rm * 2] + 0.072 + Math.sin(q2) * s2; z = 0.025;
        k = 6; a = rm; o = 0.7;
      } else {
        x = (r() * 2 - 1) * 1.02; y = 0.02 + (r() * 2 - 1) * 0.72; z = -0.03 + gauss(r) * 0.02;
        k = 7; a = (x + 1) / 2; o = r() * 0.4; core = false;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.98, 0.7];
    return b.done();
  };

  // A project's pipeline as a flow diagram: the second scene of every project. Built at its
  // final size (x -1..1, y about -0.62..0.62), so reels.js can put the names of the nodes next to
  // them. spec.nodes: [x, y, kind, step]. Kinds: 0 a source (a card with lines), 1 a model (an
  // orb in a ring), 2 code (a hexagon), 3 a store (a cylinder), 4 a person (head and shoulders in
  // a ring), 5 a result (a screen with bars). step: when the node lights (1 to 4).
  // spec.edges: [from, to], each lit with the node it leads to; spec.bend: per edge, how much it
  // curves; spec.fence: the step at which a line around everything lights (nothing leaves).
  // Points: kind 1 a node's outline, 2 its glyph, 3 a link (a: from 0 at its source to 1 at its
  // target), 4 a node's halo, 5 the fence, 6 a faint grid of dots behind. b: the step / 8.
  // c: the node's or the link's number / 16.
  // spec.sy: drawn that much taller (a phone held upright), the nodes moved apart up and down.
  G.pipe = function (N, spec) {
    var b = new Builder(N, spec.seed || 97), r = b.r, P = [0, 0, 0], sy = spec.sy || 1;
    var nodes = sy === 1 ? spec.nodes : spec.nodes.map(function (nd) { return [nd[0], nd[1] * sy, nd[2], nd[3], nd[4]]; }), edges = spec.edges;
    function rad(nd) { return nd[2] === 1 ? 0.105 : 0.082; }
    // the links: gentle curves from rim to rim
    var L = edges.map(function (e, i) {
      var A = nodes[e[0]], B = nodes[e[1]], dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1;
      var ux = dx / len, uy = dy / len, ra = rad(A) * 1.3, rb = rad(B) * 1.3;
      var x0 = A[0] + ux * ra, y0 = A[1] + uy * ra, x2 = B[0] - ux * rb, y2 = B[1] - uy * rb;
      var bend = (spec.bend && spec.bend[i] != null ? spec.bend[i] : 0.14) * len;
      // (estep: the step a link lights up with, when it is not its target's, e.g. a link back)
      var st = spec.estep && spec.estep[i] != null ? spec.estep[i] : B[3];
      return { x0: x0, y0: y0, cx: (x0 + x2) / 2 - uy * bend, cy: (y0 + y2) / 2 + ux * bend, x2: x2, y2: y2, len: len, step: st, i: i };
    });
    var lenSum = L.reduce(function (s, e) { return s + e.len; }, 0);
    var wN = nodes.map(function (nd) { return nd[2] === 1 ? 1.6 : 1; }), wSum = wN.reduce(function (s, w) { return s + w; }, 0);
    function pickNode() { var u = r() * wSum; for (var i = 0; i < nodes.length; i++) { u -= wN[i]; if (u <= 0) return i; } return nodes.length - 1; }
    function pickLink() { var u = r() * lenSum; for (var i = 0; i < L.length; i++) { u -= L[i].len; if (u <= 0) return L[i]; } return L[L.length - 1]; }
    function ellipse(cx, cy, rx, ry, a0, a1) { var q = a0 + r() * (a1 - a0); P[0] = cx + Math.cos(q) * rx; P[1] = cy + Math.sin(q) * ry; return q; }
    // a node's outline (part 0) or glyph (part 1); returns the angle round it, for the light that runs round
    function nodePoint(nd, part) {
      var x = nd[0], y = nd[1], R = rad(nd), kind = nd[2], q = r() * TAU;
      P[2] = 0.03 + gauss(r) * 0.003;
      if (kind === 1) {
        if (!part) { // the ring round the orb, tilted towards the camera
          q = ellipse(x, y, R * 1.32, R * 0.42, 0, TAU); P[2] += Math.sin(q) * R * 0.5;
        } else if (r() < 0.72) { // the orb: a shell
          var u = r() * 2 - 1, s = Math.sqrt(1 - u * u); P[0] = x + Math.cos(q) * s * R * 0.78; P[1] = y + u * R * 0.78; P[2] += Math.sin(q) * s * R * 0.78;
        } else { inBall(r, P, x, y, P[2], R * 0.3); }
      } else if (kind === 0) {
        if (!part) onRoundRect(r, P, x, y, R * 1.08, R * 0.82, R * 0.26);
        else { var ln = (r() * 3) | 0, w = [1.2, 0.85, 1.05][ln] * R; P[0] = x - R * 0.62 + r() * w; P[1] = y + (1 - ln) * R * 0.36; }
      } else if (kind === 2) {
        if (!part) { var sd = (r() * 6) | 0, t6 = r(), a0 = sd / 6 * TAU + Math.PI / 6, a1 = a0 + TAU / 6; P[0] = x + R * ((1 - t6) * Math.cos(a0) + t6 * Math.cos(a1)); P[1] = y + R * ((1 - t6) * Math.sin(a0) + t6 * Math.sin(a1)); q = (sd + t6) / 6 * TAU; }
        else if (r() < 0.6) { ellipse(x, y, R * 0.36, R * 0.36, 0, TAU); }
        else { var sp = ((r() * 6) | 0) / 6 * TAU, rr = R * (0.36 + r() * 0.2); P[0] = x + Math.cos(sp) * rr; P[1] = y + Math.sin(sp) * rr; }
      } else if (kind === 3) {
        if (!part) {
          var v = r();
          if (v < 0.42) q = ellipse(x, y + R * 0.55, R * 0.88, R * 0.3, 0, TAU);
          else if (v < 0.72) q = ellipse(x, y - R * 0.55, R * 0.88, R * 0.3, Math.PI, TAU);
          else { var sx = r() < 0.5 ? -1 : 1; P[0] = x + sx * R * 0.88; P[1] = y - R * 0.55 + r() * R * 1.1; }
        } else q = ellipse(x, y, R * 0.88, R * 0.3, Math.PI, TAU);
      } else if (kind === 4) {
        if (!part) q = ellipse(x, y, R, R, 0, TAU);
        else if (r() < 0.45) ellipse(x, y + R * 0.26, R * 0.22, R * 0.22, 0, TAU);
        else ellipse(x, y - R * 0.42, R * 0.46, R * 0.34, 0.12, Math.PI - 0.12);
      } else {
        if (!part) onRoundRect(r, P, x, y, R * 1.18, R * 0.8, R * 0.16);
        else { var bar = (r() * 4) | 0, hgt = [0.5, 0.85, 0.65, 1.1][bar] * R * 0.9; P[0] = x - R * 0.6 + bar * R * 0.4 + gauss(r) * R * 0.05; P[1] = y - R * 0.5 + r() * hgt; }
      }
      if (kind !== 1) { P[0] += gauss(r) * 0.0022; P[1] += gauss(r) * 0.0022; }
      return q;
    }
    // the fence: a rounded box round every node
    var fx0 = 9, fx1 = -9, fy0 = 9, fy1 = -9;
    nodes.forEach(function (nd) { fx0 = Math.min(fx0, nd[0]); fx1 = Math.max(fx1, nd[0]); fy0 = Math.min(fy0, nd[1]); fy1 = Math.max(fy1, nd[1]); });
    var fence = spec.fence ? 0.07 : 0;
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = 0, bb = 0, c = 0, o = 0, core = true;
      if (u < 0.22) {
        var ni = pickNode(), nd = nodes[ni], q = nodePoint(nd, 0);
        x = P[0]; y = P[1]; z = P[2]; k = 1; a = q / TAU; bb = nd[3] / 8; c = ni / 16; o = (nd[3] - 1) * 0.2 + r() * 0.12;
      } else if (u < 0.36) {
        var nj = pickNode(), nd2 = nodes[nj], q2 = nodePoint(nd2, 1);
        x = P[0]; y = P[1]; z = P[2]; k = 2; a = q2 / TAU; bb = nd2[3] / 8; c = nj / 16; o = (nd2[3] - 1) * 0.2 + 0.08 + r() * 0.12;
      } else if (u < 0.7) {
        var e = pickLink(), t = r(), s1 = 1 - t;
        x = s1 * s1 * e.x0 + 2 * s1 * t * e.cx + t * t * e.x2; y = s1 * s1 * e.y0 + 2 * s1 * t * e.cy + t * t * e.y2;
        x += gauss(r) * 0.0035; y += gauss(r) * 0.0035; z = gauss(r) * 0.004;
        k = 3; a = t; bb = e.step / 8; c = e.i / 16; o = (e.step - 1) * 0.2 + t * 0.1;
      } else if (u < 0.86 - fence) {
        var nh = pickNode(), nd3 = nodes[nh], ang = r() * TAU, d = rad(nd3) * (1.25 + Math.abs(gauss(r)) * 0.9);
        x = nd3[0] + Math.cos(ang) * d; y = nd3[1] + Math.sin(ang) * d; z = gauss(r) * 0.04;
        k = 4; a = r(); bb = nd3[3] / 8; c = nh / 16; o = (nd3[3] - 1) * 0.2 + r() * 0.2; core = false;
      } else if (u < 0.86) {
        var m = 0.16, hw = (fx1 - fx0) / 2 + m, hh = (fy1 - fy0) / 2 + m;
        onRoundRect(r, P, (fx0 + fx1) / 2, (fy0 + fy1) / 2, hw, hh, 0.14);
        x = P[0] + gauss(r) * 0.003; y = P[1] + gauss(r) * 0.003; z = 0;
        k = 5; a = (Math.atan2(y - (fy0 + fy1) / 2, x - (fx0 + fx1) / 2) / TAU + 1) % 1; bb = spec.fence / 8; o = 0.85;
      } else {
        var gx = Math.round((r() * 2 - 1) * 11) / 10, gy = Math.round((r() * 2 - 1) * (spec.gh || 0.7) * sy * 10) / 10;
        x = gx + gauss(r) * 0.0045; y = gy + gauss(r) * 0.0045; z = -0.1 + gauss(r) * 0.01;
        k = 6; a = (gx + 1.1) / 2.2; bb = r(); o = r() * 0.25; core = false;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    // (a fence is drawn round the nodes, so the picture is that much bigger)
    b.box = spec.box || (fence ? [Math.max(1.02, (fx1 - fx0) / 2 + 0.17), Math.max(0.66 * sy, (fy1 - fy0) / 2 + 0.17)] : [1.02, 0.66 * sy]);
    return b.done();
  };

  /* ---------- the explainer reels (story.js): pictures their scenes are drawn with ---------- */

  // A clock whose hands race round (the shader turns them, uStory.x). Kinds: 0 the ring,
  // 1 the minute hand, 2 the hour hand (both built pointing to 12; a = along the hand),
  // 3 the 60 tick marks (a = which, b = 1 on the hours), 4 the hub and a faint face.
  G.clock = function (N) {
    var b = new Builder(N, 61), r = b.r;
    for (var i = 0; i < N; i++) {
      var u = r();
      if (u < 0.4) {
        var ang = r() * TAU, rr = 1 + gauss(r) * 0.01 + (r() < 0.2 ? r() * 0.05 : 0);
        b.put(Math.sin(ang) * rr, Math.cos(ang) * rr, gauss(r) * 0.02, ang / TAU, 0, ang / TAU, r(), 0);
      } else if (u < 0.58) {
        var tk = (r() * 60) | 0, big = tk % 5 === 0, a2 = tk / 60 * TAU, dd = 0.9 - r() * (big ? 0.13 : 0.05), w = (r() - 0.5) * (big ? 0.022 : 0.012);
        b.put(Math.sin(a2) * dd + Math.cos(a2) * w, Math.cos(a2) * dd - Math.sin(a2) * w, gauss(r) * 0.006, 0.2 + tk / 60 * 0.6, 3, tk / 60, big ? 1 : 0.3, 0);
      } else if (u < 0.76) {
        var s = r(); b.put(gauss(r) * 0.011 * (1.2 - s), -0.12 + s * 0.88, 0.05 + gauss(r) * 0.004, 0.6 + s * 0.4, 1, s, r(), 0);
      } else if (u < 0.9) {
        var s2 = r(); b.put(gauss(r) * 0.02 * (1.2 - s2), -0.08 + s2 * 0.56, 0.08 + gauss(r) * 0.005, 0.6 + s2 * 0.4, 2, s2, r(), 0);
      } else if (u < 0.94) {
        var P = [0, 0, 0]; inBall(r, P, 0, 0, 0.1, 0.05); b.put(P[0], P[1], P[2], 0.9, 4, 1, r(), 0);
      } else {
        var a3 = r() * TAU, d3 = Math.sqrt(r()) * 0.86; b.put(Math.sin(a3) * d3, Math.cos(a3) * d3, -0.04 + gauss(r) * 0.01, r() * 0.5, 4, 0, r(), 0);
      }
    }
    b.normalize();
    return b.done();
  };

  // Work that queues at one gate, then runs on parallel lanes (the shader moves it). Kinds:
  // 1 the lanes' rails, 2 the jobs on the lanes (a = along the streak, b = lane / 8, c = phase),
  // 3 the gate, 4 the jobs waiting in the queue before it (c = phase).
  G.lanes = function (N) {
    var b = new Builder(N, 71), r = b.r;
    for (var i = 0; i < N; i++) {
      var u = r(), lane = (r() * 8) | 0, ly = (lane - 3.5) / 3.5 * 0.62;
      if (u < 0.3) {
        var h = r(), x, y;
        if (h < 0.25) { var q = h / 0.25, e = q * q * (3 - 2 * q); x = -0.2 + q * 0.3; y = ly * e; } else { x = 0.1 + (h - 0.25) / 0.75 * 0.95; y = ly; }
        b.put(x + gauss(r) * 0.002, y + gauss(r) * 0.003, gauss(r) * 0.006, 0.3 + h * 0.4, 1, h, lane / 8, r());
      } else if (u < 0.75) {
        var pk = (r() * 5) | 0;
        b.put(0, ly, gauss(r) * 0.01, 0.5 + r() * 0.3, 2, r(), lane / 8 + 0.01, (pk + r() * 0.15) / 5);
      } else if (u < 0.85) {
        var g = r(), gy = (g * 2 - 1) * 0.2;
        if (r() < 0.6) b.put(-0.22 + gauss(r) * 0.006, gy, gauss(r) * 0.01, 0.2 + g * 0.2, 3, g, 0, r());
        else { var ga = r() * TAU; b.put(-0.22 + Math.cos(ga) * 0.07, Math.sin(ga) * 0.24, gauss(r) * 0.01, 0.25, 3, ga / TAU, 1, r()); }
      } else {
        b.put(-0.6, gauss(r) * 0.02, gauss(r) * 0.03, r() * 0.3, 4, r(), r(), r());
      }
    }
    // (the box is set by the lanes, not by where the queue happens to be)
    b.box = [1.02, 0.72];
    return b.done();
  };

  // A spreadsheet that a scan line reads (uStory.z: where the line is, 0 top to 1 bottom). Kinds:
  // 1 the grid lines, 2 the figures in the cells (a = column / 6, b = row / 10), 3 the header row,
  // 4 the cells the scan flags as a pattern, 5 the one it flags as an anomaly.
  G.sheet = function (N) {
    var b = new Builder(N, 81), r = b.r, C = 6, R = 10, X0 = -0.95, X1 = 0.95, Y0 = 0.62, Y1 = -0.62, cw = (X1 - X0) / C, rh = (Y0 - Y1) / R;
    function cellOf(col, row) { return [X0 + (col + 0.5) * cw, Y0 - (row + 0.5) * rh]; }
    var pat = { '4,2': 1, '4,3': 1, '4,4': 1, '4,5': 1, '4,6': 1 }, odd = '2,7';
    for (var i = 0; i < N; i++) {
      var u = r();
      if (u < 0.22) {
        if (r() < 0.5) { var gl = (r() * (C + 1)) | 0; b.put(X0 + gl * cw + gauss(r) * 0.002, Y1 + r() * (Y0 - Y1), 0, 0.1 + r() * 0.2, 1, gl / C, r(), 0); }
        else { var gr = (r() * (R + 1)) | 0; b.put(X0 + r() * (X1 - X0), Y0 - gr * rh + gauss(r) * 0.002, 0, 0.1 + gr / R * 0.3, 1, r(), gr / R, 0); }
      } else {
        var col = (r() * C) | 0, row = (r() * R) | 0, key = col + ',' + row, c0 = cellOf(col, row);
        var k = row === 0 ? 3 : pat[key] ? 4 : key === odd ? 5 : 2;
        // a cell's figure: a short bar of points, its length set by the cell (as if a number)
        var len = (0.3 + ((col * 7 + row * 13) % 10) / 10 * 0.55) * cw * 0.8;
        b.put(c0[0] - cw * 0.38 + r() * len, c0[1] + gauss(r) * rh * 0.09, gauss(r) * 0.006, 0.3 + row / R * 0.6, k, col / C, row / R, r());
      }
    }
    b.normalize();
    return b.done();
  };

  // xsta: thirty feeds to fill (ten kinds of channel, three audiences), as a grid of phones,
  // 6 across and 5 down. Built at its final size, so the shader knows where each phone is
  // (phone i: column i % 6, row i / 6). Kinds: 1 a phone's outline, 2 the post on its screen,
  // 3 its progress bar (a = along it), 4 a warning badge, 6 faint dots behind. b = phone / 32,
  // c = the order the phones appear in / 32.
  G.feeds = function (N) {
    var b = new Builder(N, 131), r = b.r, P = [0, 0, 0], HW = 0.12, HH = 0.21;
    // (the phones appear in a shuffled order, so the grid fills like a wall of work arriving)
    var rank = [], order = [];
    for (var q = 0; q < 30; q++) order.push(q);
    for (q = 29; q > 0; q--) { var j = (r() * (q + 1)) | 0, tmp = order[q]; order[q] = order[j]; order[j] = tmp; }
    // (the first is the phone near the middle: the camera starts close on it)
    order.splice(order.indexOf(14), 1); order.unshift(14);
    order.forEach(function (ph, i) { rank[ph] = i; });
    for (var i = 0; i < N; i++) {
      var u = r(), ph2 = (r() * 30) | 0, cx = (ph2 % 6 - 2.5) * 0.31, cy = (2 - Math.floor(ph2 / 6)) * 0.5;
      var x = 0, y = 0, z = 0, k = 0, a = 0, o = rank[ph2] / 30, core = true;
      if (u < 0.42) {
        onRoundRect(r, P, cx, cy, HW, HH, 0.045); x = P[0] + gauss(r) * 0.0025; y = P[1] + gauss(r) * 0.0025;
        k = 1; a = (Math.atan2(y - cy, x - cx) / TAU + 1) % 1;
      } else if (u < 0.7) {
        // the post: an avatar, a name and two lines
        var v = r();
        if (v < 0.25) { var an = r() * TAU, ar = 0.022; x = cx - 0.07 + Math.cos(an) * ar; y = cy + 0.13 + Math.sin(an) * ar; }
        else if (v < 0.45) { x = cx - 0.035 + r() * 0.1; y = cy + 0.13 + gauss(r) * 0.004; }
        else { var ln = r() < 0.5 ? 0 : 1; x = cx - 0.085 + r() * (ln ? 0.11 : 0.17); y = cy + 0.06 - ln * 0.05 + gauss(r) * 0.004; }
        k = 2; a = r();
      } else if (u < 0.88) {
        var t = r(); x = cx - 0.085 + t * 0.17; y = cy - 0.15 + gauss(r) * 0.0045;
        k = 3; a = t;
      } else if (u < 0.94) {
        var ba = r() * TAU, br = r() < 0.7 ? 0.034 : Math.sqrt(r()) * 0.02;
        x = cx + HW - 0.01 + Math.cos(ba) * br; y = cy + HH - 0.01 + Math.sin(ba) * br; z = 0.02;
        k = 4; a = r(); core = false;
      } else {
        x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.25; z = -0.05 + gauss(r) * 0.02;
        k = 6; a = r(); o = r() * 0.3; core = false; ph2 = 0;
      }
      b.put(x, y, z, o, k, a, ph2 / 32, rank[ph2] / 32, core);
    }
    b.box = [0.9, 1.22];
    return b.done();
  };

  // xsta: the review in Telegram. A message with the new Reel in it, and three buttons under it:
  // Publish, Redo and Skip. Built at its final size. Kinds: 1 the message's bubble, 2 the video
  // (b = from its top 0 to its bottom 1), 3 the buttons' outlines and 4 their icons (a = which
  // button / 3: 0 Publish, 1 Redo, 2 Skip), 5 the ripple of a tap on Publish, 6 lines of text,
  // 7 faint dots behind.
  G.review = function (N) {
    var b = new Builder(N, 141), r = b.r, P = [0, 0, 0], BX = [-0.42, 0, 0.42], BY = -0.9;
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = 0, bb = 0, o = 0, core = true;
      if (u < 0.2) {
        if (r() < 0.93) { onRoundRect(r, P, 0, 0.06, 0.62, 0.8, 0.09); x = P[0]; y = P[1]; }
        else { var tt = r(); x = -0.62 - tt * 0.07; y = -0.6 - tt * 0.14; }
        x += gauss(r) * 0.0025; y += gauss(r) * 0.0025;
        k = 1; a = (x + 0.7) / 1.4; o = 0.05 + (0.9 - y) * 0.12;
      } else if (u < 0.5) {
        // the video: a phone-shaped frame with a play button
        var v = r();
        if (v < 0.55) { onRoundRect(r, P, 0, 0.3, 0.27, 0.48, 0.05); x = P[0]; y = P[1]; }
        else if (v < 0.75) { var pt = r(), side = r(); var A = [-0.045, 0.36], B = [-0.045, 0.24], C = [0.065, 0.3];
          var p0 = side < 0.33 ? A : side < 0.66 ? B : C, p1 = side < 0.33 ? B : side < 0.66 ? C : A;
          x = p0[0] + (p1[0] - p0[0]) * pt; y = p0[1] + (p1[1] - p0[1]) * pt; }
        else { x = -0.25 + r() * 0.5; y = -0.16 + r() * 0.92; z = -0.01; }
        x += gauss(r) * 0.003; y += gauss(r) * 0.003;
        k = 2; bb = (0.78 - y) / 0.96; a = v < 0.75 ? 1 : 0.3; o = 0.3 + bb * 0.2;
      } else if (u < 0.62) {
        var ln = (r() * 2) | 0; x = -0.5 + r() * (ln ? 0.55 : 0.86); y = -0.36 - ln * 0.11 + gauss(r) * 0.005;
        k = 6; a = r(); o = 0.55 + ln * 0.05;
      } else if (u < 0.8) {
        var bi = (r() * 3) | 0; onRoundRect(r, P, BX[bi], BY, 0.19, 0.08, 0.08);
        x = P[0] + gauss(r) * 0.0025; y = P[1] + gauss(r) * 0.0025;
        k = 3; a = bi / 3; o = 0.65 + bi * 0.06;
      } else if (u < 0.9) {
        var bj = (r() * 3) | 0, cx = BX[bj], s = r();
        if (bj === 0) {
          // a tick
          if (s < 0.38) { x = cx - 0.04 + s / 0.38 * 0.03; y = BY - s / 0.38 * 0.03; } else { var w = (s - 0.38) / 0.62; x = cx - 0.01 + w * 0.06; y = BY - 0.03 + w * 0.065; }
        } else if (bj === 1) {
          // an arrow going round
          var an = -0.6 + s * 4.6; x = cx + Math.cos(an) * 0.038; y = BY + Math.sin(an) * 0.038;
          if (s > 0.9) { x = cx + 0.038 + (r() - 0.5) * 0.03; y = BY - 0.02 + r() * 0.02; }
        } else {
          var d = s * 2 - 1, which = r() < 0.5; x = cx + d * 0.032; y = BY + (which ? d : -d) * 0.032;
        }
        x += gauss(r) * 0.003; y += gauss(r) * 0.003; z = 0.01;
        k = 4; a = bj / 3; o = 0.75 + bj * 0.06;
      } else if (u < 0.95) {
        var ra = r() * TAU; x = BX[0] + Math.cos(ra) * 0.21; y = BY + Math.sin(ra) * 0.1; z = 0.02;
        k = 5; a = ra / TAU; o = 0.9; core = false;
      } else {
        x = (r() * 2 - 1) * 0.9; y = (r() * 2 - 1) * 1.1; z = -0.06 + gauss(r) * 0.02;
        k = 7; a = r(); o = r() * 0.3; core = false;
      }
      b.put(x, y, z, o, k, a, bb, 0, core);
    }
    b.box = [0.7, 1.0];
    return b.done();
  };

  // xsta: the corpus, a globe of posts (small cards facing out) that turns slowly; a few of them
  // are the picks. Built at its final size (radius 1). Kinds: 1 a card's outline, 2 its lines of
  // text, 3 the picked cards, 4 dust inside (it gathers into a core when the data trains a model).
  // a = the card / 360, b = 1 on a pick, c = height (0 bottom, 1 top).
  G.corpus = function (N) {
    var b = new Builder(N, 151), r = b.r, P = [0, 0, 0], CARDS = 360, cards = [], picks = { 17: 1, 94: 1, 179: 1, 207: 1, 262: 1, 326: 1 };
    // the cards, spread evenly over the sphere (a golden spiral)
    for (var i = 0; i < CARDS; i++) {
      var y = 1 - (i + 0.5) / CARDS * 2, rr = Math.sqrt(1 - y * y), th = i * 2.399963;
      cards.push([Math.cos(th) * rr, y, Math.sin(th) * rr]);
    }
    for (var j = 0; j < N; j++) {
      var u = r();
      if (u < 0.93) {
        var ci = (r() * CARDS) | 0, C = cards[ci], pk = picks[ci] ? 1 : 0;
        // the card's own two directions, along the sphere
        var el = Math.hypot(C[0], C[2]) || 1, ex = [-C[2] / el, 0, C[0] / el];
        var ey = [C[1] * ex[2] - C[2] * ex[1], C[2] * ex[0] - C[0] * ex[2], C[0] * ex[1] - C[1] * ex[0]];
        var w = 0.074, h = 0.048, lx, ly, kind;
        if (r() < 0.56) { onRoundRect(r, P, 0, 0, w, h, 0.009); lx = P[0]; ly = P[1]; kind = 1; }
        else { var ln = (r() * 3) | 0; lx = -w + 0.016 + r() * (2 * w - 0.032) * [1, 0.78, 0.5][ln]; ly = h - 0.022 - ln * 0.026; kind = 2; }
        var s = pk ? 1.3 : 1;
        b.put(C[0] + (ex[0] * lx + ey[0] * ly) * s, C[1] + (ex[1] * lx + ey[1] * ly) * s, C[2] + (ex[2] * lx + ey[2] * ly) * s,
          (C[1] + 1) / 2 * 0.7 + r() * 0.1, pk ? 3 : kind, ci / CARDS, pk, (C[1] + 1) / 2);
      } else {
        var P2 = [0, 0, 0]; inBall(r, P2, 0, 0, 0, 0.85);
        b.put(P2[0], P2[1], P2[2], r() * 0.4, 4, r(), 0, (P2[1] + 1) / 2, false);
      }
    }
    b.box = [1.05, 1.05];
    return b.done();
  };

  // JobScanner: job sites, a wall of browser windows (3 across, 5 down) that open one by one and
  // are searched by hand. Built at its final size, so the shader knows where each window is.
  // Kinds: 1 a window's frame, 2 its listings (a logo and two lines a row, in rows that scroll),
  // 3 its search field, 4 the red mark of a rejection, 5 its top bar (three dots and the address),
  // 6 dust. a: along the part; b: the window / 16; c: its turn to open / 16.
  G.boards = function (N) {
    var b = new Builder(N, 141), r = b.r, P = [0, 0, 0], HW = 0.135, HH = 0.1;
    var rank = [], order = [];
    for (var q = 0; q < 15; q++) order.push(q);
    for (q = 14; q > 0; q--) { var j = (r() * (q + 1)) | 0, tmp = order[q]; order[q] = order[j]; order[j] = tmp; }
    // (the first is the one in the middle: the camera starts close on it)
    order.splice(order.indexOf(7), 1); order.unshift(7);
    order.forEach(function (w, i) { rank[w] = i; });
    for (var i = 0; i < N; i++) {
      var u = r(), w = (r() * 15) | 0, cx = (w % 3 - 1) * 0.31, cy = (2 - Math.floor(w / 3)) * 0.25;
      var x = 0, y = 0, z = 0, k = 0, a = r(), o = rank[w] / 15, core = true;
      if (u < 0.34) {
        onRoundRect(r, P, cx, cy, HW, HH, 0.012); x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; k = 1;
      } else if (u < 0.44) {
        // the top bar: a line under it, three dots, the address
        var v = r(), ty = cy + HH - 0.019;
        if (v < 0.4) { x = cx - HW + r() * 2 * HW; y = cy + HH - 0.036 + gauss(r) * 0.0015; }
        else if (v < 0.6) { var dn = (r() * 3) | 0, da = r() * TAU, dr = Math.sqrt(r()) * 0.0055; x = cx - HW + 0.018 + dn * 0.015 + Math.cos(da) * dr; y = ty + Math.sin(da) * dr; }
        else { onRoundRect(r, P, cx + 0.028, ty, HW - 0.075, 0.008, 0.008); x = P[0]; y = P[1]; }
        k = 5;
      } else if (u < 0.5) {
        onRoundRect(r, P, cx, cy + HH - 0.058, HW - 0.022, 0.0105, 0.0105); x = P[0]; y = P[1];
        k = 3; a = (x - (cx - HW)) / (2 * HW);
      } else if (u < 0.86) {
        // the listings: three rows, 0.035 apart (the shader scrolls them through the window's body)
        var row = (r() * 3) | 0, ry = cy - row * 0.035, v2 = r();
        if (v2 < 0.3) { onRoundRect(r, P, cx - HW + 0.026, ry, 0.009, 0.009, 0.003); x = P[0]; y = P[1]; }
        else {
          var ln = v2 < 0.7 ? 0 : 1, len = (ln ? 0.1 : 0.17) * (0.7 + 0.3 * ((w * 7 + row * 3) % 5) / 4);
          x = cx - HW + 0.046 + r() * len; y = ry + (ln ? -0.007 : 0.006) + gauss(r) * 0.0016;
        }
        k = 2;
      } else if (u < 0.91) {
        // the rejection: a ring with a cross in it, at the window's lower right, a little in front
        var rx = cx + HW - 0.042, ryy = cy - HH + 0.04, v3 = r();
        if (v3 < 0.5) { var ra = r() * TAU; x = rx + Math.cos(ra) * 0.026; y = ryy + Math.sin(ra) * 0.026; }
        else { var tt = r() * 2 - 1, dg = r() < 0.5 ? 1 : -1; x = rx + tt * 0.013; y = ryy + tt * 0.013 * dg; }
        z = 0.02; k = 4; core = false;
      } else {
        x = (r() * 2 - 1) * 0.5; y = (r() * 2 - 1) * 0.66; z = -0.05 + gauss(r) * 0.02;
        k = 6; o = r() * 0.3; core = false; w = 0;
      }
      b.put(x, y, z, o, k, a, w / 16, rank[w] / 16, core);
    }
    b.box = [0.47, 0.62];
    return b.done();
  };

  // JobScanner: the corpus. Fifteen sources on a ring send jobs down fifteen streams into one
  // cloud of jobs that turns slowly; a few of the jobs are copies, which flash and go. Built at
  // its final size (the cloud's radius about 0.6, the ring's 1.05). Kinds: 0 the jobs, 1 the
  // streams (placed at their source; the shader runs them down), 2 the sources (small hexagons
  // that face you), 3 the copies (c: when each goes), 4 dust. b: the source / 16.
  G.pool = function (N) {
    var b = new Builder(N, 171), r = b.r, S = 15, cl = [], P = [0, 0, 0];
    for (var q = 0; q < 70; q++) { var P0 = [0, 0, 0]; inBall(r, P0, 0, 0, 0, 0.5); cl.push(P0); }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = 0, o = 0, core = true;
      if (u < 0.6) {
        if (r() < 0.6) { var C = cl[(r() * cl.length) | 0]; x = C[0] + gauss(r) * 0.045; y = C[1] + gauss(r) * 0.045; z = C[2] + gauss(r) * 0.045; }
        else { inBall(r, P, 0, 0, 0, 0.6); x = P[0]; y = P[1]; z = P[2]; }
        c = 0.06 + r() * 0.88; o = 0.15 + (y + 0.6) / 1.2 * 0.6;
        k = u < 0.555 ? 0 : 3;
      } else if (u < 0.82) {
        var s = (r() * S) | 0, th = s / S * TAU + 0.2;
        x = Math.cos(th) * 1.05; z = Math.sin(th) * 1.05; k = 1; bb = s / 16; o = 0.5 + r() * 0.3; core = false;
      } else if (u < 0.9) {
        var s2 = (r() * S) | 0, th2 = s2 / S * TAU + 0.2, e = (r() * 6) | 0, f = r(), a0 = e / 6 * TAU + Math.PI / 6, a1 = a0 + TAU / 6, R = 0.045;
        x = Math.cos(th2) * 1.05 + (Math.cos(a0) * (1 - f) + Math.cos(a1) * f) * R;
        y = (Math.sin(a0) * (1 - f) + Math.sin(a1) * f) * R;
        z = Math.sin(th2) * 1.05; k = 2; bb = s2 / 16; o = 0.3 + r() * 0.2;
      } else {
        inBall(r, P, 0, 0, 0, 1.3); x = P[0]; y = P[1] * 0.6; z = P[2]; k = 4; o = r() * 0.4; core = false;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [1.12, 0.66];
    return b.done();
  };

  // JobScanner: the filters, a funnel. Jobs swirl down through five rings, one per filter; at each
  // ring the jobs that filter rejects fly out, and the rest gather at the bottom into a short list.
  // Built at its final size: the top at y 0.95 (radius 0.8), the spout at -0.5 (radius 0.12), the
  // rings at 0.72 - 0.26 i. Kinds: 0 the jobs (a: when each starts down; b: the ring that rejects
  // it / 8, or 5/8 for none; c: where round it falls), 1 the rings (b: which / 8), 2 the list
  // (b: its row / 8; a: along), 3 the funnel's faint wall, 4 dust.
  G.funnel = function (N) {
    var b = new Builder(N, 181), r = b.r;
    function R(y) { return 0.12 + (y + 0.5) / 1.45 * 0.68; }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.5, core = true;
      if (u < 0.56) {
        // a job (the shader makes it fall); here, somewhere inside the funnel
        y = -0.5 + r() * 1.45; var th = c * TAU, rr = R(y) * Math.sqrt(r()) * 0.9; x = Math.cos(th) * rr; z = Math.sin(th) * rr;
        var v = r(); bb = (v < 0.16 ? 0 : v < 0.3 ? 1 : v < 0.44 ? 2 : v < 0.58 ? 3 : v < 0.7 ? 4 : 5) / 8;
        k = 0; core = false;
      } else if (u < 0.78) {
        var ri = (r() * 5) | 0, ry = 0.72 - ri * 0.26, th2 = r() * TAU, rr2 = R(ry) + gauss(r) * 0.004;
        x = Math.cos(th2) * rr2; z = Math.sin(th2) * rr2; y = ry + gauss(r) * 0.004; k = 1; bb = ri / 8; a = th2 / TAU;
      } else if (u < 0.88) {
        var row = (r() * 5) | 0, w = [0.3, 0.26, 0.23, 0.2, 0.17][row];
        x = -w + r() * 2 * w; y = -0.64 - row * 0.075 + gauss(r) * 0.006; k = 2; bb = row / 8; a = (x + w) / (2 * w);
      } else if (u < 0.96) {
        var yy = -0.5 + r() * 1.45, th3 = r() * TAU, rr3 = R(yy); x = Math.cos(th3) * rr3; z = Math.sin(th3) * rr3; y = yy; k = 3; core = false;
      } else { x = (r() * 2 - 1) * 1.0; y = -1 + r() * 2.05; z = -0.2 + gauss(r) * 0.1; k = 4; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.86, 1.0];
    return b.done();
  };

  // JobScanner: a CV, tailored to one job. Its lines move into the order the job cares about, the
  // skills the job asks for light up, and each line is checked against the CV it came from.
  // Built at its final size (a page 0.76 wide and 1.0 tall). Kinds: 1 the page, 2 the name and
  // contact lines, 3 section titles, 4 the lines (a: along; b: its place first / 16; c: its place
  // after / 16, plus 0.5 if it names a skill the job asks for), 5 the checks (b: the place / 16),
  // 6 the skills (b: which / 8; c: 1 if the job asks for it), 7 dust.
  G.cv = function (N) {
    var b = new Builder(N, 191), r = b.r, P = [0, 0, 0];
    // ten lines; the ones naming the job's skills (2, 5, 7 and 9) move to the top, the rest keep their order
    var SK = { 2: 1, 5: 1, 7: 1, 9: 1 }, after = [], top = 0, rest = 4;
    for (var q = 0; q < 10; q++) after[q] = SK[q] ? top++ : rest++;
    var LEN = [0.5, 0.42, 0.56, 0.38, 0.47, 0.53, 0.4, 0.5, 0.44, 0.36], PW = [0.07, 0.09, 0.06, 0.08, 0.065, 0.085];
    function slotY(s) { return 0.24 - s * 0.05; }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = 0, o = 0, core = true;
      if (u < 0.22) { onRoundRect(r, P, 0, 0, 0.38, 0.5, 0.02); x = P[0] + gauss(r) * 0.002; y = P[1] + gauss(r) * 0.002; k = 1; o = r() * 0.3; }
      else if (u < 0.3) {
        if (r() < 0.6) { x = -0.31 + r() * 0.34; y = 0.42 + gauss(r) * 0.009; } else { x = -0.31 + r() * 0.46; y = 0.37 + gauss(r) * 0.0025; }
        k = 2; o = 0.3 + r() * 0.1;
      } else if (u < 0.34) {
        x = -0.31 + r() * 0.16; y = (r() < 0.5 ? -0.31 : 0.3) + gauss(r) * 0.005; k = 3; o = 0.4;
      } else if (u < 0.78) {
        var ln = (r() * 10) | 0, s0 = slotY(ln);
        if (r() < 0.12) { var ba = r() * TAU; x = -0.3 + Math.cos(ba) * 0.007; y = s0 + Math.sin(ba) * 0.007; }
        else { x = -0.27 + r() * LEN[ln]; y = s0 + gauss(r) * 0.0028; }
        k = 4; bb = ln / 16; c = after[ln] / 16 + (SK[ln] ? 0.5 : 0); a = (x + 0.3) / 0.6; o = 0.45 + ln * 0.03;
      } else if (u < 0.86) {
        // a check mark by each place, right of the lines
        var sl = (r() * 10) | 0, cy0 = slotY(sl), t2 = r();
        if (t2 < 0.35) { x = 0.27 + t2 / 0.35 * 0.012; y = cy0 - t2 / 0.35 * 0.012; }
        else { var t3 = (t2 - 0.35) / 0.65; x = 0.282 + t3 * 0.03; y = cy0 - 0.012 + t3 * 0.03; }
        x += gauss(r) * 0.0015; y += gauss(r) * 0.0015; z = 0.01; k = 5; bb = sl / 16; o = 0.8; core = false;
      } else if (u < 0.95) {
        // the skills: six pills under their title; the job asks for three of them
        var sk = (r() * 6) | 0, pw = PW[sk];
        onRoundRect(r, P, -0.31 + (sk % 3) * 0.21 + pw, -0.37 - Math.floor(sk / 3) * 0.055, pw, 0.016, 0.016); x = P[0]; y = P[1];
        k = 6; bb = sk / 8; c = sk === 0 || sk === 2 || sk === 4 ? 1 : 0; o = 0.6;
      } else { x = (r() * 2 - 1) * 0.6; y = (r() * 2 - 1) * 0.66; z = -0.05 + gauss(r) * 0.03; k = 7; o = r() * 0.3; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.4, 0.52];
    return b.done();
  };

  /* ---- Icontact's explainer (stories/icontact.js): begin. Effects 78-81 in engine.js, seeds 780-839. ---- */

  // Icontact: a call as you see it, a laptop from the front. On its screen, the person you talk
  // to; in the edge above the screen, the camera; a mark on the spot your eyes are on (their
  // face); and the gap between that spot and the camera. Built at its final size (IC_CALL gives
  // the points the story pins its labels to). Kinds: 1 the laptop (a: along), 2 the camera (a: 0
  // its lens, 1 the ring round it), 3 the person on the screen, 4 the mark on their eyes, 5 the
  // gap (a: from the mark, 0, up to the camera, 1), 6 your own small picture and the call's
  // buttons, 7 dust.
  var IC_CALL = { cam: [0, 0.69], look: [0, 0.22], lid: [0, 0.14, 0.92, 0.64], screen: [0, 0.1, 0.84, 0.5] };
  G.icCallLayout = IC_CALL;
  G.icCall = function (N) {
    var b = new Builder(N, 780), r = b.r, P = [0, 0], C = IC_CALL;
    function ring(cx, cy, rx, ry, a0, a1) { var q = a0 + r() * (a1 - a0); P[0] = cx + Math.cos(q) * rx; P[1] = cy + Math.sin(q) * ry; }
    function seg(x0, y0, x1, y1) { var t = r(); P[0] = x0 + (x1 - x0) * t; P[1] = y0 + (y1 - y0) * t; }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.3, core = true;
      if (u < 0.3) {
        var v = r();
        if (v < 0.4) onRoundRect(r, P, C.lid[0], C.lid[1], C.lid[2], C.lid[3], 0.06);
        else if (v < 0.72) onRoundRect(r, P, C.screen[0], C.screen[1], C.screen[2], C.screen[3], 0.02);
        else if (v < 0.86) seg(-1.02, -0.62, 1.02, -0.62);
        else if (v < 0.93) seg(-0.2, -0.56, 0.2, -0.56);
        else { var sd = r() < 0.5 ? -1 : 1; seg(sd * 0.92, -0.5, sd * 1.02, -0.62); }
        x = P[0] + gauss(r) * 0.0022; y = P[1] + gauss(r) * 0.0022; k = 1; a = (x + 1.02) / 2.04; o = 0.05 + (y + 0.62) / 1.4 * 0.35;
      } else if (u < 0.36) {
        var lens = r() < 0.45, ca = r() * TAU, cr = lens ? Math.sqrt(r()) * 0.02 : 0.046 + gauss(r) * 0.003;
        x = C.cam[0] + Math.cos(ca) * cr; y = C.cam[1] + Math.sin(ca) * cr; z = 0.01; k = 2; a = lens ? 0 : 1; o = 0.5;
      } else if (u < 0.62) {
        // the person you talk to: a head, their shoulders, and a hint of a face
        var w = r();
        if (w < 0.36) ring(0, 0.2, 0.15, 0.18, 0, TAU);
        else if (w < 0.8) ring(0, -0.4, 0.44, 0.36, 0.06, Math.PI - 0.06);
        else if (w < 0.9) { var es = r() < 0.5 ? -1 : 1; ring(es * 0.058, C.look[1], 0.022, 0.012, 0, TAU); }
        else ring(0, 0.13, 0.05, 0.028, Math.PI + 0.3, TAU - 0.3);
        x = P[0] + gauss(r) * 0.0026; y = P[1] + gauss(r) * 0.0026; k = 3; o = 0.3 + r() * 0.2;
      } else if (u < 0.7) {
        // the mark: a ring, and four ticks out from it
        if (r() < 0.6) ring(C.look[0], C.look[1], 0.105, 0.105, 0, TAU);
        else { var tk = ((r() * 4) | 0) * Math.PI / 2, tr = 0.125 + r() * 0.05; P[0] = C.look[0] + Math.cos(tk) * tr; P[1] = C.look[1] + Math.sin(tk) * tr; }
        x = P[0] + gauss(r) * 0.002; y = P[1] + gauss(r) * 0.002; z = 0.02; k = 4; o = 0.6;
      } else if (u < 0.8) {
        a = r(); x = gauss(r) * 0.0028; y = C.look[1] + 0.19 + a * (C.cam[1] - 0.06 - C.look[1] - 0.19); z = 0.02; k = 5; o = 0.7 + a * 0.2;
      } else if (u < 0.9) {
        var s = r();
        if (s < 0.45) onRoundRect(r, P, 0.6, -0.22, 0.17, 0.115, 0.02);
        else if (s < 0.6) ring(0.6, -0.2, 0.04, 0.045, 0, TAU);
        else if (s < 0.7) ring(0.6, -0.36, 0.1, 0.07, 0.5, Math.PI - 0.5);
        else { var bn = (r() * 3) | 0; ring(-0.68 + bn * 0.11, -0.3, 0.032, 0.032, 0, TAU); bb = (bn + 1) / 8; }
        x = P[0] + gauss(r) * 0.002; y = P[1] + gauss(r) * 0.002; k = 6; o = 0.4 + r() * 0.2;
      } else { x = (r() * 2 - 1) * 1.1; y = (r() * 2 - 1) * 0.85; z = -0.08 + gauss(r) * 0.04; k = 7; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [1.04, 0.8];
    return b.done();
  };

  // Icontact: a face as the tracker sees it, 478 points (as many as the face mesh it uses gives:
  // 468 on the face and five on each iris). This is a drawing of a face, not the mesh's own
  // layout: its outline, eyes, irises, brows, nose and lips, and the skin between them filled in
  // evenly. Each point is a small ball of particles, joined to its nearest neighbours by faint
  // lines. z is depth, so the face has a shape when it turns. Built at its final size
  // (IC_FACE gives where the eyes are). Kinds: 1 a point (a: its own number, for a twinkle;
  // b: what it is on / 8: 0 skin, 1 an eye, 2 an iris, 3 a brow, 4 the lips, 5 the nose, 6 the
  // outline), 2 a line between two points, both with c: how far down the face, 0 its top and 1
  // its chin; 3 the box round an eye (a: along it), 5 dust.
  var IC_FACE = { eye: [0.26, 0.2], box: [0.175, 0.117], n: 478, pts: null, edges: null };
  G.icFaceLayout = IC_FACE;
  function icFaceZ(x, y) {
    var e = 1 - (x / 0.68) * (x / 0.68) - (y / 0.95) * (y / 0.95), z = 0.42 * Math.sqrt(Math.max(0, e)), ax = Math.abs(x) - IC_FACE.eye[0];
    z += 0.17 * Math.exp(-(x * x) / 0.012 - (y + 0.1) * (y + 0.1) / 0.05);
    z -= 0.05 * Math.exp(-(ax * ax) / 0.018 - (y - 0.2) * (y - 0.2) / 0.008);
    z += 0.04 * Math.exp(-(x * x) / 0.05 - (y + 0.44) * (y + 0.44) / 0.012);
    return z;
  }
  function icFacePoints() {
    if (IC_FACE.pts) return IC_FACE.pts;
    var pts = [], r = rng(790), EX = IC_FACE.eye[0], EY = IC_FACE.eye[1], i, j, sd;
    function add(x, y, reg) { pts.push([x, y, icFaceZ(x, y), reg]); }
    function lid(x, w) { return Math.pow(Math.max(0, 1 - (x / w) * (x / w)), 0.85); }
    // the outline: 36 points, narrower towards the chin
    for (i = 0; i < 36; i++) {
      var th = i / 36 * TAU, oy = 0.86 * Math.cos(th);
      add(0.6 * Math.sin(th) * (oy < 0 ? 1 - 0.2 * Math.pow(-oy / 0.86, 1.6) : 1), oy, 6);
    }
    for (sd = -1; sd <= 1; sd += 2) {
      // an eye: 16 points on its lids, 16 on a ring round them, 5 on its iris
      for (j = 0; j < 2; j++) {
        var sc = j ? 1.55 : 1, w = 0.125 * sc;
        for (i = 0; i < 9; i++) { var ux = -w + i / 8 * 2 * w; add(sd * EX + ux, EY + 0.055 * sc * lid(ux, w), 1); }
        for (i = 1; i < 8; i++) { var lx = -w + i / 8 * 2 * w; add(sd * EX + lx, EY - 0.042 * sc * lid(lx, w), 1); }
      }
      add(sd * EX, EY, 2);
      for (i = 0; i < 4; i++) add(sd * EX + Math.cos(i * Math.PI / 2) * 0.04, EY + Math.sin(i * Math.PI / 2) * 0.04, 2);
      // a brow: two rows of five
      for (j = 0; j < 2; j++) for (i = 0; i < 5; i++) {
        var bx = 0.1 + i / 4 * 0.32, bu = (bx - 0.26) / 0.16;
        add(sd * bx, 0.365 + j * 0.03 + 0.03 * (1 - bu * bu) - (i === 4 ? 0.012 : 0), 3);
      }
      // the side of the nose
      [[0.09, -0.12], [0.11, -0.17], [0.07, -0.2], [0.03, -0.21]].forEach(function (q) { add(sd * q[0], q[1], 5); });
    }
    for (i = 0; i < 5; i++) add(0, 0.16 - i * 0.065, 5);
    for (i = -1; i <= 1; i++) add(i * 0.04, -0.15, 5);
    // the lips: 20 points round them, 16 where they meet
    for (i = 0; i < 10; i++) { var px = -0.2 + i / 9 * 0.4; add(px, -0.44 + 0.05 * lid(px, 0.2) - 0.018 * Math.exp(-px * px / 0.002), 4); }
    for (i = 0; i < 10; i++) { var qx = -0.18 + i / 9 * 0.36; add(qx, -0.44 - 0.065 * lid(qx, 0.2), 4); }
    for (i = 0; i < 8; i++) { var mx = -0.15 + i / 7 * 0.3; add(mx, -0.44 + 0.012 * lid(mx, 0.16), 4); }
    for (i = 0; i < 8; i++) { var nx = -0.13 + i / 7 * 0.26; add(nx, -0.44 - 0.02 * lid(nx, 0.16), 4); }
    // the skin between: points thrown at random, each kept if it is clear of every point so far
    var d = 0.062, tries = 0;
    while (pts.length < IC_FACE.n) {
      if (++tries > 6000) { d *= 0.94; tries = 0; }
      var sy = (r() * 2 - 1) * 0.8, st = sy / 0.86, hw = 0.6 * Math.sqrt(Math.max(0, 1 - st * st)) * (sy < 0 ? 1 - 0.2 * Math.pow(-st, 1.6) : 1) - 0.03, sx = (r() * 2 - 1) * hw, ok = hw > 0;
      for (i = 0; ok && i < pts.length; i++) { var dx = pts[i][0] - sx, dy = pts[i][1] - sy; if (dx * dx + dy * dy < d * d) ok = false; }
      if (ok) add(sx, sy, 0);
    }
    // each point joined to its three nearest
    var edges = [], seen = {};
    pts.forEach(function (p, pi) {
      var near = [];
      pts.forEach(function (q, qi) { if (qi !== pi) { var ex = q[0] - p[0], ey = q[1] - p[1]; near.push([ex * ex + ey * ey, qi]); } });
      near.sort(function (m, n) { return m[0] - n[0]; });
      for (var e = 0; e < 3; e++) { var q2 = near[e][1], key = pi < q2 ? pi + ',' + q2 : q2 + ',' + pi; if (!seen[key] && near[e][0] < 0.03) { seen[key] = 1; edges.push([pi, q2]); } }
    });
    IC_FACE.pts = pts; IC_FACE.edges = edges;
    return pts;
  }
  G.icFace = function (N) {
    var b = new Builder(N, 791), r = b.r, P = [0, 0, 0], Q = [0, 0], pts = icFacePoints(), edges = IC_FACE.edges, F = IC_FACE;
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = 0, o = 0, core = true;
      if (u < 0.56) {
        var pi = (r() * pts.length) | 0, p = pts[pi];
        inBall(r, P, p[0], p[1], p[2], p[3] === 2 ? 0.0095 : 0.0075);
        x = P[0]; y = P[1]; z = P[2]; k = 1; a = (pi * 37 % 251) / 251; bb = p[3] / 8;
      } else if (u < 0.86) {
        var e = edges[(r() * edges.length) | 0], A = pts[e[0]], B = pts[e[1]], t = r();
        x = A[0] + (B[0] - A[0]) * t + gauss(r) * 0.0012; y = A[1] + (B[1] - A[1]) * t + gauss(r) * 0.0012; z = A[2] + (B[2] - A[2]) * t; k = 2;
        bb = (A[3] === 1 || A[3] === 2) && (B[3] === 1 || B[3] === 2) ? 1 / 8 : 0;
      } else if (u < 0.92) {
        var sd = r() < 0.5 ? -1 : 1;
        onRoundRect(r, Q, sd * F.eye[0], F.eye[1], F.box[0], F.box[1], 0.02);
        x = Q[0] + gauss(r) * 0.0014; y = Q[1] + gauss(r) * 0.0014; z = icFaceZ(sd * F.eye[0], F.eye[1]) + 0.05; k = 3;
        a = (Math.atan2(y - F.eye[1], x - sd * F.eye[0]) / TAU + 1) % 1; c = sd < 0 ? 0 : 1; o = 0.8;
      } else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.0; z = -0.2 + gauss(r) * 0.06; k = 5; o = r() * 0.3; core = false; }
      if (k === 1 || k === 2) { c = Math.max(0, Math.min(1, (0.86 - y) / 1.72)); o = 0.08 + c * 0.7 + r() * 0.08; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.66, 0.9];
    return b.done();
  };

  // Icontact: two eyes from the front, with their brows. The shader turns them (the irises move
  // with the gaze, and the lids follow), shuts them, and shows what the eye model does: the patch
  // it is given, the pixels it moves, and the iris where it really is. Built at its final size,
  // looking straight ahead (IC_EYES gives the sizes; the shader has the same ones). Kinds: 1 an
  // iris (a: from the pupil's edge, 0, to its own, 1; b: round it), 2 a pupil (a: from its
  // middle to its edge), 3 an upper lid, 4 a lower lid (both, b: through the line's thickness),
  // 5 the reflection, 6 a brow, 7 the patch round an eye (a: along it), 8 pixels on the move
  // (a: each one's own moment), 9 the white of the eye, 10 the iris where it really is (b: round
  // it), 11 dust. c: which eye, 0 the left and 1 the right.
  var IC_EYES = { ex: 0.52, ew: 0.4, up: 0.2, lo: 0.14, ri: 0.17, rp: 0.07, bw: 0.48, bh: 0.32 };
  G.icEyesLayout = IC_EYES;
  G.icEyes = function (N) {
    var b = new Builder(N, 800), r = b.r, P = [0, 0], E = IC_EYES;
    function lid(x) { return Math.pow(Math.max(0, 1 - (x / E.ew) * (x / E.ew)), 0.85); }
    for (var i = 0; i < N; i++) {
      var u = r(), sd = r() < 0.5 ? -1 : 1, cx = sd * E.ex, x = 0, y = 0, z = 0, k = 0, a = r(), bb = r(), o = 0, core = true;
      if (u < 0.2) {
        var up = r() < 0.62; x = (r() * 2 - 1) * E.ew;
        y = (up ? E.up : -E.lo) * lid(x); z = 0.03; k = up ? 3 : 4; o = 0.05 + (x / E.ew * 0.5 + 0.5) * 0.3;
      } else if (u < 0.52) {
        var fib = (r() * 64) | 0, th = (fib / 64) * TAU + gauss(r) * 0.02, rr = E.rp + (E.ri - E.rp) * Math.pow(r(), 0.75);
        if (r() < 0.26) { rr = E.ri - Math.abs(gauss(r)) * 0.004; th = r() * TAU; }
        x = Math.cos(th) * rr; y = Math.sin(th) * rr; z = 0.05; k = 1; a = (rr - E.rp) / (E.ri - E.rp); bb = ((th / TAU) % 1 + 1) % 1; o = 0.45 + (1 - a) * 0.3;
      } else if (u < 0.6) {
        var rim = r() < 0.7, th2 = r() * TAU, rp = rim ? E.rp + gauss(r) * 0.002 : Math.sqrt(r()) * E.rp * 0.9;
        x = Math.cos(th2) * rp; y = Math.sin(th2) * rp; z = 0.06; k = 2; a = rp / E.rp; o = 0.8;
      } else if (u < 0.625) {
        var th3 = r() * TAU, rh = Math.sqrt(r()) * 0.026; x = 0.055 + Math.cos(th3) * rh; y = 0.06 + Math.sin(th3) * rh; z = 0.08; k = 5; o = 0.9;
      } else if (u < 0.74) {
        // a brow: thick towards the nose, thin at its end
        var bt = r(), bx = (bt * 2 - 1) * 0.44, nose = 0.5 - sd * bx / 0.88, th4 = 0.012 + 0.028 * nose;
        x = bx; y = 0.38 + 0.07 * (1 - Math.pow(bx / 0.44 - sd * 0.25, 2)) + gauss(r) * th4 * 0.5; z = 0.02; k = 6; a = nose; o = 0.1 + r() * 0.2;
      } else if (u < 0.82) {
        onRoundRect(r, P, 0, 0, E.bw, E.bh, 0.03);
        x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; z = 0.04; k = 7; a = (Math.atan2(y, x) / TAU + 1) % 1; o = 0.9;
      } else if (u < 0.88) {
        var fa = r() * TAU, fr = Math.sqrt(r()); x = Math.cos(fa) * fr * 0.2; y = Math.sin(fa) * fr * 0.15; z = 0.07; k = 8; o = 0.95;
      } else if (u < 0.94) {
        x = (r() * 2 - 1) * E.ew; var hf = lid(x); y = -E.lo * hf + r() * (E.up + E.lo) * hf; z = 0.01; k = 9; o = 0.3 + r() * 0.2;
      } else if (u < 0.965) {
        var ga = r() * TAU; x = Math.cos(ga) * E.ri; y = Math.sin(ga) * E.ri; z = 0.07; k = 10; bb = ga / TAU; o = 0.95;
      } else {
        x = (r() * 2 - 1) * 1.0 - cx; y = (r() * 2 - 1) * 0.6; z = -0.1 + gauss(r) * 0.04; k = 11; o = r() * 0.3; core = false;
      }
      b.put(cx + x, y, z, o, k, a, bb, sd < 0 ? 0 : 1, core);
    }
    b.box = [1.02, 0.52];
    return b.done();
  };

  // Icontact: its training data, a wall of rendered pictures of eyes, 5 across and 7 down. Each
  // picture is an eye that looks one of eight ways (the shader turns it); a quarter of them wear
  // glasses. Built at its final size, every eye looking straight ahead. Kinds: 1 a picture's
  // edge, 2 an upper lid, 3 a lower lid, 4 an iris, 5 a pupil, 6 glasses, 7 dust. b: the picture
  // / 64 (across first, from the top left), c: the order the pictures come in / 64.
  var IC_WALL = { cols: 5, rows: 7, dx: 0.37, dy: 0.26, fw: 0.165, fh: 0.11, ew: 0.115, up: 0.055, lo: 0.042, ri: 0.05, rp: 0.02 };
  G.icWallLayout = IC_WALL;
  G.icWall = function (N) {
    var b = new Builder(N, 810), r = b.r, P = [0, 0], Wl = IC_WALL, n = Wl.cols * Wl.rows, order = [], rank = [], glasses = [], q;
    for (q = 0; q < n; q++) order.push(q);
    for (q = n - 1; q > 0; q--) { var j = (r() * (q + 1)) | 0, tmp = order[q]; order[q] = order[j]; order[j] = tmp; }
    order.forEach(function (ph, i) { rank[ph] = i; });
    // (a quarter wear glasses: every fourth picture in the order they come in)
    for (q = 0; q < n; q++) glasses[q] = rank[q] % 4 === 2;
    function lid(x) { return Math.pow(Math.max(0, 1 - (x / Wl.ew) * (x / Wl.ew)), 0.85); }
    for (var i = 0; i < N; i++) {
      var u = r(), id = (r() * n) | 0, cx = (id % Wl.cols - (Wl.cols - 1) / 2) * Wl.dx, cy = ((Wl.rows - 1) / 2 - Math.floor(id / Wl.cols)) * Wl.dy;
      var x = 0, y = 0, z = 0, k = 0, a = r(), o = rank[id] / n * 0.8 + r() * 0.1, core = true;
      if (u < 0.24) { onRoundRect(r, P, 0, 0, Wl.fw, Wl.fh, 0.018); x = P[0] + gauss(r) * 0.0012; y = P[1] + gauss(r) * 0.0012; k = 1; }
      else if (u < 0.46) { var up = r() < 0.6; x = (r() * 2 - 1) * Wl.ew; y = (up ? Wl.up : -Wl.lo) * lid(x) + gauss(r) * (up ? 0.0028 : 0.0016); z = 0.01; k = up ? 2 : 3; }
      else if (u < 0.8) {
        var th = r() * TAU, rr = r() < 0.3 ? Wl.ri - Math.abs(gauss(r)) * 0.002 : Wl.rp + (Wl.ri - Wl.rp) * Math.pow(r(), 0.8);
        x = Math.cos(th) * rr; y = Math.sin(th) * rr; z = 0.02; k = 4; a = rr / Wl.ri;
      } else if (u < 0.86) { var th2 = r() * TAU, rp = Wl.rp + gauss(r) * 0.0012; x = Math.cos(th2) * rp; y = Math.sin(th2) * rp; z = 0.025; k = 5; }
      else if (u < 0.95) {
        if (!glasses[id]) { i--; continue; }
        if (r() < 0.85) onRoundRect(r, P, 0, 0.004, 0.135, 0.078, 0.04); else { P[0] = (r() < 0.5 ? -1 : 1) * (0.135 + r() * 0.03); P[1] = 0.03 + gauss(r) * 0.002; }
        x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; z = 0.03; k = 6;
      } else { b.put((r() * 2 - 1) * 1.0, (r() * 2 - 1) * 1.0, -0.08 + gauss(r) * 0.04, r() * 0.3, 7, r(), 0, 0, false); continue; }
      b.put(cx + x, cy + y, z, o, k, a, id / 64, rank[id] / 64, core);
    }
    b.box = [0.92, 0.9];
    return b.done();
  };

  /* ---- Icontact's explainer: end ---- */

  // HotelOps: the pilot hotel, floor by floor, as its seed builds it. The Main Building has five
  // floors of 26 rooms and the Garden Wing three floors of 22: 196 rooms. Each floor is a ring of
  // rooms round a corridor and a core (26 is the edge of an 8 by 7 grid, 22 of a 7 by 6), and
  // every room has seven devices. The floors are drawn apart, one above the other; z is depth
  // (the story tilts it). Built at its final size (no normalize): floorsRoom gives a room's
  // centre, so the story can pin labels to it.
  // Kinds: 1 a room's outline, 2 its light, 4 its devices (c: which / 8), all three with a: the
  // room / 255 and b: its floor / 8 (the Main Building's 0-4, then the Garden Wing's 5-7);
  // 3 the floors' edges, the corridors, the cores and the posts (a: along, b: the floor / 8);
  // 5 dust.
  var FL = { C: 0.1, FH: 0.2, Y0: -0.4, B: [{ x: -0.375, z: -0.1, w: 8, h: 7, f: 5, r0: 0 }, { x: 0.445, z: 0.05, w: 7, h: 6, f: 3, r0: 130 }] };
  // the room R (0-195): out = [x, y, z, floor 0-7, which way it faces: 0 back, 1 right, 2 front, 3 left]
  function floorsRoom(R, out) {
    var bi = R < 130 ? 0 : 1, B = FL.B[bi], n = 2 * B.w + 2 * B.h - 4, rr = R - B.r0, f = Math.floor(rr / n), i = rr % n, cx, cz, side;
    if (i < B.w) { cx = i; cz = 0; side = 0; }
    else if (i < B.w + B.h - 2) { cx = B.w - 1; cz = i - B.w + 1; side = 1; }
    else if (i < 2 * B.w + B.h - 2) { cx = B.w - 1 - (i - B.w - B.h + 2); cz = B.h - 1; side = 2; }
    else { cx = 0; cz = B.h - 2 - (i - 2 * B.w - B.h + 2); side = 3; }
    out[0] = B.x + (cx - (B.w - 1) / 2) * FL.C; out[1] = FL.Y0 + f * FL.FH; out[2] = B.z + (cz - (B.h - 1) / 2) * FL.C;
    out[3] = bi ? 5 + f : f; out[4] = side;
    return out;
  }
  G.floorsRoom = floorsRoom;
  G.floors = function (N) {
    var b = new Builder(N, 211), r = b.r, P = [0, 0, 0, 0, 0], Q = [0, 0], C = FL.C, hw = C * 0.37;
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = 0, bb = 0, c = r(), o = 0, core = true;
      if (u < 0.72) {
        var R = (r() * 196) | 0;
        floorsRoom(R, P);
        a = R / 255; bb = P[3] / 8;
        if (u < 0.12) {
          onRoundRect(r, Q, 0, 0, hw + 0.006, hw + 0.006, 0.008);
          x = P[0] + Q[0]; z = P[2] + Q[1]; y = P[1] + gauss(r) * 0.0012; k = 1;
        } else if (u < 0.62) {
          x = P[0] + (r() * 2 - 1) * hw; z = P[2] + (r() * 2 - 1) * hw; y = P[1] + 0.002 + Math.abs(gauss(r)) * 0.005; k = 2;
        } else {
          // seven devices in a row across the room, on its corridor side
          var dv = (r() * 7) | 0, s = (dv - 3) * hw * 0.28, inX = P[4] === 1 ? -1 : P[4] === 3 ? 1 : 0, inZ = P[4] === 0 ? 1 : P[4] === 2 ? -1 : 0;
          x = P[0] + (inX ? inX * hw * 0.6 : s) + gauss(r) * 0.002; z = P[2] + (inZ ? inZ * hw * 0.6 : s) + gauss(r) * 0.002; y = P[1] + 0.008;
          k = 4; c = dv / 8;
        }
        o = 0.08 + (P[1] - FL.Y0) / (FL.FH * 5) * 0.72 + r() * 0.12;
      } else if (u < 0.92) {
        var bi = r() < 130 / 196 ? 0 : 1, B = FL.B[bi], f = (r() * B.f) | 0, fy = FL.Y0 + f * FL.FH, v = r(), W = B.w * C / 2, H = B.h * C / 2;
        bb = (bi ? 5 + f : f) / 8;
        if (v < 0.42) { onRoundRect(r, Q, 0, 0, W + 0.012, H + 0.012, 0.014); y = fy - 0.004; }
        else if (v < 0.72) { onRoundRect(r, Q, 0, 0, W - C, H - C, 0.004); y = fy - 0.002; }
        else if (v < 0.86) { onRoundRect(r, Q, 0, 0, W - 2 * C, H - 2 * C, 0.004); y = fy + r() * 0.03; }
        else {
          // a post at a corner, up to the floor above
          Q[0] = (r() < 0.5 ? -1 : 1) * (W + 0.012); Q[1] = (r() < 0.5 ? -1 : 1) * (H + 0.012); y = fy + r() * (f < B.f - 1 ? FL.FH : 0.03);
          core = false;
        }
        x = B.x + Q[0] + gauss(r) * 0.0012; z = B.z + Q[1] + gauss(r) * 0.0012;
        a = (Math.atan2(Q[1], Q[0]) / TAU + 1) % 1;
        k = 3; o = 0.04 + (fy - FL.Y0) / (FL.FH * 5) * 0.72 + r() * 0.1;
      } else {
        x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 0.8; z = (r() * 2 - 1) * 0.95; k = 5; a = r(); o = r() * 0.4; core = false;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.8, 0.75];
    return b.done();
  };

  // HotelOps: the cleaning board, four columns (Dirty, Pick-up, Clean, Inspected) and six rows of
  // cards, highest priority on top. The shader moves each card along its row, column after column,
  // on the board's clock. Built at its final size, every card in the first column (BOARD gives the
  // columns and rows). Kinds: 1 the columns, 2 their headers (b: the column / 8), 3 a card's edge,
  // 4 its lines (c: which), 6 its priority chip (all three with b: the row / 8), 5 dust.
  var BOARD = { cx: [-0.69, -0.23, 0.23, 0.69], cy: -0.05, hw: 0.205, hh: 0.63, ry: [0.37, 0.18, -0.01, -0.2, -0.39, -0.58], cw: 0.17, ch: 0.07 };
  G.boardLayout = BOARD;
  G.board = function (N) {
    var b = new Builder(N, 221), r = b.r, P = [0, 0];
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.3, core = true;
      if (u < 0.16) {
        var col = (r() * 4) | 0; onRoundRect(r, P, BOARD.cx[col], BOARD.cy, BOARD.hw, BOARD.hh, 0.03);
        x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 1; bb = col / 8; o = col * 0.08 + r() * 0.2;
      } else if (u < 0.22) {
        var col2 = (r() * 4) | 0; onRoundRect(r, P, BOARD.cx[col2] - 0.06, BOARD.cy + BOARD.hh - 0.055, 0.1, 0.012, 0.012);
        x = P[0]; y = P[1]; k = 2; bb = col2 / 8; o = col2 * 0.08 + 0.1;
      } else if (u < 0.9) {
        var row = (r() * 6) | 0, cx = BOARD.cx[0], cy = BOARD.ry[row], v = r();
        bb = row / 8; o = 0.35 + row * 0.07 + r() * 0.15;
        if (v < 0.36) { onRoundRect(r, P, cx, cy, BOARD.cw, BOARD.ch, 0.02); x = P[0] + gauss(r) * 0.0014; y = P[1] + gauss(r) * 0.0014; k = 3; }
        else if (v < 0.86) {
          // a room number, and a line of what is to be done
          var ln = v < 0.6 ? 0 : 1, len = ln ? 0.16 + 0.08 * ((row * 5) % 3) / 2 : 0.09;
          x = cx - BOARD.cw + 0.035 + r() * len; y = cy + (ln ? -0.022 : 0.022) + gauss(r) * (ln ? 0.003 : 0.005); k = 4; c = ln / 8;
        } else { var ca = r() * TAU, cr = Math.sqrt(r()) * 0.016; x = cx + BOARD.cw - 0.04 + Math.cos(ca) * cr; y = cy + 0.022 + Math.sin(ca) * cr; k = 6; }
      } else { x = (r() * 2 - 1) * 1.0; y = (r() * 2 - 1) * 0.75; z = -0.08 + gauss(r) * 0.04; k = 5; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.92, 0.7];
    return b.done();
  };

  // HotelOps: the camera wall, six cameras in a grid of two by three, one per zone of the property,
  // each a simple scene in perspective that the shader blurs until it is unmasked. Built at its
  // final size (CAMS gives the frames). Kinds: 1 a frame, 2 its scene, 3 its recording light,
  // 4 its name bar (all with b: the camera / 8), 5 dust. The cameras, in order: main lobby, server
  // room, staff corridor, spa and wellness, underground garage, laundry.
  var CAMS = { x: [-0.43, 0.43], y: [0.5, 0, -0.5], hw: 0.4, hh: 0.225 };
  G.camsLayout = CAMS;
  G.cams = function (N) {
    var b = new Builder(N, 231), r = b.r, P = [0, 0];
    function seg(x0, y0, x1, y1) { var t = r(); P[0] = x0 + (x1 - x0) * t; P[1] = y0 + (y1 - y0) * t; }
    function ring(cx, cy, rx, ry) { var t = r() * TAU; P[0] = cx + Math.cos(t) * rx; P[1] = cy + Math.sin(t) * ry; }
    // a person standing at x, feet at y, h tall
    function person(x, y, h) {
      var v = r();
      if (v < 0.3) ring(x, y + h * 0.88, h * 0.1, h * 0.1);
      else if (v < 0.62) { var sd = r() < 0.5 ? -1 : 1; seg(x + sd * h * 0.11, y + h * 0.45, x + sd * h * 0.13, y + h * 0.74); }
      else if (v < 0.72) seg(x - h * 0.13, y + h * 0.74, x + h * 0.13, y + h * 0.74);
      else { var sl = r() < 0.5 ? -1 : 1; seg(x + sl * h * 0.05, y + h * 0.45, x + sl * h * 0.08, y); }
    }
    // a scene, in model units from the frame's centre, into P
    var W = CAMS.hw * 0.94, H = CAMS.hh * 0.92;
    function scene(cam) {
      var vx = [-0.03, 0.02, 0, 0.05, 0.06, 0][cam], vy = 0.03, bw = cam === 2 ? 0.05 : 0.15, bh = cam === 2 ? 0.035 : 0.085, v = r();
      if (v < 0.36) {
        // the room: its back wall and the four edges running to it
        var e = (r() * 8) | 0, cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        if (e < 4) seg(cs[e][0] * W, cs[e][1] * H, vx + cs[e][0] * bw, vy + cs[e][1] * bh);
        else { var c0 = cs[e - 4], c1 = cs[(e - 3) % 4]; seg(vx + c0[0] * bw, vy + c0[1] * bh, vx + c1[0] * bw, vy + c1[1] * bh); }
        return;
      }
      if (cam === 0) { person(r() < 0.5 ? -0.17 : 0.13, -0.16, 0.24); return; }
      if (cam === 1) {
        // racks down both sides
        var sd = r() < 0.5 ? -1 : 1, d = r() < 0.5 ? 0.25 : 0.55, rx = sd * W + (vx + sd * bw - sd * W) * d, y0 = -H + (vy - bh + H) * d, y1 = H + (vy + bh - H) * d;
        if (r() < 0.6) seg(rx, y0, rx, y1 * 0.8); else { var ry = y0 + r() * (y1 * 0.8 - y0); seg(rx, ry, rx - sd * 0.05 * (1 - d), ry); }
        return;
      }
      if (cam === 2) { person(0.025, -0.05, 0.12); return; }
      if (cam === 3) { if (r() < 0.55) { var pv = r(); if (pv < 0.5) seg(-0.26, -0.12, 0.1, -0.12); else if (pv < 0.85) seg(-0.32, -0.19, 0.16, -0.19); else seg(-0.29 + (r() < 0.5 ? 0 : 0.42), -0.12, -0.32 + (r() < 0.5 ? 0 : 0.48), -0.19); } else person(0.22, -0.17, 0.24); return; }
      if (cam === 4) {
        // a car, side on, and the barrier it waits at
        var cv = r();
        if (cv < 0.45) { var bx = -0.3 + r() * 0.42; P[0] = bx; P[1] = r() < 0.5 ? -0.13 : -0.05; }
        else if (cv < 0.6) { var w3 = r(); if (w3 < 0.33) seg(-0.22, -0.05, -0.14, 0.01); else if (w3 < 0.7) seg(-0.14, 0.01, 0.0, 0.01); else seg(0.0, 0.01, 0.07, -0.05); }
        else if (cv < 0.85) ring(r() < 0.5 ? -0.2 : 0.03, -0.14, 0.035, 0.035);
        else if (cv < 0.94) seg(0.16, -0.02, 0.33, -0.02);
        else seg(0.16, -0.17, 0.16, -0.02);
        return;
      }
      // the laundry: three machines on the back wall
      var mn = (r() * 3) | 0, mx = -0.2 + mn * 0.2;
      if (r() < 0.6) ring(mx, -0.07, 0.045, 0.045); else { var e2 = r() * 4, q = e2 % 1; P[0] = mx - 0.07 + (e2 < 1 ? q * 0.14 : e2 < 2 ? 0.14 : e2 < 3 ? 0.14 - q * 0.14 : 0); P[1] = -0.17 + (e2 < 1 ? 0 : e2 < 2 ? q * 0.18 : e2 < 3 ? 0.18 : 0.18 - q * 0.18); }
    }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.3, core = true;
      var cam = (r() * 6) | 0, fx = CAMS.x[cam % 2], fy = CAMS.y[(cam / 2) | 0];
      bb = cam / 8; o = cam * 0.1 + r() * 0.25;
      if (u < 0.22) { onRoundRect(r, P, fx, fy, CAMS.hw, CAMS.hh, 0.025); x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 1; }
      else if (u < 0.86) { scene(cam); x = fx + P[0] + gauss(r) * 0.0018; y = fy + P[1] + gauss(r) * 0.0018; k = 2; }
      else if (u < 0.89) { var ra = r() * TAU, rr = Math.sqrt(r()) * 0.011; x = fx - CAMS.hw + 0.04 + Math.cos(ra) * rr; y = fy + CAMS.hh - 0.04 + Math.sin(ra) * rr; k = 3; }
      else if (u < 0.94) { x = fx - CAMS.hw + 0.065 + r() * 0.12; y = fy + CAMS.hh - 0.04 + gauss(r) * 0.003; k = 4; }
      else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 0.8; z = -0.08 + gauss(r) * 0.04; k = 5; core = false; bb = 0; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.86, 0.75];
    return b.done();
  };

  // HotelOps: where it is going, three hotels and a hospital on one street. Built at its final size
  // (SITES gives the buildings). Kinds: 1 a building's outline, 2 its windows (a: which, at random),
  // 3 the hospital's cross, 4 the ground, all with b: the building / 8; 5 dust.
  var SITES = [{ x: -0.74, w: 0.15, h: 0.95 }, { x: -0.3, w: 0.15, h: 1.2 }, { x: 0.12, w: 0.14, h: 0.82 }, { x: 0.66, w: 0.27, h: 0.62 }];
  G.sitesLayout = SITES;
  G.sites = function (N) {
    var b = new Builder(N, 241), r = b.r, P = [0, 0], G0 = -0.6;
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = 0, core = true;
      var s = (r() * 4) | 0, S = SITES[s], cy = G0 + S.h / 2;
      bb = s / 8; o = s * 0.12 + r() * 0.3;
      if (u < 0.3) { onRoundRect(r, P, S.x, cy, S.w, S.h / 2, 0.012); x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 1; o = s * 0.12 + (y - G0) / 1.3 * 0.5; }
      else if (u < 0.8) {
        // windows: a grid, three or four across, a floor every 0.1 (the hospital's door and cross are clear of it)
        var cols = s === 3 ? 6 : 3, rows = Math.floor((S.h - 0.14) / 0.1), wi = (r() * cols) | 0, wr = (r() * rows) | 0;
        if (s === 3 && wr >= rows - 2 && wi > 1 && wi < 4) wr = rows - 3;
        if (s === 3 && wr === 0 && wi > 1 && wi < 4) wr = 1;
        x = S.x - S.w + (wi + 0.5) * (2 * S.w / cols) + (r() - 0.5) * (2 * S.w / cols) * 0.5;
        y = G0 + 0.08 + wr * 0.1 + (r() - 0.5) * 0.045; k = 2; a = ((wi * 7 + wr * 13 + s * 31) % 97) / 97;
      } else if (u < 0.86) {
        if (s === 3) { var cv = r() < 0.5, ct = (r() * 2 - 1) * 0.07, cw = gauss(r) * 0.012; x = S.x + (cv ? cw : ct); y = G0 + S.h - 0.13 + (cv ? ct : cw); k = 3; }
        else { x = S.x + (r() * 2 - 1) * S.w * 0.6; y = G0 + S.h + 0.03 + r() * 0.012; k = 1; }
      } else if (u < 0.94) { x = -1 + r() * 2; y = G0 - 0.01 + gauss(r) * 0.003; k = 4; o = r() * 0.3; }
      else { x = (r() * 2 - 1) * 1.0; y = -0.6 + r() * 1.4; z = -0.08 + gauss(r) * 0.04; k = 5; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [1.0, 0.65];
    return b.done();
  };

  /* ---------- logistics: the AI logistics platform's explainer (stories/logistics.js) ---------- */

  // Logistics: the nine sources a shipment's times come from, each its own kind of window, three by
  // three: a carrier's API (lines between braces), a carrier's web page (a header and a table) or a
  // tracking service (rings and lines). Two of them are guarded (a shield over the window). Built at
  // its final size (DOORS gives the windows). Kinds: 1 a window's frame, 2 what it shows (a: how far
  // down the window, 0-1), 3 its top bar, 4 its guard, all with b: the window / 16 and c: when it
  // opens / 16; 5 dust.
  // The windows, row by row: API, web page, API; API, API, web page; web page, tracking, tracking.
  var DOORS = { x: [-0.6, 0, 0.6], y: [0.52, 0, -0.52], hw: 0.25, hh: 0.17, type: [0, 1, 0, 0, 0, 1, 1, 2, 2], guard: [2, 5], order: [4, 0, 8, 2, 6, 1, 7, 3, 5] };
  G.doorsLayout = DOORS;
  G.doors = function (N) {
    var b = new Builder(N, 541), r = b.r, P = [0, 0], HW = DOORS.hw, HH = DOORS.hh, rank = [];
    DOORS.order.forEach(function (w, i) { rank[w] = i; });
    for (var i = 0; i < N; i++) {
      var u = r(), w = (r() * 9) | 0, cx = DOORS.x[w % 3], cy = DOORS.y[(w / 3) | 0], ty = DOORS.type[w];
      var x = 0, y = 0, z = 0, k = 0, a = r(), o = rank[w] / 9 * 0.7 + r() * 0.2, core = true;
      var top = cy + HH - 0.07, bot = cy - HH + 0.035;
      if (u < 0.27) {
        onRoundRect(r, P, cx, cy, HW, HH, 0.022); x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; k = 1;
      } else if (u < 0.35) {
        // the top bar: a line under it and three dots
        if (r() < 0.6) { x = cx - HW + r() * 2 * HW; y = cy + HH - 0.052 + gauss(r) * 0.0015; }
        else { var dn = (r() * 3) | 0, da = r() * TAU, dr = Math.sqrt(r()) * 0.008; x = cx - HW + 0.03 + dn * 0.026 + Math.cos(da) * dr; y = cy + HH - 0.027 + Math.sin(da) * dr; }
        k = 3;
      } else if (u < 0.88) {
        var v = r();
        if (ty === 0) {
          // an API's answer: a brace on each side, and four indented lines between them
          if (v < 0.26) {
            var sd = r() < 0.5 ? -1 : 1, q = r(), bx = cx + sd * (HW - 0.05), hy = (top - bot) / 2, my = (top + bot) / 2;
            x = bx + sd * (0.012 - 0.026 * Math.pow(Math.abs(q * 2 - 1), 3)) - sd * 0.022 * Math.exp(-Math.pow((q - 0.5) * 9, 2)); y = my + (q * 2 - 1) * hy;
          } else {
            var ln = (r() * 4) | 0, len = [0.2, 0.28, 0.16, 0.24][(ln + w) % 4], ind = ln === 0 || ln === 3 ? 0 : 0.04;
            x = cx - HW + 0.1 + ind + r() * len; y = top - 0.02 - ln * ((top - bot - 0.04) / 3) + gauss(r) * 0.002;
          }
        } else if (ty === 1) {
          // a web page: a heading, then a table of three rows and three columns
          if (v < 0.2) { x = cx - HW + 0.04 + r() * 0.24; y = top - 0.012 + gauss(r) * 0.004; }
          else {
            var row = (r() * 3) | 0, col = (r() * 3) | 0, cw = (2 * HW - 0.08) / 3;
            x = cx - HW + 0.04 + col * cw + r() * (cw - 0.035) * (0.55 + 0.45 * (((w + row * 2 + col) % 3) / 2));
            y = top - 0.07 - row * ((top - bot - 0.085) / 2) + gauss(r) * 0.002;
          }
        } else {
          // a tracking service: a signal (three rings round a dot) and two lines beside it
          if (v < 0.6) {
            var rg = (r() * 4) | 0, an = r() * TAU, rd = rg === 0 ? Math.sqrt(r()) * 0.012 : rg * 0.03;
            x = cx - HW + 0.13 + Math.cos(an) * rd; y = (top + bot) / 2 + Math.sin(an) * rd;
          } else { var l2 = r() < 0.5 ? 0 : 1; x = cx + 0.02 + r() * (l2 ? 0.12 : 0.18); y = (top + bot) / 2 + (l2 ? -0.03 : 0.03) + gauss(r) * 0.002; }
        }
        x += gauss(r) * 0.0012; k = 2; a = Math.min(1, Math.max(0, (top - y) / (top - bot)));
      } else if (u < 0.93) {
        // the guard: a shield over the middle of the window, a little in front (only two windows have one)
        w = DOORS.guard[(r() * DOORS.guard.length) | 0]; cx = DOORS.x[w % 3]; cy = DOORS.y[(w / 3) | 0];
        var g = r(), gy = cy - 0.015, gw = 0.072, gh = 0.092, e = r();
        if (g < 0.72) {
          // its outline: flat on top, the sides run down into a point
          if (e < 0.3) { x = cx + (r() * 2 - 1) * gw; y = gy + gh; }
          else { var sg = r() < 0.5 ? -1 : 1, t2 = r(); x = cx + sg * gw * (t2 < 0.45 ? 1 : 1 - Math.pow((t2 - 0.45) / 0.55, 1.6)); y = gy + gh - t2 * 2 * gh; }
        } else { var t3 = r(); if (t3 < 0.4) { x = cx - 0.032 + t3 / 0.4 * 0.024; y = gy + 0.004 - t3 / 0.4 * 0.03; } else { x = cx - 0.008 + (t3 - 0.4) / 0.6 * 0.045; y = gy - 0.026 + (t3 - 0.4) / 0.6 * 0.062; } }
        x += gauss(r) * 0.0016; y += gauss(r) * 0.0016; z = 0.03; k = 4; core = false; o = 0.9;
      } else {
        x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 0.8; z = -0.08 + gauss(r) * 0.04; k = 5; core = false; w = 0; o = r() * 0.3;
      }
      b.put(x, y, z, o, k, a, w / 16, rank[w] / 16, core);
    }
    b.box = [0.86, 0.7];
    return b.done();
  };

  // Logistics: two clocks side by side, the port's own and UTC (the shader turns their hands).
  // Built at its final size (CLOCKS gives the centres and the radius). Kinds: 0 a ring (a: round
  // it), 1 a minute hand, 2 an hour hand (both built pointing to 12; a: along the hand), 3 the
  // twelve hour marks (a: which / 12), 4 a hub and a faint face, 5 the link from the first clock
  // to the second (a: along it), all with c: the clock / 8; 6 dust.
  var CLOCKS = { x: [-0.5, 0.5], y: 0, r: 0.4 };
  G.clocksLayout = CLOCKS;
  G.clocks = function (N) {
    var b = new Builder(N, 551), r = b.r, R = CLOCKS.r;
    for (var i = 0; i < N; i++) {
      var u = r(), w = r() < 0.5 ? 0 : 1, cx = CLOCKS.x[w], cy = CLOCKS.y, x = 0, y = 0, z = 0, k = 0, a = r(), bb = r(), o = w * 0.3 + r() * 0.3, core = true;
      if (u < 0.34) {
        var ang = r() * TAU, rr = R + gauss(r) * 0.004 + (r() < 0.2 ? r() * 0.02 : 0);
        x = cx + Math.sin(ang) * rr; y = cy + Math.cos(ang) * rr; z = gauss(r) * 0.008; k = 0; a = ang / TAU;
      } else if (u < 0.5) {
        var tk = (r() * 12) | 0, big = tk % 3 === 0, a2 = tk / 12 * TAU, dd = R * (0.9 - r() * (big ? 0.16 : 0.08)), wd = (r() - 0.5) * (big ? 0.014 : 0.008);
        x = cx + Math.sin(a2) * dd + Math.cos(a2) * wd; y = cy + Math.cos(a2) * dd - Math.sin(a2) * wd; k = 3; a = tk / 12; bb = big ? 1 : 0.4;
      } else if (u < 0.66) {
        var s = r(); x = cx + gauss(r) * 0.0045 * (1.2 - s); y = cy - R * 0.1 + s * R * 0.88; z = 0.02; k = 1; a = s;
      } else if (u < 0.8) {
        var s2 = r(); x = cx + gauss(r) * 0.0075 * (1.2 - s2); y = cy - R * 0.08 + s2 * R * 0.58; z = 0.035; k = 2; a = s2;
      } else if (u < 0.86) {
        var a3 = r() * TAU, d3 = r() < 0.4 ? Math.sqrt(r()) * 0.022 : Math.sqrt(r()) * R * 0.86;
        x = cx + Math.sin(a3) * d3; y = cy + Math.cos(a3) * d3; z = d3 < 0.03 ? 0.05 : -0.02; k = 4; a = d3 < 0.03 ? 1 : 0;
      } else if (u < 0.93) {
        // the link: an arc over the two clocks, from the first to the second, with an arrowhead
        var t = r(), ax0 = CLOCKS.x[0] + 0.12, ax1 = CLOCKS.x[1] - 0.12, top = cy + R + 0.2;
        if (t < 0.86) { var q = t / 0.86; x = ax0 + (ax1 - ax0) * q; y = cy + R + 0.06 + (top - cy - R - 0.06) * Math.sin(Math.PI * q); a = q; }
        else { var hd = (t - 0.86) / 0.14, up = r() < 0.5 ? 1 : -1; x = ax1 - hd * 0.05 * (up > 0 ? 0.25 : 1.1); y = cy + R + 0.06 + hd * 0.055 * (up > 0 ? 1.15 : 0.35); a = 1; }
        x += gauss(r) * 0.002; y += gauss(r) * 0.002; k = 5; w = 0; core = false; o = 0.7 + a * 0.2;
      } else {
        x = (r() * 2 - 1) * 1.0; y = (r() * 2 - 1) * 0.7; z = -0.08 + gauss(r) * 0.04; k = 6; core = false; o = r() * 0.3;
      }
      b.put(x, y, z, o, k, a, bb, w / 8, core);
    }
    b.box = [0.92, 0.62];
    return b.done();
  };

  // Logistics: one sailing, seen from the side: three ports on the water (loading, a stop on the way,
  // discharge), each a crane over the berth and a ring above it, and a ship that the shader moves
  // from one to the next. Built at its final size, the ship at the first port (SAIL gives the ports,
  // the waterline, and how far above it the rings are). Kinds: 1 the sea (a: across; b: how deep /
  // 8), 2 a port (b: which / 8; c: 0 its quay and crane, 1 its ring), 3 the route (a: along it,
  // 0-1), 4 the ship, 5 its boxes (c: which / 16; a: 1 on the one the story follows), 6 dust.
  var SAIL = { x: [-0.66, 0, 0.66], y: -0.16, ring: 0.4 };
  G.sailLayout = SAIL;
  G.sail = function (N) {
    var b = new Builder(N, 561), r = b.r, WY = SAIL.y, P = [0, 0];
    function seg(x0, y0, x1, y1) { var t = r(); P[0] = x0 + (x1 - x0) * t; P[1] = y0 + (y1 - y0) * t; }
    function box(x0, y0, w, h) { var e = r() * 4, q = e % 1; P[0] = x0 + (e < 1 ? q * w : e < 2 ? w : e < 3 ? w - q * w : 0); P[1] = y0 + (e < 1 ? 0 : e < 2 ? q * h : e < 3 ? h : h - q * h); }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = 0, o = r() * 0.3, core = true;
      if (u < 0.28) {
        // the sea: six lines of waves under the waterline
        var wl = (r() * 6) | 0; x = (r() * 2 - 1) * 1.0; y = WY - 0.04 - wl * 0.048 + gauss(r) * 0.002; z = wl * 0.03; k = 1; a = (x + 1) / 2; bb = wl / 8; o = r() * 0.25;
      } else if (u < 0.48) {
        var p = (r() * 3) | 0, px = SAIL.x[p], v = r(); bb = p / 8; o = 0.1 + p * 0.2 + r() * 0.15;
        if (v < 0.18) {
          // the ring over the port
          var an = r() * TAU, rd = 0.05 + gauss(r) * 0.003; x = px + Math.cos(an) * rd; y = WY + SAIL.ring + Math.sin(an) * rd; k = 2; c = 1 / 8; a = an / TAU;
        } else {
          // the quay beyond the ship's bow, and a crane on it: a leg, a boom over the berth, a cable
          var e = r();
          if (e < 0.16) seg(px + 0.25, WY - 0.012, px + 0.33, WY - 0.012);
          else if (e < 0.46) seg(px + 0.31, WY - 0.012, px + 0.31, WY + 0.33);
          else if (e < 0.5) seg(px + 0.27, WY - 0.012, px + 0.31, WY + 0.1);
          else if (e < 0.9) seg(px - 0.2, WY + 0.3, px + 0.33, WY + 0.3);
          else seg(px, WY + 0.3, px, WY + 0.235);
          x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; z = -0.03; k = 2; c = 0;
        }
      } else if (u < 0.56) {
        // the route: a dotted line along the water, from the first port to the last
        var t = r(), dot = Math.round(t * 40) / 40; x = SAIL.x[0] + (SAIL.x[2] - SAIL.x[0]) * dot + gauss(r) * 0.004; y = WY - 0.014 + gauss(r) * 0.002; z = 0.05; k = 3; a = dot; o = 0.2 + dot * 0.4;
      } else if (u < 0.71) {
        // the ship, bow to the right: the hull, the bridge at the stern, a funnel
        var h = r();
        if (h < 0.3) seg(-0.26, WY + 0.075, 0.29, WY + 0.075);
        else if (h < 0.5) seg(-0.22, WY - 0.006, 0.2, WY - 0.006);
        else if (h < 0.57) seg(-0.26, WY + 0.075, -0.22, WY - 0.006);
        else if (h < 0.66) seg(0.29, WY + 0.075, 0.2, WY - 0.006);
        else if (h < 0.74) { P[0] = -0.2 + r() * 0.4; P[1] = WY + 0.03 + gauss(r) * 0.002; }
        else if (h < 0.94) box(-0.235, WY + 0.075, 0.075, 0.13);
        else seg(-0.185, WY + 0.205, -0.185, WY + 0.255);
        x = SAIL.x[0] + P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; z = 0.02; k = 4; o = 0.3 + r() * 0.2;
      } else if (u < 0.82) {
        // its boxes: two rows of four on deck
        var bi = (r() * 8) | 0, bx0 = -0.125 + (bi % 4) * 0.097, by0 = WY + 0.086 + ((bi / 4) | 0) * 0.058, bw = 0.085, bh = 0.046;
        if (r() < 0.62) box(bx0, by0, bw, bh);
        else { P[0] = bx0 + r() * bw; P[1] = by0 + r() * bh; }
        x = SAIL.x[0] + P[0] + gauss(r) * 0.001; y = P[1] + gauss(r) * 0.001; z = 0.02; k = 5; c = bi / 16; a = bi === 5 ? 1 : 0; o = 0.4 + bi * 0.04;
      } else {
        x = (r() * 2 - 1) * 1.0; y = (r() * 2 - 1) * 0.5; z = -0.08 + gauss(r) * 0.04; k = 6; core = false;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [1.0, 0.5];
    return b.done();
  };

  /* ---------- AI assistant (Sompo): the people who ask, the chat, the data it protects ---------- */
  // AI assistant: the people in customer support, each with a question in a speech bubble over their
  // shoulder. Built at its final size (ASKERS gives the grid: six across, five down, every other row
  // moved half a place; askersAt: where a person is). Kinds: 1 a person's head, 2 their shoulders,
  // 3 the bubble, 4 the question mark in it, 6 the tick that takes its place once it is answered
  // (all with b: the person / 64), 5 dust.
  var ASKERS = { cols: 6, rows: 5, dx: 0.31, dy: 0.37 };
  function askersAt(id) {
    var row = (id / ASKERS.cols) | 0, col = id % ASKERS.cols;
    return [(col - 2.5 + (row % 2 ? 0.25 : -0.25)) * ASKERS.dx - 0.02, (2 - row) * ASKERS.dy];
  }
  G.askersAt = askersAt;
  G.askers = function (N) {
    var b = new Builder(N, 251), r = b.r, P = [0, 0];
    function seg(x0, y0, x1, y1) { var t = r(); P[0] = x0 + (x1 - x0) * t; P[1] = y0 + (y1 - y0) * t; }
    for (var i = 0; i < N; i++) {
      var u = r(), id = (r() * 30) | 0, C = askersAt(id), hx = C[0] - 0.055, hy = C[1] - 0.045, bx = C[0] + 0.06, by = C[1] + 0.085;
      var x = 0, y = 0, z = 0, k = 0, a = r(), o = 0.1 + (id % 6) * 0.05 + ((id / 6) | 0) * 0.08 + r() * 0.2, core = true, q;
      if (u < 0.13) { q = r() * TAU; x = hx + Math.cos(q) * 0.036; y = hy + Math.sin(q) * 0.036; k = 1; }
      else if (u < 0.28) { q = 0.1 + r() * (Math.PI - 0.2); x = hx + Math.cos(q) * 0.078; y = hy - 0.12 + Math.sin(q) * 0.066; k = 2; }
      else if (u < 0.55) {
        // the bubble, and its tail towards the head
        var v = r();
        if (v < 0.86) onRoundRect(r, P, bx, by, 0.084, 0.06, 0.034);
        else if (v < 0.93) seg(bx - 0.058, by - 0.06, bx - 0.075, by - 0.095);
        else seg(bx - 0.075, by - 0.095, bx - 0.026, by - 0.06);
        x = P[0]; y = P[1]; k = 3; z = 0.01;
      } else if (u < 0.74) {
        // the question mark: its hook, its stem and its dot
        var w = r();
        if (w < 0.62) { q = 2.85 - r() * 4.1; x = bx + Math.cos(q) * 0.021; y = by + 0.017 + Math.sin(q) * 0.021; }
        else if (w < 0.8) { seg(bx + 0.0066, by - 0.003, bx, by - 0.017); x = P[0]; y = P[1]; }
        else { q = r() * TAU; var rr = Math.sqrt(r()) * 0.007; x = bx + Math.cos(q) * rr; y = by - 0.034 + Math.sin(q) * rr; }
        k = 4; z = 0.02;
      } else if (u < 0.93) {
        // the tick
        if (r() < 0.36) seg(bx - 0.032, by + 0.002, bx - 0.01, by - 0.024); else seg(bx - 0.01, by - 0.024, bx + 0.036, by + 0.028);
        x = P[0]; y = P[1]; k = 6; z = 0.02;
      } else { x = (r() * 2 - 1) * 1.0; y = (r() * 2 - 1) * 0.92; z = -0.08 + gauss(r) * 0.04; k = 5; core = false; id = 0; o = r() * 0.3; }
      if (k !== 5) { x += gauss(r) * 0.0016; y += gauss(r) * 0.0016; }
      b.put(x, y, z, o, k, a, id / 64, r(), core);
    }
    b.box = [1.0, 0.93];
    return b.done();
  };

  // AI assistant: the chat. A window with the assistant's name bar, a question (from the right), the
  // assistant's answer (it types, then writes it line by line), a second question and its answer, and
  // the box to type in. Built at its final size (CHAT gives the messages). Kinds: 1 the window and its
  // bars, 2 the assistant's picture, 3 its name, 4 a message's bubble, 5 its lines (a: how far into
  // the message, 0 its first letter to 1 its last), 6 the three dots while the assistant types (a: the
  // dot / 3), all three with b: the message / 8; 7 the box to type in, 8 dust.
  var CHAT = { hw: 0.78, hh: 0.97, msgs: [
    { x: 0.24, y: 0.47, hw: 0.44, hh: 0.095, me: 1, lines: [0.92, 0.55] },
    { x: -0.16, y: 0.13, hw: 0.52, hh: 0.17, me: 0, lines: [0.94, 0.82, 0.9, 0.5] },
    { x: 0.3, y: -0.24, hw: 0.38, hh: 0.07, me: 1, lines: [0.85] },
    { x: -0.22, y: -0.52, hw: 0.46, hh: 0.135, me: 0, lines: [0.9, 0.84, 0.55] }
  ] };
  G.chatLayout = CHAT;
  G.chat = function (N) {
    var b = new Builder(N, 261), r = b.r, P = [0, 0], M = CHAT.msgs;
    // (a message's share of the points: of its bubble by how far round it is, of its lines by their length)
    var per = M.map(function (m) { return m.hw + m.hh; }), perSum = per.reduce(function (s, v) { return s + v; }, 0);
    var len = M.map(function (m) { return m.lines.reduce(function (s, v) { return s + v; }, 0) * (2 * m.hw - 0.14); }), lenSum = len.reduce(function (s, v) { return s + v; }, 0);
    function pick(W, sum) { var u = r() * sum; for (var j = 0; j < W.length; j++) { u -= W[j]; if (u <= 0) return j; } return W.length - 1; }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, o = r() * 0.3, core = true, q, m, mi;
      if (u < 0.1) {
        if (r() < 0.8) { onRoundRect(r, P, 0, 0, CHAT.hw, CHAT.hh, 0.08); x = P[0]; y = P[1]; } else { x = (r() * 2 - 1) * CHAT.hw; y = 0.72; }
        k = 1; a = (Math.atan2(y, x) / TAU + 1) % 1; o = r() * 0.25;
      } else if (u < 0.135) {
        q = r() * TAU; var rr = r() < 0.6 ? 0.065 : Math.sqrt(r()) * 0.04; x = -0.6 + Math.cos(q) * rr; y = 0.845 + Math.sin(q) * rr; k = 2; o = 0.2;
      } else if (u < 0.165) {
        if (r() < 0.65) { x = -0.47 + r() * 0.36; y = 0.87; } else { x = -0.47 + r() * 0.17; y = 0.81; }
        y += gauss(r) * 0.004; k = 3; o = 0.25;
      } else if (u < 0.41) {
        mi = pick(per, perSum); m = M[mi]; onRoundRect(r, P, m.x, m.y, m.hw, m.hh, Math.min(0.06, m.hh * 0.7));
        x = P[0]; y = P[1]; k = 4; bb = mi / 8; o = 0.3 + mi * 0.15 + r() * 0.1; z = 0.01;
      } else if (u < 0.8) {
        mi = pick(len, lenSum); m = M[mi];
        var n = m.lines.length, ws = m.lines.reduce(function (s, v) { return s + v; }, 0), uu = r() * ws, ln = 0;
        while (ln < n - 1 && uu > m.lines[ln]) { uu -= m.lines[ln]; ln++; }
        var gap = n > 1 ? (2 * m.hh - 0.12) / (n - 1) : 0, t = Math.min(1, uu / m.lines[ln]);
        x = m.x - m.hw + 0.07 + t * m.lines[ln] * (2 * m.hw - 0.14); y = (n > 1 ? m.y + m.hh - 0.06 - ln * gap : m.y) + gauss(r) * 0.0055;
        k = 5; bb = mi / 8; a = (ln + t) / n; o = 0.35 + mi * 0.15 + r() * 0.1; z = 0.02;
      } else if (u < 0.84) {
        mi = r() < 0.5 ? 1 : 3; m = M[mi];
        var di = (r() * 3) | 0; q = r() * TAU; var dr = Math.sqrt(r()) * 0.019;
        x = m.x - m.hw + 0.1 + di * 0.07 + Math.cos(q) * dr; y = m.y + m.hh - 0.075 + Math.sin(q) * dr; k = 6; bb = mi / 8; a = di / 3; z = 0.02;
      } else if (u < 0.92) {
        if (r() < 0.8) { onRoundRect(r, P, -0.1, -0.83, 0.56, 0.062, 0.06); x = P[0]; y = P[1]; }
        else { q = r() * TAU; var sr = r() < 0.6 ? 0.062 : Math.sqrt(r()) * 0.035; x = 0.6 + Math.cos(q) * sr; y = -0.83 + Math.sin(q) * sr; a = 1; }
        k = 7; o = r() * 0.25;
      } else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.0; z = -0.08 + gauss(r) * 0.04; k = 8; core = false; }
      if (k !== 8) { x += gauss(r) * 0.0016; y += gauss(r) * 0.0016; }
      b.put(x, y, z, o, k, a, bb, r(), core);
    }
    b.box = [0.8, 0.98];
    return b.done();
  };

  // AI assistant: the data it had to protect. A person's record (their picture and the lines of what
  // is known about them) inside a shield, with a lock under it. Built at its final size. Kinds: 1 the
  // shield (a: how far round it, from its top), 2 the record's edge, 3 the person's picture, 4 the
  // record's lines (b: the line / 8, a: along it), 6 the lock, 7 a second, fainter shield inside the
  // first, 5 dust.
  var GUARD = { card: [0, 0.26, 0.42, 0.27], lock: [0, -0.4], lines: [[-0.06, 0.4, 0.36], [-0.06, 0.31, 0.22], [-0.33, 0.16, 0.66], [-0.33, 0.07, 0.52]] };
  G.guardLayout = GUARD;
  G.guard = function (N) {
    var b = new Builder(N, 271), r = b.r, P = [0, 0];
    // the shield's edge, t from 0 at its top, down its right side to its point (0.5) and up its left
    function shield(t) {
      var s = t < 0.5 ? 1 : -1, v = (t < 0.5 ? t : 1 - t) * 2, w, q;
      if (v < 0.3) { w = v / 0.3; q = 1 - w; P[0] = 2 * q * w * 0.4 + w * w * 0.72; P[1] = q * q * 0.95 + 2 * q * w * 0.73 + w * w * 0.7; }
      else if (v < 0.52) { w = (v - 0.3) / 0.22; P[0] = 0.72; P[1] = 0.7 - w * 0.62; }
      else { w = (v - 0.52) / 0.48; q = 1 - w; P[0] = q * q * 0.72 + 2 * q * w * 0.7; P[1] = q * q * 0.08 + 2 * q * w * -0.6 + w * w * -0.95; }
      P[0] *= s;
    }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, o = r() * 0.3, core = true, q, t;
      if (u < 0.3) { t = r(); shield(t); x = P[0]; y = P[1]; k = 1; a = t; o = 0.4 + Math.abs(t - 0.5) * -0.6 + 0.3; }
      else if (u < 0.4) { t = r(); shield(t); x = P[0] * 0.9; y = P[1] * 0.9 + 0.005; k = 7; a = t; z = -0.02; o = 0.5; }
      else if (u < 0.54) { onRoundRect(r, P, GUARD.card[0], GUARD.card[1], GUARD.card[2], GUARD.card[3], 0.05); x = P[0]; y = P[1]; k = 2; o = 0.1 + r() * 0.2; z = 0.02; }
      else if (u < 0.63) {
        // the person's picture: a head and shoulders
        if (r() < 0.45) { q = r() * TAU; x = -0.24 + Math.cos(q) * 0.055; y = 0.385 + Math.sin(q) * 0.055; }
        else { q = 0.1 + r() * (Math.PI - 0.2); x = -0.24 + Math.cos(q) * 0.105; y = 0.27 + Math.sin(q) * 0.075; }
        k = 3; o = 0.15 + r() * 0.2; z = 0.03;
      } else if (u < 0.82) {
        var li = (r() * 4) | 0, L = GUARD.lines[li]; t = r();
        x = L[0] + t * L[2]; y = L[1] + gauss(r) * 0.006; k = 4; bb = li / 8; a = t; o = 0.2 + li * 0.05 + r() * 0.15; z = 0.03;
      } else if (u < 0.93) {
        // the lock: its body, its shackle and its keyhole
        var v = r(), lx = GUARD.lock[0], ly = GUARD.lock[1];
        if (v < 0.5) { onRoundRect(r, P, lx, ly, 0.13, 0.1, 0.03); x = P[0]; y = P[1]; }
        else if (v < 0.82) { q = r() * Math.PI; x = lx + Math.cos(q) * 0.082; y = ly + 0.1 + Math.sin(q) * 0.1; }
        else if (v < 0.92) { q = r() * TAU; var kr = Math.sqrt(r()) * 0.026; x = lx + Math.cos(q) * kr; y = ly + 0.015 + Math.sin(q) * kr; }
        else { x = lx + gauss(r) * 0.004; y = ly - 0.01 - r() * 0.045; }
        k = 6; o = 0.6 + r() * 0.2; z = 0.04;
      } else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.0; z = -0.08 + gauss(r) * 0.04; k = 5; core = false; }
      if (k !== 5) { x += gauss(r) * 0.0018; y += gauss(r) * 0.0018; }
      b.put(x, y, z, o, k, a, bb, r(), core);
    }
    b.box = [0.76, 0.97];
    return b.done();
  };
  /* ---------- AI assistant (Sompo): end ---------- */

  /* ---------- turkic-git (stories/turkic.js): begin ---------- */

  // turkic-git: where everything in its history graph is. Time runs upwards, on a scale that gives
  // the crowded later centuries more room: when(year) goes from 0 (c. 200 BCE) to 1 (today), and a
  // point is at x = X(lane), y = Y(year). The branches, their commits and their merges are the
  // repository's own (github.com/berkayozdemr/turkic), read from its history: 28 branches and 90
  // dated commits, 86 of them in the lanes and 4 in the crown (the turkic-states branch).
  // A branch: id (its language group * 8 + its number in it; engine.js, fx 84, reads groups and a
  // few branches by id), ref, lane, from: [lane, year] where it leaves its parent, land: the year
  // its line reaches its own lane, c: its commits' years, end: where its line stops (2026: today),
  // dash: drawn dashed up to its first commit (earlier origins debated).
  // A merge: n, into: [lane, year], from: [lane, the year its link leaves that lane], src: the
  // branch its second parent is on.
  var GIT = (function () {
    var TK = [[-200, 0], [500, 0.12], [1000, 0.34], [1300, 0.46], [1600, 0.66], [1900, 0.8], [2026, 1]];
    function when(yr) {
      for (var i = 1; i < TK.length; i++) if (yr <= TK[i][0]) return TK[i - 1][1] + (yr - TK[i - 1][0]) / (TK[i][0] - TK[i - 1][0]) * (TK[i][1] - TK[i - 1][1]);
      return 1;
    }
    // (and back: the year a point of the scale stands for)
    function year(w) {
      for (var i = 1; i < TK.length; i++) if (w <= TK[i][1]) return TK[i - 1][0] + (w - TK[i - 1][1]) / (TK[i][1] - TK[i - 1][1]) * (TK[i][0] - TK[i - 1][0]);
      return 2026;
    }
    function B(id, ref, lane, from, land, c, end, dash) { return { id: id, ref: ref, lane: lane, from: from, land: land, c: c, end: end, dash: !!dash }; }
    var Y1 = -1 + 1.74;
    return {
      when: when, year: year, box: [0.9, 1.02],
      X: function (lane) { return (lane - 9) * 0.095; },
      Y: function (yr) { return -1 + when(yr) * 1.74; },
      branches: [
        B(0, 'main', 7, null, -200, [-200, 552, 603, 682, 732, 744, 840], 840),
        B(8, 'oghur/trunk', 1, [7, -200], 0, [0, 463, 632], 632),
        B(9, 'oghur/danube-bulgar', 0, [1, 632], 681, [681, 864], 864),
        B(10, 'oghur/volga-bulgar', 1, [1, 632], 632, [700, 922, 1236], 1236),
        B(11, 'oghur/chuvash', 1, [1, 1236], 1236, [1500, 1920, 1992], 2026),
        B(16, 'kipchak/trunk', 4, [7, 840], 850, [850, 1050, 1242, 1303], 1303),
        B(17, 'kipchak/tatar', 2, [4, 1303], 1400, [1400, 1420, 1438, 1552, 1920], 2026),
        B(18, 'kipchak/bashkir', 3, [4, 1303], 1420, [1557, 1919], 2026),
        B(19, 'kipchak/crimean-tatar', 4, [4, 1303], 1303, [1441, 1783, 1944], 2026),
        B(20, 'kipchak/kazakh', 5, [4, 1303], 1420, [1465, 1731, 1936, 1991], 2026),
        B(21, 'kipchak/kyrgyz', 6, [4, 1303], 1440, [1510, 1515, 1876, 1936, 1991], 2026),
        B(24, 'karluk/trunk', 10, [7, 603], 650, [650, 766, 960, 1072, 1370, 1480], 1480),
        B(25, 'karluk/uzbek', 10, [10, 1480], 1480, [1490, 1500, 1924, 1991], 2026),
        B(26, 'karluk/uyghur', 9, [10, 1370], 1400, [1400, 1450, 1514, 1921], 2026),
        B(32, 'oghuz/trunk', 12, [7, 744], 750, [750], 750),
        B(33, 'oghuz/seljuk', 12, [12, 750], 750, [1037, 1071], 1071),
        B(34, 'oghuz/turkmen', 11, [12, 750], 860, [1000, 1750, 1881, 1924, 1991], 2026),
        B(35, 'oghuz/azerbaijani', 12, [12, 1071], 1071, [1100, 1501, 1918, 1991], 2026),
        B(36, 'oghuz/turkish', 13, [12, 1071], 1077, [1077, 1299, 1453, 1923, 1928], 2026),
        B(37, 'oghuz/gagauz', 14, [12, 750], 900, [1812, 1994], 2026, true),
        B(40, 'siberian/trunk', 16, [7, 552], 600, [600], 600),
        B(41, 'siberian/yenisei-kyrgyz', 15, [16, 600], 700, [840], 840),
        B(42, 'siberian/khakas', 15, [15, 840], 840, [1703, 1991], 2026),
        B(43, 'siberian/altai', 16, [16, 600], 600, [1991], 2026),
        B(44, 'siberian/tuvan', 17, [16, 600], 700, [1921, 1944], 2026),
        B(45, 'siberian/sakha', 18, [16, 600], 760, [1300, 1632, 1922, 1992], 2026),
        B(48, 'old-uyghur', 8, [7, 840], 841, [841], 2026)
      ],
      merges: [
        { n: 1, into: [2, 1420], from: [1, 1236], src: 10 },     // Volga Bulgar heritage into the Kipchak-speaking Volga: the Kazan Tatars
        { n: 2, into: [10, 1500], from: [4, 1303], src: 16 },    // the Kipchak-speaking Shaybanid Uzbeks into Transoxiana: the Uzbeks
        { n: 3, into: [9, 1450], from: [8, 1390], src: 48 },     // Qocho Uyghur heritage into the Tarim Basin: the Uyghurs
        { n: 4, into: [6, 1515], from: [15, 1250], src: 41 }     // Yenisei Kyrgyz roots: the Kyrgyz
      ],
      // the crown, the turkic-states branch: the octopus merge of 2009 (its parents: Kazakhstan's, Kyrgyzstan's and
      // Azerbaijan's commits of 1991 and, through the Nakhchivan Agreement, Turkey's line), Uzbekistan's merge of
      // 2019, and the new name of 2021. arms: the lanes its links rise from, at 1991.
      crown: { x: 0, y: [0.86, 0.92, 0.98], arms: [5, 6, 12, 13], late: 10, at: 1991 },
      tipY: Y1
    };
  })();
  G.gitLayout = GIT;
  // turkic-git: that graph, in particles. Built at its final size (GIT.box). Kinds: 1 a branch's line
  // (a: when, 0 to 1; b: the branch / 64; c: at random), 2 a commit (the same), 8 a merge commit, a
  // ring (c: which merge / 8), 3 a merge's second parent, a dashed link (a: when; b: the branch it
  // comes from / 64; c: which merge / 8), 9 the tip of a branch that lives today, 5 the cross on the
  // archived branch (a: when), 4 the crown (a: along a link, from its lane to its node, or 1 on a node;
  // b: which / 16: 0-3 the four founders' links, 4 Uzbekistan's, 5 the stem between the nodes, 8 the
  // octopus merge, 9 the merge of 2019, 10 the commit of 2021, 11 the Nakhchivan Agreement, on
  // Turkey's link), 6 the lines of the centuries behind it all (a: when).
  G.gitgraph = function (N) {
    var b = new Builder(N, 311), r = b.r, L = GIT, P = [0, 0];
    var segs = [], nodes = [], tips = [], links = [], total = 0;
    function seg(x0, y0, x1, y1, w0, w1, id, dashTo) {
      var s = { x0: x0, y0: y0, x1: x1, y1: y1, w0: w0, w1: w1, id: id, dashTo: dashTo || 0, len: Math.max(0.02, Math.hypot(x1 - x0, y1 - y0)) };
      segs.push(s); total += s.len;
    }
    // a point of a link that leaves one lane upwards and arrives in another upwards (a straight line in one lane)
    function sCurve(s, t) {
      var ym = (s.y0 + s.y1) / 2, u = 1 - t;
      P[0] = u * u * u * s.x0 + 3 * u * u * t * s.x0 + 3 * u * t * t * s.x1 + t * t * t * s.x1;
      P[1] = u * u * u * s.y0 + 3 * u * u * t * ym + 3 * u * t * t * ym + t * t * t * s.y1;
    }
    L.branches.forEach(function (B) {
      var x = L.X(B.lane);
      if (B.from && (B.from[0] !== B.lane || B.land > B.from[1])) seg(L.X(B.from[0]), L.Y(B.from[1]), x, L.Y(B.land), L.when(B.from[1]), L.when(B.land), B.id, B.dash ? 2 : 0);
      if (B.end > B.land) seg(x, L.Y(B.land), x, L.Y(B.end), L.when(B.land), L.when(B.end), B.id, B.dash ? L.when(B.c[0]) : 0);
      B.c.forEach(function (yr, j) {
        var mg = 0;
        L.merges.forEach(function (m) { if (m.into[0] === B.lane && m.into[1] === yr) mg = m.n; });
        var nd = { x: x, y: L.Y(yr), w: L.when(yr), id: B.id, merge: mg, R: B.id === 0 && j === 0 ? 0.03 : 0.019 };
        // (a merge's ring and the root are bigger, so they get more of the points)
        for (var q = mg ? 3 : nd.R > 0.02 ? 2 : 1; q > 0; q--) nodes.push(nd);
      });
      if (B.end === 2026) tips.push({ x: x, id: B.id });
    });
    L.merges.forEach(function (m) {
      links.push({ x0: L.X(m.from[0]), y0: L.Y(m.from[1]), x1: L.X(m.into[0]), y1: L.Y(m.into[1]), w0: L.when(m.from[1]), w1: L.when(m.into[1]), src: m.src, n: m.n });
    });
    links.forEach(function (l) { l.len = Math.hypot(l.x1 - l.x0, l.y1 - l.y0); });
    var linkSum = links.reduce(function (s, l) { return s + l.len; }, 0);
    function pickSeg() { var u = r() * total; for (var i = 0; i < segs.length; i++) { u -= segs[i].len; if (u <= 0) return segs[i]; } return segs[segs.length - 1]; }
    function pickLink() { var u = r() * linkSum; for (var i = 0; i < links.length; i++) { u -= links[i].len; if (u <= 0) return links[i]; } return links[links.length - 1]; }
    function disc(x, y, R, ring) {
      var q = r() * TAU, d = ring ? R + gauss(r) * 0.0025 : Math.sqrt(r()) * R;
      P[0] = x + Math.cos(q) * d; P[1] = y + Math.sin(q) * d;
    }
    var C = L.crown, yA = L.Y(C.at);
    // a point of the crown's link from a lane (at 1991) up to its node: up first, then in to the middle
    function arm(x0, y1, t) {
      var u = 1 - t, cy = yA + (y1 - yA) * 0.62;
      P[0] = u * u * u * x0 + 3 * u * u * t * x0 + 3 * u * t * t * x0 * 0.32 + t * t * t * C.x;
      P[1] = u * u * u * yA + 3 * u * u * t * cy + 3 * u * t * t * (y1 - 0.012) + t * t * t * y1;
    }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = 0, bb = 0, c = r(), o = 0, core = true, t, s;
      if (u < 0.42) {                 // the branches' lines
        s = pickSeg(); t = r();
        if (s.x0 === s.x1) { P[0] = s.x0; P[1] = s.y0 + (s.y1 - s.y0) * t; } else sCurve(s, t);
        a = s.w0 + (s.w1 - s.w0) * t;
        // (a line whose early part is debated is dashed up to its first commit)
        if (s.dashTo && a < s.dashTo && ((P[1] + 2) * 36) % 1 > 0.5) { i--; continue; }
        x = P[0] + gauss(r) * 0.0028; y = P[1] + gauss(r) * 0.0028; z = gauss(r) * 0.004;
        k = 1; bb = s.id / 64; o = a;
      } else if (u < 0.68) {          // the commits (a merge: a ring round a small dot)
        var n = nodes[(r() * nodes.length) | 0];
        if (n.merge) { if (r() < 0.72) disc(n.x, n.y, 0.033, true); else disc(n.x, n.y, 0.012, false); k = 8; c = n.merge / 8; }
        else { disc(n.x, n.y, n.R, r() < 0.34); k = 2; }
        x = P[0]; y = P[1]; z = 0.02 + gauss(r) * 0.003; a = n.w; bb = n.id / 64; o = a;
      } else if (u < 0.75) {          // the merges' second parents: dashed links from another line
        var l = pickLink(); t = r();
        if ((t * l.len / 0.034) % 1 > 0.58) { i--; continue; }
        sCurve(l, t);
        x = P[0] + gauss(r) * 0.0024; y = P[1] + gauss(r) * 0.0024; z = 0.01;
        k = 3; a = l.w0 + (l.w1 - l.w0) * t; bb = l.src / 64; c = l.n / 8; o = a;
      } else if (u < 0.845) {         // the crown
        var v = r(), e = 0;
        if (v < 0.5) { e = (r() * 4) | 0; t = r(); arm(L.X(C.arms[e]), C.y[0], t); a = t; }
        else if (v < 0.62) { e = 4; t = r(); arm(L.X(C.late), C.y[1], t); a = t; }
        else if (v < 0.7) { e = 5; t = r(); P[0] = C.x; P[1] = C.y[0] + (C.y[2] - C.y[0]) * t; a = t; }
        else if (v < 0.84) { e = 8; if (r() < 0.6) disc(C.x, C.y[0], 0.04, true); else disc(C.x, C.y[0], 0.016, false); a = 1; }
        else if (v < 0.91) { e = 9; if (r() < 0.7) disc(C.x, C.y[1], 0.03, true); else disc(C.x, C.y[1], 0.011, false); a = 1; }
        else if (v < 0.96) { e = 10; disc(C.x, C.y[2], 0.02, r() < 0.34); a = 1; }
        else { e = 11; arm(L.X(C.arms[3]), C.y[0], 0.5); disc(P[0], P[1], 0.017, r() < 0.34); a = 0.5; }
        x = P[0] + (e < 6 ? gauss(r) * 0.0026 : 0); y = P[1] + (e < 6 ? gauss(r) * 0.0026 : 0); z = e < 6 ? 0.005 : 0.025;
        k = 4; bb = e / 16; o = 0.97 + r() * 0.03;
      } else if (u < 0.875) {         // the tips of the branches that live today
        var tp = tips[(r() * tips.length) | 0];
        disc(tp.x, L.tipY, 0.012, false);
        x = P[0]; y = P[1]; z = 0.02; k = 9; a = 1; bb = tp.id / 64; o = 1;
      } else if (u < 0.89) {          // the cross on the archived branch, over its last commit
        var ax = L.X(0), ay = L.Y(864) + 0.07, d2 = (r() * 2 - 1) * 0.03, sg = r() < 0.5 ? 1 : -1;
        x = ax + d2 + gauss(r) * 0.003; y = ay + d2 * sg + gauss(r) * 0.003; z = 0.02;
        k = 5; a = L.when(864); bb = 9 / 64; o = a;
      } else {                        // the centuries: dotted lines across
        var yr = [1, 500, 1000, 1500, 1900][(r() * 5) | 0];
        x = Math.round((r() * 2 - 1) * 30) / 30 * 0.92 + gauss(r) * 0.002; y = L.Y(yr) + gauss(r) * 0.002; z = -0.06;
        k = 6; a = L.when(yr); o = a; core = false;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = L.box;
    return b.done();
  };

  /* ---------- turkic-git: end ---------- */

  /* ---------- BrickTrack: the explainer's pictures (stories/bricktrack.js; engine.js fx 90-92) ---------- */
  // The build: a simplified stand-in for the first ten instruction steps of the set the project
  // works on (an orange hull of plates, lime, tan and azure plates and a red tile on its deck,
  // and small orange pieces last), on studs one unit apart (a plate is 0.4 high, a brick 1.2,
  // a stud 0.2). A piece: [x0, x1, z0, z1, y0, y1, step (0-9), colour, studs (1) or a tile (0)];
  // colours: 0 orange, 1 lime, 2 tan, 3 red, 4 azure. Steps 8 to 10 add only small pieces.
  var BT = {
    pieces: [
      [0, 8, 1, 3, 0, 0.4, 0, 0, 1],
      [-1, 0, 0, 4, 0, 0.4, 1, 0, 1],
      [0, 8, 0, 1, 0, 0.4, 2, 0, 1], [0, 8, 3, 4, 0, 0.4, 2, 0, 1],
      [0, 4, 1, 3, 0.4, 0.8, 3, 1, 1], [6, 8, 1, 3, 0.4, 0.8, 3, 2, 1],
      [4, 6, 1, 3, 0.4, 0.8, 4, 3, 0],
      [-1, 0, 0, 4, 0.4, 1.6, 5, 0, 1],
      [0, 2, 1, 3, 0.8, 1.2, 6, 4, 1], [3, 4, 1, 3, 0.8, 1.2, 6, 4, 1],
      [0, 6, 0, 1, 0.4, 0.8, 7, 0, 1], [0, 6, 3, 4, 0.4, 0.8, 7, 0, 1],
      [-1, 0, 1, 3, 1.6, 2.8, 8, 0, 1],
      [7, 8, 0, 1, 0.4, 0.8, 9, 0, 1], [7, 8, 3, 4, 0.4, 0.8, 9, 0, 1]
    ],
    SH: 0.2, SR: 0.3,
    // the build in 3D, at its final size: a stud is s wide, and the build's middle is (cx, cy, cz);
    // how the story tilts it [yaw, pitch] (what is hidden from there is left out)
    s: 0.15, cx: 3.5, cy: 1.3, cz: 2, tilt: [-0.6, 0.5],
    // the manual's ten panels: two across and five down (centres, half sizes); how it draws the
    // build [yaw, pitch], and how big (a stud; the piece in its box)
    px: [-0.44, 0.44], py: [0.72, 0.36, 0, -0.36, -0.72], hw: 0.4, hh: 0.162, view: [-0.62, 0.45], ms: 0.044, cs: 0.03,
    // the test photos, a tile each: 31 across (one step's photos) and ten down (the steps)
    tx0: -0.76, tdx: 0.0545, ty0: 0.72, tdy: 0.16, tw: 0.0165, th: 0.052,
    // The baseline (BT-10, 13 December 2026): leave-one-out over the 310 labeled photos, the
    // production method (spatial top-5, then the patch rerank). For each true step 1 to 10, of
    // its 31 photos: how many got the exact step, and how many more were one step off (the rest
    // were further off). 195 exact, 109 one off, 6 further: 62.9 % exact, 98.1 % within one step.
    exact: [31, 31, 30, 27, 17, 14, 19, 12, 5, 9], off1: [0, 0, 1, 4, 13, 17, 11, 17, 26, 20]
  };
  G.btLayout = BT;
  function btSize(B) { return B[1] - B[0] + B[3] - B[2] + (B[5] - B[4]) * 2 + 1.5; }
  // one of the pieces of the first n steps, the larger ones more often (pieces come in step order)
  function btPick(r, n) {
    var w = 0, i, P = BT.pieces;
    for (i = 0; i < P.length && P[i][6] < n; i++) w += btSize(P[i]);
    var u = r() * w;
    for (i = 0; i < P.length && P[i][6] < n; i++) { u -= btSize(P[i]); if (u <= 0) return i; }
    return i - 1;
  }
  // A random point of piece B, into out (x, y, z, in studs). Returns 1 for an edge (out[3]: along
  // it), 2 for a face (out[3]: its shade, lightest on top) or 3 for a stud. With a view V (a
  // drawing), a stud is its top, the near half of its foot and its two outlines.
  function btPoint(r, B, out, V) {
    var X0 = B[0], X1 = B[1], Z0 = B[2], Z1 = B[3], Y0 = B[4], Y1 = B[5], dx = X1 - X0, dz = Z1 - Z0, dy = Y1 - Y0;
    var u = r(), t = r(), v, e1 = r() < 0.5, e2 = r() < 0.5, es = B[8] ? 0.46 : 0.7;
    out[3] = t;
    if (u < es) {
      v = r() * (dx + dz + dy);
      if (v < dx) { out[0] = X0 + dx * t; out[1] = e1 ? Y1 : Y0; out[2] = e2 ? Z1 : Z0; }
      else if (v < dx + dz) { out[2] = Z0 + dz * t; out[1] = e1 ? Y1 : Y0; out[0] = e2 ? X1 : X0; }
      else { out[1] = Y0 + dy * t; out[0] = e1 ? X1 : X0; out[2] = e2 ? Z1 : Z0; }
      return 1;
    }
    if (u < es + 0.2 || !B[8]) {
      v = r() * (dx * dz + 2 * dx * dy + 2 * dz * dy);
      var s2 = r();
      if (v < dx * dz) { out[0] = X0 + dx * t; out[2] = Z0 + dz * s2; out[1] = Y1; out[3] = 1; }
      else if (v < dx * dz + 2 * dx * dy) { out[0] = X0 + dx * t; out[1] = Y0 + dy * s2; out[2] = e1 ? Z0 : Z1; out[3] = 0.6; }
      else { out[2] = Z0 + dz * t; out[1] = Y0 + dy * s2; out[0] = e1 ? X0 : X1; out[3] = 0.35; }
      return 2;
    }
    var cx = X0 + ((r() * dx) | 0) + 0.5, cz = Z0 + ((r() * dz) | 0) + 0.5, q = r() * TAU, w = r(), rad = BT.SR, y = Y1 + BT.SH;
    if (w >= 0.8) rad = Math.sqrt(r()) * BT.SR;                                   // its top
    else if (w >= 0.65) { y = Y1 + t * BT.SH; if (V) q = V.q + (e1 ? 0.5 : -0.5) * Math.PI; }   // its side
    else if (w >= 0.45) { y = Y1; if (V) q = V.q + (t - 0.5) * Math.PI; }         // its foot
    out[0] = cx + Math.cos(q) * rad; out[1] = y; out[2] = cz + Math.sin(q) * rad;
    return 3;
  }
  // a view of the build from yaw and pitch: v points at the eye; put lays a point on paper
  function btView(yaw, pitch) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return {
      v: [-sy * cp, sp, cy * cp], q: Math.atan2(cy, -sy),
      put: function (P, out, C) {
        var x = P[0] - (C ? C[0] : BT.cx), y = P[1] - (C ? C[1] : BT.cy), z = P[2] - (C ? C[2] : BT.cz);
        out[0] = cy * x + sy * z; out[1] = cp * y - sp * (-sy * x + cy * z);
      }
    };
  }
  // is the piece B between the point P and the eye (at v)?
  function btBehind(P, v, B) {
    var lo = [B[0], B[4], B[2]], hi = [B[1], B[5], B[3]], t0 = 1e-3, t1 = 1e9;
    for (var k = 0; k < 3; k++) {
      if (Math.abs(v[k]) < 1e-6) { if (P[k] < lo[k] + 1e-3 || P[k] > hi[k] - 1e-3) return false; continue; }
      var a = (lo[k] + 1e-3 - P[k]) / v[k], b2 = (hi[k] - 1e-3 - P[k]) / v[k];
      if (a > b2) { var sw = a; a = b2; b2 = sw; }
      if (a > t0) t0 = a;
      if (b2 < t1) t1 = b2;
      if (t0 > t1) return false;
    }
    return true;
  }
  // is the point P in plain sight from v, or behind one of the pieces i0 to i1 - 1?
  function btSeen(P, v, i0, i1) {
    for (var i = i0; i < i1; i++) if (btBehind(P, v, BT.pieces[i])) return false;
    return true;
  }
  // A point of a drawing of the build after n steps (or of the pieces step `only` adds, by
  // themselves, about their own middle), with what is hidden left out. Into out: x, y on paper
  // (in studs), the piece, and along / the shade. Returns the kind, as btPoint.
  var btP = [0, 0, 0, 0], btC = [0, 0, 0];
  function btSketch(r, n, V, out, only) {
    var k = 1, i = 0, P = BT.pieces, i0 = 0, i1 = 0, j;
    if (only != null) { while (P[i0][6] < only) i0++; i1 = i0; while (i1 < P.length && P[i1][6] === only) i1++; }
    else while (i1 < P.length && P[i1][6] < n) i1++;
    for (var tries = 0; tries < 80; tries++) {
      i = only != null ? i0 + ((r() * (i1 - i0)) | 0) : btPick(r, n);
      k = btPoint(r, P[i], btP, V);
      if (btSeen(btP, V.v, i0, i1)) break;
    }
    if (only != null) {
      btC[0] = btC[1] = btC[2] = 0;
      for (j = i0; j < i1; j++) { btC[0] += (P[j][0] + P[j][1]) / 2; btC[1] += (P[j][4] + P[j][5]) / 2; btC[2] += (P[j][2] + P[j][3]) / 2; }
      btC[0] /= i1 - i0; btC[1] /= i1 - i0; btC[2] /= i1 - i0;
      V.put(btP, out, btC);
    } else V.put(btP, out);
    out[2] = i; out[3] = btP[3];
    return k;
  }
  // (a piece's step and colour in one number, as the shader reads it back: step * 8 + colour, / 255)
  function btCode(i) { return (BT.pieces[i][6] * 8 + BT.pieces[i][7]) / 255; }

  // BrickTrack: the build, in 3D, on a desk. Built at its final size (a stud is BT.s wide; the
  // shader sets pieces down and lifts the next one as a ghost). Kinds: 1 a piece's edges (a:
  // along the edge), 2 its faces (a: the shade), 3 its studs, all three with c: its step and
  // colour, and b: the step (/ 16) whose pieces hide the point from where the story looks
  // (BT.tilt), 0 for none (what is always hidden is left out, so the build reads as solid);
  // 4 the desk's grain (a: along the line), 6 loose pieces lying next to the build (c: step and
  // colour), 5 dust.
  G.btBuild = function (N) {
    var b = new Builder(N, 251), r = b.r, P = [0, 0, 0, 0], s = BT.s, V = btView(BT.tilt[0], BT.tilt[1]), j;
    // loose pieces on the desk: [x, z, turn, long, wide, colour]
    var loose = [[-2.6, 5.6, 0.5, 2, 1, 4], [9.6, 5.2, -0.4, 2, 2, 0], [9.4, -1.8, 0.9, 4, 1, 0], [-2.2, -2.0, -0.7, 1, 1, 1]];
    for (var i = 0; i < N; i++) {
      var u = r(), x, y, z, t = r();
      if (u < 0.09) {
        // the desk: lines of wood grain along it, a little wavy
        var ln = Math.floor(r() * 9), gz = -3 + ln * 1.25 + Math.sin(t * 7 + ln * 2.1) * 0.16;
        x = -5 + t * 17; z = gz;
        if (x > -1.3 && x < 8.3 && z > -0.3 && z < 4.3) { i--; continue; }
        b.put((x - BT.cx) * s, -BT.cy * s, (z - BT.cz) * s, r() * 0.2, 4, t, ln / 16, 0, false);
      } else if (u < 0.15) {
        var L = loose[(r() * loose.length) | 0], c = Math.cos(L[2]), sn = Math.sin(L[2]);
        var LB = [0, L[3], 0, L[4], 0, 0.4, 0, L[5], 1];
        btPoint(r, LB, P);
        // (its far sides are left out too: the eye, in the piece's own frame)
        if (btBehind(P, [c * V.v[0] + sn * V.v[2], V.v[1], -sn * V.v[0] + c * V.v[2]], LB)) { i--; continue; }
        x = L[0] + c * P[0] - sn * P[2]; z = L[1] + sn * P[0] + c * P[2];
        b.put((x - BT.cx) * s, (P[1] - BT.cy) * s, (z - BT.cz) * s, r() * 0.3, 6, P[3], 0, L[5] / 255, false);
      } else if (u < 0.18) {
        b.put((r() * 2 - 1) * 0.95, (r() * 2 - 1) * 0.8, (r() * 2 - 1) * 0.6, r() * 0.3, 5, r(), 0, 0, false);
      } else {
        var bi = btPick(r, 10), k = btPoint(r, BT.pieces[bi], P), g = k === 2 ? 0 : 0.0014, cov = 0, hid = false;
        for (j = 0; j < BT.pieces.length && !hid; j++) {
          if (!btBehind(P, V.v, BT.pieces[j])) continue;
          if (BT.pieces[j][6] <= BT.pieces[bi][6]) hid = true;
          else if (!cov || BT.pieces[j][6] < cov) cov = BT.pieces[j][6];
        }
        if (hid) { i--; continue; }
        b.put((P[0] - BT.cx) * s + gauss(r) * g, (P[1] - BT.cy) * s + gauss(r) * g, (P[2] - BT.cz) * s + gauss(r) * g, 0.08 + BT.pieces[bi][6] * 0.07 + r() * 0.15, k, P[3], cov / 16, btCode(bi));
      }
    }
    b.box = [0.78, 0.5];
    return b.done();
  };

  // BrickTrack: the manual, ten panels, a step each: the build so far, drawn, and in a box the
  // pieces the step adds. Built at its final size (BT gives the panels). Kinds: 1 a panel's
  // frame, 2 the drawing's lines, 3 its faces (a: the shade), 6 the box, 7 the pieces in it, all
  // with b: the panel / 16 and (2, 3, 7) c: the piece's step and colour; 5 dust.
  G.btManual = function (N) {
    var b = new Builder(N, 252), r = b.r, P = [0, 0, 0, 0], Q = [0, 0], V = btView(BT.view[0], BT.view[1]), s = BT.ms;
    // (the pieces in a box are drawn as large as the box allows, up to BT.cs a stud)
    var cal = [], q, m;
    for (q = 0; q < 10; q++) {
      var hx = 0.01, hy = 0.01;
      for (m = 0; m < 400; m++) { btSketch(r, 0, V, P, q); hx = Math.max(hx, Math.abs(P[0])); hy = Math.max(hy, Math.abs(P[1])); }
      cal.push(Math.min(BT.cs, 0.07 / hx, 0.038 / hy));
    }
    for (var i = 0; i < N; i++) {
      var u = r(), w = r() * 23.5, pn = 0;
      while (pn < 9 && w > 1 + pn * 0.3) { w -= 1 + pn * 0.3; pn++; }
      var cx = BT.px[pn % 2], cy = BT.py[(pn / 2) | 0], bb = pn / 16, o = pn * 0.07 + r() * 0.25, bx = cx - BT.hw + 0.1, by = cy + BT.hh - 0.07, k;
      if (u < 0.13) { onRoundRect(r, Q, cx, cy, BT.hw, BT.hh, 0.025); b.put(Q[0] + gauss(r) * 0.0015, Q[1] + gauss(r) * 0.0015, 0, o, 1, r(), bb, 0); }
      else if (u < 0.17) { onRoundRect(r, Q, bx, by, 0.085, 0.052, 0.012); b.put(Q[0] + gauss(r) * 0.0011, Q[1] + gauss(r) * 0.0011, 0, o, 6, r(), bb, 0); }
      else if (u < 0.27) {
        k = btSketch(r, 0, V, P, pn);
        if (k === 2 && r() < 0.6) { i--; continue; }
        b.put(bx + P[0] * cal[pn] + gauss(r) * 0.0009, by - 0.003 + P[1] * cal[pn] + gauss(r) * 0.0009, 0, o, 7, P[3], bb, btCode(P[2]));
      } else if (u < 0.96) {
        k = btSketch(r, pn + 1, V, P);
        var g = k === 2 ? 0 : 0.0011;
        b.put(cx + 0.115 + P[0] * s + gauss(r) * g, cy - 0.012 + P[1] * s + gauss(r) * g, 0, o, k === 2 ? 3 : 2, P[3], bb, btCode(P[2]));
      } else b.put((r() * 2 - 1) * 0.95, (r() * 2 - 1) * 1.0, -0.08 + gauss(r) * 0.04, r() * 0.3, 5, r(), 0, 0, false);
    }
    b.box = [0.86, 0.9];
    return b.done();
  };

  // BrickTrack: the 310 labeled test photos, a tile each: a row for each step (step 1 on top),
  // its 31 photos across. A tile also holds how the baseline did on one photo of its step: the
  // exact step first, then one step off, then further off (BT.exact, BT.off1; the measured
  // counts, not which photo it was). Built at its final size. Kinds: 1 a tile's edge, 2 its
  // inside, both with a: its place across / 31, b: its row / 16 and c: 0 exact, 1/4 one off,
  // 2/4 further; 5 dust.
  G.btPhotos = function (N) {
    var b = new Builder(N, 253), r = b.r, Q = [0, 0];
    for (var i = 0; i < N; i++) {
      var u = r(), row = (r() * 10) | 0, col = (r() * 31) | 0, cx = BT.tx0 + col * BT.tdx, cy = BT.ty0 - row * BT.tdy;
      var res = col < BT.exact[row] ? 0 : col < BT.exact[row] + BT.off1[row] ? 1 : 2, o = col / 31 * 0.6 + row * 0.03 + r() * 0.1;
      if (u < 0.5) { onRoundRect(r, Q, cx, cy, BT.tw, BT.th, 0.008); b.put(Q[0] + gauss(r) * 0.0009, Q[1] + gauss(r) * 0.0009, 0, o, 1, (col + 0.5) / 31, row / 16, res / 4); }
      else if (u < 0.955) b.put(cx + (r() * 2 - 1) * (BT.tw - 0.004), cy + (r() * 2 - 1) * (BT.th - 0.004), 0, o, 2, (col + 0.5) / 31, row / 16, res / 4);
      else b.put((r() * 2 - 1) * 0.98, (r() * 2 - 1) * 0.95, -0.08 + gauss(r) * 0.04, r() * 0.3, 5, r(), 0, 0, false);
    }
    b.box = [0.9, 0.8];
    return b.done();
  };

  /* ---------- Site Visit Copilot's explainer (stories/sitevisit.js): its pictures ---------- */

  // Site Visit Copilot: the checklist, a page of twelve rows. Each row is a status box, a question,
  // its answer and a thumbnail of the evidence behind it. The shader fills it row by row: from
  // memory (some rows stay empty), or by the copilot (every row gets a status that code decides).
  // Built at its final size (SVLIST gives the rows). Kinds: 1 the page, 2 its header, and per row
  // (b: the row / 16, c: its status / 8: 0 filled, 1 needs a look, 2 missing, 3 conflict) 3 the
  // status box, 4 what is in it, 5 the question (a: along), 6 the answer (a: along), 7 the
  // evidence; 8 dust.
  var SVLIST = { hw: 0.6, hh: 0.76, x: -0.48, y0: 0.54, dy: 0.108, n: 12, st: [0, 0, 1, 0, 2, 0, 3, 0, 0, 2, 0, 1] };
  G.svListLayout = SVLIST;
  G.svList = function (N) {
    var b = new Builder(N, 251), r = b.r, P = [0, 0], L = SVLIST;
    var QL = [0.36, 0.28, 0.4, 0.31, 0.38, 0.26, 0.34, 0.41, 0.29, 0.37, 0.32, 0.39], AL = [0.2, 0.26, 0.16, 0.3, 0.22, 0.28, 0.18, 0.24, 0.3, 0.2, 0.26, 0.17];
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = 0, o = 0, core = true;
      if (u < 0.09) {
        onRoundRect(r, P, 0, 0, L.hw, L.hh, 0.045); x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 1; o = r() * 0.2;
      } else if (u < 0.13) {
        // the header: a title, and a rule under it
        if (r() < 0.55) { x = -0.5 + a * 0.42; y = 0.672 + gauss(r) * 0.006; } else { x = -0.5 + a * 1.0; y = 0.618 + gauss(r) * 0.0015; }
        k = 2; o = 0.05 + r() * 0.1;
      } else if (u < 0.95) {
        var row = (r() * L.n) | 0, ry = L.y0 - row * L.dy, v = r();
        bb = row / 16; c = L.st[row] / 8; o = 0.15 + row * 0.055 + r() * 0.1;
        if (v < 0.17) { onRoundRect(r, P, L.x, ry, 0.036, 0.036, 0.01); x = P[0] + gauss(r) * 0.0012; y = P[1] + gauss(r) * 0.0012; k = 3; }
        else if (v < 0.31) { x = L.x + (r() * 2 - 1) * 0.022; y = ry + (r() * 2 - 1) * 0.022; k = 4; }
        else if (v < 0.63) { x = -0.4 + a * QL[row]; y = ry + gauss(r) * 0.005; k = 5; }
        else if (v < 0.87) { x = 0.1 + a * AL[row]; y = ry + gauss(r) * 0.0075; k = 6; }
        else { if (r() < 0.6) { onRoundRect(r, P, 0.5, ry, 0.034, 0.03, 0.008); x = P[0]; y = P[1]; } else { x = 0.5 + (r() * 2 - 1) * 0.02; y = ry + (r() * 2 - 1) * 0.016; } k = 7; }
      } else { x = (r() * 2 - 1) * 0.9; y = (r() * 2 - 1) * 0.95; z = -0.08 + gauss(r) * 0.04; k = 8; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.62, 0.78];
    return b.done();
  };

  // Site Visit Copilot: the visit's photos, twelve of them. They come in as an unsorted pile; the
  // shader reads them one by one, sorts them into a grid of photo slots (3 across, 4 down) and puts
  // the bad ones aside: one is blurred, one is of a cat. Built at its final size, sorted (SVPILE
  // gives the grid; the shader works out the pile). Kinds: 1 a photo's edge, 2 what it shows,
  // 3 its slot's name under it, 4 its mark (a tick, or a cross on a bad one), all with b: the
  // photo / 16 and c: 0 good, 0.5 blurred, 1 not of the house; 5 dust.
  var SVPILE = { dx: 0.52, y0: 0.66, dy: 0.44, hw: 0.215, hh: 0.15, bad: { 7: 1, 10: 0.5 } };
  G.svPileLayout = SVPILE;
  G.svPile = function (N) {
    var b = new Builder(N, 252), r = b.r, P = [0, 0], L = SVPILE;
    function seg(x0, y0, x1, y1) { var t = r(); P[0] = x0 + (x1 - x0) * t; P[1] = y0 + (y1 - y0) * t; }
    function ring(cx, cy, rx, ry) { var t = r() * TAU; P[0] = cx + Math.cos(t) * rx; P[1] = cy + Math.sin(t) * (ry == null ? rx : ry); }
    function box(cx, cy, hw, hh) { onRoundRect(r, P, cx, cy, hw, hh, Math.min(hw, hh) * 0.2); }
    function pick(n) { return (r() * n) | 0; }
    // what photo t shows, in the photo's own units (about -0.19..0.19 by -0.13..0.13), into P
    function scene(t) {
      var v = r(), j;
      if (t === 0) {            // the house from the street
        if (v < 0.42) box(0, -0.04, 0.1, 0.065); else if (v < 0.78) { if (r() < 0.5) seg(-0.13, 0.025, 0, 0.11); else seg(0, 0.11, 0.13, 0.025); }
        else if (v < 0.9) box(0, -0.07, 0.022, 0.035); else seg(-0.18, -0.105, 0.18, -0.105);
      } else if (t === 1) {     // the roof, with panels on it
        var uu = r(), ww = r();
        if (v < 0.6) uu = pick(5) / 4; else ww = pick(3) / 2;
        P[0] = -0.16 + 0.26 * uu + 0.06 * ww; P[1] = -0.08 + 0.16 * ww;
      } else if (t === 2) {     // roof tiles, close up
        j = pick(4); P[0] = (r() * 2 - 1) * 0.17; P[1] = -0.09 + j * 0.06 + 0.014 * Math.sin(P[0] * 62);
      } else if (t === 3) {     // the open meter cabinet
        if (v < 0.36) box(0, 0, 0.11, 0.115); else if (v < 0.66) box(r() < 0.5 ? -0.05 : 0.05, 0.05, 0.036, 0.04);
        else if (v < 0.9) { j = pick(6); seg(-0.075 + j * 0.03, -0.06, -0.075 + j * 0.03, -0.02); } else seg(-0.09, -0.08, 0.09, -0.08);
      } else if (t === 4 || t === 10) {   // the meter: its register and its dial
        if (v < 0.4) box(0, 0, 0.13, 0.09); else if (v < 0.75) { j = pick(6); seg(-0.085 + j * 0.034, 0.005, -0.085 + j * 0.034, 0.05); }
        else if (v < 0.92) ring(0, -0.042, 0.026); else seg(-0.09, -0.042, -0.045, -0.042);
      } else if (t === 5) {     // the boiler and its tank
        if (v < 0.36) box(-0.05, -0.005, 0.07, 0.105); else if (v < 0.54) ring(-0.05, 0.025, 0.03);
        else if (v < 0.66) { j = pick(2); seg(-0.08 + j * 0.06, 0.1, -0.08 + j * 0.06, 0.128); } else if (v < 0.94) ring(0.105, -0.025, 0.05, 0.085); else seg(-0.18, -0.112, 0.18, -0.112);
      } else if (t === 6) {     // the service connection box: three fuses, and the cables under it
        if (v < 0.4) box(0, 0.015, 0.075, 0.08); else if (v < 0.75) { j = pick(3); seg(-0.036 + j * 0.036, -0.03, -0.036 + j * 0.036, 0.055); }
        else { j = pick(3); seg(-0.036 + j * 0.036, -0.065, -0.036 + j * 0.036, -0.128); }
      } else if (t === 7) {     // not of the house at all: a cat
        if (v < 0.3) ring(0.055, 0.03, 0.04, 0.037);
        else if (v < 0.5) { j = pick(4); var E = [[0.022, 0.052, 0.03, 0.092], [0.03, 0.092, 0.052, 0.066], [0.058, 0.066, 0.08, 0.092], [0.08, 0.092, 0.088, 0.052]][j]; seg(E[0], E[1], E[2], E[3]); }
        else if (v < 0.86) ring(-0.035, -0.045, 0.085, 0.05); else seg(-0.115, -0.035, -0.155, 0.04);
      } else if (t === 8) {     // a nameplate
        if (v < 0.36) box(0, 0, 0.14, 0.09); else { j = pick(4); seg(-0.11, 0.05 - j * 0.033, -0.11 + [0.2, 0.14, 0.18, 0.1][j], 0.05 - j * 0.033); }
      } else if (t === 9) {     // the lawn, with stakes where the outdoor unit will stand
        if (v < 0.34) seg(-0.18, -0.07, 0.18, -0.07); else if (v < 0.7) { j = pick(3); seg(-0.07 + j * 0.07, -0.07, -0.07 + j * 0.07, 0.005); }
        else if (v < 0.84) seg(-0.07, 0, 0.07, 0); else seg(0.14, -0.07, 0.14, 0.115);
      } else {                  // a power of attorney: a page, and a signature
        if (v < 0.36) box(0, 0, 0.085, 0.115); else if (v < 0.82) { j = pick(4); seg(-0.06, 0.075 - j * 0.034, -0.06 + [0.12, 0.1, 0.12, 0.07][j], 0.075 - j * 0.034); }
        else { P[0] = -0.05 + r() * 0.08; P[1] = -0.075 + 0.012 * Math.sin(P[0] * 150); }
      }
    }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = 0, o = r() * 0.3, core = true;
      if (u < 0.955) {
        var id = (r() * 12) | 0, cx = ((id % 3) - 1) * L.dx, cy = L.y0 - ((id / 3) | 0) * L.dy;
        bb = id / 16; c = L.bad[id] || 0; o = id * 0.05 + r() * 0.25;
        if (u < 0.3) { onRoundRect(r, P, cx, cy, L.hw, L.hh, 0.022); x = P[0] + gauss(r) * 0.0015; y = P[1] + gauss(r) * 0.0015; k = 1; }
        else if (u < 0.8) { scene(id); x = cx + P[0] + gauss(r) * 0.0016; y = cy + P[1] + gauss(r) * 0.0016; k = 2; }
        else if (u < 0.89) { x = cx - L.hw + 0.02 + a * [0.3, 0.22, 0.26][id % 3]; y = cy - L.hh - 0.04 + gauss(r) * 0.005; k = 3; }
        else { var ma = r() * TAU, mr = Math.sqrt(r()) * 0.03; x = cx + L.hw - 0.045 + Math.cos(ma) * mr; y = cy + L.hh - 0.045 + Math.sin(ma) * mr; z = 0.01; k = 4; }
      } else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.0; z = -0.08 + gauss(r) * 0.04; k = 5; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.8, 0.92];
    return b.done();
  };

  // Site Visit Copilot: one answer, two sources. On the left the conversation (a speech bubble of
  // six lines; one of them is the sentence a fact is quoted from), on the right a photo (an oil
  // boiler, its tanks behind a low wall). Under each, the fact it gives, in a pill; between the
  // pills a "not equal" sign that the shader lights when code finds the two disagree. Built at its
  // final size (SVVS gives the parts). Kinds: 1 the bubble, 2 its lines (b: the line / 8),
  // 3 the photo's frame, 4 what it shows, 5 the pills and 6 the links down to them (b: 0 the
  // sentence's, 1/8 the photo's), 7 the sign, 8 dust.
  var SVVS = { bx: -0.45, px: 0.45, cy: 0.16, hw: 0.33, hh: 0.36, py: -0.44, ph: 0.075, quote: 3 };
  G.svVersusLayout = SVVS;
  G.svVersus = function (N) {
    var b = new Builder(N, 253), r = b.r, P = [0, 0], L = SVVS;
    function seg(x0, y0, x1, y1) { var t = r(); P[0] = x0 + (x1 - x0) * t; P[1] = y0 + (y1 - y0) * t; }
    function ring(cx, cy, rx, ry) { var t = r() * TAU; P[0] = cx + Math.cos(t) * rx; P[1] = cy + Math.sin(t) * (ry == null ? rx : ry); }
    var LEN = [0.44, 0.36, 0.5, 0.3, 0.46, 0.38];
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.3, core = true;
      if (u < 0.1) {
        // the bubble, and its tail
        if (r() < 0.9) onRoundRect(r, P, L.bx, L.cy, L.hw, L.hh, 0.06);
        else if (r() < 0.5) seg(L.bx - 0.2, L.cy - L.hh, L.bx - 0.25, L.cy - L.hh - 0.075); else seg(L.bx - 0.25, L.cy - L.hh - 0.075, L.bx - 0.11, L.cy - L.hh);
        x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 1; o = r() * 0.2;
      } else if (u < 0.36) {
        // its lines: the consultant's, and the homeowner's a little indented
        var ln = (r() * 6) | 0, x0 = L.bx - L.hw + 0.06 + (ln % 2 ? 0.05 : 0);
        x = x0 + a * LEN[ln]; y = L.cy + 0.26 - ln * 0.104 + gauss(r) * (ln === L.quote ? 0.009 : 0.006); k = 2; bb = ln / 8; o = 0.1 + ln * 0.05 + a * 0.1;
      } else if (u < 0.45) {
        onRoundRect(r, P, L.px, L.cy, L.hw, L.hh, 0.03); x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 3; bb = 1 / 8; o = 0.3 + r() * 0.2;
      } else if (u < 0.72) {
        // the photo: an oil boiler with its burner and flue, and two oil tanks behind a low wall
        var v = r(), X = L.px, Y = L.cy;
        if (v < 0.2) onRoundRect(r, P, X - 0.15, Y - 0.03, 0.1, 0.2, 0.03);
        else if (v < 0.3) ring(X - 0.15, Y - 0.12, 0.048);
        else if (v < 0.35) ring(X - 0.15, Y + 0.07, 0.024);
        else if (v < 0.42) seg(X - 0.15, Y + 0.17, X - 0.15, Y + 0.32);
        else if (v < 0.52) seg(X - 0.3, Y - 0.23, X + 0.3, Y - 0.23);
        else if (v < 0.6) { if (r() < 0.35) seg(X + 0.0, Y - 0.23, X + 0.0, Y - 0.08); else seg(X + 0.0, Y - 0.08, X + 0.3, Y - 0.08); }
        else { var tk = r() < 0.55 ? 0 : 1, tx = X + (tk ? 0.235 : 0.09), tw = tk ? 0.055 : 0.07; if (r() < 0.6) onRoundRect(r, P, tx, Y + 0.08, tw, 0.15, 0.04); else { var rb = (r() * 3) | 0; seg(tx - tw, Y + 0.0 + rb * 0.08, tx + tw, Y + 0.0 + rb * 0.08); } }
        x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; k = 4; bb = 1 / 8; o = 0.35 + r() * 0.25;
      } else if (u < 0.86) {
        var sd = r() < 0.5 ? 0 : 1; onRoundRect(r, P, sd ? L.px : L.bx, L.py, L.hw, L.ph, 0.07);
        x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 5; bb = sd / 8; o = 0.55 + r() * 0.2;
      } else if (u < 0.9) {
        var s2 = r() < 0.5 ? 0 : 1, lx = s2 ? L.px : L.bx; seg(lx, L.cy - L.hh - (s2 ? 0 : 0.0), lx, L.py + L.ph);
        x = P[0] + gauss(r) * 0.002; y = P[1]; k = 6; bb = s2 / 8; a = (L.cy - L.hh - y) / (L.cy - L.hh - L.py - L.ph); o = 0.5 + r() * 0.1;
      } else if (u < 0.95) {
        // the sign between the pills: not equal
        var w = r();
        if (w < 0.36) seg(-0.065, L.py + 0.026, 0.065, L.py + 0.026); else if (w < 0.72) seg(-0.065, L.py - 0.026, 0.065, L.py - 0.026); else seg(-0.04, L.py - 0.075, 0.04, L.py + 0.075);
        x = P[0] + gauss(r) * 0.004; y = P[1] + gauss(r) * 0.004; z = 0.01; k = 7; o = 0.8;
      } else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 0.75; z = -0.08 + gauss(r) * 0.04; k = 8; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.8, 0.62];
    return b.done();
  };

  // Site Visit Copilot: the guided camera. A viewfinder with an outline of what to photograph (the
  // open meter cabinet); the subject drifts into the outline and comes into focus, two bars show
  // how sharp and how bright it is, and the shutter takes it. Built at its final size. Kinds:
  // 1 the viewfinder's corners, 2 the outline to fill (a: round it), 3 the subject (a, c: random,
  // for the blur), 4 the two bars (a: along, b: which / 8), 5 the shutter (a: 0 its ring, 1 its
  // button), 6 dust.
  var SVCAM = { hw: 0.6, top: 0.82, bot: -0.5, cy: 0.16, gw: 0.4, gh: 0.56, by: [-0.64, -0.75], sx: 0.42, sy: -0.695 };
  G.svCamLayout = SVCAM;
  G.svCam = function (N) {
    var b = new Builder(N, 254), r = b.r, P = [0, 0], L = SVCAM;
    function seg(x0, y0, x1, y1) { var t = r(); P[0] = x0 + (x1 - x0) * t; P[1] = y0 + (y1 - y0) * t; }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.3, core = true;
      if (u < 0.1) {
        // the corners: two legs each
        var sx = r() < 0.5 ? -1 : 1, top = r() < 0.5, cyc = top ? L.top : L.bot, sgn = top ? -1 : 1;
        if (r() < 0.5) seg(sx * L.hw, cyc, sx * (L.hw - 0.17), cyc); else seg(sx * L.hw, cyc, sx * L.hw, cyc + sgn * 0.17);
        x = P[0] + gauss(r) * 0.003; y = P[1] + gauss(r) * 0.003; k = 1; o = r() * 0.15;
      } else if (u < 0.24) {
        onRoundRect(r, P, 0, L.cy, L.gw, L.gh, 0.03); x = P[0] + gauss(r) * 0.0015; y = P[1] + gauss(r) * 0.0015;
        k = 2; a = (Math.atan2(y - L.cy, x) / TAU + 1) % 1; o = 0.15 + r() * 0.15;
      } else if (u < 0.78) {
        // the cabinet: its case and door, two meters, a row of fuses and a row of breakers
        var v = r(), W = L.gw - 0.045, H = L.gh - 0.045, j;
        if (v < 0.2) onRoundRect(r, P, 0, L.cy, W, H, 0.015);
        else if (v < 0.26) seg(-W, L.cy + H * 0.36, W, L.cy + H * 0.36);
        else if (v < 0.32) seg(-W, L.cy - H * 0.3, W, L.cy - H * 0.3);
        else if (v < 0.52) { j = r() < 0.5 ? -1 : 1; onRoundRect(r, P, j * 0.17, L.cy + H * 0.68, 0.115, 0.13, 0.015); }
        else if (v < 0.6) { j = r() < 0.5 ? -1 : 1; var ta = r() * TAU; P[0] = j * 0.17 + Math.cos(ta) * 0.045; P[1] = L.cy + H * 0.62 + Math.sin(ta) * 0.045; }
        else if (v < 0.66) { j = r() < 0.5 ? -1 : 1; seg(j * 0.17 - 0.07, L.cy + H * 0.84, j * 0.17 + 0.07, L.cy + H * 0.84); }
        else if (v < 0.84) { j = (r() * 7) | 0; seg(-0.27 + j * 0.09, L.cy - H * 0.16, -0.27 + j * 0.09, L.cy + H * 0.22); }
        else { j = (r() * 9) | 0; onRoundRect(r, P, -0.28 + j * 0.07, L.cy - H * 0.62, 0.022, 0.07, 0.006); }
        x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; k = 3; o = 0.3 + r() * 0.3;
      } else if (u < 0.88) {
        var wb = r() < 0.5 ? 0 : 1; x = -0.56 + a * 0.62; y = L.by[wb] + gauss(r) * 0.006; k = 4; bb = wb / 8; o = 0.6 + a * 0.2;
      } else if (u < 0.95) {
        var sa = r() * TAU, inner = r() < 0.45, sr = inner ? Math.sqrt(r()) * 0.05 : 0.082 + gauss(r) * 0.002;
        x = L.sx + Math.cos(sa) * sr; y = L.sy + Math.sin(sa) * sr; k = 5; a = inner ? 1 : 0; o = 0.7 + r() * 0.1;
      } else { x = (r() * 2 - 1) * 0.9; y = (r() * 2 - 1) * 1.0; z = -0.08 + gauss(r) * 0.04; k = 6; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.66, 0.86];
    return b.done();
  };

  // Site Visit Copilot: the homeowner's chat. A phone, and five messages that arrive one by one
  // (the shader shows them): the bot asks for a photo, the homeowner sends one that is too dark,
  // the bot says what to do differently, a better photo comes, the bot thanks them. Built at its
  // final size (SVCHAT gives the messages: centre x, y, half width, half height, 1 if it is the
  // homeowner's). Kinds: 1 the phone, 2 a message's bubble, 3 what is in it (lines, or a photo of
  // the meter; a, c: random, for the dark one's blur), 4 the tick on the last, all with b: the
  // message / 8; 5 dust.
  var SVCHAT = [[-0.1, 0.5, 0.36, 0.09, 0], [0.2, 0.2, 0.2, 0.15, 1], [-0.1, -0.09, 0.36, 0.08, 0], [0.2, -0.37, 0.2, 0.15, 1], [-0.2, -0.65, 0.26, 0.06, 0]];
  G.svChatLayout = SVCHAT;
  G.svChat = function (N) {
    var b = new Builder(N, 255), r = b.r, P = [0, 0];
    function seg(x0, y0, x1, y1) { var t = r(); P[0] = x0 + (x1 - x0) * t; P[1] = y0 + (y1 - y0) * t; }
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.3, core = true;
      if (u < 0.15) {
        // the phone, the bar at its top and who the chat is with
        var v = r();
        if (v < 0.78) onRoundRect(r, P, 0, 0, 0.56, 0.88, 0.09);
        else if (v < 0.9) seg(-0.56, 0.68, 0.56, 0.68);
        else if (v < 0.96) { var ta = r() * TAU; P[0] = -0.42 + Math.cos(ta) * 0.05; P[1] = 0.775 + Math.sin(ta) * 0.05; }
        else seg(-0.32, 0.775, -0.06, 0.775);
        x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; k = 1; o = r() * 0.2;
      } else if (u < 0.955) {
        var m = (r() * 5) | 0, M = SVCHAT[m], w = r();
        bb = m / 8; o = 0.2 + m * 0.12 + r() * 0.1;
        if (w < 0.34) { onRoundRect(r, P, M[0], M[1], M[2], M[3], Math.min(0.05, M[3] * 0.6)); x = P[0] + gauss(r) * 0.0015; y = P[1] + gauss(r) * 0.0015; k = 2; }
        else if (M[4]) {
          // a photo of the meter: its case, its register and its dial
          var q = r(), j;
          if (q < 0.36) onRoundRect(r, P, M[0], M[1], M[2] - 0.045, M[3] - 0.04, 0.012);
          else if (q < 0.75) { j = (r() * 6) | 0; seg(M[0] - 0.09 + j * 0.036, M[1] + 0.01, M[0] - 0.09 + j * 0.036, M[1] + 0.065); }
          else { var da = r() * TAU; P[0] = M[0] + Math.cos(da) * 0.03; P[1] = M[1] - 0.045 + Math.sin(da) * 0.03; }
          x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; k = 3;
        } else if (m === 4 && w > 0.82) {
          // the tick
          if (r() < 0.35) seg(M[0] + 0.12, M[1], M[0] + 0.145, M[1] - 0.025); else seg(M[0] + 0.145, M[1] - 0.025, M[0] + 0.195, M[1] + 0.03);
          x = P[0] + gauss(r) * 0.003; y = P[1] + gauss(r) * 0.003; z = 0.01; k = 4;
        } else {
          // lines of text
          var two = M[3] > 0.07, ln = two && r() < 0.5 ? 1 : 0, len = m === 4 ? 0.22 : (M[2] * 2 - 0.1) * (ln ? 0.62 : 1);
          x = M[0] - M[2] + 0.05 + a * len; y = M[1] + (two ? (ln ? -0.03 : 0.03) : 0) + gauss(r) * 0.006; k = 3;
        }
      } else { x = (r() * 2 - 1) * 0.9; y = (r() * 2 - 1) * 1.0; z = -0.08 + gauss(r) * 0.04; k = 5; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.6, 0.9];
    return b.done();
  };

  /* ---------- (end of Site Visit Copilot's pictures) ---------- */

  /* ---------- Knowledge graph (its explainer): the same papers, drawn four ways ---------- */

  // The dots are a sample to draw with: 128 of them, one for about 500 papers. How many there are
  // in each month is real (arXivgraph's export of 24 November 2026: 64,513 papers in cs.AI,
  // November 2025 to November 2026, counted by month; KG_MONTHS). Their topics and who cites whom
  // are made up, so that the pictures have something to show: five topics, and each dot citing one
  // or two earlier ones (mostly of its own topic, and the already cited more often).
  // Every dot has a place by time (a column a month), in a flat list, by content (a cluster a
  // topic; the outer dots of each are the papers its first clustering left in no cluster) and by
  // citation (links pull, dots push apart). One recent dot is followed back to its sources (q,
  // chain), one question is asked (ask: where it lands among the topics; hits: the dots closest to
  // it; added: what those cite), and one dot outside every cluster is placed by its nearest
  // cluster members (vote, voters).
  var KG_MONTHS = [3928, 3377, 4211, 4455, 5039, 5039, 7057, 5617, 4579, 5116, 6064, 6571, 3460];
  var KGM = null, KGA = {};
  function kgModel() {
    if (KGM) return KGM;
    var r = rng(1207), PER = KG_MONTHS.map(function (c) { return Math.round(c / 500); }), TW = [0.26, 0.22, 0.2, 0.17, 0.15];
    var P = [], E = [], i, j, m;
    for (m = 0; m < PER.length; m++) for (i = 0; i < PER[m]; i++) {
      var u = r(), tp = 0;
      while (tp < 4 && u > TW[tp]) { u -= TW[tp]; tp++; }
      P.push({ id: P.length, month: m, topic: tp, slot: i, out: [], inn: 0, depth: 0, rank: 0, loose: 0, vote: 0 });
    }
    var n = P.length;
    P.forEach(function (p) {
      if (!p.month) return;
      var want = 1 + (r() < 0.5 ? 1 : 0), cand = P.filter(function (q) { return q.month < p.month; });
      for (var c = 0; c < want; c++) {
        var w = cand.map(function (q) { return p.out.indexOf(q.id) >= 0 ? 0 : (q.topic === p.topic ? 6 : 1) * (1 + q.inn * 1.2) * Math.exp(-(p.month - q.month) * 0.22); });
        var s = w.reduce(function (acc, v) { return acc + v; }, 0);
        if (s <= 0) break;
        var x = r() * s, k = 0;
        while (k < w.length - 1 && (x -= w[k]) > 0) k++;
        p.out.push(cand[k].id); cand[k].inn++; E.push({ u: p.id, v: cand[k].id, i: E.length, depth: 0, ask: 0 });
      }
    });
    // (no dot on its own: one of the first month that nobody cites is cited by the next of its topic)
    P.forEach(function (p) {
      if (p.out.length || p.inn) return;
      var later = P.filter(function (q) { return q.month > p.month && q.topic === p.topic; })[0] || P[P.length - 1];
      later.out.push(p.id); p.inn++; E.push({ u: later.id, v: p.id, i: E.length, depth: 0, ask: 0 });
    });
    // by time: a column a month, stacked from the baseline
    var T = { x0: -0.9, dx: 0.15, y0: -0.74, dy: 0.094, r: 0.031, n: PER.length };
    P.forEach(function (p) { p.time = [T.x0 + p.month * T.dx, T.y0 + 0.075 + p.slot * T.dy, T.r]; });
    // a flat list: 22 rows (the dots share them), in no order that means anything
    var L = { rows: 22, h: 1.8, x: -0.86, r: 0.021 }, ord = P.map(function (p) { return p.id; });
    for (i = n - 1; i > 0; i--) { j = (r() * (i + 1)) | 0; var sw = ord[i]; ord[i] = ord[j]; ord[j] = sw; }
    ord.forEach(function (id, at) { var row = at % L.rows; P[id].row = row; P[id].list = [L.x, L.h / 2 - (row + 0.5) * L.h / L.rows, L.r]; });
    L.len = []; for (i = 0; i < L.rows; i++) L.len.push([0.75 + r() * 0.8, 0.3 + r() * 0.5]);
    // by content: a cluster a topic, the most cited in the middle; the outer 46% of each are loose
    var TC = [[-0.55, 0.47], [0.57, 0.5], [0.02, -0.04], [-0.58, -0.56], [0.58, -0.56]], topics = [];
    TC.forEach(function (C, tpi) {
      var mine = P.filter(function (p) { return p.topic === tpi; }).sort(function (a, b) { return b.inn - a.inn || a.id - b.id; });
      mine.forEach(function (p, k) {
        var rad = 0.054 * Math.sqrt(k + 0.35), ang = k * 2.39996 + tpi * 1.3;
        p.top = [C[0] + Math.cos(ang) * rad, C[1] + Math.sin(ang) * rad, 0.023];
        p.loose = k >= Math.round(mine.length * 0.54) ? 1 : 0;
      });
      topics.push({ x: C[0], y: C[1], r: 0.054 * Math.sqrt(mine.length) + 0.05, n: mine.length });
    });
    // by citation: a force layout, started from the topics
    var pos = P.map(function (p) { return [p.top[0] * 0.75, p.top[1] * 0.75]; }), K = 0.17, IT = 300;
    for (var it = 0; it < IT; it++) {
      var temp = 0.09 * (1 - it / IT) + 0.003, D = pos.map(function () { return [0, 0]; });
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
        var dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1], d2 = dx * dx + dy * dy + 1e-4, f = K * K / d2;
        D[i][0] += dx * f; D[i][1] += dy * f; D[j][0] -= dx * f; D[j][1] -= dy * f;
      }
      E.forEach(function (e) {
        var dx2 = pos[e.u][0] - pos[e.v][0], dy2 = pos[e.u][1] - pos[e.v][1], d = Math.sqrt(dx2 * dx2 + dy2 * dy2) + 1e-4, f2 = d / K;
        D[e.u][0] -= dx2 * f2; D[e.u][1] -= dy2 * f2; D[e.v][0] += dx2 * f2; D[e.v][1] += dy2 * f2;
      });
      for (i = 0; i < n; i++) {
        D[i][0] -= pos[i][0] * 0.35; D[i][1] -= pos[i][1] * 0.5;
        var dl = Math.sqrt(D[i][0] * D[i][0] + D[i][1] * D[i][1]) + 1e-6, mv = Math.min(dl, temp);
        pos[i][0] += D[i][0] / dl * mv; pos[i][1] += D[i][1] / dl * mv;
      }
    }
    var bx0 = 9, bx1 = -9, by0 = 9, by1 = -9;
    pos.forEach(function (q) { bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1]); });
    P.forEach(function (p, k2) {
      p.cite = [((pos[k2][0] - bx0) / (bx1 - bx0) * 2 - 1) * 0.92, ((pos[k2][1] - by0) / (by1 - by0) * 2 - 1) * 0.8, Math.min(0.056, 0.019 + 0.0105 * Math.sqrt(p.inn))];
    });
    // (no two dots on top of each other)
    for (it = 0; it < 60; it++) for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      var a = P[i].cite, b = P[j].cite, ex = a[0] - b[0], ey = a[1] - b[1], ed = Math.sqrt(ex * ex + ey * ey) + 1e-6, need = a[2] + b[2] + 0.028;
      if (ed < need) { var push = (need - ed) / 2; a[0] += ex / ed * push; a[1] += ey / ed * push; b[0] -= ex / ed * push; b[1] -= ey / ed * push; }
    }
    P.forEach(function (p) { p.cite[0] = Math.max(-0.95, Math.min(0.95, p.cite[0])); p.cite[1] = Math.max(-0.84, Math.min(0.84, p.cite[1])); });
    // one recent dot, followed back to its sources: up to three hops
    function back(q) {
      var dep = {}, lv = [q.id], all = [[q.id]];
      dep[q.id] = 0;
      for (var h = 1; h <= 3; h++) {
        var nx = [];
        lv.forEach(function (id) { P[id].out.forEach(function (v) { if (dep[v] == null) { dep[v] = h; nx.push(v); } }); });
        all.push(nx); lv = nx;
      }
      return { dep: dep, all: all };
    }
    var best = null, bs = -1e9;
    P.forEach(function (p) {
      if (p.month < 10) return;
      var B = back(p), c1 = B.all[1].length, c2 = B.all[2].length, c3 = B.all[3].length, tot = c1 + c2 + c3;
      // (two sources, a handful behind them, and not at the picture's edge)
      var sc = (c1 >= 2 ? 4 : 0) + (c2 >= 2 ? 3 : 0) + (c3 >= 1 ? 2 : 0) - Math.abs(tot - 6) * 0.5 - Math.abs(p.cite[0] + 0.15) * 1.5 - Math.abs(p.cite[1]) * 0.8;
      if (sc > bs) { bs = sc; best = p; }
    });
    var CH = back(best);
    Object.keys(CH.dep).forEach(function (id) { P[+id].depth = CH.dep[id] + 1; });
    E.forEach(function (e) { var du = CH.dep[e.u], dv = CH.dep[e.v]; if (du != null && dv != null && dv === du + 1) e.depth = dv + 1; });
    // one question: it lands in the first topic, a little off its middle
    function dTop(p, q) { return Math.hypot(p.top[0] - q[0], p.top[1] - q[1]); }
    var ask = [TC[0][0] + 0.06, TC[0][1] - 0.04], near = P.slice().sort(function (p1, p2) { return dTop(p1, ask) - dTop(p2, ask); });
    var hits = near.slice(0, 7), added = [];
    hits.forEach(function (p, k3) { p.rank = k3 + 1; });
    hits.forEach(function (p) { p.out.forEach(function (v) { if (!P[v].rank && added.indexOf(P[v]) < 0) added.push(P[v]); }); });
    added.sort(function (p1, p2) { return p2.inn - p1.inn || p1.id - p2.id; });
    added = added.slice(0, 5);
    added.forEach(function (p, k4) { p.rank = 8 + k4; });
    E.forEach(function (e) { if (P[e.u].rank && P[e.u].rank <= 7 && P[e.v].rank) e.ask = 1; });
    var askR = dTop(hits[6], ask) + 0.045;
    // one loose dot (of the middle topic, on the side of the fourth), placed by its nearest cluster members
    var loose = P.filter(function (p) { return p.topic === 2 && p.loose; }).sort(function (p1, p2) { return (p1.top[0] + p1.top[1]) - (p2.top[0] + p2.top[1]); });
    var vote = loose[0], voters = P.filter(function (p) { return !p.loose; }).sort(function (p1, p2) { return dTop(p1, vote.top) - dTop(p2, vote.top); }).slice(0, 15);
    vote.vote = 1; voters.forEach(function (p) { p.vote = 2; });
    KGM = { P: P, E: E, T: T, L: L, topics: topics, q: best, chain: CH.all, ask: ask, askR: askR, hits: hits, added: added, vote: vote, voters: voters, months: KG_MONTHS, box: [1.0, 0.9] };
    return KGM;
  }
  G.kg = kgModel;
  // what each particle is, the same in all four pictures (so a dot's particles stay that dot's):
  // cat 0 a dot's disc, 1 its outline, 2 a citation, 3 a guide, 4 the question, 5 dust
  function kgAssign(N) {
    if (KGA[N]) return KGA[N];
    var M = kgModel(), r = rng(9001), cat = new Uint8Array(N), ent = new Uint16Array(N), v = new Float32Array(N * 3);
    var wp = M.P.map(function (p) { return 1 + 0.3 * p.inn; }), wps = wp.reduce(function (s, x) { return s + x; }, 0);
    var we = M.E.map(function (e) { return 0.1 + Math.hypot(M.P[e.u].cite[0] - M.P[e.v].cite[0], M.P[e.u].cite[1] - M.P[e.v].cite[1]); }), wes = we.reduce(function (s, x) { return s + x; }, 0);
    function pick(w, sum, u) { var x = u * sum; for (var i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; } return w.length - 1; }
    for (var i = 0; i < N; i++) {
      var u = r(), u2 = r();
      if (u < 0.27) { cat[i] = 0; ent[i] = pick(wp, wps, u2); }
      else if (u < 0.4) { cat[i] = 1; ent[i] = pick(wp, wps, u2); }
      else if (u < 0.76) { cat[i] = 2; ent[i] = pick(we, wes, u2); }
      else if (u < 0.83) { cat[i] = 3; ent[i] = (u2 * 65535) | 0; }
      else if (u < 0.86) { cat[i] = 4; ent[i] = (u2 * 65535) | 0; }
      else { cat[i] = 5; ent[i] = 0; }
      v[i * 3] = r(); v[i * 3 + 1] = r(); v[i * 3 + 2] = r();
    }
    KGA[N] = { cat: cat, ent: ent, v: v };
    return KGA[N];
  }
  // One of the four pictures (view: 'time', 'list', 'top', 'cite'). k holds the kind (its low three
  // bits), the topic (0-4, the next three) and, above them, 1 the dot placed by a vote, 2 one of
  // its 15 voters. Kinds: 1 a dot's disc, 2 its outline (in the list: its title), 5 its halo (the
  // list: a second line), all three with a: the dot / 255, b: its month + 16 x (1 the dot followed
  // back, 2-4 its sources, by hop), c: its place among the question's finds (1-7 the closest, 8-12
  // what they cite) + 64 if its first clustering left it in no cluster; 3 a citation (a: from the
  // dot, 0, to the one it cites, 1; b: 1 if the question follows it + 16 x the hop it is followed
  // back on; c: which); 4 a guide (the months' axis, a: along; a topic's ring, a: round); 6 the
  // question (a: how far out, b: 1 its mark); 0 dust.
  function kgView(N, view) {
    var M = kgModel(), A = kgAssign(N), b = new Builder(N, 577), r = b.r, P = M.P;
    var tsum = M.topics.reduce(function (s, t) { return s + t.r; }, 0);
    for (var i = 0; i < N; i++) {
      var cat = A.cat[i], e = A.ent[i], v1 = A.v[i * 3], v2 = A.v[i * 3 + 1], v3 = A.v[i * 3 + 2];
      var x = 0, y = 0, z = 0, k = 0, a = 0, bb = 0, c = 0, o = v3, core = false;
      if (cat <= 1 || (cat === 2 && view !== 'cite')) {
        var p = cat === 2 ? P[M.E[e].u] : P[e], C = p[view], R = C[2], ang = v2 * TAU;
        a = p.id / 255; bb = (p.month + 16 * p.depth) / 255; c = (p.rank + 64 * p.loose) / 255;
        if (view === 'list') {
          var ln = M.L.len[p.row];
          if (cat === 0) { var rd0 = R * Math.sqrt(v1); x = C[0] + Math.cos(ang) * rd0; y = C[1] + Math.sin(ang) * rd0; k = 1; }
          else if (cat === 1) { x = C[0] + 0.07 + v1 * ln[0]; y = C[1] + 0.008 + gauss(r) * 0.0035; k = 2; }
          else { x = C[0] + 0.07 + v1 * ln[1]; y = C[1] - 0.021 + gauss(r) * 0.0025; k = 5; }
          o = p.row / M.L.rows * 0.7 + v3 * 0.2;
        } else {
          if (cat === 0) { var rd = R * 0.9 * Math.sqrt(v1); x = C[0] + Math.cos(ang) * rd; y = C[1] + Math.sin(ang) * rd; k = 1; }
          else if (cat === 1) { x = C[0] + Math.cos(ang) * R + gauss(r) * 0.0016; y = C[1] + Math.sin(ang) * R + gauss(r) * 0.0016; k = 2; }
          else { var rh = R * (1.2 + v1 * v1 * 1.1); x = C[0] + Math.cos(ang) * rh; y = C[1] + Math.sin(ang) * rh; k = 5; }
          o = view === 'time' ? p.month / 13 * 0.75 + v3 * 0.15 : view === 'top' ? p.topic / 5 * 0.6 + v3 * 0.3 : v3 * 0.8;
        }
        z = gauss(r) * 0.004; k += 8 * p.topic + 64 * p.vote; core = true;
      } else if (cat === 2) {
        // a citation: a gentle curve from the dot's rim to the rim of the one it cites
        var ed = M.E[e], U = P[ed.u].cite, V = P[ed.v].cite, dx = V[0] - U[0], dy = V[1] - U[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        var x0 = U[0] + ux * U[2] * 1.15, y0 = U[1] + uy * U[2] * 1.15, x2 = V[0] - ux * V[2] * 1.15, y2 = V[1] - uy * V[2] * 1.15;
        var bend = ((ed.i % 2) ? 0.12 : -0.12) * len, mx = (x0 + x2) / 2 - uy * bend, my = (y0 + y2) / 2 + ux * bend, t = v1, s1 = 1 - t;
        x = s1 * s1 * x0 + 2 * s1 * t * mx + t * t * x2 + gauss(r) * 0.0022; y = s1 * s1 * y0 + 2 * s1 * t * my + t * t * y2 + gauss(r) * 0.0022; z = -0.01 + gauss(r) * 0.003;
        k = 3 + 8 * P[ed.u].topic; a = t; bb = (ed.ask + 16 * ed.depth) / 255; c = (ed.i % 255) / 255; o = 0.2 + v3 * 0.7; core = true;
      } else if (cat === 3 && view === 'time') {
        // the months' axis: a line under the columns, a tick a month, an arrowhead at today's end
        var Tm = M.T, w = e / 65535;
        if (w < 0.62) { x = -1 + v1 * 2; y = Tm.y0 + gauss(r) * 0.0025; }
        else if (w < 0.88) { var mo = (v1 * Tm.n) | 0; x = Tm.x0 + mo * Tm.dx + gauss(r) * 0.002; y = Tm.y0 - v2 * 0.035; }
        else { var s = v1 * 0.05, up = v2 < 0.5 ? 1 : -1; x = 1 - s; y = Tm.y0 + up * s * 0.7; }
        k = 4; a = (x + 1) / 2; o = a * 0.75;
      } else if (cat === 3 && view === 'top') {
        // a ring round each topic
        var w2 = e / 65535 * tsum, ti = 0;
        while (ti < 4 && w2 > M.topics[ti].r) { w2 -= M.topics[ti].r; ti++; }
        var Tp = M.topics[ti], an = v1 * TAU;
        x = Tp.x + Math.cos(an) * Tp.r + gauss(r) * 0.002; y = Tp.y + Math.sin(an) * Tp.r + gauss(r) * 0.002;
        k = 4 + 8 * ti; a = v1; o = ti / 5 * 0.6 + 0.3;
      } else if (cat === 3 && view === 'list') {
        // the list's edge, down its left side
        x = -0.95 + gauss(r) * 0.002; y = (v1 * 2 - 1) * 0.9; k = 4; a = v1; o = v1;
      } else if (cat === 4 && view === 'top') {
        // the question: its mark (a small diamond), and the ground a ripple from it crosses
        if (e < 14000) {
          var q4 = v1 * 4, sd = Math.floor(q4), fr = q4 - sd, R4 = 0.034, cx = [R4, 0, -R4, 0, R4], cy = [0, R4, 0, -R4, 0];
          x = M.ask[0] + cx[sd] + (cx[sd + 1] - cx[sd]) * fr + gauss(r) * 0.0016; y = M.ask[1] + cy[sd] + (cy[sd + 1] - cy[sd]) * fr + gauss(r) * 0.0016; k = 6; a = 0; bb = 1 / 255; z = 0.02;
        } else { var ra = Math.sqrt(v1), an2 = v2 * TAU; x = M.ask[0] + Math.cos(an2) * ra * M.askR; y = M.ask[1] + Math.sin(an2) * ra * M.askR; k = 6; a = ra; z = -0.015; }
        o = 0.5 + v3 * 0.4;
      } else {
        x = (v1 * 2 - 1) * 1.02; y = (v2 * 2 - 1) * 0.92; z = -0.1 + gauss(r) * 0.03; k = 0; a = v3; o = v3 * 0.4;
      }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = M.box;
    return b.done();
  }
  G.kgTime = function (N) { return kgView(N, 'time'); };
  G.kgList = function (N) { return kgView(N, 'list'); };
  G.kgTopic = function (N) { return kgView(N, 'top'); };
  G.kgCite = function (N) { return kgView(N, 'cite'); };

  /* ---------- the Support copilot's explainer (stories/support.js) ---------- */

  // Support copilot: the support inbox, a list of emails that never ends. Built at its final size,
  // eleven emails in their places (INBOX gives the rows); the shader scrolls them down, and the one
  // that leaves at the bottom comes back in at the top as a new one. Kinds: 1 an email's edge, 2 its
  // envelope, 3 its two lines (a: along), 4 its unread dot, 5 its tick (once it is read), all with
  // b: the row / 16; 6 the inbox's frame (a: round it); 7 dust.
  var INBOX = { rows: 11, top: 0.78, rh: 0.17, hw: 0.68, hh: 0.064, fy: -0.07, fhw: 0.78, fhh: 0.99 };
  G.inboxLayout = INBOX;
  G.inbox = function (N) {
    var b = new Builder(N, 251), r = b.r, P = [0, 0, 0];
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.3, core = true;
      if (u < 0.86) {
        var row = (r() * INBOX.rows) | 0, cy = INBOX.top - row * INBOX.rh, v = r();
        bb = row / 16; o = 0.1 + row * 0.07 + r() * 0.12;
        if (v < 0.36) { onRoundRect(r, P, 0, cy, INBOX.hw, INBOX.hh, 0.03); x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 1; }
        else if (v < 0.5) {
          // the envelope: a box and its flap
          var ex = -0.45, w2 = r();
          if (w2 < 0.6) onRoundRect(r, P, ex, cy, 0.058, 0.038, 0.006);
          else { var sd = w2 < 0.8 ? -1 : 1; onLine(r, P, ex + sd * 0.058, cy + 0.038, 0, ex, cy - 0.004, 0, 0.0015); }
          x = P[0]; y = P[1]; k = 2;
        } else if (v < 0.9) {
          // who it is from, and what it is about
          var ln = v < 0.62 ? 0 : 1, len = ln ? 0.5 + ((row * 7) % 5) / 4 * 0.36 : 0.2 + ((row * 3) % 4) / 3 * 0.14, t = r();
          x = -0.33 + t * len; y = cy + (ln ? -0.024 : 0.024) + gauss(r) * (ln ? 0.0032 : 0.0045); k = 3; a = t;
        } else if (v < 0.95) { var da = r() * TAU, dr = Math.sqrt(r()) * 0.02; x = -0.6 + Math.cos(da) * dr; y = cy + Math.sin(da) * dr; z = 0.01; k = 4; }
        else {
          var tt = r();
          if (tt < 0.36) { x = 0.585 + tt / 0.36 * 0.024; y = cy + 0.004 - tt / 0.36 * 0.026; } else { var t2 = (tt - 0.36) / 0.64; x = 0.609 + t2 * 0.046; y = cy - 0.022 + t2 * 0.052; }
          x += gauss(r) * 0.0022; y += gauss(r) * 0.0022; z = 0.01; k = 5;
        }
      } else if (u < 0.94) {
        onRoundRect(r, P, 0, INBOX.fy, INBOX.fhw, INBOX.fhh, 0.06);
        x = P[0] + gauss(r) * 0.002; y = P[1] + gauss(r) * 0.002; k = 6; a = (Math.atan2(y - INBOX.fy, x) / TAU + 1) % 1; o = r() * 0.2;
      } else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.1; z = -0.08 + gauss(r) * 0.04; k = 7; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.78, 1.06];
    return b.done();
  };

  // Support copilot: one email, investigated. The email on top, and under it what the copilot reads
  // it against: the source code, the logs and the past tickets, each a panel (PROBE gives them).
  // Kinds: 1 the email's edge, 2 what it says (c: 1 for the words about the error), 3 a panel's edge,
  // 4 what is in it (c: the line / 32), 5 the lines in it that match the email (the same), 6 its link
  // to the email (a: from 0 at the email to 1 at the panel), all four with b: the panel / 8; 7 dust.
  var PROBE = { ey: 0.7, ehw: 0.62, ehh: 0.21, px: [-0.585, 0, 0.585], py: -0.36, phw: 0.262, phh: 0.47 };
  G.probeLayout = PROBE;
  G.probe = function (N) {
    var b = new Builder(N, 261), r = b.r, P = [0, 0, 0];
    var IND = [0, 1, 2, 2, 1, 1, 2, 3, 2, 1, 0, 0], top = PROBE.py + PROBE.phh;
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = 0, o = r() * 0.3, core = true;
      if (u < 0.09) { onRoundRect(r, P, 0, PROBE.ey, PROBE.ehw, PROBE.ehh, 0.045); x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; k = 1; o = r() * 0.15; }
      else if (u < 0.22) {
        // the email: an envelope, who it is from, and three lines; some of the second are about the error
        var v = r(); k = 2; o = 0.1 + r() * 0.15;
        if (v < 0.2) { var w2 = r(), ex = -0.47, ey = PROBE.ey + 0.115; if (w2 < 0.6) onRoundRect(r, P, ex, ey, 0.062, 0.042, 0.007); else { var sd = w2 < 0.8 ? -1 : 1; onLine(r, P, ex + sd * 0.062, ey + 0.042, 0, ex, ey - 0.004, 0, 0.0015); } x = P[0]; y = P[1]; }
        else if (v < 0.32) { x = -0.36 + r() * 0.34; y = PROBE.ey + 0.115 + gauss(r) * 0.005; }
        else { var ln = (r() * 3) | 0, t = r(); x = -0.52 + t * [1.0, 1.04, 0.62][ln]; y = PROBE.ey + 0.015 - ln * 0.075 + gauss(r) * 0.004; if (ln === 1 && x > -0.12 && x < 0.34) c = 1; }
      } else if (u < 0.92) {
        var pn = (r() * 3) | 0, cx = PROBE.px[pn], w = r();
        bb = pn / 8; o = 0.3 + pn * 0.12 + r() * 0.15;
        if (w < 0.2) { onRoundRect(r, P, cx, PROBE.py, PROBE.phw, PROBE.phh, 0.03); x = P[0] + gauss(r) * 0.0016; y = P[1] + gauss(r) * 0.0016; k = 3; }
        else if (w < 0.3) {
          // its link: a curve from under the email to the panel's top
          var t3 = r(), s1 = 1 - t3, x0 = cx * 0.62, y0 = PROBE.ey - PROBE.ehh - 0.02, x2 = cx, y2 = top + 0.02, mx = cx, my = y0 - 0.02;
          x = s1 * s1 * x0 + 2 * s1 * t3 * mx + t3 * t3 * x2 + gauss(r) * 0.003; y = s1 * s1 * y0 + 2 * s1 * t3 * my + t3 * t3 * y2 + gauss(r) * 0.003; k = 6; a = t3;
        } else if (pn === 0) {
          // code: twelve indented lines; one block of them is the code that handles the case
          var cl = (r() * 12) | 0, ind = IND[cl] * 0.042, len = Math.min(0.1 + ((cl * 5) % 4) / 3 * 0.2, 0.43 - ind), tc = r();
          if (r() < 0.12) { x = cx - 0.225 + gauss(r) * 0.003; } else x = cx - 0.185 + ind + tc * len;
          y = top - 0.11 - cl * 0.07 + gauss(r) * 0.0035; k = cl >= 5 && cl <= 7 ? 5 : 4; c = cl / 32;
        } else if (pn === 1) {
          // logs: fifteen lines, each a time and a message; three of them are the same error
          var ll = (r() * 15) | 0, tl = r();
          x = r() < 0.24 ? cx - 0.225 + tl * 0.075 : cx - 0.125 + tl * (0.2 + ((ll * 7) % 5) / 4 * 0.14);
          y = top - 0.1 - ll * 0.057 + gauss(r) * 0.003; k = ll === 3 || ll === 8 || ll === 12 ? 5 : 4; c = ll / 32;
        } else {
          // past tickets: four cards, each an envelope's worth of lines and a tick; one was the same problem
          var tk = (r() * 4) | 0, ty = top - 0.15 - tk * 0.22, w3 = r(); k = tk === 1 ? 5 : 4; c = tk / 32;
          if (w3 < 0.45) { onRoundRect(r, P, cx, ty, 0.215, 0.088, 0.02); x = P[0] + gauss(r) * 0.0014; y = P[1] + gauss(r) * 0.0014; }
          else if (w3 < 0.85) { var tn = r() < 0.5 ? 0 : 1; x = cx - 0.17 + r() * (tn ? 0.2 : 0.26); y = ty + (tn ? -0.028 : 0.026) + gauss(r) * 0.0035; }
          else { var tq = r(); if (tq < 0.36) { x = cx + 0.125 + tq / 0.36 * 0.02; y = ty - 0.01 - tq / 0.36 * 0.022; } else { var t4 = (tq - 0.36) / 0.64; x = cx + 0.145 + t4 * 0.04; y = ty - 0.032 + t4 * 0.046; } x += gauss(r) * 0.002; y += gauss(r) * 0.002; }
        }
      } else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.05; z = -0.08 + gauss(r) * 0.04; k = 7; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.86, 0.92];
    return b.done();
  };

  // Support copilot: the reply, a sheet. Built as the finished letter (a letterhead, a greeting,
  // three paragraphs, a closing and a signature); the shader starts it as rough notes and
  // straightens it line by line. Kinds: 1 the sheet's edge, 2 its lines (a: along, c: the line / 16),
  // 3 the letterhead, 4 the signature (a: along), 5 the engineer's tick, in a ring; 6 dust.
  var REPLY = { hw: 0.6, hh: 0.86, ly: [0.5, 0.36, 0.27, 0.18, 0.02, -0.07, -0.16, -0.32, -0.41, -0.57], ll: [0.34, 1, 1, 0.62, 1, 1, 0.8, 1, 0.5, 0.3], tick: [0.36, -0.66] };
  G.replyLayout = REPLY;
  G.reply = function (N) {
    var b = new Builder(N, 271), r = b.r, P = [0, 0, 0];
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = r(), c = 0, o = r() * 0.3, core = true;
      if (u < 0.2) { onRoundRect(r, P, 0, 0, REPLY.hw, REPLY.hh, 0.04); x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018; k = 1; a = (Math.atan2(y, x) / TAU + 1) % 1; }
      else if (u < 0.74) { var ln = (r() * REPLY.ly.length) | 0, t = r(); x = -0.47 + t * 0.94 * REPLY.ll[ln]; y = REPLY.ly[ln] + gauss(r) * 0.0045; k = 2; a = t; c = ln / 16; o = 0.2 + ln * 0.06 + r() * 0.1; }
      else if (u < 0.82) {
        // the letterhead: a mark and a name
        if (r() < 0.5) { var qa = r() * TAU, qr = r() < 0.6 ? 0.045 : Math.sqrt(r()) * 0.03; x = -0.42 + Math.cos(qa) * qr; y = 0.7 + Math.sin(qa) * qr; } else { x = -0.33 + r() * 0.3; y = 0.7 + gauss(r) * 0.006; }
        k = 3; a = (x + 0.47) / 0.5;
      } else if (u < 0.87) { var s = r(); x = -0.47 + s * 0.3; y = -0.69 + Math.sin(s * 15) * 0.024 * (1 - s * 0.5) + gauss(r) * 0.003; k = 4; a = s; }
      else if (u < 0.94) {
        var tx = REPLY.tick[0], ty = REPLY.tick[1], w = r();
        if (w < 0.55) { var ra = r() * TAU; x = tx + Math.cos(ra) * 0.1; y = ty + Math.sin(ra) * 0.1; }
        else { var tq = r(); if (tq < 0.36) { x = tx - 0.05 + tq / 0.36 * 0.035; y = ty + 0.005 - tq / 0.36 * 0.04; } else { var t2 = (tq - 0.36) / 0.64; x = tx - 0.015 + t2 * 0.07; y = ty - 0.035 + t2 * 0.08; } }
        x += gauss(r) * 0.0025; y += gauss(r) * 0.0025; z = 0.02; k = 5; core = false;
      } else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.0; z = -0.08 + gauss(r) * 0.04; k = 6; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.8, 0.9];
    return b.done();
  };

  // Support copilot: where the model runs. Its server in the middle, what it reads round it (the
  // emails, the code, the logs, the tickets), a wall round them all (the company), and a cloud
  // outside with a way out to it (ONPREM gives them). Kinds: 1 the wall (a: round it), 2 the
  // server's rack and the four sources (b: which / 8, the server 4), 3 the server's lights (a:
  // which), 4 what runs between a source and the server (a: its phase, b: the source / 8, c: 1 on
  // its way back; the shader moves it), 5 the cloud, 6 the cross on the way out, 7 the way out
  // (a: along it), 8 what leaves on it (a: its phase; the shader moves it), 9 dust.
  var ONPREM = { wy: -0.24, whw: 0.84, whh: 0.62, sy: -0.24, src: [[-0.56, 0.1], [0.56, 0.1], [-0.56, -0.58], [0.56, -0.58]], cloud: [0.4, 0.78], out: [[0.1, 0.06], [0.3, 0.38], [0.4, 0.68]] };
  G.onpremLayout = ONPREM;
  G.onprem = function (N) {
    var b = new Builder(N, 281), r = b.r, P = [0, 0, 0], O = ONPREM;
    for (var i = 0; i < N; i++) {
      var u = r(), x = 0, y = 0, z = 0, k = 0, a = r(), bb = 0, c = r(), o = r() * 0.3, core = true;
      if (u < 0.2) {
        var in2 = r() < 0.3 ? 0.035 : 0;
        onRoundRect(r, P, 0, O.wy, O.whw - in2, O.whh - in2, 0.09 - in2 * 0.6);
        x = P[0] + gauss(r) * 0.002; y = P[1] + gauss(r) * 0.002; k = 1;
        // (round it from where the way out crosses it, so that it closes there last)
        a = ((Math.atan2(y - O.wy, x) - Math.atan2(O.out[1][1] - O.wy, O.out[1][0])) / TAU + 2) % 1; o = 0.5 + r() * 0.2;
      } else if (u < 0.46) {
        // the server: a rack of four units, each with a row of vents
        var v = r(); k = 2; bb = 4 / 8; o = 0.2 + r() * 0.2;
        if (v < 0.4) onRoundRect(r, P, 0, O.sy, 0.2, 0.3, 0.025);
        else if (v < 0.7) { var un = (r() * 4) | 0; onRoundRect(r, P, 0, O.sy + 0.2 - un * 0.133, 0.165, 0.05, 0.012); }
        else { var un2 = (r() * 4) | 0; P[0] = -0.02 + r() * 0.15; P[1] = O.sy + 0.2 - un2 * 0.133 + (r() < 0.5 ? 0.014 : -0.014); }
        x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018;
      } else if (u < 0.5) {
        var un3 = (r() * 4) | 0, ld = r() < 0.5 ? 0 : 1, la = r() * TAU, lr = Math.sqrt(r()) * 0.012;
        x = -0.125 + ld * 0.045 + Math.cos(la) * lr; y = O.sy + 0.2 - un3 * 0.133 + Math.sin(la) * lr; z = 0.01; k = 3; a = (un3 * 2 + ld) / 8 + 0.02;
      } else if (u < 0.68) {
        // a source: a small card with lines on it
        var s = (r() * 4) | 0, S = O.src[s]; k = 2; bb = s / 8; o = 0.1 + s * 0.05 + r() * 0.15;
        if (r() < 0.6) onRoundRect(r, P, S[0], S[1], 0.13, 0.1, 0.025);
        else { var sl = (r() * 3) | 0; P[0] = S[0] - 0.085 + r() * [0.17, 0.11, 0.15][sl]; P[1] = S[1] + 0.045 - sl * 0.045; }
        x = P[0] + gauss(r) * 0.0018; y = P[1] + gauss(r) * 0.0018;
      } else if (u < 0.8) { k = 4; bb = ((r() * 4) | 0) / 8; c = r() < 0.5 ? 0 : 1; x = 0; y = O.sy; z = 0.02; core = false; o = 0.6 + r() * 0.2; }
      else if (u < 0.87) {
        // the cloud: three bumps on a flat base
        var cx = O.cloud[0], cy = O.cloud[1], w = r();
        if (w < 0.25) { x = cx - 0.2 + r() * 0.4; y = cy - 0.07; }
        else if (w < 0.5) { var q1 = Math.PI * (0.5 + r()); x = cx - 0.2 + Math.cos(q1) * 0.07; y = cy + Math.sin(q1) * 0.07; }
        else if (w < 0.8) { var q2 = Math.PI * r() * 1.0; x = cx - 0.02 + Math.cos(q2) * 0.13; y = cy + 0.03 + Math.sin(q2) * 0.11; }
        else { var q3 = Math.PI * (r() - 0.5); x = cx + 0.2 + Math.cos(q3) * 0.07; y = cy + Math.sin(q3) * 0.07; }
        x += gauss(r) * 0.002; y += gauss(r) * 0.002; k = 5; core = false; o = 0.05 + r() * 0.1;
      } else if (u < 0.9) {
        var cr = r() < 0.5 ? 1 : -1, ct = (r() * 2 - 1) * 0.06;
        x = O.out[1][0] + ct + gauss(r) * 0.003; y = O.out[1][1] + cr * ct + gauss(r) * 0.003; z = 0.03; k = 6; core = false; o = 0.9;
      } else if (u < 0.94) {
        var t = r(), A = t < 0.5 ? O.out[0] : O.out[1], B = t < 0.5 ? O.out[1] : O.out[2], tt = t < 0.5 ? t * 2 : t * 2 - 1;
        x = A[0] + (B[0] - A[0]) * tt + gauss(r) * 0.002; y = A[1] + (B[1] - A[1]) * tt + gauss(r) * 0.002; k = 7; a = t; core = false; o = 0.3 + t * 0.3;
      } else if (u < 0.97) { k = 8; x = O.out[0][0]; y = O.out[0][1]; z = 0.02; core = false; o = 0.7; }
      else { x = (r() * 2 - 1) * 0.95; y = (r() * 2 - 1) * 1.0; z = -0.08 + gauss(r) * 0.04; k = 9; core = false; }
      b.put(x, y, z, o, k, a, bb, c, core);
    }
    b.box = [0.86, 0.9];
    return b.done();
  };

  // The end card: the BÖ monogram inside a ring. Kinds: 0/1 text, 3 ring, 4 sparkles.
  G.mark = function (N, font) {
    var b = new Builder(N, 101), r = b.r, nText = Math.round(N * 0.6);
    putText(b, nText, ['BÖ'], font, { px: 260, edge: 0.3, depth: 0.06 });
    b.normalize();
    var R = 1.42;
    for (var i = nText; i < N; i++) {
      var ang = r() * TAU, ring = r() < 0.72, rad = ring ? R + gauss(r) * 0.006 : R + 0.12 + Math.abs(gauss(r)) * 0.2;
      b.put(Math.cos(ang) * rad, Math.sin(ang) * rad, gauss(r) * 0.02, 0.5 + (ang / TAU) * 0.5, ring ? 3 : 4, ang / TAU, r(), 0, true);
    }
    // re-centre with the ring included
    b.normalize();
    return b.done();
  };

  window.Shapes = G;
})();
