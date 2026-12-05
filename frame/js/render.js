import { clampEdit, outputSize } from './output.js';
import { orientationOf } from './frames.js';

const DECODE_ERROR = 'The image could not be decoded.';

async function decode(source) {
  try {
    return await createImageBitmap(source);
  } catch {
    throw new Error(DECODE_ERROR);
  }
}

export async function loadPhoto(file, previewLongEdge = 1200) {
  const full = await decode(file);
  try {
    const { width, height } = full;
    const scale = Math.min(1, previewLongEdge / Math.max(width, height));
    const preview = await createImageBitmap(full, {
      resizeWidth: Math.max(1, Math.round(width * scale)),
      resizeHeight: Math.max(1, Math.round(height * scale)),
      resizeQuality: 'high'
    });
    return { width, height, orientation: orientationOf(width, height), preview };
  } finally {
    full.close();
  }
}

export async function loadFrameImage(blob) {
  const image = await decode(blob);
  return { image, width: image.width, height: image.height };
}

export function hasTransparency(image) {
  const scale = Math.min(1, 1024 / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 250) return true;
  }
  return false;
}

// source.width/height is the size of source.image; offsets are fractions of the target,
// so a preview and the full photo produce the same framing.
export function drawComposite(canvas, width, height, source, edit, frameImage) {
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const { scale } = clampEdit(source, edit, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(
    (canvas.width / 2) + (edit.offsetX * canvas.width),
    (canvas.height / 2) + (edit.offsetY * canvas.height)
  );
  ctx.rotate((edit.rotation * Math.PI) / 180);
  ctx.drawImage(
    source.image,
    -(source.width * scale) / 2,
    -(source.height * scale) / 2,
    source.width * scale,
    source.height * scale
  );
  ctx.restore();

  if (frameImage) ctx.drawImage(frameImage, 0, 0, canvas.width, canvas.height);
}

export async function renderOutput(photo, frame, settings) {
  const size = outputSize(photo, photo.edit, frame, settings.resolution);
  const bitmap = await decode(photo.file);
  try {
    const canvas = typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(1, 1)
      : document.createElement('canvas');
    drawComposite(canvas, size.width, size.height,
      { image: bitmap, width: photo.width, height: photo.height }, photo.edit, frame.image);
    const type = settings.format === 'png' ? 'image/png' : 'image/jpeg';
    return await (canvas.convertToBlob
      ? canvas.convertToBlob({ type, quality: settings.quality })
      : new Promise((resolve, reject) => canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be encoded.'))),
        type, settings.quality)));
  } finally {
    bitmap.close();
  }
}
