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
    return { pos: this.pos, aux: this.aux, box: this.box || [1, 1] };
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

  // AI assistants: a small neural network that passes signals layer by layer.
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
