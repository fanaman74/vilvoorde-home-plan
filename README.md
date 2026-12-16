# House study

A standalone Three.js house and garden viewer. The initial furniture positions reproduce the existing study. All measurements are estimates. Check the real clearance before moving furniture or ordering units.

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

Open http://127.0.0.1:4173 or open the built `docs/index.html` in a browser. The build also writes `outputs/house-3d-viewer.html`. Neither file requires a network connection. Edit `work/model/viewer.js` for geometry and interaction, `study.js` for layout offsets and fit settings, and `shell.html` and `style.css` for presentation. Rebuild after edits.

## Verification

```sh
npx playwright install chromium
npm run check:web
```

With Microsoft Edge installed, set `BROWSER_CHANNEL=msedge` to use Edge. The checks exercise view selection, the measuring tool, layout changes, indoor and outdoor controls, mobile sizing and both exports.

## Privacy and Home Assistant

Keep your home model private. The viewer omits the original map registration, parcel identifiers and street name, but the building layout is still distinctive. The model and GLB include room contents. Prior revisions and published copies may still contain location data.

Use a trusted private host for the standalone HTML and embed its private URL in a dashboard iframe. Verify access from outside your home before sharing a link. Live device control is not included. Do not put credentials in the HTML.

The bundled Three.js license is in `docs/THIRD-PARTY-NOTICES.txt`.
