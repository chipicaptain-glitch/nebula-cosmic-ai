"""Closed race circuits on the real streets of Nakhon Pathom -> web/data/tracks.json
Follows the mapped street centre lines between way points, rounds the junctions, and gives every metre the width that real walls and water allow.
usage: python3 tracks.py            (needs only the files already in web/data)"""
import json, heapq, sys, os
import numpy as np, shapely, shapely.affinity
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../web/data/'); J = lambda n: json.load(open(D + n))
W = [4.2, 5.5, 6, 8, 10, 11, 11]; STEP = 3.0; FULL = 6.2; GAP = 1.1; MIN = 3.8      # wanted half width; room for the barrier in front of a wall

def line(r, k=1):
    n = 3 if r[2] & 4 else 2; x, y = r[3], r[4]; P = [(x / 10, y / 10)]
    for i in range(6 if n == 3 else 5, len(r), n): x += r[i]; y += r[i + 1]; P.append((x / 10, y / 10))
    return P
roads = [(r[0], r[1], line(r), bool(r[2] & 4)) for r in J('roads.json')['roads'] if r[0] > 1]
def poly(b):
    x, y = b[4], b[5]; P = [(x / 10, y / 10)]
    for i in range(6, len(b), 2): x += b[i]; y += b[i + 1]; P.append((x / 10, y / 10))
    return shapely.make_valid(shapely.Polygon(P)) if len(P) > 2 else None
rows = [(i, poly(b)) for i, b in enumerate(J('buildings.json')) if b[0] != 6]; rows = [r for r in rows if r[1] is not None]; walls = [r[1] for r in rows]; tree = shapely.STRtree(walls)
PATCH = dict(city=(-2650, -2400, 4250, 2300), temple=(-400, -400, 400, 400), palace=(-1960, -330, -1160, 300))
masks = {n: np.asarray(Image.open(D + n + '_mask.webp').convert('RGB'))[:, :, 0] for n in PATCH}
def water(x, y):
    for n in ('temple', 'palace', 'city'):
        a, b, c, d = PATCH[n]
        if a < x < c and b < y < d: m = masks[n]; h, w = m.shape; return m[min(h - 1, int((d - y) / (d - b) * h)), min(w - 1, int((x - a) / (c - a) * w))] > 128
    return False

G = {}; key = lambda p: (round(p[0] / 2), round(p[1] / 2))
for c, one, P, up in roads:
    a, b = key(P[0]), key(P[-1]); L = sum(np.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) for i in range(1, len(P)))
    G.setdefault(a, []).append((b, L, P, one < 0)); G.setdefault(b, []).append((a, L, P[::-1], one > 0))
for a in list(G):                                                                    # ends that lie a step apart are the same junction
    for i in range(-2, 3):
        for j in range(-2, 3):
            b = (a[0] + i, a[1] + j)
            if b != a and b in G: G[a].append((b, .5, [(a[0] * 2, a[1] * 2), (b[0] * 2, b[1] * 2)], False))
def nearest(x, y): return min(G, key=lambda k: np.hypot(k[0] * 2 - x, k[1] * 2 - y))
def path(a, b, avoid=3.0):
    """Shortest way along the streets; against a one-way street costs more, so a dual carriageway is entered on its proper side."""
    D_, H = {a: (0, None, None)}, [(0, a)]
    while H:
        d, u = heapq.heappop(H)
        if u == b: break
        if d > D_[u][0]: continue
        for v, L, P, wrong in G[u]:
            e = d + L * (avoid if wrong else 1)
            if v not in D_ or e < D_[v][0]: D_[v] = (e, u, P); heapq.heappush(H, (e, v))
    out = []; u = b
    while D_[u][1] is not None: out.append(D_[u][2]); u = D_[u][1]
    return [p for P in out[::-1] for p in P]

