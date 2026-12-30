const $ = (id) => document.getElementById(id);
let timeout;
function notify(message) {
  $("toast").textContent = message;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("toast").textContent = ""), 3200);
}
function save(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    notify("Storage unavailable. Changes only last this session.");
  }
}
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function download(name, content) {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(
    content instanceof Blob
      ? content
      : new Blob([content], { type: "text/plain;charset=utf-8" }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
