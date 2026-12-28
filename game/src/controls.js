// OBERPFALZ RIDE – Steuerung: Tastenbelegung, Touch-Knöpfe, Lenkung (Knöpfe / Handy neigen / Lenkrad) und Gamepad.
// Einstellungen liegen in localStorage unter einem eigenen Schlüssel (getrennt vom Spielstand).
const STORE_KEY = 'oberpfalzride.controls.v1';

// Aktionen: id, Beschriftung, Art (hold = gedrückt halten, tap = einmal drücken), Standardtasten, Touch-Text + Klasse
export const ACTIONS = [
  { id: 'gas', label: 'Gas', kind: 'hold', def: ['KeyW', 'ArrowUp'], touch: 'Gas', cls: 'tbtn-gas' },
  { id: 'brake', label: 'Bremse / Rückwärts', short: 'Bremse', kind: 'hold', def: ['KeyS', 'ArrowDown'], touch: 'Bremse', cls: 'tbtn-brake' },
  { id: 'left', label: 'Links lenken', short: 'Links', kind: 'hold', def: ['KeyA', 'ArrowLeft'], touch: '‹', cls: 'tbtn-steer' },
  { id: 'right', label: 'Rechts lenken', short: 'Rechts', kind: 'hold', def: ['KeyD', 'ArrowRight'], touch: '›', cls: 'tbtn-steer' },
  { id: 'drift', label: 'Drift (Handbremse)', short: 'Drift', kind: 'hold', def: ['Space'], touch: 'Drift', cls: 'tbtn-small' },
  { id: 'boost', label: 'Boost', kind: 'hold', def: ['ShiftLeft', 'ShiftRight'], touch: 'Boost', cls: 'tbtn-small' },
  { id: 'interact', label: 'Auftrag starten', short: 'Auftrag', kind: 'tap', def: ['KeyE'], touch: 'Auftrag', cls: 'tbtn-tiny' },
  { id: 'garage', label: 'Garage', kind: 'tap', def: ['KeyV'], touch: 'Garage', cls: 'tbtn-tiny' },
  { id: 'camera', label: 'Kamera wechseln', short: 'Kamera', kind: 'tap', def: ['KeyC'], touch: 'Kamera', cls: 'tbtn-tiny' },
  { id: 'map', label: 'Stadtkarte', short: 'Karte', kind: 'tap', def: ['KeyK'], touch: 'Karte', cls: 'tbtn-tiny' },
  { id: 'light', label: 'Licht (Abend / Mittag / Nacht)', short: 'Licht', kind: 'tap', def: ['KeyN'], touch: 'Licht', cls: 'tbtn-tiny' },
  { id: 'lookmode', label: 'Optik (Echt / GTA-Stil)', short: 'Optik', kind: 'tap', def: ['KeyG'], touch: 'Optik', cls: 'tbtn-tiny' },
  { id: 'horn', label: 'Hupe', kind: 'tap', def: ['KeyH'], touch: 'Hupe', cls: 'tbtn-tiny' },
  { id: 'reset', label: 'Zurücksetzen auf die Straße', short: 'Reset', kind: 'tap', def: ['KeyR'], touch: 'Reset', cls: 'tbtn-tiny' },
  { id: 'mute', label: 'Ton an/aus', short: 'Ton', kind: 'tap', def: ['KeyM'], touch: 'Ton', cls: 'tbtn-tiny' },
  { id: 'pause', label: 'Pause', kind: 'tap', def: ['KeyP'], touch: 'Pause', cls: 'tbtn-tiny' },
];
export const ACTION_BY_ID = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

