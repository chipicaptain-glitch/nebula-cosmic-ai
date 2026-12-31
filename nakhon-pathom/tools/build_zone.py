"""Districts outside the town: Lam Phaya in Bang Len (fishing, floating market) and the Kasetsart campus in Kamphaeng Saen (pink trumpet trees, insect park).
Same steps and file formats as build_data.py, one folder per district in web/data/. Raw inputs, in $NPT_RAW, are named l_* and k_*:
  *_building|segment|water|land_use|infrastructure|place.parquet  Overture Maps   *_sat.npz  Sentinel-2 L2A, 10 m   *_chm.npz  Meta/WRI canopy height
No survey of building heights reaches out here, so storeys follow the use and size of each building.
Every district has its own middle, ORIGIN metres east and north of the stupa: numbers stay small, so nothing trembles on the screen 24 km from town.
usage: NPT_RAW=... python3 tools/build_zone.py lp|ku"""
import json, os, sys
import cv2, numpy as np, shapely
import build_data as B

ZONE = dict(lp=("l", (15600, 15400), (14744, 14583, 16690, 16320), 1536), ku=("k", (-8600, 22500), (-10227, 20832, -7200, 24427), 2048))
name = sys.argv[1]; pre, (OX, OY), RECT, W = ZONE[name]; cx, cy = (RECT[0] + RECT[2]) / 2, (RECT[1] + RECT[3]) / 2
FAR = (cx - 5800, cy - 5800, cx + 5800, cy + 5800)
raw = B.RAW; B.OUT = os.path.join(B.OUT, name); os.makedirs(B.OUT, exist_ok=True); B.RECT = RECT
B.PATCH = dict(ground=(RECT, W), far=(FAR, 1160)); B.HAND = set()
load = B.pq.read_table; B.pq.read_table = lambda p: load(f"{raw}/{pre}_{os.path.basename(p)}")
npz = np.load
np.load = lambda p, *a, **k: npz(f"{raw}/{pre}_chm.npz") if p.endswith("chm2.npz") else npz(p, *a, **k)
sat = npz(f"{raw}/{pre}_sat.npz")


class Sat(B.Sat):
    def __init__(s): s.a, s.x0, s.y0 = sat["a"].astype(np.float32), sat["t"][2], sat["t"][5]


def heights(P):
    """Campus blocks and other big roofs get storeys, houses stay houses (build_data.py adds a little scatter)."""
    r = np.random.default_rng(3); a = shapely.area(P)
    if name == "lp": return np.where((a > 80) & (a < 400), r.choice([0, 0, 6.6], len(P)), 0).astype(np.float32)
    return np.where(a > 700, r.choice([7.4, 10.7, 14.], len(P)), np.where(a > 260, r.choice([4.2, 7.4], len(P)), 0)).astype(np.float32)


B.Sat, B.heights = Sat, heights
# Dug fishing ponds beside the track at Bo Tok Pla Na Ood: on the satellite picture, not on the map. Metres round the middle of the district.
PONDS = dict(lp=[[(600, 745), (604, 600), (615, 505), (624, 462), (627, 400), (634, 345), (677, 342), (668, 400), (651, 500), (633, 600), (615, 700), (609, 745)]], ku=[])[name]
shapes = B.water_shapes; B.water_shapes = lambda: shapes() + [shapely.transform(shapely.Polygon(q), lambda c: c + (OX, OY)) for q in PONDS]
# name|kind|x,y on the map from the stupa|x,y of the street where one is set down, when the nearest will not do
SPOTS = dict(lp="""ตลาดน้ำวัดลำพญา|market|15484,15352|15470,15380
วัดลำพญา|wat|15520,15424
พิพิธภัณฑ์พื้นบ้านตลาดน้ำวัดลำพญา|museum|15516,15356
บ่อตกปลาน้าอ๊อด|fish|16238,15960
สะพานแขวนลำพญา|bridge|15857,14983
โรงเรียนวัดลำพญา|school|15543,15435
เทศบาลตำบลลำพญา|office|16075,15067
รพ.สต.ลำพญากลาง|hospital|15579,15503
ศาลเจ้าแม่ทับทิม|wat|16083,14845
ก๋วยเตี๋ยวต้มพริกบ้านไม้|market|16354,15088""", ku="""มหาวิทยาลัยเกษตรศาสตร์ กำแพงแสน|college|-7620,22350
ถนนชมพูพันธุ์ทิพย์|park|-9740,22300
อุทยานแมลงเฉลิมพระเกียรติ|museum|-9937,24247|-9946,24185
สระพระพิรุณ|park|-9255,22555
สำนักหอสมุด ม.เกษตร กำแพงแสน|college|-9237,22689
สวน 72 พรรษามหาราชินี|park|-7772,22425
โรงเรียนสาธิต ม.เกษตร กำแพงแสน|school|-9557,21392
โรงพยาบาลจันทรุเบกษา|hospital|-7628,21984
โรงอาหารกลาง 1 ม.เกษตร|market|-9047,22307
นนทรี ฟู้ดเซ็นเตอร์|market|-8801,23010
สนามกีฬา ม.เกษตร กำแพงแสน|sport|-7731,23474
ถนนคนเดินหน้า ม.เกษตร|market|-7270,22050""")[name]


