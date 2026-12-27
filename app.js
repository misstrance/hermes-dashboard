const $ = (id) => document.getElementById(id);
const DEFAULT_API = "https://jarvis-api.gmarquina292.workers.dev";
const state = {
  api: localStorage.getItem("hermes_api") || localStorage.getItem("jarvis_api") || DEFAULT_API,
  range: "10m",
  timer: null,
  overview: null,
  history: null,
  wave: null,
  lastMeasurement: null
};
const titles = {
  inicio: "Panel general",
  historico: "Histórico de mediciones",
  onda: "Análisis de forma de onda",
  configuracion: "Configuración",
  acerca: "Acerca de HERMES",
  scada: "Control SCADA"
};
let demoPoints = [];

function stamp(d) {
  return new Date(d).toLocaleString("es-EC", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
  });
}
function shortStamp(d) {
  return new Date(d).toLocaleTimeString("es-EC", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
  });
}
function makeDemo() {
  const now = Date.now(); demoPoints = [];
  for (let i = 55; i >= 0; i--) {
    const t = new Date(now - i * 2800);
    const v = 110 + 0.55 * Math.sin(i * 0.23) + 0.16 * Math.sin(i * 1.7);
    const a = .32 + .035 * Math.sin(i * .31) + .012 * Math.cos(i * 1.3);
    demoPoints.push({ timestamp: t.toISOString(), voltage: +v.toFixed(2), current: +a.toFixed(3) });
  }
}
function chartOptions(yTitle) {
  return {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: "#07182b", borderColor: "#27618b", borderWidth: 1, titleColor: "#fff", bodyColor: "#dcecff" }
    },
    scales: {
      x: { ticks: { color: "#91abc5", maxTicksLimit: 9 }, grid: { color: "#173957" } },
      y: { ticks: { color: "#16baf5" }, grid: { color: "#173957" }, title: { display: true, text: yTitle, color: "#16baf5" } },
      y1: { position: "right", beginAtZero: true, ticks: { color: "#ff9d24" }, grid: { drawOnChartArea: false }, title: { display: true, text: "Corriente (A)", color: "#ff9d24" } }
    }
  };
}
function labelsFor(points) { return points.map(p => shortStamp(p.timestamp)); }
function datasets(points) {
  return [
    { label: "Voltaje (V)", data: points.map(p => Number(p.voltage)), borderColor: "#12baf5", backgroundColor: "#12baf522", borderWidth: 2, pointRadius: 0, tension: .22, yAxisID: "y" },
    { label: "Corriente (A)", data: points.map(p => Number(p.current)), borderColor: "#ff9d24", backgroundColor: "#ff9d2422", borderWidth: 2, pointRadius: 0, tension: .22, yAxisID: "y1" }
  ];
}
function buildLine(id, points) {
  const canvas = $(id); if (!canvas || !window.Chart) return null;
  return new Chart(canvas, { type: "line", data: { labels: labelsFor(points), datasets: datasets(points) }, options: chartOptions("Voltaje (V)") });
}
function initCharts() {
  if (!window.Chart) return;
  Chart.defaults.color = "#9db5cc";
  Chart.defaults.font.family = "Inter, Arial, sans-serif";
  state.overview = buildLine("overview-chart", demoPoints);
  state.history = buildLine("history-chart", demoPoints);
}
function setMetric(id, value, unit, digits) {
  const el = $(id);
  if (value === null || value === undefined || value === "") { el.textContent = "—"; return; }
  el.innerHTML = `${Number(value).toFixed(digits)} <small>${unit}</small>`;
}
function setMetrics(d) {
  if (!d) {
    ["m-voltage", "m-current", "m-power", "m-energy"].forEach(id => $(id).textContent = "—");
    $("m-pf").textContent = "—";
    $("last-update").textContent = "Sin mediciones";
    return;
  }
  setMetric("m-voltage", d.voltage, "V", 2);
  setMetric("m-current", d.current, "A", 3);
  $("m-pf").textContent = d.pf == null ? "—" : Number(d.pf).toFixed(2);
  setMetric("m-power", d.power, "W", 1);
  setMetric("m-energy", d.energy, "kWh", 3);
  $("last-update").textContent = d.timestamp ? stamp(d.timestamp) : "—";
}
function updateStats(points) {
  if (!points.length) {
    ["max-voltage", "min-voltage", "avg-voltage", "avg-current", "hist-max-v", "hist-min-v", "hist-avg-v", "hist-avg-i"].forEach(id => $(id).textContent = "—");
    return;
  }
  const vs = points.map(p => Number(p.voltage)).filter(Number.isFinite);
  const is = points.map(p => Number(p.current)).filter(Number.isFinite);
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const maxV = Math.max(...vs), minV = Math.min(...vs), avgV = avg(vs), avgI = avg(is);
  $("max-voltage").textContent = maxV.toFixed(2) + " V";
  $("min-voltage").textContent = minV.toFixed(2) + " V";
  $("avg-voltage").textContent = avgV.toFixed(2) + " V";
  $("avg-current").textContent = avgI == null ? "—" : avgI.toFixed(3) + " A";
  $("hist-max-v").textContent = maxV.toFixed(2) + " V";
  $("hist-min-v").textContent = minV.toFixed(2) + " V";
  $("hist-avg-v").textContent = avgV.toFixed(2) + " V";
  $("hist-avg-i").textContent = avgI == null ? "—" : avgI.toFixed(3) + " A";
}
function refreshCharts(points) {
  const ordered = [...points].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  [state.overview, state.history].forEach(ch => {
    if (ch) { ch.data.labels = labelsFor(ordered); ch.data.datasets = datasets(ordered); ch.update("none"); }
  });
  updateStats(ordered);
  renderMeasurements(ordered.slice(-10).reverse());
}
function renderMeasurements(points) {
  const body = $("measurements-body");
  if (!body) return;
  if (!points.length) {
    body.innerHTML = '<tr><td colspan="7" class="empty-row">Todavía no hay mediciones almacenadas.</td></tr>';
    $("measurements-count").textContent = "0 registros";
    return;
  }
  body.innerHTML = points.map(p => `<tr>
    <td>${stamp(p.timestamp)}</td><td>${fmt(p.voltage, 2)}</td><td>${fmt(p.current, 3)}</td>
    <td>${fmt(p.power, 1)}</td><td>${fmt(p.energy, 3)}</td><td>${fmt(p.pf, 2)}</td><td>${fmt(p.frequency, 2)}</td>
  </tr>`).join("");
  $("measurements-count").textContent = `${points.length} registros recientes`;
}
function fmt(value, digits) { return value == null ? "—" : Number(value).toFixed(digits); }
function demoTick() {
  const t = new Date();
  demoPoints.push({ timestamp: t.toISOString(), voltage: +(110 + .5 * Math.sin(Date.now() / 11000) + .12 * (Math.random() - .5)).toFixed(2), current: +(.32 + .03 * Math.sin(Date.now() / 9000) + .008 * (Math.random() - .5)).toFixed(3) });
  if (demoPoints.length > 300) demoPoints.shift();
  const p = demoPoints.at(-1);
  setMetrics({ voltage: p.voltage, current: p.current, pf: .98, power: p.voltage * p.current * .98, energy: .682, timestamp: t.toISOString() });
  window.hermes.update({ voltage: p.voltage, current: p.current, frequency: 60 }, "demo");
  refreshCharts(demoPoints);
  $("clock").textContent = shortStamp(t);
}
async function apiGet(path) {
  const response = await fetch(state.api.replace(/\/$/, "") + path, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!response.ok) throw new Error(`API respondió ${response.status}`);
  return response.json();
}
function rangeStart(range) {
  const ms = ({ "5m": 5, "10m": 10, "30m": 30, "1h": 60, "24h": 1440 }[range] || 10) * 60 * 1000;
  return new Date(Date.now() - ms).toISOString();
}
function normalize(row) {
  return {
    timestamp: row.fecha_hora,
    voltage: row.voltaje,
    current: row.corriente,
    power: row.potencia,
    energy: row.energia,
    pf: row.factor_potencia,
    frequency: row.frecuencia,
    vpp: row.voltaje_pp,
    pot: row.potenciometro,
    potF: row.pot_foco,
    potV: row.pot_ventilador
  };
}
async function liveTick() {
  if (!state.api) { $("demo-notice").hidden = false; demoTick(); return; }
  try {
    const [latestResult, historyResult, health] = await Promise.all([
      apiGet("/api/ultima"),
      apiGet(`/api/mediciones?limit=5000&desde=${encodeURIComponent(rangeStart(state.range))}`),
      apiGet("/api/health")
    ]);
    const latest = latestResult.medicion ? normalize(latestResult.medicion) : null;
    const points = (historyResult.mediciones || []).map(normalize);
    state.lastMeasurement = latest;
    setMetrics(latest);
    refreshCharts(points);
    $("connection-pill").textContent = "● API CONECTADA";
    $("connection-pill").className = "pill online";
    $("api-status").textContent = health.base_datos === "conectada" ? "Conectada" : "Activa";
    $("api-status").className = "green";
    const recent = latest && (Date.now() - new Date(latest.timestamp).getTime() < 15000);
    $("esp-status").textContent = recent ? "Con datos" : (latest ? "Sin datos recientes" : "Esperando datos");
    $("esp-status").className = recent ? "green" : "state-demo";
    window.hermes.update(recent ? latest : null, "real");
    $("demo-notice").hidden = true;
    $("footer-mode").textContent = "Datos consultados desde Cloudflare D1";
    $("settings-result").textContent = "Conexión correcta: API y base de datos responden.";
    $("clock").textContent = shortStamp(new Date());
  } catch (error) {
    window.hermes.update(null, "real");
    $("connection-pill").textContent = "● ERROR DE CONEXIÓN";
    $("connection-pill").className = "pill demo";
    $("api-status").textContent = "Error";
    $("api-status").className = "state-demo";
    $("esp-status").textContent = "No verificado";
    $("esp-status").className = "state-demo";
    $("settings-result").textContent = "No se pudo consultar la API: " + error.message;
  }
}
function navigate(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  $("page-" + page).classList.add("active");
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === page));
  $("page-title").textContent = titles[page];
}
document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => navigate(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.go)));
document.querySelectorAll("[data-range]").forEach(b => b.addEventListener("click", async () => {
  state.range = b.dataset.range;
  document.querySelectorAll("[data-range]").forEach(x => x.classList.toggle("selected", x === b));
  if (state.api) await liveTick();
}));

