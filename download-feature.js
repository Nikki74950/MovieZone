/* MovieZone download helper: routes visitors to licensed providers instead of hosting copyrighted copies. */
(() => {
  const install = () => {
    const trigger = document.getElementById("downloadShortcut");
    if (!trigger || document.getElementById("mz-download-dialog")) return;

    const dialog = document.createElement("dialog");
    dialog.id = "mz-download-dialog";
    dialog.className = "detail-dialog mz-download-dialog";
    dialog.setAttribute("aria-labelledby", "mz-download-title");
    dialog.innerHTML = `
      <button class="dialog-close" type="button" aria-label="Close download options">×</button>
      <div class="detail-body mz-download-body">
        <p class="eyebrow">MOVIEZONE DOWNLOADS</p>
        <h2 id="mz-download-title">Find a movie to download</h2>
        <p>Search for a title to find licensed services where you can rent or buy it. Some services let you download titles for offline viewing in their own app.</p>
        <form id="mz-download-search" class="mz-download-form">
          <label for="mz-download-query">Movie or series name</label>
          <input id="mz-download-query" type="search" maxlength="120" placeholder="Enter a movie or series title" required>
          <button class="button button-lime" type="submit">Find download options</button>
        </form>
        <p class="player-caption">MovieZone does not host movie files. Availability varies by country and provider; offline downloads are handled by the licensed service.</p>
      </div>`;
    document.body.append(dialog);

    const close = dialog.querySelector(".dialog-close");
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.querySelector("#mz-download-search").addEventListener("submit", event => {
      event.preventDefault();
      const title = dialog.querySelector("#mz-download-query").value.trim();
      if (!title) return;
      const url = "https://www.justwatch.com/ng/search?q=" + encodeURIComponent(title);
      window.open(url, "_blank", "noopener,noreferrer");
    });
    trigger.addEventListener("click", () => {
      dialog.showModal();
      dialog.querySelector("#mz-download-query").focus();
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", install, { once: true });
  } else {
    install();
  }
})();