def circuit(way, radius, avoid=3.0):
    k = [nearest(*w) for w in way]; P = []
    for a, b in zip(k, k[1:] + k[:1]): P += path(a, b, avoid)
    Q = [P[0]]
    for p in P[1:]:
        if np.hypot(p[0] - Q[-1][0], p[1] - Q[-1][1]) > .5: Q.append(p)
    if np.hypot(Q[0][0] - Q[-1][0], Q[0][1] - Q[-1][1]) < .5: Q.pop()
    ring = shapely.Polygon(Q)
    if not ring.is_valid: print('   crosses itself', shapely.is_valid_reason(ring)); ring = shapely.make_valid(ring); ring = max(getattr(ring, 'geoms', [ring]), key=lambda g: g.area)
    # opening and closing with a round brush gives every junction a drivable radius on both the inside and the outside
    r = radius; ring = ring.buffer(-r, quad_segs=24).buffer(2 * r, quad_segs=24).buffer(-r, quad_segs=24)
    if ring.geom_type != 'Polygon': ring = max(ring.geoms, key=lambda g: g.area)
    e = shapely.LineString(ring.exterior.coords); n = round(e.length / STEP); p = shapely.get_coordinates(shapely.line_interpolate_point(e, np.arange(n) * e.length / n))
    for _ in range(6): p = p * .5 + (np.roll(p, 1, 0) + np.roll(p, -1, 0)) * .25
    ccw = shapely.LinearRing(p).is_ccw; return p[::-1] if ccw else p       # clockwise

def ring_min(a, n): return np.min([np.roll(a, i) for i in range(-n, n + 1)], 0)
def smooth(a, n):
    for _ in range(n): a = a * .5 + (np.roll(a, 1, 0) + np.roll(a, -1, 0)) * .25
    return a
def widths(p):
    t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.c_[-t[:, 1], t[:, 0]]; far = 11.0; out = []
    for q in (1, -1):                                                                # left, right of travel
        o = []
        for i in range(len(p)):
            seg = shapely.LineString([p[i], p[i] + n[i] * q * far]).buffer(1.6, cap_style='flat'); d = far
            for j in tree.query(seg):
                g = walls[j].intersection(seg)
                if not g.is_empty: c = shapely.get_coordinates(g); d = min(d, ((c - p[i]) @ (n[i] * q)).min())
            for s in np.arange(4.8, far, .5):
                x, y = p[i] + n[i] * q * s
                if s < d and water(x, y): d = max(4.8, s - .4); break
            o.append(d)
        out.append(np.array(o))
    return n, out

def build(way, radius, avoid=3.0, start=None):
    p = circuit(way, radius, avoid)
    for k in range(5):                                                               # slide the line to the middle of the free corridor, then measure again
        n, (l, r) = widths(p); l, r = [np.minimum(ring_min(a, 1) - GAP, 9.5) for a in (l, r)]; full = 2 * FULL; tot = np.minimum(l + r, full); half = tot / 2
        c = np.clip(0, half - r, l - half); c = smooth(np.clip(c, -3, 3) * 1.25, (40, 20, 12, 8, 6)[k]); half = np.minimum(half, np.minimum(l - c, r + c)); p = p + n * c[:, None]
        if k < 4: p = smooth(p, 3); e = shapely.LineString(np.r_[p, p[:1]]); m = round(e.length / STEP); p = shapely.get_coordinates(shapely.line_interpolate_point(e, np.arange(m) * e.length / m))
    h = smooth(ring_min(np.clip(half, MIN, FULL), 2), 10); h = np.minimum(h, np.maximum(half, MIN))
    if start is not None: i = int(np.argmin(np.hypot(*(p - np.array(start)).T))); p, h = np.roll(p, -i, 0), np.roll(h, -i)
    return p, h
def bends(p):
    t = np.roll(p, -1, 0) - p; a = np.arctan2(t[:, 1], t[:, 0]); d = (np.roll(a, -1) - a + np.pi) % (2 * np.pi) - np.pi; return smooth(d / STEP, 4)

def beside(p, h, far=12.0):
    """Free ground behind each barrier, for fences, people and stands."""
    t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.c_[-t[:, 1], t[:, 0]]; out = []; own = shapely.LineString(np.r_[p, p[:1]]).buffer(4)
    for q in (1, -1):
        o = []
        for i in range(len(p)):
            a = p[i] + n[i] * q * (h[i] + .9); seg = shapely.LineString([a, a + n[i] * q * far]).buffer(1.6, cap_style='flat'); d = far
            for j in tree.query(seg):
                g = walls[j].intersection(seg)
                if not g.is_empty: d = min(d, ((shapely.get_coordinates(g) - a) @ (n[i] * q)).min())
            for s in np.arange(.5, far, .5):
                if s >= d: break
                x, y = a + n[i] * q * s
                if water(x, y) or s > 2 and own.contains(shapely.Point(x, y)): d = s - .5; break
            o.append(max(0, d))
        out.append(ring_min(np.array(o), 1))
    return out

