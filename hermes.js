// HERMES v1.1: voltaje pico a pico, forma de onda ideal y control SCADA
(() => {
  const el = id => document.getElementById(id);
  const PK = Math.SQRT2;
  let live = null, source = "demo", frozen = null, cursor = null;
  let mode = "auto", evento = null, open = null;
  const level = { foco: 0, fan: 0 }, lastPot = { foco: null, fan: null }, out = { foco: 0, fan: 0 };
  const num = x => x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x);
  const show = (x, unit, d = 2) => x === null ? "—" : `${x.toFixed(d)} ${unit}`;
  const load = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };

  function measure(r) {
    const vrms = r ? num(r.voltage) : null;
    if (vrms === null) return null;
    return { vrms, vpp: num(r.vpp) ?? 2 * PK * vrms, irms: num(r.current), f: num(r.frequency) || 60, power: num(r.power), energy: num(r.energy), pf: num(r.pf), fr: num(r.frequency), potF: num(r.potF ?? r.pot), potV: num(r.potV ?? r.pot), at: new Date() };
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

  function cards() {
    el("m-vpk").textContent = show(live ? live.vpp / 2 : null, "V", 1);
    el("m-freq").textContent = show(live ? live.f : null, "Hz");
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

  // Zonas interactivas sobre la imagen del PDF: [id, nombre, x, y, ancho, alto]
  const NODES = [["red","Red eléctrica",1150,212,142,92],["sw","Interruptor",830,225,125,125],["piloto","Piloto",595,10,110,112],["toma","Tomacorriente",543,195,220,175],["tc","TC",185,402,222,112],["pzem","PZEM-004T",140,652,255,170],["esp","ESP32",578,462,150,315],["potV","Pot Ventilador",420,792,160,92],["potF","Pot Foco",788,792,98,92],["fan","Ventilador",1005,398,135,172],["foco","Foco",1014,660,112,162]];
  // Parches blancos que ocultan cada potenciómetro y su cable en modo Automático
  const MASKS = [[489,653,90,15],[489,653,15,142],[420,790,162,95],[728,653,124,15],[837,653,15,142],[786,790,100,95]];
  const TAGS = { potV: [412,828,"end"], potF: [896,828,"start"], esp: [652,802,"middle"], foco: [1140,716,"start"], fan: [1154,466,"start"] };
  el("diagram").innerHTML = '<image href="diagrama.png" width="1300" height="920"/>' +
    '<rect fill="#fff" x="1145" y="435" width="150" height="135"/>' +
    MASKS.map(([x, y, w, h]) => `<rect class="mask" fill="#fff" x="${x}" y="${y}" width="${w}" height="${h}"/>`).join("") +
    NODES.map(([id, name, x, y, w, h]) => `<g class="node" id="n-${id}" data-c="${id}" tabindex="0" role="button" aria-label="${name}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></g>`).join("") +
    Object.entries(TAGS).map(([id, [x, y, anchor]]) => `<text class="tag" id="w-${id}" x="${x}" y="${y}" text-anchor="${anchor}"></text>`).join("");

  const pctText = p => p === 0 ? "Apagado" : `Encendido al ${p} %`;
  const modeName = () => mode === "auto" ? "Automático" : "Manual";
  const volts = () => source === "real" && live ? live.vrms : null; // nunca datos de demostración

  function info(id) {
    const on = volts() !== null, v = volts(), r = on ? live : {};
    const power = on && v > 0 ? "Encendido" : "Sin lectura";
    const alert = evento === "pico" ? "Alerta de sobretensión" : evento === "caida" ? "Alerta de subtensión" : on ? "Funcionando normal" : "Sin datos en tiempo real";
    const val = (x, u, d) => show(x ?? null, u, d);
    const device = k => [["Estado", pctText(out[k])], ["Modo", modeName()], ["Condición", k === "foco" ? (!el("foco-alarm").hidden ? "Alerta de sobretensión" : "Funcionando normal") : (el("fan-alarm").hidden ? "Funcionando normal" : "Alerta de subtensión")]];
    if (id === "foco" || id === "fan") return device(id);
    if (id === "potF" || id === "potV") return [["Nivel", level[id === "potF" ? "foco" : "fan"] + " %"], ["Lectura física", r[id] === null || r[id] === undefined ? "No disponible" : r[id] + " %"]];
    if (id === "pzem") return [["Voltaje", val(r.vrms, "V")], ["Corriente", val(r.irms, "A", 3)], ["Potencia", val(r.power, "W", 1)], ["Energía", val(r.energy, "kWh", 3)], ["Frecuencia", val(r.fr, "Hz")], ["Factor de potencia", val(r.pf, "")]];
    if (id === "esp") return [["Estado", on ? "Encendido" : "Apagado o sin conexión"], ["Modo", modeName()], ["Sistema", alert]];
    if (id === "tc") return [["Estado", on ? "Midiendo" : "Sin lectura"], ["Corriente", val(r.irms, "A", 3)]];
    return [["Estado (según el voltaje medido)", power], ["Voltaje", val(v, "V")], ["Sistema", alert]];
  }

  function alarm(k, active, detail) {
    el(k + "-alarm").hidden = !active;
    el(k + "-alarm").querySelector("span").textContent = detail;
  }

  function scada() {
    const v = volts();
    const high = Number(el("limit-high").value), low = Number(el("limit-low").value);
    // Histéresis de 1 V para que no parpadee cerca del límite
    if (v === null) evento = null;
    else if (v > high || (evento === "pico" && v > high - 1)) evento = "pico";
    else if (v < low || (evento === "caida" && v < low + 1)) evento = "caida";
    else evento = null;

    const manual = mode === "manual";
    if (manual) for (const [k, field] of [["foco", "potF"], ["fan", "potV"]]) {
      // Manda el último cambio entre dashboard y potenciómetro físico
      const pot = v === null ? null : live[field];
      if (pot !== null && (lastPot[k] === null || Math.abs(pot - lastPot[k]) >= 2)) {
        lastPot[k] = pot;
        level[k] = Math.round(Math.min(100, Math.max(0, pot)));
      }
    }
    out.foco = manual ? level.foco : evento === "pico" ? 50 : 0;
    out.fan = manual ? level.fan : evento === "caida" ? 100 : 0;

    for (const k of ["foco", "fan"]) {
      const p = out[k], input = el(k + "-level");
      el("dev-" + k).classList.toggle("on", p > 0);
      el(k + "-pct").textContent = p + " %";
      const origin = manual ? "Ajustado por el operador" : p ? "Activado por el sistema" : "En espera de " + (k === "foco" ? "un pico" : "una caída");
      el(k + "-label").textContent = `${pctText(p)} · ${origin}`;
      el("dev-" + k).querySelector(".device-head p").textContent = manual ? "Control libre del operador (0 a 100 %)" : k === "foco" ? "Automático: 50 % ante un pico de voltaje" : "Automático: 100 % ante una caída de voltaje";
      input.value = p;
      input.disabled = !manual;
      input.style.setProperty("--p", p + "%");
    }
    el("dev-fan").style.setProperty("--speed", 70 / Math.max(1, out.fan) + "s");
    // Las alarmas dependen solo del voltaje medido, nunca del nivel de los equipos
    const action = (k, goal, name) => !manual ? ` Acción automática: ${name} al ${goal} %.` : out[k] === goal ? ` Acción realizada por el operador: ${name} al ${goal} %.` : ` Acción recomendada al operador: ajustar el ${name} al ${goal} %.`;
    el("mode-banner").textContent = manual
      ? "MODO MANUAL: usted controla el foco y el ventilador. El sistema vigila el voltaje y solo avisa."
      : "MODO AUTOMÁTICO: el sistema controla el foco y el ventilador según el voltaje medido. Controles bloqueados.";
    alarm("foco", evento === "pico", v === null ? "" : `Medido ${v.toFixed(1)} V, umbral máximo ${high} V.${action("foco", 50, "foco")}`);
    alarm("fan", evento === "caida", v === null ? "" : `Medido ${v.toFixed(1)} V, umbral mínimo ${low} V.${action("fan", 100, "ventilador")}`);

    el("scada-v").textContent = show(v, "V");
    el("scada-event").textContent = v === null ? "Sin datos en tiempo real" : evento === "pico" ? "Pico de voltaje" : evento === "caida" ? "Caída de voltaje" : "Voltaje normal";
    el("scada-event").className = "pill " + (evento || v === null ? "warning" : "online");
    ["auto", "manual"].forEach(m => {
      el("mode-" + m).classList.toggle("selected", mode === m);
      el("mode-" + m).setAttribute("aria-pressed", mode === m);
    });
    diagram();
    modal();
  }

  function diagram() {
    const v = volts(), manual = mode === "manual";
    for (const [id] of NODES) {
      let on = v !== null && v > 0;
      if (id === "esp") on = v !== null;
      if (id === "foco" || id === "fan") on = out[id] > 0;
      if (id === "potF" || id === "potV") on = manual;
      const node = el("n-" + id);
      node.classList.toggle("on", on);
      node.classList.toggle("alert", (id === "foco" && !el("foco-alarm").hidden) || (id === "fan" && !el("fan-alarm").hidden) || (id === "esp" && evento !== null));
    }
    el("w-esp").textContent = v === null ? "Apagado" : "Encendido";
    el("w-potF").textContent = manual ? level.foco + " %" : "";
    el("w-potV").textContent = manual ? level.fan + " %" : "";
    // En el texto lateral se usan líneas cortas para no salir del diagrama
    for (const k of ["foco", "fan"]) {
      const t = el("w-" + k), x = TAGS[k][0];
      t.innerHTML = [out[k] ? "Encendido" : "Apagado", out[k] + " %", "Modo " + modeName()].map((line, i) => `<tspan x="${x}" dy="${i ? 30 : 0}">${line}</tspan>`).join("");
    }
    el("diagram").querySelectorAll(".mask").forEach(m => m.style.display = manual ? "none" : "");
    for (const id of ["potF", "potV"]) el("n-" + id).style.display = manual ? "" : "none";
  }

  const key = id => id === "foco" || id === "potF" ? "foco" : id === "fan" || id === "potV" ? "fan" : null;

  function modal() {
    if (!open) return;
    el("modal-title").textContent = NODES.find(n => n[0] === open)[1];
    el("modal-data").innerHTML = info(open).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
    el("modal-modes").hidden = !["esp", "foco", "fan"].includes(open);
    el("modal-modes").querySelectorAll("button").forEach(b => b.classList.toggle("selected", b.dataset.mode === mode));
    const k = key(open), slider = el("modal-level");
    el("modal-slider-box").hidden = !(k && mode === "manual");
    if (k) { slider.value = level[k]; slider.style.setProperty("--p", level[k] + "%"); el("modal-out").textContent = level[k] + " %"; }
  }

  window.hermes = {
    update(reading, from) { source = from; live = measure(reading); vppStore(); cards(); drawWave(); scada(); }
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
  const setMode = m => { mode = m; lastPot.foco = lastPot.fan = null; scada(); };
  ["auto", "manual"].forEach(m => el("mode-" + m).onclick = () => setMode(m));
  el("modal-modes").querySelectorAll("button").forEach(b => b.onclick = () => setMode(b.dataset.mode));
  const setLevel = (k, value) => { level[k] = Number(value); scada(); };
  ["foco", "fan"].forEach(k => el(k + "-level").oninput = e => setLevel(k, e.target.value));
  el("modal-level").oninput = e => setLevel(key(open), e.target.value);
  const openNode = e => {
    const node = e.target.closest(".node");
    if (!node || (e.type === "keydown" && !["Enter", " "].includes(e.key))) return;
    e.preventDefault();
    open = node.dataset.c;
    modal();
    el("modal").showModal();
  };
  el("diagram").onclick = el("diagram").onkeydown = openNode;
  el("modal-close").onclick = () => el("modal").close();
  el("modal").onclose = () => { open = null; };
  ["limit-high", "limit-low"].forEach(id => {
    el(id).value = load("hermes_" + id) ?? el(id).value;
    el(id).onchange = () => { save("hermes_" + id, el(id).value); scada(); };
  });
  scada();
})();
