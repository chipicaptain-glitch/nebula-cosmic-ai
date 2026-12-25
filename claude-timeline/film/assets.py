"""Fonts (SIL OFL, from npm), the papers (from arXiv's public bucket) and the Claude mark (simple-icons) -> build/"""
import os, glob, subprocess, sys, urllib.request
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
B = os.environ.get("CT_BUILD", os.path.join(os.path.dirname(__file__), "..", "build")); os.makedirs(f"{B}/fonts", exist_ok=True); os.makedirs(f"{B}/papers", exist_ok=True); os.makedirs(f"{B}/npm", exist_ok=True)
def npm(p):
    d = f"{B}/npm/" + p.replace("/", "_")
    if not os.path.isdir(d): os.makedirs(d); f = subprocess.check_output(["npm", "pack", "--silent", p], cwd=f"{B}/npm", text=True).split()[-1]; subprocess.check_call(["tar", "xzf", f"{B}/npm/{f}", "-C", d])
    return d + "/package"
def cut(pkg, pat, name, **ax):
    f = sorted(glob.glob(f"{npm(pkg)}/files/{pat}"))[0]; t = TTFont(f); t.flavor = None
    if ax: t = instancer.instantiateVariableFont(t, {a.axisTag: ax.get(a.axisTag, a.defaultValue) for a in t["fvar"].axes})
    t.save(f"{B}/fonts/{name}.ttf"); print(name, os.path.basename(f), ax)
cut("@fontsource-variable/inter", "inter-latin-opsz-normal.woff2", "sans", wght=560, opsz=28); cut("@fontsource-variable/inter", "inter-latin-opsz-normal.woff2", "sansb", wght=700, opsz=32)
cut("@fontsource-variable/source-serif-4", "source-serif-4-latin-opsz-normal.woff2", "serif", wght=480, opsz=60); cut("@fontsource-variable/source-serif-4", "source-serif-4-latin-opsz-normal.woff2", "serifb", wght=640, opsz=60)
cut("@fontsource-variable/jetbrains-mono", "jetbrains-mono-latin-wght-normal.woff2", "mono", wght=500)
cut("@fontsource-variable/anuphan", "anuphan-thai-wght-normal.woff2", "thai", wght=520); cut("@fontsource-variable/anuphan", "anuphan-thai-wght-normal.woff2", "thaib", wght=690)
open(f"{B}/claude.svg", "w").write(open(npm("simple-icons") + "/icons/claude.svg").read())
for n, i in dict(cai="2212.08073v1", syco="2310.13548v4", faking="2412.14093v2", cot="2505.05410v1").items():
    f = f"{B}/papers/{n}.pdf"
    if not os.path.exists(f): urllib.request.urlretrieve(f"https://storage.googleapis.com/arxiv-dataset/arxiv/arxiv/pdf/{i[:4]}/{i}.pdf", f)
    print(n, i, os.path.getsize(f))
