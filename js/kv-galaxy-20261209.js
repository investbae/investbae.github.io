/* KVMI home - "Venture Universe" as a 3D galaxy sculpture (2026-12-09; motion round 2026-12-11 «움직이지 않는다»).
   Canvas2D, no dependencies (self-hosted for the site CSP). Abstract art: it draws no real data.
   - seeded PRNG: every visit draws the same galaxy (stable screenshots and contrast checks)
   - one turn in PERIOD s, a slow sway inside the pointer-tilt range, and star twinkle that only dims (a star is never
     brighter than in the still frame); pointer tilt; 30 fps cap; stops off screen or in a hidden tab
   - motion choice, localStorage "kvGalaxy": "off" = paused by the visitor; "on" = motion asked for on a device that
     prefers reduced motion (written only by a press made there); absent = follow the device (moving unless
     prefers-reduced-motion). Under reduced motion nothing moves until the visitor presses the button, which is always
     shown and names what a press will do (WCAG 2.2.2: a pause control for content that moves by itself).
   - the same choice and buttons drive the KO home «벤처 유니버스» card: a slow drift of the /universe/ still plus a few
     twinkling stars, under the card's own shading (the copy never sits on a brighter background than the still)
   Markup: <canvas data-kv-galaxy> in the hero; <button data-kv-galaxy-toggle> (hero, card);
   card: .kv-universe-feature__art > .kv-universe-feature__pic > canvas[data-kv-universe-sky]. */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  var TEST = /[?&]kvtest\b/.test(location.search);
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function sprite(size, stops) {
    var c = document.createElement("canvas"); c.width = c.height = size;
    var g = c.getContext("2d"), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (var k = 0; k < stops.length; k++) gr.addColorStop(stops[k][0], stops[k][1]);
    g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
  }

  // ---------- motion choice (one for the whole page) ----------
  var KEY = "kvGalaxy";
  var mq = null; try { mq = window.matchMedia("(prefers-reduced-motion: reduce)"); } catch (e) {}
  var reduce = !!(mq && mq.matches);
  var choice = null; try { var c0 = localStorage.getItem(KEY); if (c0 === "on" || c0 === "off") choice = c0; } catch (e) {}
  function moving() { return choice === "on" || (choice === null && !reduce); }
  var btns = Array.prototype.slice.call(document.querySelectorAll("[data-kv-galaxy-toggle]"));
  var parts = [];                                   // sync functions of the hero galaxy and the card
  function paintButtons() {
    var paused = !moving();
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      btn.hidden = false;
      btn.setAttribute("data-state", paused ? "paused" : "playing");
      btn.removeAttribute("aria-pressed");   // the name says what a press does and changes with the state: no aria-pressed on top
      var lbl = paused ? btn.getAttribute("data-play") : btn.getAttribute("data-pause");
      if (lbl) btn.setAttribute("aria-label", lbl);
      var tx = btn.querySelector("[data-kv-galaxy-text]");
      if (tx) tx.textContent = paused ? btn.getAttribute("data-play-text") : btn.getAttribute("data-pause-text");
    }
  }
  function syncAll() { for (var i = 0; i < parts.length; i++) parts[i](); paintButtons(); }
  function press() {
    if (moving()) choice = "off";
    else choice = reduce ? "on" : null;             // under no-preference a resume just returns to the device default
    try { if (choice) localStorage.setItem(KEY, choice); else localStorage.removeItem(KEY); } catch (e) {}
    syncAll();
  }
  for (var bi = 0; bi < btns.length; bi++) btns[bi].addEventListener("click", press);
  if (mq) {
    var onPref = function (e) { reduce = e.matches; syncAll(); };
    if (mq.addEventListener) mq.addEventListener("change", onPref); else if (mq.addListener) mq.addListener(onPref);
  }

  // =====================================================================================================
  // hero galaxy
  // =====================================================================================================
  (function () {
    var cv = document.querySelector("canvas[data-kv-galaxy]");
    if (!cv) return;
    var ctx = cv.getContext && cv.getContext("2d");
    if (!ctx) return;
    var host = cv.parentElement;                         // sized layer (the hero's art layer)
    var stage = cv.closest("[data-kv-galaxy-stage]") || host;   // receives the pointer (the copy sits above the art)

    // ---------- seeded random ----------
    var R = mulberry32(20261209);
    function gauss() { var u = R() || 1e-9, v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }

    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    var DPR = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
    var N = small ? 5200 : 10000;

    // ---------- palette: amber core -> pale blue -> cobalt -> violet rim; a few mint and rose star-forming knots ----------
    // stellar colours of the /universe/ page (STAR_SPECTRA) plus the brand mint for star-forming knots
    var PAL = [[255, 214, 168], [255, 236, 214], [222, 232, 255], [184, 208, 255], [150, 185, 255], [118, 150, 238], [98, 126, 214], [198, 234, 220], [150, 222, 200]];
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
      if (u < 0.07) {                                          // bulge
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
        kind = 4; r = 0.30 + R() * 0.70;
        var t2 = R() * TAU, p2 = Math.acos(2 * R() - 1);
        x = r * Math.sin(p2) * Math.cos(t2); y = r * Math.sin(p2) * Math.sin(t2); z = r * Math.cos(p2) * 0.7;
      }
      X[i] = x; Y[i] = y; Z[i] = z;
      var rad = Math.sqrt(x * x + y * y);
      C[i] = kind === 4 ? 2 : colFor(rad, kind);
      S[i] = kind === 3 ? 2.2 + R() * 1.4 : kind === 0 ? 0.7 + R() * 0.8 : kind === 4 ? 0.5 + R() * 0.5 : 0.45 + Math.pow(R(), 4) * 1.9;
      B[i] = kind === 0 ? 0.30 + R() * 0.30 : kind === 2 ? 0.12 + R() * 0.2 : kind === 4 ? 0.04 + R() * 0.08 : kind === 3 ? 0.7 : 0.28 + R() * 0.6;
    }

    // ---------- far stars (static field, parallax with the tilt) ----------
    var NF = small ? 120 : 260, FX = new Float32Array(NF), FY = new Float32Array(NF), FA = new Float32Array(NF), FC = new Uint8Array(NF);
    for (var f0 = 0; f0 < NF; f0++) { FX[f0] = R(); FY[f0] = R(); FA[f0] = 0.10 + Math.pow(R(), 2) * 0.32; FC[f0] = R() < 0.6 ? 2 : R() < 0.5 ? 1 : 4; }

    // ---------- twinkle (own PRNG: the galaxy above stays the same point for point) ----------
    // a star's light is multiplied by 1 - depth * (0.5 - 0.5 sin(2 pi t / period + phase)): at most its still-frame light
    var RT = mulberry32(20261211);
    var TWP = new Float32Array(N), TWH = new Float32Array(N), FWP = new Float32Array(NF), FWH = new Float32Array(NF);
    for (var w0 = 0; w0 < N; w0++) { TWP[w0] = 2.4 + RT() * 4.6; TWH[w0] = RT() * TAU; }
    for (var w1 = 0; w1 < NF; w1++) { FWP[w1] = 2.0 + RT() * 4.0; FWH[w1] = RT() * TAU; }
    function tw(T, p, h, depth) { return peakAll ? 1 : 1 - depth * (0.5 - 0.5 * Math.sin(TAU * T / p + h)); }

    // ---------- glow sprites ----------
    var CORE = sprite(256, [[0, "rgba(255,214,168,0.40)"], [0.12, "rgba(255,200,150,0.22)"], [0.4, "rgba(140,170,255,0.08)"], [1, "rgba(80,110,220,0)"]]);
    var HAZE = sprite(256, [[0, "rgba(110,140,230,0.16)"], [0.45, "rgba(70,100,200,0.06)"], [1, "rgba(40,70,180,0)"]]);

    // ---------- layout ----------
    var W = 0, H = 0, cx = 0, cy = 0, scale = 0;
    function layout() {
      var rect = host.getBoundingClientRect();
      W = Math.max(1, rect.width); H = Math.max(1, rect.height);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      var wide = W >= 900;
      var mid = wide && W < 1280;                      // 900-1279: the copy column takes more of the width
      // 2026-12-10 «은하를 더 크게»: about a third larger than 12/09
      cx = mid ? W * 0.80 : wide ? W * 0.74 : W * 0.55;
      cy = wide ? H * 0.47 : H * 0.21;
      scale = mid ? Math.min(W * 0.27, H * 0.66) : wide ? Math.min(W * 0.36, H * 0.84) : Math.min(W * 0.74, H * 0.31);
    }

    // ---------- state ----------
    var visible = !document.hidden, onScreen = true, running = false, raf = 0, frozen = false, peakAll = false;
    // 2026-12-11 «움직이지 않는다»: one turn in 300 s read as a still picture -> one turn in PERIOD s
    var PERIOD = 120, SPIN = TAU / PERIOD;
    var ROT0 = 38 * TAU / 300;                      // the start pose of 12/09 (38 s at the old speed): same still frame
    var T = ROT0 / SPIN, T0 = T, last = 0;          // T: seconds of motion
    var tiltX = 0, tiltY = 0, aimX = 0, aimY = 0;
    var INCL = 1.08, YAW = -0.42;
    var TXMAX = 0.15, TYMAX = 0.08;                 // the pointer-tilt range; sway + tilt stay inside it
    function clamp(v, m) { return v < -m ? -m : v > m ? m : v; }

    // bucketed drawing: 9 colours x 4 alpha levels (small points); glow sprites one by one (they twinkle)
    var NB = PAL.length * 4, bx = [], by = [], bs = [], bn = new Int32Array(NB);
    for (var b = 0; b < NB; b++) { bx.push(new Float32Array(N)); by.push(new Float32Array(N)); bs.push(new Float32Array(N)); }
    var GX = new Float32Array(N), GY = new Float32Array(N), GS = new Float32Array(N), GA = new Float32Array(N), GC = new Uint8Array(N);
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
      // slow sway (zero at the start pose), added to the pointer tilt and kept inside its range
      var st = T - T0;
      var tX = clamp(tiltX + 0.06 * Math.sin(TAU * st / 53), TXMAX), tY = clamp(tiltY + 0.03 * Math.sin(TAU * st / 71), TYMAX);
      var inc = INCL + tY, ci = Math.cos(inc), si = Math.sin(inc);
      var yaw = YAW + tX, cyw = Math.cos(yaw), syw = Math.sin(yaw);
      var D = 3.2;
      // far stars: shift a little with the tilt, so the galaxy reads in front of them; twinkle (dim only)
      var ox = -tX * 40, oy = -tY * 40;
      for (var fi = 0; fi < NF; fi++) {
        ctx.globalAlpha = FA[fi] * tw(T, FWP[fi], FWH[fi], 0.65); ctx.fillStyle = FILL[FC[fi]];
        var fx = ((FX[fi] * W + ox) % W + W) % W, fy = ((FY[fi] * H + oy) % H + H) % H;
        ctx.fillRect(fx, fy, 1, 1);
      }
      // haze and core
      ctx.globalAlpha = 1;
      var hs = scale * 3.0; ctx.drawImage(HAZE, cx - hs / 2, cy - hs / 2 * 0.62, hs, hs * 0.62);
      bn.fill(0);
      var gn = 0;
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
        var s = S[i] * (0.75 + 0.5 * depth) * f;
        if (s < 1.6) { var k = C[i] * 4 + al, n = bn[k]++; bx[k][n] = px; by[k][n] = py; bs[k][n] = s; }
        else { GX[gn] = px; GY[gn] = py; GS[gn] = s; GA[gn] = ALPHA[al] * tw(T, TWP[i], TWH[i], 0.5); GC[gn] = C[i]; gn++; }
      }
      for (var kk = 0; kk < NB; kk++) {
        var cnt = bn[kk]; if (!cnt) continue;
        ctx.fillStyle = FILL[(kk / 4) | 0]; ctx.globalAlpha = ALPHA[kk & 3];
        var ax = bx[kk], ay = by[kk], as = bs[kk];
        for (var j = 0; j < cnt; j++) { var s2 = as[j]; ctx.fillRect(ax[j] - s2 / 2, ay[j] - s2 / 2, s2, s2); }
      }
      for (var g = 0; g < gn; g++) {
        var q = GS[g] * 2.4; ctx.globalAlpha = GA[g];
        ctx.drawImage(DOT[GC[g]], GX[g] - q / 2, GY[g] - q / 2, q, q);
      }
      ctx.globalAlpha = peakAll ? 1 : 0.86 + 0.14 * Math.cos(TAU * st / 9);   // the core breathes (never above its still light)
      var cs = scale * 0.95; ctx.drawImage(CORE, cx - cs / 2, cy - cs / 2 * 0.8, cs, cs * 0.8);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    function frame(now) {
      raf = 0;
      if (!running) return;
      // ~30 fps: skip a frame only when less than 28 ms passed (60/120/144 Hz displays draw every 2nd/4th/5th frame; a
      // 30 Hz loop, as in remote desktop sessions, draws every frame); the step follows the clock up to 0.25 s, so the
      // turn keeps its speed when frames come slowly (12/11: a 32 ms gate on a 32 Hz loop drew at 16 fps and turned 20% slow)
      if (last && now - last < 28) { raf = requestAnimationFrame(frame); return; }
      var dt = last ? Math.min(0.25, (now - last) / 1000) : 0; last = now;
      T += dt;
      tiltX += (aimX - tiltX) * Math.min(1, dt * 2.2); tiltY += (aimY - tiltY) * Math.min(1, dt * 2.2);
      draw();
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      var should = moving() && !frozen && visible && onScreen;
      if (should && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
      if (!should && running) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
      if (!running) draw();
    }
    parts.push(sync);

    layout(); draw();
    cv.setAttribute("data-ready", "1"); host.setAttribute("data-galaxy-ready", "1");
    window.addEventListener("resize", function () {
      small = Math.min(window.innerWidth, window.innerHeight) < 700;
      DPR = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
      layout(); if (!running) draw();
    });
    document.addEventListener("visibilitychange", function () { visible = !document.hidden; sync(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; sync(); }).observe(host);
    stage.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      var r = host.getBoundingClientRect();
      aimX = ((e.clientX - r.left) / r.width - 0.5) * 0.30;
      aimY = ((e.clientY - r.top) / r.height - 0.5) * 0.16;
    });
    stage.addEventListener("pointerleave", function () { aimX = 0; aimY = 0; });
    if (TEST) {   // test hooks (only with ?kvtest)
      // freeze at motion time t (s) and pointer tilt (rad); t = 0 .. PERIOD is one full turn; peak: every star and the core
      // at full light (the brightest the twinkle can reach), for contrast checks
      window.kvGalaxyAt = function (t, tx, ty, peak) { frozen = true; sync(); T = t; tiltX = aimX = tx || 0; tiltY = aimY = ty || 0; peakAll = !!peak; draw(); peakAll = false; return T; };
      window.kvGalaxyState = function () { return { T: T, rot: T * SPIN, period: PERIOD, running: running, now: performance.now() }; };
      window.kvGalaxySpin = function (p) { var rot = T * SPIN; PERIOD = p; SPIN = TAU / p; T = rot / SPIN; T0 = T; return PERIOD; };   // try another speed
    }
  })();

  // =====================================================================================================
  // KO home card «벤처 유니버스»: the /universe/ still drifts slowly and a few of its stars twinkle
  // =====================================================================================================
  (function () {
    var art = document.querySelector(".kv-universe-feature__art");
    if (!art) return;
    var pic = art.querySelector(".kv-universe-feature__pic");
    var sky = art.querySelector("canvas[data-kv-universe-sky]");
    var g = sky && sky.getContext && sky.getContext("2d");
    var host = art.parentElement || art;
    // drift: a Web Animation on the picture (compositor; independent of the stylesheets' «animation:none» blocks)
    var DUR = 30000, anim = null;
    try {
      if (pic && pic.animate) {
        anim = pic.animate([{ transform: "translate3d(3%, 2.4%, 0) scale(1)" }, { transform: "translate3d(-3%, -2.4%, 0) scale(1.07)" }],
          { duration: DUR, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
        anim.pause(); anim.currentTime = 0;
      }
    } catch (e) { anim = null; }
    // twinkling stars on the right two thirds (the copy sits on the left, under the darkest shading)
    var RS = mulberry32(20261212), NS = 46;
    var SX = new Float32Array(NS), SY = new Float32Array(NS), SR = new Float32Array(NS), SP = new Float32Array(NS), SH = new Float32Array(NS), SC = new Uint8Array(NS);
    for (var k = 0; k < NS; k++) {
      SX[k] = 0.34 + RS() * 0.64; SY[k] = 0.04 + RS() * 0.92; SR[k] = 3 + Math.pow(RS(), 3) * 9;
      SP[k] = 3.2 + RS() * 5.6; SH[k] = RS() * TAU; SC[k] = RS() < 0.55 ? 0 : RS() < 0.6 ? 1 : 2;
    }
    var GLOW = [sprite(32, [[0, "rgba(255,255,255,1)"], [0.22, "rgba(222,232,255,0.55)"], [1, "rgba(184,208,255,0)"]]),
                sprite(32, [[0, "rgba(255,246,228,1)"], [0.22, "rgba(255,226,190,0.5)"], [1, "rgba(255,214,168,0)"]]),
                sprite(32, [[0, "rgba(232,255,246,1)"], [0.22, "rgba(198,234,220,0.5)"], [1, "rgba(150,222,200,0)"]])];
    var W = 0, H = 0, dpr = 1, t = 0, last = 0, running = false, raf = 0, frozen = false, onScreen = false, visible = !document.hidden, peak = false;
    function layout() {
      if (!g) return;
      var small = Math.min(window.innerWidth, window.innerHeight) < 700;
      dpr = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5);
      W = Math.max(1, sky.clientWidth); H = Math.max(1, sky.clientHeight);   // layout size (the drift transform is not counted)
      sky.width = Math.round(W * dpr); sky.height = Math.round(H * dpr);
    }
    function draw() {
      if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      for (var k = 0; k < NS; k++) {
        var w = 0.5 + 0.5 * Math.sin(TAU * t / SP[k] + SH[k]);
        var a = peak ? 1 : w * w * w;                   // mostly faint, a short bright peak (peak: test hook, every star at once)
        if (a < 0.02) continue;
        var q = SR[k] * (0.7 + 0.3 * a);
        g.globalAlpha = 0.9 * a;
        g.drawImage(GLOW[SC[k]], SX[k] * W - q, SY[k] * H - q, q * 2, q * 2);
        if (SR[k] > 6 && a > 0.35) {                  // the brightest ones: a thin four-point glint
          g.globalAlpha = 0.5 * a; g.fillStyle = "#ffffff";
          var L = q * 1.9, cx = SX[k] * W, cy = SY[k] * H;
          g.fillRect(cx - L, cy - 0.5, 2 * L, 1); g.fillRect(cx - 0.5, cy - L, 1, 2 * L);
        }
      }
      // a rare shooting star (one in 13 s, 1.1 s long, the first 4 s after the card starts moving), upper right to lower left
      var cyc = 13, ph = (t + 9) % cyc, n = Math.floor((t + 9) / cyc);
      if (ph < 1.1) {
        var u = ph / 1.1, fade = Math.sin(Math.PI * u);
        var sx = W * (0.92 - 0.05 * (n % 3)) - u * W * 0.26, sy = H * (0.10 + 0.12 * (n % 2)) + u * H * 0.30;
        var len = Math.min(170, W * 0.16), dx = 0.86 * len, dy = -0.50 * len;
        var gr = g.createLinearGradient(sx, sy, sx + dx, sy + dy);
        gr.addColorStop(0, "rgba(255,255,255," + (0.85 * fade).toFixed(3) + ")"); gr.addColorStop(1, "rgba(184,208,255,0)");
        g.globalAlpha = 1; g.strokeStyle = gr; g.lineWidth = 1.4; g.lineCap = "round";
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + dx, sy + dy); g.stroke();
      }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    }
    function frame(now) {
      raf = 0;
      if (!running) return;
      if (last && now - last < 28) { raf = requestAnimationFrame(frame); return; }   // ~30 fps (as above)
      var dt = last ? Math.min(0.25, (now - last) / 1000) : 0; last = now;
      t += dt; draw();
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      var should = moving() && !frozen && visible && onScreen;
      if (should && !running) { running = true; last = 0; if (anim) anim.play(); raf = requestAnimationFrame(frame); }
      if (!should && running) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
      if (!should) { if (anim && anim.playState !== "paused") anim.pause(); draw(); }
    }
    parts.push(sync);
    layout(); draw();
    art.setAttribute("data-ready", "1");
    window.addEventListener("resize", function () { layout(); if (!running) draw(); });
    document.addEventListener("visibilitychange", function () { visible = !document.hidden; sync(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; sync(); }).observe(host);
    else onScreen = true;
    if (TEST) {   // test hook (only with ?kvtest): freeze the drift at p (0 = start, 1 = far end), the stars at time s;
                  // all = every star at its brightest at once (a worst case that never happens on its own)
      window.kvUniverseCardAt = function (p, s, all) { frozen = true; sync(); if (anim) { anim.pause(); anim.currentTime = Math.max(0, Math.min(1, p)) * DUR; } t = s || 0; peak = !!all; draw(); peak = false; return p; };
    }
  })();

  syncAll();
})();
