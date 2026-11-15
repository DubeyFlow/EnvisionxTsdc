# Store billboards

All eight buildings have a dedicated emissive screen. Edit **`src/city/billboards/config.js`**; its keys are the existing store IDs, not page IDs. No scene or interaction code needs changing.

| Store | Config key | Current temporary poster |
| --- | --- | --- |
| ENVISION HQ / About | `hq` | `assets/posters/hq.webp` |
| Event Arena / Events | `events` | `assets/posters/events.webp` |
| Registration Hub | `registration` | `assets/posters/registration.webp` |
| Campus Navigation Center | `campus` | `assets/posters/campus.webp` |
| Schedule Station | `schedule` | `assets/posters/schedule.webp` |
| Media Garage / Gallery | `media` | `assets/posters/media.webp` |
| Game Arcade / Games | `arcade` | `assets/posters/arcade.webp` |
| TSDC Building / College | `tsdc` | `assets/posters/tsdc.webp` |

## Replace a poster

1. Copy the approved image to `assets/posters/`, for example `events-official.webp`.
2. Update that store's entry in `src/city/billboards/config.js`:

```js
events: {
  type: 'image',
  src: '/assets/posters/events-official.webp',
  fit: 'contain'
},
```

3. Save and refresh the browser. Use a new filename or a version query such as `?v=2` if a browser/static host has cached an older file.

WebP, PNG and JPEG are suitable. The current original posters are 1024×256. Screens vary from approximately 4.8:1 to 5.6:1; `contain` preserves the whole design with quiet letterboxing. `cover` fills the screen and crops its edges. Keep essential text away from the edges, or use `contain` for a portrait college poster. The manager decodes to at most 1024px wide in High and 512px in Medium/Low; avoid tiny body text. Poster downloads above 8 MiB are rejected in favour of the store-name fallback.

## Replace with video

Copy an approved clip and a readable poster into the same folder, then configure:

```js
events: {
  type: 'video',
  src: '/assets/posters/events-promo.mp4',
  poster: '/assets/posters/events-official.webp',
  fit: 'contain',
  muted: true,
  loop: true,
  autoplay: true
},
```

The file must use a codec supported by the visitor's browser. Export a short H.264 MP4 or supported WebM; prefer 720p, 24–30 fps and a modest bitrate. The runtime rejects dimensions above 1920×1080. Keep a small poster even when the clip is unavailable. Billboard audio is intentionally always muted; the site's existing user-controlled sound system remains the audio owner. `autoplay:false` displays the poster only; no misleading play button is created. `loop:false` plays once and retains the terminal frame while that screen remains selected.

Only **one** nearby, front-facing, in-frustum video may retain a decoder in High/Medium. It is released when offscreen/out of range, on store-page or utility-panel suspension, on hidden-document suspension, and on disposal. Low and reduced motion use posters only. A rejected autoplay attempt keeps the poster and retries on the next user pointer/key gesture. An unsupported/missing video keeps its poster without per-frame retries; a missing image uses an original generated store-name graphic. Refresh after fixing a failed source. Cross-origin sources require appropriate CORS headers; local same-origin files are simplest.

All current production entries are static images. Actual playback was tested with the original silent WebM/VP8 fixture in `tests/fixtures/billboards/`, not an official college film. H.264 playback, Safari/iOS and physical mobile hardware still require testing with the final supplied clip.

## Ownership and verification

`BillboardManager.js` owns image decoding, quality variants, video selection, abort signals, native video-frame callback cancellation and disposal. `ScreenMaterial.js` owns aspect fitting and a very restrained screen pattern. Buildings own screen placement only. There is no billboard render loop and no second renderer. Screen animation freezes with reduced motion; opening a page suspends the existing city loop.

Run the local server, then `node scripts/verify-city-billboards.mjs` to test all eight images, config replacement, real playback, concurrency, Low, reduced motion, store/visibility suspension, deliberate autoplay rejection, 404 fallbacks and full teardown. The browser harness uses an isolated local Brave session and pinned installed dependencies.
