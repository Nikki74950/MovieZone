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

function safeRegion(value, fallback = "US") {
  const region = String(value || "").toUpperCase();
  return /^[A-Z]{2}$/.test(region) ? region : fallback;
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
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/json"
    }
  });
  if (!response.ok) throw new Error("Metadata provider returned " + response.status);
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

    if (parts[0] === "health") {
      return json({
        ok: true,
        service: "moviezone-api",
        metadataConfigured: Boolean(getTmdbToken(env))
      });
    }

    if (!getTmdbToken(env)) {
      return json({
        error: "Catalogue not configured. Add TMDB_API_READ_ACCESS_TOKEN as a Cloudflare Worker secret."
      }, 503);
    }

    if (parts[0] === "home") {
      const [trending, movies, tv, latestMovies, latestTv, topMovies, topTv] = await Promise.all([
        tmdb("/trending/all/week", env),
        tmdb("/movie/popular", env),
        tmdb("/tv/popular", env),
        tmdb("/movie/now_playing", env),
        tmdb("/tv/on_the_air", env),
        tmdb("/movie/top_rated", env),
        tmdb("/tv/top_rated", env)
      ]);
      return json({
        trending: trending.results || [],
        movies: movies.results || [],
        tv: tv.results || [],
        latest: [...(latestMovies.results || []).map(x => ({...x, media_type:"movie"})), ...(latestTv.results || []).map(x => ({...x, media_type:"tv"}))].sort((a,b) => (b.release_date || b.first_air_date || "").localeCompare(a.release_date || a.first_air_date || "")),
        topRated: [...(topMovies.results || []).map(x => ({...x, media_type:"movie"})), ...(topTv.results || []).map(x => ({...x, media_type:"tv"}))].sort((a,b) => (b.vote_average || 0) - (a.vote_average || 0)),
        fans: [...(movies.results || []).map(x => ({...x, media_type:"movie"})), ...(tv.results || []).map(x => ({...x, media_type:"tv"}))].sort((a,b) => (b.vote_count || 0) - (a.vote_count || 0))
      });
    }


    if (parts[0] === "catalogue" && parts.length === 1) {
      const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
      const page = Math.max(1, Math.min(500, Number(url.searchParams.get("page") || 1)));
      return json(await tmdb("/" + type + "/popular?page=" + page, env));
    }

    if (parts[0] === "genres" && parts.length === 1) {
      const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
      return json(await tmdb("/genre/" + type + "/list", env));
    }
    if (parts[0] === "providers" && parts.length === 1) {
      const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
      const region = "US";
      const data = await tmdb("/watch/providers/" + type + "?watch_region=" + region, env);
      const allowedProviderIds = new Set([8, 9, 15, 337]); // Netflix, Prime Video, Hulu, Disney+
      const results = (data.results || []).filter(provider => allowedProviderIds.has(Number(provider.provider_id)));
      return json({ results, region });
    }
    if (parts[0] === "discover" && parts.length === 1) {
      const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
      const region = "US";
      let sort = url.searchParams.get("sort") || "popularity.desc";
      const allowedSorts = type === "tv"
        ? ["popularity.desc","vote_average.desc","first_air_date.desc","primary_release_date.desc"]
        : ["popularity.desc","vote_average.desc","primary_release_date.desc","revenue.desc"];
      if (type === "tv" && sort === "primary_release_date.desc") sort = "first_air_date.desc";
      if (!allowedSorts.includes(sort)) return json({ error: "Invalid discovery filter" }, 400);
      const params = new URLSearchParams({ sort_by: sort, watch_region: region, page: String(Math.max(1, Math.min(500, Number(url.searchParams.get("page") || 1)))) });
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
      const page = Math.max(1, Math.min(500, Number(url.searchParams.get("page") || 1)));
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
      const region = "US";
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
