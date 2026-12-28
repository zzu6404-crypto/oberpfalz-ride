// OBERPFALZ RIDE – Oberfläche: Titel, Garage, Pause, Hilfe, Einstellungen, Steuerung.
import { VEHICLES, CLASS_LABEL, STYLE_LABEL } from './vehicles.js';
import { ACTIONS, PAD_HELP, keyLabel } from './controls.js';

const $ = (id) => document.getElementById(id);

export function createUI(env) {
  const {
    audio, radio, player, world, keys, controls, camera, renderer, composer, scene, sun, bloom, grade, gtao, gtaoWanted, params, SAVE_KEY, DEFAULT_SAVE,
    titleEl, hudEl, garageEl, pauseEl, helpEl, equipVehicle, updateStats, toast, persist, getLook, setLook,
  } = env;
  let garageFrom = 'title';
  let garageFilter = 'all';
  let helpFrom = 'title';
  let controlsFrom = 'paused';
  let reduceFx = false;
  let qualityLevel = ['low', 'mid', 'high'].includes(params.get('q')) ? params.get('q') : 'mid';
  const getMode = () => env.getMode();
  const setMode = (m) => env.setMode(m);
  const getSave = () => env.getSave();
  const clearInput = () => { keys.clear(); controls.clearHolds(); };

  function fmtColor(hex) { return `#${hex.toString(16).padStart(6, '0')}`; }
  function statPct(value, max) { return Math.max(4, Math.min(100, (value / max) * 100)); }

  function renderGarage() {
    const save = getSave();
    const grid = $('garageGrid');
    grid.innerHTML = '';
    $('countAll').textContent = VEHICLES.length;
    $('countScooter').textContent = VEHICLES.filter((v) => v.type === 'scooter').length;
    $('countMoto').textContent = VEHICLES.filter((v) => v.type === 'moto').length;
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.filter === garageFilter));
    const list = VEHICLES.filter((v) => garageFilter === 'all' || v.type === garageFilter);
    for (const v of list) {
      const owned = save.owned.includes(v.id);
      const selected = save.selected === v.id;
      const card = document.createElement('div');
      card.className = `card${selected ? ' selected' : ''}`;
      card.dataset.id = v.id;
      card.innerHTML = `
      <span class="stripe" style="background:${fmtColor(v.color)}"></span>
      <div class="card-top">
        <span class="card-brand">${v.brand}</span>
        <span class="card-class ${v.type}">${CLASS_LABEL[v.type]} · ${STYLE_LABEL[v.style]}</span>
      </div>
      <div class="card-name">${v.name}</div>
      <div class="card-spec">${v.spec} · ${v.kmh} km/h</div>
      <div class="card-tag">${v.tag}</div>
      <div class="stats">
        <span>Tempo</span><div class="stat-track"><i style="width:${statPct(v.kmh, 350)}%"></i></div><em>${v.kmh}</em>
        <span>Schub</span><div class="stat-track"><i style="width:${statPct(v.accel, 14.5)}%;background:var(--pink)"></i></div><em>${v.accel.toFixed(1)}</em>
        <span>Handling</span><div class="stat-track"><i style="width:${statPct(v.steer, 3)}%;background:var(--amber)"></i></div><em>${v.steer.toFixed(2)}</em>
      </div>
      <button class="card-buy ${selected ? 'selected' : owned ? 'owned' : save.credits >= v.price ? 'buyable' : 'locked'}">
        ${selected ? 'Aktiv' : owned ? 'Wählen' : save.credits >= v.price ? `Kaufen · ${v.price.toLocaleString('de-DE')} ¢` : `Zu teuer · ${v.price.toLocaleString('de-DE')} ¢`}
      </button>`;
      card.querySelector('.card-buy').addEventListener('click', (e) => { e.stopPropagation(); buyOrSelect(v); });
      card.addEventListener('click', () => { if (owned) { equipVehicle(v.id); renderGarage(); audio.click(); } else buyOrSelect(v); });
      grid.appendChild(card);
    }
  }
  function buyOrSelect(v) {
    const save = getSave();
    const owned = save.owned.includes(v.id);
    if (owned) {
      audio.click();
      equipVehicle(v.id);
      renderGarage();
      return;
    }
    if (save.credits >= v.price) {
      save.credits -= v.price;
      save.owned.push(v.id);
      persist();
      equipVehicle(v.id, true);
      audio.success();
      toast(`${v.name} gekauft`, 'gold', 2600);
      updateStats();
      renderGarage();
    } else {
      audio.fail();
      toast(`Nicht genug Guthaben – es fehlen ${(v.price - save.credits).toLocaleString('de-DE')} ¢`, 'warn', 2400);
    }
  }
  function openGarage(from) {
    garageFrom = from;
    setMode('garage');
    clearInput();
    if (from === 'title') titleEl.classList.add('hidden');
    if (from === 'paused') pauseEl.classList.add('hidden');
    garageEl.classList.remove('hidden');
    updateStats();
    renderGarage();
  }
  function closeGarage() {
    garageEl.classList.add('hidden');
    persist();
    if (garageFrom === 'title') { setMode('title'); titleEl.classList.remove('hidden'); }
    else if (garageFrom === 'paused') { setMode('paused'); pauseEl.classList.remove('hidden'); }
    else { setMode('playing'); }
  }
  function openPause() {
    setMode('paused');
    clearInput();
    pauseEl.classList.remove('hidden');
    audio.silenceEngine();
    syncSettingsUi();
  }
  function resumeGame() {
    pauseEl.classList.add('hidden');
    helpEl.classList.add('hidden');
    garageEl.classList.add('hidden');
    $('controls').classList.add('hidden');
    $('touchedit').classList.add('hidden');
    controls.cancelCapture();
    setMode('playing');
    audio.init();
    radio.ensure(audio);
    radio.apply();
    clearInput();
    renderTouch();
    syncControlsUi();
  }
  function openHelp() {
    helpEl.classList.remove('hidden');
    if (getMode() === 'title') titleEl.classList.add('hidden');
    if (getMode() === 'paused') pauseEl.classList.add('hidden');
    helpFrom = getMode();
    setMode('help');
    clearInput();
    renderHelpKeys();
  }
  function closeHelp() {
    helpEl.classList.add('hidden');
    if (helpFrom === 'title') { setMode('title'); titleEl.classList.remove('hidden'); }
    else if (helpFrom === 'paused') { setMode('paused'); pauseEl.classList.remove('hidden'); }
    else { setMode('playing'); }
  }
  function startGame() {
    audio.init();
    radio.ensure(audio);
    radio.apply();
    $('btnStart').blur?.();
    setMode('playing');
    titleEl.classList.add('hidden');
    hudEl.classList.remove('hidden');
    clearInput();
    controls.cancelCapture();
    renderTouch();
    syncControlsUi();
    updateStats();
    toast('Servus. Fahr zum markierten Kreis und drück E für einen Auftrag.', '', 4200);
    toast('Mit V öffnest du die Garage mit allen 45 Fahrzeugen.', '', 4200);
  }
  function setMuted(m) {
    audio.init();
    audio.setMuted(m);
    radio.syncMute?.(audio);
    $('btnHudSound').textContent = m ? 'AUS' : 'TON';
    syncSettingsUi();
  }

  // ── Autoradio (echte Musik, drei Sender) ────────────────────────────
  function radioPrep() { audio.init(); radio.ensure(audio); }
  function toggleRadio() {
    radioPrep();
    if (radio.enabled && !radio.playing) radio.apply();
    else radio.toggle();
    syncRadioUi();
  }
  function radioStep(dir) {
    radioPrep();
    if (dir > 0) radio.next(); else radio.prev();
    audio.click();
    syncRadioUi();
  }
  function radioNextStation(announce, dir = 1) {
    radioPrep();
    if (dir < 0) radio.prevStation(); else radio.nextStation();
    audio.click();
    if (announce) toast(`Radio: ${radio.station.name} – ${radio.station.kind}`, '', 2400);
    syncRadioUi();
  }
  function updateRadioProgress() {
    const bar = $('radioProgress');
    if (!bar || !radio) return;
    const c = radio.clock();
    bar.style.width = `${Math.min(100, Math.max(0, c.d > 0 ? (c.t / c.d) * 100 : 0))}%`;
  }
  function syncRadioUi() {
    if (!radio) return;
    const st = radio.station, tr = radio.track, playing = radio.playing;
    const set = (id, text) => { const e = $(id); if (e) e.textContent = text; };
    set('radioStation', st.name);
    set('radioFreq', st.freq);
    const trEl = $('radioTrack');
    if (trEl) {
      trEl.textContent = tr.title;
      const sp = document.createElement('span');
      sp.textContent = 'Kevin MacLeod';
      trEl.appendChild(sp);
    }
    const w = $('titleRadio');
    if (w) { w.classList.toggle('playing', playing); w.dataset.station = st.id; }
    const tg = $('radioToggle');
    if (tg) {
      tg.setAttribute('aria-label', playing ? 'Radio pausieren' : 'Radio abspielen');
      tg.setAttribute('aria-pressed', String(playing));
    }
    const mb = $('btnMusic');
    if (mb) { mb.setAttribute('aria-pressed', String(radio.enabled)); mb.textContent = radio.enabled ? 'An' : 'Aus'; }
    set('pauseRadioName', `${st.name} · ${st.kind}`);
    const hr = $('btnHudRadio');
    if (hr) {
      hr.classList.toggle('radio-on', radio.enabled);
      hr.title = `Radio: ${st.name} (${st.kind}) – Klick: nächster Sender`;
    }
    updateRadioProgress();
  }

  // ── Steuerung: Overlay, Tastenliste, Touch-Knöpfe, Gamepad-Status ────
  function openControls(from) {
    controlsFrom = from === 'title' ? 'title' : from === 'help' ? 'help' : 'paused';
    setMode('controls');
    clearInput();
    controls.cancelCapture();
    if (controlsFrom === 'title') titleEl.classList.add('hidden');
    else if (controlsFrom === 'paused') pauseEl.classList.add('hidden');
    else if (controlsFrom === 'help') helpEl.classList.add('hidden');
    $('controls').classList.remove('hidden');
    renderControlsKeys();
    syncControlsUi();
    audio.click();
  }
  function closeControls() {
    controls.cancelCapture();
    controls.saveTouch();
    $('controls').classList.add('hidden');
    $('touchedit').classList.add('hidden');
    if (controlsFrom === 'title') { setMode('title'); titleEl.classList.remove('hidden'); }
    else if (controlsFrom === 'help') { setMode('help'); helpEl.classList.remove('hidden'); }
    else { setMode('paused'); pauseEl.classList.remove('hidden'); }
    audio.click();
  }
  function openTouchEdit() {
    setMode('touchedit');
    clearInput();
    controls.cancelCapture();
    $('controls').classList.add('hidden');
    $('touchedit').classList.remove('hidden');
    renderTouchEditor();
    audio.click();
  }
  function closeTouchEdit() {
    controls.saveTouch();
    $('touchedit').classList.add('hidden');
    setMode('controls');
    $('controls').classList.remove('hidden');
    renderTouch();
    renderControlsKeys();
    syncControlsUi();
    audio.click();
  }
  function renderControlsKeys() {
    const box = $('ctrlKeys');
    if (!box) return;
    box.innerHTML = '';
    const cap = controls.capturingAction;
    for (const a of ACTIONS) {
      const codes = controls.bindings[a.id] || [];
      const row = document.createElement('div');
      row.className = `ck-row${cap === a.id ? ' capturing' : ''}`;
      row.dataset.act = a.id;
      const lab = document.createElement('span'); lab.className = 'ck-label'; lab.textContent = a.label;
      const keysEl = document.createElement('span'); keysEl.className = 'ck-keys';
      if (cap === a.id) {
        keysEl.textContent = 'Taste drücken … (Esc bricht ab)';
        keysEl.classList.add('ck-wait');
      } else if (!codes.length) {
        keysEl.textContent = 'keine Taste';
        keysEl.classList.add('ck-none');
      } else {
        for (const c of codes) { const k = document.createElement('kbd'); k.textContent = keyLabel(c); keysEl.appendChild(k); }
      }
      const btns = document.createElement('span'); btns.className = 'ck-btns';
      const bCh = document.createElement('button'); bCh.type = 'button'; bCh.className = 'btn-mini'; bCh.dataset.ck = 'change';
      bCh.textContent = cap === a.id ? 'Abbrechen' : 'Ändern';
      bCh.addEventListener('click', () => { if (cap === a.id) controls.cancelCapture(); else controls.startCapture(a.id); audio.click(); });
      const bDel = document.createElement('button'); bDel.type = 'button'; bDel.className = 'btn-mini'; bDel.dataset.ck = 'clear'; bDel.textContent = 'Weg';
      bDel.addEventListener('click', () => { controls.unbind(a.id); audio.click(); });
      btns.append(bCh, bDel);
      row.append(lab, keysEl, btns);
      box.appendChild(row);
    }
  }
  function renderHelpKeys() {
    const tb = $('helpKeys');
    if (!tb) return;
    tb.innerHTML = '';
    for (const a of ACTIONS) {
      const codes = controls.bindings[a.id] || [];
      const tr = document.createElement('tr');
      const td1 = document.createElement('td');
      if (!codes.length) { const s = document.createElement('span'); s.className = 'ck-none'; s.textContent = '— keine Taste —'; td1.appendChild(s); }
      else for (const c of codes) { const k = document.createElement('kbd'); k.textContent = keyLabel(c); td1.appendChild(k); td1.appendChild(document.createTextNode(' ')); }
      const td2 = document.createElement('td'); td2.textContent = a.label;
      tr.append(td1, td2);
      tb.appendChild(tr);
    }
    for (const [txt, lab] of [['Esc', 'Pause / Menü schließen'], ['F1', 'Leistungsanzeige']]) {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td'); const k = document.createElement('kbd'); k.textContent = txt; td1.appendChild(k);
      const td2 = document.createElement('td'); td2.textContent = lab;
      tr.append(td1, td2); tb.appendChild(tr);
    }
  }
  function syncControlsUi() {
    if (!controls) return;
    const modeS = controls.steerMode;
    document.querySelectorAll('#segSteer button').forEach((b) => b.classList.toggle('active', b.dataset.steer === modeS));
    document.documentElement.dataset.steer = modeS;
    const note = $('steerNote');
    if (note) {
      const ti = controls.tiltInfo();
      if (modeS === 'buttons') note.textContent = 'Du lenkst mit links und rechts: Tasten (Standard A und D), Touch-Knöpfen oder dem Gamepad-Stick.';
      else if (modeS === 'tilt') {
        if (ti.status === 'ok') note.textContent = 'Handy nach links und rechts kippen. Die Haltung beim Umschalten ist die Mitte. Zu starkes Kippen zählt nicht.';
        else if (ti.status === 'waiting') note.textContent = 'Warte auf den Neigungssensor …';
        else if (ti.status === 'denied') note.textContent = 'Der Browser hat den Neigungssensor nicht erlaubt.';
        else if (ti.status === 'nosensor') note.textContent = 'Kein Neigungssensor gefunden. Das geht nur auf Handy oder Tablet. Am Rechner nimm Knöpfe oder das Lenkrad.';
        else note.textContent = 'Handy nach links und rechts kippen.';
      } else note.textContent = 'Ziehe das Lenkrad unten links mit Finger oder Maus nach links und rechts. Wenn du loslässt, dreht es sich in die Mitte zurück.';
    }
    const invRow = $('rowTiltInvert');
    if (invRow) invRow.style.display = modeS === 'tilt' ? '' : 'none';
    const bti = $('btnTiltInvert');
    if (bti) { bti.setAttribute('aria-pressed', String(controls.tiltInvert)); bti.textContent = controls.tiltInvert ? 'An' : 'Aus'; }
    const ps = controls.padStatus();
    const pEl = $('padStatus');
    if (pEl) {
      pEl.textContent = ps.connected ? `Verbunden: ${ps.name}` : 'Nicht verbunden. Gamepad anschließen und eine Taste drücken.';
      pEl.className = ps.connected ? 'pad-on' : 'pad-off';
    }
    const ph = $('padHelp');
    if (ph) ph.textContent = PAD_HELP;
    const cEl = $('controls');
    if (cEl && !cEl.classList.contains('hidden')) renderControlsKeys();
    if (helpEl && !helpEl.classList.contains('hidden')) renderHelpKeys();
  }

  // Touch-Knöpfe im Spiel (Position und Auswahl kommen aus controls.touchLayout)
  const touchRoot = $('touch');
  function touchClassOf(a) { return `tbtn ${a.cls || ''}`; }
  function placeButton(btn, pos, host, margin = 6) {
    const W = host.clientWidth || 1, H = host.clientHeight || 1;
    const bw = btn.offsetWidth || 60, bh = btn.offsetHeight || 44;
    const x = Math.max(bw / 2 + margin, Math.min(W - bw / 2 - margin, pos.x * W));
    const y = Math.max(bh / 2 + margin, Math.min(H - bh / 2 - margin, pos.y * H));
    btn.style.left = `${Math.round(x - bw / 2)}px`;
    btn.style.top = `${Math.round(y - bh / 2)}px`;
  }
  function bindHoldButton(btn, actionId) {
    const down = (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch { /* egal */ } controls.touchDown(actionId); btn.classList.add('down'); };
    const up = () => { controls.touchUp(actionId); btn.classList.remove('down'); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function bindTapButton(btn, actionId) {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); controls.tap(actionId); btn.classList.add('down'); });
    const up = () => btn.classList.remove('down');
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function renderTouch() {
    if (!touchRoot) return;
    touchRoot.innerHTML = '';
    for (const a of ACTIONS) {
      const p = controls.touchLayout[a.id];
      if (!p || !p.on) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = touchClassOf(a);
      btn.dataset.act = a.id;
      btn.textContent = a.touch || a.short || a.label;
      btn.setAttribute('aria-label', a.label);
      if (a.kind === 'hold') bindHoldButton(btn, a.id); else bindTapButton(btn, a.id);
      touchRoot.appendChild(btn);
      placeButton(btn, p, touchRoot);
    }
  }
  function renderTouchEditor() {
    const stage = $('teStage'), list = $('teList');
    if (!stage || !list) return;
    stage.querySelectorAll('.tbtn').forEach((n) => n.remove());
    for (const a of ACTIONS) {
      const p = controls.touchLayout[a.id];
      if (!p || !p.on) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = touchClassOf(a);
      btn.dataset.act = a.id;
      btn.textContent = a.touch || a.short || a.label;
      btn.setAttribute('aria-label', `${a.label} verschieben`);
      stage.appendChild(btn);
      placeButton(btn, p, stage, 2);
      let drag = null;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        drag = { r: stage.getBoundingClientRect() };
        try { btn.setPointerCapture(e.pointerId); } catch { /* egal */ }
        btn.classList.add('dragging');
      });
      btn.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const r = drag.r;
        const x = Math.min(0.97, Math.max(0.03, (e.clientX - r.left) / r.width));
        const y = Math.min(0.96, Math.max(0.05, (e.clientY - r.top) / r.height));
        controls.touchSet(a.id, { x, y });
        placeButton(btn, controls.touchLayout[a.id], stage, 2);
      });
      const end = () => { if (!drag) return; drag = null; btn.classList.remove('dragging'); controls.saveTouch(); };
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('lostpointercapture', end);
      btn.addEventListener('click', (e) => e.preventDefault());
    }
    list.innerHTML = '';
    let onCount = 0;
    for (const a of ACTIONS) {
      const p = controls.touchLayout[a.id];
      const isOn = !!(p && p.on);
      if (isOn) onCount++;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `chip${isOn ? ' on' : ''}`;
      chip.dataset.act = a.id;
      chip.textContent = a.short || a.touch || a.label;
      chip.setAttribute('aria-pressed', String(isOn));
      chip.addEventListener('click', () => { controls.touchToggle(a.id); audio.click(); renderTouchEditor(); renderTouch(); });
      list.appendChild(chip);
    }
    const hint = $('teHint');
    if (hint) hint.textContent = `${onCount} von ${ACTIONS.length} Knöpfen sind an.`;
  }

  // Qualität & Einstellungen
  function applyQuality() {
    const dpr = window.devicePixelRatio || 1;
    const pr = qualityLevel === 'high' ? Math.min(dpr, 2) : qualityLevel === 'mid' ? Math.min(dpr, 1.35) : Math.min(dpr, 1);
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    const shadows = qualityLevel !== 'low' && params.get('shadows') !== '0';
    if (renderer.shadowMap.enabled !== shadows) {
      renderer.shadowMap.enabled = shadows;
      scene.traverse((o) => { if (o.isMesh) { const m = o.material; if (Array.isArray(m)) m.forEach((x) => { x.needsUpdate = true; }); else if (m) m.needsUpdate = true; } });
    }
    sun.castShadow = shadows;
    const ms = qualityLevel === 'high' ? 4096 : qualityLevel === 'mid' ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== ms) {
      sun.shadow.mapSize.set(ms, ms);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    // Bloom nur im GTA-Stil; im Modus „Echt“ keine Leucht-Säume
    bloom.enabled = qualityLevel !== 'low' && (getLook ? getLook() !== 'echt' : true);
    // Ambient Occlusion (GTAO, Regel „Ambient Occlusion“): auf „mittel“ und „hoch“ an, nicht bei reduzierten Effekten
    if (gtao) gtao.enabled = qualityLevel !== 'low' && !reduceFx && (gtaoWanted ? gtaoWanted() : true);
    if (grade) grade.enabled = qualityLevel !== 'low' && !reduceFx;
    syncSettingsUi();
  }
  function syncSettingsUi() {
    document.querySelectorAll('#segQuality button').forEach((b) => b.classList.toggle('active', b.dataset.q === qualityLevel));
    const lb = $('btnLook');
    if (lb) {
      const echt = getLook ? getLook() === 'echt' : false;
      lb.setAttribute('aria-pressed', String(echt));
      lb.textContent = echt ? 'Echt' : 'GTA-Stil';
    }
    const rb = $('btnReduce'); rb.setAttribute('aria-pressed', String(reduceFx)); rb.textContent = reduceFx ? 'An' : 'Aus';
    const sb = $('btnSound'); sb.setAttribute('aria-pressed', String(!audio.muted)); sb.textContent = audio.muted ? 'Aus' : 'An';
    $('btnHudSound').textContent = audio.muted ? 'AUS' : 'TON';
    syncRadioUi();
    syncControlsUi();
  }
  function setQuality(q) { qualityLevel = q; applyQuality(); }
  function setReduceFx(v) { reduceFx = v; if (v) player.trauma = 0; applyQuality(); }

  // Event-Listener Oberfläche
  $('btnStart').addEventListener('click', startGame);
  $('btnTitleGarage').addEventListener('click', () => { radioPrep(); radio.apply(); openGarage('title'); });
  $('btnTitleHelp').addEventListener('click', () => { radioPrep(); radio.apply(); openHelp(); });
  $('radioToggle')?.addEventListener('click', () => { toggleRadio(); audio.click(); });
  $('radioNext')?.addEventListener('click', () => radioStep(1));
  $('radioPrev')?.addEventListener('click', () => radioStep(-1));
  $('radioStationBtn')?.addEventListener('click', () => radioNextStation(false));
  $('btnHudRadio')?.addEventListener('click', () => radioNextStation(true));
  $('btnPauseRadioPrev')?.addEventListener('click', () => radioNextStation(false, -1));
  $('btnPauseRadioNext')?.addEventListener('click', () => radioNextStation(false, 1));
  radio.onChange(() => syncRadioUi());
  setInterval(updateRadioProgress, 500);
  $('garageClose').addEventListener('click', closeGarage);
  garageEl.addEventListener('click', (e) => { if (e.target === garageEl) closeGarage(); });
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => { garageFilter = t.dataset.filter; audio.click(); renderGarage(); }));
  $('btnHudPause').addEventListener('click', openPause);
  $('btnHudSound').addEventListener('click', () => setMuted(!audio.muted));
  $('btnResume').addEventListener('click', resumeGame);
  $('btnPauseGarage').addEventListener('click', () => openGarage('paused'));
  $('btnHelp').addEventListener('click', openHelp);
  $('btnHelp2')?.addEventListener('click', openHelp);
  $('helpClose').addEventListener('click', closeHelp);
  helpEl.addEventListener('click', (e) => { if (e.target === helpEl) closeHelp(); });
  $('btnHelpControls')?.addEventListener('click', () => openControls('help'));
  // Steuerung & Tasten
  $('btnControls')?.addEventListener('click', () => openControls('paused'));
  $('controlsClose')?.addEventListener('click', closeControls);
  $('controls')?.addEventListener('click', (e) => { if (e.target === $('controls')) closeControls(); });
  document.querySelectorAll('#segSteer button').forEach((b) => b.addEventListener('click', () => { audio.init(); controls.setSteerMode(b.dataset.steer); audio.click(); }));
  $('btnTiltInvert')?.addEventListener('click', () => { controls.setTiltInvert(!controls.tiltInvert); audio.click(); });
  $('btnKeysReset')?.addEventListener('click', () => { controls.resetBindings(); audio.click(); });
  $('btnTouchEdit')?.addEventListener('click', openTouchEdit);
  $('teDone')?.addEventListener('click', closeTouchEdit);
  $('touchedit')?.addEventListener('click', (e) => { if (e.target === $('touchedit')) closeTouchEdit(); });
  $('teReset')?.addEventListener('click', () => { controls.resetTouch(); renderTouchEditor(); renderTouch(); audio.click(); });
  controls.initWheel($('wheelBody'), $('wheelSpin'));
  document.querySelectorAll('#segQuality button').forEach((b) => b.addEventListener('click', () => { qualityLevel = b.dataset.q; audio.click(); applyQuality(); }));
  $('btnReduce').addEventListener('click', () => { reduceFx = !reduceFx; if (reduceFx) player.trauma = 0; audio.click(); syncSettingsUi(); });
  $('btnLook')?.addEventListener('click', () => { if (setLook) setLook(getLook && getLook() === 'echt' ? 'gta' : 'echt'); audio.click(); });
  $('btnSound').addEventListener('click', () => setMuted(!audio.muted));
  $('btnMusic').addEventListener('click', () => { toggleRadio(); audio.click(); syncSettingsUi(); });
  let wipeTimer = 0;
  $('btnWipe').addEventListener('click', () => {
    const btn = $('btnWipe');
    if (btn.dataset.armed !== '1') {
      btn.dataset.armed = '1';
      btn.textContent = 'Wirklich löschen? Nochmal tippen';
      clearTimeout(wipeTimer);
      wipeTimer = setTimeout(() => { btn.dataset.armed = ''; btn.textContent = 'Spielstand löschen'; }, 3200);
      return;
    }
    clearTimeout(wipeTimer);
    btn.dataset.armed = '';
    btn.textContent = 'Spielstand löschen';
    try { localStorage.removeItem(SAVE_KEY); } catch { /* egal */ }
    env.setSave(structuredClone(DEFAULT_SAVE));
    for (const p of world.pickups) { p.collected = false; p.mesh.visible = true; }
    env.clearCooldowns();
    equipVehicle(env.getSave().selected, true);
    updateStats(); renderGarage();
    toast('Spielstand gelöscht', '', 2000);
  });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    renderTouch();
  });

  renderTouch();
  renderHelpKeys();

  return {
    renderGarage, buyOrSelect, openGarage, closeGarage, openPause, resumeGame, openHelp, closeHelp,
    openControls, closeControls, openTouchEdit, closeTouchEdit, syncControlsUi, renderTouch, renderHelpKeys, renderControlsKeys,
    startGame, setMuted, applyQuality, syncSettingsUi, setQuality, setReduceFx, syncRadioUi,
    get reduceFx() { return reduceFx; },
    get qualityLevel() { return qualityLevel; },
    get musicOn() { return radio.enabled; },
  };
}
