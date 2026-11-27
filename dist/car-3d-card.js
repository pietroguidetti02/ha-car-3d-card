/*
 * Car 3D Card for Home Assistant
 * https://github.com/pietroguidetti02/ha-car-3d-card  (MIT)
 *
 * Any car as an interactive 3D model (.glb/.gltf) with live Home Assistant data pinned on it.
 * Rendering by Google's <model-viewer> (loaded from a CDN).
 *
 * Hotspot positions are NORMALIZED to the model's bounding box, so they work with any model:
 *   pos: [x, y, z]   x -1..1 (side to side), y 0..1 (bottom -> top), z -1..1 (rear -> front)
 *
 * type: custom:car-3d-card
 * model: /local/car3d/my-car.glb
 * name: My car
 * color: "#032541"          paint_material: body   metallic: 0.3   roughness: 0.3
 * lock: lock.my_car_lock    (lock.* -> lock/unlock button with confirmation; binary_sensor -> status only)
 * hotspots:
 *   - { entity: sensor.my_car_battery, icon: mdi:battery, label: "", pos: [0.9, 0.6, -0.6] }
 *   - { entity: climate.my_car, icon: mdi:air-conditioner, cabin: true, pos: [0, 0.57, 0.33] }
 * cabin_target: [0, 0.62, 0.3]   cabin_orbit: "180deg 75deg 1.3m"   cabin_fov: "90deg"
 * stats: [sensor.my_car_odometer, { entity: sensor.my_car_range, name: Range }]
 */
const VERSION = '1.0.0';
const MV_URL = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js';
if (!customElements.get('model-viewer')) import(MV_URL);

console.info(`%c CAR-3D-CARD %c ${VERSION} `, 'color:#fff;background:#3aa0ff;font-weight:700', 'color:#3aa0ff;background:#0b0f16');

const STRINGS = {
  en: {
    cabin: 'Cabin', exit: 'Exit', locked: 'Locked', unlocked: 'Unlocked',
    ask_unlock: 'Unlock the car?', ask_lock: 'Lock the car?',
    no_model: 'Model not loaded: a .glb/.gltf file is required (convert OBJ/STL/FBX first)',
    place: 'Tap the car where to put', new_point: 'new point', dbl: 'double-click the model to read a position',
    e_name: 'Name', e_model: '3D model (.glb, e.g. /local/car3d/car.glb)', e_lock: 'Lock entity (lock.* = lock/unlock button)',
    e_height: 'Height (px)', e_rotate: 'Auto-rotate', e_paint: 'Body color', e_custom: 'Custom color',
    e_material: 'Paint material (name or part of the name, comma separated)', e_metal: 'Metallic',
    e_rough: 'Roughness (0 = glossy)', e_points: 'Points on the car', e_entity: 'Entity', e_icon: 'Icon',
    e_label: 'Label (optional)', e_cabin: 'Inside the cabin (shown with the Cabin button)',
    e_place: '📍 Place', e_placing: 'Tap the car in the preview…', e_unplaced: 'not placed',
    e_add: '+ Add point', e_stats: 'Stats under the car', e_entities: 'Entities',
    white: 'White', black: 'Black', grey: 'Grey', navy: 'Navy', blue: 'Blue', green: 'Green', red: 'Red',
  },
  it: {
    cabin: 'Abitacolo', exit: 'Esci', locked: 'Bloccata', unlocked: 'Sbloccata',
    ask_unlock: "Sbloccare l'auto?", ask_lock: "Bloccare l'auto?",
    no_model: 'Modello non caricato: serve un file .glb/.gltf (OBJ/STL/FBX vanno convertiti)',
    place: "Tocca l'auto dove mettere", new_point: 'nuovo punto', dbl: 'doppio clic sul modello per leggere la posizione',
    e_name: 'Nome', e_model: 'Modello 3D (.glb, es. /local/car3d/auto.glb)', e_lock: "Entita' blocco (lock.* = pulsante blocca/sblocca)",
    e_height: 'Altezza (px)', e_rotate: 'Rotazione automatica', e_paint: 'Colore carrozzeria', e_custom: 'Colore personalizzato',
    e_material: 'Materiale vernice (nome o parte del nome, separati da virgola)', e_metal: 'Metallizzato',
    e_rough: "Opacita' (0 = lucida)", e_points: "Punti sull'auto", e_entity: "Entita'", e_icon: 'Icona',
    e_label: 'Etichetta (facoltativa)', e_cabin: "Nell'abitacolo (visibile col pulsante Abitacolo)",
    e_place: '📍 Posiziona', e_placing: "Tocca l'auto nell'anteprima…", e_unplaced: 'non posizionato',
    e_add: '+ Aggiungi punto', e_stats: "Statistiche sotto l'auto", e_entities: "Entita'",
    white: 'Bianco', black: 'Nero', grey: 'Grigio', navy: 'Blu notte', blue: 'Blu', green: 'Verde', red: 'Rosso',
  },
};
const tr = (hass, k) => (STRINGS[(hass?.locale?.language || hass?.language || 'en').slice(0, 2)] || STRINGS.en)[k] || STRINGS.en[k] || k;