$("api-url").value = state.api;
$("save-settings").addEventListener("click", () => {
  state.api = $("api-url").value.trim().replace(/\/$/, "");
  localStorage.setItem("hermes_api", state.api);
  $("settings-result").textContent = state.api ? "URL guardada. Verificando servidor y base de datos…" : "URL eliminada. La interfaz volverá al modo demostración.";
  clearInterval(state.timer);
  liveTick();
  state.timer = setInterval(liveTick, Number($("refresh-rate").value));
});
$("refresh-rate").addEventListener("change", () => {
  clearInterval(state.timer);
  state.timer = setInterval(liveTick, Number($("refresh-rate").value));
});
$("test-api").addEventListener("click", async () => {
  try {
    const candidate = $("api-url").value.trim().replace(/\/$/, "");
    if (!candidate) throw new Error("Escribe primero la URL de tu API.");
    const result = await fetch(candidate + "/api/health", { cache: "no-store" });
    if (!result.ok) throw new Error("La API respondió " + result.status);
    const data = await result.json();
    if (data.estado !== "OK") throw new Error("El servidor no confirmó estado OK.");
    $("settings-result").textContent = "Conexión correcta: servidor activo y base de datos " + data.base_datos + ".";
  } catch (error) {
    $("settings-result").textContent = "Prueba fallida: " + error.message;
  }
});
makeDemo();
initCharts();
if (!state.api) demoTick();
liveTick();
state.timer = setInterval(liveTick, Number($("refresh-rate").value || 2800));
