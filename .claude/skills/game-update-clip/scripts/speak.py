"""Speaks every line that has "say" with a free Thai voice (pip install edge-tts; needs the internet):  python3 speak.py <project>
A file you put at <project>/voice/<line number>.mp3/.m4a/.wav yourself is kept and used as it is, so a real person can do the voice."""
import asyncio, glob, json, os, sys
P = sys.argv[1]; C = json.load(open(f"{P}/clip.json", encoding="utf8")); V = C.get("speaker", "th-TH-NiwatNeural"); os.makedirs(f"{P}/voice", exist_ok=True); todo = []
for i, l in enumerate(C["lines"]):
    if not l.get("say"): continue
    note = f"{P}/voice/{i}.txt"; key = f"{l.get('speaker', V)}|{l.get('rate', '+0%')}|{l['say']}"; have = [f for f in glob.glob(f"{P}/voice/{i}.*") if not f.endswith(".txt")]
    if have and (not os.path.exists(note) or open(note, encoding="utf8").read() == key): continue          # their own recording, or the same words as last time
    todo.append((i, l, note, key))
async def say(i, l, note, key, gate):
    import edge_tts
    async with gate:
        for go in range(3):
            try: await asyncio.wait_for(edge_tts.Communicate(l["say"], l.get("speaker", V), rate=l.get("rate", "+0%")).save(f"{P}/voice/{i}.mp3"), 30); open(note, "w", encoding="utf8").write(key); return
            except Exception as e: err = f"{type(e).__name__}: {e}"
        sys.exit(f"line {i}: no answer from the voice service ({err[:160]}). Record the lines yourself as voice/<line number>.m4a, or use another speech tool, then go on.")
async def main():
    if os.environ.get("SSL_CERT_FILE"):
        import certifi; certifi.where = lambda: os.environ["SSL_CERT_FILE"]
    gate = asyncio.Semaphore(3); await asyncio.gather(*[say(*t, gate) for t in todo])
if todo: asyncio.run(main())
print(f"{len(todo)} lines spoken, {sum(1 for l in C['lines'] if l.get('say')) - len(todo)} kept")
