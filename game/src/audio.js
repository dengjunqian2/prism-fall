// The synthesised sound bank: every sound is made with the Web Audio API,
// nothing is loaded. Audio starts only after the player's first key press
// or click, as browsers require. M toggles mute.

export function createAudio() {
  let context = null;
  let master = null;
  let padOsc = null;
  let padOsc2 = null;
  let padGain = null;
  let muted = false;
  let started = false;

  /** Create the context on the first user gesture; safe to call any time. */
  function ensure() {
    if (started) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      started = true;
      startPad();
      return true;
    } catch {
      return false;
    }
  }

  /** A soft background pad: two detuned sines, barely there, whose pitch rises slightly with the wave. */
  function startPad() {
    padGain = context.createGain();
    padGain.gain.value = 0.035;
    padGain.connect(master);
    padOsc = context.createOscillator();
    padOsc.type = 'sine';
    padOsc.frequency.value = 110;
    padOsc2 = context.createOscillator();
    padOsc2.type = 'sine';
    padOsc2.frequency.value = 110 * 1.5;
    padOsc.connect(padGain);
    padOsc2.connect(padGain);
    padOsc.start();
    padOsc2.start();
  }

  function setWave(wave) {
    if (!started || !padOsc) return;
    const base = 110 * (1 + (wave - 1) * 0.04);
    padOsc.frequency.setTargetAtTime(base, context.currentTime, 0.4);
    padOsc2.frequency.setTargetAtTime(base * 1.5, context.currentTime, 0.4);
  }

  /** One short tone: a sine or triangle blip with a quick decay. */
  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!started) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** A low thud: a sine dropping fast in pitch. */
  function thud() {
    if (!started) return;
    tone(140, 0.22, 'sine', 0.5, 0, 55);
  }

  return {
    ensure,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    setWave,
    /** The catch blip, its pitch climbing with the streak. */
    catch(streak) {
      const base = 520 * (1 + Math.min(streak, 24) * 0.022);
      tone(base, 0.12, 'sine', 0.35, 0, base * 1.4);
    },
    /** A two-note gold chime. */
    gold() {
      tone(1046, 0.16, 'triangle', 0.4);
      tone(1568, 0.28, 'triangle', 0.35, 0.09);
    },
    /** A low buzz for a wrong-colour or void catch. */
    buzz() {
      if (!started) return;
      const t0 = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, t0);
      osc.frequency.setValueAtTime(82, t0 + 0.18);
      gain.gain.setValueAtTime(0.3, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.32);
    },
    /** A thud for a missed matching shard. */
    miss() {
      thud();
    },
    /** A three-note arpeggio on a wave rise. */
    wave() {
      tone(523, 0.12, 'triangle', 0.32);
      tone(659, 0.12, 'triangle', 0.32, 0.08);
      tone(784, 0.2, 'triangle', 0.32, 0.16);
    },
    /** A four-note descent on game over. */
    over() {
      tone(392, 0.18, 'triangle', 0.35);
      tone(330, 0.18, 'triangle', 0.35, 0.16);
      tone(262, 0.18, 'triangle', 0.35, 0.32);
      tone(196, 0.34, 'triangle', 0.35, 0.48);
    },
    /** A short click on a colour cycle. */
    cycle() {
      tone(880, 0.05, 'square', 0.12);
    },
    /** A three-note jingle on start. */
    start() {
      tone(523, 0.1, 'triangle', 0.3);
      tone(659, 0.1, 'triangle', 0.3, 0.07);
      tone(880, 0.18, 'triangle', 0.3, 0.14);
    },
  };
}