const ALERT_STATES = ['on', 'open', 'unlocked'];
const OFF = ['off', 'unknown', 'unavailable'];

class Car3dCard extends HTMLElement {
  setConfig(config) {
    if (!config.model) throw new Error('"model" is required (path to a .glb file)');
    this._config = { height: 380, hotspots: [], stats: [], ...config };
    this._built = false;
    this._inCab = false;
    if (this._hass) { this._build(); this._update(); }
  }

  getCardSize() { return 8; }

  static getConfigElement() { return document.createElement('car-3d-card-editor'); }

  static getStubConfig() { return { model: '/local/car3d/car.glb', hotspots: [], stats: [] }; }

  set hass(hass) {
    this._hass = hass;
    if (!this._built) this._build();
    this._update();
  }

  _t(k) { return tr(this._hass, k); }

  _st(id) { return id && this._hass.states[id]; }

  _fmt(id) {
    const s = this._st(id);
    if (!s || ['unavailable', 'unknown'].includes(s.state)) return '—';
    if (this._hass.formatEntityState) return this._hass.formatEntityState(s);
    const u = s.attributes.unit_of_measurement;
    return u ? `${s.state} ${u}` : s.state;
  }

  _name(id, fallback) {
    const s = this._st(id);
    const n = fallback || (s && s.attributes.friendly_name) || id || '';
    const pre = this._config.strip_prefix;
    return pre && n.startsWith(pre) ? n.slice(pre.length).trim() : n;
  }

