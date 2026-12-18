# Changelog

## 1.3.1
- Draco and KTX2 decoders now ship in `dist/` next to the card: compressed models load offline too, nothing is fetched from gstatic.com.
- When a model can't be loaded, the card shows the reason (e.g. 404, wrong file) instead of a generic message.

## 1.3.0
- **Top view**: new button next to Cabin, the camera flies above the roof and back out the same way.
- `cabin_button` / `top_button` options (also in the editor) to show only the views you want.
- **Low level warning**: hotspot option `low` turns a battery/fuel point orange below the threshold.

## 1.2.0
- `<model-viewer>` is now bundled in `dist/car-3d-card.js`: no JavaScript is loaded from a CDN, works offline.
- All names, icons and config values are HTML-escaped before rendering (entity friendly names can no longer inject markup).

## 1.1.0 - 2026-11-27
- **Fix: body colors are now accurate.** Colors were passed to the renderer as linear values and looked much
  lighter than picked. If you tuned a color by eye on 1.0.0, pick it again.
- **Charging animation**: a hotspot with `charge: true` marks the charging port; while its entity is on it shows soft rings
  and the power (`power:` sensor, W or kW), and the body fills with light up to the battery level (`level:` sensor),
  like a battery. `charge_style: fill | breathe | none`, `charge_color`. All selectable in the visual editor.
- **Interior color**: `interior_color` + `interior_material` tint the cabin (e.g. black seats), also from the editor.
- **New cabin view**: from above, just behind the front seats (dashboard, wheel and both seats in one shot).
- **Clear alerts**: red hotspots blink, and the camera turns towards a new alert (`alert_focus: false` to disable).
- **Light / dark scene** following the Home Assistant theme (`theme: auto | light | dark`).

## 1.0.0 - 2026-11-27
- First public release.
- Any `.glb`/`.gltf` model, hotspots placed by tapping the car, normalized positions.
- Body recoloring (color, metallic, roughness).
- Cabin view with cabin-only hotspots.
- Lock button with confirmation, red alerts for open doors/windows, stats row.
- Visual editor, English and Italian.
