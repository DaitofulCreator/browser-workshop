const palettes = [
  ["#371290", "#ed8cc1", "#fff194"],
  ["#103c55", "#11baa8", "#d1ff9e"],
  ["#fa4056", "#ff9044", "#ffe7a3"],
  ["#090724", "#4752ef", "#b1fbff"],
  ["#f4ff75", "#ff8c65", "#820048"],
  ["#051832", "#78417a", "#ffb49f"],
];
let state = read("bloom.v1", {
  colors: [...palettes[0]],
  angle: 128,
  stop: 53,
  shape: "Linear",
});
const historyStack = [];
function checkpoint() {
  historyStack.push(JSON.stringify(state));
  if (historyStack.length > 50) historyStack.shift();
}
function paint() {
  const { colors, angle, stop, shape } = state;
  const radial = shape === "Radial";
  const fill =
    (radial
      ? "radial-gradient(circle at center"
      : "linear-gradient(" + angle + "deg") +
    ", " +
    colors[0] +
    " 0%, " +
    colors[1] +
    " " +
    stop +
    "%, " +
    colors[2] +
    " 100%)";
  $("view").style.background = fill;
  $("css").textContent = "background: " + fill + ";";
  $("deg").value = angle + "°";
  $("percent").value = stop + "%";
  $("direction").style.display = radial ? "none" : "grid";
  for (const key of ["angle", "stop", "shape"]) $(key).value = state[key];
  colors.forEach((hex, i) => {
    $("color" + i).value = hex;
    $("hex" + i).textContent = hex.toUpperCase();
  });
  $("undo").disabled = !historyStack.length;
  save("bloom.v1", state);
}
function bind(el, fn) {
  let moving = false;
  el.oninput = () => {
    if (!moving) checkpoint();
    moving = true;
    fn(el.value);
    paint();
  };
  el.onchange = el.onblur = () => (moving = false);
}
for (let i = 0; i < 3; i++) {
  const label = document.createElement("label");
  label.innerHTML =
    '<input type="color" id="color' + i + '"><span id="hex' + i + '"></span>';
  $("colors").append(label);
  bind($("color" + i), (v) => (state.colors[i] = v));
}
for (const key of ["angle", "stop", "shape"])
  bind($(key), (v) => (state[key] = key === "shape" ? v : +v));
palettes.forEach((colors, i) => {
  const button = document.createElement("button");
  button.style.background = "linear-gradient(130deg," + colors.join(",") + ")";
  button.setAttribute("aria-label", "Palette " + (i + 1));
  button.onclick = () => {
    checkpoint();
    state.colors = [...colors];
    paint();
  };
  $("presets").append(button);
});
$("random").onclick = () => {
  checkpoint();
  state.colors = state.colors.map(
    () =>
      "#" +
      Math.floor(Math.random() * 16777216)
        .toString(16)
        .padStart(6, "0"),
  );
  paint();
};
$("undo").onclick = () => {
  state = JSON.parse(historyStack.pop());
  paint();
};
$("toggle").onclick = () => {
  $("sample").hidden = !$("sample").hidden;
  $("toggle").textContent = $("sample").hidden ? "Show type" : "Hide type";
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("css").textContent);
    notify("CSS copied");
  } catch {
    window.getSelection().selectAllChildren($("css"));
    notify("CSS selected. Copy it from your browser.");
  }
};
$("png").onclick = () => {
  const canvas = document.createElement("canvas");
  const [w, h] = $("size").value.split(",").map(Number);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d"),
    a = (state.angle * Math.PI) / 180;
  // Project the rectangle onto the CSS gradient direction.
  const dx = Math.sin(a),
    dy = -Math.cos(a),
    r = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const gradient =
    state.shape === "Radial"
      ? ctx.createRadialGradient(
          w / 2,
          h / 2,
          0,
          w / 2,
          h / 2,
          Math.hypot(w, h) / 2,
        )
      : ctx.createLinearGradient(
          w / 2 - r * dx,
          h / 2 - r * dy,
          w / 2 + r * dx,
          h / 2 + r * dy,
        );
  [0, state.stop / 100, 1].forEach((offset, i) =>
    gradient.addColorStop(offset, state.colors[i]),
  );
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  canvas.toBlob((blob) =>
    blob
      ? download("bloom-" + w + "x" + h + ".png", blob)
      : notify("Image export failed"),
  );
};
paint();