  _build() {
    const c = this._config;
    const hasCabin = c.hotspots.some((h) => h.cabin);
    this.innerHTML = `
      <ha-card>
        <style>
          .wrap{position:relative;height:${c.height}px;border-radius:12px;overflow:hidden;
            background:radial-gradient(ellipse at 50% 70%,#1d2a3a 0%,#0b0f16 70%)}
          .wrap.incab{background:radial-gradient(ellipse at 50% 40%,#2a2218 0%,#0b0f16 75%)}
          model-viewer{width:100%;height:100%;--poster-color:transparent}
          .title{position:absolute;top:10px;left:14px;color:#e8f1ff;font-weight:600;font-size:17px;
            text-shadow:0 0 8px #3aa0ff88;pointer-events:none}
          .pill{position:absolute;border:1px solid #3aa0ff66;border-radius:18px;background:#0b0f16cc;color:#e8f1ff;
            padding:5px 12px;font-size:13px;cursor:pointer;display:flex;gap:6px;align-items:center}
          .pill ha-icon{--mdc-icon-size:18px;color:#7cc4ff}
          .lockbtn{top:8px;right:10px}
          .lockbtn.bad{border-color:#ff5a5a;color:#ff8a8a}
          .cabbtn{bottom:10px;right:10px;box-shadow:0 0 10px #3aa0ff44}
          .hs{border:1px solid #3aa0ff;border-radius:14px;background:#0b0f16d9;color:#e8f1ff;
            font-size:12px;padding:3px 8px;white-space:nowrap;display:flex;gap:4px;align-items:center;
            box-shadow:0 0 10px #3aa0ff66;cursor:pointer;transform:translateY(-50%)}
          .hs ha-icon{--mdc-icon-size:16px;color:#7cc4ff}
          .hs.bad{border-color:#ff5a5a;box-shadow:0 0 12px #ff5a5aaa}
          .hs.bad ha-icon{color:#ff8a8a}
          .hs[data-visible="false"]{opacity:.25}
          .wrap .hs.cab{display:none}
          .wrap.incab .hs.cab{display:flex}
          .wrap.incab .hs:not(.cab){display:none}
          .hs.cab{border-color:#ffb74d;box-shadow:0 0 12px #ffb74d88;font-size:13px;padding:5px 10px}
          .hs.cab ha-icon{color:#ffcc80;--mdc-icon-size:18px}
          .hs.cab.on{background:#ff7043d9;border-color:#ffccbc}
          .hs.cab.on ha-icon{color:#fff}
          .stats{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px}
          .st{flex:1 1 90px;background:var(--secondary-background-color);border-radius:10px;padding:6px 8px;cursor:pointer}
          .st .v{font-size:15px;font-weight:600}
          .st .n{font-size:11px;opacity:.7}
          .place{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:#ffd36a;color:#000;
            border-radius:14px;padding:4px 12px;font-size:12px;display:none;white-space:nowrap}
          .dbg{position:absolute;bottom:8px;left:10px;color:#ffd36a;font:12px monospace}
        </style>
        <div class="wrap">
          <model-viewer src="${c.model}" camera-controls touch-action="pan-y" shadow-intensity="1"
            exposure="${c.exposure || 1}" environment-image="neutral"
            ${c.auto_rotate === false ? '' : 'auto-rotate auto-rotate-delay="4000" rotation-per-second="12deg"'}
            camera-orbit="${c.camera_orbit || '35deg 70deg auto'}" interaction-prompt="none"
            interpolation-decay="160" min-camera-orbit="auto auto 0.05m"></model-viewer>
          <div class="title">${c.name || ''}</div>
          ${c.lock ? '<div class="pill lockbtn"><ha-icon></ha-icon><span></span></div>' : ''}
          ${hasCabin ? `<div class="pill cabbtn"><ha-icon icon="mdi:car-seat"></ha-icon><span>${this._t('cabin')}</span></div>` : ''}
          <div class="place"></div>
          ${c.debug ? `<div class="dbg">${this._t('dbl')}</div>` : ''}
        </div>
        <div class="stats"></div>
      </ha-card>`;
    this._mv = this.querySelector('model-viewer');
    this._mv.addEventListener('load', () => { this._placeHotspots(); this._paint(); });
    this._mv.addEventListener('error', () => { this.querySelector('.title').textContent = this._t('no_model'); });

    // Placing from the editor: a tap (not a drag) while "Place" is active
    let down = null;
    this._mv.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    this._mv.addEventListener('pointerup', (e) => {
      if (window.__car3dPlacing == null || !down) return;
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const pos = this._hitPos(e);
      if (pos) window.dispatchEvent(new CustomEvent('car3d-placed', { detail: { index: window.__car3dPlacing, pos } }));
    });

    c.hotspots.forEach((h, i) => {
      const b = document.createElement('div');
      b.className = h.cabin ? 'hs cab' : 'hs';
      b.slot = `hotspot-${i}`;
      b.dataset.position = '0m 0m 0m';
      b.innerHTML = `<ha-icon icon="${h.icon || 'mdi:information'}"></ha-icon><span></span>`;
      b.addEventListener('click', (e) => { e.stopPropagation(); this._more(h.entity); });
      this._mv.appendChild(b);
    });

    const box = this.querySelector('.stats');
    c.stats.forEach((s) => {
      const id = typeof s === 'string' ? s : s.entity;
      const d = document.createElement('div');
      d.className = 'st';
      d.dataset.entity = id;
      d.innerHTML = `<div class="v"></div><div class="n">${this._name(id, s.name)}</div>`;
      d.addEventListener('click', () => this._more(id));
      box.appendChild(d);
    });
    if (!c.stats.length) box.remove();

    this.querySelector('.lockbtn')?.addEventListener('click', () => this._lockClick());
    this.querySelector('.cabbtn')?.addEventListener('click', () => this._cabin(!this._inCab));

    if (c.debug) {
      this._mv.addEventListener('dblclick', (e) => {
        const n = this._hitPos(e);
        if (n) this.querySelector('.dbg').textContent = `pos: [${n.join(', ')}]`;
      });
    }
    this._built = true;
  }

  _hitPos(e) {
    const r = this._mv.getBoundingClientRect();
    const hit = this._mv.positionAndNormalFromPoint(e.clientX - r.left, e.clientY - r.top);
    if (!hit || !this._box) return null;
    const { c: ctr, d } = this._box;
    const p = hit.position;
    return [(p.x - ctr.x) / (d.x / 2), (p.y - (ctr.y - d.y / 2)) / d.y, (p.z - ctr.z) / (d.z / 2)]
      .map((v) => Math.round(v * 100) / 100);
  }

