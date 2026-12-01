// Web Audio API Generative Sci-Fi Soundscape Engine
// Inspired by Active Theory's experiential audio design

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.analyser = null;
    this.noiseBuffer = null;
    this.droneNodes = null;
    this.isMuted = true;
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Master output gain (ambient drone + interactive HUD audio)
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);

      // Dedicated SFX bus so intro/ice shatter plays even while ambient drone starts muted
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.85, this.ctx.currentTime);

      // Realtime Analyser for visualizer HUD
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.85;

      this.masterGain.connect(this.analyser);
      this.sfxGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Prebuild 1.2s white noise buffer for realistic ice frost & shatter textures
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;

      this.initDrone();
      this.isInitialized = true;
    } catch (e) {
      console.warn("Web Audio initialization skipped:", e);
    }
  }

  async unlockAudio() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }
    return this.ctx.state === 'running';
  }

  isAudioRunning() {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  initDrone() {
    if (!this.ctx) return;

    // Dual detuned dark ambient oscillators
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(55, this.ctx.currentTime); // A1 note

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(82.4, this.ctx.currentTime); // E2 fifth

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(27.5, this.ctx.currentTime); // Sub A0

    // Lowpass filter for warm cinematic presence
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, this.ctx.currentTime);
    filter.Q.setValueAtTime(3.5, this.ctx.currentTime);

    // LFO to slowly sweep filter frequency (breathing drone)
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime); // Very slow 8.3s cycle
    lfoGain.gain.setValueAtTime(90, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    // Connect oscillators to filter and then to master
    const droneGain = this.ctx.createGain();
    droneGain.gain.setValueAtTime(0.45, this.ctx.currentTime);

    osc1.connect(filter);
    osc2.connect(filter);
    subOsc.connect(filter);
    filter.connect(droneGain);
    droneGain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    subOsc.start();
    lfo.start();

    this.droneNodes = { osc1, osc2, subOsc, lfo, filter };
  }

  toggleSound(forceState = null) {
    this.init();
    if (!this.ctx) return false;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const nextState = forceState !== null ? !forceState : !this.isMuted;
    this.isMuted = nextState;

    const targetGain = this.isMuted ? 0 : 0.65;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.35);

    if (!this.isMuted) {
      this.playWhoosh();
    }

    return !this.isMuted;
  }

  // Interactive high-tech UI chirp
  playBlip(freq = 1200) {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.04);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {}
  }

  // Deep resonant impact for clicks / selections
  playThud() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 0.18);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.24);
    } catch {}
  }

  // Atmospheric whoosh transition
  playWhoosh() {
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.4;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(200, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.2);
      filter.frequency.exponentialRampToValueAtTime(300, now + 0.4);
      filter.Q.setValueAtTime(4.0, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.start(now);
      noise.stop(now + 0.4);
    } catch {}
  }

  // Realistic freezing wind + frost crystallization crackles
  playIceFreeze() {
    try {
      this.init();
      if (!this.ctx || this.ctx.state !== 'running' || !this.sfxGain) return false;
      const now = this.ctx.currentTime;

      // 1. Cold frost air rush
      if (this.noiseBuffer) {
        const wind = this.ctx.createBufferSource();
        wind.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(650, now);
        filter.frequency.exponentialRampToValueAtTime(3400, now + 0.32);
        filter.frequency.exponentialRampToValueAtTime(1200, now + 1.05);
        filter.Q.setValueAtTime(2.2, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

        wind.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        wind.start(now);
        wind.stop(now + 1.15);

        // 2. Micro-crystallization snaps across the glass
        const crackOffsets = [0.02, 0.08, 0.15, 0.24, 0.34, 0.48, 0.63, 0.82];
        crackOffsets.forEach((off, idx) => {
          const tick = this.ctx.createBufferSource();
          tick.buffer = this.noiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2400 + idx * 360 + Math.random() * 500, now + off);
          bp.Q.setValueAtTime(4.5, now + off);

          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.22 - idx * 0.015, now + off);
          g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.032);

          tick.connect(bp);
          bp.connect(g);
          g.connect(this.sfxGain);
          tick.start(now + off, Math.random() * 0.4, 0.04);
        });
      }

      // 3. Deep ice-lock settle thud
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(92, now + 0.05);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.35);
      subGain.gain.setValueAtTime(0.22, now + 0.05);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      sub.connect(subGain);
      subGain.connect(this.sfxGain);
      sub.start(now + 0.05);
      sub.stop(now + 0.4);

      return true;
    } catch {
      return false;
    }
  }

  // Thick ice stress crack + deep glacial creak before shattering
  playIceCrack(intensity = 0.85) {
    try {
      this.init();
      if (!this.ctx || this.ctx.state !== 'running' || !this.sfxGain) return false;
      const now = this.ctx.currentTime;

      if (this.noiseBuffer) {
        [0, 0.028, 0.055].forEach((offset, i) => {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(
            i === 0 ? 1100 + Math.random() * 450 : i === 1 ? 2100 + Math.random() * 600 : 3200 + Math.random() * 700,
            now + offset
          );
          bp.Q.setValueAtTime(2.6, now + offset);

          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime((i === 0 ? 0.42 : i === 1 ? 0.28 : 0.18) * intensity, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.075);

          src.connect(bp);
          bp.connect(gain);
          gain.connect(this.sfxGain);
          src.start(now + offset, Math.random() * 0.4, 0.09);
        });
      }

      // Deep thick-ice tension creak / groan
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(185 + Math.random() * 65, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, now);
      gain.gain.setValueAtTime(0.2 * intensity, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);

      return true;
    } catch {
      return false;
    }
  }

  // Heavy thick-ice slab shatter + chunky falling ice impacts
  playIceShatter() {
    try {
      this.init();
      if (!this.ctx || this.ctx.state !== 'running' || !this.sfxGain) return false;
      const now = this.ctx.currentTime;

      // 1. Deep heavy slab fracture impact thud
      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(108, now);
      thud.frequency.exponentialRampToValueAtTime(27, now + 0.32);
      thudGain.gain.setValueAtTime(0.55, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      thud.connect(thudGain);
      thudGain.connect(this.sfxGain);
      thud.start(now);
      thud.stop(now + 0.36);

      // 2. Heavy multi-band thick-ice crunch + fracture snap
      if (this.noiseBuffer) {
        // Deep gritty ice crunch body
        const crunch = this.ctx.createBufferSource();
        crunch.buffer = this.noiseBuffer;
        const crunchFilter = this.ctx.createBiquadFilter();
        crunchFilter.type = 'bandpass';
        crunchFilter.frequency.setValueAtTime(580, now);
        crunchFilter.Q.setValueAtTime(0.75, now);
        const crunchGain = this.ctx.createGain();
        crunchGain.gain.setValueAtTime(0.54, now);
        crunchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        crunch.connect(crunchFilter);
        crunchFilter.connect(crunchGain);
        crunchGain.connect(this.sfxGain);
        crunch.start(now, 0, 0.45);

        // Mid-high crystalline snap (rich ice break without thin glass hiss)
        const snap = this.ctx.createBufferSource();
        snap.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1750, now);
        bp.Q.setValueAtTime(0.9, now);
        const snapGain = this.ctx.createGain();
        snapGain.gain.setValueAtTime(0.36, now);
        snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        snap.connect(bp);
        bp.connect(snapGain);
        snapGain.connect(this.sfxGain);
        snap.start(now, 0.1, 0.38);
      }

      // 3. Heavy tumbling thick-ice chunk clunks & secondary brittle knocks
      for (let i = 0; i < 12; i++) {
        const delay = 0.02 + i * 0.045 + Math.random() * 0.035;
        const baseFreq = 680 + Math.random() * 1850;
        const decay = 0.05 + Math.random() * 0.07;
        const vol = Math.max(0.03, 0.16 - i * 0.01);

        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const g = this.ctx.createGain();

        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(baseFreq, now + delay);
        osc2.frequency.setValueAtTime(baseFreq * 1.38, now + delay);

        g.gain.setValueAtTime(vol, now + delay);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + decay);

        osc1.connect(g);
        osc2.connect(g);
        g.connect(this.sfxGain);

        osc1.start(now + delay);
        osc2.start(now + delay);
        osc1.stop(now + delay + decay + 0.01);
        osc2.stop(now + delay + decay + 0.01);
      }

      return true;
    } catch {
      return false;
    }
  }

  // Returns array of 8 normalized frequency levels for the HUD visualizer
  getFrequencyData() {
    if (!this.analyser || this.isMuted) {
      return [0, 0, 0, 0, 0, 0, 0, 0];
    }
    const buffer = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(buffer);

    const bands = 8;
    const step = Math.floor(buffer.length / bands);
    const result = [];
    for (let i = 0; i < bands; i++) {
      let sum = 0;
      for (let j = 0; j < step; j++) {
        sum += buffer[i * step + j];
      }
      result.push((sum / step) / 255);
    }
    return result;
  }
}

export const audioEngine = new AudioEngine();
