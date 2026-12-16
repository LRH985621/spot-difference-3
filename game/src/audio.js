// Second Lantern — sound with no files. A music-box loop and every effect
// are synthesized with WebAudio oscillators, started on the first click
// (browsers insist), and muted with M. Nothing is fetched, ever.

const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
const LULLABY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.step = 0;
    this.timer = null;
  }

  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startMusicBox();
  }

  tone(freq, when, length, type = 'sine', volume = 0.16) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(gain).connect(this.master);
    osc.start(when);
    osc.stop(when + length + 0.05);
  }

  startMusicBox() {
    if (this.timer) return;
    const tick = () => {
      if (!this.ctx) return;
      const note = LULLABY[this.step % LULLABY.length];
      this.step++;
      if (note >= 0 && !this.muted) {
        const now = this.ctx.currentTime;
        this.tone(SCALE[note], now, 1.1, 'sine', 0.07);
        this.tone(SCALE[note] * 2, now, 0.5, 'sine', 0.02);
        if (this.step % 4 === 0) this.tone(SCALE[note] / 2, now, 1.6, 'triangle', 0.05);
      }
      this.timer = setTimeout(tick, 460);
    };
    tick();
  }

  found(combo) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const rung = SCALE[Math.min(combo, SCALE.length - 1)];
    this.tone(rung, now, 0.7, 'sine', 0.2);
    this.tone(rung * 1.5, now + 0.07, 0.7, 'sine', 0.14);
    this.tone(rung * 2, now + 0.14, 0.9, 'sine', 0.1);
  }

  wrong() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(140, now, 0.22, 'square', 0.06);
    this.tone(98, now + 0.05, 0.3, 'triangle', 0.12);
  }

  hint() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(880, now, 0.4, 'sine', 0.1);
    this.tone(1174.66, now + 0.12, 0.6, 'sine', 0.1);
  }

  clear(stars) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 2, 4, 7].slice(0, 2 + stars).forEach((n, i) => {
      this.tone(SCALE[n], now + i * 0.16, 1.2, 'sine', 0.18);
    });
  }

  tick() {
    if (!this.ctx) return;
    this.tone(1568, this.ctx.currentTime, 0.08, 'sine', 0.05);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
