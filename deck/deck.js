// Controls for the Unsleep slide deck: navigation, scaling, notes and theme.
// Right arrow, Space or a click on the right moves forward; left arrow or a left click goes back.
// F toggles full screen, N shows the speaker notes, T switches between night and day.
// The slide number stays in the address bar, so a reload keeps your place.
// Every slide shows only its number; window.deck lets the editor add, remove and re-number slides.
(function () {
  const stage = document.querySelector(".stage");
  let slides = [];
  const panel = document.querySelector(".notes-panel");
  const hint = document.querySelector(".hint");
  let current = 0;

  function refresh() {
    slides = Array.from(document.querySelectorAll(".slide"));
    slides.forEach(function (s, i) {
      const old = s.querySelector(".foot");
      if (old) old.remove();
      const foot = document.createElement("div");
      foot.className = "foot";
      foot.textContent = (i + 1) + " / " + slides.length;
      s.appendChild(foot);
    });
  }
  const editing = function (e) { return document.body.classList.contains("editing") || (e && e.target.closest && e.target.closest(".edit-ui")); };

  function fit() {
    const k = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = "translate(-50%, -50%) scale(" + k + ")";
  }

  function show(i) {
    current = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, j) {
      s.classList.toggle("active", j === current);
      s.setAttribute("aria-hidden", j === current ? "false" : "true");
    });
    const notes = slides[current].querySelector(".notes");
    panel.textContent = notes ? notes.textContent.trim().replace(/\n\s+/g, "\n") : "No notes for this slide";
    if (location.hash !== "#" + (current + 1)) history.replaceState(null, "", "#" + (current + 1));
  }

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || editing(e)) return;
    const k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") { e.preventDefault(); show(current + 1); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { e.preventDefault(); show(current - 1); }
    else if (k === "Home") show(0);
    else if (k === "End") show(slides.length - 1);
    else if (k === "n" || k === "N") panel.classList.toggle("open");
    else if (k === "t" || k === "T") document.documentElement.dataset.theme = document.documentElement.dataset.theme === "day" ? "night" : "day";
    else if (k === "f" || k === "F") {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    }
  });

  document.addEventListener("click", function (e) {
    if (editing(e) || e.target.closest("a") || e.target.closest(".notes-panel")) return;
    show(e.clientX < window.innerWidth / 3 ? current - 1 : current + 1);
  });

  let touchX = null;
  document.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (touchX === null || editing(e)) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(dx < 0 ? current + 1 : current - 1);
    touchX = null;
  });

  window.addEventListener("resize", fit);
  window.addEventListener("hashchange", function () { show(parseInt(location.hash.slice(1), 10) - 1 || 0); });
  setTimeout(function () { hint.style.display = "none"; }, 6000);
  window.deck = { refresh: refresh, show: show, current: function () { return current; } };
  refresh();
  fit();
  show(parseInt(location.hash.slice(1), 10) - 1 || 0);
})();
