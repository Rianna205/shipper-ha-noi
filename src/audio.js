// Âm thanh tổng hợp bằng Web Audio, không dùng file nhạc.
export class Sound {
  constructor() { this.muted = false; }
  start() {
    if (this.ctx) return this.ctx.resume();
    const c = this.ctx = new AudioContext(); this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.8; this.out.connect(c.destination);
    this.engine = c.createOscillator(); this.engine2 = c.createOscillator(); this.engine.type = 'sawtooth'; this.engine2.type = 'square';
    this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
    this.engine.connect(this.filter); this.engine2.connect(this.filter); this.filter.connect(this.engineGain).connect(this.out); this.engine.start(); this.engine2.start();
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf; const loop = (freq, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.out); s.start(); return g; };
    this.rain = loop(3200, 0.4); this.skid = loop(1500, 3);
    this.beat = 0; this.nextBeat = c.currentTime + 0.1; this.playing = false; setInterval(() => this.music(), 100);
  }
  mute(on) { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : 0.8, this.ctx.currentTime, 0.03); }
  drive(v, gas, boosting, skid, rain, active) {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (p, x) => p.setTargetAtTime(x, t, 0.06);
    const gear = v < 6 ? v / 6 : v < 13 ? (v - 4) / 9 : (v - 8) / 14, f = 48 + gear * 62 + (gas ? 10 : 0) + (boosting ? 26 : 0);
    set(this.engine.frequency, f); set(this.engine2.frequency, f * 0.5); set(this.filter.frequency, 280 + v * 34 + (gas ? 240 : 0));
    set(this.engineGain.gain, active ? 0.05 + (gas ? 0.035 : 0) : 0); set(this.skid.gain, active ? Math.min(0.22, skid) : 0); set(this.rain.gain, active ? rain * 0.13 : 0);
  }
  tone(freq, at = 0, len = 0.16, type = 'triangle', vol = 0.18) {
    if (!this.ctx) return; const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }
  notes(list, gap = 0.08) { list.forEach((f, k) => this.tone(f, k * gap, 0.24)); }
  horn() { this.tone(440, 0, 0.28, 'square', 0.08); this.tone(554, 0, 0.28, 'square', 0.08); }
  thud(power) {
    if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = 700; g.gain.setValueAtTime(0.6 * power, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + 0.4); this.tone(70, 0, 0.3, 'sine', 0.4 * power);
  }
  // Nhạc nền: vòng hợp âm chậm, giai điệu ngũ cung ngẫu nhiên.
  music() {
    const c = this.ctx; if (!this.playing) { this.nextBeat = c.currentTime + 0.1; return; }
    while (this.nextBeat < c.currentTime + 0.25) {
      const at = this.nextBeat - c.currentTime, b = this.beat++, chord = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 69]][Math.floor(b / 16) % 4], hz = n => 440 * 2 ** ((n - 69) / 12);
      if (b % 16 === 0) chord.forEach(n => this.tone(hz(n), at, 3.4, 'sine', 0.035));
      if ([0, 6, 10].includes(b % 16)) this.tone(hz(chord[0] - 24), at, 0.4, 'triangle', 0.17);
      if (b % 8 === 0) this.tone(52, at, 0.16, 'sine', 0.26);
      if (Math.random() < 0.3) this.tone(hz([69, 72, 74, 76, 79, 81][Math.floor(Math.random() * 6)]), at, 0.5, 'triangle', 0.035);
      this.nextBeat += 0.19;
    }
  }
}
