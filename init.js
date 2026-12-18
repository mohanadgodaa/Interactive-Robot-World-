document.querySelectorAll("[data-target]").forEach(function (btn) {
  btn.addEventListener("click", function () { showPage(btn.dataset.target); });
});
setupHoldButtons();
showPage("home");
