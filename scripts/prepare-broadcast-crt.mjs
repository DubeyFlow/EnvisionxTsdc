import {mkdir} from 'node:fs/promises';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {prune} from '@gltf-transform/functions';
import {launchBrowser} from './browser-harness.mjs';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const source = await io.read('assets/models/retro_crt_tv.glb');
const root = source.getRoot();
const tube = root.listNodes().find(node => node.getName() === 'Object_7');
const glassOverlay = root.listNodes().find(node => node.getName() === 'Object_9');
if (!tube?.getMesh() || !glassOverlay?.getMesh()) throw new Error('Unexpected CRT source geometry');
// The new shader combines the faceplate and phosphor into a single opaque surface.
glassOverlay.dispose();
tube.getMesh().listPrimitives()[0].setMaterial(source.createMaterial('Broadcast tube'));
await source.transform(prune());

const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  const cabinet = root.listMaterials().find(material => material.getName() === '.017');
  for (const [texture, size, quality] of [
    [cabinet.getBaseColorTexture(), 1536, .94],
    [cabinet.getMetallicRoughnessTexture(), 1024, .92],
    [cabinet.getNormalTexture(), 1024, .96],
  ]) {
    const data = Buffer.from(texture.getImage()).toString('base64');
    const retouch = texture === cabinet.getBaseColorTexture();
    const image = await page.evaluate(async ({data, size, quality, retouch}) => {
      const source = new Image();
      source.src = 'data:image/png;base64,' + data;
      await source.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const context = canvas.getContext('2d', {alpha: false});
      context.imageSmoothingQuality = 'high';
      context.drawImage(source, 0, 0, size, size);
      if (retouch) {
        // Paint the fantasy stickers out of the cabinet atlas using adjacent
        // cabinet samples. Leave vents, fasteners and shell weathering intact.
        for (const [sourceX, sourceY, sourceWidth, sourceHeight, x, y, w, h] of [
          [8, 1070, 38, 92, 8, 1158, 38, 92],
          [1273, 323, 22, 99, 1090, 305, 185, 140],
          [918, 720, 126, 90, 914, 414, 126, 130],
          [915, 720, 137, 90, 902, 574, 137, 132],
          [613, 953, 118, 96, 597, 1173, 122, 133],
        ]) {
          context.drawImage(canvas, sourceX, sourceY, sourceWidth, sourceHeight, x, y, w, h);
        }
      }
      return canvas.toDataURL('image/jpeg', quality).split(',')[1];
    }, {data, size, quality, retouch});
    texture.setImage(Buffer.from(image, 'base64')).setMimeType('image/jpeg');
  }
  await mkdir('assets/models/broadcast', {recursive: true});
  await io.write('assets/models/broadcast/crt.glb', source);
} finally {
  await browser.close();
}
