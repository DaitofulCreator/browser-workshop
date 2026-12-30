const video = document.querySelector("video");
let cues = read("cuecut.v1", [
  { start: 0, end: 2, text: "The door was locked." },
  { start: 2, end: 4.5, text: "Then someone knocked." },
  { start: 4.5, end: 7, text: "From inside." },
]);
let t = 0,
  playing = false,
  previous = 0,
  frame,
  source;
const round = (n) => Math.round(n * 1000) / 1000;
function preview() {
  $("time").textContent = t.toFixed(2) + " s";
  $("scrub").value = t;
  $("caption").textContent =
    cues.find((c) => c.start <= t && t < c.end)?.text || "";
}
function seek(n) {
  t = Math.max(0, Math.min(n, +$("scrub").max));
  if (!video.hidden) video.currentTime = t;
  preview();
}
function pause() {
  cancelAnimationFrame(frame);
  playing = false;
  video.pause();
  $("play").textContent = "▶︎ Play";
}
function tick(now) {
  if (!playing) return;
  t = video.hidden
    ? Math.min(+$("scrub").max, t + (now - previous) / 1000)
    : video.currentTime;
  previous = now;
  preview();
  if (t >= +$("scrub").max || video.ended) pause();
  else frame = requestAnimationFrame(tick);
}
$("play").onclick = async () => {
  if (playing) return pause();
  if (t >= +$("scrub").max) seek(0);
  if (!video.hidden)
    try {
      await video.play();
    } catch {
      return notify("Cannot play this format. Try another video.");
    }
  playing = true;
  $("play").textContent = "Ⅱ Pause";
  previous = performance.now();
  frame = requestAnimationFrame(tick);
};
$("scrub").oninput = (e) => seek(+e.target.value);
$("file").onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  pause();
  video.hidden = true;
  t = 0;
  if (source) URL.revokeObjectURL(source);
  video.src = source = URL.createObjectURL(file);
};
video.onloadedmetadata = () => {
  video.hidden = false;
  check();
  seek(0);
};
video.onerror = () => {
  pause();
  video.hidden = true;
  notify("Unsupported video. Showing demo background.");
  check();
};
function check() {
  const duration = video.hidden
    ? Math.max(8, ...cues.map((c) => c.end || 0))
    : video.duration;
  $("scrub").max = duration;
  $("duration").textContent = duration.toFixed(2) + " s";
  if (t > duration) seek(duration);
  const bad = cues.findIndex(
    (c, i) =>
      c.start === null ||
      c.end === null ||
      c.start < 0 ||
      c.end <= c.start ||
      c.end > duration + 0.0005 ||
      !c.text.trim() ||
      (i && c.start < cues[i - 1].end),
  );
  $("warning").textContent =
    bad >= 0
      ? "Check caption " +
        (bad + 1) +
        ". Add text and use increasing, non-overlapping times within the preview."
      : "";
  $("srt").disabled = $("vtt").disabled = bad >= 0 || !cues.length;
  $("count").textContent = "Captions (" + cues.length + ")";
  save("cuecut.v1", cues);
  preview();
}
function render() {
  $("cues").replaceChildren();
  cues.forEach((c, i) => {
    const row = document.createElement("article");
    for (const k of ["start", "end"]) {
      const label = document.createElement("label");
      label.textContent = k === "start" ? "Start (s)" : "End (s)";
      const input = document.createElement("input");
      input.type = "number";
      input.min = 0;
      input.step = ".001";
      input.value = c[k] ?? "";
      input.oninput = () => {
        c[k] = input.value === "" ? null : round(+input.value);
        check();
      };
      label.append(input);
      row.append(label);
    }
    const jump = document.createElement("button");
    jump.textContent = "▶︎ " + (i + 1);
    jump.onclick = () => seek(c.start || 0);
    row.append(jump);
    for (const k of ["start", "end"]) {
      const set = document.createElement("button");
      set.textContent = "Set " + k;
      set.onclick = () => {
        c[k] = round(t);
        render();
      };
      row.append(set);
    }
    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.onclick = () => {
      cues.splice(i, 1);
      render();
    };
    row.append(remove);
    const box = document.createElement("textarea");
    box.setAttribute("aria-label", "Caption " + (i + 1));
    box.value = c.text;
    box.oninput = () => {
      c.text = box.value;
      check();
    };
    row.append(box);
    $("cues").append(row);
  });
  check();
}
$("add").onclick = () => {
  const start = Math.max(round(t), cues.at(-1)?.end || 0);
  if (!video.hidden && start >= video.duration)
    return notify("Move the playhead back or shorten the last caption.");
  cues.push({
    start,
    end: round(Math.min(start + 2, video.hidden ? Infinity : video.duration)),
    text: "",
  });
  render();
  $("cues").lastChild.querySelector("textarea").focus();
};
$("reset").onclick = () => {
  if (confirm("Clear all captions in this browser?")) {
    pause();
    cues = [];
    seek(0);
    render();
  }
};
function stamp(s, vtt) {
  const ms = Math.round(s * 1000);
  return (
    [
      Math.floor(ms / 3600000),
      Math.floor(ms / 60000) % 60,
      Math.floor(ms / 1000) % 60,
    ]
      .map((x) => String(x).padStart(2, "0"))
      .join(":") +
    (vtt ? "." : ",") +
    String(ms % 1000).padStart(3, "0")
  );
}
for (const ext of ["srt", "vtt"])
  $(ext).onclick = () => {
    const vtt = ext === "vtt";
    const track = cues.map((c, i) => {
      let text = c.text.trim().replace(/\n\s*\n/g, "\n");
      if (vtt)
        text = text
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;");
      return [
        i + 1,
        stamp(c.start, vtt) + " --> " + stamp(c.end, vtt),
        text,
      ].join("\n");
    });
    download(
      "cuecut." + ext,
      (vtt ? "WEBVTT\n\n" : "") + track.join("\n\n") + "\n",
    );
  };
render();
