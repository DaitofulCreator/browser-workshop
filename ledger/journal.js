const trades = read("ledgerR.v1", []);
const samples = [
  2, -1, 0.7, 2, -1, -0.5, 1, 1.8, -1, 0, 2, -1, 1, 2.2, -1, 1.5,
].map((r, i) => ({
  date: "2026-10-" + String(i + 1).padStart(2, "0"),
  symbol: i % 4 ? "XAUUSD" : "XAGUSD",
  session: ["Asia", "London", "New York"][i % 3],
  side: i % 2 ? "Short" : "Long",
  r,
}));
let demo = !trades.length,
  rows = [];
const today = new Date();
$("day").valueAsDate = new Date(
  today.getTime() - today.getTimezoneOffset() * 60000,
);
const format = (n) => Number(n.toFixed(2)) + "R";
const tone = (n) => (n < 0 ? "down" : n > 0 ? "up" : "");
function plot(curve) {
  const canvas = document.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = devicePixelRatio;
  canvas.width = w * d;
  canvas.height = h * d;
  ctx.scale(d, d);
  const low = curve.reduce((a, b) => Math.min(a, b), 0),
    high = curve.reduce((a, b) => Math.max(a, b), 0) || 1;
  const y = (n) => 16 + ((h - 44) * (high - n)) / (high - low);
  ctx.font = "11px monospace";
  ctx.fillStyle = "#acc0b9";
  for (let i = 0; i <= 4; i++) {
    const n = low + ((high - low) * i) / 4;
    ctx.fillText(format(n), 0, y(n) + 4);
    ctx.fillStyle = "#294139";
    ctx.fillRect(65, y(n), w - 74, 1);
    ctx.fillStyle = "#acc0b9";
  }
  if (curve.length === 1) return;
  ctx.fillText("0", 65, h - 4);
  ctx.textAlign = "right";
  ctx.fillText(curve.length - 1, w - 9, h - 4);
  ctx.beginPath();
  curve.forEach((v, i) =>
    ctx.lineTo(65 + (i * (w - 74)) / (curve.length - 1), y(v)),
  );
  ctx.strokeStyle = "#a0ffbf";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.lineTo(w - 9, h - 28);
  ctx.lineTo(65, h - 28);
  const wash = ctx.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, "#71ffa344");
  wash.addColorStop(1, "#71ffa300");
  ctx.fillStyle = wash;
  ctx.fill();
}
function render() {
  $("mode").textContent = demo
    ? "Fictional demo trades · Saving starts your own journal."
    : "My journal · Saved locally";
  $("switch").textContent = demo ? "Open my journal" : "View demo";
  rows = (demo ? samples : trades)
    .filter((t) => !$("filter").value || t.session === $("filter").value)
    .sort((a, b) => a.date.localeCompare(b.date));
  let sum = 0,
    peak = 0,
    dd = 0,
    wins = 0;
  const curve = [0];
  for (const t of rows) {
    sum += t.r;
    curve.push(sum);
    peak = Math.max(peak, sum);
    dd = Math.max(dd, peak - sum);
    if (t.r > 0) wins++;
  }
  const n = rows.length;
  $("stats").innerHTML = [
    ["Net result", format(sum)],
    ["Win rate", n ? ((100 * wins) / n).toFixed(1) + "%" : "—"],
    ["Max drawdown", format(dd)],
    ["Trades", n],
  ]
    .map(([k, v]) => "<div><small>" + k + "</small><b>" + v + "</b></div>")
    .join("");
  plot(curve);
  $("export").disabled = !n;
  $("list").textContent = n ? "" : "No trades in this view.";
  for (const t of [...rows].reverse()) {
    const line = document.createElement("div");
    line.innerHTML =
      '<div><b></b><small></small></div><div><span></span><small></small></div><b class="' +
      tone(t.r) +
      '"></b>';
    [t.symbol, t.date, t.side, t.session, format(t.r)].forEach(
      (s, i) => (line.querySelectorAll("b,small,span")[i].textContent = s),
    );
    if (!demo) {
      const del = document.createElement("button");
      del.textContent = "Delete";
      del.onclick = () => {
        if (confirm("Delete this trade?")) {
          trades.splice(trades.indexOf(t), 1);
          save("ledgerR.v1", trades);
          render();
        }
      };
      line.append(del);
    }
    $("list").append(line);
  }
}
$("entry").onsubmit = (e) => {
  e.preventDefault();
  trades.push({
    date: $("day").value,
    symbol: $("symbol").value.toUpperCase(),
    session: $("session").value,
    side: $("side").value,
    r: Number($("result").value),
  });
  demo = false;
  $("filter").value = "";
  $("result").value = "";
  save("ledgerR.v1", trades);
  render();
};
$("switch").onclick = () => {
  demo = !demo;
  $("filter").value = "";
  render();
};
$("filter").onchange = render;
$("export").onclick = () =>
  download(
    demo ? "demo.csv" : "journal.csv",
    [
      "Date,Instrument,Session,Side,R",
      ...rows.map((t) => [t.date, t.symbol, t.session, t.side, t.r].join(",")),
    ].join("\r\n"),
  );
window.addEventListener("resize", render);
render();
