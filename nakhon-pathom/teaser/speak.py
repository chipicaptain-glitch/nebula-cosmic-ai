"""Speaks lines.json with a free Thai voice (pip install edge-tts):  python3 speak.py lines.json <folder>/<prefix> [voice]
Each line is [name, starts at, room until, words, speed]. SSL_CERT_FILE is honoured when set."""
import asyncio, json, os, sys
import certifi
if os.environ.get("SSL_CERT_FILE"): certifi.where = lambda: os.environ["SSL_CERT_FILE"]
import edge_tts
LINES, PRE, VOICE = json.load(open(sys.argv[1])), sys.argv[2], (sys.argv[3:] or ["th-TH-NiwatNeural"])[0]
async def say(name, words, speed, gate):
    async with gate:
        for t in range(3):
            try: return await asyncio.wait_for(edge_tts.Communicate(words, VOICE, rate=speed).save(f"{PRE}_{name}.mp3"), 30)
            except Exception as e: print(name, "again", type(e).__name__)
        sys.exit(f"{name}: no answer from the voice service")
async def main():
    os.makedirs(os.path.dirname(PRE) or ".", exist_ok=True); gate = asyncio.Semaphore(3); await asyncio.gather(*[say(n, w, s, gate) for n, _, _, w, s in LINES])
asyncio.run(main())
