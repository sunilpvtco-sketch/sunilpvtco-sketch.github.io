/* Game Store compatibility: older phones (iOS 15 and earlier, old Android WebViews) lack canvas roundRect,
   which every store game draws with. Without it a game stops on its first frame and shows a black screen. */
(function () {
  function roundRect(x, y, w, h, r) {
    if (Array.isArray(r)) r = r[0];
    if (r && typeof r === 'object') r = r.x || 0;
    r = Math.max(0, Math.min(+r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  }
  for (const C of [window.CanvasRenderingContext2D, window.Path2D, window.OffscreenCanvasRenderingContext2D])
    if (C && !C.prototype.roundRect) C.prototype.roundRect = roundRect;
})();
