// Build MapLibre glyph PBFs (SDF, 256-codepoint ranges) from the OFL fonts that
// `data-pipeline` downloads into data/raw/fonts. Output: public/fonts/<fontstack>/<range>.pbf
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fontDir = join(here, '..', '..', 'data', 'raw', 'fonts');
const outDir = join(here, '..', 'public', 'fonts');
const buildGlyphs = join(here, '..', 'node_modules', '.bin', 'build-glyphs');

const fonts = {
  'NotoSans-Regular.ttf': 'Noto Sans Regular',
  'NotoSans-Bold.ttf': 'Noto Sans Bold',
};

for (const [file, stack] of Object.entries(fonts)) {
  const src = join(fontDir, file);
  if (!existsSync(src)) {
    console.error(`Missing ${src}. Run the basemap build first (npm run map:data).`);
    process.exit(1);
  }
  const dest = join(outDir, stack);
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  execFileSync(buildGlyphs, [src, dest], { stdio: 'inherit' });
  console.log(`glyphs: ${stack}`);
}
