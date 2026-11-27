// Kadr website: small interactions. Everything respects prefers-reduced-motion.
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var start = Date.now();
  function pad(n) { return String(n).padStart(2, "0"); }

  // REC timers: the viewfinder badge and the one inside the Screen scene.
  var heroTimer = document.getElementById("timer");
  var mini = document.querySelectorAll(".scene-timer");
  if (heroTimer && !reduce) {
    setInterval(function () {
      var s = Math.floor((Date.now() - start) / 1000);
      heroTimer.textContent = pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60);
      for (var i = 0; i < mini.length; i++) mini[i].textContent = pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60);
    }, 250);
  }

  // Mini Mac scenes: freeze on a finished frame when motion is reduced.
  if (reduce) {
    document.querySelectorAll("svg.scene").forEach(function (svg) {
      svg.setCurrentTime(2.6);
      svg.pauseAnimations();
    });
  }

  // Panel screenshot tilts toward the pointer.
  var stage = document.querySelector(".shot-stage");
  if (stage && !reduce && window.matchMedia("(pointer: fine)").matches) {
    var img = stage.querySelector("img");
    stage.addEventListener("pointermove", function (e) {
      var r = img.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      img.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
      img.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
    });
    stage.addEventListener("pointerleave", function () {
      img.style.setProperty("--ry", "0deg");
      img.style.setProperty("--rx", "0deg");
    });
  }

  // Reveal on scroll: feature list lights up, shortcut keys press themselves.
  function pressKeys(container) {
    if (reduce) return;
    var keys = container.querySelectorAll("kbd");
    keys.forEach(function (k, i) {
      setTimeout(function () { k.classList.add("pressed"); }, 220 * i);
      setTimeout(function () { k.classList.remove("pressed"); }, 220 * i + 420);
    });
  }
  var revealed = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        if (entry.target.id === "keys") pressKeys(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    revealed.forEach(function (el) { io.observe(el); });
  } else {
    revealed.forEach(function (el) { el.classList.add("in"); });
  }

  // The recording bar demo: drag it, pause, stop.
  var pill = document.getElementById("pill");
  var pillStage = document.getElementById("pill-stage");
  if (!pill || !pillStage) return;
  var timeEl = document.getElementById("pill-time");
  var toast = document.getElementById("pill-toast");
  var elapsed = 0, last = Date.now(), paused = false;

  setInterval(function () {
    var now = Date.now();
    if (!paused) elapsed += now - last;
    last = now;
    var s = Math.floor(elapsed / 1000);
    timeEl.textContent = pad(Math.floor(s / 60)) + ":" + pad(s % 60);
  }, 200);

  document.getElementById("pill-pause").addEventListener("click", function () {
    paused = !paused;
    pill.classList.toggle("paused", paused);
    this.setAttribute("aria-label", paused ? "Resume" : "Pause");
  });

  var toastTimer;
  document.getElementById("pill-stop").addEventListener("click", function () {
    toast.textContent = "Saved “Recording " + timeEl.textContent + ".mp4” to Movies";
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2200);
    elapsed = 0;
    paused = false;
    pill.classList.remove("paused");
  });

  // Dragging (mouse, pen or touch), kept inside the stage.
  var drag = null;
  pill.addEventListener("pointerdown", function (e) {
    if (e.target.closest("button")) return;
    var p = pill.getBoundingClientRect(), s = pillStage.getBoundingClientRect();
    drag = { dx: e.clientX - p.left, dy: e.clientY - p.top, s: s, w: p.width, h: p.height };
    pill.classList.add("dragging");
    pill.setPointerCapture(e.pointerId);
  });
  pill.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var x = Math.min(Math.max(e.clientX - drag.s.left - drag.dx, 6), drag.s.width - drag.w - 6);
    var y = Math.min(Math.max(e.clientY - drag.s.top - drag.dy, 6), drag.s.height - drag.h - 6);
    pill.style.translate = "0 0";
    pill.style.left = x + "px";
    pill.style.top = y + "px";
  });
  function endDrag() { drag = null; pill.classList.remove("dragging"); }
  pill.addEventListener("pointerup", endDrag);
  pill.addEventListener("pointercancel", endDrag);
})();
