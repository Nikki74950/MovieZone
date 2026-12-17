/* MovieZone official streaming availability.
   Replaces third-party embedded streams with provider links from TMDB.
   No third-party video iframe or ad-supported player is loaded. */
(function () {
  "use strict";

  async function showOfficialOptions(mount, kind, id) {
    if (!mount || !/^(movie|tv)$/.test(kind) || !/^[0-9]{1,12}$/.test(String(id))) return;
    mount.replaceChildren();
    const status = document.createElement("p");
    status.className = "muted";
    status.textContent = "Checking official streaming availability…";
    mount.appendChild(status);

    try {
      const response = await fetch("/api/" + kind + "/" + encodeURIComponent(id) + "/watch-providers", {
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error("Availability is temporarily unavailable.");
      const data = await response.json();
      const region = data.results || {};
      const providers = [...(region.flatrate || []), ...(region.free || []), ...(region.ads || []), ...(region.rent || []), ...(region.buy || [])];
      const unique = [...new Map(providers.map(provider => [provider.provider_id, provider])).values()];

      mount.replaceChildren();
      const heading = document.createElement("p");
      heading.textContent = unique.length ? "Official services listed for your region:" : "No official streaming services are currently listed for Nigeria.";
      mount.appendChild(heading);

      if (unique.length) {
        const list = document.createElement("ul");
        list.className = "official-provider-list";
        unique.forEach(provider => {
          const item = document.createElement("li");
          item.textContent = provider.provider_name;
          list.appendChild(item);
        });
        mount.appendChild(list);
      }

      if (typeof data.link === "string" && data.link.startsWith("https://")) {
        const link = document.createElement("a");
        link.href = data.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "button button-lime";
        link.textContent = "View official watch options ↗";
        mount.appendChild(link);
      } else if (!unique.length) {
        const note = document.createElement("p");
        note.className = "muted";
        note.textContent = "Try checking the title again later.";
        mount.appendChild(note);
      }
    } catch (error) {
      mount.replaceChildren();
      const message = document.createElement("p");
      message.className = "muted";
      message.textContent = "Official streaming availability could not be checked right now. Please try again later.";
      mount.appendChild(message);
    }
  }

  function handlePlaybackClick(event) {
    const details = event.target.closest("[data-details]");
    const featured = event.target.closest("#featuredWatch[data-featured]");
    const selected = details ? details.dataset.details : featured ? featured.dataset.featured : "";
    const match = String(selected || "").match(/^(movie|tv):([0-9]{1,12})$/);
    if (match) {
      window.MovieZoneCurrentTitleKind = match[1];
      window.MovieZoneCurrentTitleId = match[2];
      return;
    }

    const start = event.target.closest("[data-start-play]");
    const episode = event.target.closest("[data-play-episode]");
    const movie = event.target.closest("[data-play-movie]");
    if (!start && !episode && !movie) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    const id = start ? window.MovieZoneCurrentTitleId : episode ? episode.dataset.playEpisode : movie.dataset.playMovie;
    const kind = start ? window.MovieZoneCurrentTitleKind : episode ? "tv" : "movie";
    if (id && kind) showOfficialOptions(document.querySelector("#playerMount"), kind, id);
  }

  document.addEventListener("click", handlePlaybackClick, true);
  
  // Keep native HTML5 video controls playback-only where MovieZone embeds
  // a video directly. This hides the browser's built-in download control;
  // it does not interfere with provider-hosted players or streaming.
  function applyPlaybackOnlyControls(root) {
    if (!root || !root.querySelectorAll) return;
    const videos = [];
    if (root.matches && root.matches("video")) videos.push(root);
    videos.push(...root.querySelectorAll("video"));
    videos.forEach(video => {
      video.setAttribute("controlsList", "nodownload");
      if (video.controlsList && video.controlsList.add) {
        video.controlsList.add("nodownload");
      }
      video.removeAttribute("download");
    });

    const mediaLinks = [];
    if (root.matches && root.matches('a[download]')) mediaLinks.push(root);
    mediaLinks.push(...root.querySelectorAll('a[download]'));
    mediaLinks.forEach(link => {
      if (/\\.(mp4|webm|ogg|m4v)(?:$|[?#])/i.test(link.href || "")) {
        link.removeAttribute("download");
      }
    });
  }

  applyPlaybackOnlyControls(document);
  const playbackObserver = new MutationObserver(records => {
    records.forEach(record => {
      record.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) applyPlaybackOnlyControls(node);
      });
      if (record.type === "attributes" && record.target instanceof HTMLVideoElement) {
        applyPlaybackOnlyControls(record.target);
      }
    });
  });
  playbackObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["controls", "controlslist", "download"]
  });

})();