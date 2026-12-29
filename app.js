const $ = (id) => document.getElementById(id);
const state={range:"10m"};
const titles = {
  inicio: "Panel general",
  historico: "Histórico de mediciones",
  onda: "Análisis de forma de onda",
  configuracion: "Configuración",
  acerca: "Acerca de HERMES",
  scada: "Control SCADA"
};
let emptyData = [];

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
    { label: "Voltaje (V)", data: points.map(p => Number(p.voltage)), borderColor: "#12baf5", backgroundColor: "#12baf522", borderWidth: 2, pointRadius: points.length===1 ? 3 : 0, tension: 0, yAxisID: "y" },
    { label: "Corriente (A)", data: points.map(p => Number(p.current)), borderColor: "#ff9d24", backgroundColor: "#ff9d2422", borderWidth: 2, pointRadius: points.length===1 ? 3 : 0, tension: 0, yAxisID: "y1" }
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
  state.overview = buildLine("overview-chart", emptyData);
  state.history = buildLine("history-chart", emptyData);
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
function updateStats(points, hist) {
  const ids = hist ? ["hist-max-v","hist-min-v","hist-avg-v","hist-avg-i"] : ["max-voltage","min-voltage","avg-voltage","avg-current"];
  if (!points.length) {
    ids.forEach(id => $(id).textContent = "—");
    return;
  }
  const vs = points.map(p => Number(p.voltage)).filter(Number.isFinite);
  const is = points.map(p => Number(p.current)).filter(Number.isFinite);
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  [Math.max(...vs).toFixed(2)+" V", Math.min(...vs).toFixed(2)+" V", avg(vs).toFixed(2)+" V", is.length ? avg(is).toFixed(3)+" A" : "—"]
    .forEach((t,i) => $(ids[i]).textContent = t);
}
function refreshChart(ch, points, hist) {
  const ordered = [...points].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  if (ch) { ch.data.labels = labelsFor(ordered); ch.data.datasets = datasets(ordered); ch.update("none"); }
  updateStats(ordered, hist);
  if (hist) renderMeasurements(ordered.slice(-10).reverse());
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
function navigate(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  $("page-" + page).classList.add("active");
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === page));
  $("page-title").textContent = titles[page];
}
document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => navigate(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.go)));

initCharts();
