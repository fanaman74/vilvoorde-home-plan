# House study

A standalone Three.js house and garden viewer. The initial furniture positions reproduce the existing study. All measurements are estimates. Check the real clearance before moving furniture or ordering units.

## Walk through the house

Open `docs/index.html` in a WebGL 2 browser. Select **Walk** on a floor or in the garden. The room menu has 19 starting points. Drag to look, use W/A/S/D to move, or use the arrow keys to advance, reverse and turn. On a touchscreen, hold the four arrows. **Reset** returns to the first stop. Escape returns to 3D. Use the floor tabs to switch storeys.

For a first tour, start at **Ground floor → Walk → Arch**, walk through the lounge and step out onto the patio. Select **Dusk** to compare late sunlight with warm room lighting. Use **Options** on a phone. Choose **Plan** to check a distance and **3D** to orbit.

- The walking map shows your position and direction. In Walk, internal doors and the rear passage are open. The walkable area covers the rooms and main garden. Use the room menu to reposition if furniture blocks a route. The garage and outbuildings are exterior models.
- Day, Dusk and Night are illustrative lighting studies. They do not calculate solar orientation for an address. The model uses locally generated wood, fabric, plaster, stone and grass textures.
- Sloped ceilings, gable walls and lighting are preview details. The estimated attic staircase was fitted to the existing stair opening. Treat the stair geometry and the walking boundaries as visual approximations.
- A PNG includes the on-screen annotations, including any visible Home Assistant readings. GLB exports the house and selected furniture arrangement without the walking camera, preview lighting or live readings.

## Compare layouts

- Use **3D** to orbit, zoom and pan. **Plan** gives a top-down cutaway with a metric scale. Choose **Measure** and select two points for a horizontal distance. Selecting a third point starts again. Escape leaves measurement mode.
- On the ground floor or in the attic, choose **Proposed** to compare furniture positions without moving the camera. **Current** restores every original position. The choice carries across floors. On smaller screens, open **Options** to access the layers and layout.
- **Garden** and **All levels** show the outdoor model. Indoor floor views hide it. From All levels, choosing Plan opens the ground floor.
- **PNG** saves the current view with visible labels or a measurement. **GLB** saves the selected furniture layout for the entire house and garden with full walls. Measurements and labels are excluded.

## Proposed moves

| Group | Change from current |
| --- | --- |
| Lounge sofa | 20 cm towards the arch |
| Dining table, four chairs and rug | 20 cm towards the radiator and 25 cm towards the arch |
| Attic desk and chair | 40 cm towards the rear wall |

Both versions use the same estimated kitchen units. The revised return starts at the front of the blind corner, and the dishwasher meets the sink unit at a shared edge. Check the dimensions on site. The wall openings, sloped roof and door positions remain approximate.

## Build and open

Use Node.js 22 or newer.

```sh
npm ci
npm run build
npm run dev
```

Open http://127.0.0.1:4173 or open the built `docs/index.html` in a browser. The build also writes `outputs/house-3d-viewer.html`. Neither file requires a network connection. Edit `work/model/viewer.js` for geometry and interaction, `study.js` for layout offsets and fit settings, and `shell.html` and `style.css` for presentation. Walking controls and boundaries are in `tour.js`. Surface maps, ceilings and the three light settings are in `finishes.js`. Rebuild after edits.

## Verification

```sh
npm run check:card
npx playwright install chromium
npm run check:web
```

With Microsoft Edge installed, set `BROWSER_CHANNEL=msedge` to use Edge. The checks exercise the local card with simulated readings, Walk, room switching, lighting, view selection, the measuring tool, layout changes, indoor and outdoor controls, mobile sizing and both exports.

## Privacy and Home Assistant

Keep your home model private. The viewer omits the original map registration, parcel identifiers and street name, but the building layout is still distinctive. The model and GLB include room contents. Prior revisions and published copies may still contain location data.

The optional [Home Assistant card](home-assistant/README.md) reflects light state and temperature in the room labels. It opens native device controls when you choose a room button below the viewer. The standalone viewer has no login, device mapping or network connection.

The bundled Three.js license is in `docs/THIRD-PARTY-NOTICES.txt`.
