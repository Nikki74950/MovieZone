/* MovieZone playback reliability patch.
   Keep the configured GetAnimate embed URL; improve loading and recovery on mobile. */
(function () {
  "use strict";

  function buildPlayer(mount, kind, id, season, episode) {
    if (!mount || !/^\d{1,12}$/.test(String(id))) return;
    let path = "/embed/" + kind + "/" + encodeURIComponent(id);
    if (kind === "tv") {
      if (!/^\d{1,3}$/.test(String(season)) || !/^\d{1,3}$/.test(String(episode))) return;
      path += "/" + Number(season) + "/" + Number(episode);
    }

    const source = "https://embed.getanimate.tech" + path;
    const frame = document.createElement("iframe");
    frame.src = source;
    frame.title = kind === "movie" ? "Movie player" : "TV episode player";
    frame.loading = "eager";
    frame.allowFullscreen = true;
    frame.className = "moviezone-player-frame";
    frame.setAttribute("allow", "autoplay; fullscreen; encrypted-media; picture-in-picture");
    frame.setAttribute("frameborder", "0");
    frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

    const status = document.createElement("p");
    status.className = "player-load-status";
    status.style.cssText = "position:absolute;z-index:3;left:10px;right:10px;bottom:10px;margin:0;padding:8px 10px;border-radius:6px;background:rgba(0,0,0,.78);font-size:12px;line-height:1.4;color:#fff;text-align:center;pointer-events:none";
    status.setAttribute("role", "status");
    status.textContent = "Connecting to the video player…";

    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "button button-outline player-retry";
    retry.textContent = "Reload player";
    retry.style.cssText = "position:absolute;z-index:4;right:12px;top:12px;padding:8px 12px;font-size:12px";
    retry.addEventListener("click", function () {
      buildPlayer(mount, kind, id, season, episode);
    });

    let loaded = false;
    const timer = window.setTimeout(function () {
      if (!loaded && mount.contains(frame)) {
        status.textContent = "The player is taking too long to respond. Check your connection or try again.";
        retry.hidden = false;
      }
    }, 18000);

    frame.addEventListener("load", function () {
      loaded = true;
      window.clearTimeout(timer);
      status.textContent = "Player connected. Use the controls inside the video to start playback.";
      retry.hidden = false;
    });
    frame.addEventListener("error", function () {
      loaded = false;
      window.clearTimeout(timer);
      status.textContent = "The video player could not be loaded. Please try again later.";
      retry.hidden = false;
    });

    retry.hidden = true;
    mount.replaceChildren(frame, status, retry);
  }

  function handlePlaybackClick(event) {
    const details = event.target.closest("[data-details]");
    const featured = event.target.closest("#featuredWatch[data-featured]");
    const selected = details ? details.dataset.details : featured ? featured.dataset.featured : "";
    const selectedMatch = String(selected || "").match(/^(movie|tv):(\\d{1,12})$/);
    if (selectedMatch) {
      window.MovieZoneCurrentTitleKind = selectedMatch[1];
      window.MovieZoneCurrentTitleId = selectedMatch[2];
      return;
    }

    const start = event.target.closest("[data-start-play]");
    const episode = event.target.closest("[data-play-episode]");
    const movie = event.target.closest("[data-play-movie]");
    if (!start && !episode && !movie) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    if (start) {
      const id = window.MovieZoneCurrentTitleId;
      const kind = window.MovieZoneCurrentTitleKind;
      if (id && kind) buildPlayer(document.querySelector("#playerMount"), kind, id);
      return;
    }
    if (episode) {
      buildPlayer(
        document.querySelector("#playerMount"),
        "tv",
        episode.dataset.playEpisode,
        episode.dataset.season,
        episode.dataset.episode
      );
      return;
    }
    buildPlayer(document.querySelector("#playerMount"), "movie", movie.dataset.playMovie);
  }

  document.addEventListener("click", handlePlaybackClick, true);

  // The detail view keeps its current selection here for the Play now button.
  const originalOpenDetails = window.openDetails;
  if (typeof originalOpenDetails === "function") {
    window.openDetails = function (key) {
      const match = String(key || "").match(/^(movie|tv):(\d{1,12})$/);
      if (match) {
        window.MovieZoneCurrentTitleKind = match[1];
        window.MovieZoneCurrentTitleId = match[2];
      }
      return originalOpenDetails.apply(this, arguments);
    };
  }
})();