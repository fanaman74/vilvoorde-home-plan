// Distances use the model's local metre grid. Negative Z points to the garden.
// Each proposal is a translation from the original pose, never an incremental edit.
const trials = {
  ground: [
    { names: ['Grey corner sofa'], dx: 0, dz: .20 },
    { names: ['Dining table', 'Dining chair', 'Table leg', 'Front multicolour rug'], dx: -.20, dz: -.25 },
  ],
  attic: [{ names: ['Attic desk', 'Attic desk chair'], dx: 0, dz: -.40 }],
};

export function createLayoutSwitch(levels) {
  const moves = [];
  for (const [id, rules] of Object.entries(trials)) {
    for (const obj of levels[id].children) {
      const rule = rules.find(r => r.names.includes(obj.name));
      if (rule) moves.push({ obj, x: obj.position.x, z: obj.position.z, ...rule });
    }
  }
  return proposed => {
    for (const { obj, x, z, dx, dz } of moves) {
      obj.position.x = x + (proposed ? dx : 0);
      obj.position.z = z + (proposed ? dz : 0);
    }
  };
}

// A shared edge for each pair of units keeps the estimates from overlapping.
// The last unit fills the blind corner. The return run starts at its front face.
export const kitchen = {
  left: 5.34, sinkStart: 5.87, corner: 6.605, right: 7.20,
  rear: -9.18, front: -8.59, end: -7.80,
};

// Centre the camera on the actual subject, then fit all eight corners in
// camera space. This also handles a very narrow phone or a wide dashboard.
export const bounds = {
  ground:   [0, 7.44, -11.46, 0, 0, 3.1],
  first:    [0, 7.44, -10.75, 0, 0, 3.1],
  attic:    [0, 7.44, -9.42, 0, 0, 3.1],
  basement: [4, 7.48, -9.42, 0, 0, 2.7],
  garden:   [-4.25, 9.25, -28.65, -9.3, 0, 3],
  all:      [-4.25, 9.25, -28.65, 0, -4.55, 11.8],
};

export function fitSpan(box, right, up, aspect) {
  const [x0, x1, z0, z1, y0, y1] = box;
  const extent = axis => Math.abs(axis.x) * (x1 - x0)
    + Math.abs(axis.y) * (y1 - y0) + Math.abs(axis.z) * (z1 - z0);
  return Math.max(extent(right) / aspect, extent(up)) * 1.10;
}

export function scaleLength(pixelsPerMetre) {
  const target = 96 / pixelsPerMetre;
  const base = 10 ** Math.floor(Math.log10(target));
  return base * (target / base >= 5 ? 5 : target / base >= 2 ? 2 : 1);
}
