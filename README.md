# MovieZone

A responsive movie and TV discovery website using MovieZone's lime green, white and light-grey visual identity.

## Included
- Responsive homepage and navigation for Home, Movies, TV Shows, Watchlist and History.
- Live trending, popular movie and popular TV catalogue sections.
- TMDB-backed search/detail API, recommendations-ready routes, TV season metadata and regional watch-provider availability.
- Browser-local watchlist and recently viewed history.
- Accessible controls, lazy-loaded posters and reduced-motion support.
- Cloudflare Pages Functions API under `functions/api/[[path]].js`.

## Deploy with Cloudflare Pages
1. Connect this GitHub repository to Cloudflare Pages and use the repository root as the project root.
2. This is a plain static HTML/CSS/JavaScript project; no build command is required. Set the build output directory to `/` (or leave the Pages static asset default as instructed by the Cloudflare setup UI).
3. In Cloudflare Pages, open Settings → Variables and Secrets and add a server-side secret named `TMDB_API_KEY`. Use a TMDB API Read Access Token. Never put the token in browser JavaScript or commit it to Git.
4. Redeploy after adding the secret. Check `/api/health`; the response should report `metadataConfigured: true`.
5. Review TMDB's current API terms and display its required attribution where applicable.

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

## Playback and advertising
Playback is intentionally not activated. The previously supplied embed host has not yet been verified against current provider documentation, permissions and permitted-use terms. No stream scraping, DRM/paywall bypass or unauthorized hosting is included. Once an approved provider is confirmed, implement its documented embed contract and user-facing error handling.

Ad placements are not hard-coded because publisher placement codes must belong to the site owner. Add only owner-supplied, approved ad snippets after reviewing the ad network's policies. Ads must not cover playback controls or force clicks.

## Privacy and storage
Watchlist and recent-title history are stored in this browser's localStorage. Clearing browser site data removes them. Add a privacy notice that accurately describes the site's actual storage, analytics, embeds and advertising before launch.

## Metadata and attribution
MovieZone uses TMDB metadata when configured. MovieZone is not endorsed or certified by TMDB. Regional availability is informational and should link users to the provider/TMDB destination rather than implying MovieZone hosts the content. Follow TMDB and JustWatch attribution and usage terms.