  _toWorld([x, y, z]) {
    const { c: ctr, d } = this._box;
    return `${ctr.x + x * d.x / 2}m ${ctr.y - d.y / 2 + y * d.y}m ${ctr.z + z * d.z / 2}m`;
  }

  // Recolors the body: paint_material = name (or part of the name) of the paint material(s)
  _paint() {
    const c = this._config;
    if (!c.color || !this._mv.model) return;
    const rgb = Array.isArray(c.color) ? c.color.map((v) => v / 255)
      : [0, 2, 4].map((i) => parseInt(c.color.replace('#', '').slice(i, i + 2), 16) / 255);
    const keys = [].concat(c.paint_material || 'paint').map((k) => String(k).toLowerCase());
    this._mv.model.materials
      .filter((m) => keys.some((k) => m.name.toLowerCase().includes(k)))
      .forEach((m) => {
        const pbr = m.pbrMetallicRoughness;
        pbr.setBaseColorFactor([...rgb, 1]);
        pbr.setMetallicFactor(c.metallic ?? 0.6);
        pbr.setRoughnessFactor(c.roughness ?? 0.15);
      });
  }

  // Cabin view: the camera flies inside (cabin_target, tight orbit) and only "cabin: true" points are shown.
  // Tapping a point opens the more-info dialog: the card never sends commands by itself.
  _cabin(on) {
    const c = this._config;
    const mv = this._mv;
    if (!this._box) return;
    this._inCab = on;
    this.querySelector('.wrap').classList.toggle('incab', on);
    const btn = this.querySelector('.cabbtn');
    btn.querySelector('ha-icon').setAttribute('icon', on ? 'mdi:exit-run' : 'mdi:car-seat');
    btn.querySelector('span').textContent = this._t(on ? 'exit' : 'cabin');
    const theta = c.cabin_theta ?? 180;
    if (on) {
      mv.autoRotate = false;
      mv.cameraOrbit = `${theta}deg 60deg auto`; // first swing behind the car, then dive in
      setTimeout(() => {
        if (!this._inCab) return;
        mv.cameraTarget = this._toWorld(c.cabin_target || [0, 0.62, 0.3]);
        mv.cameraOrbit = c.cabin_orbit || `${theta}deg 75deg 1.3m`;
        mv.maxFieldOfView = '110deg';
        mv.fieldOfView = c.cabin_fov || '90deg';
      }, 700);
    } else {
      mv.cameraTarget = 'auto auto auto';
      mv.fieldOfView = 'auto';
      mv.maxFieldOfView = 'auto';
      mv.cameraOrbit = c.camera_orbit || '35deg 70deg auto';
      if (c.auto_rotate !== false) mv.autoRotate = true;
    }
  }

  _placeHotspots() {
    this._box = { c: this._mv.getBoundingBoxCenter(), d: this._mv.getDimensions() };
    this._config.hotspots.forEach((h, i) => {
      this._mv.updateHotspot({ name: `hotspot-${i}`, position: this._toWorld(h.pos || [0, 1, 0]) });
    });
  }

  _update() {
    if (!this._built) return;
    const c = this._config;
    const pl = this.querySelector('.place');
    const pi = window.__car3dPlacing;
    pl.style.display = pi == null ? 'none' : 'block';
    if (pi != null) pl.textContent = `${this._t('place')}: ${this._name(c.hotspots[pi]?.entity, c.hotspots[pi]?.label) || this._t('new_point')}`;

    c.hotspots.forEach((h, i) => {
      const b = this._mv.querySelector(`[slot="hotspot-${i}"]`);
      if (!b) return;
      const s = this._st(h.entity);
      let txt = this._fmt(h.entity);
      if (h.cabin) {
        b.classList.toggle('on', !!s && !OFF.includes(s.state));
        if (s && s.entity_id.startsWith('climate.') && s.attributes.temperature != null) txt += ` · ${s.attributes.temperature}°`;
      } else {
        b.classList.toggle('bad', !!(s && h.alert !== false && !s.entity_id.startsWith('sensor.')
          && (h.alert_on || ALERT_STATES).includes(s.state)));
      }
      b.querySelector('span').textContent = h.label ? `${h.label} ${txt}` : txt;
    });
    this.querySelectorAll('.st').forEach((d) => { d.querySelector('.v').textContent = this._fmt(d.dataset.entity); });

    const lb = this.querySelector('.lockbtn');
    if (lb) {
      const s = this._st(c.lock);
      const closed = s && (s.state === 'locked' || (s.entity_id.startsWith('binary_sensor') && s.state === 'on'));
      lb.querySelector('ha-icon').setAttribute('icon', closed ? 'mdi:lock' : 'mdi:lock-open-variant');
      lb.querySelector('span').textContent = !s ? '—' : this._t(closed ? 'locked' : 'unlocked');
      lb.classList.toggle('bad', !!s && !closed);
    }
  }

