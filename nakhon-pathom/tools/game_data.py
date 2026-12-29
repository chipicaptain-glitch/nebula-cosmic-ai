#!/usr/bin/env python3
"""Places for the game, from the December 2026 map: NPT_RAW=<folder with the parquet files> python3 game_data.py -> web/data/play.json

spots  [name, kind, x, y, road x, road y, heading, [door x, door y, highest floor, 1 = an open porch]]   names and positions as mapped; the road point is the
       nearest street; the door only where the player can walk in (measured on our own models)
gates  [x, y, heading, name]                         a school gate where the mapped grounds come closest to a street
flags  [x, y]                                        the emptiest point of the school grounds (position is ours, not mapped)
courts [kind, x, y, turn, length, width]             sports grounds, tightest rectangle round each mapped outline
zones  [look, x, y, dx, dy, ...]                     mapped grounds in decimetres; the look is an index into LOOK in web/js/city.js
Metres from the stupa, x east, y north, headings in degrees."""
import json, math, os, sys
import numpy as np, pandas as pd, shapely
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_data as bd
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web/data"); RAW = os.environ.get("NPT_RAW", "data")
SPOTS = """temple|องค์พระปฐมเจดีย์|0,-150
museum|พิพิธภัณฑสถานแห่งชาติ พระปฐมเจดีย์|96,-134|97.5,-146,2.5
palace|พระราชวังสนามจันทร์|-1531,-5
station|สถานีรถไฟนครปฐม|-150,512
station|สถานีพระราชวังสนามจันทร์|-2027,464
school|โรงเรียนพระปฐมวิทยาลัย|1637,62
school|โรงเรียนราชินีบูรณะ|314,-264
school|โรงเรียนวัดพระปฐมเจดีย์|-82,-281
school|โรงเรียนบำรุงวิทยา|700,502
school|โรงเรียนวัดห้วยจรเข้วิทยาคม|1345,378
school|โรงเรียนเทศบาล 1 วัดพระงาม|-529,393
school|โรงเรียนเทศบาล 2 วัดเสนหา|-1446,582
school|โรงเรียนเทศบาล 3 สระกระเทียม|-517,-454
school|โรงเรียนเทศบาล 4|1624,720
school|โรงเรียนเทศบาล 5|-44,-1892
school|โรงเรียนวัดไผ่ล้อม|846,-268
school|โรงเรียนอนุบาลนครปฐม|1051,109|1055.5,59.8,2.5|1055.5,59.8
park|รูปปั้นครูดูแปง|1053,82.7|1053.8,73.5,2,1|1055.5,59.8
school|โรงเรียนอนุบาลจิตรมณี|-790,226
school|โรงเรียนสาธิต ม.ศิลปากร|-1720,-420
school|โรงเรียนวัดพระประโทณเจดีย์|4131,-519
school|โรงเรียนวัดเกาะวังไทร|2182,-2129
school|โรงเรียนเอกจิตตรานุสรณ์|-2312,-1694
college|วิทยาลัยอาชีวศึกษานครปฐม|1038,2
college|มหาวิทยาลัยศิลปากร|-2173,-76
arts|ศูนย์ศิลปวัฒนธรรมเฉลิมพระเกียรติ|-1560,-310
arts|อาคารศิลป์ พีระศรี ๓|-2482,278
hospital|โรงพยาบาลนครปฐม|1650,-42
hospital|โรงพยาบาลกรุงเทพคริสเตียน|585,508
hospital|โรงพยาบาลกรุงเทพ สนามจันทร์|-2357,-1470
hospital|โรงพยาบาลเทพากร|360,78
bridge|สะพานเจริญศรัทธา|-52,362
wat|วัดพระงาม|-554,428
wat|วัดไผ่ล้อม|880,-120
wat|วัดพระเมรุ|749,-935
wat|พระประโทณเจดีย์|3978,-517
church|วัดพระคริสตกษัตริย์|-665,93
market|ตลาดนครปฐม|23,319
market|ตลาดปฐมมงคล|656,-402
mall|เซ็นทรัล นครปฐม|-1273,-1555
mall|โลตัส นครปฐม|-841,-1209
park|สวนสาธารณะประปานคร|-402,1257
park|สวนสระบัว|416,403
zoo|สวนสัตว์เทศบาลนครนครปฐม|-1127,12
sport|สนามกีฬาเทศบาลนครนครปฐม|-511,-2268
sport|สนามฟุตบอล JD Arena|1270,696
office|ศาลจังหวัดนครปฐม|787,22
office|สถานีตำรวจภูธรเมืองนครปฐม|61,-247
office|สถานีดับเพลิงเทศบาลนครนครปฐม|556,22
wat|พระร่วงโรจนฤทธิ์|-10.9,65.1|-14.2,84.8,8,1|-19.3,121.3
wat|วิหารพระนอน องค์พระปฐมเจดีย์|-61.1,-10.2|-75.9,-12.7,8|-121.9,-20.8
wat|วิหารทิศตะวันออก องค์พระปฐมเจดีย์|61.1,10.2|75.9,12.7,8|123.3,20.3
wat|วิหารทิศใต้ องค์พระปฐมเจดีย์|10.2,-61.1|12.7,-75.9,8|17.6,-111.9
wat|พระอุโบสถ องค์พระปฐมเจดีย์|101.1,-2.4|99.7,5.3,8|123.3,20.3
wat|ศาลเจ้าพ่อปราสาททอง|94,57.2|91.3,68.9,2.5|123.3,20.3
wat|ถ้ำองค์พระปฐมเจดีย์|86.5,80|92,89.5,2.5|123.3,20.3
market|ตลาดโต้รุ่งพระปฐมเจดีย์|-185,-21
market|สนามพระเครื่ององค์พระปฐมเจดีย์|199,-128""".split("\n")

