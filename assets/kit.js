/* Órbita Jogos — camada comum dos jogos: marca, tutorial, transições, partículas, recorde, som. */
(function () {
  "use strict";
  var K = window.KIT || {};
  var $ = function (s) { return s ? document.querySelector(s) : null; };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--kit-c", K.color || "#4fe3ff");

  /* ---------- som da interface (respeita o som do jogo) ---------- */
  function soundOn() {
    var b = $(K.sound);
    if (!b) return true;
    var t = (b.textContent || "") + " " + (b.getAttribute("aria-label") || "");
    return !/deslig|mudo|🔇|off/i.test(t);
  }
  var AC = null;
  function tick(f, d, v) {
    if (!soundOn()) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d);
      g.gain.setValueAtTime(v || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }

  /* ---------- camada de efeitos (partículas) ---------- */
  var fx = document.createElement("canvas"); fx.id = "kit-fx"; fx.setAttribute("aria-hidden", "true");
  var cx = fx.getContext("2d"), parts = [], running = false, dpr = 1;
  function size() { dpr = Math.min(2, window.devicePixelRatio || 1); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; }
  function loop() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.t += 1; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.985;
      var a = 1 - p.t / p.life; if (a <= 0) { parts.splice(i, 1); continue; }
      cx.globalAlpha = a; cx.fillStyle = p.c;
      if (p.ring) { cx.strokeStyle = p.c; cx.lineWidth = 2.5 * a; cx.beginPath(); cx.arc(p.x, p.y, p.r + p.t * 1.6, 0, 6.283); cx.stroke(); }
      else if (p.sq) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.t * p.rot); cx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); cx.restore(); }
      else { cx.beginPath(); cx.arc(p.x, p.y, p.r * (0.4 + a * 0.6), 0, 6.283); cx.fill(); }
    }
    cx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(loop); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function go() { if (!running) { running = true; requestAnimationFrame(loop); } }
  var PAL = [K.color || "#4fe3ff", "#ffd84f", "#ff5fdc", "#ffffff"];
  function burst(x, y, n, spd) {
    if (reduce) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, s = (0.6 + Math.random()) * (spd || 3);
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, g: 0.08, r: 2 + Math.random() * 2.5, t: 0, life: 30 + Math.random() * 20, c: PAL[i % PAL.length] });
    }
    go();
  }
  function ring(x, y) { if (reduce) return; parts.push({ x: x, y: y, vx: 0, vy: 0, g: 0, r: 6, t: 0, life: 18, c: "rgba(255,255,255,.75)", ring: 1 }); go(); }
  function confetti() {
    if (reduce) return;
    for (var i = 0; i < 90; i++) {
      parts.push({ x: Math.random() * innerWidth, y: -10 - Math.random() * innerHeight * 0.3, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.05,
        r: 3 + Math.random() * 3, t: 0, life: 110 + Math.random() * 60, c: PAL[i % PAL.length], sq: 1, rot: (Math.random() - 0.5) * 0.3 });
    }
    go();
  }
  function toast(txt) {
    var d = document.createElement("div"); d.className = "kit-toast"; d.setAttribute("role", "status"); d.textContent = txt;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1900);
  }
  function shake(el) { if (!el || reduce) return; el.classList.remove("kit-shake"); void el.offsetWidth; el.classList.add("kit-shake"); }
  window.OrbitaKit = { burst: burst, confetti: confetti, toast: toast, shake: shake };

  function visible(el) {
    if (!el || el.hidden) return false;
    var cs = getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0.05 && el.getClientRects().length > 0;
  }

  /* ---------- recorde: detecta quando o jogo grava um recorde maior ---------- */
  var pendingRecord = false;
  if (K.bestKey) {
    try {
      var set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        try {
          if (this === window.localStorage && K.bestKey.test(k)) {
            var oldRaw = this.getItem(k), o = K.bestVal ? K.bestVal(oldRaw) : parseFloat(oldRaw), n = K.bestVal ? K.bestVal(v) : parseFloat(v);
            if (n > (o || 0) && (o || 0) > 0) pendingRecord = true;
          }
        } catch (e) {}
        return set.apply(this, arguments);
      };
    } catch (e) {}
  }
  function celebrate() { pendingRecord = false; confetti(); toast("NOVO RECORDE!"); tick(660, 0.12, 0.06); setTimeout(function () { tick(990, 0.18, 0.06); }, 110); }

  /* ---------- tutorial curto no primeiro jogo ---------- */
  var TKEY = "orbitakit_tut_" + (K.id || location.pathname);
  function seen() { try { return localStorage.getItem(TKEY) === "1"; } catch (e) { return true; } }
  function showTut(onDone) {
    if (!K.tut || document.querySelector(".kit-tut")) return;
    var prev = document.activeElement;
    var w = document.createElement("div"); w.className = "kit-tut"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-labelledby", "kit-tut-h");
    var li = K.tut.map(function (s) { return "<li><b class=\"n\" aria-hidden=\"true\">" + s[0] + "</b><span>" + s[1] + "</span></li>"; }).join("");
    w.innerHTML = "<div class=\"kit-card\"><h2 id=\"kit-tut-h\">Como jogar " + (K.name || "") + "</h2><p class=\"kit-sub\">" + (K.tutSub || "Leva 10 segundos. Depois é só se divertir.") + "</p><ol>" + li +
      "</ol><button type=\"button\" class=\"kit-go\">" + (onDone ? "ENTENDI, JOGAR!" : "ENTENDI") + "</button>" + (onDone ? "<button type=\"button\" class=\"kit-skip\">Pular e não mostrar de novo</button>" : "") + "</div>";
    document.body.appendChild(w);
    var btn = w.querySelector(".kit-go"); btn.focus();
    function close() { try { localStorage.setItem(TKEY, "1"); } catch (e) {} w.remove(); tick(520, 0.08); if (onDone) onDone(); else if (prev && prev.focus) prev.focus(); }
    btn.addEventListener("click", close);
    var sk = w.querySelector(".kit-skip"); if (sk) sk.addEventListener("click", close);
    w.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); (document.activeElement === btn && sk ? sk : btn).focus(); } });
  }

  function init() {
    size(); addEventListener("resize", size); document.body.appendChild(fx);

    /* marca e título na tela inicial */
    var start = $(K.start);
    if (start) {
      if (K.title) { var h = start.querySelector(K.title); if (h) h.classList.add("kit-title"); }
      if (!K.noBrand) {
        var b = document.createElement("div"); b.className = "kit-brand"; b.setAttribute("aria-hidden", "true");
        b.innerHTML = "<svg viewBox=\"0 0 40 40\"><circle cx=\"20\" cy=\"20\" r=\"8\" fill=\"#ff5fdc\"/><ellipse cx=\"20\" cy=\"20\" rx=\"17\" ry=\"7\" fill=\"none\" stroke=\"#4fe3ff\" stroke-width=\"2.4\" transform=\"rotate(-28 20 20)\"/><circle cx=\"33\" cy=\"10.4\" r=\"3\" fill=\"#ffd84f\"/></svg>Órbita <span>Jogos</span>";
        var host = K.brandIn ? start.querySelector(K.brandIn) : start;
        host.insertBefore(b, host.firstChild);
      }
      /* botão "Como jogar" */
      if (K.tut) {
        var hb = document.createElement("button"); hb.type = "button"; hb.className = "kit-help"; hb.textContent = "Como jogar";
        var play = $(K.play), anchor = K.helpAfter ? $(K.helpAfter) : play;
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(hb, anchor.nextSibling); else start.appendChild(hb);
        hb.addEventListener("click", function () { showTut(null); });
      }
    }
    document.querySelectorAll(K.titles || "h1,h2").forEach(function (h) { h.classList.add("kit-title"); });

    /* tutorial antes da primeira partida */
    var pb = $(K.play), passing = false;
    if (pb && K.tut) pb.addEventListener("click", function (e) {
      if (passing || seen()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      showTut(function () { passing = true; pb.click(); passing = false; });
    }, true);

    /* som em toda tela de pausa */
    if (K.pause && K.sound && !K.pauseHasSound) {
      var ps = $(K.pause), src = $(K.sound);
      if (ps && src) {
        var ref = ps.querySelector(K.pauseRef || "button:last-of-type") || ps.querySelector("button");
        var nb = document.createElement("button"); nb.type = "button"; nb.className = (src.className || "") + " kit-snd";
        nb.removeAttribute("id"); nb.textContent = src.textContent;
        nb.addEventListener("click", function () { src.click(); nb.textContent = src.textContent; });
        if (ref) ref.parentNode.insertBefore(nb, ref); else ps.appendChild(nb);
        new MutationObserver(function () { nb.textContent = src.textContent; }).observe(src, { childList: true, characterData: true, subtree: true });
      }
    }
    /* atalho M = mudo */
    addEventListener("keydown", function (e) {
      if ((e.key === "m" || e.key === "M") && !e.ctrlKey && !e.metaKey && !/input|textarea/i.test((e.target || {}).tagName || "") && !K.noMKey) {
        var s = $(K.sound); if (s) { s.click(); toast(soundOn() ? "SOM LIGADO" : "SOM DESLIGADO"); }
      }
    });

    /* clique nos botões: som curto */
    document.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("button"); if (t && !t.classList.contains("kit-go")) tick(440, 0.06, 0.035); }, true);

    /* transições entre telas + tremor no fim de jogo + recorde */
    var screens = (K.screens || []).map(function (s) { return $(s); }).filter(Boolean);
    var state = screens.map(visible);
    var over = $(K.over), target = $(K.shakeEl) || document.querySelector("canvas");
    var wins = (K.win || []).map(function (s) { return $(s); });
    function check() {
      screens.forEach(function (el, i) {
        var v = visible(el);
        if (v && !state[i]) {
          el.classList.remove("kit-in"); void el.offsetWidth; el.classList.add("kit-in");
          if (wins.indexOf(el) > -1) { setTimeout(confetti, 120); tick(784, 0.12, 0.05); }
          if (el === over) {
            if (!K.noOverShake) shake(target); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {}
            if (pendingRecord) setTimeout(celebrate, 250);
          }
        }
        state[i] = v;
      });
    }
    if (screens.length) {
      var mo = new MutationObserver(function () { requestAnimationFrame(check); });
      screens.forEach(function (el) { mo.observe(el, { attributes: true, attributeFilter: ["class", "hidden", "style"] }); });
      if (screens[0].parentNode) mo.observe(screens[0].parentNode, { attributes: true, attributeFilter: ["class", "hidden", "style"] });
    }
    if (!K.over && K.bestKey) setInterval(function () { if (pendingRecord) celebrate(); }, 700);

    /* pontuação: pulso + faíscas quando sobe */
    (K.scores || []).forEach(function (sel) {
      var el = $(sel); if (!el) return;
      var last = el.textContent, lastT = 0;
      new MutationObserver(function () {
        var t = el.textContent; if (t === last) return;
        var up = (parseFloat(t.replace(/[^\d.]/g, "")) || 0) > (parseFloat(last.replace(/[^\d.]/g, "")) || 0); last = t;
        if (!up || !visible(el)) return;
        var now = Date.now(); if (now - lastT < 120) return; lastT = now;
        el.classList.remove("kit-bump"); void el.offsetWidth; el.classList.add("kit-bump");
        var r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 10, 2.4);
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });

    /* jogo horizontal: sugere girar o celular em retrato */
    if (K.landscape && matchMedia("(pointer:coarse)").matches) {
      var rot = document.createElement("div"); rot.className = "kit-rot"; rot.setAttribute("role", "dialog"); rot.setAttribute("aria-label", "Gire o aparelho");
      rot.innerHTML = "<div class=\"kit-phone\" aria-hidden=\"true\"></div><p><b>Gire o celular</b><br>" + (K.name || "Este jogo") + " fica melhor na horizontal.</p><button type=\"button\">Jogar na vertical mesmo</button>";
      document.body.appendChild(rot);
      var dismissed = false;
      var upd = function () { rot.classList.toggle("on", !dismissed && innerHeight > innerWidth * 1.1); };
      rot.querySelector("button").addEventListener("click", function () { dismissed = true; upd(); });
      addEventListener("resize", upd); upd();
    }

    /* toque no jogo: anel de feedback */
    if (K.ripple !== false) {
      var area = $(K.rippleOn) || document.querySelector("canvas");
      if (area) area.addEventListener("pointerdown", function (e) { if (K.rippleWhen && !visible($(K.rippleWhen))) return; ring(e.clientX, e.clientY); }, { passive: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
