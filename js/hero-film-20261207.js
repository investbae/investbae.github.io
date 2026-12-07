/* KVMI home hero film (2026-12-07).
   - Poster <picture> is the content image; the muted loop is decoration layered on top.
   - No video is requested under prefers-reduced-motion or Save-Data, or without JS.
   - Desktop/mobile cuts are chosen with matchMedia; a visible button pauses and resumes.
   - Playback stops while the hero is off screen or the tab is hidden. */
(function () {
  "use strict";
  var root = document.querySelector("[data-kf-film]");
  if (!root) return;
  var video = root.querySelector("video");
  var btn = root.querySelector(".kf-film__toggle");
  if (!video || !btn) return;

  var mm = window.matchMedia ? function (q) { return window.matchMedia(q); } : null;
  var reduce = mm ? mm("(prefers-reduced-motion: reduce)") : null;
  var narrow = mm ? mm("(max-width: 799px)") : null;
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if ((conn && conn.saveData) || (reduce && reduce.matches)) return;

  var userPaused = false;
  var inView = true;
  var label = btn.querySelector(".kf-film__toggle-text");

  function setButton(paused) {
    var text = paused ? btn.getAttribute("data-play") : btn.getAttribute("data-pause");
    btn.setAttribute("aria-label", text);
    btn.setAttribute("data-state", paused ? "paused" : "playing");
    if (label) label.textContent = paused ? btn.getAttribute("data-play-text") : btn.getAttribute("data-pause-text");
  }

  function wanted() {
    return narrow && narrow.matches ? video.getAttribute("data-src-mobile") : video.getAttribute("data-src-desktop");
  }

  function tryPlay() {
    if (userPaused || !inView || document.hidden) return;
    var p = video.play();
    if (p && typeof p.catch === "function") {
      p.catch(function () { root.classList.remove("is-playing"); setButton(true); });
    }
  }

  function load() {
    var src = wanted();
    if (!src) return;
    if (video.getAttribute("src") !== src) {
      root.classList.remove("is-playing");
      video.setAttribute("src", src);
      video.load();
    }
    tryPlay();
  }

  video.muted = true;
  video.defaultMuted = true;
  video.setAttribute("muted", "");

  video.addEventListener("playing", function () {
    root.classList.add("is-playing");
    btn.hidden = false;
    setButton(false);
  });
  video.addEventListener("pause", function () { setButton(true); });
  video.addEventListener("error", function () { root.classList.remove("is-playing"); btn.hidden = true; });

  btn.addEventListener("click", function () {
    if (video.paused) { userPaused = false; tryPlay(); }
    else { userPaused = true; video.pause(); }
  });

  if (reduce && reduce.addEventListener) {
    reduce.addEventListener("change", function (e) {
      if (e.matches) { userPaused = true; video.pause(); root.classList.remove("is-playing"); btn.hidden = true; }
    });
  }
  if (narrow && narrow.addEventListener) {
    narrow.addEventListener("change", function () { load(); });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (!video.paused) video.pause(); } else { tryPlay(); }
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (!inView) { if (!video.paused) video.pause(); } else { tryPlay(); }
    }, { threshold: 0.15 }).observe(root);
  }

  load();
})();
