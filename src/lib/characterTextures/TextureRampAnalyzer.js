const RED_LUMA = 0.2126;
const GREEN_LUMA = 0.7152;
const BLUE_LUMA = 0.0722;

const pixelLuma = (data, offset) => data[offset] * RED_LUMA + data[offset + 1] * GREEN_LUMA + data[offset + 2] * BLUE_LUMA;

const clamp = (value, low = 0, high = 255) => Math.max(low, Math.min(high, value));

const parseHexColour = value => {
  const match = String(value || '').trim().match(/^#?([0-9a-f]{6})$/i);
  if (!match) return null;
  return [
    parseInt(match[1].slice(0, 2), 16),
    parseInt(match[1].slice(2, 4), 16),
    parseInt(match[1].slice(4, 6), 16),
  ];
};

const validImageData = image => image && Number.isInteger(image.width) && Number.isInteger(image.height) && image.data?.length === image.width * image.height * 4;

const imageStats = image => {
  if (!validImageData(image)) throw new Error('A ramp image has invalid RGBA dimensions.');
  let count = 0, sum = 0, sumSquares = 0, min = Infinity, max = -Infinity;
  const colours = new Set();
  for (let offset = 0; offset < image.data.length; offset += 4) {
    if (image.data[offset + 3] <= 12) continue;
    const luma = pixelLuma(image.data, offset);
    count++;
    sum += luma;
    sumSquares += luma * luma;
    min = Math.min(min, luma);
    max = Math.max(max, luma);
    colours.add(`${image.data[offset]},${image.data[offset + 1]},${image.data[offset + 2]},${image.data[offset + 3]}`);
  }
  const mean = count ? sum / count : 0;
  return {
    opaquePixels: count,
    uniqueColours: colours.size,
    meanLuma: mean,
    stdLuma: count ? Math.sqrt(Math.max(0, sumSquares / count - mean * mean)) : 0,
    minLuma: count ? min : 0,
    maxLuma: count ? max : 0,
    rangeLuma: count ? max - min : 0,
  };
};

const compareLuma = (reference, target) => {
  if (!validImageData(reference) || !validImageData(target) || reference.width !== target.width || reference.height !== target.height) {
    throw new Error('Ramp variants must have identical RGBA dimensions.');
  }
  let count = 0, sumX = 0, sumY = 0, sumX2 = 0, sumY2 = 0, sumXY = 0, absoluteDelta = 0, squaredDelta = 0;
  for (let offset = 0; offset < reference.data.length; offset += 4) {
    if (reference.data[offset + 3] <= 12 || target.data[offset + 3] <= 12) continue;
    const x = pixelLuma(reference.data, offset);
    const y = pixelLuma(target.data, offset);
    count++;
    sumX += x; sumY += y; sumX2 += x * x; sumY2 += y * y; sumXY += x * y;
    const delta = y - x;
    absoluteDelta += Math.abs(delta);
    squaredDelta += delta * delta;
  }
  if (!count) return { opaquePixels: 0, correlation: 0, slope: 0, intercept: 0, rSquared: 0, meanAbsoluteDelta: 0, rmse: 0 };
  const meanX = sumX / count, meanY = sumY / count;
  const covariance = sumXY - sumX * sumY / count;
  const varianceX = sumX2 - sumX * sumX / count;
  const varianceY = sumY2 - sumY * sumY / count;
  const denominator = Math.sqrt(Math.max(0, varianceX * varianceY));
  const correlation = denominator > 1e-8 ? covariance / denominator : varianceX < 1e-8 && varianceY < 1e-8 && Math.abs(meanX - meanY) < 1e-8 ? 1 : 0;
  const slope = varianceX > 1e-8 ? covariance / varianceX : 0;
  const intercept = meanY - slope * meanX;
  return {
    opaquePixels: count,
    correlation,
    slope,
    intercept,
    rSquared: correlation * correlation,
    meanAbsoluteDelta: absoluteDelta / count,
    rmse: Math.sqrt(squaredDelta / count),
  };
};

export const deriveReferenceRampPaths = (path, count = 5) => {
  const normalized = String(path || '').replaceAll('/', '\\');
  const match = normalized.match(/_(\d{2})(?=(_Extra)?\.blp$)/i);
  if (!match) return [];
  return Array.from({ length: count }, (_, index) => `${normalized.slice(0, match.index)}_${String(index).padStart(2, '0')}${normalized.slice(match.index + match[0].length)}`);
};

export const analyzeReferenceRamp = entries => {
  const variants = (entries || []).filter(entry => entry?.imageData).sort((a, b) => Number(a.colorIndex) - Number(b.colorIndex));
  if (variants.length < 2) throw new Error('At least two texture variants are required for ramp analysis.');
  const first = variants[0];
  if (!validImageData(first.imageData)) throw new Error('The reference texture has invalid RGBA dimensions.');
  return {
    width: first.imageData.width,
    height: first.imageData.height,
    variants: variants.map(entry => ({ colorIndex: Number(entry.colorIndex), path: entry.path, stats: imageStats(entry.imageData) })),
    comparisons: variants.slice(1).map(entry => ({ colorIndex: Number(entry.colorIndex), ...compareLuma(first.imageData, entry.imageData) })),
  };
};

/**
 * Creates a read-only recolour proposal from a reference ramp image.
 *
 * The reference image supplies the per-pixel luminance structure. The target
 * colour supplies hue/chroma. Alpha and protected pixels are copied from the
 * current editor image, so this helper never mutates the working texture.
 */
export const buildRampPreview = ({ current, reference, targetColour, protectedMask = null, overrideMask = null } = {}) => {
  if (!validImageData(current) || !validImageData(reference) || current.width !== reference.width || current.height !== reference.height) {
    throw new Error('Ramp preview images must have identical RGBA dimensions.');
  }
  const target = parseHexColour(targetColour);
  if (!target) throw new Error('Ramp preview requires a valid target colour.');
  if (protectedMask && protectedMask.length !== current.width * current.height) throw new Error('Ramp preview protection mask has invalid dimensions.');
  if (overrideMask && overrideMask.length !== current.width * current.height) throw new Error('Ramp preview override mask has invalid dimensions.');

  const out = new Uint8ClampedArray(current.data);
  const targetLuma = target[0] * RED_LUMA + target[1] * GREEN_LUMA + target[2] * BLUE_LUMA;
  for (let pixel = 0; pixel < current.width * current.height; pixel++) {
    const offset = pixel * 4;
    if (current.data[offset + 3] <= 12 || protectedMask?.[pixel]) continue;
    // Explicit manual passes are authoritative for this read-only preview.
    // The ramp must not repaint deliberate black/dark artwork into the target
    // colour; the actual editor image remains the source of that override.
    if (overrideMask?.[pixel]) continue;

    const sourceLuma = pixelLuma(reference.data, offset);
    if (targetLuma <= 3) {
      // A literal black anchor has no chroma to scale. Keep the reference
      // contrast visible while moving the ramp into a dark neutral range.
      const darkLuma = sourceLuma * 0.18;
      out[offset] = darkLuma;
      out[offset + 1] = darkLuma;
      out[offset + 2] = darkLuma;
      continue;
    }

    // Offset the target colour around the exact source luminance. The target
    // chroma therefore changes, while the ramp's light/dark structure stays
    // anchored to the reference texture.
    const chroma = target.map((channel, index) => channel - targetLuma);
    let chromaScale = 1;
    for (const channel of chroma) {
      if (channel > 0) chromaScale = Math.min(chromaScale, (255 - sourceLuma) / channel);
      if (channel < 0) chromaScale = Math.min(chromaScale, (0 - sourceLuma) / channel);
    }
    chromaScale = clamp(chromaScale, 0, 1);
    out[offset] = clamp(sourceLuma + chroma[0] * chromaScale);
    out[offset + 1] = clamp(sourceLuma + chroma[1] * chromaScale);
    out[offset + 2] = clamp(sourceLuma + chroma[2] * chromaScale);
  }
  return new ImageData(out, current.width, current.height);
};
