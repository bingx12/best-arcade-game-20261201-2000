// STARLIGHT SALVAGE — synthesized sound.
// Every sound is built from oscillators and noise buffers at run time; the
// game ships no audio files. Music is a small step sequencer: a bass pulse
// plus a sparse arpeggio that follows the wave number.

import { AUDIO } from './config.js';

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicTimer = null;
    this.step = 0;
    this.muted = false;
    // Bass line in A minor; the arpeggio climbs as waves rise.
    this.bassNotes = [45, 45, 48, 43, 45, 45, 50, 52];
    this.arpNotes = [69, 72, 76, 79, 81, 79, 76, 72];
  }

  // Browsers require a user gesture before audio starts; call from the
  // first key/click handler and everything after it just works.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = AUDIO.master;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : AUDIO.master;
    return this.muted;
  }

  _tone({ type = 'sine', from = 440, to = null, dur = 0.15, vol = 0.5, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise({ dur = 0.3, vol = 0.5, lowpass = 1200, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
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
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  laser() {
    this._tone({ type: 'square', from: 880, to: 220, dur: 0.09, vol: 0.16 });
  }

  explosion(big = false) {
    this._noise({ dur: big ? 0.6 : 0.3, vol: big ? 0.7 : 0.4, lowpass: big ? 900 : 1600 });
    this._tone({ type: 'sine', from: big ? 120 : 160, to: 30, dur: big ? 0.5 : 0.25, vol: 0.5 });
  }

  pickup(combo = 1) {
    // The pickup chirp climbs a semitone per combo step: the ear hears the streak.
    const base = 660 * Math.pow(2, Math.min(combo, 8) / 12);
    this._tone({ type: 'sine', from: base, to: base * 1.5, dur: 0.12, vol: 0.3 });
    this._tone({ type: 'sine', from: base * 1.5, to: base * 2, dur: 0.1, vol: 0.18, when: 0.05 });
  }

  hit() {
    this._noise({ dur: 0.25, vol: 0.5, lowpass: 700 });
    this._tone({ type: 'sawtooth', from: 220, to: 55, dur: 0.3, vol: 0.4 });
  }

  dash() {
    this._noise({ dur: 0.18, vol: 0.25, lowpass: 3200 });
  }

  powerup() {
    [523, 659, 784, 1047].forEach((f, i) => this._tone({ type: 'triangle', from: f, dur: 0.14, vol: 0.25, when: i * 0.06 }));
  }

  waveHorn() {
    this._tone({ type: 'sawtooth', from: 110, to: 110, dur: 0.4, vol: 0.25 });
    this._tone({ type: 'sawtooth', from: 165, to: 165, dur: 0.4, vol: 0.2, when: 0.02 });
    this._tone({ type: 'sine', from: 440, to: 660, dur: 0.3, vol: 0.2, when: 0.35 });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this._tone({ type: 'triangle', from: f, dur: 0.35, vol: 0.3, when: i * 0.22 }));
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const stepDur = 60 / AUDIO.musicBpm / 2; // eighth notes
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const i = this.step % 8;
      const bass = midiToFreq(this.bassNotes[i]);
      this._tone({ type: 'triangle', from: bass, dur: stepDur * 1.8, vol: 0.22 });
      if (this.step % 2 === 0) {
        const arp = midiToFreq(this.arpNotes[(this.step / 2) % 8 | 0] + 12);
        this._tone({ type: 'sine', from: arp, dur: stepDur, vol: 0.07 });
      }
      this.step++;
    }, stepDur * 1000);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
