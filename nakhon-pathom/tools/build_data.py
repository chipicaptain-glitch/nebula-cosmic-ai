"""Turn open map + satellite data into the small files the web page loads.

Raw inputs live in $NPT_RAW (see README for where each one comes from):
  building/segment/water/land_use/place.parquet  Overture Maps (OSM, Google, Microsoft)
  sat.npy     Sentinel-2 L2A, 10 m      chm2.npz  Meta/WRI canopy height, ~1.2 m
  h0..h3.npy  Google Open Buildings 2.5D Temporal, building height, 0.5 m grid

Everything is in metres around the stupa: x = east, y = north.
usage: build_data.py [buildings|trees|roads|extras|clear|ground:<name>] ...
"""
import json, os, re, sys
import cv2
import numpy as np
import pyarrow.parquet as pq
import shapely
import shapely.ops
from rasterio.warp import transform

RAW, OUT = os.environ["NPT_RAW"], os.path.join(os.path.dirname(__file__), "..", "web", "data")
LON, LAT = 100.0602 - 9.6 / 108130, 13.8197 - 6.4 / 110600      # centre of the stupa's circular terrace
KX, KY = 111320 * np.cos(np.radians(LAT)), 110600
RECT = (-2650, -2400, 4250, 2300)
rng = np.random.default_rng(7)

to_m = lambda p: np.c_[(p[:, 0] - LON) * KX, (p[:, 1] - LAT) * KY]
to_ll = lambda x, y: (np.asarray(x) / KX + LON, np.asarray(y) / KY + LAT)


def load(t):
    T = pq.read_table(f"{RAW}/{t}.parquet")
    g = shapely.make_valid(shapely.from_wkb(T["geometry"].to_pylist()))
    g = shapely.transform(g, to_m)
    b = shapely.bounds(g)
    k = (b[:, 0] < RECT[2] + 300) & (b[:, 2] > RECT[0] - 300) & (b[:, 1] < RECT[3] + 300) & (b[:, 3] > RECT[1] - 300)
    return g[k], T.filter(k).to_pylist()


class Sat:
    """Sentinel-2 colours by position."""
    def __init__(s):
        a = np.load(f"{RAW}/sat.npy").astype(np.float32)
        s.a, s.x0, s.y0 = a, 605894.78, 1533637.70

    def px(s, x, y):
        lo, la = to_ll(np.ravel(x), np.ravel(y))
        X, Y = transform("EPSG:4326", "EPSG:32647", lo, la)
        return (np.array(X) - s.x0) / 10 - .5, (s.y0 - np.array(Y)) / 10 - .5

    def at(s, x, y, interp=cv2.INTER_CUBIC, src=None):
        u, v = s.px(x, y)
        sh = np.shape(x) if np.ndim(x) == 2 else (-1, 1)
        return cv2.remap(s.a if src is None else src, u.reshape(sh).astype(np.float32), v.reshape(sh).astype(np.float32), interp, borderMode=cv2.BORDER_REFLECT)


def tone(a, gain=3.6, g=.62):
    return np.clip(np.clip(a[..., :3] / 10000 * gain, 0, None) ** g, 0, 1)