def nudge(p, h, room=.95):
    """Footprints seen from satellites sit a metre or two off the street map; the few that lean into the corridor are moved back, never removed."""
    t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.c_[-t[:, 1], t[:, 0]]; L = shapely.LineString(np.r_[p, p[:1]]); ln = shapely.LinearRing(p); area = shapely.Polygon(p); out = {}
    for j in np.unique(tree.query(L.buffer(8), predicate='intersects')):
        g, m = walls[j], np.zeros(2)
        for _ in range(6):
            best = 0
            for i in np.flatnonzero(np.hypot(*(p - np.array(g.centroid.coords[0])).T) < 90):
                strip = shapely.LineString([p[i] - n[i] * (h[i] + room), p[i] + n[i] * (h[i] + room)]).buffer(STEP * .5, cap_style='flat')
                if g.intersects(strip):
                    q = 1 if (np.array(g.centroid.coords[0]) - p[i]) @ n[i] > 0 else -1; d = h[i] + room - ((shapely.get_coordinates(g.intersection(strip)) - p[i]) @ (n[i] * q)).min()
                    if d > best: best, by = d, n[i] * q * (d + .05)
            if best < .02: break
            m += by; g = shapely.affinity.translate(g, *by)
        if np.abs(m).max() > .02: out[int(j)] = np.round(m, 1).tolist()
    return out

TRACKS = [
    dict(id='ring', name='วงแหวนองค์พระ', way=[(245, -178), (-200, -250), (-284, 215), (180, 268)], r=15, start=(-60, 239)),
    dict(id='twist', name='คตกฤช พุทธรักษา', way=[(245, -178), (400, -210), (520, -305), (590, -561), (308, -568), (278, -398), (0, -420), (-218, -441), (-282, -268), (-200, -250)], r=9, avoid=1.0, start=(60, -212)),
    dict(id='royal', name='ราชวิถี หน้าวัง', way=[(-200, -250), (-600, -325), (-985, -388), (-1060, -230), (-1040, 0), (-1098, 465), (-980, 490), (-850, 380), (-310, 387), (-250, 0)], r=11, avoid=1.5, start=(-700, -336)),
]
if __name__ == '__main__':
    out = []
    for T in TRACKS:
        p, h = build(T['way'], T['r'], T.get('avoid', 3.0), T['start']); k = bends(p); L = len(p) * STEP
        print(T['id'], f"{np.hypot(*(np.roll(p, -1, 0) - p).T).sum():.0f} m, width {2 * h.min():.1f}-{2 * h.max():.1f} m (under 9 m: {100 * (h < 4.5).mean():.0f}%), tightest radius {1 / np.abs(k).max():.0f} m, turning {np.degrees(k.sum() * STEP):.0f}, nearest to the stupa {np.hypot(*p.T).min():.0f} m")
        mv = nudge(p, h); print('   moved back', len(mv), 'footprints, by up to', max([np.hypot(*v) for v in mv.values()] or [0]).__round__(1), 'm:', {rows[j][0]: (v, round(walls[j].area)) for j, v in mv.items()})
        l, r = beside(p, h); print('   room for people: left', int((l > 2).sum() * STEP), 'm, right', int((r > 2).sum() * STEP), 'm; for a stand', int((l > 7).sum() * STEP), int((r > 7).sum() * STEP))
        out.append(dict(id=T['id'], name=T['name'], n=len(p), p=np.round(p * 10).astype(int).ravel().tolist(), h=np.round(h * 10).astype(int).tolist(), l=np.round(l * 10).astype(int).tolist(), r=np.round(r * 10).astype(int).tolist(), move=[[rows[j][0], round(v[0] * 10), round(v[1] * 10)] for j, v in mv.items()]))
    json.dump(out, open(D + 'tracks.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(os.path.getsize(D + 'tracks.json'), 'bytes')
