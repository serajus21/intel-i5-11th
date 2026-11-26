// Cap total raster work as well as device-pixel ratio. A large external display
// must not silently multiply the drawing buffer. DOM labels remain full size.
export const RENDER_QUALITY = Object.freeze({
  balanced: Object.freeze({ maxRatio: 1.5, maxPixels: 2500000 }),
  efficient: Object.freeze({ maxRatio: 1, maxPixels: 1250000 }),
});

export function drawingSize(width, height, deviceRatio = 1, quality = 'balanced') {
  if (!(width > 0 && height > 0) || !Number.isFinite(width * height)) return null;
  if (!Object.prototype.hasOwnProperty.call(RENDER_QUALITY, quality)) throw new RangeError('Unknown rendering quality.');
  const limits = RENDER_QUALITY[quality];
  const ratio = Math.min(Number.isFinite(deviceRatio) && deviceRatio > 0 ? deviceRatio : 1,
    limits.maxRatio, Math.sqrt(limits.maxPixels / (width * height)));
  return { width, height, ratio, pixelWidth: Math.floor(width * ratio), pixelHeight: Math.floor(height * ratio) };
}