def pink(L, lo=-760, hi=425, gap=8.4):
    """The road along the canal: pink trumpet trees on both sides of it, as in every photo, in place of what the height map found there."""
    W = [2.4, 4.6, 6, 7, 9, 11, 13]; R = [(r[0], shapely.LineString(np.array(r[3:], float).reshape(-1, 3 if r[2] & 4 else 2)[:, :2].cumsum(0) / 10)) for r in json.load(open(f"{B.OUT}/roads.json"))["roads"]]
    own = [i for i, (c, l) in enumerate(R) if (abs(l.xy[0] + np.zeros(1) + 1086) < 22).all() and l.length > 300 and l.bounds[1] < hi and l.bounds[3] > lo and l.bounds[0] > -1101]; assert len(own) == 1, own; line = R[own[0]][1]; half = 6 / 2
    near = shapely.union_all([l.buffer(W[c] / 2 + 2.6) for i, (c, l) in enumerate(R) if i != own[0]]); homes = shapely.union_all([shapely.Polygon(np.array(b[4:], float).reshape(-1, 2).cumsum(0) / 10).buffer(2) for b in json.load(open(f"{B.OUT}/buildings.json"))]); r = np.random.default_rng(3); out = []
    for s in np.arange(0, line.length, gap):
        a, b = line.interpolate(s), line.interpolate(s + 1); nx, ny = b.y - a.y, a.x - b.x
        for k in (-1, 1):
            x, y = a.x + nx * k * (half + 1.2), a.y + ny * k * (half + 1.2)
            if lo < y < hi and not near.contains(shapely.Point(x, y)) and not homes.contains(shapely.Point(x, y)): out.append([round(x, 1), round(y, 1), round(r.uniform(8.6, 11.4), 1), 1])
    d = shapely.distance(shapely.points(L[:, :2]), line); print("pink trees", len(out)); return np.r_[L[~((d < 15) & (L[:, 1] > lo) & (L[:, 1] < hi))], out]


def spots():
    """Like game_data.py: every place with the point on the street in front of it and the way that street runs."""
    S = []
    for r in json.load(open(f"{B.OUT}/roads.json"))["roads"]:
        q = np.array(r[3:], float).reshape(-1, 3 if r[2] & 4 else 2); c = q[:, :2].cumsum(0) / 10; z = q[:, 2] if r[2] & 4 else np.zeros(len(q))
        S += [shapely.LineString([a, b]) for a, b, u, v in zip(c[:-1], c[1:], z[:-1], z[1:]) if np.hypot(*(b - a)) > .3 and max(u, v) < 3]          # not up on a bridge
    G = np.array(S); L = []
    for l in SPOTS.split("\n"):
        n, kind, xy, by = (l.split("|") + [""])[:4]; x, y = (float(v) - o for v, o in zip(xy.split(","), (OX, OY))); p = shapely.Point(x, y) if not by else shapely.Point(*(float(v) - o for v, o in zip(by.split(","), (OX, OY))))
        g = G[np.argmin(shapely.distance(G, p))]; q = g.interpolate(g.project(p)); (ax, ay), (bx, by_) = g.coords; L.append([n, kind, round(x), round(y), round(q.x, 1), round(q.y, 1), round(float(np.degrees(np.arctan2(by_ - ay, bx - ax))))]); print(L[-1], "street", round(q.distance(p)), "m away")
    json.dump(dict(spots=L, gates=[], flags=[], courts=[], zones=[]), open(f"{B.OUT}/play.json", "w"), ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    for f in (B.buildings, B.roads, B.extras, B.clear, B.trees): f()
    B.ground("ground"); B.ground("far")
    # everything so far was in metres round the stupa, like the rules in build_data.py; now round the middle of the district
    J = lambda n: json.load(open(f"{B.OUT}/{n}.json")); X, Y = OX * 10, OY * 10; T, H, K = J("town"), J("buildings"), J("roads")
    def move(rows, i=0):
        for r in rows: r[i] -= X; r[i + 1] -= Y
    move(H, 4); move(K["roads"], 3)
    for k in ("signs", "poles", "lamps", "signals", "parked", "fuel"): move(T[k])
    assert not (K["tracks"] or T["platforms"] or T["footbridges"]), "these need moving too"
    for n, o in (("town", T), ("buildings", H), ("roads", K)):
        with open(f"{B.OUT}/{n}.json", "w") as f: json.dump(o, f, separators=(",", ":"), ensure_ascii=False)
    L = np.loadtxt(f"{B.OUT}/trees.csv", delimiter=",", skiprows=1); L[:, :2] -= OX, OY; L = np.c_[L, np.zeros(len(L))]
    if name == "ku": L = pink(L)
    np.savetxt(f"{B.OUT}/trees.csv", L, "%g", ",", header="x,y,h,pink", comments="")
    assert max(abs(v) for b in H for v in b[4:6]) < 21000 and np.abs(L[:, :2]).max() < 2100
    spots()