def metres(col): g = shapely.from_wkb(col); return shapely.transform(g, lambda c: np.c_[(c[:, 0] - bd.LON) * bd.KX, (c[:, 1] - bd.LAT) * bd.KY])
lu = pd.read_parquet(f"{RAW}/land_use.parquet", columns=["geometry", "names", "class"]); lu["g"] = metres(lu.geometry); lu["n"] = [(k or {}).get("primary") for k in lu.names]
bl = metres(pd.read_parquet(f"{RAW}/building.parquet", columns=["geometry"]).geometry); tree = shapely.STRtree(bl)
rows = json.load(open(f"{OUT}/roads.json"))["roads"]; W = [4.2, 5.5, 6, 8, 10, 11, 11]; segs, info = [], []
for r in rows:
    if r[2] & 4: continue
    a = np.array(r[3:], float).reshape(-1, 2).cumsum(0) / 10
    for p, q in zip(a[:-1], a[1:]): segs.append(shapely.LineString([p, q])); info.append((r[0], W[r[0]]))
rt = shapely.STRtree(segs)
def road(p, cls=1, far=400):
    best = None
    for i in rt.query(p.buffer(far)):
        if info[i][0] < cls: continue
        d = segs[i].distance(p)
        if best is None or d < best[0]: best = (d, i)
    if best is None: return road(p, 0, far * 2)
    s = segs[best[1]]; q = s.interpolate(s.project(p)); (x0, y0), (x1, y1) = s.coords; return q.x, q.y, math.degrees(math.atan2(y1 - y0, x1 - x0)), info[best[1]][1]

def gate_cost(t):
    (rx, ry, _, w), q = t; d = math.hypot(q.x - rx, q.y - ry) or 1; ux, uy = (q.x - rx) / d, (q.y - ry) / d; k = max(d + 1, w / 2 + 3.2); room = min(bl[tree.nearest(p)].distance(p) for p in (shapely.Point(rx + ux * (k + o), ry + uy * (k + o)) for o in (0, 5, 10, 15)))
    return d + 6 * max(0, 5.5 - room)
