/* MovieZone — single Adsterra 320x50 banner unit.
 * Values copied from the publisher-provided dashboard snippet.
 * Keep the same unit across the sites as instructed by the publisher.
 */
(function () {
  "use strict";

  var config = {
    key: "fec7cb5e33864582cd456d736a4855a7",
    format: "iframe",
    height: 50,
    width: 320,
    params: {},
    scriptUrl: "https://bancadeltempoidea.org/22/fec7cb5e33864582cd456d736a4855a7"
  };

  function report(message, detail) {
    if (detail) console.error("[MovieZone Adsterra] " + message, detail);
    else console.info("[MovieZone Adsterra] " + message);
  }

  function loadBanner() {
    var slot = document.getElementById("mz-ad-slot");
    if (!slot || slot.dataset.adsterraState) return;

    // A 320px creative remains centered and shrinks to the available mobile width.
    slot.hidden = false;
    slot.setAttribute("aria-label", "Advertisement");
    slot.dataset.adsterraState = "loading";
    slot.style.cssText = [
      "box-sizing:border-box",
      "width:min(320px, calc(100% - 28px))",
      "min-height:50px",
      "height:auto",
      "margin:20px auto",
      "padding:0",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "position:relative",
      "overflow:visible",
      "border:0",
      "border-radius:0",
      "background:transparent"
    ].join(";");

    window.atOptions = {
      key: config.key,
      format: config.format,
      height: config.height,
      width: config.width,
      params: config.params
    };

    var script = document.createElement("script");
    script.src = config.scriptUrl;
    script.async = true;
    script.setAttribute("data-cfasync", "false");

    script.onload = function () {
      slot.dataset.adsterraState = "script-loaded";
      report("Publisher script loaded. This confirms the script request, not that an ad was filled.");
    };

    script.onerror = function (event) {
      slot.dataset.adsterraState = "script-error";
      report("Publisher script failed to load. Check the browser Network/Console panel for the actual request error.", event);
    };

    slot.appendChild(script);
  }

  function start() {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(loadBanner, { timeout: 1500 });
    } else {
      window.setTimeout(loadBanner, 300);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();