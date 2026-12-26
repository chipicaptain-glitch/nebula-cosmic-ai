# Nakhon Pathom, a walkable 3D town

A web page with the town around Phra Pathom Chedi as it is now: 30,540 buildings, 9,117 stretches of road, railway tracks, canals and shop names from the December 2026 map, plus a hand-modelled stupa, Sanam Chan Palace, the railway station and Phra Prathon.
Works on a phone. Drag to turn, pinch to zoom, slide the time from morning to night, switch on the festival lights.

    cd web && python3 -m http.server 8000      # then open http://localhost:8000

three.js 0.180.0 comes from jsDelivr, fonts from Google Fonts. There is no build step.

| File | What it makes |
|---|---|
| `web/js/temple.js`, `kit.js` | the stupa, gallery, vihans, bell towers; shared mesh and shader helpers |
| `web/js/city.js` | ground, buildings with facades by use, trees, water |
| `web/js/town.js` | road markings, tracks, shop signs, wires, lamps, fuel stations, station, tents, traffic |
| `web/js/places.js`, `sky.js`, `main.js` | palace and other landmarks, sun and sky, page and camera |
| `tools/build_data.py` | turns the raw downloads into `web/data/` |

`NPT_RAW=/path/to/raw PYTHONHASHSEED=1 python3 tools/build_data.py buildings trees roads extras ground:far ground:city ground:temple ground:palace`
The raw downloads are not included.

## What is measured and what is not

- **From the map:** building outlines, roads, bridges, tracks, platforms, water, highway footbridges, traffic lights, car parks, fuel stations, shop names and positions.
- **From satellites:** ground and large-roof colours and the white tents (6 December 2026), building heights (2023), tree positions and heights.
- **Worked out:** the use of most buildings, which wall a sign hangs on, road widths by class, bridge heights.
- **Invented:** facade patterns, wall colours, rooftop clutter, poles and wires, lamp posts, parked cars, traffic, trains, the shape of the shopping centres and of the present station hall.
- **Stupa:** 120.45 m high, proportions measured from photographs, small ornament simplified. The older stupa inside is an impression.

## Sources

| Used for | Source |
|---|---|
| Buildings, roads, water, places | [Overture Maps](https://overturemaps.org) 2026-12-16.0, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), Google Open Buildings (CC BY 4.0), Microsoft ML Buildings (ODbL), Overture Places |
| Building heights | [Google Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/), 2023 (CC BY 4.0) |
| Trees | [Meta/WRI Canopy Height](https://registry.opendata.aws/dataforgood-fb-forests/) (CC BY 4.0) |
| Ground colour | contains modified Copernicus Sentinel data 2026 (Sentinel-2, 6 December 2026) |
| History and dimensions | Thai Wikipedia, [Dhammathai](https://www.dhammathai.org/watthai/dbview.php?No=13), [Silpa Wattanatham](https://www.silpa-mag.com/?p=144387), [Thairath](https://www.thairath.co.th/money/business_marketing/trends/2767277) |
| Shapes (photographs, not included) | Wikimedia Commons users Preecha.MJ, กสิณธร ราชโอรส, Disthan, Supanut Arunoprayote, Z3144228 |

`web/data/buildings.json`, `roads.json` and `town.json` are derived from OpenStreetMap and stay under the ODbL.
