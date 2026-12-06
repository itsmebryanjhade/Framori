export const MAX_PHOTOS = 100;
export const MAX_PHOTO_BYTES = 52_428_800;
export const MAX_FRAME_BYTES = 26_214_400;
export const SOCIAL_LONG_EDGE = 2048;
const MAX_OUTPUT_DIMENSION = 8192;
const MAX_OUTPUT_PIXELS = 32_000_000;

export const defaultEdit = () => ({ zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, fitMode: 'cover' });

export function rotatedSize(size, rotation) {
  const r = ((rotation % 360) + 360) % 360;
  return r === 90 || r === 270
    ? { width: size.height, height: size.width }
    : { width: size.width, height: size.height };
}

// Mutates edit.offsetX/offsetY to keep the photo covering the target; returns the draw scale.
export function clampEdit(photo, edit, targetWidth, targetHeight) {
  const rotated = rotatedSize(photo, edit.rotation);
  const pick = edit.fitMode === 'contain' ? Math.min : Math.max;
  const scale = pick(targetWidth / rotated.width, targetHeight / rotated.height) * edit.zoom;
  const maxX = Math.max(0, ((rotated.width * scale) - targetWidth) / 2) / targetWidth;
  const maxY = Math.max(0, ((rotated.height * scale) - targetHeight) / 2) / targetHeight;
  edit.offsetX = Math.max(-maxX, Math.min(maxX, edit.offsetX));
  edit.offsetY = Math.max(-maxY, Math.min(maxY, edit.offsetY));
  return { scale };
}

export function constrainOutputSize(width, height) {
  const dimensionScale = Math.min(1, MAX_OUTPUT_DIMENSION / width, MAX_OUTPUT_DIMENSION / height);
  const pixelScale = Math.min(1, Math.sqrt(MAX_OUTPUT_PIXELS / (width * height)));
  const scale = Math.min(dimensionScale, pixelScale);
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale))
  };
}

export function photoLimitedSize(photo, edit, frameRatio) {
  const rotated = rotatedSize(photo, edit.rotation);
  // Output width where one photo pixel maps to one output pixel (scale === 1).
  const pick = edit.fitMode === 'contain' ? Math.max : Math.min;
  const width = pick(rotated.width, rotated.height * frameRatio) / edit.zoom;
  return constrainOutputSize(width, width / frameRatio);
}

export function outputSize(photo, edit, frame, resolution) {
  if (resolution === 'frame') return constrainOutputSize(frame.width, frame.height);
  const photoSize = photoLimitedSize(photo, edit, frame.width / frame.height);
  if (resolution !== 'social') return photoSize;
  const ratio = frame.width / frame.height;
  let width = ratio >= 1 ? SOCIAL_LONG_EDGE : SOCIAL_LONG_EDGE * ratio;
  let height = ratio >= 1 ? SOCIAL_LONG_EDGE / ratio : SOCIAL_LONG_EDGE;
  const noUpscale = Math.min(1, photoSize.width / width, photoSize.height / height);
  return constrainOutputSize(width * noUpscale, height * noUpscale);
}

const UNSAFE = /[<>:"/\\|?*\u0000-\u001F]/g;

export function outputName(originalName, index, pattern, usedNames, extension) {
  const originalBase = originalName.replace(/\.[^.]+$/, '') || 'photo';
  const requestedBase = pattern === 'sequence'
    ? `framori_${String(index + 1).padStart(3, '0')}`
    : `${originalBase}_framed`;
  const safeBase = requestedBase.replace(UNSAFE, '_').slice(0, 100);
  let candidate = `${safeBase}.${extension}`;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${safeBase}_${suffix}.${extension}`;
    suffix += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

export function safeZipName(value) {
  const cleanName = value
    .replace(/\.zip$/i, '')
    .replace(UNSAFE, '_')
    .trim()
    .replace(/[. ]+$/g, '')
    .slice(0, 80);
  return `${cleanName || 'framori-export'}.zip`;
}

export const extensionFor = (format) => (format === 'png' ? 'png' : 'jpg');

// The first output name of a batch, shown as a live example in settings.
export const exampleName = (fileName, naming, format) =>
  outputName(fileName, 0, naming, new Set(), extensionFor(format));
