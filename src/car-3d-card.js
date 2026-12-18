/*
 * Car 3D Card for Home Assistant
 * https://github.com/pietroguidetti02/ha-car-3d-card  (MIT)
 *
 * Any car as an interactive 3D model (.glb/.gltf) with live Home Assistant data pinned on it.
 * Rendering by Google's <model-viewer>, bundled in the release file (no CDN).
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
 * cabin_target: [0, 0.48, 0.15]   cabin_orbit: "180deg 55deg 1.1m"   cabin_fov: "90deg"
 * stats: [sensor.my_car_odometer, { entity: sensor.my_car_range, name: Range }]
 */
const VERSION = '1.3.1';
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

console.info(`%c CAR-3D-CARD %c ${VERSION} `, 'color:#fff;background:#3aa0ff;font-weight:700', 'color:#3aa0ff;background:#0b0f16');

const STRINGS = {
  en: {
    cabin: 'Cabin', top: 'Top', exit: 'Exit', locked: 'Locked', unlocked: 'Unlocked',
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
    e_charge: 'Charging port (glows while this entity is on/charging)', e_power: 'Charging power sensor (W or kW)', e_level: 'Battery level sensor (%): the body fills up to it',
    e_focus: 'Turn towards new alerts', e_icolor: 'Interior color', e_imat: 'Interior materials to tint (names or parts, comma separated)', e_cstyle: 'Charging animation (needs a charging-port point)', e_cfill: 'Battery filling up', e_cbreathe: 'Soft breathing', e_cnone: 'None (port rings only)', e_theme: 'Scene theme', e_cabbtn: 'Cabin button', e_topbtn: 'Top view button', e_low: 'Low level warning below (%), orange point', e_auto: 'Follow Home Assistant', e_light: 'Light', e_dark: 'Dark',
    white: 'White', black: 'Black', grey: 'Grey', navy: 'Navy', blue: 'Blue', green: 'Green', red: 'Red',
  },
  it: {
    cabin: 'Abitacolo', top: "Dall'alto", exit: 'Esci', locked: 'Bloccata', unlocked: 'Sbloccata',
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
    e_charge: "Presa di ricarica (si illumina quando questa entita' e' accesa/in carica)", e_power: 'Sensore potenza di carica (W o kW)', e_level: "Sensore livello batteria (%): la carrozzeria si riempie fino li'",
    e_focus: 'Girati verso i nuovi avvisi', e_icolor: 'Colore interni', e_imat: 'Materiali interni da colorare (nomi o parti, separati da virgola)', e_cstyle: 'Animazione ricarica (serve il punto presa di ricarica)', e_cfill: 'Batteria che si riempie', e_cbreathe: 'Respiro leggero', e_cnone: 'Nessuna (solo anelli sulla presa)', e_theme: 'Tema della scena', e_cabbtn: 'Pulsante Abitacolo', e_topbtn: "Pulsante vista dall'alto", e_low: 'Avviso livello basso sotto (%), punto arancione', e_auto: 'Come Home Assistant', e_light: 'Chiaro', e_dark: 'Scuro',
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
    if (this._chg) this._chargeLoop(false);
    this._chg = undefined;
    this._box = null;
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
          .wrap{position:relative;height:${Number(c.height) || 380}px;border-radius:12px;overflow:hidden;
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
          .views{position:absolute;bottom:10px;right:10px;display:flex;gap:6px}
          .views .pill{position:static;box-shadow:0 0 10px #3aa0ff44}
          .hs.low{border-color:#ffa726;box-shadow:0 0 12px #ffa726aa}
          .hs.low ha-icon{color:#ffb74d}
          .wrap.light .hs.low{border-color:#f57c00}
          .hs{border:1px solid #3aa0ff;border-radius:14px;background:#0b0f16d9;color:#e8f1ff;
            font-size:12px;padding:3px 8px;white-space:nowrap;display:flex;gap:4px;align-items:center;
            box-shadow:0 0 10px #3aa0ff66;cursor:pointer;transform:translateY(-50%)}
          .hs ha-icon{--mdc-icon-size:16px;color:#7cc4ff}
          .hs.bad{border-color:#ff5a5a;box-shadow:0 0 12px #ff5a5aaa;animation:c3blink 1.2s ease-in-out infinite}
          @keyframes c3blink{50%{box-shadow:0 0 22px #ff3b3b;background:#5a1010e6}}
          .hs.charge{position:relative}
          .hs.charge.chg{border-color:#bfe8ff;box-shadow:0 0 12px #8fd3ff88}
          .hs.charge.chg ha-icon{color:#bfe8ff}
          .hs.charge.chg::before,.hs.charge.chg::after{content:'';position:absolute;left:50%;top:50%;width:26px;height:26px;
            margin:-13px 0 0 -13px;border-radius:50%;border:1px solid #bfe8ffcc;animation:c3ring 3s ease-out infinite;pointer-events:none}
          .hs.charge.chg::after{animation-delay:1.5s}
          @keyframes c3ring{from{transform:scale(.7);opacity:.7}to{transform:scale(2.6);opacity:0}}
          .wrap.light{background:radial-gradient(ellipse at 50% 70%,#ffffff 0%,#dfe7f1 75%)}
          .wrap.light.incab{background:radial-gradient(ellipse at 50% 40%,#fbf3e8 0%,#e3dccf 75%)}
          .wrap.light .title{color:#16324f;text-shadow:none}
          .wrap.light .pill,.wrap.light .hs:not(.bad):not(.chg):not(.on){background:#ffffffe0;color:#17324d;border-color:#3a8fd6aa;box-shadow:0 2px 8px #0002}
          .wrap.light .pill ha-icon,.wrap.light .hs:not(.bad):not(.chg):not(.on) ha-icon{color:#2b7bc4}
          @media (prefers-reduced-motion: reduce){.hs.bad,.hs.charge.chg::before,.hs.charge.chg::after{animation:none}}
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
          <model-viewer src="${esc(c.model)}" camera-controls touch-action="pan-y" shadow-intensity="1"
            exposure="${Number(c.exposure) || 1}" environment-image="neutral"
            ${c.auto_rotate === false ? '' : 'auto-rotate auto-rotate-delay="4000" rotation-per-second="12deg"'}
            camera-orbit="${esc(c.camera_orbit || '35deg 70deg auto')}" interaction-prompt="none"
            interpolation-decay="160" min-camera-orbit="auto auto 0.05m"></model-viewer>
          <div class="title">${esc(c.name)}</div>
          ${c.lock ? '<div class="pill lockbtn"><ha-icon></ha-icon><span></span></div>' : ''}
          <div class="views">
            ${c.top_button !== false ? `<div class="pill topbtn"><ha-icon icon="mdi:arrow-collapse-down"></ha-icon><span>${this._t('top')}</span></div>` : ''}
            ${hasCabin && c.cabin_button !== false ? `<div class="pill cabbtn"><ha-icon icon="mdi:car-seat"></ha-icon><span>${this._t('cabin')}</span></div>` : ''}
          </div>
          <div class="place"></div>
          ${c.debug ? `<div class="dbg">${this._t('dbl')}</div>` : ''}
        </div>
        <div class="stats"></div>
      </ha-card>`;
    this._mv = this.querySelector('model-viewer');
    this._mv.addEventListener('load', () => { this._placeHotspots(); this._paint(); this._paintInterior(); });
    this._mv.addEventListener('error', (e) => {
      // show the real reason (load failure, WebGL lost...) instead of a generic message
      const d = e.detail || {};
      const why = [d.type, d.sourceError && (d.sourceError.message || d.sourceError)].filter(Boolean).join(': ');
      console.error('car-3d-card:', why, d);
      this.querySelector('.title').textContent = d.type === 'loadfailure' || !d.type ? `${this._t('no_model')} (${why || '?'})` : `3D: ${why}`;
    });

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
      b.className = h.cabin ? 'hs cab' : h.charge ? 'hs charge' : 'hs';
      b.slot = `hotspot-${i}`;
      b.dataset.position = '0m 0m 0m';
      b.innerHTML = `<ha-icon icon="${esc(h.icon || 'mdi:information')}"></ha-icon><span></span>`;
      b.addEventListener('click', (e) => { e.stopPropagation(); this._more(h.entity); });
      this._mv.appendChild(b);
    });

    const box = this.querySelector('.stats');
    c.stats.forEach((s) => {
      const id = typeof s === 'string' ? s : s.entity;
      const d = document.createElement('div');
      d.className = 'st';
      d.dataset.entity = id;
      d.innerHTML = `<div class="v"></div><div class="n">${esc(this._name(id, s.name))}</div>`;
      d.addEventListener('click', () => this._more(id));
      box.appendChild(d);
    });
    if (!c.stats.length) box.remove();

    this.querySelector('.lockbtn')?.addEventListener('click', () => this._lockClick());
    this.querySelector('.cabbtn')?.addEventListener('click', () => this._setView(this._view === 'cabin' ? 'out' : 'cabin'));
    this.querySelector('.topbtn')?.addEventListener('click', () => this._setView(this._view === 'top' ? 'out' : 'top'));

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
    // glTF color factors are LINEAR: convert from sRGB, or every color looks much lighter than picked
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const rgb = (Array.isArray(c.color) ? c.color.map((v) => v / 255)
      : [0, 2, 4].map((i) => parseInt(c.color.replace('#', '').slice(i, i + 2), 16) / 255)).map(lin);
    this._paintMats().forEach((m) => {
        const pbr = m.pbrMetallicRoughness;
        pbr.setBaseColorFactor([...rgb, 1]);
        pbr.setMetallicFactor(c.metallic ?? 0.6);
        pbr.setRoughnessFactor(c.roughness ?? 0.15);
      });
  }

  // Interior: interior_material = material names (or parts) to tint with interior_color (e.g. black seats)
  _paintInterior() {
    const c = this._config;
    if (!c.interior_color || !c.interior_material || !this._mv.model) return;
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const rgb = (Array.isArray(c.interior_color) ? c.interior_color.map((v) => v / 255)
      : [0, 2, 4].map((i) => parseInt(c.interior_color.replace('#', '').slice(i, i + 2), 16) / 255)).map(lin);
    const keys = [].concat(c.interior_material).map((k) => String(k).toLowerCase()).filter(Boolean);
    this._mv.model.materials.filter((m) => keys.some((k) => m.name.toLowerCase().includes(k)))
      .forEach((m) => m.pbrMetallicRoughness.setBaseColorFactor([...rgb, 1]));
  }

  _paintMats() {
    if (!this._mv.model) return [];
    const keys = [].concat(this._config.paint_material || 'paint').map((k) => String(k).toLowerCase());
    return this._mv.model.materials.filter((m) => keys.some((k) => m.name.toLowerCase().includes(k)));
  }

  // Charging: a hotspot with "charge: true" marks the charging port. While its entity is on/charging
  // the port shows soft rings and the paint slowly brightens a little in its own color.
  _charging() {
    const h = this._config.hotspots.find((x) => x.charge);
    const s = h && this._st(h.entity);
    return !!s && ['on', 'charging', 'true'].includes(String(s.state).toLowerCase());
  }

  // Battery fill: a tiny shader patch on the paint (three.js, reached through model-viewer's internal scene)
  // lights the body from the bottom up to the battery level, with a gently moving liquid edge.
  // Unofficial hook: if anything is missing it returns null and the card falls back to the soft breathing.
  _fillSetup() {
    try {
      const mv = this._mv;
      const sym = Object.getOwnPropertySymbols(mv).find((s) => s.description === 'scene');
      const scene = sym && mv[sym];
      if (!scene || !scene.traverse) return null;
      const keys = [].concat(this._config.paint_material || 'paint').map((k) => String(k).toLowerCase());
      const meshes = [];
      scene.traverse((o) => {
        if (o.isMesh && o.material && keys.some((k) => String(o.material.name || '').toLowerCase().includes(k))) meshes.push(o);
      });
      if (!meshes.length) return null;
      // vertical extent of the paint in world space (yaw rotation never changes y)
      let y0 = Infinity; let y1 = -Infinity;
      meshes.forEach((m) => {
        m.updateWorldMatrix(true, false);
        const p = m.geometry.attributes.position;
        const v = { x: 0, y: 0, z: 0 };
        const e = m.matrixWorld.elements;
        for (let i = 0; i < p.count; i += 7) {
          v.x = p.getX(i); v.y = p.getY(i); v.z = p.getZ(i);
          const y = e[1] * v.x + e[5] * v.y + e[9] * v.z + e[13];
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      });
      const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const hex = String(this._config.charge_color || '#7fd4ff').replace('#', '');
      const col = [0, 2, 4].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
      const u = { c3Level: { value: y0 }, c3Time: { value: 0 }, c3Color: { value: { x: col[0], y: col[1], z: col[2], isVector3: true } }, c3Span: { value: y1 - y0 } };
      const mats = [...new Set(meshes.map((m) => m.material))];
      mats.forEach((mat) => {
        mat.userData.c3Prev = mat.onBeforeCompile;
        mat.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, u);
          sh.vertexShader = sh.vertexShader
            .replace('void main() {', 'varying vec3 c3W;\nvoid main() {')
            .replace('#include <project_vertex>', '#include <project_vertex>\nc3W = (modelMatrix * vec4(transformed, 1.0)).xyz;');
          sh.fragmentShader = sh.fragmentShader
            .replace('void main() {', 'varying vec3 c3W;\nuniform float c3Level;\nuniform float c3Time;\nuniform float c3Span;\nuniform vec3 c3Color;\nvoid main() {')
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              float c3Wave = c3Span * 0.012 * sin(c3W.x * 9.0 + c3Time * 1.6) + c3Span * 0.008 * sin(c3W.z * 13.0 - c3Time * 1.1);
              float c3Edge = c3Level + c3Wave;
              float c3In = 1.0 - smoothstep(c3Edge - c3Span * 0.015, c3Edge, c3W.y);
              float c3Rim = exp(-pow((c3W.y - c3Edge) / (c3Span * 0.012), 2.0));
              totalEmissiveRadiance += c3Color * (c3In * 0.035 + c3Rim * 0.35);`);
        };
        mat.customProgramCacheKey = () => 'car3d-fill';
        mat.needsUpdate = true;
      });
      const kick = () => { if (typeof scene.queueRender === 'function') scene.queueRender(); };
      return {
        set: (level, t) => { u.c3Level.value = y0 + (y1 - y0) * Math.min(Math.max(level, 0), 1); u.c3Time.value = t; kick(); },
        off: () => {
          mats.forEach((mat) => { mat.onBeforeCompile = mat.userData.c3Prev || (() => {}); delete mat.customProgramCacheKey; mat.needsUpdate = true; });
          kick();
        },
      };
    } catch (e) {
      console.warn('car-3d-card: battery fill not available, using breathing', e);
      return null;
    }
  }

  _level() {
    const h = this._config.hotspots.find((x) => x.charge);
    const s = h && this._st(h.level);
    const v = s && parseFloat(s.state);
    return v == null || isNaN(v) ? null : v / 100;
  }

  _chargeLoop(on) {
    if (on === this._chg) return;
    this._chg = on;
    cancelAnimationFrame(this._raf);
    const mats = this._paintMats();
    if (!on) {
      mats.forEach((m) => m.setEmissiveFactor([0, 0, 0]));
      if (this._fill) { this._fill.off(); this._fill = null; }
      return;
    }
    const style = this._config.charge_style || 'fill';
    if (style === 'none') return; // port rings and power only
    if (style === 'fill' && this._level() != null) this._fill = this._fillSetup();
    if (this._fill) {
      const t0 = performance.now();
      let last = 0;
      let shown = 0; // the fill rises from empty to the level when charging starts
      const step = (t) => {
        if (!this._chg) return;
        this._raf = requestAnimationFrame(step);
        if (t - last < 40 || !this.isConnected) return;
        last = t;
        const target = this._level() ?? 0;
        shown += (target - shown) * 0.05;
        this._fill.set(shown, (t - t0) / 1000);
      };
      this._raf = requestAnimationFrame(step);
      return;
    }
    // subtle "breathing": the paint glows a little in its OWN color (or charge_color), slow 6 s cycle
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const hex = this._config.charge_color || this._config.color || '#8fd3ff';
    const base = Array.isArray(hex) ? hex.map((v) => lin(v / 255))
      : [0, 2, 4].map((i) => lin(parseInt(String(hex).replace('#', '').slice(i, i + 2), 16) / 255));
    const peak = Math.max(...base, 0.05);
    const glow = base.map((v) => (v / peak) * 0.06); // normalized, so dark paints glow too, but softly
    const t0 = performance.now();
    let last = 0;
    const step = (t) => {
      if (!this._chg) return;
      this._raf = requestAnimationFrame(step);
      if (t - last < 66 || !this.isConnected) return; // ~15 fps is plenty
      last = t;
      const k = (1 - Math.cos((t - t0) / 6000 * 2 * Math.PI)) / 2; // 0..1, 6 s
      mats.forEach((m) => m.setEmissiveFactor(glow.map((g) => g * k)));
    };
    this._raf = requestAnimationFrame(step);
  }

  disconnectedCallback() { this._chargeLoop(false); this._chg = undefined; }

  // Clear alerts: when a hotspot turns red, the camera turns to face it and the point blinks.
  _focus(h) {
    if ((this._view && this._view !== 'out') || !this._box || this._config.alert_focus === false) return;
    const [x, , z] = h.pos || [0, 1, 0];
    const theta = Math.round(Math.atan2(x, z) * 180 / Math.PI);
    const mv = this._mv;
    mv.autoRotate = false;
    const ctr = mv.getBoundingBoxCenter();
    this._fly({ theta, phi: 68, r: null, t: [ctr.x, ctr.y, ctr.z], fov: mv.getFieldOfView() });
    clearTimeout(this._resume);
    this._resume = setTimeout(() => { if ((this._view || 'out') === 'out' && this._config.auto_rotate !== false) mv.autoRotate = true; }, 15000);
  }

  // Cabin view: the camera flies inside (cabin_target, tight orbit) and only "cabin: true" points are shown.
  // Tapping a point opens the more-info dialog: the card never sends commands by itself.
  _cabin(on) { this._setView(on ? 'cabin' : 'out'); }

  // Views: 'out' (normal), 'cabin' (camera flies inside), 'top' (camera rises above the roof).
  // Leaving either view uses the same two-phase flight back out.
  _setView(v) {
    const c = this._config;
    const mv = this._mv;
    if (!this._box) return;
    const prev = this._view || 'out';
    this._view = v;
    this._inCab = v === 'cabin';
    this.querySelector('.wrap').classList.toggle('incab', v === 'cabin');
    const label = (sel, key, icon, active) => {
      const btn = this.querySelector(sel);
      if (!btn) return;
      btn.querySelector('ha-icon').setAttribute('icon', active ? 'mdi:exit-run' : icon);
      btn.querySelector('span').textContent = this._t(active ? 'exit' : key);
    };
    label('.cabbtn', 'cabin', 'mdi:car-seat', v === 'cabin');
    label('.topbtn', 'top', 'mdi:arrow-collapse-down', v === 'top');
    mv.autoRotate = false;
    clearTimeout(this._resume); // no pending auto-rotate while in a special view
    mv.maxFieldOfView = '110deg';
    if (v !== 'out' && !this._outside) {
      const o = mv.getCameraOrbit();
      this._outside = { r: o.radius, fov: mv.getFieldOfView() };
    }
    if (v !== 'out') mv.minCameraOrbit = 'auto 0deg 0.05m'; // allow looking straight down
    const ctr = mv.getBoundingBoxCenter();
    const back = this._outside || { r: 8, fov: 30 };
    if (v === 'cabin') {
      const orb = this._parseOrbit(c.cabin_orbit || `${c.cabin_theta ?? 180}deg 55deg 1.1m`);
      const t = this._toWorld(c.cabin_target || [0, 0.48, 0.15]).split(' ').map(parseFloat);
      this._fly({ theta: orb[0], phi: orb[1], r: orb[2], t, fov: parseFloat(c.cabin_fov || '90'), dip: prev === 'out' ? 28 : 0 });
    } else if (v === 'top') {
      // straight above, nose pointing up on screen; a bit farther so the whole car fits
      this._fly({ theta: 180, phi: 0.5, r: back.r * 1.4, t: [ctr.x, ctr.y, ctr.z], fov: back.fov });
    } else {
      const out = this._parseOrbit(c.camera_orbit || '35deg 70deg auto');
      const cur = mv.getCameraOrbit().theta * 180 / Math.PI;
      // 1) back straight out, 2) then swing round to the usual view
      this._fly({ theta: cur, phi: 78, r: back.r, t: [ctr.x, ctr.y, ctr.z], fov: back.fov, ms: 1100 }, () => this._fly({ theta: out[0], phi: out[1], r: back.r, t: [ctr.x, ctr.y, ctr.z], fov: back.fov, ms: 900 }, () => {
        if (this._view !== 'out') return;
        mv.cameraTarget = 'auto auto auto';
        mv.cameraOrbit = c.camera_orbit || '35deg 70deg auto';
        mv.fieldOfView = 'auto';
        mv.maxFieldOfView = 'auto';
        mv.minCameraOrbit = 'auto auto 0.05m';
        this._outside = null;
        if (c.auto_rotate !== false) mv.autoRotate = true;
      }));
    }
  }

  // "35deg 70deg 1.2m" -> [theta deg, phi deg, radius m | null]
  _parseOrbit(s) {
    return String(s).trim().split(/\s+/).map((v) => (v === 'auto' ? null : parseFloat(v)));
  }

  // Smooth flight of the whole camera (orbit, target, field of view) AND of the model's turntable spin
  // (auto-rotate turns the model, not the camera: it must go back to 0 or the cabin view is skewed).
  _fly(to, done) {
    const mv = this._mv;
    cancelAnimationFrame(this._flyRaf);
    const o = mv.getCameraOrbit();
    const tg = mv.getCameraTarget();
    const from = { theta: o.theta * 180 / Math.PI, phi: o.phi * 180 / Math.PI, r: o.radius,
      t: [tg.x, tg.y, tg.z], fov: mv.getFieldOfView(), spin: (mv.turntableRotation || 0) * 180 / Math.PI };
    const goal = { ...to, r: to.r ?? from.r, spin: 0 };
    const wrap = (d) => ((d + 540) % 360) - 180; // shortest way round
    const dTheta = wrap(goal.theta - from.theta);
    const dSpin = wrap(goal.spin - from.spin);
    const decay = mv.interpolationDecay;
    mv.interpolationDecay = 1; // we animate ourselves
    const T = to.ms || 1600;
    const t0 = performance.now();
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
    const step = (now) => {
      const k = ease(Math.min((now - t0) / T, 1));
      const L = (a, b) => a + (b - a) * k;
      if (typeof mv.resetTurntableRotation === 'function') mv.resetTurntableRotation((from.spin + dSpin * k) * Math.PI / 180);
      mv.cameraTarget = `${L(from.t[0], goal.t[0])}m ${L(from.t[1], goal.t[1])}m ${L(from.t[2], goal.t[2])}m`;
      const dip = (to.dip || 0) * Math.sin(Math.PI * k); // lower path mid-flight: enter through the rear window, not the roof
      mv.cameraOrbit = `${from.theta + dTheta * k}deg ${L(from.phi, goal.phi) + dip}deg ${L(from.r, goal.r)}m`;
      mv.fieldOfView = `${L(from.fov, goal.fov)}deg`;
      if (k < 1) { this._flyRaf = requestAnimationFrame(step); return; }
      mv.interpolationDecay = decay;
      if (done) done();
    };
    this._flyRaf = requestAnimationFrame(step);
  }

  _placeHotspots() {
    this._box = { c: this._mv.getBoundingBoxCenter(), d: this._mv.getDimensions() };
    // alerts already present at load: blink, and turn to the first one
    this._alerted = new Set();
    this._update();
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
      if (h.charge) {
        const on = this._charging();
        b.classList.toggle('chg', on);
        const p = this._st(h.power);
        if (on && p && !OFF.includes(p.state)) {
          const u = (p.attributes.unit_of_measurement || '').toLowerCase();
          const kw = Math.abs(parseFloat(p.state)) / (u === 'w' ? 1000 : 1);
          if (!isNaN(kw)) txt = `${kw.toFixed(1)} kW`;
        }
      } else if (h.cabin) {
        b.classList.toggle('on', !!s && !OFF.includes(s.state));
        if (s && s.entity_id.startsWith('climate.') && s.attributes.temperature != null) txt += ` · ${s.attributes.temperature}°`;
      } else {
        const bad = !!(s && h.alert !== false && !s.entity_id.startsWith('sensor.')
          && (h.alert_on || ALERT_STATES).includes(s.state));
        b.classList.toggle('bad', bad);
        if (bad && this._alerted && !this._alerted.has(i)) this._focus(h); // only on a new alert
        if (this._alerted) this._alerted[bad ? 'add' : 'delete'](i);
      }
      const lv = this._st(h.charge ? h.level : h.entity);
      const n = lv ? parseFloat(lv.state) : NaN;
      b.classList.toggle('low', h.low != null && !isNaN(n) && n < Number(h.low) && !b.classList.contains('bad'));
      b.querySelector('span').textContent = h.label ? `${h.label} ${txt}` : txt;
    });
    this.querySelectorAll('.st').forEach((d) => { d.querySelector('.v').textContent = this._fmt(d.dataset.entity); });
    if (this._box) this._chargeLoop(this._charging());
    // light / dark following the HA theme (theme: auto|light|dark)
    const mode = c.theme || 'auto';
    const dark = mode === 'auto' ? (this._hass.themes?.darkMode ?? true) : mode === 'dark';
    this.querySelector('.wrap').classList.toggle('light', !dark);
    this._mv.exposure = (c.exposure || 1) * (dark ? 1 : 1.15);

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

    this.querySelector('.base').appendChild(this._form({ ...c, cabin_button: c.cabin_button !== false, top_button: c.top_button !== false }, [
      { name: 'name', label: t('e_name'), selector: { text: {} } },
      { name: 'model', label: t('e_model'), selector: { text: {} } },
      { name: 'lock', label: t('e_lock'), selector: { entity: {} } },
      { name: 'height', label: t('e_height'), selector: { number: { min: 200, max: 900, step: 10, mode: 'box' } } },
      { name: 'auto_rotate', label: t('e_rotate'), selector: { boolean: {} } },
      { name: 'alert_focus', label: t('e_focus'), selector: { boolean: {} } },
      { name: 'charge_style', label: t('e_cstyle'), selector: { select: { mode: 'dropdown', options: [
        { value: 'fill', label: t('e_cfill') }, { value: 'breathe', label: t('e_cbreathe') }, { value: 'none', label: t('e_cnone') }] } } },
      { name: 'theme', label: t('e_theme'), selector: { select: { mode: 'dropdown', options: [
        { value: 'auto', label: t('e_auto') }, { value: 'light', label: t('e_light') }, { value: 'dark', label: t('e_dark') }] } } },
      { name: 'cabin_button', label: t('e_cabbtn'), selector: { boolean: {} } },
      { name: 'top_button', label: t('e_topbtn'), selector: { boolean: {} } },
    ], (v) => this._set(v)));

    this.querySelectorAll('.sw button').forEach((b) => b.addEventListener('click', () => this._set({ color: b.dataset.c })));
    const col = Array.isArray(c.color) ? c.color : c.color ? hex2rgb(c.color) : undefined;
    this.querySelector('.paint').appendChild(this._form(
      { color: col, interior_color: Array.isArray(c.interior_color) ? c.interior_color : c.interior_color ? hex2rgb(c.interior_color) : undefined, interior_material: [].concat(c.interior_material || '').join(', '), paint_material: [].concat(c.paint_material || '').join(', '), metallic: c.metallic ?? 0.6, roughness: c.roughness ?? 0.15 },
      [
        { name: 'color', label: t('e_custom'), selector: { color_rgb: {} } },
        { name: 'paint_material', label: t('e_material'), selector: { text: {} } },
        { name: 'metallic', label: t('e_metal'), selector: { number: { min: 0, max: 1, step: 0.05, mode: 'slider' } } },
        { name: 'roughness', label: t('e_rough'), selector: { number: { min: 0, max: 1, step: 0.05, mode: 'slider' } } },
        { name: 'interior_color', label: t('e_icolor'), selector: { color_rgb: {} } },
        { name: 'interior_material', label: t('e_imat'), selector: { text: {} } },
      ],
      (v) => this._set({
        color: v.color ? rgb2hex(v.color) : c.color,
        metallic: v.metallic,
        roughness: v.roughness,
        paint_material: (v.paint_material || '').split(',').map((x) => x.trim()).filter(Boolean),
        interior_color: v.interior_color ? rgb2hex(v.interior_color) : c.interior_color,
        interior_material: (v.interior_material || '').split(',').map((x) => x.trim()).filter(Boolean),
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
        { name: 'charge', label: t('e_charge'), selector: { boolean: {} } },
        { name: 'low', label: t('e_low'), selector: { number: { min: 1, max: 99, step: 1, mode: 'box' } } },
        ...(h.charge ? [{ name: 'power', label: t('e_power'), selector: { entity: { domain: 'sensor' } } },
          { name: 'level', label: t('e_level'), selector: { entity: { domain: 'sensor' } } }] : []),
      ], (v) => { const hs = [...c.hotspots]; hs[i] = { ...h, ...v }; this._set({ hotspots: hs }); }));
      const row = document.createElement('div');
      row.className = 'row';
      const on = window.__car3dPlacing === i;
      row.innerHTML = `<button class="p ${on ? 'on' : ''}">${on ? t('e_placing') : t('e_place')}</button>
        <button class="up">▲</button><button class="del">🗑</button>
        <span class="pos">${h.pos ? esc(`[${h.pos.join(', ')}]`) : t('e_unplaced')}</span>`;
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
