(function () {
  "use strict";
  // Motion choice "vmiMotion" (2026-12-11, the rule of js/kv-galaxy-20261209.js; js/universe.js reads it the same way):
  // "off" = paused by the visitor; "on" = motion asked for on a device that prefers reduced motion (written only by a
  // press made there); absent = follow the device. Under reduced motion the art stays still until the button is pressed.
  var key = "vmiMotion", btn = document.getElementById("uToggle");
  if (!btn) return;
  btn.hidden = false;                                  // HTML은 스크립트 없이 숨긴 상태로 둔다(P2-E1-F01).
  var preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  var choice = null, unavailable = false;
  try { var saved = localStorage.getItem(key); if (saved === "on" || saved === "off") choice = saved; } catch (e) {}
  function playing() { return choice === "on" || (choice === null && !preference.matches); }
  var status = document.createElement("span");
  status.id = "uMotionStatus";
  status.setAttribute("role", "status");
  status.style.display = "block";
  var hint = document.querySelector(".u-hint");
  if (hint) { hint.appendChild(status); btn.setAttribute("aria-describedby", status.id); }
  function refresh() {
    if (unavailable) return;
    var active = playing();
    // the button says what a press does; its name holds the same words (WCAG 2.5.3), so no aria-pressed on top
    var text = active ? "일시정지" : "움직임 켜기", label = "우주 효과 " + text;
    var note = !preference.matches ? "" : active
      ? "기기에 동작 줄이기가 설정되어 있지만, 선택에 따라 움직임을 켰습니다."
      : "기기의 동작 줄이기 설정에 따라 멈춰 두었습니다. «움직임 켜기» 단추를 누르면 움직입니다.";
    btn.textContent = "";
    var stateIcon = document.createElement("span");
    stateIcon.className = "kv-ui-icon kv-ui-icon--" + (active ? "pause" : "play");
    stateIcon.setAttribute("aria-hidden", "true");
    stateIcon.setAttribute("focusable", "false");
    btn.appendChild(stateIcon);
    btn.appendChild(document.createTextNode(text));   // a text node, not a new element
    btn.setAttribute("data-state", active ? "playing" : "paused");
    btn.removeAttribute("aria-pressed");
    btn.setAttribute("aria-label", label);
    btn.title = label;
    btn.removeAttribute("aria-disabled");
    status.textContent = note;
  }
  refresh();
  function disable() {                                // 캔버스를 쓸 수 없으면 재생 제어를 숨기고 설명은 보존한다.
    unavailable = true;
    btn.hidden = true;
    btn.setAttribute("aria-disabled", "true");
    if (hint) {
      Array.prototype.slice.call(hint.childNodes).forEach(function (n) { if (n !== status) hint.removeChild(n); });
    }
    status.textContent = "이 브라우저에서는 움직이는 효과를 표시할 수 없어 정적 화면만 보여 줍니다.";
  }
  if (document.documentElement.getAttribute("data-universe-canvas") === "off") disable();
  window.addEventListener("vmi-canvas-unavailable", disable);
  btn.addEventListener("click", function () {
    if (unavailable) return;
    if (playing()) choice = "off";
    else choice = preference.matches ? "on" : null;   // under no-preference a resume returns to the device default
    try { if (choice) localStorage.setItem(key, choice); else localStorage.removeItem(key); } catch (e) {}
    refresh();
    window.dispatchEvent(new CustomEvent("vmi-motion-change", { detail: { playing: playing(), choice: choice } }));
  });
  if (preference.addEventListener) preference.addEventListener("change", refresh);
  else preference.addListener(refresh);
})();
/* review v12 D-C5: small screens fold the description to two lines (CSS at 480px and below); the button unfolds it.
   Without this script the description stays whole and the button stays hidden. */
(function () {
  "use strict";
  var more = document.getElementById("uMore"), hero = document.querySelector(".u-hero");
  if (!more || !hero) return;
  more.hidden = false;
  hero.classList.add("is-folded");
  more.addEventListener("click", function () {
    var folded = hero.classList.toggle("is-folded");
    more.setAttribute("aria-expanded", folded ? "false" : "true");
    more.textContent = folded ? "설명 보기" : "설명 접기";
    window.dispatchEvent(new Event("resize"));      // js/universe.js re-reads the panel's box (label-free zone)
  });
})();
