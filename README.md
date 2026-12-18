# Car 3D Card 🚗

**Your car as an interactive 3D model on your Home Assistant dashboard, with live data pinned right where it belongs.**

Spin it, zoom it, tap a tire to see its pressure, tap the battery to open its history.
Recolor the body to match your real car, then press **Cabin** and the camera flies inside
to show climate, heated seats and steering wheel.

<p align="center">
  <img src="docs/demo.gif" width="60%" alt="The card rotating a car, changing body color and flying into the cabin">
</p>
<p align="center">
  <img src="docs/exterior.png" width="45%" alt="Exterior view with tire pressure, battery and window hotspots">
  <img src="docs/cabin.png" width="45%" alt="Cabin view with climate, steering wheel and seat heating hotspots">
</p>
<p align="center"><sub>Real recordings of the built-in preview with demo data. Model: “2016 Audi A4” by Villanueva-Jonatan-32621, CC BY 4.0 (not included).</sub></p>

## Why this card

Existing 3D car cards are tied to one brand or one integration. Car 3D Card works with **any car and any
integration**: you bring a `.glb` model, it pins **any Home Assistant entity** on it.

- 🧊 **Any 3D model** (`.glb` / `.gltf`), rendered by Google's [`<model-viewer>`](https://modelviewer.dev/), bundled in the card (no CDN).
- 📍 **Hotspots placed by tapping the car** in the visual editor. Positions are normalized to the model,
  so they survive a model change.
- 🎨 **Body recoloring** with metallic and gloss sliders, so a free model can wear your car's exact paint.
- 🪑 **Cabin view**: one button flies the camera inside and shows only the cabin hotspots
  (climate, seat heating/ventilation, heated wheel, inside temperature).
- 🛰️ **Top view**: a button lifts the camera above the roof to see every door and window at once.
  Cabin and top view buttons can each be turned off.
- 🟠 **Low level warning**: a battery or fuel point turns orange below the threshold you set (`low: 20`).
- 🔴 **Clear alerts**: an open door, an open window or an unlocked car turns its hotspot red and blinking,
  and the camera turns to face it.
- ⚡ **Charging animation**: the body fills with light up to the battery level, like a battery,
  with a gently moving edge; the charging port shows soft rings and the power.
- 🌗 **Light and dark scene**, following your Home Assistant theme.
- 🔒 **Lock button** with confirmation (for `lock.*` entities), or a simple status pill for a binary sensor.
- 📊 **Stats row** under the car (odometer, range, consumption, anything).
- 🛡️ **Safe by design**: hotspots open Home Assistant's own more-info dialog. The card never sends a command
  to your car by itself (the only exception is the lock button, which asks first).
- 🌍 English and Italian, picked from your Home Assistant language.

## Installation

### HACS (recommended)
[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=pietroguidetti02&repository=ha-car-3d-card&category=plugin)

1. HACS → ⋮ → **Custom repositories** → `https://github.com/pietroguidetti02/ha-car-3d-card`, type **Dashboard**.
2. Install **Car 3D Card** and reload the browser.

### Manual
Copy the files in `dist/` to `config/www/car3d/` (`car-3d-card.js`, plus the `draco_*` and `basis_transcoder.*`
decoders, needed only for Draco/KTX2-compressed models) and add it as a dashboard resource:
`/local/car3d/car-3d-card.js` (type: JavaScript module).

## Get a 3D model

The card doesn't ship any car model: car shapes and logos belong to their makers, and each model has
its own license. Some good sources:

