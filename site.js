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

  // Capture modes: Screen / Window / Area switch. Cycles by itself (with a progress
  // bar on the active tab) while visible; a click picks a mode and stops the cycling.
  (function modes() {
    var bar = document.querySelector(".mode-switch");
    if (!bar) return;
    var tabs = Array.prototype.slice.call(bar.querySelectorAll('[role="tab"]'));
    var timer = null, visible = false, auto = !reduce;
    var current = 0;

    function show(i, restartScene) {
      current = i;
      tabs.forEach(function (tab, j) {
        var on = j === i;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(tab.getAttribute("aria-controls"));
        panel.hidden = !on;
        if (on && restartScene && !reduce) {
          var svg = panel.querySelector("svg.scene");
          if (svg) { svg.setCurrentTime(0); svg.unpauseAnimations(); }
        }
      });
      // restart the progress bar animation
      var tab = tabs[i], prog = tab.querySelector(".tab-progress");
      tab.style.setProperty("--dwell", tab.dataset.dwell + "s");
      prog.style.animation = "none"; void prog.offsetWidth; prog.style.animation = "";
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (!auto || !visible) return;
      timer = setTimeout(function () { show((current + 1) % tabs.length, true); }, tabs[current].dataset.dwell * 1000);
    }
    function stopAuto() {
      auto = false;
      bar.classList.remove("autoplay");
      clearTimeout(timer);
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { stopAuto(); show(i, true); });
      tab.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        stopAuto();
        var n = (i + d + tabs.length) % tabs.length;
        show(n, true);
        tabs[n].focus();
      });
    });

    if (auto && "IntersectionObserver" in window) {
      bar.classList.add("autoplay");
      new IntersectionObserver(function (entries) {
        var wasVisible = visible;
        visible = entries[0].isIntersecting;
        if (visible && !wasVisible) show(current, true);
        if (!visible) clearTimeout(timer);
      }, { threshold: 0.4 }).observe(document.querySelector(".mode-stage"));
    }
  })();

  // Working copy of Kadr's control panel (same rules as the app).
  (function panel() {
    var root = document.getElementById("kpanel");
    if (!root) return;
    var state = { mode: "screen", size: "0", fps: "60", format: "h264", quality: "medium" };
    var NATIVE = [3024, 1964];               // Built-in Retina Display, 120 Hz
    var GIF_WIDTH = { low: 480, medium: 720, high: 960 };
    var summary = document.getElementById("kp-summary");
    var toast = document.getElementById("kp-toast");
    var toastTimer;

    function say(text) {
      toast.textContent = text;
      toast.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2600);
    }

    function size() {
      var h = Number(state.size);
      if (!h) return NATIVE;
      return [Math.round(NATIVE[0] * h / NATIVE[1] / 2) * 2, h];
    }
    function container() { return state.format === "prores" || Number(state.fps) > 60 ? "MOV" : "MP4"; }
    function extension() { return state.format === "gif" ? "gif" : container().toLowerCase(); }

    function render() {
      root.querySelectorAll(".seg").forEach(function (seg) {
        seg.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.dataset.v === state[seg.dataset.name]));
        });
      });
      root.querySelectorAll("[data-only]").forEach(function (row) { row.hidden = row.dataset.only !== state.mode; });
      root.querySelectorAll("[data-hide-gif]").forEach(function (row) { row.hidden = state.format === "gif"; });
      root.querySelector('.seg[data-name="quality"]').classList.toggle("disabled", state.format === "prores");
      root.querySelectorAll("[data-audio]").forEach(function (row) { row.classList.toggle("disabled", state.format === "gif"); });

      if (state.format === "gif") {
        summary.textContent = "GIF · 20 FPS · up to " + GIF_WIDTH[state.quality] + " px wide · no sound";
        return;
      }
      var s = size(), fps = Number(state.fps), sizeText;
      if (state.mode === "window") sizeText = "window size";
      else if (state.mode === "area") sizeText = "area 1280 × 720";
      else sizeText = s[0] + " × " + s[1];
      var px = state.mode === "screen" ? s : [1280, 720];
      var codec = state.format === "prores" ? "ProRes"
        : state.format === "hevc" || px[0] * px[1] * fps > 400000000 ? "HEVC" : "H.264";
      summary.textContent = sizeText + " · " + fps + " FPS · " + codec + " in " + container();
    }

    root.querySelectorAll(".seg").forEach(function (seg) {
      seg.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        state[seg.dataset.name] = b.dataset.v;
        render();
      });
    });

    root.querySelectorAll(".switch").forEach(function (sw) {
      sw.addEventListener("click", function () {
        var on = sw.getAttribute("aria-checked") !== "true";
        sw.setAttribute("aria-checked", String(on));
        if (sw.id === "kp-cam") document.getElementById("kp-cam-note").hidden = !on;
      });
    });

    root.querySelectorAll(".kp-icon").forEach(function (b) {
      b.title = b.dataset.tip;
      b.addEventListener("click", function () { say(b.dataset.tip + "."); });
    });

    // Recording: Start → timer with Pause/Stop → Saved.
    var rec = document.getElementById("kp-rec"), live = document.getElementById("kp-live");
    var timeEl = document.getElementById("kp-time"), status = document.getElementById("kp-status");
    var pauseLabel = document.getElementById("kp-pause-label");
    var elapsed = 0, last = 0, ticking = null, paused = false;

    function tick() {
      var now = Date.now();
      if (!paused) elapsed += now - last;
      last = now;
      var s = Math.floor(elapsed / 1000);
      timeEl.textContent = pad(Math.floor(s / 60)) + ":" + pad(s % 60);
    }
    function setStatus(text, cls) {
      status.textContent = text;
      root.classList.remove("recording", "paused");
      if (cls) root.classList.add(cls);
    }

    rec.addEventListener("click", function () {
      if (state.mode === "window") say("In Kadr you'd now click the window to record.");
      if (state.mode === "area") say("In Kadr you'd now drag out the area to record.");
      elapsed = 0; last = Date.now(); paused = false;
      pauseLabel.textContent = "Pause";
      rec.hidden = true; live.hidden = false;
      setStatus("Recording", "recording");
      tick();
      ticking = setInterval(tick, 200);
      document.getElementById("kp-pause").focus();
    });
    document.getElementById("kp-pause").addEventListener("click", function () {
      paused = !paused;
      pauseLabel.textContent = paused ? "Resume" : "Pause";
      setStatus(paused ? "Paused" : "Recording", paused ? "paused" : "recording");
    });
    document.getElementById("kp-stop").addEventListener("click", function () {
      clearInterval(ticking);
      var name = "Recording " + timeEl.textContent + "." + extension();
      var trim = document.getElementById("kp-trim").getAttribute("aria-checked") === "true";
      say("Saved “" + name + "” to Movies → Kadr" + (trim ? ", and the trim editor opens." : "."));
      live.hidden = true; rec.hidden = false;
      setStatus("Ready to record");
      rec.focus();
    });

    render();
  })();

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
