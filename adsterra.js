/* MovieZone Adsterra 320x50 banner loader.
 * Uses the single publisher-provided zone code in the four existing placements.
 * Requests are serialized so the global atOptions object cannot be overwritten
 * while another copy of the publisher script is initializing.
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
  var slotIds = ["mz-ad-slot-1", "mz-ad-slot-2", "mz-ad-slot-3", "mz-ad-slot-4"];
  var diagnostics = { status: "pending", scriptUrl: config.scriptUrl, slots: [] };
  window.MOVIEZONE_ADSTERRA = diagnostics;

  function report(status, slotId, error) {
    diagnostics.status = status;
    diagnostics.slots.push({
      id: slotId || null,
      status: status,
      error: error ? String(error.message || error) : null,
      time: new Date().toISOString()
    });
    window.dispatchEvent(new CustomEvent("moviezone:adsterra-status", {
      detail: { status: status, slotId: slotId || null, error: error ? String(error.message || error) : null }
    }));
  }

  function loadSlot(slotId) {
    return new Promise(function (resolve) {
      var slot = document.getElementById(slotId);
      if (!slot) {
        report("slot-not-found", slotId);
        resolve();
        return;
      }
      slot.hidden = false;
      slot.dataset.loaded = "true";
      slot.setAttribute("aria-label", "Advertisement");
      slot.replaceChildren();

      var label = document.createElement("span");
      label.className = "mz-ad-slot-label";
      label.textContent = "Advertisement";
      slot.appendChild(label);

      // Adsterra's supplied snippet reads this global when its script executes.
      window.atOptions = {
        key: config.key,
        format: config.format,
        height: config.height,
        width: config.width,
        params: {}
      };

      var script = document.createElement("script");
      script.async = false;
      script.setAttribute("data-cfasync", "false");
      script.src = config.scriptUrl;
      var settled = false;
      var finish = function (status, error) {
        if (settled) return;
        settled = true;
        report(status, slotId, error);
        resolve();
      };
      script.onload = function () {
        window.setTimeout(function () {
          var frame = slot.querySelector("iframe");
          if (frame) {
            frame.title = "Advertisement";
            frame.setAttribute("loading", "lazy");
            finish("iframe-created");
          } else {
            finish("script-loaded-no-iframe");
          }
        }, 1200);
      };
      script.onerror = function (event) {
        finish("script-load-error", event);
      };
      slot.appendChild(script);
      report("script-requested", slotId);
      window.setTimeout(function () {
        finish("script-timeout");
      }, 12000);
    });
  }

  window.addEventListener("securitypolicyviolation", function (event) {
    if (event.blockedURI && event.blockedURI.indexOf(new URL(config.scriptUrl).hostname) !== -1) {
      report("blocked-by-csp", null, event.effectiveDirective + ": " + event.blockedURI);
    }
  });

  function start() {
    slotIds.reduce(function (chain, id) {
      return chain.then(function () { return loadSlot(id); });
    }, Promise.resolve()).then(function () {
      report("all-slots-processed");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();