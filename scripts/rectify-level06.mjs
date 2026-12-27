import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {launchBrowser} from './browser-harness.mjs';

const [source] = process.argv.slice(2);
if (!source) throw new Error('Pass the source Level 06 photograph as the first argument.');
const out = 'artifacts/live-campus-2';
const photo = await readFile(source, 'base64');
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  const result = await page.evaluate(async photo => {
    const image = new Image();
    image.src = 'data:image/jpeg;base64,' + photo;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1376;
    canvas.height = 1835;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const source = context.getImageData(0, 0, canvas.width, canvas.height);
    // Corners of the printed poster, clockwise, measured on the 2752px review image.
    // The bottom-left lies just beyond the photo. Intersect its visible edges.
    const corners = [[300,639], [2465,759], [2662,3015], [-12,2924]];
    const [[ax,ay],[bx,by],[cx,cy],[dx,dy]] = corners.map(([x,y]) => [x/2,y/2]);
    const x1 = bx - cx, x2 = dx - cx, x3 = ax - bx + cx - dx;
    const y1 = by - cy, y2 = dy - cy, y3 = ay - by + cy - dy;
    const determinant = x1 * y2 - x2 * y1;
    const p = (x3 * y2 - x2 * y3) / determinant;
    const q = (x1 * y3 - x3 * y1) / determinant;
    const ux = bx - ax + p * bx, vx = dx - ax + q * dx;
    const uy = by - ay + p * by, vy = dy - ay + q * dy;
    canvas.width = 1100;
    canvas.height = 1050;
    const target = context.createImageData(canvas.width, canvas.height);
    for (let row = 0; row < target.height; row++) {
      for (let col = 0; col < target.width; col++) {
        const u = col / (target.width - 1), v = row / (target.height - 1);
        const w = 1 + p * u + q * v;
        const x = (ax + ux * u + vx * v) / w;
        const y = (ay + uy * u + vy * v) / w;
        const a = Math.floor(x), b = Math.floor(y), tx = x - a, ty = y - b;
        const k = (row * target.width + col) * 4;
        if (a < 0 || b < 0 || a + 1 >= source.width || b + 1 >= source.height) continue;
        const i = (b * source.width + a) * 4, stride = source.width * 4;
        for (let channel = 0; channel < 3; channel++) {
          target.data[k + channel] = (1-ty)*((1-tx)*source.data[i+channel] + tx*source.data[i+channel+4])
            + ty*((1-tx)*source.data[i+channel+stride] + tx*source.data[i+channel+stride+4]);
        }
        target.data[k + 3] = 255;
      }
    }
    context.putImageData(target, 0, 0);
    return canvas.toDataURL('image/png').split(',')[1];
  }, photo);
  await mkdir(out, {recursive:true});
  await writeFile(out + '/rectified-reference.png', Buffer.from(result, 'base64'));
} finally {
  await browser.close();
}
