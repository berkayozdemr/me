/* Cinema: a WebGL particle swarm that morphs into a shape for each scene of the page.
   No libraries. Each <section class="scene" data-shape="..."> names its shape and colours;
   the scene nearest the middle of the screen wins. Visitors who prefer reduced motion get
   the same shapes, still. Without WebGL the page simply shows its text. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = document.getElementById('stage');
  var gl = null;
  try {
    gl = canvas && (canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }) ||
      canvas.getContext('experimental-webgl'));
  } catch (e) { gl = null; }
  if (!gl) { root.classList.add('no-gl'); window.Cinema = { ready: false }; return; }
  root.classList.add('gl');

  /* ---------- tiny seeded random, so shapes look the same on every visit ---------- */
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------- sizes ---------- */
  var small = Math.min(innerWidth, innerHeight) < 600 || innerWidth < 720;
  var N = small ? 3600 : 9000;
  var DUST = Math.round(N * (small ? 0.2 : 0.16));
  var SHAPE_N = N - DUST;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 1, H = 1, aspect = 1;

  /* ---------- shape generators: return Float32Array(SHAPE_N*3) in a unit-ish box ---------- */
  // Sample the filled pixels of a 2D drawing. Points are normalised so the drawing's
  // height spans [-0.5, 0.5]; the x range follows its aspect.
  function sampleDrawing(w, h, draw, seed) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    draw(x, w, h);
    var d = x.getImageData(0, 0, w, h).data, hits = [];
    for (var py = 0; py < h; py += 2) for (var px = 0; px < w; px += 2) if (d[(py * w + px) * 4 + 3] > 140) hits.push(px, py);
    var r = rng(seed || 7), out = new Float32Array(SHAPE_N * 3), n = hits.length / 2;
    if (!n) return out;
    for (var i = 0; i < SHAPE_N; i++) {
      var k = (r() * n) | 0;
      out[i * 3] = (hits[k * 2] + r() * 2 - w / 2) / h;
      out[i * 3 + 1] = -(hits[k * 2 + 1] + r() * 2 - h / 2) / h;
      out[i * 3 + 2] = (r() - 0.5) * 0.04;
    }
    out.box = [w / h, 1];
    return out;
  }

  var FONT = '800 160px "Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif';
  function text(str) {
    var lines = str.split('\n');
    var m = document.createElement('canvas').getContext('2d'); m.font = FONT;
    var wMax = 0; lines.forEach(function (l) { wMax = Math.max(wMax, m.measureText(l).width); });
    var lh = 170, w = Math.ceil(wMax + 40), h = lh * lines.length + 30;
    return sampleDrawing(w, h, function (x) {
      x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
      lines.forEach(function (l, i) { x.fillText(l, w / 2, 15 + lh * (i + 0.5)); });
    }, str.length * 31);
  }

  // Fill an array of points from a callback that writes one point per call.
  function gen(seed, fn, box) {
    var r = rng(seed), out = new Float32Array(SHAPE_N * 3), p = [0, 0, 0];
    for (var i = 0; i < SHAPE_N; i++) { fn(r, p, i); out[i * 3] = p[0]; out[i * 3 + 1] = p[1]; out[i * 3 + 2] = p[2]; }
    out.box = box || [2, 2];
    return out;
  }

  var shapes = {
    // A hotel: 7 floors, 7 rooms per side, 4 sides = 196 rooms, each a small lit window.
    hotel: function () {
      return gen(11, function (r, p) {
        var side = (r() * 4) | 0, col = (r() * 7) | 0, floor = (r() * 7) | 0;
        var edge = r() < 0.12;
        var u, v;
        if (edge) { u = r() * 2 - 1; v = (r() < 0.5 ? -1 : 1) * 1.0; if (r() < 0.5) { var t = u; u = (r() < 0.5 ? -1 : 1); v = t * 1.0; } }
        else { u = -1 + (col + 0.5) * (2 / 7) + (r() - 0.5) * 0.17; v = -1 + (floor + 0.5) * (2 / 7) + (r() - 0.5) * 0.15; }
        var y = v * 1.0, a = u * 0.6;
        if (side === 0) { p[0] = a; p[2] = 0.6; } else if (side === 1) { p[0] = 0.6; p[2] = -a; }
        else if (side === 2) { p[0] = -a; p[2] = -0.6; } else { p[0] = -0.6; p[2] = a; }
        p[1] = y;
      }, [1.9, 3.0]);
    },
    // A globe with shipping routes.
    globe: function () {
      var routes = [], rr = rng(5);
      for (var k = 0; k < 9; k++) routes.push([rr() * Math.PI * 2, (rr() - 0.5) * 2, rr() * Math.PI * 2, (rr() - 0.5) * 2]);
      function sph(lon, z) { var s = Math.sqrt(1 - z * z); return [Math.cos(lon) * s, z, Math.sin(lon) * s]; }
      return gen(21, function (r, p, i) {
        if (i % 3 === 0) { // routes: arcs lifted above the surface
          var R = routes[i % routes.length], t = r();
          var a = sph(R[0], R[1]), b = sph(R[2], R[3]);
          var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
          var l = Math.sqrt(x * x + y * y + z * z) || 1, lift = 1 + 0.35 * Math.sin(Math.PI * t);
          p[0] = x / l * lift; p[1] = y / l * lift; p[2] = z / l * lift;
        } else {
          var zz = r() * 2 - 1, lon = r() * Math.PI * 2, s = Math.sqrt(1 - zz * zz);
          p[0] = Math.cos(lon) * s; p[1] = zz; p[2] = Math.sin(lon) * s;
        }
      }, [2.4, 2.4]);
    },
    // A small neural network: four layers of nodes and the links between them.
    network: function () {
      var layers = [4, 7, 7, 3], nodes = [], rr = rng(9);
      layers.forEach(function (n, li) {
        for (var j = 0; j < n; j++) nodes.push({ l: li, x: -1.2 + li * 0.8, y: (j - (n - 1) / 2) * 0.32, z: (rr() - 0.5) * 0.5 });
      });
      var links = [];
      nodes.forEach(function (a) { nodes.forEach(function (b) { if (b.l === a.l + 1) links.push([a, b]); }); });
      return gen(31, function (r, p, i) {
        if (i % 2 === 0) { var n = nodes[(r() * nodes.length) | 0], q = r() * 6.28, rad = r() * 0.07; p[0] = n.x + Math.cos(q) * rad; p[1] = n.y + Math.sin(q) * rad; p[2] = n.z + (r() - 0.5) * 0.06; }
        else { var L = links[(r() * links.length) | 0], t = r(); p[0] = L[0].x + (L[1].x - L[0].x) * t; p[1] = L[0].y + (L[1].y - L[0].y) * t; p[2] = L[0].z + (L[1].z - L[0].z) * t; }
      }, [2.6, 2.3]);
    },
    // A house with solar panels on the roof.
    house: function () {
      return sampleDrawing(560, 480, function (x) {
        x.lineWidth = 14; x.lineJoin = 'round';
        x.beginPath(); x.moveTo(60, 230); x.lineTo(280, 50); x.lineTo(500, 230); x.stroke();
        x.strokeRect(105, 225, 350, 230);
        x.fillRect(240, 320, 80, 135);
        x.fillRect(140, 270, 60, 50); x.fillRect(360, 270, 60, 50);
        // panels on the left roof slope
        x.save(); x.translate(170, 140); x.rotate(-Math.atan2(180, 220));
        for (var a = 0; a < 4; a++) for (var b = 0; b < 2; b++) x.fillRect(-60 + a * 38, -6 + b * 30, 32, 24);
        x.restore();
      }, 41);
    },
    eye: function () {
      return sampleDrawing(620, 360, function (x) {
        x.lineWidth = 12;
        x.beginPath(); x.moveTo(30, 180); x.quadraticCurveTo(310, -60, 590, 180); x.quadraticCurveTo(310, 420, 30, 180); x.stroke();
        x.lineWidth = 16; x.beginPath(); x.arc(310, 180, 92, 0, Math.PI * 2); x.stroke();
        x.beginPath(); x.arc(310, 180, 44, 0, Math.PI * 2); x.fill();
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(332, 160, 14, 0, Math.PI * 2); x.fill();
      }, 51);
    },
    // A git history: a trunk with branches and merge commits.
    tree: function () {
      var segs = [], dots = [], rr = rng(13);
      function grow(x, y, z, ang, len, depth) {
        var x2 = x + Math.sin(ang) * len, y2 = y + Math.cos(ang) * len, z2 = z + (rr() - 0.5) * 0.15;
        segs.push([x, y, z, x2, y2, z2]); dots.push([x2, y2, z2]);
        if (depth > 0) { grow(x2, y2, z2, ang - 0.38 - rr() * 0.25, len * 0.74, depth - 1); grow(x2, y2, z2, ang + 0.38 + rr() * 0.25, len * 0.74, depth - 1); if (rr() < 0.4) grow(x2, y2, z2, ang + (rr() - 0.5) * 0.3, len * 0.6, depth - 2); }
      }
      grow(0, -1.25, 0, 0, 0.7, 5);
      return gen(61, function (r, p, i) {
        if (i % 4 === 0) { var d = dots[(r() * dots.length) | 0], q = r() * 6.28, rad = r() * 0.045; p[0] = d[0] + Math.cos(q) * rad; p[1] = d[1] + Math.sin(q) * rad; p[2] = d[2]; }
        else { var s = segs[(r() * segs.length) | 0], t = r(); p[0] = s[0] + (s[3] - s[0]) * t; p[1] = s[1] + (s[4] - s[1]) * t; p[2] = s[2] + (s[5] - s[2]) * t; }
      }, [2.8, 2.6]);
    },
    // A 2×4 brick with studs.
    brick: function () {
      var Wd = 1.6, Dp = 0.8, Hh = 0.55;
      return gen(71, function (r, p) {
        if (r() < 0.3) { // studs
          var sx = (r() * 4) | 0, sz = (r() * 2) | 0, q = r() * 6.28, top = r() < 0.4;
          var rad = top ? Math.sqrt(r()) * 0.13 : 0.13;
          p[0] = -Wd / 2 + (sx + 0.5) * (Wd / 4) + Math.cos(q) * rad; p[2] = -Dp / 2 + (sz + 0.5) * (Dp / 2) + Math.sin(q) * rad;
          p[1] = Hh / 2 + (top ? 0.12 : r() * 0.12);
        } else {
          var f = (r() * 6) | 0, u = r() - 0.5, v = r() - 0.5;
          if (f < 2) { p[0] = u * Wd; p[1] = v * Hh; p[2] = (f ? 0.5 : -0.5) * Dp; }
          else if (f < 4) { p[0] = (f === 2 ? 0.5 : -0.5) * Wd; p[1] = v * Hh; p[2] = u * Dp; }
          else { p[0] = u * Wd; p[1] = (f === 4 ? 0.5 : -0.5) * Hh; p[2] = v * Dp; }
        }
        p[1] -= 0.05;
      }, [1.9, 1.3]);
    },
    // A knowledge graph: nodes in a sphere, each linked to its nearest neighbours.
    graph: function () {
      var rr = rng(17), nodes = [], links = [];
      for (var k = 0; k < 46; k++) { var z = rr() * 2 - 1, lon = rr() * 6.28, s = Math.sqrt(1 - z * z), rad = 0.45 + rr() * 0.6; nodes.push([Math.cos(lon) * s * rad, z * rad, Math.sin(lon) * s * rad]); }
      nodes.forEach(function (a, ia) {
        var near = nodes.map(function (b, ib) { return [ib, (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2])]; })
          .sort(function (m, n) { return m[1] - n[1]; }).slice(1, 4);
        near.forEach(function (nb) { links.push([a, nodes[nb[0]]]); });
      });
      return gen(81, function (r, p, i) {
        if (i % 3 === 0) { var n = nodes[(r() * nodes.length) | 0], q = r() * 6.28, w = r() * 6.28, rad = r() * 0.05; p[0] = n[0] + Math.cos(q) * Math.sin(w) * rad; p[1] = n[1] + Math.sin(q) * Math.sin(w) * rad; p[2] = n[2] + Math.cos(w) * rad; }
        else { var L = links[(r() * links.length) | 0], t = r(); p[0] = L[0][0] + (L[1][0] - L[0][0]) * t; p[1] = L[0][1] + (L[1][1] - L[0][1]) * t; p[2] = L[0][2] + (L[1][2] - L[0][2]) * t; }
      }, [2.3, 2.3]);
    },
    // A tilted ring of light, for the numbers.
    ring: function () {
      return gen(91, function (r, p) {
        var a = r() * Math.PI * 2, rad = 1 + (r() - 0.5) * (r() < 0.8 ? 0.08 : 0.5), th = (r() - 0.5) * 0.05;
        p[0] = Math.cos(a) * rad; p[2] = Math.sin(a) * rad; p[1] = th;
        var tilt = 1.1, y = p[1] * Math.cos(tilt) - p[2] * Math.sin(tilt), z = p[1] * Math.sin(tilt) + p[2] * Math.cos(tilt); p[1] = y; p[2] = z;
      }, [2.3, 1.4]);
    },
    // A spiral galaxy, for the reading sections.
    galaxy: function () {
      return gen(101, function (r, p) {
        var arm = (r() * 3) | 0, t = Math.pow(r(), 0.7), a = t * 7 + arm * (Math.PI * 2 / 3), rad = t * 1.2 + 0.05, sc = (1 - t) * 0.06 + 0.08;
        p[0] = Math.cos(a) * rad + (r() - 0.5) * sc * 2; p[2] = Math.sin(a) * rad + (r() - 0.5) * sc * 2; p[1] = (r() - 0.5) * 0.1 * (1 - t);
        var tilt = 1.15, y = p[1] * Math.cos(tilt) - p[2] * Math.sin(tilt), z = p[1] * Math.sin(tilt) + p[2] * Math.cos(tilt); p[1] = y; p[2] = z;
      }, [2.6, 1.4]);
    }
  };

  function shapeFor(spec) {
    if (spec.indexOf('text:') === 0) {
      var s = spec.slice(5).replace(/\\n/g, '\n');
      if (small && s.indexOf(' ') > 0 && s.indexOf('\n') < 0 && s.length > 8) s = s.replace(' ', '\n');
      return text(s);
    }
    return (shapes[spec] || shapes.galaxy)();
  }

  /* ---------- layout: where a scene's shape sits on screen ---------- */
  // World units: the screen is 2 units high (y from -1 to 1) and 2*aspect wide at z = 0.
  function layoutFor(el) {
    var place = el.getAttribute('data-place') || 'center';
    var wide = aspect > 1.15;
    var cx = 0, cy = 0, bw, bh;
    if (place === 'side' && wide) { cx = aspect * 0.48; cy = 0; bw = aspect * 0.78; bh = 1.25; }
    else if (place === 'side') { cx = 0; cy = 0.5; bw = aspect * 1.6; bh = 0.72; }
    else if (place === 'top') { cx = 0; cy = wide ? 0.32 : 0.56; bw = aspect * (wide ? 1.55 : 1.8); bh = wide ? 0.75 : 0.6; }
    else { cx = 0; cy = 0; bw = aspect * 1.7; bh = 1.6; }
    return { cx: cx, cy: cy, bw: bw, bh: bh };
  }

  /* ---------- particle state ---------- */
  var pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), tgt = new Float32Array(N * 3);
  var world = new Float32Array(N * 3), seeds = new Float32Array(N * 2), stiff = new Float32Array(N);
  var dustHome = new Float32Array(DUST * 3);
  (function init() {
    var r = rng(1234);
    for (var i = 0; i < N; i++) {
      // start far away, all around, so the swarm flies in
      var z = r() * 2 - 1, lon = r() * 6.28, s = Math.sqrt(1 - z * z), rad = 4 + r() * 5;
      pos[i * 3] = Math.cos(lon) * s * rad; pos[i * 3 + 1] = z * rad; pos[i * 3 + 2] = Math.sin(lon) * s * rad - 1;
      seeds[i * 2] = r(); seeds[i * 2 + 1] = i >= SHAPE_N ? 1 : 0;
      stiff[i] = 0.012 + r() * 0.03;
    }
    for (var d = 0; d < DUST; d++) { dustHome[d * 3] = (r() - 0.5) * 7; dustHome[d * 3 + 1] = (r() - 0.5) * 3.2; dustHome[d * 3 + 2] = (r() - 0.5) * 4 - 0.5; }
  })();

  var cache = {}, center = [0, 0], centerT = [0, 0], scale = 1, scaleT = 1;
  var colA = [0.3, 0.8, 1], colB = [0.55, 0.36, 0.96], colAT = colA.slice(), colBT = colB.slice();
  var dim = 1, dimT = 1, spin = 0, spinT = 0.18, mode = 'sway', current = null;

  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  function setScene(el, burst) {
    current = el;
    var spec = el.getAttribute('data-shape') || 'galaxy';
    var pts = cache[spec] || (cache[spec] = shapeFor(spec));
    var L = layoutFor(el), box = pts.box || [2, 2];
    scaleT = Math.min(L.bw / box[0], L.bh / box[1]);
    centerT = [L.cx, L.cy];
    for (var i = 0; i < SHAPE_N * 3; i++) tgt[i] = pts[i];
    mode = spec.indexOf('text:') === 0 || spec === 'house' || spec === 'eye' || spec === 'tree' ? 'sway' : 'spin';
    colAT = hex(el.getAttribute('data-c1') || '#4cc9ff');
    colBT = hex(el.getAttribute('data-c2') || '#8b5cf6');
    dimT = parseFloat(el.getAttribute('data-dim') || '1');
    if (burst && !reduce) {
      var r = Math.random;
      for (var j = 0; j < SHAPE_N; j++) { vel[j * 3] += (r() - 0.5) * 0.09; vel[j * 3 + 1] += (r() - 0.5) * 0.09; vel[j * 3 + 2] += (r() - 0.5) * 0.12; }
    }
    if (reduce) { snap(); draw(0); }
  }

  function snap() {
    center = centerT.slice(); scale = scaleT; colA = colAT.slice(); colB = colBT.slice(); dim = dimT;
    for (var i = 0; i < SHAPE_N * 3; i++) pos[i] = tgt[i];
    for (var d = 0; d < DUST * 3; d++) pos[SHAPE_N * 3 + d] = dustHome[d];
  }

  /* ---------- WebGL ---------- */
  var VS = 'attribute vec3 aPos;attribute vec2 aSeed;uniform float uAspect,uDpr,uTime,uSize,uDim;uniform vec3 uA,uB;varying vec3 vCol;varying float vAl;' +
    'void main(){float D=4.0;float z=max(D-aPos.z,0.6);float k=D/z;vec2 s=aPos.xy*k;gl_Position=vec4(s.x/uAspect,s.y,0.0,1.0);' +
    'float tw=0.7+0.3*sin(uTime*1.7+aSeed.x*60.0);float dust=aSeed.y;' +
    'gl_PointSize=uSize*uDpr*k*(0.55+aSeed.x*0.9)*mix(2.6,1.6,dust);' +
    'vCol=mix(uA,uB,smoothstep(0.15,0.85,aSeed.x));vAl=tw*mix(1.25*uDim,0.4,dust)*clamp(k*0.9,0.2,1.5);}';
  var FS = 'precision mediump float;varying vec3 vCol;varying float vAl;void main(){vec2 c=gl_PointCoord-0.5;float d=length(c);float core=smoothstep(0.2,0.0,d);float halo=exp(-d*d*22.0)*0.55;vec3 c2=mix(vCol,vec3(1.0),core*0.55);gl_FragColor=vec4(c2*(core+halo)*vAl,1.0);}';
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { root.classList.remove('gl'); root.classList.add('no-gl'); window.Cinema = { ready: false }; return; }
  gl.useProgram(prog);
  var bPos = gl.createBuffer(), bSeed = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bSeed); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  var aSeed = gl.getAttribLocation(prog, 'aSeed'); gl.enableVertexAttribArray(aSeed); gl.vertexAttribPointer(aSeed, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferData(gl.ARRAY_BUFFER, world, gl.DYNAMIC_DRAW);
  var aPos = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
  var U = {}; ['uAspect', 'uDpr', 'uTime', 'uSize', 'uDim', 'uA', 'uB'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
  gl.clearColor(0.016, 0.02, 0.035, 1);

  function resize() {
    var w = innerWidth, h = innerHeight;
    var changed = Math.abs(w / h - aspect) > 0.08 || w !== W;
    W = w; H = h; aspect = w / h;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (changed && current) setScene(current, false);
  }

  var mouse = [0, 0], mouseS = [0, 0];
  addEventListener('pointermove', function (e) { mouse[0] = e.clientX / W * 2 - 1; mouse[1] = e.clientY / H * 2 - 1; }, { passive: true });

  var t0 = performance.now(), last = t0;
  function draw(now) {
    var t = (now - t0) / 1000;
    var L = 0.05;
    center[0] += (centerT[0] - center[0]) * L; center[1] += (centerT[1] - center[1]) * L;
    scale += (scaleT - scale) * L; dim += (dimT - dim) * L;
    for (var c = 0; c < 3; c++) { colA[c] += (colAT[c] - colA[c]) * 0.04; colB[c] += (colBT[c] - colB[c]) * 0.04; }
    mouseS[0] += (mouse[0] - mouseS[0]) * 0.05; mouseS[1] += (mouse[1] - mouseS[1]) * 0.05;
    spin = mode === 'spin' ? t * 0.22 : Math.sin(t * 0.5) * 0.16;
    var ry = spin + mouseS[0] * 0.35, rx = mouseS[1] * 0.2 + (mode === 'spin' ? 0.12 : 0);
    var cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    var i, j, x, y, z, dx;
    if (!reduce) {
      for (i = 0; i < SHAPE_N; i++) {
        j = i * 3; var k = stiff[i];
        for (var a = 0; a < 3; a++) { dx = tgt[j + a] - pos[j + a]; vel[j + a] = (vel[j + a] + dx * k) * 0.9; pos[j + a] += vel[j + a]; }
      }
      for (i = SHAPE_N; i < N; i++) {
        j = i * 3; var d = (i - SHAPE_N) * 3, ph = seeds[i * 2] * 50;
        for (var b = 0; b < 3; b++) { dx = dustHome[d + b] + Math.sin(t * 0.15 + ph + b * 2) * 0.25 - pos[j + b]; vel[j + b] = (vel[j + b] + dx * 0.004) * 0.94; pos[j + b] += vel[j + b]; }
      }
    }
    for (i = 0; i < SHAPE_N; i++) {
      j = i * 3; var sh2 = reduce ? 0 : 0.006;
      x = pos[j] * scale + Math.sin(t * 1.3 + seeds[i * 2] * 40) * sh2; y = pos[j + 1] * scale + Math.cos(t * 1.1 + seeds[i * 2] * 30) * sh2; z = pos[j + 2] * scale;
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      var y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      world[j] = x1 + center[0]; world[j + 1] = y1 + center[1]; world[j + 2] = z2;
    }
    for (i = SHAPE_N; i < N; i++) { j = i * 3; world[j] = pos[j] + mouseS[0] * 0.1; world[j + 1] = pos[j + 1] - mouseS[1] * 0.06; world[j + 2] = pos[j + 2]; }
    gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, world);
    gl.uniform1f(U.uAspect, aspect); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uSize, small ? 2.6 : 2.4); gl.uniform1f(U.uDim, dim);
    gl.uniform3fv(U.uA, colA); gl.uniform3fv(U.uB, colB);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
    last = now;
  }
  function loop(now) { draw(now); requestAnimationFrame(loop); }

  /* ---------- scenes follow the scroll ---------- */
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene[data-shape]'));
  function pick() {
    var mid = innerHeight * 0.5, best = scenes[0];
    for (var i = 0; i < scenes.length; i++) { var r = scenes[i].getBoundingClientRect(); if (r.top <= mid) best = scenes[i]; }
    return best;
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var s = pick();
      if (s && s !== current) { setScene(s, true); document.dispatchEvent(new CustomEvent('scenechange', { detail: s })); }
    });
  }

  resize();
  setScene(pick() || scenes[0], false);
  addEventListener('resize', resize);
  addEventListener('scroll', onScroll, { passive: true });
  if (reduce) { snap(); draw(performance.now()); addEventListener('resize', function () { snap(); draw(performance.now()); }); }
  else requestAnimationFrame(loop);

  window.Cinema = { ready: true, refresh: onScroll };
})();
