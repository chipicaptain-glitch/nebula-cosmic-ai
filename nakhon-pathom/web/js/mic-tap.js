// Runs beside the microphone: thins the sound to 8000 samples a second and hands it over a quarter of a second at a time.
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1920); this.n = 0; this.p = 0; this.s = 0; this.k = 0; this.y = 0; this.step = 8000 / sampleRate; this.a = 1 - Math.exp(-2 * Math.PI * 3300 / sampleRate); }
  process(I) { const x = I[0][0]; if (x) for (let i = 0; i < x.length; i++) { this.y += (x[i] - this.y) * this.a; this.s += this.y; this.k++; this.p += this.step; if (this.p >= 1) { this.p -= 1; this.b[this.n++] = this.s / this.k; this.s = this.k = 0; if (this.n === 1920) { this.port.postMessage(this.b.slice()); this.n = 0; } } } return true; }
}
registerProcessor('tap', Tap);