  _lockClick() {
    const s = this._st(this._config.lock);
    if (!s) return;
    if (!s.entity_id.startsWith('lock.')) return this._more(s.entity_id);
    const unlock = s.state === 'locked';
    if (!confirm(this._t(unlock ? 'ask_unlock' : 'ask_lock'))) return;
    this._hass.callService('lock', unlock ? 'unlock' : 'lock', { entity_id: s.entity_id });
  }

  _more(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } }));
  }
}
customElements.define('car-3d-card', Car3dCard);

// ---------------- Visual editor ----------------
const PRESET = [['white', '#f1f1ee'], ['black', '#121315'], ['grey', '#6c7075'], ['navy', '#1b2742'],
  ['blue', '#2f5f93'], ['green', '#47584a'], ['red', '#8e1b1e']];
const hex2rgb = (h) => [0, 2, 4].map((i) => parseInt(h.replace('#', '').slice(i, i + 2), 16));
const rgb2hex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

class Car3dCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { hotspots: [], stats: [], ...config };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._render();
    this.querySelectorAll('ha-form').forEach((f) => { f.hass = hass; });
  }

  _t(k) { return tr(this._hass, k); }

  connectedCallback() {
    this._onPlaced = (e) => {
      const hs = [...this._config.hotspots];
      if (!hs[e.detail.index]) return;
      hs[e.detail.index] = { ...hs[e.detail.index], pos: e.detail.pos };
      window.__car3dPlacing = null;
      this._set({ hotspots: hs });
    };
    window.addEventListener('car3d-placed', this._onPlaced);
  }

  disconnectedCallback() {
    window.removeEventListener('car3d-placed', this._onPlaced);
    window.__car3dPlacing = null;
  }

  _set(patch) {
    this._config = { ...this._config, ...patch };
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config }, bubbles: true, composed: true }));
    this._render();
  }

  _form(data, schema, onChange) {
    const f = document.createElement('ha-form');
    f.hass = this._hass;
    f.data = data;
    f.schema = schema;
    f.computeLabel = (s) => s.label || s.name;
    f.addEventListener('value-changed', (e) => { e.stopPropagation(); onChange(e.detail.value); });
    return f;
  }

  _render() {
    if (!this._config) return;
    const c = this._config;
    const t = (k) => this._t(k);
    this.innerHTML = `
      <style>
        .sec{margin:16px 0 6px;font-weight:600}
        .sw{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
        .sw button{border:2px solid var(--divider-color);border-radius:16px;padding:3px 10px 3px 4px;cursor:pointer;
          display:flex;align-items:center;gap:6px;background:var(--card-background-color);color:var(--primary-text-color)}
        .sw button.on{border-color:var(--primary-color)}
        .sw i{width:18px;height:18px;border-radius:50%;display:inline-block;border:1px solid #8888}
        .hs{border:1px solid var(--divider-color);border-radius:10px;padding:8px;margin:8px 0}
        .row{display:flex;gap:8px;margin-top:6px;flex-wrap:wrap}
        .row button,.add{cursor:pointer;border-radius:8px;border:1px solid var(--primary-color);
          background:none;color:var(--primary-color);padding:5px 10px}
        .row button.on{background:var(--primary-color);color:#fff}
        .pos{font-size:12px;opacity:.7;align-self:center}
      </style>
      <div class="base"></div>
      <div class="sec">${t('e_paint')}</div>
      <div class="sw">${PRESET.map(([n, h]) => `<button data-c="${h}" class="${(c.color || '').toLowerCase() === h ? 'on' : ''}"><i style="background:${h}"></i>${t(n)}</button>`).join('')}</div>
      <div class="paint"></div>
      <div class="sec">${t('e_points')}</div>
      <div class="hss"></div>
      <button class="add">${t('e_add')}</button>
      <div class="sec">${t('e_stats')}</div>
      <div class="stats"></div>`;

    this.querySelector('.base').appendChild(this._form(c, [
      { name: 'name', label: t('e_name'), selector: { text: {} } },
      { name: 'model', label: t('e_model'), selector: { text: {} } },
      { name: 'lock', label: t('e_lock'), selector: { entity: {} } },
      { name: 'height', label: t('e_height'), selector: { number: { min: 200, max: 900, step: 10, mode: 'box' } } },
      { name: 'auto_rotate', label: t('e_rotate'), selector: { boolean: {} } },
    ], (v) => this._set(v)));

    this.querySelectorAll('.sw button').forEach((b) => b.addEventListener('click', () => this._set({ color: b.dataset.c })));
    const col = Array.isArray(c.color) ? c.color : c.color ? hex2rgb(c.color) : undefined;
    this.querySelector('.paint').appendChild(this._form(
      { color: col, paint_material: [].concat(c.paint_material || '').join(', '), metallic: c.metallic ?? 0.6, roughness: c.roughness ?? 0.15 },
      [
        { name: 'color', label: t('e_custom'), selector: { color_rgb: {} } },
        { name: 'paint_material', label: t('e_material'), selector: { text: {} } },
        { name: 'metallic', label: t('e_metal'), selector: { number: { min: 0, max: 1, step: 0.05, mode: 'slider' } } },
        { name: 'roughness', label: t('e_rough'), selector: { number: { min: 0, max: 1, step: 0.05, mode: 'slider' } } },
      ],
      (v) => this._set({
        color: v.color ? rgb2hex(v.color) : c.color,
        metallic: v.metallic,
        roughness: v.roughness,
        paint_material: (v.paint_material || '').split(',').map((x) => x.trim()).filter(Boolean),
      })));

    const box = this.querySelector('.hss');
    c.hotspots.forEach((h, i) => {
      const d = document.createElement('div');
      d.className = 'hs';
      d.appendChild(this._form(h, [
        { name: 'entity', label: t('e_entity'), selector: { entity: {} } },
        { name: 'icon', label: t('e_icon'), selector: { icon: {} } },
        { name: 'label', label: t('e_label'), selector: { text: {} } },
        { name: 'cabin', label: t('e_cabin'), selector: { boolean: {} } },
      ], (v) => { const hs = [...c.hotspots]; hs[i] = { ...h, ...v }; this._set({ hotspots: hs }); }));
      const row = document.createElement('div');
      row.className = 'row';
      const on = window.__car3dPlacing === i;
      row.innerHTML = `<button class="p ${on ? 'on' : ''}">${on ? t('e_placing') : t('e_place')}</button>
        <button class="up">▲</button><button class="del">🗑</button>
        <span class="pos">${h.pos ? `[${h.pos.join(', ')}]` : t('e_unplaced')}</span>`;
      row.querySelector('.p').addEventListener('click', () => {
        window.__car3dPlacing = on ? null : i;
        this._set({}); // redraw editor and preview (yellow banner)
      });
      row.querySelector('.up').addEventListener('click', () => {
        if (!i) return;
        const hs = [...c.hotspots];
        [hs[i - 1], hs[i]] = [hs[i], hs[i - 1]];
        this._set({ hotspots: hs });
      });
      row.querySelector('.del').addEventListener('click', () => this._set({ hotspots: c.hotspots.filter((_, k) => k !== i) }));
      d.appendChild(row);
      box.appendChild(d);
    });
    this.querySelector('.add').addEventListener('click', () => {
      window.__car3dPlacing = c.hotspots.length;
      this._set({ hotspots: [...c.hotspots, { entity: '', icon: 'mdi:information', pos: [0, 1, 0] }] });
    });

    const ids = c.stats.map((s) => (typeof s === 'string' ? s : s.entity));
    this.querySelector('.stats').appendChild(this._form({ stats: ids }, [
      { name: 'stats', label: t('e_entities'), selector: { entity: { multiple: true } } },
    ], (v) => {
      const keep = Object.fromEntries(c.stats.filter((s) => typeof s !== 'string').map((s) => [s.entity, s]));
      this._set({ stats: (v.stats || []).map((id) => keep[id] || id) });
    }));
  }
}
customElements.define('car-3d-card-editor', Car3dCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'car-3d-card',
  name: 'Car 3D Card',
  description: 'Your car as an interactive 3D model with live data, recoloring and a cabin view',
  preview: false,
  documentationURL: 'https://github.com/pietroguidetti02/ha-car-3d-card',
});
