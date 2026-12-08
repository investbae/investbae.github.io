/* KVMI home hero - "Venture Universe" as a 3D galaxy sculpture (2026-12-09).
   Canvas2D, no dependencies (self-hosted for the site CSP). Abstract art: it draws no real data.
   - seeded PRNG: every visit draws the same galaxy (stable screenshots and contrast checks)
   - slow spin + pointer tilt; static frame under prefers-reduced-motion; pause button ([data-kv-galaxy-toggle])
   - stops when the hero is off screen or the tab is hidden; smaller point budget and DPR cap on phones
   Markup: <canvas data-kv-galaxy> inside the hero; optional <button data-kv-galaxy-toggle>. */
(function () {
  "use strict";
  var cv = document.querySelector("canvas[data-kv-galaxy]");
  if (!cv) return;
  var ctx = cv.getContext && cv.getContext("2d");
  if (!ctx) return;
  var host = cv.parentElement;                         // sized layer (the hero's art layer)
  var stage = cv.closest("[data-kv-galaxy-stage]") || host;   // receives the pointer (the copy sits above the art)
  var btn = document.querySelector("[data-kv-galaxy-toggle]");
  var TAU = Math.PI * 2;

  // ---------- seeded random ----------
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var R = mulberry32(20261209);
  function gauss() { var u = R() || 1e-9, v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }

  var small = Math.min(window.innerWidth, window.innerHeight) < 700;
  var DPR = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
  var N = small ? 6500 : 16000;

  // ---------- palette: amber core -> pale blue -> cobalt -> violet rim; a few mint and rose star-forming knots ----------
  var PAL = [[255, 214, 160], [255, 236, 210], [214, 226, 255], [150, 176, 255], [96, 128, 255], [128, 104, 255], [170, 120, 255], [120, 236, 205], [255, 150, 190]];
  function colFor(r, kind) {
    if (kind === 3) return R() < 0.5 ? 7 : 8;            // knots
    if (r < 0.10) return R() < 0.7 ? 0 : 1;
    if (r < 0.28) return R() < 0.5 ? 1 : 2;
    if (r < 0.55) return R() < 0.55 ? 3 : 2;
    if (r < 0.80) return R() < 0.6 ? 4 : 5;
    return R() < 0.5 ? 5 : 6;
  }

  // ---------- build the galaxy (unit radius, disk in the xy plane) ----------
  var X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), S = new Float32Array(N), B = new Float32Array(N), C = new Uint8Array(N);
  var ARMS = 4, PITCH = 2.15, r0 = 0.06;
  for (var i = 0; i < N; i++) {
    var u = R(), x, y, z, r, kind;
    if (u < 0.12) {                                          // bulge
      kind = 0; r = Math.abs(gauss()) * 0.085;
      var th = R() * TAU, ph = Math.acos(2 * R() - 1);
      x = r * Math.sin(ph) * Math.cos(th); y = r * Math.sin(ph) * Math.sin(th); z = r * Math.cos(ph) * 0.62;
    } else if (u < 0.86) {                                   // arms
      kind = 1; r = r0 + Math.pow(R(), 0.82) * (1 - r0);
      var arm = (R() * ARMS) | 0;
      var spread = 0.07 + 0.10 * r;
      var a = arm * TAU / ARMS + Math.log(r / r0) * PITCH + gauss() * spread;
      var rr = r * (1 + gauss() * 0.03);
      x = rr * Math.cos(a); y = rr * Math.sin(a); z = gauss() * 0.022 * (1.1 - 0.6 * r);
      if (R() < 0.012 && r > 0.3) kind = 3;
    } else if (u < 0.97) {                                   // inter-arm haze
      kind = 2; r = r0 + (-Math.log(1 - R() * 0.985)) * 0.32; if (r > 1.15) r = 1.15 * R();
      var a2 = R() * TAU; x = r * Math.cos(a2); y = r * Math.sin(a2); z = gauss() * 0.04;
    } else {                                                 // halo
      kind = 4; r = 0.35 + R() * 1.0;
      var t2 = R() * TAU, p2 = Math.acos(2 * R() - 1);
      x = r * Math.sin(p2) * Math.cos(t2); y = r * Math.sin(p2) * Math.sin(t2); z = r * Math.cos(p2) * 0.7;
    }
    X[i] = x; Y[i] = y; Z[i] = z;
    var rad = Math.sqrt(x * x + y * y);
    C[i] = kind === 4 ? 2 : colFor(rad, kind);
    S[i] = kind === 3 ? 2.2 + R() * 1.4 : kind === 0 ? 0.7 + R() * 0.8 : kind === 4 ? 0.5 + R() * 0.5 : 0.45 + Math.pow(R(), 4) * 1.9;
    B[i] = kind === 0 ? 0.55 + R() * 0.45 : kind === 2 ? 0.12 + R() * 0.2 : kind === 4 ? 0.08 + R() * 0.16 : kind === 3 ? 0.7 : 0.28 + R() * 0.6;
  }

  // ---------- glow sprites ----------
  function sprite(size, stops) {
    var c = document.createElement("canvas"); c.width = c.height = size;
    var g = c.getContext("2d"), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (var k = 0; k < stops.length; k++) gr.addColorStop(stops[k][0], stops[k][1]);
    g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
  }
  var CORE = sprite(256, [[0, "rgba(255,226,180,0.95)"], [0.12, "rgba(255,206,150,0.55)"], [0.4, "rgba(170,140,255,0.16)"], [1, "rgba(80,90,255,0)"]]);
  var HAZE = sprite(256, [[0, "rgba(110,120,255,0.20)"], [0.45, "rgba(70,90,230,0.08)"], [1, "rgba(40,60,200,0)"]]);

  // ---------- layout ----------
  var W = 0, H = 0, cx = 0, cy = 0, scale = 0;
  function layout() {
    var rect = host.getBoundingClientRect();
    W = Math.max(1, rect.width); H = Math.max(1, rect.height);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    var wide = W >= 900;
    var mid = wide && W < 1280;                      // 900-1279: the copy column takes more of the width
    cx = mid ? W * 0.80 : wide ? W * 0.715 : W * 0.55;
    cy = wide ? H * 0.46 : H * 0.20;
    scale = mid ? Math.min(W * 0.21, H * 0.52) : wide ? Math.min(W * 0.27, H * 0.62) : Math.min(W * 0.56, H * 0.24);
  }

  // ---------- state ----------
  var reduce = false;
  try { var mq = window.matchMedia("(prefers-reduced-motion: reduce)"); reduce = mq.matches; mq.addEventListener && mq.addEventListener("change", function (e) { reduce = e.matches; sync(); }); } catch (e) {}
  var paused = false;
  try { paused = localStorage.getItem("kvGalaxy") === "off"; } catch (e) {}
  var visible = true, onScreen = true, running = false, raf = 0;
  var T = 38.0, last = 0;                          // seconds of spin (start pose fixed)
  var tiltX = 0, tiltY = 0, aimX = 0, aimY = 0;
  var INCL = 1.08, YAW = -0.42, SPIN = TAU / 300;  // 1 turn per 5 minutes

  // bucketed drawing: 9 colours x 4 alpha levels
  var NB = PAL.length * 4, bx = [], by = [], bs = [], bn = new Int32Array(NB);
  for (var b = 0; b < NB; b++) { bx.push(new Float32Array(N)); by.push(new Float32Array(N)); bs.push(new Float32Array(N)); }
  var FILL = []; for (var c2 = 0; c2 < PAL.length; c2++) FILL.push("rgb(" + PAL[c2].join(",") + ")");
  var ALPHA = [0.22, 0.42, 0.66, 0.95];
  var DOT = [];                                  // soft round sprites for points of 1.6px and more
  for (var d = 0; d < PAL.length; d++) { var cc = PAL[d].join(","); DOT.push(sprite(32, [[0, "rgba(" + cc + ",1)"], [0.35, "rgba(" + cc + ",0.55)"], [1, "rgba(" + cc + ",0)"]])); }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    var rot = T * SPIN, cr = Math.cos(rot), sr = Math.sin(rot);
    var inc = INCL + tiltY, ci = Math.cos(inc), si = Math.sin(inc);
    var yaw = YAW + tiltX, cyw = Math.cos(yaw), syw = Math.sin(yaw);
    var D = 3.2;
    // haze and core
    ctx.globalAlpha = 1;
    var hs = scale * 3.0; ctx.drawImage(HAZE, cx - hs / 2, cy - hs / 2 * 0.62, hs, hs * 0.62);
    bn.fill(0);
    for (var i = 0; i < N; i++) {
      var x = X[i] * cr - Y[i] * sr, y = X[i] * sr + Y[i] * cr, z = Z[i];
      var y2 = y * ci - z * si, z2 = y * si + z * ci;         // incline about x
      var x3 = x * cyw + z2 * syw, z3 = -x * syw + z2 * cyw;  // yaw about y
      var f = D / (D - z3);
      var px = cx + x3 * scale * f, py = cy + y2 * scale * f;
      if (px < -4 || py < -4 || px > W + 4 || py > H + 4) continue;
      var depth = (z3 + 1.2) / 2.4;                            // 0 far .. 1 near
      var lv = B[i] * (0.55 + 0.6 * depth);
      var al = lv > 0.78 ? 3 : lv > 0.5 ? 2 : lv > 0.28 ? 1 : 0;
      var k = C[i] * 4 + al, n = bn[k]++;
      bx[k][n] = px; by[k][n] = py; bs[k][n] = S[i] * (0.75 + 0.5 * depth) * f;
    }
    for (var kk = 0; kk < NB; kk++) {
      var cnt = bn[kk]; if (!cnt) continue;
      ctx.fillStyle = FILL[(kk / 4) | 0]; ctx.globalAlpha = ALPHA[kk & 3];
      var ax = bx[kk], ay = by[kk], as = bs[kk], dot = DOT[(kk / 4) | 0];
      for (var j = 0; j < cnt; j++) {
        var s = as[j];
        if (s < 1.6) ctx.fillRect(ax[j] - s / 2, ay[j] - s / 2, s, s);
        else { var q = s * 2.4; ctx.drawImage(dot, ax[j] - q / 2, ay[j] - q / 2, q, q); }
      }
    }
    ctx.globalAlpha = 1;
    var cs = scale * 0.95; ctx.drawImage(CORE, cx - cs / 2, cy - cs / 2 * 0.8, cs, cs * 0.8);
    ctx.globalCompositeOperation = "source-over";
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    T += dt;
    tiltX += (aimX - tiltX) * Math.min(1, dt * 2.2); tiltY += (aimY - tiltY) * Math.min(1, dt * 2.2);
    draw();
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    var should = !paused && !reduce && visible && onScreen;
    if (should && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    if (!should && running) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    if (!running) draw();
    if (btn) {
      btn.hidden = reduce;
      btn.setAttribute("data-state", paused ? "paused" : "playing");
      btn.setAttribute("aria-pressed", paused ? "true" : "false");
      var lbl = paused ? btn.getAttribute("data-play") : btn.getAttribute("data-pause");
      if (lbl) btn.setAttribute("aria-label", lbl);
      var tx = btn.querySelector("[data-kv-galaxy-text]");
      if (tx) tx.textContent = paused ? btn.getAttribute("data-play-text") : btn.getAttribute("data-pause-text");
    }
  }

  layout(); draw();
  cv.setAttribute("data-ready", "1"); host.setAttribute("data-galaxy-ready", "1");
  window.addEventListener("resize", function () { layout(); if (!running) draw(); });
  document.addEventListener("visibilitychange", function () { visible = !document.hidden; sync(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; sync(); }).observe(host);
  stage.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    var r = host.getBoundingClientRect();
    aimX = ((e.clientX - r.left) / r.width - 0.5) * 0.30;
    aimY = ((e.clientY - r.top) / r.height - 0.5) * 0.16;
  });
  stage.addEventListener("pointerleave", function () { aimX = 0; aimY = 0; });
  if (btn) btn.addEventListener("click", function () { paused = !paused; try { localStorage.setItem("kvGalaxy", paused ? "off" : "on"); } catch (e) {} sync(); });
  // test hook: render a given spin time (seconds) for screenshots
  window.kvGalaxyAt = function (t, tx, ty) {        // test hook: freeze at spin time t (s) and tilt (rad); stops the loop
    paused = true; sync(); T = t; tiltX = aimX = tx || 0; tiltY = aimY = ty || 0; draw(); return T;
  };
  sync();
})();
