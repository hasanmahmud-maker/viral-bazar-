/* Phones get the same layout as the browser's "Desktop site" mode (980px wide),
   scaled to fit the screen. PCs and tablets are untouched. Pinch zoom stays on. */
(function () {
  var meta = document.querySelector('meta[name="viewport"]');
  if (!meta || Math.min(screen.width, screen.height) >= 600) return;
  meta.setAttribute("content", "width=980, viewport-fit=cover");
  document.documentElement.classList.add("vb-phone"); /* used by 12-phone-readable.css */
})();