// Touch-Standard: welche Knöpfe an sind und wo sie sitzen (x/y als Anteil 0…1 vom Bildschirm)
export const TOUCH_DEFAULT_ON = ['left', 'right', 'gas', 'brake', 'boost', 'drift', 'interact', 'garage', 'camera', 'map'];
export const TOUCH_DEFAULT_POS = {
  left: { x: 0.07, y: 0.45 }, right: { x: 0.175, y: 0.45 },
  boost: { x: 0.83, y: 0.36 }, drift: { x: 0.93, y: 0.36 },
  brake: { x: 0.83, y: 0.56 }, gas: { x: 0.93, y: 0.56 },
  interact: { x: 0.36, y: 0.91 }, garage: { x: 0.44, y: 0.91 }, camera: { x: 0.52, y: 0.91 }, map: { x: 0.60, y: 0.91 },
  light: { x: 0.68, y: 0.91 }, horn: { x: 0.72, y: 0.72 }, reset: { x: 0.72, y: 0.45 }, mute: { x: 0.76, y: 0.91 }, pause: { x: 0.84, y: 0.91 },
};
export const STEER_MODES = [
  { id: 'buttons', label: 'Knöpfe' },
  { id: 'tilt', label: 'Handy neigen' },
  { id: 'wheel', label: 'Lenkrad' },
];
export const PAD_HELP = 'Linker Stick oder Steuerkreuz lenken · RT Gas · LT Bremse · A (Kreuz) Drift · X oder RB Boost · Y Auftrag · LB Kamera · Steuerkreuz hoch Garage · Zurück-Taste Karte · Start Pause · R3 Hupe.';

// Gamepad: Standardbelegung (Xbox-Namen; PlayStation: A=Kreuz, X=Quadrat, Y=Dreieck, LB=L1, RB=R1, Zurück=Share, Start=Options)
const PAD_TAPS = { 3: 'interact', 12: 'garage', 4: 'camera', 8: 'map', 13: 'light', 11: 'horn', 10: 'reset', 9: 'pause' };

