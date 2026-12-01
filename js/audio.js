/* Tiny WebAudio engine: an Arabic-flavoured chase loop plus arcade SFX. */
(function () {
  'use strict';

  class GameAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.musicBus = null;
      this.sfxBus = null;
      this.noise = null;
      this.musicOn = false;
      this.timer = null;
      this.nextNote = 0;
      this.step = 0;
      this.muted = false;
      try { this.muted = localStorage.getItem('falawt-muted') === '1'; } catch (_) {}
    }

    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;
        this.master.connect(this.ctx.destination);

        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.knee.value = 22;
        compressor.ratio.value = 5;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.24;
        compressor.connect(this.master);

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = 0.3;
        this.musicBus.connect(compressor);

        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 0.72;
        this.sfxBus.connect(compressor);

        this.noise = this.makeNoise();
        this.timer = setInterval(() => this.schedule(), 90);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }

    makeNoise() {
      const length = Math.floor(this.ctx.sampleRate * 0.35);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.3 + white * 0.7;
        data[i] = last;
      }
      return buffer;
    }

    setMuted(value) {
      this.muted = value;
      if (this.master && this.ctx) {
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.linearRampToValueAtTime(value ? 0 : 0.72, this.ctx.currentTime + 0.08);
      }
      try { localStorage.setItem('falawt-muted', value ? '1' : '0'); } catch (_) {}
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    startMusic() {
      if (!this.ensure()) return;
      if (this.musicOn) return;
      this.musicOn = true;
      this.step = 0;
      this.nextNote = this.ctx.currentTime + 0.08;
      if (this.musicBus && this.ctx) {
        this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicBus.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        this.musicBus.gain.exponentialRampToValueAtTime(0.32, this.ctx.currentTime + 0.45);
      }
    }

    stopMusic() {
      this.musicOn = false;
      if (this.musicBus && this.ctx) {
        this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicBus.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.18);
      }
    }

    duckMusic(on) {
      if (!this.musicBus || !this.ctx) return;
      const target = on ? 0.1 : 0.32;
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicBus.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.18);
    }

    schedule() {
      if (!this.musicOn || !this.ctx || this.muted) return;
      const stepDur = 60 / 116 / 4;
      while (this.nextNote < this.ctx.currentTime + 0.22) {
        this.playStep(this.step, this.nextNote, stepDur);
        this.step = (this.step + 1) % 32;
        this.nextNote += stepDur;
      }
    }

    playStep(step, time, dur) {
      const s = step % 16;
      if (s === 0 || s === 3 || s === 8 || s === 11) this.kick(time, s === 8 ? 1 : 0.74);
      if (s % 2 === 0) this.hat(time, s % 4 === 0 ? 0.028 : 0.016);
      if (s === 4 || s === 12) this.clap(time);
      if (s === 7 || s === 14) this.hat(time, 0.011, true);

      const bassNotes = [73.42, 73.42, 110, 73.42, 87.31, 73.42, 98, 110];
      if (s % 2 === 0) {
        const freq = bassNotes[(step >> 1) % bassNotes.length];
        this.tone(freq, time, dur * 1.45, 'sawtooth', 0.055, 420, this.musicBus);
      }

      const hijaz = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16];
      const melodyPattern = [0, -1, 2, -1, 1, -1, 4, -1, 3, -1, 5, -1, 4, 2, 1, -1];
      const idx = melodyPattern[s];
      if (idx >= 0) {
        const flourish = step > 15 ? 1 : 0;
        const note = hijaz[(idx + flourish) % hijaz.length] * (step > 23 ? 1.5 : 1);
        this.tone(note, time, dur * 0.7, 'triangle', 0.05, 2400, this.musicBus, true);
      }
    }

    kick(time, gain) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(46, time + 0.13);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(0.16 * gain + 0.001, time + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);
      osc.connect(g).connect(this.musicBus);
      osc.start(time);
      osc.stop(time + 0.2);
    }

    hat(time, gain, open) {
      if (!this.ctx || !this.noise) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 6500;
      const g = this.ctx.createGain();
      const len = open ? 0.16 : 0.045;
      g.gain.setValueAtTime(gain, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + len);
      src.connect(filter).connect(g).connect(this.musicBus);
      src.start(time);
      src.stop(time + len + 0.02);
    }

    clap(time) {
      if (!this.ctx || !this.noise) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1500;
      filter.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(0.05, time + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
      src.connect(filter).connect(g).connect(this.musicBus);
      src.start(time);
      src.stop(time + 0.15);
    }

    tone(freq, time, length, type, volume, cutoff, destination, pluck) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, time);
      if (pluck) filter.frequency.exponentialRampToValueAtTime(Math.max(300, cutoff * 0.38), time + length);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
      osc.connect(filter).connect(gain).connect(destination || this.sfxBus);
      osc.start(time);
      osc.stop(time + length + 0.02);
    }

    sfx(name, value) {
      if (this.muted) return;
      if (!this.ensure()) return;
      const t = this.ctx.currentTime + 0.005;
      if (name === 'coin') {
        const base = 720 + Math.min(480, (value || 0) * 28);
        this.tone(base, t, 0.09, 'triangle', 0.13, 6000, this.sfxBus);
        this.tone(base * 1.5, t + 0.045, 0.12, 'sine', 0.1, 7000, this.sfxBus);
      } else if (name === 'jump') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(170, t);
        osc.frequency.exponentialRampToValueAtTime(540, t + 0.19);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.07, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(g).connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + 0.24);
      } else if (name === 'slide') {
        if (!this.noise) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noise;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1600, t);
        filter.frequency.exponentialRampToValueAtTime(420, t + 0.35);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.045, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        src.connect(filter).connect(g).connect(this.sfxBus);
        src.start(t);
        src.stop(t + 0.4);
      } else if (name === 'hit') {
        this.tone(105, t, 0.26, 'sawtooth', 0.18, 540, this.sfxBus);
        if (this.noise) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noise;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 900;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.11, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
          src.connect(filter).connect(g).connect(this.sfxBus);
          src.start(t);
          src.stop(t + 0.26);
        }
      } else if (name === 'power') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, t + i * 0.065, 0.22, 'sine', 0.1, 8000, this.sfxBus));
      } else if (name === 'over') {
        [392, 349.23, 293.66, 220].forEach((f, i) => this.tone(f, t + i * 0.17, 0.38, 'triangle', 0.11, 2200, this.sfxBus));
      } else if (name === 'whoosh') {
        if (!this.noise) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noise;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(700, t);
        filter.frequency.exponentialRampToValueAtTime(2600, t + 0.13);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.025, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        src.connect(filter).connect(g).connect(this.sfxBus);
        src.start(t);
        src.stop(t + 0.18);
      } else if (name === 'record') {
        [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => this.tone(f, t + i * 0.1, 0.36, 'triangle', 0.11, 9000, this.sfxBus, true));
      }
    }
  }

  window.GameAudio = GameAudio;
})();
