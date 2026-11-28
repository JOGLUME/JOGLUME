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
    this.playing = false;
    this.targetFrames = Math.ceil(this.rate * 0.12);
    this.port.onmessage = (event) => {
      const data = event.data;
      if (!data || data.type !== 'audio' || !data.samples) return;
      if (data.rate !== this.rate) {
        this.read = 0;
        this.write = 0;
        this.available = 0;
        this.phase = 0;
        this.playing = false;
        this.rate = data.rate || 32768;
        this.targetFrames = Math.ceil(this.rate * 0.12);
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

  sample(frame, channel) {
    return this.ring[((this.read + frame) % this.capacity) * 2 + channel];
  }

  cubic(a, b, c, d, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  }

  process(inputs, outputs) {
    const output = outputs[0];
    if (!output || output.length < 2) return true;
    const left = output[0];
    const right = output[1];

    if (!this.playing) {
      if (this.available < this.targetFrames) {
        left.fill(0);
        right.fill(0);
        return true;
      }
      this.playing = true;
    }

    const ratio = this.rate / sampleRate;
    for (let i = 0; i < left.length; i++) {
      if (this.available < 4) {
        left.fill(0, i);
        right.fill(0, i);
        this.playing = false;
        this.phase = 0;
        break;
      }

      const t = this.phase;
      left[i] = this.cubic(
        this.sample(0, 0), this.sample(1, 0),
        this.sample(2, 0), this.sample(3, 0), t
      );
      right[i] = this.cubic(
        this.sample(0, 1), this.sample(1, 1),
        this.sample(2, 1), this.sample(3, 1), t
      );

      this.phase += ratio;
      const advance = Math.floor(this.phase);
      if (advance > 0) {
        const consumed = Math.min(advance, this.available - 3);
        this.read = (this.read + consumed) % this.capacity;
        this.available -= consumed;
        this.phase -= consumed;
      }
    }
    return true;
  }
}

registerProcessor('mgba-audio-player', MGBAStereoAudioProcessor);
