// HERMES v2.0: voltaje pico a pico, forma de onda ideal y control SCADA
(() => {
  const el = id => document.getElementById(id);
  const PK = Math.SQRT2;
  let live = null, source = "real", frozen = null, cursor = null;

  const num = x => x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x);
  const show = (x, unit, d = 2) => x === null ? "—" : `${x.toFixed(d)} ${unit}`;
  const load = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };

  function measure(r) {
    const vrms = r ? num(r.voltage) : null;
    if (vrms === null) return null;
    return { vrms, vpp: num(r.vpp) ?? 2 * PK * vrms, irms: num(r.current), f: num(r.frequency), power: num(r.power), energy: num(r.energy), pf: num(r.pf), fr: num(r.frequency), potF: num(r.potF ?? r.pot), potV: num(r.potV ?? r.pot), at: new Date(r.timestamp||Date.now()) };
  }

  // Extremos de la estimación ideal en este navegador.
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
    if (!m || !m.f) { g.fillStyle = "#91abc5"; g.fillText("Sin datos recientes del ESP32", 16, 24); return; }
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

  window.hermes = {
    update(reading, from) { source = from; live = measure(reading); vppStore(); cards(); drawWave(); }
  };

  el("vpp-reset").onclick = () => { try { localStorage.removeItem("hermes_vpp_" + source); } catch {} vppStore(); };
  const canvas = el("wave-canvas");
  canvas.onpointermove = canvas.onpointerdown = e => { cursor = e.offsetX; drawWave(); };
  canvas.onpointerleave = e => { if (e.pointerType === "mouse") { cursor = null; drawWave(); } };
  new ResizeObserver(drawWave).observe(canvas);
  function freeze(m) {
    frozen = m;
    el("capture-button").textContent = frozen ? "Volver a en vivo" : "Congelar vista";
    el("wave-state").textContent = frozen ? "Capturada " + frozen.at.toLocaleTimeString("es-EC") : "En vivo";
    el("download-button").disabled = !frozen;
    drawWave();
  }
  el("capture-button").onclick = () => {
    if (frozen) freeze(null);

    else if (live?.f) freeze(live); else el("wave-state").textContent="Falta una lectura válida";
  };
  el("download-button").onclick = () => {
    const m = frozen;
    let csv = `Modelo senoidal ideal,Fecha,${m.at.toISOString()}\nVpp (V),${m.vpp.toFixed(2)}\nVrms (V),${m.vrms.toFixed(2)}\nIrms (A),${m.irms ?? ""}\nFrecuencia (Hz),${m.f}\n\ntiempo_ms,voltaje_V\n`;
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

  const modal=el("modal");
  let rep=null;
  function display(id){
    const r=rep;
    el("modal-title").textContent=NODES.find(n=>n[0]===id)[1];
    const map={fan:'fan',foco:'light',potV:'potFan',potF:'potLight'};
    const k=map[id];
    el("modal-data").textContent=!r?"Sin informe reciente": k ?
       (k.startsWith("pot")?"Posición "+r[k]+" % · "+(r.mode==="pots"?"Manual local":"Ignorado"):
       "Consigna "+r[k]+" % · Señal "+r[k+"Pin"]+" %"):
       id==="esp"?"Revisión "+r.rev+" · "+el('actual').textContent:
       r.sensor?("PZEM · "+r.voltaje.toFixed(1)+" V · "+r.corriente.toFixed(3)+" A · "+r.potencia.toFixed(1)+" W. Sin sensor individual para este componente."):"PZEM sin lectura";
  }
  el("diagram").onclick=el("diagram").onkeydown=e=>{
    const n=e.target.closest(".node");
    if(!n||e.type==="keydown"&&!["Enter"," "].includes(e.key))return;
    e.preventDefault();modal.dataset.id=n.dataset.c;display(n.dataset.c);modal.showModal();
  };
  el("modal-close").onclick=()=>modal.close();
  window.hermes.diagram=r=>{
    rep=r;
    for(const [id] of NODES){
      const k=id==="fan"?"fan":id==="foco"?"light":null;
      const on=k?r?.[k+"Pin"]>0:id.startsWith("pot")?r?.mode==="pots":id==="esp"?!!r:id==="pzem"&&r?.sensor;
      el("n-"+id).classList.toggle("on",!!on);
      if(k)el("w-"+id).textContent=r?r[k+"Pin"]+" %":"—";
    }
    el("w-esp").textContent=r?"En línea":"Sin datos";
    el("w-potV").textContent=r?.mode==="pots"?r.potFan+" %":"";
    el("w-potF").textContent=r?.mode==="pots"?r.potLight+" %":"";
    el("diagram").querySelectorAll(".mask").forEach(m=>m.style.display=r?.mode==="pots"?"none":"");
    if(modal.open)display(modal.dataset.id);
  };
  window.hermes.clear=()=>{freeze(null);window.hermes.update(null,"real");};
})();
