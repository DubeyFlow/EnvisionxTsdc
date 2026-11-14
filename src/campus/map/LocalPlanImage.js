// Device-local raster preview only. No file is uploaded to a server or persisted.
export function decodeLocalPlan(file, { signal, createURL = value => URL.createObjectURL(value), revokeURL = value => URL.revokeObjectURL(value), createImage = () => new Image() } = {}) {
  if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || !file.size || file.size > 15 * 1024 * 1024) return Promise.reject(Error('Choose a PNG, JPEG or WebP image up to 15 MB.'));
  if (signal?.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
  return new Promise((resolve, reject) => {
    const url = createURL(file), image = createImage(); let revoked = false, settled = false;
    const dispose = () => { if (!revoked) { revokeURL(url); revoked = true; } };
    const finish = error => { if (settled) return; settled = true; signal?.removeEventListener('abort', abort); image.onload = image.onerror = null; if (error) { dispose(); reject(error); } else resolve({ url, name: file.name, width: image.naturalWidth, height: image.naturalHeight, dispose }); };
    const abort = () => { image.src = ''; finish(new DOMException('Aborted', 'AbortError')); };
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth > 12000 || image.naturalHeight > 12000 || image.naturalWidth * image.naturalHeight > 40000000) finish(Error('Use an image no larger than 12,000 pixels per side and 40 megapixels.'));
      else finish();
    };
    image.onerror = () => finish(Error('This file could not be decoded as a floor image.'));
    signal?.addEventListener('abort', abort, { once: true }); image.src = url;
  });
}
