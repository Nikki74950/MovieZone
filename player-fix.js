/* MovieZone: show verified, region-specific official streaming options.
   This does not embed or bypass a provider's playback or regional rights. */
(function () {
  "use strict";
  var current = { kind: "", id: "", mount: null, region: "NG" };
  var regions = [
    { value: "NG", label: "Nigeria" },
    { value: "GB", label: "United Kingdom" },
    { value: "US", label: "United States" }
  ];

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  async function showOfficialOptions(mount, kind, id, region) {
    if (!mount || !/^(movie|tv)$/.test(kind) || !/^[0-9]{1,12}$/.test(String(id))) return;
    current = { kind: kind, id: String(id), mount: mount, region: region || current.region || "NG" };
    mount.replaceChildren();

    var panel = element("div", "mz-availability-panel");
    var title = element("strong", "mz-availability-title", "Official streaming availability");
    var note = element("p", "muted", "Checking authorised services for this region…");
    var controls = element("label", "mz-region-control");
    controls.appendChild(element("span", "", "Check another country"));
    var select = document.createElement("select");
    select.className = "mz-region-select";
    select.setAttribute("aria-label", "Check streaming availability by country");
    regions.forEach(function (region) {
      var option = document.createElement("option");
      option.value = region.value;
      option.textContent = region.label;
      option.selected = region.value === current.region;
      select.appendChild(option);
    });
    controls.appendChild(select);
    panel.append(title, controls, note);
    mount.appendChild(panel);

    select.addEventListener("change", function () {
      showOfficialOptions(mount, kind, id, select.value);
    });

    try {
      var response = await fetch("/api/" + kind + "/" + encodeURIComponent(id) +
        "/watch-providers?region=" + encodeURIComponent(current.region), {
          headers: { Accept: "application/json" }
        });
      if (!response.ok) throw new Error("Availability service returned " + response.status);
      var data = await response.json();
      var result = data.results || {};
      var groups = [
        ["flatrate", "Subscription"],
        ["free", "Free"],
        ["ads", "Free with ads"],
        ["rent", "Rent"],
        ["buy", "Buy"]
      ];
      var providers = [];
      groups.forEach(function (group) {
        (result[group[0]] || []).forEach(function (provider) {
          providers.push({ provider: provider, category: group[1] });
        });
      });
      var unique = [];
      var seen = {};
      providers.forEach(function (entry) {
        var key = String(entry.provider.provider_id);
        if (!seen[key]) { seen[key] = true; unique.push(entry); }
      });

      note.textContent = unique.length
        ? "These official services are listed for " + regions.find(function (r) { return r.value === current.region; }).label + ". Availability can change."
        : "No authorised streaming service is currently listed for this title in " +
          regions.find(function (r) { return r.value === current.region; }).label +
          ". It may not have a digital release there yet.";

      if (unique.length) {
        var list = element("ul", "mz-provider-results");
        unique.forEach(function (entry) {
          list.appendChild(element("li", "", entry.provider.provider_name + " · " + entry.category));
        });
        panel.appendChild(list);
      }

      if (typeof data.link === "string" && /^https:\/\//i.test(data.link)) {
        var link = element("a", "button button-lime", "View official watch options ↗");
        link.href = data.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        panel.appendChild(link);
      }
      var disclaimer = element("small", "mz-availability-disclaimer",
        "MovieZone is a discovery guide and does not host this title. Changing the country only checks that country's official listings; it does not guarantee playback there.");
      panel.appendChild(disclaimer);
    } catch (error) {
      note.textContent = "We couldn't check official availability just now. Please try again.";
      panel.appendChild(element("small", "mz-availability-disclaimer",
        "The region selector remains available. No third-party or unauthorised stream will be loaded."));
    }
  }

  function handlePlaybackClick(event) {
    var target = event.target;
    var details = target.closest && target.closest("[data-details]");
    var featured = target.closest && target.closest("#featuredWatch[data-featured]");
    var selected = details ? details.dataset.details : featured ? featured.dataset.featured : "";
    var match = String(selected || "").match(/^(movie|tv):([0-9]{1,12})$/);
    if (match) {
      window.MovieZoneCurrentTitleKind = match[1];
      window.MovieZoneCurrentTitleId = match[2];
      return;
    }

    var start = target.closest && target.closest("[data-start-play]");
    var episode = target.closest && target.closest("[data-play-episode]");
    var movie = target.closest && target.closest("[data-play-movie]");
    if (!start && !episode && !movie) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    var id = start ? window.MovieZoneCurrentTitleId :
      episode ? episode.dataset.playEpisode : movie.dataset.playMovie;
    var kind = start ? window.MovieZoneCurrentTitleKind : episode ? "tv" : "movie";
    var mount = document.querySelector("#playerMount");
    if (id && kind) showOfficialOptions(mount, kind, id, current.region || "NG");
  }

  document.addEventListener("click", handlePlaybackClick, true);
})();