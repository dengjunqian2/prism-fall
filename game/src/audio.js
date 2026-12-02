// Every sound is synthesised with the Web Audio API. Audio only starts
// after the player's first key press or click (browsers require a gesture).
export class AudioBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.padNodes = null;
    this.padWave = 1;
  }

  ensure() {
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

  tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  // Catch blip; the pitch climbs with the streak.
  blip(streak) {
    const f = Math.min(440 + streak * 28, 1180);
    this.tone(f, 0.09, 'sine', 0.22, 0, f * 1.5);
  }

  gold() {
    this.tone(880, 0.12, 'sine', 0.25);
    this.tone(1318, 0.22, 'sine', 0.25, 0.09);
  }

  wrong() {
    this.tone(120, 0.18, 'sawtooth', 0.22, 0, 70);
  }

  miss() {
    this.tone(95, 0.22, 'sine', 0.3, 0, 55);
  }

  waveUp() {
    this.tone(523, 0.1, 'triangle', 0.2);
    this.tone(659, 0.1, 'triangle', 0.2, 0.09);
    this.tone(784, 0.18, 'triangle', 0.22, 0.18);
  }

  gameOver() {
    this.tone(392, 0.16, 'triangle', 0.22);
    this.tone(330, 0.16, 'triangle', 0.22, 0.14);
    this.tone(262, 0.16, 'triangle', 0.22, 0.28);
    this.tone(196, 0.3, 'triangle', 0.24, 0.42);
  }

  click() {
    this.tone(1250, 0.035, 'square', 0.08);
  }

  startJingle() {
    this.tone(523, 0.1, 'triangle', 0.2);
    this.tone(659, 0.1, 'triangle', 0.2, 0.09);
    this.tone(784, 0.2, 'triangle', 0.22, 0.18);
  }

  // A soft background pad whose pitch rises slightly with the wave.
  startPad() {
    if (!this.ctx || this.padNodes) return;
    const g = this.ctx.createGain();
    g.gain.value = 0.035;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 700;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    o1.type = 'sine';
    o2.type = 'sine';
    o1.frequency.value = 110;
    o2.frequency.value = 164.81;
    o1.connect(filt);
    o2.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    o1.start();
    o2.start();
    this.padNodes = { o1, o2, g };
  }

  setWave(wave) {
    if (!this.padNodes || wave === this.padWave) return;
    this.padWave = wave;
    const lift = 1 + (wave - 1) * 0.03;
    const t = this.ctx.currentTime;
    this.padNodes.o1.frequency.linearRampToValueAtTime(110 * lift, t + 1.5);
    this.padNodes.o2.frequency.linearRampToValueAtTime(164.81 * lift, t + 1.5);
  }
}
