/* MovieZone Adsterra 320x50 banner.
 * Configuration copied from the publisher-provided dashboard snippet.
 * Keep the publisher key, format, dimensions, params and script URL unchanged.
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

  var diagnostics = {
    status: "pending",
    scriptUrl: config.scriptUrl,
    startedAt: null,
    loadedAt: null,
    error: null
  };
  window.MOVIEZONE_ADSTERRA = diagnostics;

  function report(status, error) {
    diagnostics.status = status;
    if (error) diagnostics.error = String(error.message || error);
    window.dispatchEvent(new CustomEvent("moviezone:adsterra-status", {
      detail: Object.assign({}, diagnostics)
    }));
  }

  function loadBanner() {
    var slot = document.getElementById("mz-ad-slot");
    if (!slot || slot.dataset.loaded === "true") return;

    slot.hidden = false;
    slot.dataset.loaded = "true";
    slot.setAttribute("aria-label", "Advertisement");
    slot.replaceChildren();

    var label = document.createElement("span");
    label.className = "mz-ad-slot-label";
    label.textContent = "Advertisement";
    slot.appendChild(label);

    // This is the same atOptions configuration supplied by the dashboard.
    window.atOptions = {
      key: config.key,
      format: config.format,
      height: config.height,
      width: config.width,
      params: config.params
    };

    var script = document.createElement("script");
    script.setAttribute("data-cfasync", "false");
    script.src = config.scriptUrl;
    diagnostics.startedAt = new Date().toISOString();

    script.onload = function () {
      diagnostics.loadedAt = new Date().toISOString();
      report("script-loaded");
      window.setTimeout(function () {
        var frame = slot.querySelector("iframe");
        if (frame) {
          frame.title = "Advertisement";
          frame.setAttribute("loading", "lazy");
          report("iframe-created");
        } else {
          report("script-loaded-no-iframe-yet");
          window.setTimeout(function () {
            if (slot.querySelector("iframe")) {
              slot.querySelector("iframe").title = "Advertisement";
              report("iframe-created");
            } else {
              report("no-iframe-created");
              console.warn("MovieZone Adsterra: script loaded, but no banner iframe was created.");
            }
          }, 5000);
        }
      }, 1000);
    };

    script.onerror = function (event) {
      slot.dataset.loaded = "error";
      report("script-load-error", event);
      console.error("MovieZone Adsterra: dashboard script failed to load.", event);
    };

    slot.appendChild(script);
    report("script-requested");
  }

  window.addEventListener("securitypolicyviolation", function (event) {
    if (event.blockedURI && event.blockedURI.indexOf(new URL(config.scriptUrl).hostname) !== -1) {
      report("blocked-by-csp", event.effectiveDirective + ": " + event.blockedURI);
      console.error("MovieZone Adsterra: browser CSP blocked the dashboard script.", event);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadBanner, { once: true });
  } else {
    loadBanner();
  }
})();
