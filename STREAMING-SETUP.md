# MovieZone licensed video setup

MovieZone can play full-length titles that MovieZone owns or is licensed to distribute using Cloudflare Stream.

1. Open Cloudflare Dashboard and select the account connected to the moviezone Worker.
2. Open Stream and enable the storage capacity you need.
3. Upload only video files MovieZone owns or has written distribution and streaming permission to use.
4. Copy each video's UID and the Stream customer code from its player/embed URL.
5. Edit stream-catalog.json and set customerCode. Add each licensed movie to videos using this shape:

{"type":"movie","tmdbId":"12345","streamUid":"YOUR_VIDEO_UID"}

Use the TMDB movie ID shown by MovieZone. TV episode and season mapping is not enabled yet.

Cloudflare Stream hosts and delivers video; it does not grant movie distribution rights or provide a catalogue of commercial films. Do not put a Cloudflare API token in this public JSON file or browser JavaScript.

After updating the catalogue, commit it and deploy the Worker/site. Matching movie detail pages can then play the licensed Cloudflare Stream video. Other titles continue to show trailers and legal watch availability.