"""Free voice-over with Edge TTS, plus word timings.
usage: python3 edge_vo.py <vo_script.txt> <out.mp3> <out_words.json> [voice]
Run with SSL_CERT_FILE=/root/.ccr/ca-bundle.crt; uses $HTTPS_PROXY.
Writes {"words":[{"text","start","end"}]} in the same shape as Creative Claw wordTimings."""
import asyncio, json, os, sys
import edge_tts

async def main(src, out, words_out, voice):
    text = open(src).read()
    kw = {'proxy': os.environ.get('HTTPS_PROXY')} if os.environ.get('HTTPS_PROXY') else {}
    com = edge_tts.Communicate(text, voice, rate='+8%', boundary='WordBoundary', **kw)
    words = []
    with open(out, 'wb') as f:
        async for ch in com.stream():
            if ch['type'] == 'audio':
                f.write(ch['data'])
            elif ch['type'] == 'WordBoundary':
                s = ch['offset'] / 1e7
                words.append({'text': ch['text'], 'start': round(s, 3), 'end': round(s + ch['duration'] / 1e7, 3)})
    json.dump({'words': words}, open(words_out, 'w'))
    print(len(words), 'words, last ends', words[-1]['end'] if words else None)

asyncio.run(main(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else 'en-US-GuyNeural'))
