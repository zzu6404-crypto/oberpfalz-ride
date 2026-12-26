// OBERPFALZ RIDE – Oberfläche: Titel, Garage, Pause, Hilfe, Einstellungen.
import { VEHICLES, CLASS_LABEL, STYLE_LABEL } from './vehicles.js';

const $ = (id) => document.getElementById(id);

export function createUI(env) {
  const {
    audio, player, world, keys, camera, renderer, composer, scene, sun, bloom, params, SAVE_KEY, DEFAULT_SAVE,
    titleEl, hudEl, garageEl, pauseEl, helpEl, equipVehicle, updateStats, toast, persist,
  } = env;
  let garageFrom = 'title';
  let garageFilter = 'all';
  let helpFrom = 'title';
  let reduceFx = false;
  let qualityLevel = ['low', 'mid', 'high'].includes(params.get('q')) ? params.get('q') : 'mid';
  let musicOn = true;
  const getMode = () => env.getMode();
  const setMode = (m) => env.setMode(m);
  const getSave = () => env.getSave();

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
    keys.clear();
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
    keys.clear();
    pauseEl.classList.remove('hidden');
    audio.silenceEngine();
    syncSettingsUi();
  }
  function resumeGame() {
    pauseEl.classList.add('hidden');
    helpEl.classList.add('hidden');
    garageEl.classList.add('hidden');
    setMode('playing');
    audio.init();
    keys.clear();
  }
  function openHelp() {
    helpEl.classList.remove('hidden');
    if (getMode() === 'title') titleEl.classList.add('hidden');
    if (getMode() === 'paused') pauseEl.classList.add('hidden');
    helpFrom = getMode();
    setMode('help');
  }
  function closeHelp() {
    helpEl.classList.add('hidden');
    if (helpFrom === 'title') { setMode('title'); titleEl.classList.remove('hidden'); }
    else if (helpFrom === 'paused') { setMode('paused'); pauseEl.classList.remove('hidden'); }
    else { setMode('playing'); }
  }
  function startGame() {
    audio.init();
    $('btnStart').blur?.();
    setMode('playing');
    titleEl.classList.add('hidden');
    hudEl.classList.remove('hidden');
    keys.clear();
    updateStats();
    toast('Servus. Fahr zum markierten Kreis und drück E für einen Auftrag.', '', 4200);
    toast('Mit V öffnest du die Garage mit allen 45 Fahrzeugen.', '', 4200);
  }
  function setMuted(m) {
    audio.init();
    audio.setMuted(m);
    $('btnHudSound').textContent = m ? 'AUS' : 'TON';
    syncSettingsUi();
  }

  // Qualität & Einstellungen
  function applyQuality() {
    const dpr = window.devicePixelRatio || 1;
    const pr = qualityLevel === 'high' ? Math.min(dpr, 2) : qualityLevel === 'mid' ? Math.min(dpr, 1.35) : Math.min(dpr, 1);
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    const shadows = qualityLevel !== 'low';
    if (renderer.shadowMap.enabled !== shadows) {
      renderer.shadowMap.enabled = shadows;
      scene.traverse((o) => { if (o.isMesh) { const m = o.material; if (Array.isArray(m)) m.forEach((x) => { x.needsUpdate = true; }); else if (m) m.needsUpdate = true; } });
    }
    sun.castShadow = shadows;
    const ms = qualityLevel === 'high' ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== ms) {
      sun.shadow.mapSize.set(ms, ms);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    bloom.enabled = qualityLevel !== 'low';
    syncSettingsUi();
  }
  function syncSettingsUi() {
    document.querySelectorAll('#segQuality button').forEach((b) => b.classList.toggle('active', b.dataset.q === qualityLevel));
    const rb = $('btnReduce'); rb.setAttribute('aria-pressed', String(reduceFx)); rb.textContent = reduceFx ? 'An' : 'Aus';
    const sb = $('btnSound'); sb.setAttribute('aria-pressed', String(!audio.muted)); sb.textContent = audio.muted ? 'Aus' : 'An';
    const mb = $('btnMusic'); mb.setAttribute('aria-pressed', String(musicOn)); mb.textContent = musicOn ? 'An' : 'Aus';
    $('btnHudSound').textContent = audio.muted ? 'AUS' : 'TON';
  }
  function setQuality(q) { qualityLevel = q; applyQuality(); }
  function setReduceFx(v) { reduceFx = v; if (v) player.trauma = 0; syncSettingsUi(); }

  // Event-Listener Oberfläche
  $('btnStart').addEventListener('click', startGame);
  $('btnTitleGarage').addEventListener('click', () => { audio.init(); openGarage('title'); });
  $('btnTitleHelp').addEventListener('click', () => { audio.init(); openHelp(); });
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
  document.querySelectorAll('#segQuality button').forEach((b) => b.addEventListener('click', () => { qualityLevel = b.dataset.q; audio.click(); applyQuality(); }));
  $('btnReduce').addEventListener('click', () => { reduceFx = !reduceFx; if (reduceFx) player.trauma = 0; audio.click(); syncSettingsUi(); });
  $('btnSound').addEventListener('click', () => setMuted(!audio.muted));
  $('btnMusic').addEventListener('click', () => { musicOn = !musicOn; audio.init(); audio.setMusic(musicOn); audio.click(); syncSettingsUi(); });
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
  });

  return {
    renderGarage, buyOrSelect, openGarage, closeGarage, openPause, resumeGame, openHelp, closeHelp,
    startGame, setMuted, applyQuality, syncSettingsUi, setQuality, setReduceFx,
    get reduceFx() { return reduceFx; },
    get qualityLevel() { return qualityLevel; },
    get musicOn() { return musicOn; },
  };
}
