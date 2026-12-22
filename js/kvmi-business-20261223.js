/* KVMI business renewal (2026-12-23). No network, no storage. Everything works without this file:
   the step line is drawn complete, details open with a tap, the copy buttons stay hidden.
   1) copy an address or a template  2) the step line grows once when it comes into view
   3) service details open for printing and close again after it  4) contact.html?about=… puts the subject into the empty message box */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var all = function (s, p) { return Array.prototype.slice.call((p || doc).querySelectorAll(s)); };

  /* 1) copy */
  var fallback = function (text) {
    var t = doc.createElement("textarea");
    t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    doc.body.appendChild(t); t.select();
    var ok = false; try { ok = doc.execCommand("copy"); } catch (e) {}
    doc.body.removeChild(t); return ok;
  };
  all("[data-bz-copy]").forEach(function (b) {
    var src = b.getAttribute("data-bz-copy");
    var box = b.closest(".bz-mail, .bz-memo") || doc;
    var out = box.querySelector("[data-bz-status]");
    var timer = null;
    var say = function (ok) {
      if (!out) return;
      out.textContent = ok ? b.getAttribute("data-bz-done") : "복사하지 못했습니다. 주소나 항목을 직접 선택해 복사해 주세요.";
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { out.textContent = ""; }, 6000);
    };
    b.hidden = false;
    b.addEventListener("click", function () {
      var text = src;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { say(true); }, function () { say(fallback(text)); });
      } else { say(fallback(text)); }
    });
  });

  /* 2) grow once in view */
  var grow = all("[data-bz-reveal]");
  if (grow.length && "IntersectionObserver" in window) {
    root.classList.add("bz-js");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { threshold: 0.35 });
    grow.forEach(function (g) { io.observe(g); });
    window.addEventListener("beforeprint", function () { grow.forEach(function (g) { g.classList.add("is-in"); }); });
  }

  /* 3) open for printing, then back to what the visitor had */
  var folds = all("details[data-bz-fold]"), were = null;
  window.addEventListener("beforeprint", function () { if (!were) { were = folds.map(function (d) { return d.open; }); } folds.forEach(function (d) { d.open = true; }); });
  window.addEventListener("afterprint", function () { if (were) { folds.forEach(function (d, i) { d.open = were[i]; }); were = null; } });

  /* 4) subject from the page the visitor came from; only an empty box is filled and the text stays editable */
  var ABOUT = {
    fund: "정책펀드의 효과나 출자 제도 연구",
    digital: "디지털자산 시장감시·이용자 보호 제도 연구",
    raising: "자금조달과 투자자 보호 제도 연구",
    s1: "벤처투자시장·정책금융 연구",
    s2: "금융·자본시장 규제와 입법 개선 연구",
    s3: "디지털금융·토큰증권 제도 연구",
    s4: "국제 금융법·비교법 연구",
    s5: "연구 기반 정책·제도 자문"
  };
  var TALK = "발표·토론 주제: \n행사 이름: \n희망 일정: ";
  var box = doc.querySelector('form[data-email-draft] textarea[name="message"]');
  var m = /[?&]about=([a-z0-9]+)/.exec(location.search);
  if (box && m && !box.value) {
    if (m[1] === "s6") box.value = TALK;
    else if (Object.prototype.hasOwnProperty.call(ABOUT, m[1])) box.value = "연구가 필요한 주제: " + ABOUT[m[1]] + "\n연구 결과를 활용할 곳: \n희망 일정: ";
  }
})();
