/* TV remote support for MovieZone. No special app install is needed to use the website in a TV browser. */
(function () {
  "use strict";
  var keys = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ESC: 27, BACKSPACE: 8, SAMSUNG_BACK: 10009, LG_BACK: 461 };
  var selector = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

  function isVisible(el) {
    if (!el || el.disabled || el.getAttribute("aria-hidden") === "true") return false;
    var style = window.getComputedStyle ? window.getComputedStyle(el) : null;
    if (style && (style.display === "none" || style.visibility === "hidden")) return false;
    var rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function focusables() {
    var all = document.querySelectorAll(selector), result = [], i;
    for (i = 0; i < all.length; i++) {
      if (isVisible(all[i])) result.push(all[i]);
    }
    return result;
  }

  function center(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function nextInDirection(current, direction) {
    var items = focusables(), origin = center(current), best = null, bestScore = Infinity, i;
    for (i = 0; i < items.length; i++) {
      var item = items[i];
      if (item === current) continue;
      var point = center(item), dx = point.x - origin.x, dy = point.y - origin.y;
      var primary, secondary;
      if (direction === "left") { if (dx >= -8) continue; primary = -dx; secondary = Math.abs(dy); }
      else if (direction === "right") { if (dx <= 8) continue; primary = dx; secondary = Math.abs(dy); }
      else if (direction === "up") { if (dy >= -8) continue; primary = -dy; secondary = Math.abs(dx); }
      else { if (dy <= 8) continue; primary = dy; secondary = Math.abs(dx); }
      var score = primary + secondary * 2.2;
      if (score < bestScore) { bestScore = score; best = item; }
    }
    return best;
  }

  function moveRail(direction) {
    var active = document.activeElement;
    var rail = active && active.closest ? active.closest(".movie-rail,.cast-strip,.provider-list") : null;
    if (!rail) return false;
    var amount = Math.max(280, Math.floor(rail.clientWidth * 0.72));
    rail.scrollLeft += direction === "left" ? -amount : amount;
    return true;
  }

  function handleBack() {
    var dialog = document.getElementById("detailDialog");
    if (dialog && dialog.open) { dialog.close(); return; }
    var active = document.activeElement;
    if (active && active.blur) active.blur();
    var home = document.querySelector('.site-header .brand, a[href="#home"]');
    if (home && home.focus) home.focus();
  }

  document.addEventListener("keydown", function (event) {
    var code = event.keyCode || event.which;
    if (code === keys.LEFT || code === keys.UP || code === keys.RIGHT || code === keys.DOWN) {
      document.body.classList.add("tv-mode");
      var current = document.activeElement;
      if (!current || current === document.body || current === document.documentElement) {
        var first = focusables()[0];
        if (first) first.focus();
        event.preventDefault();
        return;
      }
      var direction = code === keys.LEFT ? "left" : code === keys.RIGHT ? "right" : code === keys.UP ? "up" : "down";
      var next = nextInDirection(current, direction);
      if (next) {
        next.focus();
        try { next.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" }); } catch (ignore) { next.scrollIntoView(false); }
        event.preventDefault();
      } else if (direction === "left" || direction === "right") {
        if (moveRail(direction)) event.preventDefault();
      }
      return;
    }
    if (code === keys.SAMSUNG_BACK || code === keys.LG_BACK || code === keys.ESC || code === keys.BACKSPACE) {
      document.body.classList.add("tv-mode");
      handleBack();
      event.preventDefault();
    }
  }, true);

  document.addEventListener("focusin", function (event) {
    if (document.body.classList.contains("tv-mode")) {
      try { event.target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" }); } catch (ignore) {}
    }
  });
})();
