// Short mono frames. The microphone is attached only during voice chat.
class TableAudio extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Uint8Array(2400);
    this.n = 0;
    this.phase = 0;
    this.sum = 0;
    this.samples = 0;
    this.peak = 0;
  }
  process(inputs) {
    const data = inputs[0][0];
    if (!data) return true;
    for (const x of data) {
      this.phase += 12000;
      this.sum += x;
      this.samples++;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      const v = Math.min(1, Math.max(-1, this.sum / this.samples));
      this.sum = this.samples = 0;
      this.peak = Math.max(this.peak, Math.abs(v));
      this.buffer[this.n++] =
        128 +
        Math.round(
          (Math.sign(v) * 127 * Math.log1p(255 * Math.abs(v))) / Math.log(256),
        );
      if (this.n === 2400) {
        this.port.postMessage(this.peak > 0.0018 ? this.buffer : null);
        this.n = this.peak = 0;
      }
    }
    return true;
  }
}
registerProcessor("table-audio", TableAudio);
