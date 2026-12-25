const API_ORIGIN = "https://api.themoviedb.org/3";
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": status === 200 ? "public, max-age=300, s-maxage=900" : "no-store"
    }
  });
}

function safeId(value) {
  return /^\d{1,12}$/.test(value || "");
}

function safePage(value) {
  const page = Number.parseInt(value || "1", 10);
  return Number.isFinite(page) ? Math.max(1, Math.min(500, page)) : 1;
}

function getTmdbToken(env) {
  // Accept the existing Cloudflare secret name; retain backward compatibility.
  return env.TMDB_API_READ_ACCESS_TOKEN || env.TMDB_API_KEY;
}

async function tmdb(path, env) {
  const token = getTmdbToken(env);
  if (!token) throw new Error("TMDB_API_READ_ACCESS_TOKEN is not configured");
  const url = new URL(API_ORIGIN + path);
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + token, Accept: "application/json" },
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) {
    const status = response.status;
    const message = status === 401 || status === 403
      ? "TMDB rejected the API credential. Check the Cloudflare TMDB secret."
      : "TMDB request failed (" + status + ").";
    throw new Error(message);
  }
  return response.json();
}

async function handleApi(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "GET") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const url = new URL(request.url);
    let parts;
    try {
      parts = url.pathname.replace(/^\/api\/?/, "")
        .split("/").filter(Boolean).map(decodeURIComponent);
    } catch {
      return json({ error: "Invalid URL encoding" }, 400);
    }

    if (parts[0] === "stream-catalog" && parts.length === 1) {
      const assetUrl = new URL("/stream-catalog.json", request.url);
      const response = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: "GET" }));
      if (!response.ok) return json({ customerCode: "", videos: [] });
      const catalog = await response.json();
      return json({ customerCode: catalog.customerCode || "", videos: Array.isArray(catalog.videos) ? catalog.videos : [] });
    }
    if (parts[0] === "health" && parts.length === 1) {
      if (!getTmdbToken(env)) return json({
        ok: false, service: "moviezone-api", cloudflare: "ok",
        tmdb: "not_configured",
        error: "Add TMDB_API_READ_ACCESS_TOKEN as a Cloudflare Worker secret."
      }, 503);
      const started = Date.now();
      const checks = await Promise.allSettled([
        tmdb("/movie/popular?page=1", env),
        tmdb("/tv/popular?page=1", env)
      ]);
      const movieOk = checks[0].status === "fulfilled";
      const tvOk = checks[1].status === "fulfilled";
      const failures = checks.flatMap((result, index) => result.status === "rejected"
        ? [{ catalogue: index === 0 ? "movies" : "tv", error: result.reason?.message || "TMDB request failed." }]
        : []);
      const ok = movieOk && tvOk;
      return json({
        ok, service: "moviezone-api", cloudflare: "ok",
        tmdb: ok ? "connected" : "degraded",
        catalogues: { movies: movieOk ? "connected" : "error", tv: tvOk ? "connected" : "error" },
        sampleCounts: {
          movies: movieOk ? (checks[0].value.results || []).length : 0,
          tv: tvOk ? (checks[1].value.results || []).length : 0
        },
        failedChecks: failures,
        latencyMs: Date.now() - started
      }, ok ? 200 : 502);
    }

    if (!getTmdbToken(env)) {
      return json({
        error: "Catalogue not configured. Add TMDB_API_READ_ACCESS_TOKEN as a Cloudflare Worker secret."
      }, 503);
    }

    if (parts[0] === "home") {
      const requests = await Promise.allSettled([
        tmdb("/trending/all/day", env),
        tmdb("/trending/all/week", env),
        tmdb("/movie/popular", env),
        tmdb("/tv/popular", env),
        tmdb("/movie/now_playing", env),
        tmdb("/tv/on_the_air", env),
        tmdb("/movie/top_rated", env),
        tmdb("/tv/top_rated", env)
      ]);
      const names = ["trendingToday", "trendingWeek", "movies", "tv", "latestMovies", "latestTv", "topMovies", "topTv"];
      const payloads = Object.fromEntries(names.map((name, index) => [
        name,
        requests[index].status === "fulfilled" ? requests[index].value : { results: [] }
      ]));
      const results = name => payloads[name].results || [];
      const failed = names.filter((name, index) => requests[index].status === "rejected");
      if (failed.length === names.length) {
        const firstError = requests.find(result => result.status === "rejected")?.reason;
        return json({
          error: firstError?.message || "TMDB could not return catalogue data.",
          code: "TMDB_CATALOGUE_UNAVAILABLE",
          failedSections: failed
        }, 502);
      }
      return json({
        trendingToday: results("trendingToday"),
        trendingWeek: results("trendingWeek"),
        trending: results("trendingWeek"),
        movies: results("movies"),
        tv: results("tv"),
        latest: [...results("latestMovies").map(x => ({...x, media_type:"movie"})), ...results("latestTv").map(x => ({...x, media_type:"tv"}))].sort((a,b) => (b.release_date || b.first_air_date || "").localeCompare(a.release_date || a.first_air_date || "")),
        topRated: [...results("topMovies").map(x => ({...x, media_type:"movie"})), ...results("topTv").map(x => ({...x, media_type:"tv"}))].sort((a,b) => (b.vote_average || 0) - (a.vote_average || 0)),
        topRatedMovies: results("topMovies").map(x => ({...x, media_type:"movie"})).sort((a,b) => (b.vote_average || 0) - (a.vote_average || 0)),
        fans: [...results("movies").map(x => ({...x, media_type:"movie"})), ...results("tv").map(x => ({...x, media_type:"tv"}))].sort((a,b) => (b.vote_count || 0) - (a.vote_count || 0)),
        partial: failed.length > 0,
        failedSections: failed
      });
    }


    if (parts[0] === "catalogue" && parts.length === 1) {
      const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
      const page = safePage(url.searchParams.get("page"));
      return json(await tmdb("/" + type + "/popular?page=" + page, env));
    }

    if (parts[0] === "genres" && parts.length === 1) {
      const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
      return json(await tmdb("/genre/" + type + "/list", env));
    }
    if (parts[0] === "providers" && parts.length === 1) {
      const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
      const requestedRegion = (url.searchParams.get("region") || "NG").toUpperCase();
      const region = /^[A-Z]{2}$/.test(requestedRegion) ? requestedRegion : "NG";
      const data = await tmdb("/watch/providers/" + type + "?watch_region=" + region, env);
      const allowedProviderIds = new Set([8, 9, 15, 337]); // Netflix, Prime Video, Hulu, Disney+
      const results = (data.results || []).filter(provider => allowedProviderIds.has(Number(provider.provider_id)));
      return json({ results, region });
    }
    if (parts[0] === "discover" && parts.length === 1) {
      const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
      const requestedRegion = (url.searchParams.get("region") || "NG").toUpperCase();
      const region = /^[A-Z]{2}$/.test(requestedRegion) ? requestedRegion : "NG";
      let sort = url.searchParams.get("sort") || "popularity.desc";
      const allowedSorts = type === "tv"
        ? ["popularity.desc","vote_average.desc","first_air_date.desc","primary_release_date.desc"]
        : ["popularity.desc","vote_average.desc","primary_release_date.desc","revenue.desc"];
      if (type === "tv" && sort === "primary_release_date.desc") sort = "first_air_date.desc";
      if (!allowedSorts.includes(sort)) return json({ error: "Invalid discovery filter" }, 400);
      const params = new URLSearchParams({ sort_by: sort, watch_region: region, page: String(safePage(url.searchParams.get("page"))) });
      const genre = url.searchParams.get("genre"), provider = url.searchParams.get("provider"), language = url.searchParams.get("language"), year = url.searchParams.get("year");
      if (genre && /^\d{1,8}$/.test(genre)) params.set("with_genres", genre);
      if (language && /^[a-z]{2}$/.test(language)) params.set("with_original_language", language);
      if (type === "movie" && year && /^20\d{2}$/.test(year)) params.set("primary_release_year", year);
      const allowedProviderIds = new Set(["8", "9", "15", "337"]); // Netflix, Prime Video, Hulu, Disney+
      if (provider && allowedProviderIds.has(provider)) { params.set("with_watch_providers", provider); params.set("watch_region", region); }
      else if (provider) return json({ error: "Unsupported streaming provider" }, 400);
      if (type === "movie") params.set("include_adult", "false");
      return json(await tmdb("/discover/" + type + "?" + params.toString(), env));
    }

    if (parts[0] === "search") {
      const query = (url.searchParams.get("q") || "").trim().slice(0, 100);
      if (query.length < 2) return json({ page: 1, results: [] });
      const page = safePage(url.searchParams.get("page"));
      return json(await tmdb(
        "/search/multi?query=" + encodeURIComponent(query) +
        "&page=" + page + "&include_adult=false", env
      ));
    }

    const kind = parts[0];
    if (!["movie", "tv"].includes(kind) || !safeId(parts[1])) {
      return json({ error: "Route not found" }, 404);
    }
    const id = parts[1];

    if (parts.length === 2) {
      return json(await tmdb("/" + kind + "/" + id + "?append_to_response=credits,videos", env));
    }
    if (parts[2] === "recommendations" && parts.length === 3) {
      return json(await tmdb("/" + kind + "/" + id + "/recommendations", env));
    }
    if (kind === "tv" && parts[2] === "season" &&
        /^\d{1,3}$/.test(parts[3] || "") && parts.length === 4) {
      return json(await tmdb("/tv/" + id + "/season/" + parts[3], env));
    }
    if (parts[2] === "watch-providers" && parts.length === 3) {
      const requestedRegion = (url.searchParams.get("region") || "NG").toUpperCase();
      const region = /^[A-Z]{2}$/.test(requestedRegion) ? requestedRegion : "NG";
      const data = await tmdb("/" + kind + "/" + id + "/watch/providers", env);
      return json({
        results: data.results?.[region] || null,
        link: data.results?.[region]?.link || null,
        region
      });
    }
    return json({ error: "Route not found" }, 404);
  } catch (error) {
    return json({ error: error?.message || "Unexpected API error" }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return handleApi(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};
