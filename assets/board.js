/* The 3D board on abidattayi.com. Needs three.js r128. Everything is generated in code: no model files.
   var b = Board(onStep); b.at(i, j, t) blends the camera between two named scenes. */
window.Board = function (onStep) {
  "use strict";
  var canvas = document.getElementById("board"), T = window.THREE;
  if (!canvas || !T) return null;
  var R;
  try { R = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.debug.checkShaderErrors = false; /* asking for the link status stalls the page */
  var small = Math.min(screen.width, screen.height) < 700;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  var scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 2, 400), root = new T.Group(); scene.add(root);

  /* studio lighting: soft boxes reflected in the metal, one key light for shadows */
  function studio() {
    var s = new T.Scene(), m = function (c, i) { return new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }); };
    s.add(new T.Mesh(new T.BoxGeometry(40, 40, 40), m("#8d9094", .13)));
    [[-5, 16, -8, 13, 5, 3.4], [-17, 7, 4, 5, 14, 2.2], [15, 8, -11, 9, 5, 3], [4, 5, 18, 16, 2.4, 1.7]].forEach(function (a) { var p = new T.Mesh(new T.PlaneGeometry(a[3], a[4]), m("#fffaf2", a[5])); p.position.set(a[0], a[1], a[2]); p.lookAt(0, 0, 0); s.add(p); });
    var g = new T.PMREMGenerator(R); scene.environment = g.fromScene(s, .025).texture; g.dispose();
  }
  studio();
  var key = new T.DirectionalLight("#fff4e2", 1.75); key.position.set(-9, 17, -8); key.castShadow = true;
  key.shadow.mapSize.set(small ? 1536 : 2048, small ? 1536 : 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  var sc = key.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 12; sc.bottom = -12; sc.far = 50; scene.add(key);
  var floor = new T.Mesh(new T.PlaneGeometry(48, 42), new T.ShadowMaterial({ opacity: .3 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.5; floor.receiveShadow = true; scene.add(floor);

  /* ---------- helpers ---------- */
  var BW = 20, BD = 13;
  var STD = {};
  function std(c, r, m, o) { /* plain materials are shared, so their meshes can be merged */ var k = c + r + "," + m; return o ? raw(c, r, m, o) : STD[k] || (STD[k] = raw(c, r, m)); }
  function raw(c, r, m, o) { return new T.MeshStandardMaterial(Object.assign({ color: new T.Color(c).convertSRGBToLinear(), roughness: r, metalness: m }, o || {})); }
  var GOLD = std("#e9b765", .24, 1), STEEL = std("#c9ccd0", .3, 1), TIN = std("#d5d7da", .34, 1), EPOXY = std("#17181a", .62, 0), PLASTIC = std("#111214", .5, 0);
  var P = root, PARTS = []; function part() { P = new T.Group(); root.add(P); PARTS.push(P); return P; }
  function mesh(g, m, x, y, z, p) { var o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || P).add(o); return o; }
  function rrect(w, d, r) { var s = new T.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
  function slab(w, h, d, r, b) { b = b || .03; var g = new T.ExtrudeGeometry(rrect(w - 2 * b, d - 2 * b, r), { depth: h - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); return g; }
  function face(w, d, cv, o) { var t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = small ? 4 : 8; var g = new T.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); return [g, new T.MeshStandardMaterial(Object.assign({ map: t, roughness: .6, metalness: 0 }, o || {})), t]; }
  function cv(w, h, f) { var c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }
  function put(f, x, y, z) { var m = new T.Mesh(f[0], f[1]); m.position.set(x, y, z); m.receiveShadow = true; P.add(m); return m; }
  function many(g, m, list) { var i = new T.InstancedMesh(g, m, list.length), o = new T.Object3D(); list.forEach(function (a, k) { o.position.set(a[0], a[1], a[2]); o.rotation.set(0, a[3] || 0, 0); o.updateMatrix(); i.setMatrixAt(k, o.matrix); }); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; /* three only checks the first copy */ P.add(i); return i; }
  /* join still meshes that share a parent and a material into one draw call */
  function bake(group) {
    var sets = {}; group.children.slice().forEach(function (o) { if (o.isGroup) return bake(o); if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return; var k = o.material.uuid + o.castShadow + o.receiveShadow; (sets[k] = sets[k] || []).push(o); });
    Object.keys(sets).forEach(function (k) { var l = sets[k], nv = 0, ni = 0; if (l.length < 2) return;
      l.forEach(function (o) { var g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
      var p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), u = new Float32Array(nv * 2), x = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = 0, q = 0;
      l.forEach(function (o) { o.updateMatrix(); var g = o.geometry.clone().applyMatrix4(o.matrix), c = g.attributes.position.count, i; p.set(g.attributes.position.array, v * 3); n.set(g.attributes.normal.array, v * 3); u.set(g.attributes.uv.array, v * 2); if (g.index) for (i = 0; i < g.index.count; i++) x[q++] = g.index.array[i] + v; else for (i = 0; i < c; i++) x[q++] = i + v; v += c; group.remove(o); });
      var G = new T.BufferGeometry(); G.setAttribute("position", new T.BufferAttribute(p, 3)); G.setAttribute("normal", new T.BufferAttribute(n, 3)); G.setAttribute("uv", new T.BufferAttribute(u, 2)); G.setIndex(new T.BufferAttribute(x, 1));
      var m = new T.Mesh(G, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; group.add(m); });
  }
  function rnd(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shift(p, d) { /* parallel copy of a polyline */
    p = p.filter(function (q, i) { return !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-4; }); if (p.length < 2) return [];
    return p.map(function (q, i) { var a = p[i - 1] || q, b = p[i + 1] || q, n1 = nrm(a, q), n2 = nrm(q, b); if (!n1) n1 = n2; if (!n2) n2 = n1; var x = n1[0] + n2[0], y = n1[1] + n2[1], k = 2 / (x * x + y * y); return [q[0] + x * d * k, q[1] + y * d * k]; });
    function nrm(a, b) { var x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l < 1e-6 ? null : [-y / l, x / l]; } }

  /* ---------- where things are ---------- */
  var NETS = {
    onsemi: { p: [[-4.5, -3.2], [-4.3, -3.2], [-2.1, -1], [-1.9, -1]], n: 6 },
    sensor: { p: [[-4.2, 2.9], [-3.9, 2.9], [-2.1, 1.1], [-1.9, 1.1]], n: 6 },
    header: { p: [[0, -4.8], [0, -1.9]], n: 9 },
    uwfe: { p: [[5.7, -3.9], [4.9, -3.9], [2, -1], [1.9, -1]], n: 4 },
    warg: { p: [[5.2, .35], [1.9, .35]], n: 4 },
    oled: { p: [[0, 3.2], [0, 1.9]], n: 5 },
    knob: { p: [[5.6, 4.1], [4.6, 4.1], [2, 1.5], [1.9, 1.5]], n: 3 } };

  /* ---------- the bare board ---------- */
  (function () {
    var s = Math.min(small ? 2560 : 4096, R.capabilities.maxTextureSize) / BW, W = Math.round(BW * s), H = Math.round(BD * s);
    var C = document.createElement("canvas"), O = document.createElement("canvas"), B = document.createElement("canvas");
    [C, O].forEach(function (c) { c.width = W; c.height = H; }); B.width = W >> 1; B.height = H >> 1;
    var c = C.getContext("2d"), o = O.getContext("2d"), b = B.getContext("2d");
    [c, o, b].forEach(function (x, i) { var k = i === 2 ? s / 2 : s; x.setTransform(k, 0, 0, k, k * BW / 2, k * BD / 2); x.lineJoin = x.lineCap = "round"; });
    var K = { mask: ["#0c0e10", "rgb(0,118,0)", "#606060"], cu: ["#1b1f23", "rgb(0,104,0)", "#9a9a9a"], au: ["#e8b45e", "rgb(0,64,255)", "#9a9a9a"], silk: ["#e9e9e4", "rgb(0,190,0)", "#a0a0a0"], hole: ["#030303", "rgb(0,230,0)", "#000"] };
    function each(k, f) { [c, o, b].forEach(function (x, i) { x.fillStyle = x.strokeStyle = K[k][i]; f(x); }); }
    function line(k, p, w) { each(k, function (x) { x.lineWidth = w; x.beginPath(); p.forEach(function (q, i) { i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.stroke(); }); }
    function dot(k, x0, y0, r) { each(k, function (x) { x.beginPath(); x.arc(x0, y0, r, 0, 7); x.fill(); }); }
    function box(k, x0, y0, w, h) { each(k, function (x) { x.fillRect(x0 - w / 2, y0 - h / 2, w, h); }); }
    function txt(t, x0, y0, z, al, wt) { c.font = (wt || 500) + " " + z + "px 'Zalando Sans Expanded', sans-serif"; var tw = c.measureText(t).width; box("mask", x0 + tw / 2, y0 - z * .33, tw + .2, z * 1.35); each("silk", function (x) { x.font = (wt || 500) + " " + z + "px 'Zalando Sans Expanded', sans-serif"; x.textAlign = al || "left"; x.fillText(t, x0, y0); }); }
    function frame(x0, y0, w, h) { each("silk", function (x) { x.lineWidth = .035; x.strokeRect(x0 - w / 2, y0 - h / 2, w, h); }); }
    function via(x, y) { dot("au", x, y, .062); dot("hole", x, y, .03); }
    each("mask", function (x) { x.fillRect(-BW / 2, -BD / 2, BW, BD); });
    /* background routing, under the solder mask */
    var r = rnd(21), D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    for (var i = 0; i < 64; i++) { var x = (r() - .5) * 18, y = (r() - .5) * 11, d = r() * 8 | 0, p = [[x, y]], n = 2 + (r() * 3 | 0), lanes = 1 + (r() * 5 | 0);
      for (var j = 0; j < n; j++) { var l = .7 + r() * 2.6; x = Math.max(-9.3, Math.min(9.3, x + D[d][0] * l)); y = Math.max(-5.9, Math.min(5.9, y + D[d][1] * l)); p.push([x, y]); d = (d + (r() < .5 ? 1 : 7)) % 8; }
      if (Math.abs(p[0][0] - p[1][0]) + Math.abs(p[0][1] - p[1][1]) < .3) continue;
      for (j = 0; j < lanes; j++) { var q = shift(p, j * .13); if (q.length && q.every(function (a) { return isFinite(a[0]) && Math.abs(a[0]) < 9.7 && Math.abs(a[1]) < 6.2; })) { line("cu", q, .055); via(q[0][0], q[0][1]); via(q[q.length - 1][0], q[q.length - 1][1]); } } }
    /* the routes that matter, in bare gold */
    Object.keys(NETS).forEach(function (k) { var t = NETS[k]; for (var i = 0; i < t.n; i++) line("au", shift(t.p, (i - (t.n - 1) / 2) * .17), .05); });
    line("cu", [[-8.4, -.12], [-1.9, -.12]], .13); line("cu", [[-8.4, .12], [-1.9, .12]], .13);
    /* pads */
    function quad(x, y, half, n, pitch, len) { for (var i = 0; i < n; i++) { var u = (i - (n - 1) / 2) * pitch; box("au", x + u, y - half, pitch * .55, len); box("au", x + u, y + half, pitch * .55, len); box("au", x - half, y + u, len, pitch * .55); box("au", x + half, y + u, len, pitch * .55); } }
    quad(0, 0, 2.05, 16, .2, .42); quad(-6.2, -3.4, 1.66, 12, .22, .3);
    [[9.3, 5.8], [-9.3, 5.8], [9.3, -5.8], [-9.3, -5.8]].forEach(function (m) { dot("au", m[0], m[1], .46); dot("hole", m[0], m[1], .27); for (var a = 0; a < 8; a++) via(m[0] + Math.cos(a * .785) * .36, m[1] + Math.sin(a * .785) * .36); });
    for (i = 0; i < 26; i++) via((r() - .5) * 18.6, (r() - .5) * 11.8);
    /* silkscreen */
    frame(-6.2, -3.4, 3.9, 3.9); txt("U2  onsemi", -8.1, -1.12, .24);
    frame(-6.3, 2.95, 4.6, 3.7); txt("U3  Teledyne DALSA", -8.55, 5.14, .24);
    txt("J1  Hardware test", -3.35, -4.42, .22, "left"); txt("U4  Formula Electric", 5.55, -2.62, .24);
    txt("J2  WARG", 5.3, 2.62, .24);
    txt("Abid Attayi", 5.15, -5.35, .5, "left", 700);
    function tex(cn, srgb) { var t = new T.CanvasTexture(cn); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(small ? 4 : 16, R.capabilities.getMaxAnisotropy()); t.repeat.set(1 / BW, 1 / BD); t.offset.set(.5, .5); return t; }
    var orm = tex(O), top = new T.MeshStandardMaterial({ map: tex(C, 1), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, bumpMap: tex(B), bumpScale: .012 });
    var sh = rrect(BW, BD, .55); [[9.3, 5.8], [-9.3, 5.8], [9.3, -5.8], [-9.3, -5.8]].forEach(function (m) { var h = new T.Path(); h.absarc(m[0], m[1], .27, 0, Math.PI * 2, true); sh.holes.push(h); });
    var g = new T.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false, curveSegments: 20 }); g.rotateX(-Math.PI / 2); mesh(g, [top, std("#6f6a4c", .7, 0)], 0, -.2, 0);
  })();

  /* ---------- parts ---------- */
  var legG = (function () { var s = new T.Shape(); s.moveTo(0, .2); s.lineTo(.13, .2); s.lineTo(.19, .05); s.lineTo(.42, .05); s.lineTo(.42, 0); s.lineTo(.15, 0); s.lineTo(.09, .15); s.lineTo(0, .15); var g = new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }); g.translate(0, 0, -.05); return g; })();
  function gull(x, z, hw, hd, nx, nz, pitch) { var l = [], i, u; for (i = 0; i < nz; i++) { u = (i - (nz - 1) / 2) * pitch; l.push([x + hw, .01, z + u, 0], [x - hw, .01, z + u, Math.PI]); } for (i = 0; i < nx; i++) { u = (i - (nx - 1) / 2) * pitch; l.push([x + u, .01, z + hd, -Math.PI / 2], [x + u, .01, z - hd, Math.PI / 2]); } many(legG, TIN, l); }
  function etched(w, d, lines) { return face(w, d, cv(1024, Math.round(1024 * d / w), function (x, W, H) { x.fillStyle = "#17181a"; x.fillRect(0, 0, W, H); var r = rnd(5); for (var i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? "rgba(255,255,255,.025)" : "rgba(0,0,0,.08)"; x.fillRect(r() * W, r() * H, 3, 3); } lines.forEach(function (l) { x.fillStyle = "rgba(214,216,214," + (l[4] || .8) + ")"; x.font = (l[5] || 600) + " " + l[3] + "px 'Zalando Sans Expanded', sans-serif"; x.fillText(l[0], l[1] * W, l[2] * H); }); }), { roughness: .66 }); }
  /* main chip: the lid lifts off to show what runs inside */
  part(); gull(0, 0, 1.78, 1.78, 16, 16, .2);
  mesh(slab(3.52, .08, 3.52, .08, .02), std("#0d0e10", .5, .2), 0, .05, 0);
  [[0, 1.68, 3.5, .14], [0, -1.68, 3.5, .14], [1.68, 0, .14, 3.5], [-1.68, 0, .14, 3.5]].forEach(function (a) { mesh(new T.BoxGeometry(a[2], .13, a[3]), EPOXY, a[0], .17, a[1]); });
  var CHIP = P, LID = new T.Group(); P.add(LID);
  mesh(slab(3.6, .42, 3.6, .1, .05), EPOXY, 0, .06, 0, LID);
  (function () { var f = etched(3.3, 3.3, [["ATTAYI", .1, .47, 172, .9, 700], ["firmware, C", .105, .6, 62, .72, 500], ["Waterloo 2026", .105, .87, 50, .55, 500]]), m = new T.Mesh(f[0], f[1]); m.position.y = .486; LID.add(m); })();
  mesh(new T.CylinderGeometry(.11, .11, .01, 24), std("#0c0d0e", .35, 0), -1.35, .487, -1.35, LID);
  /* onsemi: open ceramic package with the die and bond wires showing */
  part();
  (function () { var x = -6.2, z = -3.4, w = 3, cer = std("#d9d8d2", .72, 0), i;
    mesh(slab(w, .14, w, .06), cer, x, .02, z);
    [[0, 1, 1], [0, -1, 1], [1, 0, 0], [-1, 0, 0]].forEach(function (a) { var L = a[2] ? w : w - 1, q = mesh(new T.BoxGeometry(a[2] ? L : .5, .3, a[2] ? .5 : L), cer, x + a[0] * (w / 2 - .25), .3, z + a[1] * (w / 2 - .25)); var g = mesh(new T.BoxGeometry(a[2] ? w - .16 : .2, .03, a[2] ? .2 : w - .56), GOLD, x + a[0] * (w / 2 - .18), .465, z + a[1] * (w / 2 - .18)); });
    mesh(new T.BoxGeometry(1.96, .02, 1.96), GOLD, x, .165, z);
    mesh(new T.BoxGeometry(1.16, .1, 1.16), std("#3b3d45", .3, .6), x, .22, z);
    put(face(1.16, 1.16, cv(768, 768, function (c, W) { var r = rnd(9), P = ["#5b4f86", "#3f6f8c", "#8a5a78", "#4d7f73", "#6a5f9a", "#93744f", "#2f4a6b"]; c.fillStyle = "#33304f"; c.fillRect(0, 0, W, W); (function cut(x0, y0, w0, h0, d) { if (d === 0 || (d < 3 && r() < .2)) { c.fillStyle = P[r() * P.length | 0]; c.fillRect(x0 + 3, y0 + 3, w0 - 6, h0 - 6); c.strokeStyle = "rgba(255,235,200,.22)"; c.lineWidth = 1.5; var st = 5 + r() * 9, v = r() < .5; for (var k = st; k < (v ? w0 : h0) - 5; k += st) { c.beginPath(); v ? (c.moveTo(x0 + k, y0 + 5), c.lineTo(x0 + k, y0 + h0 - 5)) : (c.moveTo(x0 + 5, y0 + k), c.lineTo(x0 + w0 - 5, y0 + k)); c.stroke(); } return; } var t = .3 + r() * .4; if (w0 > h0) { cut(x0, y0, w0 * t, h0, d - 1); cut(x0 + w0 * t, y0, w0 * (1 - t), h0, d - 1); } else { cut(x0, y0, w0, h0 * t, d - 1); cut(x0, y0 + h0 * t, w0, h0 * (1 - t), d - 1); } })(64, 64, W - 128, W - 128, 5); c.fillStyle = "#e6c078"; for (var i = 0; i < 12; i++) { var u = 74 + i * 54; [[u, 16], [u, W - 46], [16, u], [W - 46, u]].forEach(function (p) { c.fillRect(p[0], p[1], 30, 30); }); } }), { roughness: .22, metalness: .75 }), x, .273, z);
    for (i = 0; i < 10; i++) { var u = (i - 4.5) * .1, v = (i - 4.5) * .165; [[u, .54, v, .9], [u, -.54, v, -.9]].forEach(function (a) { [0, 1].forEach(function (f) { var A = f ? [a[1], a[0]] : [a[0], a[1]], E = f ? [a[3], a[2]] : [a[2], a[3]]; var c = new T.QuadraticBezierCurve3(new T.Vector3(x + A[0], .28, z + A[1]), new T.Vector3(x + (A[0] * .5 + E[0] * .5), .56, z + (A[1] * .5 + E[1] * .5)), new T.Vector3(x + E[0], .18, z + E[1])); mesh(new T.TubeGeometry(c, 12, .011, 5), GOLD, 0, 0, 0); }); }); }
  })();
  /* Teledyne: image sensor behind glass */
  part();
  (function () { var x = -6.3, z = 2.95; mesh(slab(3.9, .3, 3, .08), std("#1b1c1f", .55, 0), x, .03, z); many(new T.BoxGeometry(.12, .2, .16), GOLD, (function () { var l = []; for (var i = 0; i < 16; i++) { l.push([x - 1.68 + i * .224, .1, z + 1.53], [x - 1.68 + i * .224, .1, z - 1.53]); } return l; })());
    mesh(slab(3.3, .05, 2.4, .05, .015), GOLD, x, .32, z);
    put(face(2.95, 2.05, cv(1024, 712, function (c, W, H) { var g = c.createLinearGradient(0, 0, W, H); [["0", "#1d2b52"], [".25", "#3b3f8f"], [".42", "#7a4a9a"], [".55", "#b5607d"], [".66", "#c79a5a"], [".8", "#5b9a7f"], ["1", "#22506b"]].forEach(function (s) { g.addColorStop(+s[0], s[1]); }); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = 1; for (var i = 0; i < W; i += 5) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); } for (i = 0; i < H; i += 5) { c.beginPath(); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); } }), { roughness: .16, metalness: .92 }), x, .385, z);
    var gl = mesh(slab(3.5, .07, 2.6, .05, .02), new T.MeshStandardMaterial({ color: 0xdfeaf0, roughness: .02, metalness: 0, transparent: true, opacity: .16 }), x, .43, z); gl.castShadow = false; })();
  /* header, DAC, card slot */
  part();
  mesh(slab(5.2, .34, .84, .04), PLASTIC, 0, .02, -5.25);
  many(new T.BoxGeometry(.1, 1.02, .1), GOLD, (function () { var l = []; for (var i = 0; i < 12; i++) l.push([-2.31 + i * .42, .7, -5.46], [-2.31 + i * .42, .7, -5.04]); return l; })());
  part();
  mesh(slab(1.7, .36, 1.7, .05, .04), EPOXY, 6.55, .06, -3.9); gull(6.55, -3.9, .83, .83, 0, 6, .27); put(etched(1.56, 1.56, [["DAC", .1, .5, 250, .85, 700], ["12-bit, I2C", .1, .72, 118, .65, 500]]), 6.55, .426, -3.9);
  [0, 1, 2, 3].forEach(function (i) { var t = mesh(new T.TorusGeometry(.17, .04, 10, 28), GOLD, 8.75, .2, -4.85 + i * .64); t.rotation.y = Math.PI / 2; mesh(new T.CylinderGeometry(.2, .2, .03, 24), GOLD, 8.75, .015, -4.85 + i * .64); });
  part();
  (function () { var x = 6.95, z = .5; mesh(slab(3.1, .34, 3.1, .08, .04), STEEL, x, .02, z); [[-1.0, -1.1], [.7, -1.1], [-1.0, 1.1], [.7, 1.1]].forEach(function (a) { mesh(new T.BoxGeometry(.55, .012, .16), std("#4a4d52", .5, .9), x + a[0], .362, z + a[1]); });
    mesh(slab(1.5, .1, 2.35, .08, .02), std("#1c1d20", .45, 0), x + 1.55, .14, z); put(face(1.2, 1.9, cv(400, 633, function (c, W, H) { c.fillStyle = "#c8351b"; c.fillRect(0, 0, W, H); c.fillStyle = "#f4f2ee"; c.save(); c.translate(W * .62, H * .92); c.rotate(-Math.PI / 2); c.font = "700 118px 'Zalando Sans Expanded', sans-serif"; c.fillText("LOG", 0, 0); c.font = "500 52px 'Zalando Sans Expanded', sans-serif"; c.fillText("200+ frames/s", 0, 84); c.restore(); }), { roughness: .5 }), x + 1.66, .243, z); })();
  mesh(slab(.95, .3, .72, .04), EPOXY, 3.75, .05, .35); gull(3.75, .35, .4, .36, 4, 0, .2);
  /* clock display, knob, buzzer, crystal, USB, capacitors, small parts */
  part();
  mesh(slab(5.1, .3, 2.05, .06), std("#0a0b0c", .18, 0), 0, .03, 4.65);
  var scr = cv(1024, 340, function () { }), sx = scr.getContext("2d"), sf = face(4.5, 1.5, scr, { roughness: .2, emissive: new T.Color("#ffffff"), emissiveIntensity: 1.1 }); sf[1].emissiveMap = sf[2]; sf[1].color.set("#020202"); put(sf, 0, .336, 4.65);
  var shown = "";
  function screen(big, small, inv) { var k = big + small + inv; if (k === shown) return; shown = k; sx.fillStyle = inv ? "#ff5a2b" : "#050607"; sx.fillRect(0, 0, 1024, 340); sx.textAlign = "center"; sx.fillStyle = inv ? "#120503" : "#eef4f6"; sx.font = "600 " + (small ? 138 : 158) + "px 'Zalando Sans Expanded', sans-serif"; sx.fillText(big, 512, small ? 190 : 226); if (small) { sx.font = "500 52px 'Zalando Sans Expanded', sans-serif"; sx.globalAlpha = .8; sx.fillText(small, 512, 284); sx.globalAlpha = 1; } sf[2].needsUpdate = true; }
  function hm(s) { s = Math.floor(s); return [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(function (n) { return (n < 10 ? "0" : "") + n; }); }
  function wall() { var d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); }
  /* buzzer and the rings it gives off */
  part(); var BUZ = P; mesh(new T.CylinderGeometry(.66, .68, .5, 44), PLASTIC, 4.1, .27, 5.05); mesh(new T.CylinderGeometry(.13, .13, .02, 24), std("#000000", .9, 0), 4.1, .525, 5.05);
  var RINGS = [0, 1, 2].map(function () { var m = new T.Mesh(new T.RingGeometry(.955, 1, 72), new T.MeshBasicMaterial({ color: lin("#ff6a35"), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(4.1, .62, 5.05); m.visible = false; root.add(m); return m; });
  part(); var knob = new T.Group(), CAP = new T.Group(), DISC = new T.Group(), PER = Math.PI / 6, THA = -.5, THB = THA + PER * 1.25, TIP = []; knob.position.set(6.7, 0, 4.4); P.add(knob); knob.add(CAP); knob.add(DISC);
  (function () { mesh(slab(1.7, .3, 1.7, .06), STEEL, 0, .02, 0, knob); var s = new T.Shape(), n = 48, grip = std("#26282c", .4, .8, { userData: { dark: .95 } }), lidm = std("#3a3d41", .28, .95, { userData: { dark: .8 } }); for (var i = 0; i <= n * 2; i++) { var a = i / (n * 2) * Math.PI * 2, r = i % 2 ? .8 : .755; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } var g = new T.ExtrudeGeometry(s, { depth: .72, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); mesh(g, grip, 0, .52, 0, CAP); mesh(new T.CylinderGeometry(.66, .66, .03, 48), lidm, 0, 1.35, 0, CAP); mesh(new T.BoxGeometry(.07, .03, .36), std("#f3f1ec", .5, 0), 0, 1.375, .42, CAP);
    mesh(new T.CylinderGeometry(.13, .13, 2.2, 24), STEEL, 0, -.55, 0, CAP);
    mesh(new T.CylinderGeometry(.76, .76, .05, 64), std("#0b0c0d", .4, .3), 0, .39, 0, DISC);
    var f = face(1.52, 1.52, cv(1024, 1024, function (c) { c.fillStyle = "#0b0c0d"; c.fillRect(0, 0, 1024, 1024); c.fillStyle = "#eab765"; for (var k = 0; k < 12; k++) { var a0 = Math.PI / 2 - k * PER, a1 = a0 - PER / 2; c.beginPath(); c.arc(512, 512, 490, a0, a1, true); c.arc(512, 512, 250, a1, a0); c.fill(); } }), { roughness: .3, metalness: .7 }); f[0] = new T.CircleGeometry(.76, 64); f[0].rotateX(-Math.PI / 2); var m = new T.Mesh(f[0], f[1]); m.position.y = .418; m.receiveShadow = true; DISC.add(m);
    [THA, THB].forEach(function (th, i) { var c = lin(i ? "#e8e6e0" : "#ff4a1c"), m = new T.MeshStandardMaterial({ color: 0x141414, emissive: c, emissiveIntensity: 0, roughness: .4 }), g = new T.Group(); g.rotation.y = th; knob.add(g); mesh(new T.BoxGeometry(.13, .42, .13), STEEL, 0, .42, .98, g); mesh(new T.BoxGeometry(.09, .05, .5), STEEL, 0, .64, .76, g); var t = mesh(new T.SphereGeometry(.12, 24, 16), m, 0, .72, .62, g); TIP.push(m); }); })();
  part();
  (function () { var g = new T.ExtrudeGeometry(rrect(1.5, .62, .3), { depth: .42, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 3, curveSegments: 16 }); g.rotateX(-Math.PI / 2); mesh(g, STEEL, -3.35, .08, .0 + 5.2); mesh(slab(1.75, .06, .84, .3, .02), STEEL, -3.35, .02, 5.2); })();
  (function () { var g = new T.ExtrudeGeometry(rrect(1.75, .62, .28), { depth: 1.5, bevelEnabled: false, curveSegments: 14 }); var m = mesh(g, STEEL, -9.95, .34, 0); m.rotation.y = Math.PI / 2; mesh(new T.BoxGeometry(.02, .3, 1.35), std("#050505", .6, 0), -9.96, .34, 0); })();
  [[3.35, -5.3], [4.25, -4.55]].forEach(function (a) { mesh(slab(.84, .1, .84, .06), PLASTIC, a[0], .02, a[1]); mesh(new T.CylinderGeometry(.36, .36, .78, 40), std("#cfd2d5", .26, 1), a[0], .5, a[1]); mesh(new T.CylinderGeometry(.33, .33, .012, 40, 1, false, 0, Math.PI * .7), std("#1a1b1d", .6, 0), a[0], .892, a[1]); });
  mesh(slab(1, .5, 1, .1, .06), std("#2a2b2d", .8, .1), 3.1, .02, -2.75 + -.55);
  (function () { var body = [], ends = [], dark = [], r = rnd(4); function p(x, z, v, d) { (d ? dark : body).push([x, .1, z, v ? Math.PI / 2 : 0]); [-1, 1].forEach(function (k) { ends.push([x + (v ? 0 : k * .15), .1, z + (v ? k * .15 : 0), v ? Math.PI / 2 : 0]); }); }
    for (var i = 0; i < 6; i++) { p(-1.5 + i * .5 + (i > 2 ? .5 : 0) - .1, 2.62, 1, i % 2); p(2.75, -.5 + i * .0 - i * .32, 0, i % 2); }
    for (i = 0; i < 5; i++) { p(-4.0, -1.35 + i * .34, 0, i % 3 === 0); p(-3.6 + i * .36, -5.0, 1, i % 2); p(8.7, -1.65 + i * .0, 0, 0); p(4.3 + i * .34, 2.95, 1, i % 2); p(-8.55, -5.35 + i * .36, 0, i % 2); }
    for (i = 0; i < 4; i++) { p(-3.3, 2.9 + i * .34, 0, i % 2); p(8.75, 3.1 + i * .33, 0, i % 2); p(4.75 + i * .4, -1.75, 1, i % 2); }
    var g = new T.BoxGeometry(.24, .18, .19); many(g, std("#a98b62", .55, 0), body); many(g, std("#1a1a1c", .4, 0), dark); many(new T.BoxGeometry(.09, .19, .2), TIN, ends); })();

  P = root;
  /* ---------- status lights and moving signals ---------- */
  var LED = {}, SIG = {}, halo = glow();
  [["onsemi", -4.35, -5.05], ["sensor", -4.3, 5.2 - .35], ["header", 2.95, -4.45 + -.1], ["uwfe", 5.2, -5.0], ["warg", 5.1, 2.05], ["mcu", 2.45, 2.35], ["oled", 2.85, 5.6], ["knob", 5.45, 5.85]].forEach(function (a) { var m = std("#e9e4da", .4, 0, { emissive: new T.Color("#ff4a1c"), emissiveIntensity: 0 }); mesh(slab(.34, .17, .2, .03, .02), m, a[1], .02, a[2]); var g = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, map: halo })); g.rotation.x = -Math.PI / 2; g.position.set(a[1], .2, a[2]); g.renderOrder = 2; g.visible = false; root.add(g); LED[a[0]] = { m: m, o: g, v: 0, to: 0 }; });
  function glow() { return new T.CanvasTexture(cv(128, 128, function (c) { var g = c.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, "rgba(255,120,60,.95)"); g.addColorStop(.25, "rgba(255,74,28,.35)"); g.addColorStop(1, "rgba(255,60,20,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })); }
  Object.keys(NETS).forEach(function (k) { var N = NETS[k], pos = [], uv = [], idx = [];
    for (var i = 0; i < N.n; i++) { var c = shift(N.p, (i - (N.n - 1) / 2) * .17), a = shift(c, .045), b = shift(c, -.045), l = 0; for (var j = 0; j < c.length; j++) { if (j) l += Math.hypot(c[j][0] - c[j - 1][0], c[j][1] - c[j - 1][1]); var v = pos.length / 3; pos.push(a[j][0], .015, a[j][1], b[j][0], .015, b[j][1]); uv.push(l, i, l, i); if (j) idx.push(v - 2, v - 1, v, v - 1, v + 1, v); } }
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 u;uniform float t,a;void main(){float s=fract(sin(u.y*12.9+1.)*437.5);float p=fract((u.x+t*(1.6+s))/2.6+s);float h=smoothstep(.55,1.,p);gl_FragColor=vec4(mix(vec3(1.,.32,.1),vec3(1.,.86,.7),h*h),h*a);}" });
    var o = new T.Mesh(g, m); o.visible = false; root.add(o); SIG[k] = { m: m, o: o, v: 0, to: 0 }; });


  /* ---------- helpers for the animated scenes ---------- */
  function lin(c) { return new T.Color(c).convertSRGBToLinear(); }
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ez(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function out(x) { return 1 - Math.pow(1 - cl(x), 3); }
  function mix(a, b, t) { return a + (b - a) * t; }
  var tags = document.getElementById("tags"), TAG = [], V = new T.Vector3();
  function tag(txt, scene, x, y, z) { var e = document.createElement("span"); e.textContent = txt; tags.appendChild(e); var t = { e: e, s: scene, i: { kern: 9, bare: 10, enc: 11 }[scene], p: [x, y, z], v: 0, o: "", m: "", h: false }; e.style.opacity = 0; TAG.push(t); return t; }
  function hot(t, v) { if (t.h !== v) { t.h = v; t.e.className = v ? "hot" : ""; } }
  function say(scene, step, data) { if (onStep) onStep(scene, step, data); }

  /* ---------- scene: context switch, inside the chip ---------- */
  var KERN = new T.Group(); CHIP.add(KERN);
  var HUE = [lin("#ff5a2b"), lin("#f2f0ea"), lin("#eab04c")], tick = [], slice = [5, 3, 4], glowL = new T.PointLight(0xffffff, 0, 3.15, 1.7); glowL.position.set(0, 1.5, .2); glowL.visible = false; CHIP.add(glowL);
  function lit(k) { return function (sh) { sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * " + k + ";"); }; }
  var tileM = new T.MeshStandardMaterial({ roughness: .35, metalness: .1 }), tileB, tileT, tileO = new T.Object3D(); tileM.onBeforeCompile = lit(".55"); tileM.customProgramCacheKey = function () { return "tile"; };
  (function () { var i, k, top = new T.PlaneGeometry(.35, .5), at = new Float32Array(24); top.rotateX(-Math.PI / 2); top.translate(0, .067, 0);
    /* 24 registers: one draw for the blocks, one for the names on them */
    tileB = new T.InstancedMesh(new T.BoxGeometry(.35, .13, .52), tileM, 24); tileB.castShadow = tileB.receiveShadow = true;
    var names = new T.CanvasTexture(cv(1536, 256, function (c) { c.fillStyle = "#100a06"; c.textAlign = "center"; c.font = "700 92px 'Zalando Sans Expanded', sans-serif"; for (var n = 0; n < 8; n++) c.fillText("R" + (n + 4), n * 192 + 96, 162); })); names.anisotropy = 4;
    var tm = new T.MeshBasicMaterial({ map: names, transparent: true, depthWrite: false }); tm.onBeforeCompile = function (sh) { sh.vertexShader = "attribute float reg;\n" + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vUv.x = (vUv.x + reg) / 8.;"); };
    for (k = 0; k < 3; k++) { for (i = 0; i < 8; i++) { at[k * 8 + i] = i; tileB.setColorAt(k * 8 + i, HUE[k]); } mesh(slab(.72, .05, .86, .05, .01), std("#26282c", .4, .5), -1.12 + k * 1.12, .14, -.85, KERN); }
    top.setAttribute("reg", new T.InstancedBufferAttribute(at, 1)); tileT = new T.InstancedMesh(top, tm, 24); tileT.instanceMatrix = tileB.instanceMatrix; tileB.frustumCulled = tileT.frustumCulled = false; KERN.add(tileB, tileT);
    mesh(slab(3.16, .05, .74, .05, .01), std("#26282c", .4, .5), 0, .14, .78, KERN);
    for (i = 0; i < 5; i++) { var q = mesh(new T.BoxGeometry(.4, .07, .12), new T.MeshStandardMaterial({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 }), -.96 + i * .48, .17, 1.38, KERN); tick.push(q.material); } })();
  var psp = new T.Group(); KERN.add(psp); (function () { var m = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .9 }); [[0, .46, .82, .035], [0, -.46, .82, .035], [.41, 0, .035, .95], [-.41, 0, .035, .95]].forEach(function (a) { mesh(new T.BoxGeometry(a[2], .035, a[3]), m, a[0], .2, a[1], psp); }); })();
  var kT = [0, 1, 2].map(function (i) { return tag("Thread " + i, "kern", -1.12 + i * 1.12, 1.95, -.85); }), kC = tag("CPU registers", "kern", -2.4, .3, .6), kP = tag("PSP", "kern", 0, .15, -.22);
  var drawn = "", run = 0, prev = 0, mode = "run", tm = 0, left = 5, LEN = { pend: 1.1, save: 1.5, pick: 1.3, load: 1.5 };
  function setMode(m, y) { mode = m; tm = 0; if (m === "pick") { prev = run; run = (run + 1) % 3; } if (m === "run") left = slice[run]; say("kern", m, { t: run, p: prev, left: left, y: y }); }
  function kernel(dt) { /* true if the blocks moved */
    tm += dt; var k, i, T1, was;
    if (mode === "run") { if (!still) { var l = slice[run] - Math.floor(tm / .42); if (l !== left && l > 0) { left = l; say("kern", "run", { t: run, left: left }); } if (l <= 0) { left = 0; setMode("pend"); } } }
    else if (tm > (still ? 1.7 : LEN[mode])) setMode({ pend: "save", save: "pick", pick: "load", load: "run" }[mode]);
    T1 = still ? 9 : tm; /* reduced motion: show where each step ends, without the flight */
    for (k = 0; k < 3; k++) { var tall = 0;
      for (i = 0; i < 8; i++) { var f = 0; if (k === run) f = mode === "save" ? 1 - ez((T1 - i * .09) / .62) : mode === "pick" ? 0 : mode === "load" ? ez((T1 - (7 - i) * .09) / .62) : 1; tall += 1 - f;
        var arc = Math.sin(f * Math.PI); tileO.position.set(mix(-1.12 + k * 1.12, -1.33 + i * .38, f), mix(.26 + i * .17, .26, f) + arc * 1.15, mix(-.85, .78, f)); tileO.rotation.x = arc * .9; tileO.updateMatrix(); tileB.setMatrixAt(k * 8 + i, tileO.matrix); }
      kT[k].p[1] = .95 + tall * .125 + (wide || k !== 1 ? 0 : .8 * tall / 8); hot(kT[k], k === run); }
    tileB.instanceMatrix.needsUpdate = true;
    psp.position.set(-1.12 + 1.12 * (mode === "pick" ? mix(prev, run, ez(T1 / .9)) : run), 0, -.85); kP.p[0] = psp.position.x; kC.p[0] = wide ? -2.4 : -2.75; kC.p[2] = wide ? .6 : .8;
    var ease = still ? 1 : 1 - Math.exp(-dt * 16); for (i = 0; i < 5; i++) { var on = mode === "run" ? i < left : mode === "load" ? i < slice[run] * cl(T1 / 1.2) : 0; tick[i].emissive.copy(HUE[run]); tick[i].emissiveIntensity += ((on ? 1 : .02) - tick[i].emissiveIntensity) * ease; }
    glowL.color.copy(HUE[run]); was = drawn; drawn = mode; return was !== mode || !still && mode !== "run";
  }

  /* ---------- scene: reset to main(), inside the chip ---------- */
  var BARE = new T.Group(); CHIP.add(BARE);
  var CO = 8, RO = 15, PI = .185, N = CO * RO, BN = N * 2 + 24, bm = new T.MeshStandardMaterial({ roughness: .4, metalness: .1 }); bm.onBeforeCompile = lit(".75"); bm.customProgramCacheKey = function () { return "cell"; };
  var bi = new T.InstancedMesh(new T.BoxGeometry(.155, 1, .155), bm, BN), bo = new T.Object3D(), bc = new T.Color(), br = [], rr = rnd(8); for (var z0 = 0; z0 < BN; z0++) br.push(rr()); bi.castShadow = true; bi.frustumCulled = false; BARE.add(bi); bi.setColorAt(0, bc);
  var C_V = lin("#eab04c"), C_T = lin("#4c5a66"), C_D = lin("#ff5a2b"), C_0 = lin("#e9e7e1"), C_X = lin("#1d1f22"), C_J = lin("#6a4a40");
  tag("Flash", "bare", -.87, .5, -2); tag("SRAM", "bare", .87, .5, -2); var bD = tag(".data", "bare", 2.2, .3, -1.1), bZ = tag(".bss", "bare", 2.2, .3, -.25); tag("vector table", "bare", -2.45, .3, -1.2); tag("program", "bare", -2.3, .3, -.1); tag("initial .data", "bare", -2.45, .3, .95);
  var bt = 0, bs = -1;
  function cell(n, x, z, h, c, y) { bo.position.set(x, (y || .13) + h / 2, z); bo.scale.set(1, Math.max(.01, h), 1); bo.updateMatrix(); bi.setMatrixAt(n, bo.matrix); bi.setColorAt(n, c); }
  function bare(dt) {
    bt += dt; if (bt > 13.5) bt = 0; if (still) bt = 8.7; var st = bt < 2 ? 0 : bt < 6 ? 1 : bt < 8.6 ? 2 : 3; if (st !== bs) { bs = st; say("bare", st); }
    for (var i = 0; i < N; i++) { var c = i % CO, w = i / CO | 0, x = (c - 3.5) * PI, z = (w - 7) * PI, h, k, a;
      /* flash */
      k = w < 2 ? C_V : w < 11 ? C_T : w < 14 ? C_D : C_X; h = w < 2 ? .2 + (st === 0 ? .25 * Math.max(0, Math.sin(bt * 5 - i * .35)) : 0) : w < 11 ? .16 + (st === 3 ? .3 * Math.pow(Math.max(0, Math.sin(bt * 3.2 - w * .8 + c * .5)), 4) : br[i] * .06) : w < 14 ? .2 : .05; cell(i, x - .87, z, h, k);
      /* sram: garbage until startup code fills or clears it */
      a = N + i; var junk = .1 + br[a] * .34 + .04 * Math.sin(bt * 6 + br[a] * 40); if (w < 3) { var hit = cl((bt - 2.2 - i * .13 - .62) / .12); cell(a, x + .87, z, mix(junk, .2, hit), bc.copy(C_J).lerp(C_D, hit)); }
      else if (w < 8) { var q = ez((bt - 6.2 - (i - 24) * .045) / .3); cell(a, x + .87, z, mix(junk, .07, q), bc.copy(C_J).lerp(C_0, q)); } else cell(a, x + .87, z, .05, C_X); }
    for (i = 0; i < 24; i++) { var f = (bt - 2.2 - i * .13) / .68, on = f > 0 && f < 1, e = ez(f), x1 = (i % CO - 3.5) * PI, z1 = ((i / CO | 0) - 7) * PI; cell(N * 2 + i, x1 + mix(-.87, .87, e), mix(z1 + 11 * PI, z1, e), on ? .16 : .001, C_D, on ? .3 + Math.sin(e * Math.PI) * 1.25 : -1); }
    bi.instanceMatrix.needsUpdate = true; bi.instanceColor.needsUpdate = true; hot(bD, st === 1); hot(bZ, st === 2);
    LED.mcu.to = st === 3 && (still || Math.sin(bt * 7) > 0) ? 1 : 0; return st === 1 || st === 2;
  }

  /* ---------- scene: alarm clock. set, count down, ring ---------- */
  var ct = 0, cs = -1, turn0 = 0;
  function alarm(dt) {
    ct += dt; if (ct > 14) ct = 0; if (still) ct = 8.6; var st = ct < 4 ? 0 : ct < 7.6 ? 1 : ct < 11.4 ? 2 : 3; if (st !== cs) { cs = st; turn0 = CAP.rotation.y; say("clock", st); }
    if (st === 0) { var k = ez((ct - .5) / 2.8), a = hm(mix(6.5 * 3600, 7 * 3600, Math.round(k * 6) / 6)); CAP.rotation.y = turn0 - k * 3.6; screen(a[0] + ":" + a[1], "set alarm", 0); }
    else if (st === 1) screen(hm(7 * 3600 - 3 + Math.floor((ct - 4) / 1.05 > 3 ? 3 : (ct - 4) / 1.05)).join(":"), "", 0);
    else if (st === 2) screen("07:00:00", "wake up", still || Math.sin(ct * 13) > 0 ? 1 : 0); else screen(hm(wall()).join(":"), "your time right now", 0);
    BUZ.position.x = st === 2 && !still ? Math.sin(ct * 90) * .025 : 0; LED.oled.to = st === 2 && (still || Math.sin(ct * 13) > 0) ? 1 : 0;
    RINGS.forEach(function (m, i) { var f = ((ct * .9 + i / 3) % 1), s = .75 + f * 2.6; m.scale.set(s, s, 1); m.visible = st === 2; m.material.opacity = (1 - f) * (1 - f) * .9; });
  }

  /* ---------- scene: encoder. disc, two pickups, a count ---------- */
  var ang = 0, et = 0, hold = 0, Q = Math.PI / 24, said = null, cap0 = 0, owed = 0;
  function sees(a, th) { var f = (th - a) / PER; return f - Math.floor(f) < .5; }
  function encoder(dt) {
    et += dt; hold -= dt; if (hold <= 0 && !still) ang += dt * 1.5 * Math.sin(et * .62);
    if (said === null) { said = ang; cap0 = CAP.rotation.y - ang; owed = 1 / 60; } else if (still && said === ang) return false;
    DISC.rotation.y = ang; CAP.rotation.y = ang + cap0; for (var i = 0; i < 2; i++) TIP[i].emissiveIntensity = sees(ang, i ? THB : THA) ? (i ? 1.1 : 1.9) : .02;
    /* 60 samples a second whatever the screen's refresh rate; the count changes exactly on an edge of A or B */
    owed = Math.min(owed + dt, .05); var n = Math.max(still ? 1 : 0, Math.floor(owed * 60 + .01)), from = said; owed -= n / 60; if (n) said = ang;
    for (i = 1; i <= n; i++) { var a = mix(from, ang, i / n); say("enc", "move", { a: sees(a, THA), b: sees(a, THB), n: Math.floor((a - THA) / Q) - 3 }); } return true; }

  [THA, THB].forEach(function (t, i) { tag(i ? 'B' : 'A', 'enc', 6.7 + Math.sin(t) * 1.36, .5, 4.4 + Math.cos(t) * 1.36); });

  bake(root);
  /* ---------- scenes: look-at x y z, distance, around, up | side, dark, lid, kernel, bare, knob lift, explode ---------- */
  var S = {
    hero: [-1.3, 0, .1, 45.5, -.3, .92, 1, 0, 0, 0, 0, 0, 0], onsemi: [-6.1, .2, -3.3, 12.5, -.55, .7, 1, 0, 0, 0, 0, 0, 0],
    uwfe: [6.9, .1, -3.9, 12, -.4, .72, -1, 0, 0, 0, 0, 0, 0], warg: [7, .1, .5, 14, -.38, .78, 1, 0, 0, 0, 0, 0, 0],
    header: [.1, .3, -4.4, 14.5, -.5, .5, -1, 0, 0, 0, 0, 0, 0], sensor: [-6.2, .1, 2.9, 13.5, -.3, .8, 1, 0, 0, 0, 0, 0, 0],
    dive: [0, .3, 0, 15, -.7, .5, -1, 1, .32, 0, 0, 0, 0], kern: [0, .62, .12, 12.4, -.3, .74, 1, 1, 1, 1, 0, 0, 0], bare: [-.1, .3, 0, 13.9, -.3, .86, -1, 1, 1, 0, 1, 0, 0],
    clock: [2.3, .2, 4.1, 26.5, -.28, .82, 1, .82, 0, 0, 0, 0, 0], enc: [6.75, .95, 4.45, 9.2, -.34, .66, -1, .82, 0, 0, 0, 1, 0],
    parts: [0, 1.5, 0, 47, -.62, .52, 1, 0, 0, 0, 0, 0, 1], end: [1.4, 0, .1, 47, -.62, 1.02, -1, 0, 0, 0, 0, 0, 0] };
  var now = S.hero.slice(), want = S.hero.slice(), cur = "hero", mx = 0, my = 0, ex = 0, ey = 0, W = 0, H = 0, wide = true, awake = true, first = true, born = performance.now(), MATS = [];
  scene.traverse(function (o) { if (o.material) [].concat(o.material).forEach(function (m) { if (m.isMeshStandardMaterial && MATS.indexOf(m) < 0) MATS.push(m); }); });
  now[3] = still ? 45.5 : 64; now[5] = still ? .92 : 1.25; R.shadowMap.autoUpdate = false;

  /* ---------- picture quality: starts high, steps down if this device is slow, never back up and down ---------- */
  var level = 0, STEP = [1, .82, .68, .56], sum = 0, count = 0, slow = 0, skip = 1, before = 0, settled = false, lite = false, resized = false, dpr = 0;
  function ratio() { var top = Math.min(devicePixelRatio || 1, wide ? 1.6 : 1.8, Math.max(.8, Math.sqrt(4.4e6 / (W * H)))); return Math.max(Math.min(top, wide ? .8 : 1.1), top * STEP[level]); }
  function size() { var w = innerWidth, h = canvas.clientHeight || innerHeight, r; wide = w > 960; r = W; W = w; w = r; r = H; H = h; h = r; r = ratio(); if (w === W && h === H && r === dpr) return; /* a phone's address bar sliding away is not a resize */ first = w !== W || h !== H || first; dpr = r; R.setPixelRatio(r); R.setSize(W, H, false); cam.aspect = W / H; resized = true; }
  function watch(ms) {
    if (settled || ms > 1000) return; sum += ms; if (++count < 45 && (sum < 1500 || count < 4)) return; var avg = sum / count; sum = count = 0;
    if (skip) { skip--; return; } if (avg < 25) { slow = 0; if (level) settled = true; return; } if (++slow < 2) return; slow = 0;
    if (level < 3) { if (!level) before = avg; level++; skip = 1; } else { settled = true; if (avg > 60) lite = true; else if (avg > before * .88) level = 0; /* no gain, so the limit is elsewhere (battery saver, say): keep it sharp */ }
    size();
  }

  function place(dt) { /* true if the view changed */
    var e = 1 - Math.pow(.012, dt), i, d, far = 0; if (first && last - born > 4000 || still) e = 1;
    for (i = 0; i < 13; i++) { d = want[i] - now[i]; if (Math.abs(d) < .0004) { if (d) { now[i] = want[i]; far = 1; } } else { now[i] += d * e; far = 1; } }
    d = Math.min(1, dt * 3); if (Math.abs(mx - ex) + Math.abs(my - ey) > .002) { ex += (mx - ex) * d; ey += (my - ey) * d; far = 1; } sway += dt * life; if (!far && !first && !resized && life < .01) return false;
    var k = wide ? Math.max(1, 1.62 / cam.aspect) : 1.3 / cam.aspect, a = now[4] + ex * .09 + Math.sin(sway / 4.2) * .05, u = Math.min(1.45, now[5] + ey * .05); d = now[3] * k; var ty = now[1]; if (!wide) { d *= 1 + now[11] * .13; ty -= now[11] * .3; } /* a phone needs the pickups clear of the text */
    cam.position.set(now[0] + Math.sin(a) * Math.cos(u) * d, ty + Math.sin(u) * d, now[2] + Math.cos(a) * Math.cos(u) * d); cam.lookAt(now[0], ty, now[2]);
    cam.setViewOffset(W, H, wide ? -now[6] * W * .215 : 0, wide ? 0 : H * .235, W, H); return true;
  }
  var last = performance.now(), litDark = -1, sway = 0, flow = 0, life = still ? 0 : 1, poked = last, wallAt = 0, lost = false, stale = true, odd = 0, frames = 0, gone = true, LIVE = { kern: 1, bare: 1, clock: 1, enc: 1 }, SK = Object.keys(SIG), LK = Object.keys(LED);
  function poke() { poked = performance.now(); }
  function lights(l) { SK.forEach(function (k) { SIG[k].to = l.indexOf(k) > -1 ? 1 : 0; }); LK.forEach(function (k) { LED[k].to = l.indexOf(k) > -1 ? 1 : 0; }); }
  function glide(s, r) { if (s.v === s.to) return false; s.v += (s.to - s.v) * (still ? 1 : r); if (Math.abs(s.to - s.v) < .004) s.v = s.to; s.o.visible = s.v > 0; return true; }
  function grow(v) { return ez((v - .5) * 2); } /* one scene sinks into the chip before the next rises out of it */
  function frame(t) {
    requestAnimationFrame(frame); if (!awake || lost) return;
    /* full speed while someone is scrolling or pointing, 60 a second otherwise, 30 once they have been still for a while */
    var idle = t - poked, live = LIVE[cur], gap = idle < 2500 ? 0 : idle < (live ? 60000 : 12000) || t - born < 6000 ? 10.5 : 30, ms = t - last; if (ms < gap) return;
    var dt = Math.max(0, Math.min(.05, ms / 1000)), i, s, y, age = (t - born) / 1000, dirty, shade = first, text = shown; last = t;
    if (!still) { y = (idle > 45000 || lite && idle > 1500) && !live ? 0 : 1; life += (y - life) * Math.min(1, dt * 1.5); if (life < .01 && !y) life = 0; }
    dirty = place(dt) || first || resized;
    for (i = 0; i < PARTS.length; i++) { y = now[12] * (1.4 + (i * 7 % 5) * .55) + (still ? 0 : (1 - out((age - .35 - i * .1) / 1.1)) * 15); if (Math.abs(PARTS[i].position.y - y) > .0005) { PARTS[i].position.y = y; shade = true; } }
    y = now[8]; if (LID.userData.y !== y) { LID.userData.y = y; LID.position.y = y * y * 9; LID.rotation.set(-y * .7, y * .5, y * .25); LID.visible = y < .93; shade = true; }
    y = grow(now[9]); if (KERN.userData.y !== y) { KERN.userData.y = y; KERN.visible = glowL.visible = y > .001; KERN.scale.y = Math.max(.001, y); glowL.intensity = y * y * 1.5; kernel(0); shade = true; }
    y = grow(now[10]); if (BARE.userData.y !== y) { BARE.userData.y = y; BARE.visible = y > .001; BARE.scale.y = Math.max(.001, y); shade = true; if (still && y) bare(0); }
    y = now[11] * 1.15; if (CAP.position.y !== y) { CAP.position.y = y; shade = true; if (y < .35) TIP[0].emissiveIntensity = TIP[1].emissiveIntensity = 0; }
    if (KERN.visible) { if ((cur === "kern" || mode !== "run") && kernel(still ? Math.min(ms, 400) / 1000 : dt)) shade = true; } else if (cur !== "kern" && mode !== "run") { mode = "run"; tm = 0; left = slice[run]; }
    if (BARE.visible) { if (cur === "bare" && !still && bare(dt)) shade = true; } else bt = 0;
    if (cur === "clock") { alarm(dt); gone = false; } else { if (!gone) { gone = true; ct = 0; cs = -1; BUZ.position.x = 0; wallAt = 0; for (i = 0; i < 3; i++) RINGS[i].visible = false; } if (t - wallAt > 200) { wallAt = t; screen(hm(wall()).join(":"), "", 0); } }
    if (cur === "enc") { if (encoder(dt)) dirty = true; } else said = null;
    if (Math.abs(litDark - now[7]) > .002) { litDark = now[7]; key.intensity = mix(1.75, .28, litDark); for (i = 0; i < MATS.length; i++) MATS[i].envMapIntensity = mix(1, MATS[i].userData.dark || .3, litDark); floor.material.opacity = mix(.3, .5, litDark); dirty = true; }
    flow += dt * life; for (i = 0; i < SK.length; i++) { s = SIG[SK[i]]; if (glide(s, Math.min(1, dt * 5))) dirty = true; if (s.v) { s.m.uniforms.a.value = s.v; s.m.uniforms.t.value = flow + 3; } }
    for (i = 0; i < LK.length; i++) { s = LED[LK[i]]; if (glide(s, Math.min(1, dt * 16))) { dirty = true; s.m.emissiveIntensity = s.v * 1.5; s.o.material.opacity = s.v * .9; } }
    if (live && !still || shade || text !== shown) dirty = true;
    if (!dirty && !stale) return; /* nothing changed: leave the last picture up */
    if (shade) stale = true; if (stale && (first || !shade || level < 2 || ++odd % 2)) { R.shadowMap.needsUpdate = true; stale = false; }
    R.render(scene, cam); frames++; if (gap < 11 && age > 2.5) watch(ms);
    for (i = 0; i < TAG.length; i++) { var g = TAG[i], v = cl((now[g.i] - .9) * 10); if (!v && !g.v) continue; v = Math.round(v * 50) / 50; if (g.v !== v) { g.v = v; g.e.style.opacity = v; } if (!v) continue;
      V.set(g.p[0], g.p[1], g.p[2]).project(cam); s = "translate(-50%,-50%) translate(" + ((V.x + 1) / 2 * W).toFixed(1) + "px," + ((1 - V.y) / 2 * H).toFixed(1) + "px)"; if (s !== g.m) { g.m = s; g.e.style.transform = s; } }
    first = resized = false;
  }
  function wake() { awake = !document.hidden && !paused; sum = count = 0; last = performance.now(); if (awake) { poke(); size(); resized = true; } }
  var paused = false; document.addEventListener("visibilitychange", wake); addEventListener("resize", size);
  if (matchMedia("(hover:hover)").matches && !still) addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; poke(); }, { passive: true });
  ["keydown", "touchstart", "pointerdown"].forEach(function (n) { addEventListener(n, poke, { passive: true }); });
  /* the browser may take the graphics chip away: hide the canvas, then rebuild what three.js cannot restore by itself */
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); lost = true; canvas.style.visibility = "hidden"; });
  canvas.addEventListener("webglcontextrestored", function () { try { studio(); lost = false; canvas.style.visibility = ""; first = stale = true; last = performance.now(); poke(); } catch (e) { } });
  /* build the shaders for the lit chip early, so the first look inside does not stutter */
  setTimeout(function () { (window.requestIdleCallback || setTimeout)(function () { if (lost || glowL.visible) return; glowL.visible = true; R.compile(scene, cam); glowL.visible = false; }); }, 3000);
  kernel(0); size(); requestAnimationFrame(frame);
  return {
    /* blend between scenes a and b; the camera pulls back a little on the way. Reduced motion cuts instead */
    at: function (a, b, t) { if (still) t = t < .5 ? 0 : 1; var A = S[a], B = S[b], i; for (i = 0; i < 13; i++) want[i] = mix(A[i], B[i], t); want[3] += Math.sin(t * Math.PI) * Math.min(9, Math.hypot(A[0] - B[0], A[2] - B[2]) * .75); poke(); var c = t < .5 ? a : b; if (c !== cur) { cur = c; if (c === "bare") bt = 0; if (c === "kern") say("kern", mode, { t: run, p: prev, left: left }); } },
    bus: lights, yield: function () { poke(); if (mode === "run") setMode("pend", 1); }, turn: function (d) { poke(); ang += d; hold = 1.6; }, sleep: function (v) { paused = v; wake(); }, snap: function () { for (var i = 0; i < 13; i++) now[i] = want[i]; first = true; }, warp: function (s, v) { if (s === "bare") bt = v; if (s === "clock") ct = v; },
    stats: function () { return { level: level, ratio: dpr, frames: frames, lite: lite, calls: R.info.render.calls, triangles: R.info.render.triangles, programs: R.info.programs.length }; } };
};
