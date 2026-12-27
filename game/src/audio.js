// NEON RIDE – Ton komplett aus WebAudio (kein externes Material).
// Motor: Oszillatoren mit Filter, Wind: Rauschen, SFX: kurze Synth-Töne, Musik: Synthwave-Loop.

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this.started = false;
    this.musicTimer = null;
    this.step = 0;
    this.nextNoteTime = 0;
  }

  // Muss nach einer echten Nutzer-Geste aufgerufen werden.
  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    this.started = true;
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(ctx.destination);

    // Busse
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.9;
    this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.22;
    this.musicBus.connect(this.master);

    // Rausch-Puffer (Wind, Reifen, Boost)
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Motor (wird pro Fahrzeug umgeschaltet)
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 400;
    this.engineFilter.Q.value = 2;
    this.osc1 = ctx.createOscillator();
    this.osc1.type = 'sawtooth';
    this.osc1.frequency.value = 60;
    this.osc2 = ctx.createOscillator();
    this.osc2.type = 'square';
    this.osc2.frequency.value = 120;
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    this.osc1.connect(this.engineFilter);
    this.osc2.connect(g2).connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain).connect(this.master);
    this.osc1.start();
    this.osc2.start();
    this.engineKind = 'moto';

    // Wind / Reifen
    this.windSrc = ctx.createBufferSource();
    this.windSrc.buffer = this.noiseBuf;
    this.windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 500;
    this.windFilter.Q.value = 0.8;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windSrc.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.windSrc.start();

    this.startMusic();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  setMusic(on) {
    this.musicOn = on;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(on ? 0.22 : 0, this.ctx.currentTime, 0.1);
  }

  // kind: 'scooter' | 'moto' | 'electric'
  setEngineKind(kind) {
    this.engineKind = kind;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (kind === 'scooter') {
      this.osc1.type = 'triangle';
      this.osc2.type = 'sawtooth';
      this.engineFilter.type = 'bandpass';
      this.engineFilter.Q.value = 3.5;
      this.osc1.frequency.setTargetAtTime(180, t, 0.05);
    } else if (kind === 'electric') {
      this.osc1.type = 'sine';
      this.osc2.type = 'triangle';
      this.engineFilter.type = 'lowpass';
      this.engineFilter.Q.value = 1.2;
      this.osc1.frequency.setTargetAtTime(140, t, 0.05);
    } else {
      this.osc1.type = 'sawtooth';
      this.osc2.type = 'square';
      this.engineFilter.type = 'lowpass';
      this.engineFilter.Q.value = 2.5;
      this.osc1.frequency.setTargetAtTime(55, t, 0.05);
    }
  }

  // Wird jeden Frame aufgerufen. speedRatio 0..1+, throttle 0..1, boost 0..1, grounded
  updateEngine(speedRatio, throttle, boost, grounded) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const r = Math.max(0, Math.min(1.4, speedRatio));
    const kind = this.engineKind;
    let f1, f2, cutoff, vol;
    if (kind === 'scooter') {
      f1 = 170 + r * 620 + boost * 180;
      f2 = f1 * 2.01;
      cutoff = 500 + r * 1800 + throttle * 500;
      vol = 0.045 + throttle * 0.05 + r * 0.03;
    } else if (kind === 'electric') {
      f1 = 130 + r * 760 + boost * 240;
      f2 = f1 * 1.5;
      cutoff = 900 + r * 3200;
      vol = 0.05 + throttle * 0.04 + r * 0.03;
    } else {
      // Gangwechsel-Feeling: Sägezahn-Rampe mit drei Stufen
      const gear = Math.min(5, Math.floor(r * 5));
      const inGear = r * 5 - gear;
      f1 = 48 + inGear * 95 + gear * 14 + boost * 30;
      f2 = f1 * 2;
      cutoff = 260 + r * 1500 + throttle * 500;
      vol = 0.06 + throttle * 0.07 + r * 0.04;
    }
    this.osc1.frequency.setTargetAtTime(f1, t, 0.035);
    this.osc2.frequency.setTargetAtTime(f2, t, 0.035);
    this.engineFilter.frequency.setTargetAtTime(cutoff, t, 0.05);
    this.engineGain.gain.setTargetAtTime(grounded ? vol : vol * 1.35, t, 0.06);
    this.windFilter.frequency.setTargetAtTime(380 + r * 1400, t, 0.08);
    this.windGain.gain.setTargetAtTime(r * 0.11 + boost * 0.05, t, 0.1);
  }

  silenceEngine() {
    if (!this.ctx) return;
    this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }

  tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null, bus = null, pan = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    let out = g;
    if (pan && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = pan; g.connect(pn); out = pn; }
    out.connect(bus || this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  noise(dur, freq, q, vol, when = 0, type = 'bandpass', pan = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let out = g;
    if (pan && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = pan; g.connect(pn); out = pn; }
    else if (pan && typeof ctx.createPanner === 'function') { /* kein StereoPanner: mono */ }
    src.connect(f).connect(g);
    out.connect(this.sfxBus);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.03);
  }

  click() { this.tone(660, 0.06, 'square', 0.08); }
  pickup() { this.tone(880, 0.1, 'sine', 0.18); this.tone(1320, 0.16, 'sine', 0.16, 0.07); }
  success() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.2, i * 0.1)); }
  fail() { this.tone(260, 0.3, 'sawtooth', 0.14, 0, 130); }
  crash(power = 1) { this.noise(0.22, 220, 0.7, 0.35 * power, 0, 'lowpass'); this.tone(90, 0.22, 'sine', 0.3 * power, 0, 40); }
  jump() { this.tone(300, 0.18, 'triangle', 0.14, 0, 720); }
  land() { this.noise(0.16, 160, 0.6, 0.28, 0, 'lowpass'); this.tone(70, 0.18, 'sine', 0.24, 0, 38); }
  boost() { this.noise(0.35, 1500, 1.4, 0.22); this.tone(220, 0.35, 'sawtooth', 0.1, 0, 660); }
  horn() { this.tone(420, 0.32, 'square', 0.12); this.tone(530, 0.32, 'square', 0.1); }
  // 3D-Audio (Block B #19): Positions-Sound für Trümmer/Unfall – Lautstärke und Stereo-Pan aus der Entfernung
  // listener: { x, z, yaw } (Spieler), src: { x, z } – gibt { vol, pan } zurück; abgemischt über echte Busse
  crashAt(sx, sz, listener, power = 1) {
    const dx = sx - listener.x, dz = sz - listener.z;
    const d = Math.hypot(dx, dz);
    const vol = Math.max(0, 1 - d / 60) * power;
    if (vol < 0.03 || !this.ctx) return;
    const rx = Math.cos(listener.yaw), rz = -Math.sin(listener.yaw);
    const pan = Math.max(-1, Math.min(1, (dx * rx + dz * rz) / Math.max(1, d)));
    this.noise(0.16, 300, 0.8, 0.22 * vol, 0, 'bandpass', pan);
    this.tone(120, 0.12, 'triangle', 0.12 * vol, 0, 60, null, pan);
  }
  levelUp() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.12, i * 0.09)); }

  // ── Musik: einfacher Synthwave-Loop, 112 BPM, A-Moll ──
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.nextNoteTime = this.ctx.currentTime + 0.2;
    this.step = 0;
    const spb = 60 / 112 / 2; // Achtelnoten
    const bass = [45, 45, 48, 45, 45, 45, 52, 50, 41, 41, 45, 41, 41, 41, 48, 47]; // MIDI
    const arp = [69, 72, 76, 72, 69, 76, 72, 76, 65, 69, 72, 69, 67, 71, 74, 71];
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const schedule = () => {
      if (!this.ctx) return;
      while (this.nextNoteTime < this.ctx.currentTime + 0.25) {
        const s = this.step % 16;
        const t = this.nextNoteTime;
        const when = Math.max(0, t - this.ctx.currentTime);
        // Bass
        this.tone(mtof(bass[s]), spb * 0.9, 'sawtooth', 0.5, when, null, this.musicBus);
        const f = this.ctx.createBiquadFilter();
        // Arp (jede zweite Achtel)
        if (s % 2 === 0) this.tone(mtof(arp[s]), spb * 0.8, 'square', 0.12, when, null, this.musicBus);
        // Pad-Akkord auf 0 und 8
        if (s === 0 || s === 8) {
          const root = [57, 53][s === 0 ? 0 : 1];
          [0, 3, 7].forEach((iv) => this.tone(mtof(root + iv), spb * 7, 'triangle', 0.1, when, null, this.musicBus));
        }
        // Kick
        if (s % 4 === 0) this.tone(120, 0.16, 'sine', 0.55, when, 42, this.musicBus);
        // Hi-Hat
        if (s % 2 === 1) this.noise(0.04, 8000, 1.2, 0.12, when, 'highpass');
        this.nextNoteTime += spb;
        this.step++;
      }
      void f;
    };
    this.musicTimer = setInterval(schedule, 90);
  }
}
