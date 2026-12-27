# District Zero asset pipeline

Use `/world/` for the experience and `/district-zero-assets/previews/` for the local development gallery. The gallery is absent from website navigation and includes orbit, zoom, studio and ENVISION lighting, wireframe, statistics and an animation selector.

- `originals/` holds authorized downloads and extracted source data. The ZIPs, source glTF, source images and unpacked material maps are local production inputs.
- `optimized/` contains the GLBs, surface textures and reflection environment used by the runtime. The scene requests these on entry and streams detail independently of the drivable street.
- `licenses/` holds publisher license files. `asset-manifest.json` maps sources, changes and usage. `reports/` contains measured validation and blocked downloads.
- `scripts/` contains extraction, texture reduction, GLB packing and inventory generation. Run commands in project order using the existing Node development dependencies and PowerShell.

```powershell
pwsh -NoProfile -File district-zero-assets/scripts/extract.ps1
pwsh -NoProfile -File district-zero-assets/scripts/prepare-model-textures.ps1
pwsh -NoProfile -File district-zero-assets/scripts/prepare-textures.ps1
node district-zero-assets/scripts/optimize-models.mjs
node district-zero-assets/scripts/build-manifest.mjs
```

Package `optimized/`, `credits.html` and the public manifest with the existing website. Keep `originals/`, `previews/`, `reports/` and `scripts/` out of the production bundle. The checked-in runtime already uses this split. The development server serves the preview locally and blocks original archive requests.

## Design and content maintenance

Register a destination in the existing `src/city/config.js` and `StoreRegistry.js`. Provide a street-facing orientation, safe parking pose, interaction zone, driveway, valid route and an existing site route. Add its silhouette and secondary material accents in `src/city/district/Architecture.js`. Change road surfaces and collision data together when altering the street layout. Validate car clearance and the route in the browser.

Edit authorized programme records in `data/festival-events.json` and approved times/venues in `data/campus-level06.json`. The Arena and Time Tower boards read that data and show no inferred dates or times. The Vault reads verified assets and credit from `data/media.json`. Use the existing public registration configuration for the Access Control board.

Visitors can change Automatic, Performance, Balanced or High using **Graphics & accessibility** in the World help. Photo mode and the Deck expose bounded camera framing and PNG export. The observation lift is beside The Frame and opens when the car stops in its signed bay. Secret transmissions are optional and independent of the programme.
