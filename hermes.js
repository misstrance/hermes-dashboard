// HERMES v1.1: voltaje pico a pico, forma de onda ideal y control SCADA
(() => {
  const el = id => document.getElementById(id);
  const PK = Math.SQRT2;
  let live = null, source = "demo", frozen = null, cursor = null;
  let mode = "auto", evento = null, sim = null, simTimer = null;
  const num = x => x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x);
  const show = (x, unit, d = 2) => x === null ? "—" : `${x.toFixed(d)} ${unit}`;
  const load = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };

  function measure(r) {
    const vrms = r ? num(r.voltage) : null;
    if (vrms === null) return null;
    return { vrms, vpp: num(r.vpp) ?? 2 * PK * vrms, irms: num(r.current), f: num(r.frequency) || 60, pot: num(r.pot), at: new Date() };
  }

  // Registro de Vpp (separado para datos demo y reales)
  function vppStore() {
    const key = "hermes_vpp_" + source;
    let s = load(key);
    if (live) {
      s = s ? { max: Math.max(s.max, live.vpp), min: Math.min(s.min, live.vpp) } : { max: live.vpp, min: live.vpp };
      save(key, s);
    }
    el("m-vpp").textContent = show(live ? live.vpp : null, "V", 1);
    el("vpp-store").textContent = s ? `Máx ${s.max.toFixed(1)} V, mín ${s.min.toFixed(1)} V` : "Sin registros";
  }

  // Forma de onda: 3 ciclos de v(t) = Vpico · sen(2πft)
  function drawWave() {
    const c = el("wave-canvas"), m = frozen || live;
    el("wave-vpp").textContent = show(m ? m.vpp : null, "V");
    el("wave-vrms").textContent = show(m ? m.vrms : null, "V");
    el("wave-irms").textContent = show(m ? m.irms : null, "A", 3);
    el("wave-freq").textContent = show(m ? m.f : null, "Hz");
    const W = c.clientWidth, H = c.clientHeight;
    if (!W) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    g.fillStyle = "#06111f"; g.fillRect(0, 0, W, H);
    g.font = "11px Inter, Arial";
    if (!m) { g.fillStyle = "#91abc5"; g.fillText("Sin datos recientes del ESP32", 16, 24); return; }
    const L = 46, R = W - 10, T = 12, B = H - 28;
    const peak = m.vpp / 2, top = peak * 1.2 || 1, span = 3000 / m.f;
    const X = t => L + t / span * (R - L);
    const Y = v => (T + B) / 2 - v / top * (B - T) / 2;
    const V = t => peak * Math.sin(2 * Math.PI * m.f * t / 1000);
    g.strokeStyle = "#173957"; g.fillStyle = "#91abc5";
    [-peak, 0, peak].forEach(v => {
      g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(R, Y(v)); g.stroke();
      g.fillText(v.toFixed(0) + " V", 4, Y(v) + 4);
    });
    for (let i = 0; i <= 6; i++) {
      const t = span * i / 6;
      g.beginPath(); g.moveTo(X(t), T); g.lineTo(X(t), B); g.stroke();
      if (i < 6) g.fillText(t.toFixed(1) + " ms", X(t), H - 10);
    }
    g.strokeStyle = "#12baf5"; g.lineWidth = 2.5; g.beginPath();
    for (let x = L; x <= R; x++) {
      const y = Y(V((x - L) / (R - L) * span));
      x === L ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
    if (cursor === null) return;
    const x = Math.min(R, Math.max(L, cursor)), t = (x - L) / (R - L) * span;
    g.strokeStyle = "#ff9d24"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, T); g.lineTo(x, B); g.stroke();
    g.fillStyle = "#ff9d24"; g.beginPath(); g.arc(x, Y(V(t)), 5, 0, 7); g.fill();
    const lines = [`t = ${t.toFixed(2)} ms`, `v(t) = ${V(t).toFixed(1)} V`, `Vpp = ${show(m.vpp, "V")}`, `Vrms = ${show(m.vrms, "V")}`, `Irms = ${show(m.irms, "A", 3)}`, `f = ${show(m.f, "Hz")}`];
    const bx = x > W / 2 ? x - 154 : x + 10;
    g.fillStyle = "#0d2541ee"; g.fillRect(bx, T + 4, 144, 108);
    g.fillStyle = "#eaf5ff";
    lines.forEach((s, i) => g.fillText(s, bx + 10, T + 22 + i * 16));
  }

  function device(k, pct, on, text) {
    el("dev-" + k).classList.toggle("on", on);
    el(k + "-pct").textContent = pct + " %";
    el(k + "-bar").firstElementChild.style.width = pct + "%";
    el(k + "-bar").setAttribute("aria-valuenow", pct);
    el(k + "-label").textContent = text;
  }

  function scada() {
    const v = sim ?? (live ? live.vrms : null);
    const high = Number(el("limit-high").value), low = Number(el("limit-low").value);
    // Histéresis de 1 V para que no parpadee cerca del límite
    if (v === null) evento = null;
    else if (v > high || (evento === "pico" && v > high - 1)) evento = "pico";
    else if (v < low || (evento === "caida" && v < low + 1)) evento = "caida";
    else evento = null;

    el("scada-v").textContent = show(v, "V");
    el("scada-event").textContent = (sim !== null ? "Simulación: " : "") + (v === null ? "Sin datos" : evento === "pico" ? "Pico de voltaje" : evento === "caida" ? "Caída de voltaje" : "Voltaje normal");
    el("scada-event").className = "pill " + (evento ? "warning" : "online");
    ["auto", "manual"].forEach(m => {
      el("mode-" + m).classList.toggle("selected", mode === m);
      el("mode-" + m).setAttribute("aria-pressed", mode === m);
    });
    el("auto-box").hidden = mode !== "auto";
    el("manual-box").hidden = mode !== "manual";

    if (mode === "auto") {
      const f = evento === "pico", a = evento === "caida";
      device("foco", 50, f, f ? "Foco encendido al 50 %: media intensidad por pico de voltaje." : "En espera: se encenderá al 50 % si hay un pico.");
      device("fan", 50, a, a ? "Ventilador encendido al 50 %: media velocidad por caída de voltaje." : "En espera: girará al 50 % si hay una caída.");
    } else {
      const real = live && live.pot !== null;
      if (real) el("pot").value = live.pot;
      el("pot").disabled = source === "real";
      const none = source === "real" && !real;
      const p = none ? 0 : Math.round(Number(el("pot").value));
      el("pot-out").textContent = none ? "—" : p + " %";
      el("pot-source").textContent = real ? "Lectura del potenciómetro físico." : none ? "La API todavía no envía el campo potenciometro." : "Simulado: mueve el control para probar.";
      const half = p === 50;
      device("foco", p, p > 0, p === 0 ? "Foco apagado." : half ? "Foco al 50 %: iluminación a media intensidad." : `Foco encendido al ${p} % de intensidad.`);
      device("fan", p, p > 0, p === 0 ? "Ventilador apagado." : half ? "Ventilador al 50 %: girando a media velocidad." : `Ventilador girando al ${p} % de velocidad.`);
    }
    el("dev-fan").style.setProperty("--speed", (70 / Math.max(1, parseInt(el("fan-pct").textContent))) + "s");
  }

  window.hermes = {
    update(reading, from) { source = from; live = measure(reading); vppStore(); drawWave(); scada(); }
  };

  el("vpp-reset").onclick = () => { try { localStorage.removeItem("hermes_vpp_" + source); } catch {} vppStore(); };
  const canvas = el("wave-canvas");
  canvas.onpointermove = canvas.onpointerdown = e => { cursor = e.offsetX; drawWave(); };
  canvas.onpointerleave = e => { if (e.pointerType === "mouse") { cursor = null; drawWave(); } };
  new ResizeObserver(drawWave).observe(canvas);
  el("capture-button").onclick = () => {
    frozen = frozen ? null : live;
    el("capture-button").textContent = frozen ? "Volver a en vivo" : "Capturar señal";
    el("wave-state").textContent = frozen ? "Capturada " + frozen.at.toLocaleTimeString("es-EC") : "En vivo";
    el("download-button").disabled = !frozen;
    drawWave();
  };
  el("download-button").onclick = () => {
    const m = frozen;
    let csv = `Fecha,${m.at.toISOString()}\nVpp (V),${m.vpp.toFixed(2)}\nVrms (V),${m.vrms.toFixed(2)}\nIrms (A),${m.irms ?? ""}\nFrecuencia (Hz),${m.f}\n\ntiempo_ms,voltaje_V\n`;
    for (let i = 0; i <= 300; i++) {
      const t = i * 10 / m.f;
      csv += `${t.toFixed(3)},${(m.vpp / 2 * Math.sin(2 * Math.PI * m.f * t / 1000)).toFixed(2)}\n`;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "hermes-captura.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  ["auto", "manual"].forEach(m => el("mode-" + m).onclick = () => { mode = m; scada(); });
  ["limit-high", "limit-low"].forEach(id => {
    el(id).value = load("hermes_" + id) ?? el(id).value;
    el(id).onchange = () => { save("hermes_" + id, el(id).value); scada(); };
  });
  el("pot").oninput = scada;
  const simulate = v => { sim = v; evento = null; scada(); clearTimeout(simTimer); simTimer = setTimeout(() => { sim = null; scada(); }, 6000); };
  el("sim-high").onclick = () => simulate(Number(el("limit-high").value) + 4);
  el("sim-low").onclick = () => simulate(Number(el("limit-low").value) - 4);
  scada();
})();