def heights(polys):
    """Building height from the 0.5 m raster: mean of the upper half inside each footprint."""
    H = np.concatenate([np.load(f"{RAW}/h{k}.npy") for k in range(4)], 1)
    t = np.load(f"{RAW}/h0t.npy")
    out = np.zeros(len(polys), np.float32)
    for i, p in enumerate(polys):
        c = shapely.get_coordinates(p.exterior)
        lo, la = to_ll(c[:, 0], c[:, 1])
        X, Y = transform("EPSG:4326", "EPSG:32647", lo, la)
        u, v = (np.array(X) - t[2]) / .5, (t[5] - np.array(Y)) / .5
        x0, y0, x1, y1 = int(u.min()), int(v.min()), int(u.max()) + 2, int(v.max()) + 2
        if x0 < 0 or y0 < 0 or x1 > H.shape[1] or y1 > H.shape[0]: continue
        w = H[y0:y1, x0:x1].astype(np.float32)
        m = np.zeros(w.shape, np.uint8)
        cv2.fillPoly(m, [np.round(np.c_[u - x0, v - y0]).astype(int)], 1)
        q = np.sort(w[m > 0])
        if len(q): out[i] = q[len(q) // 2:].mean()
    return out


ROOF = dict(terra=["b5533a", "a8482f", "c0694a", "9c4a38", "b76a4f"], blue=["3f6fa8", "5585b5", "39608f"], green=["4f7a5c", "6b8f6e"],
            grey=["b9bcbb", "a4a8a8", "c9cac6", "8f9596", "d4d3cc"], rust=["9a7259", "8a6a58", "ab8468"], white=["e2e0d8", "d8d8d2", "ebe8df"])


def roof_colour(c, ndvi, area, use):
    """Roof colour from the satellite. Large roofs keep the colour actually seen; small ones get the nearest common roof material."""
    r, g, b = c / max(c.mean(), 1e-6)
    v = c.mean()
    if area > 420 and ndvi < .3:
        t = np.clip(np.clip(c * 4.2, 0, None) ** .55, 0, 1); t = np.clip(t.mean() + (t - t.mean()) * 1.5, .3, .93)
        return "%02x%02x%02x" % tuple((t * 255).astype(int))
    if b > 1.06 and b > r and ndvi < .3: fam = "blue"
    elif r > 1.27 and r > g * 1.13 and ndvi < .3 and v > .07: fam = "terra"
    elif use == 2: fam = rng.choice(["grey", "white", "rust"], p=[.55, .35, .10])
    elif ndvi > .3: fam = rng.choice(["grey", "white", "terra", "rust", "green", "blue"], p=[.42, .24, .12, .10, .06, .06])
    elif r > 1.2: fam = rng.choice(["rust", "terra", "grey"], p=[.4, .3, .3])
    elif v > .15: fam = "white"
    else: fam = "grey"
    return str(rng.choice(ROOF[fam]))


# Buildings the page models by hand, so the plain footprints are left out.
HAND = {"องค์พระปฐมเจดีย์", "พระตำหนักชาลีมงคลอาสน์", "พระตำหนักนารีราชรัตบัลลังก์", "พระประโทณเจดีย์", "สถานีรถไฟนครปฐมเดิม", "เทวาลัยคเณศร์"}


def footprints():
    G, R = load("building")
    P, rows = [], []
    for g, r in zip(G, R):
        for p in shapely.get_parts(g):
            if p.geom_type != "Polygon" or p.area < 22: continue
            c = p.centroid
            if not (RECT[0] < c.x < RECT[2] and RECT[1] < c.y < RECT[3]): continue
            n = (r["names"] or {}).get("primary")
            d = np.hypot(c.x, c.y)
            if n in HAND or d < 90 or p.area > 24000 and d < 200: continue
            if np.hypot(c.x - 3978, c.y + 517) < 45: continue            # Phra Prathon stupa and its terrace
            if np.hypot(c.x + 1524, c.y + 120) < 12: continue            # the covered bridge of Sanam Chan Palace
            P.append(shapely.simplify(p, .5)); rows.append((r, n, d))
    P = np.array(P)
    H = heights(P)
    # use of every building, read from the map: 0 house, 1 temple, 2 shophouse, 3 block, 4 shed, 5 mall, 6 open roof
    g, r = load("segment"); big = [q for q, t in zip(g, r) if t["class"] in ("trunk", "primary", "secondary", "tertiary")]; T = shapely.STRtree(big)
    road = shapely.distance(P, np.array(big)[T.nearest(P)])
    pg, pr = load("place"); ok = [i for i, t in enumerate(pr) if t["confidence"] > .45]; S_ = shapely.STRtree(pg[ok]); near = np.bincount(S_.query(P, predicate="dwithin", distance=9)[0], minlength=len(P))
    rows3 = shapely.STRtree(P); tight = np.bincount(rows3.query(P, predicate="dwithin", distance=.8)[0], minlength=len(P)) - 1      # neighbours that share a wall
    a = np.radians(8.6); out = []                                         # the temple square is turned 8.6 degrees
    for i, (p, h, (t, n, d)) in enumerate(zip(P, H, rows)):
        x, y, c, A = p.centroid.x, p.centroid.y, t.get("class"), p.area
        u, v = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
        inside = abs(u) < 119 and abs(v) < 112
        real = t.get("height") or (t.get("num_floors") or 0) * 3.3
        h = float(real) if real and real > 3 else float(max(h, 3.2) + rng.random() * .5)
        if (inside and A > 90) or c == "temple": use = 1
        elif c == "roof": use, h = 6, float(np.clip(h, 5.5, 9))
        elif n and ("เซ็นทรัล" in n or "Lotus" in n) or c == "retail" and A > 2500: use, h = 5, max(h, 22. if n and "เซ็นทรัล" in n else 10.)
        elif h > 14.5 or c in ("hospital", "university", "college", "school", "apartments", "dormitory", "commercial") and h > 6.5: use = 3
        elif A > 750 and c != "terrace" and h < 11 or c in ("industrial", "warehouse"): use = 4
        elif c == "terrace" or h > 4.7 and (road[i] < 18 or near[i] > 0 or tight[i] >= 2) or tight[i] >= 3 and np.hypot(x, y) < 1100: use = 2
        else: use = 0
        if use == 2: h = max(h, 6.9); h = 3.9 + round((h - 3.9) / 3.3) * 3.3 + .7      # whole storeys and a parapet
        elif h < 4.2 and A < 260: h += rng.random() * 1.4
        out.append([p, h, use, n, d, near[i], road[i]])
    return out


def buildings():
    F = footprints(); S = Sat(); C = shapely.centroid(np.array([f[0] for f in F])); col = S.at(shapely.get_x(C), shapely.get_y(C), cv2.INTER_LINEAR)[:, 0]
    out, st = [], {}
    for (p, h, use, n, d, *_), c in zip(F, col):
        x, y = p.centroid.x, p.centroid.y
        q = shapely.get_coordinates(p.exterior)[:-1]
        if not shapely.is_ccw(p.exterior): q = q[::-1]
        quad = len(q) == 4 and p.area / max(shapely.oriented_envelope(p).area, 1) > .93
        roof = 0 if not quad or use in (2, 3, 5) else 4 if use == 1 else 3 if use in (4, 6) or p.area > 420 else int(rng.choice([1, 2], p=[.7, .3]))
        ndvi = float((c[3] - c[0]) / max(c[3] + c[0], 1))
        z = np.round(q * 10).astype(int)
        rec = [use, int(round(h * 10)), roof, roof_colour(c[:3] / 10000, ndvi, p.area, use), *z[0].tolist(), *np.diff(z, axis=0).ravel().tolist()]
        out.append((int((x - RECT[0]) // 460) * 100 + int((y - RECT[1]) // 460), rec)); st[use] = st.get(use, 0) + 1
    out.sort(key=lambda t: t[0])
    with open(f"{OUT}/buildings.json", "w") as f:
        f.write("[\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for _, r in out) + "\n]\n")
    fam = [r[3] for _, r in out]; print("buildings", len(out), "use", dict(sorted(st.items())), "terra", sum(v in ROOF["terra"] for v in fam), "height p50/p95/max", np.percentile([r[1] / 10 for _, r in out], [50, 95, 100]))


WIDTH = dict(motorway=11, trunk=11, primary=11, secondary=10, tertiary=8, residential=5.5, unclassified=6, service=4.2, unknown=4.5, track=3, footway=2.4, path=2, steps=3, pedestrian=5)


CLS = ["service", "residential", "unclassified", "tertiary", "secondary", "primary", "trunk"]      # drawing order, small roads first


def oneway(r):
    A = r["access_restrictions"] or []; no = lambda h: any(a.get("access_type") == "denied" and (a.get("when") or {}).get("heading") == h for a in A)
    return 1 if no("backward") else -1 if no("forward") else 0


def roads():
    """Every drivable road with its class, direction and height; all railway tracks."""
    G, R = load("segment"); wat = shapely.STRtree(np.array(water_shapes())); up, keep, rail = [], [], []
    ends = {}; key = lambda c: (round(c[0]), round(c[1]))
    use = [(g, r) for g, r in zip(G, R) if g.geom_type == "LineString" and r["class"] in CLS and g.length > 6]
    for g, r in use:
        c = shapely.get_coordinates(g)
        for v in range(len(c)): ends[key(c[v])] = ends.get(key(c[v]), 0) + (1 if v in (0, len(c) - 1) else 2)
        for l in r["level_rules"] or []:
            if l["value"] > 0:
                f, t = l["between"] or (0, 1); b = shapely.ops.substring(g, f, t, normalized=True); over = len(wat.query(b, predicate="intersects")) > 0
                if b.length > 3: up.append((b, r["class"], 1.3 if over and b.length < 90 else 6.0))
    print("bridges", len(up), "of which over roads or rails", sum(u[2] > 2 for u in up))
    U = shapely.STRtree(np.array([u[0] for u in up]))
    for g, r in use:
        g = shapely.simplify(g, .3); hit = [up[k] for k in U.query(g, predicate="dwithin", distance=150) if up[k][1] == r["class"]]; z = None
        if hit:
            f = shapely.segmentize(g, 9.); c = shapely.get_coordinates(f); pt = shapely.points(c); d = np.gradient(c, axis=0); d /= np.hypot(*d.T)[:, None] + 1e-9; z = np.zeros(len(c))
            for b, _, H in hit:
                q = shapely.get_coordinates(b); e = (q[-1] - q[0]) / (np.hypot(*(q[-1] - q[0])) + 1e-9); off = np.abs((c - q[0]) @ np.array([-e[1], e[0]])); t = np.clip(1 - shapely.distance(pt, b) / (24 if H < 2 else 125), 0, 1)
                z = np.maximum(z, H * t * t * (3 - 2 * t) * (np.abs(d @ e) > .8) * (off < (4 if H < 2 else 9)))
            if z.max() < .08: z = None
        c = shapely.get_coordinates(g if z is None else f); q = np.round(c * 10).astype(int); dq = np.diff(q, axis=0)
        if z is not None: k = np.round(z * 10).astype(int); body = [*q[0].tolist(), int(k[0]), *np.c_[dq, k[1:]].ravel().tolist()]
        else: body = [*q[0].tolist(), *dq.ravel().tolist()]
        j = (1 if ends[key(c[0])] > 2 or ends[key(c[0])] == 1 else 0) + (2 if ends.get(key(c[-1]), 1) > 2 or ends.get(key(c[-1]), 1) == 1 else 0)
        keep.append([CLS.index(r["class"]), oneway(r), j + (4 if z is not None else 0), *body])
    keep.sort(key=lambda k: k[0]); box = shapely.box(RECT[0] - 250, RECT[1], RECT[2] + 250, RECT[3])
    for g, r in zip(G, R):
        if r["subtype"] == "rail" and g.intersects(box): q = np.round(shapely.get_coordinates(shapely.simplify(shapely.get_parts(shapely.intersection(g, box))[0], .15)) * 10).astype(int); rail.append([*q[0].tolist(), *np.diff(q, axis=0).ravel().tolist()])
    with open(f"{OUT}/roads.json", "w") as f: f.write('{"roads":[\n' + ",\n".join(json.dumps(k, separators=(",", ":")) for k in keep) + '\n],"tracks":' + json.dumps(rail, separators=(",", ":")) + "}\n")
    print("roads", len(keep), [sum(k[0] == c for k in keep) for c in range(7)], "raised", sum(k[2] > 3 for k in keep), "tracks", len(rail), os.path.getsize(f"{OUT}/roads.json") // 1024, "KB")


BRAND = [("7-?eleven|เซเว่น", 1), ("amazon|อเมซอน", 2), ("KFC|เคเอฟซี|เอ็มเค|^MK", 3), ("กสิกร|kbank", 4), ("ไทยพาณิชย์|SCB", 5), ("กรุงไทย|krung ?thai", 6), ("ธนาคารกรุงเทพ|bangkok bank|ทหารไทย|ttb|ธนชาต", 7), ("กรุงศรี|krungsri|เงินติดล้อ|สมหวัง", 8), ("ออมสิน|gsb|สวย|beauty|salon|nail|เสริมสวย", 9),
         ("lotus|โลตัส", 10), ("big ?c|บิ๊กซี", 11), ("ปตท|ptt", 7), ("shell", 8), ("บางจาก|bangchak", 4), ("true|ทรู|เจ็ดยอด", 3), ("ais|เอไอเอส|starbucks|สตาร์บัคส์", 4), ("honda|ฮอนด้า|toyota|โตโยต้า|isuzu|อีซูซุ", 3), ("ยา|pharma|คลินิก|clinic|ทันต|dental", 12), ("ทอง|gold", 13), ("กาแฟ|coffee|cafe|คาเฟ่|ชา", 14)]


def clean(n):
    n = re.sub(r"[\U00010000-\U0010ffff\u2600-\u27bf\ufe0f]", "", re.split(r"\s[-–|:]\s|\(|,|/|\bby\b|สาขา", n)[0]).strip(" -.:|~*")
    if len(n) > 44: n = n[:44].rsplit(" ", 1)[0]          # signs shrink their letters to fit; Thai has no spaces to cut at, so only the longest names lose their end
    return n if len(n) > 1 else None


def extras():
    """Street furniture and shop signs, placed from the map."""
    F = footprints(); P = np.array([f[0] for f in F]); T = shapely.STRtree(P); G, R = load("segment"); E = {}
    dr = [(g, r) for g, r in zip(G, R) if g.geom_type == "LineString" and r["class"] in CLS]; L = np.array([g for g, _ in dr]); LT = shapely.STRtree(L)
    # --- shop signs: each business on the wall that faces its street
    pg, pr = load("place"); order = sorted((i for i, r in enumerate(pr) if r["confidence"] > .5 and RECT[0] < pg[i].x < RECT[2] and RECT[1] < pg[i].y < RECT[3]), key=lambda i: -pr[i]["confidence"] + (0 if np.hypot(pg[i].x, pg[i].y) < 900 else 1)); cnt = {}
    for i in order: k = (round(pg[i].x), round(pg[i].y)); cnt[k] = cnt.get(k, 0) + 1
    slot, seen, signs = {}, set(), []
    for i in order:
        g, r = pg[i], pr[i]; n = clean((r["names"] or {}).get("primary") or "")
        if not n or cnt[(round(g.x), round(g.y))] > 5 or r["basic_category"] in ("historic_site", "park", "campus_building", "government_office", "farm") or re.search("Cambodia|สาขาเชียง|บางกะปิ|จันทบุรี|ศาลายา|ราชบุรี", r["names"]["primary"]): continue
        q = T.query_nearest(g, max_distance=22)
        if not len(q) or (n, int(q[0])) in seen: continue
        b = int(q[0]); p, h, use = F[b][:3]
        if use in (1, 5, 6): continue
        seen.add((n, b)); c = shapely.get_coordinates(p.exterior); c = c if shapely.is_ccw(p.exterior) else c[::-1]; best = None
        for e in range(len(c) - 1):
            d = c[e + 1] - c[e]; l = np.hypot(*d)
            if l < 3: continue
            d /= l; nr = np.array([d[1], -d[0]]); m = (c[e] + c[e + 1]) / 2 + nr * .5; w = L[LT.nearest(shapely.Point(m))]; near = shapely.get_coordinates(shapely.shortest_line(shapely.Point(m), w))[1] - m; ds = np.hypot(*near); fc = near @ nr / max(ds, .1)
            s_ = ds + (60 if fc < .5 else 0) + .25 * shapely.Point(m).distance(g)
            if best is None or s_ < best[0]: best = (s_, e, d, nr, l)
        if best is None or best[0] > 45: continue
        _, e, d, nr, l = best; w = min(l - .3, 3.7 if use == 2 else 4.6); k = int(np.clip(((np.array([g.x, g.y]) - c[e]) @ d) // 4, 0, max(l // 4 - 1, 0)))
        for tier in range(3):
            z = (2.95, 6.7, 10.)[tier]
            free = [j for j in sorted(range(int(max(l // 4, 1))), key=lambda j: abs(j - k)) if (b, e, j, tier) not in slot]
            if free and z + 1 < h: break
        else: continue
        if not free or z + .8 > max(h, 3.8): continue
        slot[(b, e, free[0], tier)] = 1; o = c[e] + d * (min(free[0] * 4 + 2, l - w / 2) if l > 4 else l / 2) + nr * .16
        nm = r["names"]["primary"]; col = next((v for t, v in BRAND if re.search(t, nm, re.I)), 20 + int(rng.integers(0, 12)))
        signs.append([int(o[0] * 10), int(o[1] * 10), int(z * 10), int(np.degrees(np.arctan2(nr[1], nr[0]))), int(w * 10), col, n if len(signs) < 1500 or col < 14 else ""])
    for at, t, col in (((-1237, -1587), "เซ็นทรัล นครปฐม", 3), ((-809, -1182), "Lotus's", 10), ((1336, -780), "Big C", 11), ((1590, -643), "HomePro", 7)):
        if not (RECT[0] < at[0] < RECT[2] and RECT[1] < at[1] < RECT[3]): continue
        p, h = F[int(T.nearest(shapely.Point(at)))][:2]; c = shapely.get_coordinates(p.exterior); c = c if shapely.is_ccw(p.exterior) else c[::-1]; big = [g for g, r in dr if r["class"] == "trunk"]; BT = shapely.STRtree(big); best = None
        for a, b in zip(c, c[1:]):
            d = b - a; l = np.hypot(*d); m = (a + b) / 2; v = shapely.get_coordinates(shapely.shortest_line(shapely.Point(m), big[BT.nearest(shapely.Point(m))]))[1] - m; nr = np.array([d[1], -d[0]]) / max(l, .1); s_ = min(l, 60) * (nr @ v / np.hypot(*v))
            if best is None or s_ > best[0]: best = (s_, m, nr, l)
        _, m, nr, l = best; w = min(l * .7, 34 if "เซ็น" in t else 20); H_ = w / 5; m = m + nr * .3; signs.append([int(m[0] * 10), int(m[1] * 10), int((h - H_ - 1) * 10), int(np.degrees(np.arctan2(nr[1], nr[0]))), int(w * 10), col, t, int(H_ * 10)])
    for q in signs:                                                                 # no projecting board on low houses
        if len(q) == 7 and F[int(T.nearest(shapely.Point(q[0] / 10, q[1] / 10)))][1] < 6.8: q.append(-1)
    E["signs"] = signs
    # --- electricity poles along the streets, wires strung between them
    chains = []; temple = shapely.Point(0, 0).buffer(150)
    for g, r in dr:
        c = r["class"]; m = g.centroid
        if c == "service" or g.length < 45 or not (RECT[0] < m.x < RECT[2] and RECT[1] < m.y < RECT[3]) or (c in ("residential", "unclassified") and np.hypot(m.x, m.y) > 1900) or (c == "trunk"): continue
        w = WIDTH[c] / 2 + 1.; side = 1 if hash(r["id"]) % 2 else -1; run = []
        for s_ in np.arange(8, g.length - 4, 37.):
            a, b = shapely.get_coordinates(g.interpolate([s_, min(s_ + 1, g.length)])); d = (b - a) / (np.hypot(*(b - a)) + 1e-9); o = a + np.array([-d[1], d[0]]) * w * side; pt = shapely.Point(o)
            bad = len(T.query(pt, predicate="intersects")) or temple.contains(pt) or L[LT.nearest(pt)].distance(pt) < 2.2
            if bad:
                if len(run) > 1: chains.append(run)
                run = []
            else: run.append(o)
        if len(run) > 1: chains.append(run)
    E["poles"] = [np.r_[np.round(np.array(c)[0] * 10), np.round(np.diff(np.round(np.array(c) * 10), axis=0)).ravel()].astype(int).tolist() for c in chains]
    # --- lamps on the highways, traffic lights, footbridges, stations, fuel stations, parked cars
    E["lamps"] = [[int(q[0] * 10), int(q[1] * 10), int(np.degrees(np.arctan2(*(b - q)[::-1])))] for g, r in dr if r["class"] in ("trunk", "primary") for s_ in np.arange(15, g.length - 1, 34.) for q, b in [shapely.get_coordinates(g.interpolate([s_, s_ + .9]))] if RECT[0] < q[0] < RECT[2] and RECT[1] < q[1] < RECT[3]]
    ig, ir = load("infrastructure"); E["signals"] = [[int(g.x * 10), int(g.y * 10)] for g, r in zip(ig, ir) if r["class"] == "traffic_signals"]
    E["footbridges"] = [np.round(shapely.get_coordinates(g)[[0, -1]] * 10).astype(int).ravel().tolist() for g, r in zip(G, R) if r["class"] == "footway" and any(l["value"] > 0 for l in r["level_rules"] or []) and g.length > 45 and g.length < 90]
    E["platforms"] = [np.round(shapely.get_coordinates(shapely.simplify(g, .4).exterior)[:-1] * 10).astype(int).ravel().tolist() for g, r in zip(ig, ir) if r["class"] == "platform" and g.geom_type == "Polygon"]
    fuel = {}
    for g, r in zip(pg, pr):
        n = r["names"]["primary"] or ""
        if (r["basic_category"] == "gas_station" or re.search("^(ปตท|PTT Station|Shell|Esso|Caltex|ปั๊ม|ปั้ม|บางจาก)", n)) and r["confidence"] > .5 and RECT[0] < g.x < RECT[2] and RECT[1] < g.y < RECT[3] and not any(np.hypot(g.x - a, g.y - b) < 110 for a, b in fuel):
            br = 1 if re.search("shell|เชลล์", n, re.I) else 2 if re.search("บางจาก|bangchak", n, re.I) else 3 if re.search("esso|เอสโซ่|caltex|คาลเท็กซ์", n, re.I) else 4 if re.search("PT ", n) else 0
            w = L[[k for k in LT.query(g.buffer(90)) if dr[k][1]["class"] in ("trunk", "secondary", "primary", "tertiary")]]
            if not len(w): continue
            w = w[np.argmin(shapely.distance(w, g))]; v = shapely.get_coordinates(shapely.shortest_line(g, w)); n_ = v[1] - v[0]; ds = np.hypot(*n_); a = np.arctan2(n_[1], n_[0]) if ds > 1 else 0.; nn = n_ / max(ds, 1); tt = np.array([-nn[1], nn[0]]); spot = None
            for sh, back in sorted(((i, j) for i in (0, 10, -10, 20, -20, 32, -32) for j in (22, 26, 32, 40)), key=lambda k: abs(k[0]) + abs(k[1] - 26)):       # canopy on open ground only
                o = v[1] - nn * back + tt * sh; q = np.array([o + nn * i + tt * j for i, j in ((-7, -13), (7, -13), (7, 13), (-7, 13))]); po = shapely.Polygon(q)
                if not len(T.query(po, predicate="intersects")) and not any(l.distance(po) < dr[k][1].get("_", 3) for k in LT.query(po.buffer(6)) for l in (L[k],)): spot = o; break
            o = spot if spot is not None else v[1] - nn * 26; fuel[(g.x, g.y)] = [int(o[0] * 10), int(o[1] * 10), int(np.degrees(a)), br, int(spot is not None)]
    E["fuel"] = list(fuel.values())
    cars = []; put = lambda o, a: cars.append([int(o[0] * 10), int(o[1] * 10), int(np.degrees(a)) % 360])
    for g, r in zip(ig, ir):
        if r["class"] != "parking" or g.area < 120 or not (RECT[0] < g.centroid.x < RECT[2] and RECT[1] < g.centroid.y < RECT[3]) or np.hypot(g.centroid.x, g.centroid.y) < 95: continue
        c = shapely.get_coordinates(shapely.oriented_envelope(g).exterior); e = c[1] - c[0] if np.hypot(*(c[1] - c[0])) > np.hypot(*(c[2] - c[1])) else c[2] - c[1]; a = np.arctan2(e[1], e[0]); u, v = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]); m = np.array([g.centroid.x, g.centroid.y]); R_ = np.sqrt(g.area) * 2.2; I = g.buffer(-2.2)
        if I.is_empty: continue
        for y in np.arange(-R_, R_, 16.5):
            for x in np.arange(-R_, R_, 2.6):
                for dy, f in ((0, 0), (5.2, np.pi)):
                    o = m + u * x + v * (y + dy)
                    if rng.random() < .58 and I.contains(shapely.Point(o)) and not len(T.query(shapely.Point(o), predicate="dwithin", distance=1.6)): put(o, a + np.pi / 2 + f)
    lot = len(cars)
    for g, r in dr:
        m = g.centroid; c = r["class"]
        if c not in ("primary", "tertiary", "unclassified", "residential") or np.hypot(m.x, m.y) > 1200: continue
        w = WIDTH[c] / 2 - (1.2 if c in ("primary", "tertiary") else .4)
        for s_ in np.arange(14, g.length - 12, 6.2):
            for sd in (-1, 1):
                if rng.random() < (.34 if c in ("primary", "tertiary") else .13):
                    a, b = shapely.get_coordinates(g.interpolate([s_, s_ + 1])); d = (b - a) / (np.hypot(*(b - a)) + 1e-9); o = a + np.array([-d[1], d[0]]) * w * sd
                    if not len(T.query(shapely.Point(o), predicate="dwithin", distance=1.1)): put(o, np.arctan2(d[1], d[0]) + (np.pi if sd > 0 and not oneway(r) else 0))
    E["parked"] = cars
    with open(f"{OUT}/town.json", "w") as f: f.write("{\n" + ",\n".join(f'"{k}":' + json.dumps(v, separators=(",", ":"), ensure_ascii=False) for k, v in E.items()) + "\n}\n")
    print({k: len(v) for k, v in E.items()}, "poles", sum(len(c) for c in chains), "named signs", sum(bool(s_[6]) for s_ in signs), "cars in lots", lot, os.path.getsize(f"{OUT}/town.json") // 1024, "KB")


def raster(polys, x0, y1, s, shape, val=1, grow=0):
    m = np.zeros(shape, np.uint8)
    for g in polys:
        if grow: g = g.buffer(grow)
        for p in shapely.get_parts(g):
            if p.geom_type == "Polygon":
                c = shapely.get_coordinates(p.exterior)
                t = np.zeros(shape, np.uint8) if len(p.interiors) else m               # islands stay dry
                for c, v in [(c, val)] + [(shapely.get_coordinates(q), 0) for q in p.interiors]:
                    cv2.fillPoly(t, [np.round(np.c_[(c[:, 0] - x0) / s, (y1 - c[:, 1]) / s] * 16).astype(int)], v, cv2.LINE_8, 4)
                if t is not m: m |= t
    return m


def water_shapes():
    G, R = load("water")
    W = dict(canal=9, river=16, stream=5, ditch=2.6, drain=2.6)
    out = []
    for g, r in zip(G, R):
        if g.geom_type == "Point": continue
        n = (r["names"] or {}).get("primary") or ""
        out.append(g if "Polygon" in g.geom_type else g.buffer((14 if "เจดีย์บูชา" in n else W.get(r["class"], 5)) / 2, cap_style="flat"))
    return out


def trees():
    z = np.load(f"{RAW}/chm2.npz"); a = z["a"].astype(np.float32); t = z["t"]
    a = cv2.GaussianBlur(a, (0, 0), .8)
    mx = cv2.dilate(a, np.ones((5, 5)))
    ys, xs = np.where((a >= 3.2) & (a >= mx - 1e-4))
    X, Y = t[2] + (xs + .5) * t[0], t[5] + (ys + .5) * t[4]
    lo, la = transform("EPSG:3857", "EPSG:4326", X, Y)
    p = to_m(np.c_[lo, la]); h = a[ys, xs]
    k = (p[:, 0] > RECT[0]) & (p[:, 0] < RECT[2]) & (p[:, 1] > RECT[1]) & (p[:, 1] < RECT[3]); p, h = p[k], h[k]
    s = .5; sh = (int((RECT[3] - RECT[1]) / s), int((RECT[2] - RECT[0]) / s))
    B, br = load("building")
    m = raster([b for b in B if b.area < 24000 and np.hypot(b.centroid.x, b.centroid.y) > 30], RECT[0], RECT[3], s, sh, 1, .6) | raster(water_shapes(), RECT[0], RECT[3], s, sh)
    G, R = load("segment")
    m |= raster([g.buffer(WIDTH.get(r["class"], 5) / 2 + .3) for g, r in zip(G, R) if g.geom_type == "LineString"], RECT[0], RECT[3], s, sh)
    k = m[np.clip(((RECT[3] - p[:, 1]) / s).astype(int), 0, sh[0] - 1), np.clip(((p[:, 0] - RECT[0]) / s).astype(int), 0, sh[1] - 1)] == 0
    d = np.hypot(p[:, 0], p[:, 1]); k &= d > 91
    p, h, d = p[k], h[k], d[k]
    print("candidates", len(p))
    near = (np.abs(p[:, 0]) < 420) & (np.abs(p[:, 1]) < 420) | (np.abs(p[:, 0] + 1560) < 420) & (np.abs(p[:, 1] + 20) < 330)
    order = np.argsort(-(h + near * 40)); grid = {}; out = []
    for i in order:
        r = 4.2 if near[i] else 5.0 + h[i] * .25
        x, y = p[i]; cx, cy = int(x // 8), int(y // 8)
        if any((x - q[0]) ** 2 + (y - q[1]) ** 2 < r * r for u in (-1, 0, 1) for v in (-1, 0, 1) for q in grid.get((cx + u, cy + v), ())): continue
        grid.setdefault((cx, cy), []).append((x, y)); out.append((x, y, h[i]))
        if len(out) >= 30000: break
    out.sort(key=lambda q: (int((q[0] - RECT[0]) // 920), int((q[1] - RECT[1]) // 920)))
    with open(f"{OUT}/trees.csv", "w") as f:
        f.write("x,y,h\n" + "\n".join(f"{x:.0f},{y:.0f},{h:.1f}" for x, y, h in out) + "\n")
    print("trees", len(out), "min height kept", min(q[2] for q in out))


PATCH = dict(far=((-8600, -5450, 7500, 5500), 2048), city=(RECT, 4096), temple=((-400, -400, 400, 400), 3072), palace=((-1960, -330, -1160, 300), 2048))
USE = dict(park=(126, 158, 96), university=(150, 166, 116), school=(178, 176, 142), college=(178, 176, 142), education=(178, 176, 142), religious=(190, 178, 150), hospital=(186, 184, 168), commercial=(178, 174, 164),
           golf_course=(120, 162, 92), pitch=(116, 160, 90), stadium=(116, 160, 90), cemetery=(140, 164, 108), grave_yard=(140, 164, 108), wood=(96, 128, 78))


def ground(name):
    import skia
    (x0, y0, x1, y1), W = PATCH[name]; s = (x1 - x0) / W; H = int(round((y1 - y0) / s))
    S = Sat()
    # 1. earth and vegetation colour: the satellite picture with buildings and roads taken out of the average
    step = 10; gx, gy = np.meshgrid(np.arange(x0, x1 + step, step), np.arange(y1, y0 - step, -step))
    if name != "far":
        B, _ = load("building"); g, r = load("segment"); f = 2.; sh = (int((y1 - y0 + 80) / f), int((x1 - x0 + 80) / f))
        m = raster([b for b in B if b.area < 24000], x0 - 40, y1 + 40, f, sh) | raster([q.buffer(WIDTH.get(k["class"], 5) / 2) for q, k in zip(g, r)], x0 - 40, y1 + 40, f, sh)
        cov = cv2.remap(cv2.blur(m.astype(np.float32), (7, 7)), ((gx - x0 + 40) / f).astype(np.float32), ((y1 + 40 - gy) / f).astype(np.float32), cv2.INTER_LINEAR)
        a = S.at(gx, gy)[..., :3]; w = np.clip(1 - 1.5 * cov, .02, 1)[..., None]
        a = cv2.GaussianBlur(a * w, (0, 0), 1.3) / cv2.GaussianBlur(w, (0, 0), 1.3)[..., None]
        a = a * .75 + .25 * cv2.GaussianBlur(a, (0, 0), 6)
    else:
        a = S.at(gx, gy)[..., :3]
    c = tone(a, 3.3, .66); g = c.mean(-1, keepdims=True); c = np.clip(g + (c - g) * .95, 0, 1) * np.array([1.03, 1.0, .9])
    c = cv2.resize(c.astype(np.float32), None, fx=step / s, fy=step / s, interpolation=cv2.INTER_CUBIC)[:H, :W]
    c = np.pad(c, ((0, H - c.shape[0]), (0, W - c.shape[1]), (0, 0)), "edge")
    n = cv2.resize(rng.normal(0, 1, (H // 3 + 1, W // 3 + 1)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC) * .5 + rng.normal(0, .5, (H, W)).astype(np.float32)
    c = np.clip(c * (1 + .045 * n[..., None]), 0, 1)
    rgba = np.dstack([(c * 255).astype(np.uint8), np.full((H, W), 255, np.uint8)]).copy()
    mask = np.zeros((H, W, 3), np.uint8)
    if name != "far":
        surf = skia.Surface(rgba); C = surf.getCanvas()
        P = lambda q: [skia.Point(float((x - x0) / s), float((y1 - y) / s)) for x, y in q]

        def fill(g, col, al=255, blur=0):
            pa = skia.Paint(Color=skia.Color(*col, al), AntiAlias=True)
            if blur: pa.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
            for p in shapely.get_parts(g):
                if p.geom_type == "Polygon":
                    pt = skia.Path(); [pt.addPoly(P(shapely.get_coordinates(r)), True) for r in [p.exterior, *p.interiors]]; pt.setFillType(skia.PathFillType.kEvenOdd); C.drawPath(pt, pa)

        def line(g, w, col, al=255, dash=None, cap=skia.Paint.kRound_Cap):
            pa = skia.Paint(Color=skia.Color(*col, al), AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=max(w / s, .6), StrokeCap=cap, StrokeJoin=skia.Paint.kRound_Join)
            if dash: pa.setPathEffect(skia.DashPathEffect.Make([dash[0] / s, dash[1] / s], 0))
            for l in shapely.get_parts(g):
                pt = skia.Path(); pt.addPoly(P(shapely.get_coordinates(l)), False); C.drawPath(pt, pa)
        near = shapely.box(x0 - 60, y0 - 60, x1 + 60, y1 + 60)
        G, R = load("land_use")
        for g, r in sorted(zip(G, R), key=lambda t: -t[0].area):
            if r["class"] in USE and g.intersects(near): fill(g, USE[r["class"]], 105 if r["class"] in ("pitch", "park", "golf_course") else 60)
        B, br = load("building")
        for b, r in zip(B, br):                                            # contact shadow, then a paved apron
            if b.area < 24000 and b.intersects(near) and np.hypot(b.centroid.x, b.centroid.y) > 60: fill(b.buffer(2.2), (150, 144, 132), 150, 1.2 / s)
        G, R = load("segment")
        rd = [(g, r["class"], r) for g, r in zip(G, R) if g.geom_type == "LineString" and g.intersects(near)]
        order = ["track", "path", "footway", "steps", "pedestrian", "service", "unknown", "residential", "unclassified", "tertiary", "secondary", "primary", "trunk", "motorway"]
        big = {"tertiary", "secondary", "primary", "trunk", "motorway"}; foot = {"footway", "path", "steps", "pedestrian"}
        rd = sorted([q for q in rd if q[2]["subtype"] == "road"], key=lambda q: order.index(q[1])); rail = [g for g, r in zip(G, R) if r["subtype"] == "rail" and g.intersects(near)]
        for g, k, _ in rd:
            if k not in foot: line(g, WIDTH[k] + (4.4 if k in big else 1.4), (176, 170, 158), 235)
        for g, k, _ in rd:
            if k in foot: line(g, WIDTH[k], (196, 178, 150), 230)
        for g, k, _ in rd:
            if k not in foot: line(g, WIDTH[k], (104, 102, 101) if k in big else (134, 130, 124) if k != "track" else (164, 146, 118))
        if s < 2:
            for g, k, _ in rd:
                if k in big: line(g, .22 if s < .5 else .5, (236, 232, 220), 210 if s < .5 else 90, (3, 6) if s < .5 else None, skia.Paint.kButt_Cap)
        for g in rail: line(g, 5.4, (128, 116, 104))
        for g in rail:
            if s < .5: line(g, 2.4, (92, 80, 70), 255, (.35, .5), skia.Paint.kButt_Cap); [line(g.parallel_offset(.55, q), .12, (196, 194, 190)) for q in ("left", "right")]
            else: line(g, 1.2, (84, 76, 70))
        W_ = [w for w in water_shapes() if w.intersects(near)]
        for w in W_: fill(w.buffer(1.3), (156, 150, 134))
        for w in W_: fill(w, (72, 96, 84))
        for b, r in zip(B, br):
            if b.area < 24000 and b.intersects(near) and np.hypot(b.centroid.x, b.centroid.y) > 60: fill(b.buffer(.9), (52, 48, 44), 90, 1.0 / s)
        for g, k, r in rd:                                                 # bridges run over the water again
            if k not in foot and any(any(w.intersects(g) for w in W_) for _ in (0,)):
                x = shapely.intersection(g, shapely.union_all([w.buffer(2) for w in W_ if w.intersects(g)]))
                if x.length > 0 and k in big | {"residential", "unclassified", "service"}: line(x, WIDTH[k] + 2.2, (188, 184, 174), 255, None, skia.Paint.kButt_Cap); line(x, WIDTH[k], (120, 117, 114), 255, None, skia.Paint.kButt_Cap)
        surf.flushAndSubmit()
        # 2. masks: red = water, green = street-light glow at night
        wm = raster(W_, x0, y1, s, (H, W), 255)
        for g, k, r in rd:
            if k in big | {"residential", "unclassified", "service"} and any(w.intersects(g) for w in W_): wm[raster([g.buffer(WIDTH[k] / 2 + 1)], x0, y1, s, (H, W)) > 0] = 0
        gl = np.zeros((H, W), np.float32)
        for g, k, _ in rd:
            if k in foot or k in ("track", "service"): continue
            st, pw = (28, 1.) if k in big else (46, .55)
            for d in np.arange(st / 2, g.length, st):
                q = g.interpolate(d); u, v = int((q.x - x0) / s), int((y1 - q.y) / s)
                if 0 <= u < W and 0 <= v < H: gl[v, u] += pw
        gl = cv2.GaussianBlur(gl, (0, 0), 7 / s) * (7 / s) ** 2 * 2 * np.pi * .75 + cv2.GaussianBlur(gl, (0, 0), 22 / s) * (22 / s) ** 2 * 2 * np.pi * .10
        mask[..., 0] = cv2.GaussianBlur(wm, (0, 0), .7); mask[..., 1] = np.clip(gl, 0, 1) * 255
        mask = cv2.resize(mask, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f"{OUT}/{name}_mask.webp", mask[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 80])
    cv2.imwrite(f"{OUT}/{name}.webp", rgba[..., [2, 1, 0]], [cv2.IMWRITE_WEBP_QUALITY, 82 if name != "far" else 78])
    print(name, (W, H), "m/px", round(s, 3), os.path.getsize(f"{OUT}/{name}.webp") // 1024, "KB")


def clear():
    """Footprints and streets come from different surveys, so houses stand on the road, on the railway and inside each other. Cuts them back, or takes the hopeless ones away; signs follow their wall. Run after buildings, roads and extras (and before tools/tracks.py)."""
    J = lambda n: json.load(open(f"{OUT}/{n}.json")); B, W_, E = J("buildings"), J("roads")["roads"], J("town"); js = os.path.join(os.path.dirname(__file__), "..", "web", "js"); wide = [4.2, 5.5, 6, 8, 10, 11, 11]
    hand = set(re.findall(r"'(-?\d+,-?\d+)'", "".join(open(os.path.join(js, f)).read() for f in ("landmarks.js", "precinct.js", "anuban.js", "city.js", "doors.js", "areas.js"))))      # modelled by hand, found by their first corner
    ring = lambda b: np.cumsum(np.array(b[4:]).reshape(-1, 2), axis=0) / 10; street = []
    for r in W_:
        k = 3 if r[2] & 4 else 2; q = np.array(r[3:]).reshape(-1, k); c = np.cumsum(q[:, :2], axis=0) / 10; z = q[:, 2] / 10 if k == 3 else np.zeros(len(c))
        for i in range(1, len(c)):
            if max(z[i - 1], z[i]) < 2.4 and np.hypot(*(c[i] - c[i - 1])) > .05: street.append(shapely.LineString(c[i - 1:i + 1]).buffer(wide[r[0]] / 2 + .6))
    for t in J("roads")["tracks"]: c = np.cumsum(np.array(t).reshape(-1, 2), axis=0) / 10; street += [shapely.LineString(c[i - 1:i + 1]).buffer(2.1) for i in range(1, len(c))]      # and nothing in the way of a train
    ST = shapely.STRtree(street); P = [shapely.make_valid(shapely.Polygon(ring(b))) for b in B]; P0 = list(P); fixed = [b[0] == 6 or f"{b[4]},{b[5]}" in hand for b in B]; gone, square = set(), [len(b) == 12 for b in B]
    def cut(i, bad):
        """What is left of building i outside `bad`: a four-cornered house keeps four corners, so it keeps its pitched roof."""
        p = P[i]; full = P0[i].area
        if square[i]:
            c = shapely.get_coordinates(p.exterior)[:-1]; e = c[1] - c[0] if np.hypot(*(c[1] - c[0])) > np.hypot(*(c[2] - c[1])) else c[2] - c[1]; u = e / np.hypot(*e); v = np.array([-u[1], u[0]]); q = p
            for _ in range(4):
                x = shapely.intersection(q, bad)
                if x.area < .05: break
                best = None
                for a in (u, -u, v, -v):
                    b = np.array([-a[1], a[0]]); d = (shapely.get_coordinates(x) @ a).min() - .02; m = a * d; far = 400; half = shapely.Polygon([m + b * far, m - b * far, m - b * far - a * far, m + b * far - a * far]); k = shapely.intersection(q, half)
                    if k.geom_type == "Polygon" and len(k.exterior.coords) == 5 and (best is None or k.area > best.area): best = k
                if best is None: break
                q = best
            s_ = shapely.get_coordinates(q.exterior)
            if shapely.intersection(q, bad).area < .05 and q.area > max(18, .5 * full) and min(np.hypot(*(s_[1] - s_[0])), np.hypot(*(s_[2] - s_[1]))) > 3.2: return q
        q = shapely.difference(p, bad).buffer(-.9, join_style="mitre").buffer(.9, join_style="mitre"); L = [k for k in shapely.get_parts(q) if k.geom_type == "Polygon"]
        if not L: return None
        q = shapely.simplify(shapely.Polygon(max(L, key=lambda k: k.area).exterior), .25); return q if q.is_valid and q.area > max(18, .3 * full) else None
    st = dict(road=0, wall=0, gone=0)
    for i in range(len(B)):
        if fixed[i]: continue
        hit = ST.query(P[i], predicate="intersects")
        if not len(hit): continue
        bad = shapely.union_all([street[k] for k in hit])
        if shapely.intersection(P[i], bad).area < .4: continue
        q = cut(i, bad)
        if q is None: gone.add(i); st["gone"] += 1
        else: P[i] = q; square[i] = square[i] and len(q.exterior.coords) == 5; st["road"] += 1
    BT = shapely.STRtree(P0)                                                                            # P0 covers P: nothing ever grows
    for i in sorted(range(len(B)), key=lambda i: P[i].area):                                            # the smaller of two gives way
        if fixed[i] or i in gone: continue
        L = [k for k in BT.query(P[i], predicate="intersects") if k != i and k not in gone and B[k][0] != 6 and shapely.intersection(P[i], P[k]).area > .6 and (P[k].area, k) > (P[i].area, i)]
        if not L: continue
        q = cut(i, shapely.union_all([P[k] for k in L]))
        if q is None: gone.add(i); st["gone"] += 1
        else: P[i] = q; square[i] = square[i] and len(q.exterior.coords) == 5; st["wall"] += 1
    keep, S_ = [], []
    for i, b in enumerate(B):
        if i in gone: continue
        if P[i] is not P0[i]: c = shapely.get_coordinates(P[i].exterior)[:-1]; c = c if shapely.is_ccw(P[i].exterior) else c[::-1]; z = np.round(c * 10).astype(int); b = [b[0], b[1], b[2] if square[i] else 0, b[3], *z[0].tolist(), *np.diff(z, axis=0).ravel().tolist()]
        keep.append(b)
    for s_ in E["signs"]:
        a = np.radians(s_[3]); n = np.array([np.cos(a), np.sin(a)]); o = np.array(s_[:2]) / 10; k = [k for k in BT.query(shapely.Point(o - n * .8), predicate="intersects")]; k = k[0] if k else None
        if k is None or P[k] is P0[k] and k not in gone: S_.append(s_); continue
        if k in gone: continue
        c = shapely.get_coordinates(P[k].exterior); c = c if shapely.is_ccw(P[k].exterior) else c[::-1]; best = None
        for A, C in zip(c, c[1:]):
            d = C - A; l = np.hypot(*d); d = d / max(l, .01); nr = np.array([d[1], -d[0]]); w = min(s_[4] / 10, l - .3)
            if w < 1.6 or nr @ n < .7: continue
            m = A + d * np.clip((o - A) @ d, w / 2 + .1, max(l - w / 2 - .1, w / 2 + .1)) + nr * .16; e = np.hypot(*(m - o))
            if best is None or e < best[0]: best = (e, m, nr, w)
        if best: S_.append([*np.round(best[1] * 10).astype(int).tolist(), s_[2], int(np.degrees(np.arctan2(best[2][1], best[2][0]))), int(best[3] * 10), *s_[5:]])
    print(st, "signs", len(E["signs"]), "->", len(S_)); E["signs"] = S_
    with open(f"{OUT}/buildings.json", "w") as f: f.write("[\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for r in keep) + "\n]\n")
    with open(f"{OUT}/town.json", "w") as f: f.write("{\n" + ",\n".join(f'"{k}":' + json.dumps(v, separators=(",", ":"), ensure_ascii=False) for k, v in E.items()) + "\n}\n")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for a in sys.argv[1:]:
        ground(a[7:]) if a.startswith("ground:") else {"buildings": buildings, "trees": trees, "roads": roads, "extras": extras, "clear": clear}[a]()