const KEY_LABEL = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Leertaste', Escape: 'Esc', Tab: 'Tab', Enter: 'Enter',
  ShiftLeft: 'Shift links', ShiftRight: 'Shift rechts', ControlLeft: 'Strg links', ControlRight: 'Strg rechts', AltLeft: 'Alt links', AltRight: 'Alt rechts',
  Backspace: 'Rücktaste', CapsLock: 'Feststelltaste', Delete: 'Entf', Home: 'Pos1', End: 'Ende', PageUp: 'Bild ↑', PageDown: 'Bild ↓', Insert: 'Einfg',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', NumpadDecimal: 'Num ,', NumpadEnter: 'Num Enter',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Minus: '-', Equal: '+', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Backquote: '`',
};
export function keyLabel(code) {
  if (!code) return '';
  if (KEY_LABEL[code]) return KEY_LABEL[code];
  if (/^Key([A-Z])$/.test(code)) return code.slice(3);
  if (/^Digit([0-9])$/.test(code)) return code.slice(5);
  if (/^Numpad([0-9])$/.test(code)) return 'Num ' + code.slice(6);
  return code;
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function defaultBindings() {
  const out = {};
  for (const a of ACTIONS) out[a.id] = a.def.slice();
  return out;
}
function defaultTouch() {
  const out = {};
  for (const a of ACTIONS) {
    const p = TOUCH_DEFAULT_POS[a.id] || { x: 0.5, y: 0.78 };
    out[a.id] = { x: p.x, y: p.y, on: TOUCH_DEFAULT_ON.includes(a.id) };
  }
  return out;
}
function shortPadName(id) {
  const s = String(id || 'Gamepad');
  const m = s.match(/^([^(]+?)\s*\(/);
  let name = m ? m[1].trim() : s.split(/\s+/).slice(0, 3).join(' ');
  if (/xbox/i.test(s) && /360|one|series/i.test(s)) name = 'Xbox-Controller';
  else if (/dualsense/i.test(s)) name = 'PlayStation 5 Controller';
  else if (/dualshock/i.test(s)) name = 'PlayStation 4 Controller';
  if (name.length > 34) name = name.slice(0, 32) + '…';
  return name;
}
function lateralAngle(e) {
  // Handy quer gehalten: seitliches Kippen ist beta statt gamma
  let ang = 0;
  try { ang = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0); } catch { ang = 0; }
  ang = ((ang % 360) + 360) % 360;
  const g = typeof e.gamma === 'number' ? e.gamma : 0;
  const b = typeof e.beta === 'number' ? e.beta : 0;
  if (ang === 90) return -b;
  if (ang === 270) return b;
  return g;
}

export function createControls({ keys, onAction, onStatus, onToast }) {
  let bindings = defaultBindings();
  let touch = defaultTouch();
  let steerMode = 'buttons';
  let tiltInvert = false;
  let capturing = null; // { action }
  const touchHeld = new Set();
  const notify = (what) => { try { onStatus && onStatus(what); } catch { /* egal */ } };
  const save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ v: 1, bindings, touch, steerMode, tiltInvert })); } catch { /* Speicher gesperrt */ }
  };
  // ── Gespeichertes laden ───────────────────────────────────────────────
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === 'object') {
        if (s.bindings && typeof s.bindings === 'object') {
          for (const a of ACTIONS) {
            const v = s.bindings[a.id];
            if (Array.isArray(v)) bindings[a.id] = v.filter((c) => typeof c === 'string' && c && c !== 'Unidentified');
          }
          // Ältere Spielstände: G war bisher Garage (zusammen mit V). Jetzt ist G die Optik-Taste.
          if (!Array.isArray(s.bindings.lookmode) && (bindings.garage || []).includes('KeyG')) {
            bindings.garage = bindings.garage.filter((c) => c !== 'KeyG');
            bindings.lookmode = ['KeyG'];
          }
        }
        if (s.touch && typeof s.touch === 'object') {
          for (const a of ACTIONS) {
            const p = s.touch[a.id];
            if (p && typeof p === 'object' && isFinite(p.x) && isFinite(p.y)) {
              touch[a.id] = { x: clamp(+p.x, 0.02, 0.98), y: clamp(+p.y, 0.04, 0.97), on: p.on !== false };
            }
          }
        }
        if (STEER_MODES.some((m) => m.id === s.steerMode)) steerMode = s.steerMode;
        tiltInvert = !!s.tiltInvert;
      }
    }
  } catch { /* kaputte Daten ignorieren */ }

  // ── Tastatur: Belegung lesen und ändern ───────────────────────────────
  const keyDownFor = (actionId) => (bindings[actionId] || []).some((c) => keys.has(c));
  function actionForCode(code) {
    for (const a of ACTIONS) if ((bindings[a.id] || []).includes(code)) return a.id;
    return null;
  }
  function assignKey(actionId, code) {
    if (!ACTION_BY_ID[actionId] || !code) return;
    for (const a of ACTIONS) if (a.id !== actionId) bindings[a.id] = (bindings[a.id] || []).filter((c) => c !== code);
    bindings[actionId] = [code];
    capturing = null;
    save();
    notify('changed');
  }
  function unbind(actionId) {
    if (!ACTION_BY_ID[actionId]) return;
    bindings[actionId] = [];
    if (capturing && capturing.action === actionId) capturing = null;
    save();
    notify('changed');
  }
  function resetBindings() {
    bindings = defaultBindings();
    capturing = null;
    save();
    notify('changed');
  }
  function startCapture(actionId) {
    if (!ACTION_BY_ID[actionId]) return;
    capturing = { action: actionId };
    notify('capture');
  }
  function cancelCapture() {
    if (!capturing) return;
    capturing = null;
    notify('capture');
  }
  window.addEventListener('keydown', (e) => {
    if (!capturing) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.code === 'Escape') { cancelCapture(); return; }
    if (e.repeat) return;
    assignKey(capturing.action, e.code);
  }, true);

  // ── Gamepad ──────────────────────────────────────────────────────────
  const pad = { connected: false, id: '', gas: 0, brake: 0, drift: false, boost: false, steerTarget: 0, steer: 0 };
  const padPrev = new Map();
  let lastPadToast = '';
  function padVal(p, i) {
    const b = p.buttons && p.buttons[i];
    if (!b) return 0;
    if (typeof b.value === 'number') return b.value;
    return b.pressed ? 1 : 0;
  }
  function padAxis(p, i) { return (p.axes && typeof p.axes[i] === 'number') ? p.axes[i] : 0; }
  function pollPad(dt) {
    const taps = [];
    let p = null;
    try {
      const list = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const g of list) if (g && g.connected) { p = g; break; }
    } catch { p = null; }
    if (!p) {
      if (pad.connected) {
        pad.connected = false; pad.id = ''; pad.gas = 0; pad.brake = 0; pad.drift = false; pad.boost = false; pad.steerTarget = 0; pad.steer = 0;
        padPrev.clear();
        notify('pad');
      }
      return;
    }
    if (!pad.connected || pad.id !== p.id) {
      pad.connected = true;
      pad.id = p.id || 'Gamepad';
      notify('pad');
      if (pad.id !== lastPadToast) {
        lastPadToast = pad.id;
        try { onToast && onToast(`Gamepad verbunden: ${shortPadName(pad.id)}`); } catch { /* egal */ }
      }
    }
    // Lenken: linker Stick (Achse 0) + Steuerkreuz links/rechts
    let sx = 0;
    const a0 = padAxis(p, 0);
    if (Math.abs(a0) > 0.12) sx = Math.sign(a0) * Math.pow((Math.abs(a0) - 0.12) / 0.88, 1.35);
    if (padVal(p, 15) > 0.5) sx = Math.min(1, sx + 1);
    if (padVal(p, 14) > 0.5) sx = Math.max(-1, sx - 1);
    pad.steerTarget = clamp(sx, -1, 1);
    // Gas / Bremse: RT/LT (Tasten 7/6 oder Achsen 5/4)
    const trig = (axv) => (axv > 0.15 ? Math.min(1, (axv - 0.15) / 0.85) : 0);
    pad.gas = Math.max(padVal(p, 7), trig(padAxis(p, 5)));
    pad.brake = Math.max(padVal(p, 6), trig(padAxis(p, 4)), padVal(p, 1)); // B/Kreis bremst ebenfalls
    pad.drift = padVal(p, 0) > 0.5; // A / Kreuz
    pad.boost = padVal(p, 2) > 0.5 || padVal(p, 5) > 0.5; // X / Quadrat oder RB / R1
    // Einmalige Tasten (mit Flankenerkennung)
    for (const idx of Object.keys(PAD_TAPS)) {
      const pressed = padVal(p, +idx) > 0.5;
      const was = padPrev.get(idx) || false;
      if (pressed && !was) taps.push(PAD_TAPS[idx]);
      padPrev.set(idx, pressed);
    }
    // Glätten (auch wenn dt 0 ist)
    const k = dt > 0 ? Math.min(1, 12 * dt) : 1;
    pad.steer += (pad.steerTarget - pad.steer) * k;
    // Taps erst nach dem Einlesen auslösen (onAction kann Menüs öffnen)
    for (const act of taps) { try { onAction && onAction(act); } catch { /* egal */ } }
  }
  window.addEventListener('gamepadconnected', () => pollPad(0));
  window.addEventListener('gamepaddisconnected', () => pollPad(0));

  // ── Handy neigen ─────────────────────────────────────────────────────
  const tilt = { status: 'off', zero: null, raw: 0, steer: 0, timer: 0, listening: false, denied: false };
  function onOrient(e) {
    if (steerMode !== 'tilt') return;
    if (typeof e.gamma !== 'number' && typeof e.beta !== 'number') return;
    const a = lateralAngle(e);
    tilt.raw = a;
    if (tilt.status !== 'ok') {
      tilt.zero = a;
      tilt.status = 'ok';
      clearTimeout(tilt.timer);
      notify('tilt');
    }
  }
  function tiltStop() {
    if (tilt.listening) { window.removeEventListener('deviceorientation', onOrient); tilt.listening = false; }
    clearTimeout(tilt.timer);
    tilt.status = 'off'; tilt.zero = null; tilt.steer = 0;
  }
  function tiltStart() {
    tiltStop();
    tilt.status = 'waiting';
    const attach = () => {
      if (tilt.listening) return;
      window.addEventListener('deviceorientation', onOrient);
      tilt.listening = true;
      clearTimeout(tilt.timer);
      tilt.timer = setTimeout(() => {
        if (steerMode === 'tilt' && tilt.status === 'waiting') { tilt.status = 'nosensor'; notify('tilt'); }
      }, 2200);
    };
    if (typeof window.DeviceOrientationEvent === 'undefined') { tilt.status = 'nosensor'; return; }
    if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      // iOS fragt beim ersten Mal um Erlaubnis (muss aus einem Tipp/Klick kommen)
      window.DeviceOrientationEvent.requestPermission().then((r) => {
        if (steerMode !== 'tilt') return;
        if (r === 'granted') attach();
        else { tilt.status = 'denied'; notify('tilt'); }
      }).catch(() => { tilt.status = 'denied'; notify('tilt'); });
    } else attach();
  }
  function setSteerMode(m) {
    if (!STEER_MODES.some((x) => x.id === m)) return;
    steerMode = m;
    if (m === 'tilt') tiltStart(); else tiltStop();
    save();
    document.documentElement.dataset.steer = m;
    notify('steer');
  }
  function setTiltInvert(v) { tiltInvert = !!v; save(); notify('steer'); }

  // ── Lenkrad (Bildschirm, ziehen mit Finger oder Maus) ────────────────
  const wheel = { angle: 0, max: 2.05, active: false, steer: 0, spin: null };
  function initWheel(bodyEl, spinEl) {
    if (!bodyEl) return;
    wheel.spin = spinEl || null;
    let lastAng = 0;
    const center = () => { const r = bodyEl.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
    bodyEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const c = center();
      lastAng = Math.atan2(e.clientY - c.cy, e.clientX - c.cx);
      wheel.active = true;
      try { bodyEl.setPointerCapture(e.pointerId); } catch { /* egal */ }
    });
    bodyEl.addEventListener('pointermove', (e) => {
      if (!wheel.active) return;
      const c = center();
      const a = Math.atan2(e.clientY - c.cy, e.clientX - c.cx);
      let d = a - lastAng;
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      lastAng = a;
      wheel.angle = clamp(wheel.angle + d, -wheel.max, wheel.max);
    });
    const end = () => { wheel.active = false; };
    bodyEl.addEventListener('pointerup', end);
    bodyEl.addEventListener('pointercancel', end);
    bodyEl.addEventListener('lostpointercapture', end);
  }

  // ── Touch-Knöpfe ─────────────────────────────────────────────────────
  function touchDown(id) { if (ACTION_BY_ID[id]) touchHeld.add(id); }
  function touchUp(id) { touchHeld.delete(id); }
  function tap(id) {
    const a = ACTION_BY_ID[id];
    if (!a) return;
    if (a.kind === 'hold') { touchDown(id); touchUp(id); return; }
    try { onAction && onAction(id); } catch { /* egal */ }
  }
  function clearHolds() {
    touchHeld.clear();
    wheel.active = false;
    try { keys.clear && keys.clear(); } catch { /* egal */ }
  }
  function isDown(actionId) {
    const kb = keyDownFor(actionId);
    if (kb) return true;
    if (touchHeld.has(actionId)) return true;
    if (pad.connected) {
      if (actionId === 'gas') return pad.gas > 0.3;
      if (actionId === 'brake') return pad.brake > 0.3;
      if (actionId === 'drift') return pad.drift;
      if (actionId === 'boost') return pad.boost;
    }
    return false;
  }
  function steer() {
    const btn = (keyDownFor('right') || touchHeld.has('right') ? 1 : 0) - (keyDownFor('left') || touchHeld.has('left') ? 1 : 0);
    let s = btn + (pad.connected ? pad.steer : 0);
    if (steerMode === 'tilt' && tilt.status === 'ok') s += tilt.steer;
    if (steerMode === 'wheel') s += wheel.steer;
    return clamp(s, -1, 1);
  }

  function update(dt) {
    const d = Math.min(Math.max(dt || 0, 0), 0.05);
    pollPad(d);
    // Neigung: Ziel aus Rohwert, weich nachführen
    if (steerMode === 'tilt' && tilt.status === 'ok') {
      let v = ((tilt.raw - tilt.zero) / 22) * (tiltInvert ? -1 : 1);
      if (Math.abs(v) < 0.05) v = 0;
      v = clamp(v, -1, 1);
      tilt.steer += (v - tilt.steer) * Math.min(1, 9 * d);
    } else if (tilt.steer !== 0) {
      tilt.steer *= Math.max(0, 1 - 12 * d);
      if (Math.abs(tilt.steer) < 0.002) tilt.steer = 0;
    }
    // Lenkrad: zurück in die Mitte, wenn losgelassen
    if (!wheel.active && wheel.angle !== 0) {
      wheel.angle *= Math.max(0, 1 - 7 * d);
      if (Math.abs(wheel.angle) < 0.003) wheel.angle = 0;
    }
    const wTarget = clamp(wheel.angle / wheel.max, -1, 1);
    wheel.steer += (wTarget - wheel.steer) * Math.min(1, 16 * d);
    if (wheel.spin) wheel.spin.style.transform = `rotate(${(wheel.angle * 180 / Math.PI).toFixed(1)}deg)`;
  }

  // Startwerte: Lenkmodus an html schreiben
  document.documentElement.dataset.steer = steerMode;

  return {
    // Zustand lesen
    get bindings() { return bindings; },
    get touchLayout() { return touch; },
    get steerMode() { return steerMode; },
    get tiltInvert() { return tiltInvert; },
    get capturingAction() { return capturing ? capturing.action : null; },
    isCapturing: () => !!capturing,
    actionForCode, keyDownFor,
    isDown, steer, update, clearHolds,
    // Tasten ändern
    startCapture, cancelCapture, assignKey, unbind, resetBindings,
    // Lenkung
    setSteerMode, setTiltInvert,
    tiltInfo: () => ({ status: tilt.status, raw: tilt.raw, zero: tilt.zero, steer: tilt.steer }),
    wheelInfo: () => ({ angle: wheel.angle, steer: wheel.steer, active: wheel.active }),
    initWheel,
    // Gamepad
    padStatus: () => ({ connected: pad.connected, id: pad.id, name: pad.connected ? shortPadName(pad.id) : '' }),
    // Touch
    touchDown, touchUp, tap,
    touchSet: (id, patch) => { if (!touch[id]) touch[id] = { x: 0.5, y: 0.78, on: true }; if (patch.x != null) touch[id].x = clamp(+patch.x, 0.02, 0.98); if (patch.y != null) touch[id].y = clamp(+patch.y, 0.04, 0.97); if (patch.on != null) touch[id].on = !!patch.on; },
    touchToggle: (id) => { if (!touch[id]) touch[id] = { x: 0.5, y: 0.78, on: false }; touch[id].on = !touch[id].on; save(); return touch[id].on; },
    resetTouch: () => { touch = defaultTouch(); save(); },
    saveTouch: () => save(),
    save,
  };
}
