/* Expert Fence Supply — rotatable 3D product viewer (plain WebGL, no libraries).
   Adds a "View in 3D" button to every product dialog that has a model below. */
(function () {
  'use strict';
  var script = document.currentScript;
  var BASE = script ? script.src.replace(/assets\/js\/supply-3d\.js.*$/, '') : '';
  var ES = (document.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
  var TXT = ES
    ? { btn: 'Ver en 3D', photo: 'Ver foto', hint: 'Arrastre para girar · rueda o pellizque para acercar', badge: '3D', load: 'Cargando 3D…', fail: 'Su navegador no puede mostrar 3D.' }
    : { btn: 'View in 3D', photo: 'View photo', hint: 'Drag to rotate · scroll or pinch to zoom', badge: '3D', load: 'Loading 3D…', fail: 'Your browser cannot show 3D.' };

  /* ---------- product models (inches) ---------- */
  var END = { pine: [0.86, 0.78, 0.58], cedar: [0.80, 0.56, 0.40], clear: [0.70, 0.56, 0.45], post: [0.74, 0.70, 0.54] };
  var T = function (n) { return 'assets/img/3d/' + n; };
  var M = {
    'pt-1x6x6':  { kind: 'board', w: 5.5, t: 0.75, l: 72, tex: T('pt-1x6x6.jpg'), end: END.pine },
    'pt-1x4x8':  { kind: 'board', w: 3.5, t: 0.75, l: 96, tex: T('pt-1x4x8.jpg'), end: END.pine },
    'pt-2x4x8':  { kind: 'board', w: 3.5, t: 1.5,  l: 96, tex: T('pt-2x4x8.jpg'), end: END.pine },
    'wrc-1x6x6': { kind: 'board', w: 5.5, t: 0.75, l: 72, tex: T('wrc-1x6x6.jpg'), end: END.cedar },
    'wrc-1x4x8': { kind: 'board', w: 3.5, t: 0.75, l: 96, tex: T('wrc-1x4x8.jpg'), end: END.cedar },
    'wrc-2x4x8': { kind: 'board', w: 3.5, t: 1.5,  l: 96, tex: T('wrc-2x4x8.jpg'), end: END.cedar },
    'wrcc-1x6x6':{ kind: 'board', w: 5.5, t: 0.75, l: 72, tex: T('wrcc-1x6x6.jpg'), end: END.clear },
    'wrcc-1x4x8':{ kind: 'board', w: 3.5, t: 0.75, l: 96, tex: T('wrcc-1x4x8.jpg'), end: END.clear },
    'wrcc-2x2-picket': { kind: 'post', w: 1.5, l: 14, top: 'pyramid', tex: T('wrcc-2x2-front.jpg'), tex2: T('wrcc-2x2-side.jpg'), end: END.clear, view: 'top' },
    'pt-post-4x4x8':  { kind: 'post', w: 3.5, l: 96,  top: 'flat', tex: T('post-4x4x8.jpg'),  end: END.post },
    'pt-post-4x4x10': { kind: 'post', w: 3.5, l: 120, top: 'flat', tex: T('post-4x4x10.jpg'), end: END.post },
    'pt-post-4x4x12': { kind: 'post', w: 3.5, l: 144, top: 'flat', tex: T('post-4x4x12.jpg'), end: END.post },
    'pt-post-6x6x8':  { kind: 'post', w: 5.5, l: 96,  top: 'flat', tex: T('post-6x6x8.jpg'),  end: END.post },
    'pt-post-6x6x10': { kind: 'post', w: 5.5, l: 120, top: 'flat', tex: T('post-6x6x10.jpg'), end: END.post },
    'pt-post-6x6x12': { kind: 'post', w: 5.5, l: 144, top: 'flat', tex: T('post-6x6x12.jpg'), end: END.post },
    'cut-fg-post-4x4': { kind: 'post', w: 3.5, l: 36, top: 'gothic', tex: T('post-4x4x10.jpg'), end: END.post, view: 'top' },
    'cut-fg-post-6x6': { kind: 'post', w: 5.5, l: 42, top: 'gothic', tex: T('post-6x6x10.jpg'), end: END.post, view: 'top' },
    'cut-fg-neck-1x6':   { kind: 'cutpair', w: 5.5, t: 0.75, l: 30, cut: 'neck',  tex: [T('pt-1x6x6.jpg'), T('wrc-1x6x6.jpg')], end: [END.pine, END.cedar] },
    'cut-fg-noneck-1x6': { kind: 'cutpair', w: 5.5, t: 0.75, l: 30, cut: 'plain', tex: [T('pt-1x6x6.jpg'), T('wrc-1x6x6.jpg')], end: [END.pine, END.cedar] },
    'cut-fg-neck-1x4':   { kind: 'cutpair', w: 3.5, t: 0.75, l: 24, cut: 'neck',  tex: [T('pt-1x4x8.jpg'), T('wrc-1x4x8.jpg')], end: [END.pine, END.cedar] },
    'cut-fg-noneck-1x4': { kind: 'cutpair', w: 3.5, t: 0.75, l: 24, cut: 'plain', tex: [T('pt-1x4x8.jpg'), T('wrc-1x4x8.jpg')], end: [END.pine, END.cedar] },
    'hw-th-8':  { kind: 'plate', size: 8,  t: 0.14, tex: T('t-hinge.png') },
    'hw-th-10': { kind: 'plate', size: 10, t: 0.15, tex: T('t-hinge.png') },
    'hw-th-12': { kind: 'plate', size: 12, t: 0.16, tex: T('t-hinge.png') },
    'hw-thumb-latch': { kind: 'plate', size: 9, t: 0.3, tex: T('thumb-latch.png') },
    'vy-gate-hinge':  { kind: 'plate', size: 6, t: 0.5, tex: T('vinyl-gate-hinge.png') }
  };

  /* ---------- geometry ---------- */
  function Group(tex, tint, color, cut) { return { tex: tex || null, tint: tint || [1, 1, 1], color: color || [1, 1, 1], cut: cut || 0, p: [], n: [], t: [] }; }
  function tri(g, a, b, c, ta, tb, tc, nn) {
    var n = nn;
    if (!n) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      var L = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / L, n[1] / L, n[2] / L];
    }
    [a, b, c].forEach(function (v) { g.p.push(v[0], v[1], v[2]); g.n.push(n[0], n[1], n[2]); });
    [ta, tb, tc].forEach(function (v) { g.t.push(v[0], v[1]); });
  }
  function quad(g, a, b, c, d, ta, tb, tc, td, nn) { tri(g, a, b, c, ta, tb, tc, nn); tri(g, a, c, d, ta, tc, td, nn); }

  // flat board (box): x width, y length, z thickness
  function board(m, ox, texName, end) {
    var w = m.w / 2, l = m.l / 2, d = m.t / 2, gs = [];
    var face = Group(texName), side = Group(texName, [0.86, 0.86, 0.86]), ends = Group(null, null, end);
    function P(x, y, z) { return [x + (ox || 0), y, z]; }
    quad(face, P(-w, -l, d), P(w, -l, d), P(w, l, d), P(-w, l, d), [0, 1], [1, 1], [1, 0], [0, 0], [0, 0, 1]);
    quad(face, P(w, -l, -d), P(-w, -l, -d), P(-w, l, -d), P(w, l, -d), [0, 1], [1, 1], [1, 0], [0, 0], [0, 0, -1]);
    quad(side, P(w, -l, d), P(w, -l, -d), P(w, l, -d), P(w, l, d), [0.4, 1], [0.6, 1], [0.6, 0], [0.4, 0], [1, 0, 0]);
    quad(side, P(-w, -l, -d), P(-w, -l, d), P(-w, l, d), P(-w, l, -d), [0.4, 1], [0.6, 1], [0.6, 0], [0.4, 0], [-1, 0, 0]);
    quad(ends, P(-w, l, d), P(w, l, d), P(w, l, -d), P(-w, l, -d), [0, 0], [0, 0], [0, 0], [0, 0], [0, 1, 0]);
    quad(ends, P(-w, -l, -d), P(w, -l, -d), P(w, -l, d), P(-w, -l, d), [0, 0], [0, 0], [0, 0], [0, 0], [0, -1, 0]);
    gs.push(face, side, ends); return gs;
  }

  // French Gothic board profile (x from centre, y down from the tip), same as the product images
  function cutProfile(kind, W) {
    var h = W / 2, pts = [], i, t, P, end;
    if (kind === 'plain') {
      P = 1.05 * W;
      for (i = 0; i <= 40; i++) { t = i / 40; pts.push([h * (1 - Math.pow(1 - t, 1.7)), t * P]); }
      end = P;
    } else {
      P = 1.0 * W;
      for (i = 0; i <= 36; i++) { t = i / 36; pts.push([h * (1 - Math.pow(1 - t, 1.6)), t * P]); }
      pts.push([0.33 * W, P + 0.16 * W]);
      for (i = 1; i <= 10; i++) { t = i / 10; pts.push([0.33 * W + (h - 0.33 * W) * Math.sin(t * Math.PI / 2), P + 0.16 * W + t * 0.2 * W]); }
      end = P + 0.36 * W;
    }
    return { pts: pts, end: end };
  }
  function area(poly) { var a = 0; for (var i = 0; i < poly.length; i++) { var p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
  function earcut(poly) { // simple ear clipping, poly CCW
    var idx = poly.map(function (_, i) { return i; }), out = [], guard = 0;
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    function inside(p, a, b, c) { return cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0; }
    while (idx.length > 3 && guard++ < 10000) {
      var found = false;
      for (var i = 0; i < idx.length; i++) {
        var ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
        var a = poly[ia], b = poly[ib], c = poly[ic];
        if (cross(a, b, c) <= 1e-9) continue;
        var ok = true;
        for (var j = 0; j < idx.length && ok; j++) { var k = idx[j]; if (k !== ia && k !== ib && k !== ic && inside(poly[k], a, b, c)) ok = false; }
        if (ok) { out.push([ia, ib, ic]); idx.splice(i, 1); found = true; break; }
      }
      if (!found) break;
    }
    if (idx.length === 3) out.push(idx.slice());
    return out;
  }
  function cutBoard(m, ox, texName, end) {
    var W = m.w, L = m.l, d = m.t / 2, top = L / 2, pr = cutProfile(m.cut, W);
    var right = pr.pts.map(function (p) { return [p[0], top - p[1]]; });
    right.push([W / 2, top - pr.end]); right.push([W / 2, -top]);
    var left = right.slice(1).reverse().map(function (p) { return [-p[0], p[1]]; });
    var raw = right.concat(left), poly = [];
    raw.forEach(function (q) { var l = poly[poly.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-4) poly.push(q); });
    if (Math.hypot(poly[0][0] - poly[poly.length - 1][0], poly[0][1] - poly[poly.length - 1][1]) < 1e-4) poly.pop();
    for (var ci = poly.length - 1; ci >= 0 && poly.length > 3; ci--) { // drop collinear points
      var pa = poly[(ci + poly.length - 1) % poly.length], pb = poly[ci], pc = poly[(ci + 1) % poly.length];
      if (Math.abs((pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0])) < 1e-7) poly.splice(ci, 1);
    }
    if (area(poly) < 0) poly.reverse();
    var face = Group(texName), side = Group(texName, [0.86, 0.86, 0.86]), ends = Group(null, null, end);
    var uv = function (p) { return [(p[0] + W / 2) / W, (top - p[1]) / L * 0.42]; };
    var V = function (p, z) { return [p[0] + ox, p[1], z]; };
    earcut(poly).forEach(function (t) {
      var a = poly[t[0]], b = poly[t[1]], c = poly[t[2]];
      tri(face, V(a, d), V(b, d), V(c, d), uv(a), uv(b), uv(c), [0, 0, 1]);
      tri(face, V(a, -d), V(c, -d), V(b, -d), uv(a), uv(c), uv(b), [0, 0, -1]);
    });
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < 1e-6) continue;
      var n = [dy / len, -dx / len, 0], g = Math.abs(dy) / len > 0.9 ? side : ends;
      quad(g, V(a, d), V(a, -d), V(b, -d), V(b, d), [0.45, uv(a)[1]], [0.55, uv(a)[1]], [0.55, uv(b)[1]], [0.45, uv(b)[1]], n);
    }
    return [face, side, ends];
  }

  // square post: lofted sides with flat / pyramid / French Gothic (corner notches) top
  function post(m) {
    var H = m.w / 2, L = m.l, base = -L / 2, ah, y0, top = m.top;
    if (top === 'gothic') ah = 1.95 * H; else if (top === 'pyramid') ah = 1.15 * H; else ah = 0;
    y0 = L / 2 - ah;                                     // shoulder height
    var R = 2.4 * H, nr = 0.30 * H, ny = y0 - nr * 1.3;  // gothic radius, notch radius/centre
    function hw(y) {
      if (y <= y0) return H;
      var s = y - y0;
      if (top === 'pyramid') return H * Math.max(0, 1 - s / ah);
      var x = (H - R) + Math.sqrt(Math.max(0, R * R - s * s)); return Math.max(0, x);
    }
    var levels = [base];
    var nseg = 24, i;
    for (i = 1; i <= nseg; i++) levels.push(base + (y0 - (top === 'gothic' ? nr * 3 : 0) - base) * i / nseg);
    if (top === 'gothic') for (i = 1; i <= 16; i++) levels.push(ny - nr * 1.5 + (nr * 3) * i / 16);
    if (ah > 0) for (i = 1; i <= 28; i++) levels.push(y0 + ah * Math.pow(i / 28, 0.9) * 0.999);
    levels = levels.filter(function (v, k, a) { return k === 0 || v > a[k - 1] + 1e-4; });
    var S = 10;
    var corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; // front (+z) side runs corner0->corner1
    var groups = [];
    for (var f = 0; f < 4; f++) {
      var tn = (m.tex2 && f % 2 === 1) ? m.tex2 : m.tex;
      var g = Group(tn, f % 2 ? [0.92, 0.92, 0.92] : [1, 1, 1]); groups.push(g);
      var A = corners[(f + 3) % 4], B = corners[f];
      var ring = function (y) {
        var h = hw(y), out = [];
        for (var s = 0; s <= S; s++) {
          var u = s / S, x = (A[0] + (B[0] - A[0]) * u) * h, z = (A[1] + (B[1] - A[1]) * u) * h;
          if (top === 'gothic') {
            var dy = (y - ny) / nr;
            if (Math.abs(dy) < 1) {
              var dc = Math.min(u, 1 - u) * 2 * h, depth = nr * Math.sqrt(1 - dy * dy);
              var pull = Math.max(0, depth * 1.15 - dc * 0.55);
              if (pull > 0) { var L2 = Math.hypot(x, z) || 1; x -= x / L2 * pull; z -= z / L2 * pull; }
            }
          }
          out.push([x, y, z]);
        }
        return out;
      };
      var prev = ring(levels[0]);
      for (var k = 1; k < levels.length; k++) {
        var cur = ring(levels[k]);
        for (var s2 = 0; s2 < S; s2++) {
          var v0 = (L / 2 - levels[k - 1]) / L, v1 = (L / 2 - levels[k]) / L;
          var a = prev[s2], b = prev[s2 + 1], c = cur[s2 + 1], d = cur[s2];
          if (levels[k] > y0 && ah > 0) {
            var e = END_TINT(m.end);
            tri(e, a, b, c, [0, 0], [0, 0], [0, 0]); tri(e, a, c, d, [0, 0], [0, 0], [0, 0]);
          } else {
            tri(g, a, b, c, [s2 / S, v0], [(s2 + 1) / S, v0], [(s2 + 1) / S, v1]);
            tri(g, a, c, d, [s2 / S, v0], [(s2 + 1) / S, v1], [s2 / S, v1]);
          }
        }
        prev = cur;
      }
    }
    var ends = Group(null, null, m.end), yt = L / 2 - ah, yb = base;
    quad(ends, [-H, yb, -H], [H, yb, -H], [H, yb, H], [-H, yb, H], [0, 0], [0, 0], [0, 0], [0, 0], [0, -1, 0]);
    if (!ah) quad(ends, [-H, yt, H], [H, yt, H], [H, yt, -H], [-H, yt, -H], [0, 0], [0, 0], [0, 0], [0, 0], [0, 1, 0]);
    groups.push(ends);
    if (CAP) groups.push(CAP); CAP = null;
    return groups;
  }
  var CAP = null;
  function END_TINT(col) { if (!CAP) CAP = Group(null, null, col); return CAP; }

  // hardware: photo cut-out with real thickness (stacked layers)
  function plate(m, aspect) {
    var gs = [], w, h;
    if (aspect >= 1) { w = m.size; h = m.size / aspect; } else { h = m.size; w = m.size * aspect; }
    var x = w / 2, y = h / 2, layers = 10;
    for (var i = 0; i <= layers; i++) {
      var z = -m.t / 2 + m.t * i / layers, edge = i > 0 && i < layers;
      var g = Group(m.tex, edge ? [0.45, 0.45, 0.45] : [1, 1, 1], null, 0.5);
      var n = i === 0 ? [0, 0, -1] : [0, 0, 1];
      if (i === 0) quad(g, [x, -y, z], [-x, -y, z], [-x, y, z], [x, y, z], [1, 1], [0, 1], [0, 0], [1, 0], n);
      else quad(g, [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [0, 1], [1, 1], [1, 0], [0, 0], n);
      gs.push(g);
    }
    return gs;
  }

  /* ---------- tiny matrix helpers (column-major) ---------- */
  function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function persp(f, a, n, fa) { var t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]); }
  function rx(r) { var c = Math.cos(r), s = Math.sin(r); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function ry(r) { var c = Math.cos(r), s = Math.sin(r); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rz(r) { var c = Math.cos(r), s = Math.sin(r); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function tr(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }

  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform mat4 mvp;uniform mat4 rot;varying vec3 vn;varying vec2 vt;' +
    'void main(){vn=(rot*vec4(n,0.)).xyz;vt=t;gl_Position=mvp*vec4(p,1.);}';
  var FS = 'precision mediump float;varying vec3 vn;varying vec2 vt;uniform sampler2D tex;uniform float useTex;uniform vec3 tint;uniform vec3 col;uniform float cut;' +
    'void main(){vec4 c=useTex>.5?texture2D(tex,vt)*vec4(tint,1.):vec4(col,1.);if(c.a<cut)discard;vec3 N=normalize(vn);' +
    'vec3 L1=normalize(vec3(.45,.75,.65)),L2=normalize(vec3(-.6,.15,.55));float d=.47+.55*max(dot(N,L1),0.)+.20*max(dot(N,L2),0.);' +
    'float sp=pow(max(dot(N,normalize(L1+vec3(0.,0.,1.))),0.),28.)*.10;gl_FragColor=vec4(c.rgb*d+sp,1.);}';

  function Viewer(box, cfg) {
    var cv = document.createElement('canvas'); box.appendChild(cv);
    var gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false }) || cv.getContext('experimental-webgl');
    if (!gl) { box.querySelector('.v3d-msg').textContent = TXT.fail; return null; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    var loc = {}; ['mvp', 'rot', 'tex', 'useTex', 'tint', 'col', 'cut'].forEach(function (k) { loc[k] = gl.getUniformLocation(pr, k); });
    var aP = gl.getAttribLocation(pr, 'p'), aN = gl.getAttribLocation(pr, 'n'), aT = gl.getAttribLocation(pr, 't');
    gl.enable(gl.DEPTH_TEST);
    var texCache = {}, groups = [], ready = false, dead = false;
    function loadTex(url) {
      if (texCache[url]) return texCache[url];
      var t = gl.createTexture(), img = new Image(), rec = { t: t, ok: false, img: img };
      texCache[url] = rec;
      rec.p = new Promise(function (res) {
        img.onload = function () {
          if (dead) return res();
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          rec.ok = true; res();
        };
        img.onerror = function () { res(); };
      });
      img.src = BASE + url;
      return rec;
    }
    function upload(gs) {
      gs.forEach(function (g) {
        if (!g.p.length) return;
        g.n_ = g.p.length / 3;
        g.bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.bp); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.p), gl.STATIC_DRAW);
        g.bn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.bn); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.n), gl.STATIC_DRAW);
        g.bt = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.bt); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.t), gl.STATIC_DRAW);
        if (g.tex) g.rec = loadTex(g.tex);
        groups.push(g);
      });
    }
    // build model
    var pend = [];
    if (cfg.kind === 'board') upload(board(cfg, 0, cfg.tex, cfg.end));
    else if (cfg.kind === 'cutpair') { var gap = cfg.w * 0.55 + cfg.w / 2; upload(cutBoard(cfg, -gap, cfg.tex[0], cfg.end[0])); upload(cutBoard(cfg, gap, cfg.tex[1], cfg.end[1])); }
    else if (cfg.kind === 'post') upload(post(cfg));
    else if (cfg.kind === 'plate') { var r = loadTex(cfg.tex); pend.push(r.p.then(function () { if (!dead) upload(plate(cfg, r.img.naturalWidth / (r.img.naturalHeight || 1))); })); }
    // bounds
    function bounds() {
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      groups.forEach(function (g) { for (var i = 0; i < g.p.length; i += 3) for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], g.p[i + k]); mx[k] = Math.max(mx[k], g.p[i + k]); } });
      return { c: [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], r: Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2 };
    }
    var long = cfg.kind === 'board' || (cfg.kind === 'post' && cfg.view !== 'top');
    var state = { yaw: -0.6, pitch: 0.28, roll: long ? -0.95 : 0, zoom: 1, auto: true };
    if (cfg.kind === 'plate') { state.yaw = -0.5; state.pitch = 0.35; }
    if (cfg.kind === 'cutpair' || cfg.view === 'top') { state.yaw = -0.55; state.pitch = 0.32; }
    var B = null, raf = 0, last = 0;
    function draw(ts) {
      raf = 0; if (dead) return;
      if (!B && groups.length) B = bounds();
      var dpr = Math.min(window.devicePixelRatio || 1, 2), W = box.clientWidth, H = box.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (B) {
        var dt = last ? Math.min(50, ts - last) : 16; last = ts;
        if (state.auto) state.yaw += dt * 0.00035;
        var fov = 0.6, asp = cv.width / cv.height, fit = B.r / Math.sin(fov / 2) / Math.min(1, asp);
        var rot = mul(rz(state.roll), mul(rx(state.pitch), ry(state.yaw)));
        var model = mul(rot, tr(-B.c[0], -B.c[1], -B.c[2]));
        var view = tr(0, 0, -fit * 1.02 / state.zoom);
        var mvp = mul(persp(fov, asp, fit * 0.02, fit * 4), mul(view, model));
        gl.uniformMatrix4fv(loc.mvp, false, mvp); gl.uniformMatrix4fv(loc.rot, false, rot);
        groups.forEach(function (g) {
          if (g.tex && !(g.rec && g.rec.ok)) return;
          gl.bindBuffer(gl.ARRAY_BUFFER, g.bp); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, g.bn); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, g.bt); gl.enableVertexAttribArray(aT); gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 0, 0);
          gl.uniform1f(loc.useTex, g.tex ? 1 : 0); gl.uniform3fv(loc.tint, g.tint); gl.uniform3fv(loc.col, g.color); gl.uniform1f(loc.cut, g.cut);
          if (g.tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.rec.t); gl.uniform1i(loc.tex, 0); }
          gl.drawArrays(gl.TRIANGLES, 0, g.n_);
        });
        var allOk = groups.every(function (g) { return !g.tex || (g.rec && g.rec.ok); });
        if (allOk) box.classList.add('ok');
      }
      if (!reduce || !B || !box.classList.contains('ok')) loop(); else if (drag) loop();
    }
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) state.auto = false;
    function loop() { if (!raf && !dead) raf = requestAnimationFrame(draw); }
    // interaction
    var drag = null, pts = {}, pinch0 = 0, z0 = 1;
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; drag = [e.clientX, e.clientY]; state.auto = false; box.classList.add('used');
      var ids = Object.keys(pts); if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = state.zoom; } loop(); });
    cv.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return; pts[e.pointerId] = [e.clientX, e.clientY];
      var ids = Object.keys(pts);
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0) state.zoom = Math.max(0.6, Math.min(8, z0 * dd / pinch0)); }
      else if (drag) { state.yaw += (e.clientX - drag[0]) * 0.01; state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch + (e.clientY - drag[1]) * 0.01)); drag = [e.clientX, e.clientY]; }
      loop();
    });
    function up(e) { delete pts[e.pointerId]; if (!Object.keys(pts).length) { drag = null; pinch0 = 0; } }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); state.zoom = Math.max(0.6, Math.min(8, state.zoom * Math.exp(-e.deltaY * 0.0015))); state.auto = false; loop(); }, { passive: false });
    cv.addEventListener('dblclick', function () { state.zoom = 1; state.auto = !reduce; loop(); });
    Promise.all(pend.concat(Object.keys(texCache).map(function (k) { return texCache[k].p; }))).then(function () { loop(); });
    loop();
    return { destroy: function () { dead = true; if (raf) cancelAnimationFrame(raf); var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); cv.remove(); } };
  }

  /* ---------- UI ---------- */
  var css = '.v3d-btn{position:absolute;left:16px;bottom:16px;z-index:3;display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:10px 16px;background:#173d22;color:#a8e07f;font:800 14px/1 Manrope,system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 24px rgba(23,61,34,.3);transition:transform .35s cubic-bezier(.34,1.56,.64,1)}' +
    '.v3d-btn:hover{transform:translateY(-2px) scale(1.04)}.v3d-btn svg{width:18px;height:18px}' +
    '.pmain{position:relative}.v3d{position:absolute;inset:0;z-index:2;background:radial-gradient(ellipse at 50% 88%,rgba(23,61,34,.10),transparent 55%),#fff;touch-action:none;animation:v3dIn .5s ease}' +
    '.v3d canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}.v3d canvas:active{cursor:grabbing}' +
    '.v3d-msg{position:absolute;inset:0;display:grid;place-items:center;font:700 14px Manrope,system-ui,sans-serif;color:#5b7a63;transition:opacity .4s}.v3d.ok .v3d-msg{opacity:0}' +
    '.v3d-hint{position:absolute;left:50%;top:14px;transform:translateX(-50%);background:rgba(255,255,255,.92);border:1px solid #d6ead0;border-radius:999px;padding:7px 14px;font:700 12.5px Manrope,system-ui,sans-serif;color:#2f5d3a;white-space:nowrap;transition:opacity .6s;pointer-events:none}.v3d.used .v3d-hint{opacity:0}' +
    '.v3d .v3d-btn{z-index:4}.p3d-badge{position:absolute;right:14px;bottom:14px;z-index:2;background:#173d22;color:#a8e07f;font:900 11.5px/1 Manrope,system-ui,sans-serif;letter-spacing:.04em;padding:6px 9px;border-radius:8px;box-shadow:0 6px 14px rgba(23,61,34,.25);pointer-events:none}' +
    '@keyframes v3dIn{from{opacity:0}to{opacity:1}}@media(max-width:600px){.v3d-hint{font-size:11.5px;top:10px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/></svg>';
  var active = null;
  function close3d(dlg) { if (active && active.dlg === dlg) { if (active.v) active.v.destroy(); active.box.remove(); active.btn.innerHTML = ICON + TXT.btn; active = null; } }
  function setup() {
    Object.keys(M).forEach(function (id) {
      var dlg = document.getElementById('pdlg-' + id); if (!dlg) return;
      var main = dlg.querySelector('.pmain') || dlg.querySelector('.gal .main'); if (!main || main.querySelector('.v3d-btn')) return;
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'v3d-btn'; btn.innerHTML = ICON + TXT.btn; main.appendChild(btn);
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (active && active.dlg === dlg) { close3d(dlg); return; }
        if (active) close3d(active.dlg);
        var box = document.createElement('div'); box.className = 'v3d';
        box.innerHTML = '<div class="v3d-msg">' + TXT.load + '</div><div class="v3d-hint">' + TXT.hint + '</div>';
        main.insertBefore(box, btn);
        btn.innerHTML = ICON + TXT.photo;
        active = { dlg: dlg, box: box, btn: btn, v: Viewer(box, M[id]) };
      });
      // badge on the product card
      var card = document.querySelector('[data-product="' + id + '"] .pimg');
      if (card && !card.querySelector('.p3d-badge')) { var b = document.createElement('span'); b.className = 'p3d-badge'; b.textContent = TXT.badge; card.appendChild(b); }
    });
    // stop the viewer when a dialog closes
    new MutationObserver(function () { if (active && !active.dlg.classList.contains('open') && getComputedStyle(active.dlg).display === 'none') close3d(active.dlg); })
      .observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class', 'style', 'hidden'] });
    document.addEventListener('click', function (e) { if (active && e.target.closest && e.target.closest('#' + active.dlg.id + ' .close, #' + active.dlg.id + ' .backdrop')) close3d(active.dlg); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && active) close3d(active.dlg); });
  }
  window.EF3D = { models: M, open: function (id) { var d = document.getElementById('pdlg-' + id); var b = d && d.querySelector('.v3d-btn'); if (b) b.click(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
