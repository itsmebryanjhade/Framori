const SHAPES = [
  [1, 'Square'],
  [0.8, '4:5'],
  [1.25, '5:4'],
  [16 / 9, '16:9'],
  [9 / 16, '9:16']
];
const SHAPE_TOLERANCE = 0.02;

export const orientationOf = (width, height) => (width >= height ? 'landscape' : 'portrait');

export function shapeLabel(width, height) {
  const ratio = width / height;
  const match = SHAPES.find(([target]) => Math.abs(ratio - target) <= SHAPE_TOLERANCE);
  if (match) return match[1];
  return orientationOf(width, height) === 'landscape' ? 'Landscape' : 'Portrait';
}

export const sortByLastUsed = (frames) => [...frames].sort((a, b) => b.lastUsed - a.lastUsed);

export function frameIdFor(selection, orientation) {
  if (selection.mode === 'all') return selection.allId;
  return (orientation === 'portrait' ? selection.portraitId : selection.landscapeId) ?? null;
}

export const selectionReady = (selection) =>
  selection.mode === 'all' ? Boolean(selection.allId) : Boolean(selection.portraitId || selection.landscapeId);

export const missingOrientations = (selection, orientations) =>
  [...orientations].filter((orientation) => !frameIdFor(selection, orientation));
