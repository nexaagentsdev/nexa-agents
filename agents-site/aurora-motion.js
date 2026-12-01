// Nexa Aurora motion: adds the light curtains, follows scroll and (on computers) the cursor.
// Everything is batched into one animation frame and only touches CSS variables.
(() => {
  "use strict";
  const aurora = document.querySelector(".aurora");
  if (!aurora) return;

  // Curtains + cursor light
  if (!aurora.querySelector(".ribbons")) {
    aurora.insertAdjacentHTML("beforeend",
      '<div class="ribbons"><span class="ribbon r1"></span><span class="ribbon r2"></span><span class="ribbon r3"></span></div><span class="spot"></span>');
  }

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches && innerWidth > 820;
  let frame = 0, sy = 0, mx = innerWidth / 2, my = innerHeight / 3, spot = 0;

  function render() {
    frame = 0;
    aurora.style.setProperty("--sy", sy.toFixed(3));
    if (finePointer) {
      aurora.style.setProperty("--mx", mx + "px");
      aurora.style.setProperty("--my", my + "px");
      aurora.style.setProperty("--spot", spot);
    }
  }
  const queue = () => { if (!frame) frame = requestAnimationFrame(render); };

  // Scroll progress from the page, or from Studio's chat area
  const scroller = document.querySelector("#scroll");
  function readScroll() {
    const el = scroller || document.documentElement;
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    sy = Math.min(1, Math.max(0, (scroller ? el.scrollTop : scrollY) / max));
    queue();
  }
  if (!reduce) {
    (scroller || window).addEventListener("scroll", readScroll, { passive: true });
    readScroll();
  }

  // Cursor light (computers only)
  if (finePointer && !reduce) {
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; spot = 1; queue(); }, { passive: true });
    document.addEventListener("pointerleave", () => { spot = 0; queue(); });
  }

  // Save battery: pause when the tab is hidden
  document.addEventListener("visibilitychange", () => aurora.classList.toggle("paused", document.hidden));
})();
