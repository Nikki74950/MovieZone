/* MovieZone Adsterra integration.
 * Publisher/zone values are preserved from the supplied banner snippet.
 * Keep disabled until the exact hostname and code are confirmed in the publisher dashboard.
 */
(function () {
  "use strict";

  var config = {
    enabled: false,
    key: "fec7cb5e33864582cd456d736a4855a7",
    format: "iframe",
    height: 50,
    width: 320,
    params: {},
    scriptUrl: "https://bancadeltempoidea.org/22/fec7cb5e33864582cd456d736a4855a7/invoke.js"
  };

  window.MOVIEZONE_ADSTERRA = Object.freeze({
    enabled: config.enabled,
    key: config.key,
    format: config.format,
    height: config.height,
    width: config.width,
    scriptHostname: new URL(config.scriptUrl).hostname
  });

  function loadBanner() {
    if (!config.enabled) return;
    var slot = document.getElementById("mz-ad-slot");
    if (!slot || slot.dataset.loaded === "true") return;

    slot.hidden = false;
    slot.dataset.loaded = "true";
    slot.setAttribute("aria-label", "Advertisement");
    var label = document.createElement("span");
    label.className = "mz-ad-slot-label";
    label.textContent = "Advertisement";
    slot.appendChild(label);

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
    script.onerror = function () {
      slot.dataset.loaded = "error";
      slot.hidden = true;
      console.warn("MovieZone ad script could not be loaded.");
    };
    slot.appendChild(script);
  }

  // The current publisher-supplied script remains disabled. If enabled after
  // verification, wait until the main page has rendered before requesting it.
  if (config.enabled) {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(loadBanner, { timeout: 2500 });
    } else {
      window.setTimeout(loadBanner, 1200);
    }
  }
})();
