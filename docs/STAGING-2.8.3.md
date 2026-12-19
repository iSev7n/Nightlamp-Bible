# Staging 2.8.3 — map upgrade
Replace files only in the staging repository; back up local data first. Existing APK continues loading the staging website. Wait for the offline update to complete.

- 124 terrain tiles from real Mapzen elevation data; zoom 8 broad eastern Mediterranean/Near East, zoom 10 Levant (Israel, Jordan, south Lebanon), zoom 12 around Jerusalem/northern Dead Sea and Galilee. Outside this coverage, the regional overview remains available; maximum zoom does not imply native detail. All included tiles are downloaded by the service worker.
- Modern water geometry (Natural Earth 10m); not biblical-era shorelines.
- Biblical Territories replaces Land Cover (existing preference migrates); shows Joshua 13–19 schematic allotments before Dan's move north, not modern political borders or precise historical control. At very close zoom, boundaries are hidden. See Settings for provenance.
- Terrain, Parchment, Outline and Biblical Territories share map engine, pan, two-finger pinch zoom, wheel zoom, selected location focus, decluttered labels and adaptive scale bar. Layer changes retain viewport. Atlas shares the map layers.

## Device test
1. Bible > Study > Geography > 1 Kings 1. Select Jerusalem, Gihon or Serpent's Stone; tap Focus location. Zoom and compare detail, pinch and pan on Samsung.
2. Switch Terrain, Biblical Territories, Parchment, Outline; zoom stays in place. Zoom out for territory boundaries. Expand Tribal allotments and open references.
3. Browse Atlas; switch layers and open a related verse.
4. Offline after update, repeat 1–3. Check themes, other reader features, and backup/restore before production promotion.

All 2.8.2 Scripture associations and app data unchanged. Core offline maps are bundled; additional optional map packs and other historical periods are future work.

Rebuild optional developer tooling: tools/build-terrain.py --cache /path/to/tiles (Python numpy, scipy, Pillow) and tools/build-map-vectors.py --source /path/to/source (numpy, svgpathtools). The production app requires no Python, API key or live map service. All terrain assets and manifest are included.
