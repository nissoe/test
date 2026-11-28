// ממיר את רקעי ה-SVG (brand/backdrops) לתמונות JPG לאפליקציה (app/assets/backdrops).
// שימוש: python brand/build_backdrops.py && node brand/render_backdrops.mjs  (צריך את החבילה sharp)
import { readdirSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'backdrops');
const out = join(here, '..', 'app', 'assets', 'backdrops');
mkdirSync(out, { recursive: true });
for (const f of readdirSync(src).filter((f) => f.endsWith('.svg'))) {
  const name = f.replace('.svg', '.jpg');
  await sharp(join(src, f), { density: 72 }).jpeg({ quality: 82, mozjpeg: true }).toFile(join(out, name));
  console.log('rendered', name);
}
