// FORGEFIST DUEL — synthesized sound effects (WebAudio, no audio files).
// Everything is an oscillator or filtered noise, built on first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol = 0.15, lowpass = 1200) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
  }

  swing() { this.noise(0.09, 0.05, 2400); }
  hitLight() { this.tone(190, 0.09, 'square', 0.1, 90); this.noise(0.07, 0.12, 1800); }
  hitHeavy() { this.tone(120, 0.16, 'square', 0.16, 45); this.noise(0.14, 0.2, 900); }
  block() { this.tone(880, 0.07, 'triangle', 0.09, 620); this.noise(0.05, 0.06, 4200); }
  fireball() { this.tone(320, 0.22, 'sawtooth', 0.07, 900); this.noise(0.18, 0.07, 3000); }
  jump() { this.tone(260, 0.1, 'sine', 0.05, 480); }
  ko() { this.tone(520, 0.5, 'triangle', 0.14, 260); this.tone(780, 0.4, 'sine', 0.08, 390); }
  round() { this.tone(660, 0.12, 'square', 0.08); this.tone(990, 0.18, 'square', 0.08); }
  select() { this.tone(740, 0.06, 'sine', 0.08, 990); }
}