spots, gates, flags = [], [], []
for l in SPOTS:
    kind, name, xy, door, by = (l.split("|") + ["", ""])[:5]; x, y = map(float, xy.split(",")); p = shapely.Point(x, y); rx, ry, h, w = road(shapely.Point(*map(float, by.split(","))) if by else p); area = None
    if kind in ("school", "college"):
        c = lu[lu["class"].isin(["school", "college", "university"]) & np.array([g.distance(p) < 12 for g in lu.g])]; area = min(c.g, key=lambda g: g.area) if len(c) else None
    if area is not None:
        e = [(road(q), q) for q in (area.exterior.interpolate(t) for t in np.arange(0, area.exterior.length, 6))]; (rx, ry, h, w), q = min(e, key=gate_cost)
        d = math.hypot(q.x - rx, q.y - ry) or 1; ux, uy = (q.x - rx) / d, (q.y - ry) / d; k = max(d + 1, w / 2 + 3.2); gx, gy = rx + ux * k, ry + uy * k
        if not area.contains(shapely.Point(rx + ux * (k + 6), ry + uy * (k + 6))): c = area.representative_point(); d = math.hypot(c.x - rx, c.y - ry); ux, uy = (c.x - rx) / d, (c.y - ry) / d; gx, gy = rx + ux * (w / 2 + 3.2), ry + uy * (w / 2 + 3.2)
        rng = np.random.default_rng(1); b = area.bounds; c = [shapely.Point(*t) for t in rng.uniform(b[:2], b[2:], (500, 2))]; c = [t for t in c if area.contains(t)]; f = max(c, key=lambda t: min(bl[tree.nearest(t)].distance(t), 14) + min(area.exterior.distance(t), 10) - .05 * t.distance(shapely.Point(gx, gy))); flags.append([round(f.x, 1), round(f.y, 1)])
    elif kind in ("school", "college"):
        d = math.hypot(x - rx, y - ry) or 1; ux, uy = (x - rx) / d, (y - ry) / d; gx, gy = rx + ux * (w / 2 + 3.2), ry + uy * (w / 2 + 3.2)
    if by: rx, ry, h, w = road(shapely.Point(*map(float, by.split(","))))
    if kind in ("school", "college"): gates.append([round(gx, 1), round(gy, 1), round(math.degrees(math.atan2(-uy, -ux))), name])
    spots.append([name, kind, round(x), round(y), round(rx, 1), round(ry, 1), round(h), *([[float(v) for v in door.split(",")]] if door else [])])

courts = []; pq = pd.read_parquet(f"{RAW}/land_use.parquet"); tags = [dict(t).get("sport") if t is not None else None for t in pq.source_tags] if "source_tags" in pq else [None] * len(pq)
for i in np.where(lu["class"] == "pitch")[0]:
    g = lu.g.iloc[i]; c = g.centroid
    if not (bd.RECT[0] < c.x < bd.RECT[2] and bd.RECT[1] < c.y < bd.RECT[3]): continue
    m = np.array(shapely.minimum_rotated_rectangle(g).exterior.coords); e = np.diff(m[:3], axis=0); l = np.hypot(*e.T); k = int(l[1] > l[0]); a = math.degrees(math.atan2(e[k][1], e[k][0])); L, B = l[k], l[1 - k]; s = tags[i] or ("soccer" if L > 60 else None)
    if s: courts.append([s, round(c.x, 1), round(c.y, 1), round(a, 1), round(L, 1), round(B, 1)])
LOOK = [("ราชินีบูรณะ", 0), ("โรงเรียนวัดพระปฐมเจดีย์", 1), ("พระปฐมวิทยาลัย", 2), ("อาชีวศึกษานครปฐม", 3), ("มหาวิทยาลัยศิลปากร", 4), ("สาธิต", 4), ("โรงพยาบาลนครปฐม", 5), ("คริสเตียน", 6)]; zones = []
def zone(k, g): g = max(g.geoms, key=lambda q: q.area) if g.geom_type == "MultiPolygon" else g; c = np.round(np.array(shapely.simplify(g, 1.5).exterior.coords)[:-1] * 10).astype(int); zones.append([int(k), *map(int, c[0]), *map(int, np.diff(c, axis=0).ravel())])
for i in np.where(lu["class"].isin(["school", "college", "university", "hospital"]))[0]:
    n, g = lu.n.iloc[i], lu.g.iloc[i]; n = n if isinstance(n, str) else ""; c = g.centroid
    if g.area < 1500 or not (bd.RECT[0] < c.x < bd.RECT[2] and bd.RECT[1] < c.y < bd.RECT[3]): continue
    zone(next((k for t, k in LOOK if t in n), 8 + i % 3), g)
zone(6, shapely.box(515, 455, 672, 530)); zone(7, shapely.box(740, -30, 845, 26)); zones.sort(key=lambda z: z[0] > 7)            # the Christian hospital and the court have no mapped grounds
json.dump(dict(spots=spots, gates=gates, flags=flags, courts=courts, zones=zones), open(f"{OUT}/play.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(spots), "spots", len(gates), "gates", len(flags), "flags", len(courts), "courts", os.path.getsize(f"{OUT}/play.json"), "bytes"); print(*gates[:6], sep="\n"); print(*courts, sep="\n")
