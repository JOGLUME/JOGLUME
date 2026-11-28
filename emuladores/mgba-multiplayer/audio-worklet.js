class MGBAStereoAudioProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.capacity = 32768;
    this.ring = new Float32Array(this.capacity * 2);
    this.read = 0;
    this.write = 0;
    this.available = 0;
    this.phase = 0;
    this.rate = 32768;
    this.port.onmessage = (event) => {
      const data = event.data;
      if (!data || data.type !== 'audio' || !data.samples) return;
      if (data.rate !== this.rate) {
        this.read = 0;
        this.write = 0;
        this.available = 0;
        this.phase = 0;
        this.rate = data.rate || 32768;
      }
      const samples = new Float32Array(data.samples);
      const frames = samples.length >> 1;
      const start = Math.max(0, frames - this.capacity);
      for (let i = start; i < frames; i++) {
        if (this.available >= this.capacity) {
          this.read = (this.read + 1) % this.capacity;
          this.available--;
        }
        const p = i * 2;
        const q = this.write * 2;
        this.ring[q] = samples[p];
        this.ring[q + 1] = samples[p + 1];
        this.write = (this.write + 1) % this.capacity;
        this.available++;
      }
    };
  }

  process(inputs, outputs) {
    const output = outputs[0];
    if (!output || output.length < 2) return true;
    const left = output[0];
    const right = output[1];
    const ratio = this.rate / sampleRate;
    for (let i = 0; i < left.length; i++) {
      if (this.available < 2) {
        left[i] = 0;
        right[i] = 0;
        continue;
      }
      const next = (this.read + 1) % this.capacity;
      const a = this.read * 2;
      const b = next * 2;
      const t = this.phase;
      left[i] = this.ring[a] + (this.ring[b] - this.ring[a]) * t;
      right[i] = this.ring[a + 1] + (this.ring[b + 1] - this.ring[a + 1]) * t;
      this.phase += ratio;
      const advance = Math.floor(this.phase);
      if (advance > 0) {
        const consumed = Math.min(advance, this.available - 1);
        this.read = (this.read + consumed) % this.capacity;
        this.available -= consumed;
        this.phase -= advance;
      }
    }
    return true;
  }
}

registerProcessor('mgba-audio-player', MGBAStereoAudioProcessor);
