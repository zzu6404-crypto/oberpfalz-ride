// OBERPFALZ RIDE – Autoradio mit echter, frei lizenzierter Musik.
// Alle Titel: Kevin MacLeod (incompetech.com), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
// Die MP3-Dateien liegen in public/radio/ (96 kbit/s, auf −15 LUFS angeglichen).

const STORE_KEY = 'oberpfalzride.radio.v1';

export const RADIO_CREDIT = 'Musik: Kevin MacLeod (incompetech.com) · CC BY 4.0';

export const STATIONS = [
  {
    id: 'oberpfalz', name: 'Radio Oberpfalz', freq: '88,4 MHz', kind: 'Rock',
    tracks: [
      { title: 'Big Rock', file: 'big-rock.mp3', sec: 231 },
      { title: 'Twisted', file: 'twisted.mp3', sec: 187 },
      { title: 'Exhilarate', file: 'exhilarate.mp3', sec: 145 },
    ],
  },
  {
    id: 'nachtfahrt', name: 'Nachtfahrt', freq: '101,6 MHz', kind: 'Synthwave & Electro',
    tracks: [
      { title: 'Brain Dance', file: 'brain-dance.mp3', sec: 215 },
      { title: 'Cloud Dancer', file: 'cloud-dancer.mp3', sec: 220 },
      { title: 'Newer Wave', file: 'newer-wave.mp3', sec: 175 },
    ],
  },
  {
    id: 'altstadtfunk', name: 'Altstadtfunk', freq: '92,3 MHz', kind: 'Funk & Jazz',
    tracks: [
      { title: 'Funky Chunk', file: 'funky-chunk.mp3', sec: 239 },
      { title: 'Rocket Power', file: 'rocket-power.mp3', sec: 154 },
      { title: 'Apero Hour', file: 'apero-hour.mp3', sec: 283 },
    ],
  },
];

const mod = (n, m) => ((n % m) + m) % m;

export class Radio {
  constructor() {
    this.stationIndex = 0;
    this.trackIndex = 0;
    this.enabled = true;
    this.audio = null;
    this.direct = false; // Notausgang ohne WebAudio-Bus (praktisch nie nötig)
    this.errorSkips = 0;
    this.listeners = new Set();
    this.loadPrefs();
  }

  loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (p && typeof p === 'object') {
        this.enabled = p.enabled !== false;
        const si = STATIONS.findIndex((s) => s.id === p.station);
        this.stationIndex = si >= 0 ? si : 0;
        const m = STATIONS[this.stationIndex].tracks.length;
        this.trackIndex = Number.isFinite(p.track) ? mod(Math.trunc(p.track), m) : 0;
      }
    } catch { /* localStorage gesperrt: Standardwerte */ }
  }

  savePrefs() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ enabled: this.enabled, station: this.station.id, track: this.trackIndex }));
    } catch { /* egal */ }
  }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const fn of this.listeners) { try { fn(this); } catch { /* egal */ } } }

  get station() { return STATIONS[this.stationIndex]; }
  get track() { return this.station.tracks[this.trackIndex]; }
  get ready() { return !!this.audio; }
  get playing() { return !!(this.audio && !this.audio.paused && !this.audio.ended); }

  trackUrl(track = this.track) { return new URL(`radio/${track.file}`, document.baseURI).href; }

  // Nach audio.init() aufrufen. Der Browser erlaubt Ton erst nach einer Nutzer-Geste.
  ensure(audio) {
    if (this.audio || !audio || !audio.ctx) return;
    const el = new Audio();
    el.preload = 'auto';
    el.addEventListener('ended', () => {
      if (!this.enabled) return;
      this.errorSkips = 0;
      this.trackIndex = mod(this.trackIndex + 1, this.station.tracks.length);
      this.savePrefs();
      this.loadCurrent(true);
    });
    el.addEventListener('error', () => {
      // Fehlende oder kaputte Datei: höchstens eine Runde weiterblättern, dann aus.
      if (!this.enabled) return;
      this.errorSkips++;
      if (this.errorSkips > this.station.tracks.length) {
        this.enabled = false; this.savePrefs(); this.emit(); return;
      }
      this.trackIndex = mod(this.trackIndex + 1, this.station.tracks.length);
      this.savePrefs();
      this.loadCurrent(true);
    });
    el.addEventListener('playing', () => { this.errorSkips = 0; this.emit(); });
    el.addEventListener('pause', () => this.emit());
    el.addEventListener('loadedmetadata', () => this.emit());
    try {
      const src = audio.ctx.createMediaElementSource(el);
      src.connect(audio.musicBus);
    } catch {
      // Ohne Anbindung an den Musik-Bus direkt abspielen; Lautstärke folgt dem Ton-Schalter.
      this.direct = true;
      el.volume = audio.muted ? 0 : 0.6;
    }
    this.audio = el;
    if (this.direct) el.volume = audio.muted ? 0 : 0.6;
    this.loadCurrent(false);
  }

  // Im Notausgang (direct) die Lautstärke an den Ton-Schalter anpassen.
  syncMute(audio) {
    if (this.direct && this.audio && audio) this.audio.volume = audio.muted || !this.enabled ? 0 : 0.6;
  }

  loadCurrent(play) {
    const el = this.audio;
    if (!el) return;
    el.src = this.trackUrl();
    el.load();
    if (play) this.startAudio();
    this.emit();
  }

  startAudio() {
    if (!this.audio || !this.enabled) return;
    const p = this.audio.play();
    if (p && p.catch) p.catch(() => this.emit());
  }

  // Ein/Aus-Zustand anwenden (nach „Losfahren“, Weiterfahren oder Ton-Schalter).
  apply() {
    if (!this.audio) { this.emit(); return; }
    if (this.enabled) this.startAudio();
    else this.audio.pause();
    this.emit();
  }

  setEnabled(on) {
    this.enabled = !!on;
    this.savePrefs();
    this.apply();
  }

  toggle() { this.setEnabled(!this.enabled); }

  setStation(index) {
    this.stationIndex = mod(index, STATIONS.length);
    this.trackIndex = 0;
    this.errorSkips = 0;
    this.enabled = true;
    this.savePrefs();
    if (this.audio) this.loadCurrent(true); else this.emit();
  }
  nextStation() { this.setStation(this.stationIndex + 1); }
  prevStation() { this.setStation(this.stationIndex - 1); }

  step(dir) {
    this.trackIndex = mod(this.trackIndex + dir, this.station.tracks.length);
    this.errorSkips = 0;
    this.enabled = true;
    this.savePrefs();
    if (this.audio) this.loadCurrent(true); else this.emit();
  }
  next() { this.step(1); }
  prev() { this.step(-1); }

  clock() {
    const a = this.audio;
    const t = a && Number.isFinite(a.currentTime) ? a.currentTime : 0;
    const d = a && Number.isFinite(a.duration) && a.duration > 0 ? a.duration : this.track.sec;
    return { t, d };
  }
}
