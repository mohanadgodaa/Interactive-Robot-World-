const keys = {};
let currentPage = "home";

window.addEventListener("keydown", function (e) {
  const k = e.key.toLowerCase();
  keys[k] = true;

  const typing = e.target.tagName === "INPUT" && e.target.type !== "range";
  if (currentPage !== "home" && !typing && ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
    e.preventDefault();
  }
});
window.addEventListener("keyup", function (e) { keys[e.key.toLowerCase()] = false; });
window.addEventListener("blur", function () { for (const k in keys) keys[k] = false; });

function showPage(id) {
  currentPage = id;
  Scene2D.stop(); Scene3D.stop(); Game.stop();  
  document.querySelectorAll(".page").forEach(function (p) { p.classList.toggle("active", p.id === id); });
  document.querySelectorAll(".nav-btn").forEach(function (b) { b.classList.toggle("active", b.dataset.target === id); });
  if (id === "scene2d") Scene2D.start();
  if (id === "scene3d") Scene3D.start();
  if (id === "game") Game.start();
  window.scrollTo(0, 0);
}

function setupHoldButtons() {
  document.querySelectorAll(".hold").forEach(function (btn) {
    const key = btn.dataset.key;
    const press = function (e) { e.preventDefault(); keys[key] = true; };
    const release = function () { keys[key] = false; };
    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("pointercancel", release);
  });
}