- [Sketchfab](https://sketchfab.com/search?features=downloadable&q=car&type=models): filter by
  *Downloadable* and check the license (CC BY is fine for personal use, credit the author).
- Your car maker's configurator or press kit, sometimes.
- Any `.fbx` / `.obj` can be converted to `.glb` with [Blender](https://www.blender.org/)
  (File → Export → glTF 2.0).

> [!IMPORTANT]
> **Disclaimer.** This project only displays 3D files that you provide. You are responsible for making sure
> you have the right to use them (license, trademarks, terms of the site you got them from). The author
> takes no responsibility for models or any other content obtained illegally or in breach of its license.

Put the file in `config/www/car3d/`, for example `config/www/car3d/my-car.glb`, and use
`/local/car3d/my-car.glb` as the model. Keep it under ~5 MB so it loads fast on phones;
[gltf.report](https://gltf.report/) can compress it.

**Finding the paint material**: open the model on [gltf.report](https://gltf.report/) or in Blender and look
for the material used by the body (often `paint`, `body`, `carpaint`, `color`…). Put its name, or part of it,
in *Paint material*.

## Configuration

Everything can be done from the **visual editor**: add a card, search for *Car 3D Card*, then
**+ Add point** → pick an entity → **📍 Place** → tap the car in the preview.

```yaml
type: custom:car-3d-card
name: My car
model: /local/car3d/my-car.glb
color: "#1b2742"
paint_material: [paint]
metallic: 0.3
roughness: 0.3
lock: lock.my_car_doors
hotspots:
  - entity: sensor.my_car_battery
    icon: mdi:battery-charging
    pos: [0.9, 0.6, -0.6]
  - entity: binary_sensor.my_car_windows
    icon: mdi:car-door-lock
    label: Windows
    pos: [-0.9, 0.85, 0.1]
  - entity: sensor.my_car_tire_front_left
    icon: mdi:tire
    pos: [-0.9, 0.15, 0.65]
  # shown only in the cabin view
  - entity: climate.my_car
    icon: mdi:air-conditioner
    label: Climate
    cabin: true
    pos: [0, 0.57, 0.33]
  - entity: select.my_car_driver_seat_heating
    icon: mdi:car-seat-heater
    label: Driver
    cabin: true
    pos: [0.38, 0.47, -0.08]
stats:
  - sensor.my_car_odometer
  - entity: sensor.my_car_range
    name: Range
```

| Option | Default | Description |
|---|---|---|
| `model` | **required** | Path or URL of a `.glb` / `.gltf` file |
| `name` | | Title shown on the top left |
| `height` | `380` | Height of the 3D area in px |
| `color` | | Body color, `"#rrggbb"` or `[r, g, b]` |
| `paint_material` | `paint` | Material name(s) to recolor (substring match, case-insensitive) |
| `interior_color` / `interior_material` | | Tint the cabin (e.g. black seats): color and material name(s) |
| `metallic` / `roughness` | `0.6` / `0.15` | Paint finish, 0–1 |
| `lock` | | `lock.*` → lock/unlock button with confirmation. `binary_sensor.*` → status only |
| `hotspots` | `[]` | Points on the car, see below |
| `stats` | `[]` | Entities (or `{entity, name}`) shown under the car |
| `strip_prefix` | | Text removed from the start of friendly names (e.g. your car's name) |
| `auto_rotate` | `true` | Slow rotation when idle |
| `camera_orbit` | `35deg 70deg auto` | Starting camera, [model-viewer syntax](https://modelviewer.dev/docs/#entrydocs-stagingandcameras-attributes-cameraOrbit) |
| `exposure` | `1` | Scene brightness |
| `cabin_target` | `[0, 0.48, 0.15]` | Normalized point the cabin camera looks at |
| `cabin_orbit` | `180deg 55deg 1.1m` | Cabin camera orbit around the target (`180deg` = from behind) |
| `cabin_fov` | `90deg` | Cabin field of view |
| `theme` | `auto` | Scene background: `auto` (follow HA), `light`, `dark` |
| `alert_focus` | `true` | Turn the camera towards a new alert |
| `cabin_button` / `top_button` | `true` | Show the Cabin / Top view buttons |
| `charge_style` | `fill` | Charging animation: `fill` (body fills up to the battery level), `breathe`, `none` |
| `charge_color` | `#7fd4ff` | Color of the charging glow |
| `debug` | `false` | Double-click the model to read a position |

**Hotspot options**: `entity`, `icon`, `label`, `pos: [x, y, z]`, `cabin: true` (cabin view only),
`alert: false` (never red), `low: 20` (orange below 20, for a charging port it checks `level`), `alert_on: [states]` (custom red states),
`charge: true` + `power: sensor.x` + `level: sensor.battery_percent` (charging port: while the entity is
`on`/`charging` the port shows rings and the body fills with light up to the battery level).

**Positions** are normalized to the model's bounding box: `x` −1…1 side to side, `y` 0…1 bottom to top,
`z` −1…1 rear to front. The editor's 📍 Place fills them for you.

## Tips
- Climate, seat heating and steering wheel heating entities from most car integrations
  (BYD, Tesla, Kia/Hyundai, VW, BMW…) work as cabin hotspots: the more-info dialog gives you their controls.
- A tight cabin view? Increase the radius in `cabin_orbit` (e.g. `1.5m`) or move `cabin_target`.
- Some free models put the steering wheel on the right (UK versions): mirror the hotspots' `x` if needed.

## Development
`anteprima.html` is a standalone preview with fake Home Assistant data:
`python -m http.server 8765` in the repo, then open
`http://localhost:8765/anteprima.html?model=models/my-car.glb&paint=paint`.
The card source is `src/car-3d-card.js`; `python tools/build.py` bundles it with `vendor/model-viewer.min.js` into `dist/`.
`python tools/screenshots.py my-car.glb paint` regenerates the images in `docs/` (Playwright + Edge).
Models go in `models/`, which is git-ignored.

## License
MIT. The release file bundles `<model-viewer>` 3.5.0 (Apache-2.0) and three.js (MIT), so nothing is loaded
from a CDN and the card works on offline installs. The decoders for Draco/KTX2-compressed models (Draco and
Basis Universal, both Apache-2.0) ship in `dist/` too, so no model needs anything external. 3D models are not included.

## Support

If this project is useful to you, you can buy me a **tea** 🍵 (I don't drink coffee!):
**[paypal.me/PeteGuidetti](https://www.paypal.me/PeteGuidetti)**

<details>
<summary>📱 PayPal QR code</summary>
<br>
<img src="docs/paypal-qr.jpg" width="160" alt="PayPal QR code for paypal.me/PeteGuidetti">
</details>

---

<p align="center">
  ⭐ <b>If Car 3D Card made your dashboard cooler, please star the repo!</b> ⭐<br>
  It helps other Home Assistant users find it. Screenshots of your car and ideas are welcome in the issues.
</p>
