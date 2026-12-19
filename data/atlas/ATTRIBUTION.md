# Attribution

This dataset derives from the sources below, each at the pinned version named here. Attribution is
a licence obligation for the CC BY sources and a courtesy for the public-domain ones; both are
given.

These pins are the ones recorded in the Atlas Biblica build, and this page is kept in agreement
with <https://atlasbiblica.com/sources/>. Where the two disagree, the vendor manifests in the
Atlas repository are authoritative.

## STEPBible — TIPNR, TAHOT and TAGNT

- Repository: `STEPBible/STEPBible-Data`
- Pinned at commit `079db44a434e7f2bf5e33f95058e43d7437be92b`
- Licence: **CC BY 4.0**

The Translators Individualised Proper Names with all References (TIPNR) is the registry every
entity id in this dataset comes from, and the source of the short descriptions carried under
`upstream`. Those descriptions are reproduced only ever under their source: the `upstream.source`
field is required, so no record can present them as Atlas Biblica's own words.

## OpenBible.info — Bible Geocoding Data

- Repository: `openbibleinfo/Bible-Geocoding-Data`
- Pinned at commit `7eb18a5ee62f27b9b93bd6689ea272d76dd23b8f`
- Licence: **CC BY 4.0**

The gazetteer behind `places/`: the confidence in each modern identification and how it has moved
by decade, the competing identifications nobody has settled, the feature types, and the
place-to-place structure.

**A licence note that matters.** OpenBible's *geometry and image files* are deliberately not
included, here or upstream in Atlas. 549 of those records credit OpenStreetMap, which is ODbL and
share-alike, and roughly 1,100 of the images are copyright, CC BY-SA or GFDL — none of which is
compatible with redistributing this tree under CC BY. What `places/` carries is the CC BY gazetteer
data only. If you need geometry, take it from OpenBible directly and honour ODbL.

## Berean Standard Bible

- Repository: `BSB-publishing/bsb2usfm`, release `v5.7`
- Licence: **Public domain** (dedicated 2023-04-30)

The pinned edition `canon/` describes. The chapter and verse extents are properties of this
edition; versification differs between traditions.

## Almeida Revista e Corrigida

- Text packaged in `MaatheusGois/bible`, pinned at commit `a41119fccbc7eec7db5debbdaff04681a95fcd0a`
- Licence: **Public domain in Brazil** — translation published 1898, translator died 1873. The
  packaging repository claims no licence over the text itself, and only the text is read.

The edition the `onomasticon/` spellings are voted from. No verse of it is reproduced here; only
the proper names, and the reasons a name could or could not be resolved against it.

## Natural Earth

- Repository: `nvkelso/natural-earth-vector`
- Pinned at commit `f1890d9f152c896d250a77557a5751a93d494776` (tagged v5.1.2)
- Licence: **Public domain** — no permission needed and no attribution required. Credited as a
  courtesy.

The land, lakes and river geometry in `basemaps/world.json`. Only three of the repository's ~250
layers are used: nothing carrying a border, a road, a railway or a modern populated place is
fetched at all, so none can be drawn by accident.

---

## This dataset

Everything not attributable above — the joins, the disambiguation scenarios, the onomasticon
rulings and refusals, the eponym senses and their written verdicts — is the work of Atlas Biblica,
released under CC BY 4.0.

## Nightlamp adaptation (2.8.1)
Place records, name index and eponym data were compacted from Atlas Biblica; candidate
coordinates and modern place names are retained as proposals. The separate curated
chapter-event links are Nightlamp study aids, not claims of historically verified routes.
Atlas Biblica: https://github.com/Gutenback/atlas-biblica-data — CC BY 4.0,
https://creativecommons.org/licenses/by/4.0/.
 
Terrain and land-cover images: Natural Earth 1:50m Natural Earth II and I with
shaded relief and water (public domain). Both cropped to longitude -12 to 68,
latitude 5 to 55 and compressed to WebP. Parchment is a color treatment of NE II.
Sources: https://www.naturalearthdata.com/ ; 
https://naturalearth.s3.amazonaws.com/50m_raster/NE1_50M_SR_W.zip ;
https://naturalearth.s3.amazonaws.com/50m_raster/NE2_50M_SR_W.zip .
These are modern generalized geographic layers, not historical borders or live satellite imagery.

## Nightlamp adaptation (2.8.2)
The verse reference index (reference-places.json) derives from OpenBible.info Bible
Geocoding Data, CC BY 4.0, pinned at commit 7eb18a5ee62f27b9b93bd6689ea272d76dd23b8f.
Original source: https://github.com/openbibleinfo/Bible-Geocoding-Data
Licence: https://creativecommons.org/licenses/by/4.0/.
Source-specific IDs, verse associations, types and proposed representative coordinates
are retained and reformatted. Source labels are normalized for display; duplicate
coordinates collapsed, proposals sorted by source scores, and Atlas identity joins
retained separately. No image or geometry assets were copied from OpenBible.
The source uses ESV-based reference numbering; some translations differ.

## Nightlamp adaptation (2.8.3)
- Mapzen Terrain Tiles, https://registry.opendata.aws/terrain-tiles/ (accessed 2026-12-19), https://github.com/tilezen/joerd/blob/master/docs/attribution.md. SRTM and GMTED2010 elevation data courtesy of the U.S. Geological Survey; ETOPO1 terrain data courtesy of the U.S. National Oceanic and Atmospheric Administration. Terrain tiles sampled at zooms 8, 10 and 12, transformed from Web Mercator to regular longitude/latitude, hillshaded, tinted and encoded to WebP by Nightlamp. Actual native detail depends on the underlying elevation data. No ancient coastline is implied.
- Natural Earth 10m physical vectors (land, lakes, rivers and lake centerlines), v5.1.2: https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson — public domain. Cropped to the bundled regional map, coordinates rounded. Modern water varies over time and is generalized.
- **12 Tribes of Israel Map.svg**, Richardprins (derived from work by Kordas, יוסי, Janz), https://commons.wikimedia.org/wiki/File:12_Tribes_of_Israel_Map.svg — CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/. Original retained as territories-source.svg; derived paths sampled, aligned with 15 geographic control sites using an affine fit (approximately 1.7 km landmark RMS), new labels and Scripture references supplied. Allotments are schematic, not surveyed boundaries or established historical control; the numbers apply to fit landmarks only and not to the uncertainty of boundaries. **territories-joshua.json and territories-source.svg are both supplied under CC BY-SA 3.0**, independently of the app's code license and other data licenses. See TERRITORIES-LICENSE.md.
