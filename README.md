# MovieZone

A responsive movie and TV discovery website using MovieZone's lime green, white and light-grey visual identity.

## Cloudflare Workers deployment

This repository uses a Cloudflare Worker with Static Assets. The Worker handles the API and serves the existing root-level HTML, CSS, JavaScript and image assets.

1. Connect this repository to Cloudflare Workers Builds, using the repository root.
2. Set the deploy command to `npx wrangler deploy`. No build command or package installation is required.
3. In the Worker's settings, add a server-side secret named `TMDB_API_KEY` containing your TMDB API Read Access Token. Do not put the token in browser JavaScript or commit it to Git.
4. Deploy, then visit `/api/health`. It should return `ok: true` and report whether the secret is configured.

The `.assetsignore` file keeps Worker source, Wrangler configuration, documentation and the obsolete Pages Functions folder out of the public static asset bundle.

## API routes

- `GET /api/health`
- `GET /api/home`
- `GET /api/search?q={query}&page={page}`
- `GET /api/movie/{id}`
- `GET /api/tv/{id}`
- `GET /api/movie/{id}/recommendations`
- `GET /api/tv/{id}/recommendations`
- `GET /api/tv/{id}/season/{season_number}`
- `GET /api/movie/{id}/watch-providers?region=US`
- `GET /api/tv/{id}/watch-providers?region=US`

## Features

- Responsive homepage and navigation for Home, Movies, TV Shows, Watchlist and History.
- Live trending, popular movie and popular TV catalogue sections.
- TMDB-backed search/detail API, recommendations, TV season metadata and regional watch-provider availability.
- Browser-local watchlist and recently viewed history.
- Accessible controls, lazy-loaded posters and reduced-motion support.

## Playback, advertising and privacy

MovieZone is a discovery guide and does not host or directly stream full movies or TV episodes. The title details page can open the metadata provider’s official regional watch-options link when one is listed. A direct embedded player requires a separate licensed provider agreement, supported playback API/SDK, and credentials supplied by the site owner. No stream scraping, DRM/paywall bypass or unauthorized hosting is included.

Ad placements are not hard-coded; add only owner-supplied, approved ad snippets after reviewing the ad network's policies.

Watchlist and recent-title history are stored in this browser's localStorage. Clearing browser site data removes them. Add a privacy notice that accurately describes actual storage, analytics, embeds and advertising before launch.

## Metadata and attribution

MovieZone uses TMDB metadata when configured. MovieZone is not endorsed or certified by TMDB. Regional availability is informational and should link users to the provider/TMDB destination rather than implying MovieZone hosts the content. Follow TMDB and JustWatch attribution and usage terms.
