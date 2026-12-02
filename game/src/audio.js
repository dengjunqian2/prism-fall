// Synthesised sound bank (Web Audio API, no assets). Audio starts only
// after the player's first key press or click. M toggles mute.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.padNodes = null;
    this.padBase = 110; // pad root frequency, rises slightly with the wave.
  }

  // Call from the first user gesture.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Catch blip; pitch climbs with the streak.
  catchBlip(streak) {
    const f = 520 * Math.pow(1.045, Math.min(streak, 24));
    this._tone(f, 0.12, 'sine', 0.32);
    this._tone(f * 2, 0.08, 'triangle', 0.1);
  }

  goldChime() {
    this._tone(1046, 0.16, 'sine', 0.3);
    this._tone(1568, 0.28, 'sine', 0.28, 0.09);
  }

  wrongBuzz() {
    this._tone(140, 0.28, 'sawtooth', 0.3, 0, 70);
  }

  missThud() {
    this._tone(90, 0.22, 'sine', 0.42, 0, 45);
  }

  waveArpeggio() {
    [523, 659, 784].forEach((f, i) => this._tone(f, 0.14, 'triangle', 0.25, i * 0.07));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this._tone(f, 0.24, 'triangle', 0.26, i * 0.13));
  }

  cycleClick() {
    this._tone(880, 0.05, 'square', 0.12);
  }

  startJingle() {
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.12, 'triangle', 0.22, i * 0.06));
  }

  // Soft background pad: two detuned sines through a lowpass. Its root
  // rises a semitone every two waves; keep it subtle and muteable.
  startPad() {
    if (!this.ctx || this.padNodes) return;
    const g = this.ctx.createGain();
    g.gain.value = 0.045;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    o1.type = 'sine';
    o2.type = 'sine';
    o1.frequency.value = this.padBase;
    o2.frequency.value = this.padBase * 1.5;
    o1.connect(filter);
    o2.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    o1.start();
    o2.start();
    this.padNodes = { o1, o2, g };
  }

  setWave(wave) {
    const f = this.padBase * Math.pow(2, Math.floor((wave - 1) / 2) / 12);
    if (this.padNodes && this.ctx) {
      this.padNodes.o1.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.4);
      this.padNodes.o2.frequency.setTargetAtTime(f * 1.5, this.ctx.currentTime, 0.4);
    }
  }

  stopPad() {
    if (!this.padNodes) return;
    try {
      this.padNodes.o1.stop();
      this.padNodes.o2.stop();
    } catch (e) {
      /* already stopped */
    }
    this.padNodes.g.disconnect();
    this.padNodes = null;
  }
}
