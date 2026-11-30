# Car 3D Card – auto 3D interattiva per le dashboard di Home Assistant

Contesto per chi (persona o agente AI) lavora su questo progetto. Lingua di lavoro: italiano.
README.md (pubblico, GitHub/HACS) e' in inglese.

## Obiettivo
Scheda Lovelace (`custom:car-3d-card`, categoria HACS **Dashboard/plugin**) che mostra un'auto qualsiasi
come modello 3D (.glb/.gltf, con `<model-viewer>` di Google da jsDelivr) con le entita' di HA appuntate sopra.
Nata il 26/11/2026 per la vista Veicoli dell'HA di casa (BYD ATTO 2 e Audi A4 Allroad).

Vincoli:
1. **Nessun modello 3D nel repo**: licenze e marchi. I .glb stanno in `models/` (git-ignorata).
2. **La scheda non comanda mai l'auto da sola**: i punti aprono il more-info di HA. Unica eccezione il
   pulsante blocca/sblocca (solo con `lock.*`, con conferma).
3. Un solo file JS, niente build: `dist/car-3d-card.js` e' il sorgente.

## Struttura
```
car-3d-card/
  dist/car-3d-card.js   la scheda + editor visuale (en/it da hass.locale)
  hacs.json             filename car-3d-card.js (HACS lo cerca in dist/)
  anteprima.html        anteprima senza HA (hass finto); servire con python -m http.server 8765
  tools/screenshots.py  GIF e PNG del README in docs/ (Playwright + Edge): python tools/screenshots.py <file.glb> <materiale>
  tools/prova_abitacolo.py  provini dell'inquadratura abitacolo -> docs/_prova_abitacolo.png (ignorato da git)
  models/               .glb locali, NON pubblicati
  docs/                 demo.gif, exterior.png, cabin.png
```

## Come funziona
- Posizioni normalizzate sul riquadro del modello: x -1..1 (lato), y 0..1 (basso->alto), z -1..1 (dietro->davanti).
  `_toWorld()` converte; `_hitPos()` fa il contrario (Posiziona dall'editor, `debug: true` col doppio clic).
- Colore: `paint_material` = nome (anche parziale) dei materiali, su cui imposta baseColorFactor/metallic/roughness.
  Se la vernice del modello e' una texture colorata, il colore viene moltiplicato (non sostituito).
- Abitacolo: camera prima dietro l'auto, poi `cameraTarget` = `cabin_target` e orbita stretta.
  **Trappola**: model-viewer limita il campo visivo con `max-field-of-view` (auto): va sbloccato
  (`maxFieldOfView = '110deg'`) altrimenti `fieldOfView` 90 viene ignorato e la vista sembra zoomata.
  Valori scelti coi provini del 27/11: target [0, 0.62, 0.3], orbita `180deg 75deg 1.3m` (dal sedile posteriore).
- Modelli con rotazioni/scale strane nei nodi spostano i punti: per atto2.glb sono state tolte (rotazione 34 gradi, scala 0.01).

## Modelli usati in casa (non pubblicati)
- `audia4allroad.glb`: Sketchfab "2016 Audi A4 - Driving School 2017" di Villanueva-Jonatan-32621, **CC BY 4.0**
  -> usato per le immagini del README con credito. Materiale vernice `color_garage`.
- `atto2.glb`: BYD ATTO 2 da Sketchfab, **licenza sconosciuta** -> non usarlo in immagini pubbliche.
  Guida a DESTRA (versione UK). Materiale vernice `phong1SG1`; interni beige resi neri nel file.
- `toycar.glb`: modello di prova.

## Pubblicare una nuova versione
1. Modificare `dist/car-3d-card.js`, alzare `VERSION` in testa e CHANGELOG.md.
2. Copiarlo in `C:\DockerConfig\HA\www\car3d\car-3d-card.js` e alzare `?v=` in `.storage/lovelace_resources` (poi riavvio HA).
3. Se cambia l'aspetto: `python tools/screenshots.py audia4allroad.glb color_garage`.
4. Commit, `git push`, aspettare **Validate** verde su Actions.
5. SOLO DOPO i test verdi: `gh release create vX.Y.Z -R pietroguidetti02/ha-car-3d-card --title vX.Y.Z --notes "..."`.
- Autore dei commit: pietroguidetti02 con indirizzo noreply di GitHub (config locale), mai l'email personale.

## Stato
- [x] Pubblicata (27/11/2026): https://github.com/pietroguidetti02/ha-car-3d-card, release v1.0.0, Validate verde (HACS + sintassi), 11 topic.
- [ ] Elenco ufficiale HACS: PR https://github.com/hacs/default/pull/15074 (27/11/2026, controlli verdi), in attesa di revisione umana. Non toccare il ramo `pietroguidetti02-add-car-3d-card` del fork `pietroguidetti02/default` finche' e' aperta.
- [ ] Idee: comandi protetti da codice per clima/sedili (serve PIN BYD, vedi diario HA), animazione porte aperte.

## v1.1.0 (28/11/2026)
Release pubblicata su GitHub: colori esatti, animazione ricarica a batteria (fill/breathe/none), avvisi chiari, tema chiaro/scuro, colore interni, volo animato nell'abitacolo.
File solo locali (nel .gitignore, contengono IP/foto private): `tools/cattura_ha.py`, `tools/cattura_cabina_ha.py`, `docs/_*`, modelli `.glb`.

## v1.2.0 / v1.3.0 (30/11/2026)
- Il sorgente e' `src/car-3d-card.js`. `python tools/build.py` crea `dist/car-3d-card.js` unendo model-viewer (`vendor/`, niente CDN) e la card: **ricostruire sempre dopo ogni modifica** e copiare dist in HA.
- Testi nell'HTML passano da `esc()` (richiesta revisore HACS).
- 1.3.0: vista dall'alto (`_setView('top')`), pulsanti disattivabili, avviso livello basso `low`.
