// Build self-hosted fonts from the OFL files that `data-pipeline` downloads into data/raw/fonts:
//  - MapLibre glyph PBFs (SDF, 256-codepoint ranges): public/fonts/<fontstack>/<range>.pbf
//  - variable WOFF2 web fonts: public/fonts/web/*.woff2 (used by src/styles/fonts.css)
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fontDir = join(here, '..', '..', 'data', 'raw', 'fonts');
const outDir = join(here, '..', 'public', 'fonts');
const buildGlyphs = join(here, '..', 'node_modules', '.bin', 'build-glyphs');

// file -> fontstack name used in the map style's `text-font`.
// Neutral names: the PBFs are a converted (modified) format, and the OFL reserves the name
// "Source" for Adobe, so the derived glyph sets must not carry it (docs/DATA_LICENSES.md).
const glyphFonts = {
  'SourceSans3-Regular.ttf': 'hg-sans-regular',
  'SourceSans3-Semibold.ttf': 'hg-sans-semibold',
  'SourceSerif4-Semibold.ttf': 'hg-serif-semibold',
  'SourceSerif4-It.ttf': 'hg-serif-italic',
};
const webFonts = [
  'SourceSans3VF-Upright.ttf.woff2',
  'SourceSans3VF-Italic.ttf.woff2',
  'SourceSerif4Variable-Roman.ttf.woff2',
  'SourceSerif4Variable-Italic.ttf.woff2',
];

const require = (file) => {
  const src = join(fontDir, file);
  if (!existsSync(src)) {
    console.error(`Missing ${src}. Run \`npm run map:data\` first.`);
    process.exit(1);
  }
  return src;
};

rmSync(outDir, { recursive: true, force: true });
for (const [file, stack] of Object.entries(glyphFonts)) {
  const dest = join(outDir, stack);
  mkdirSync(dest, { recursive: true });
  execFileSync(buildGlyphs, [require(file), dest], { stdio: 'inherit' });
  console.log(`glyphs: ${stack}`);
}
mkdirSync(join(outDir, 'web'), { recursive: true });
for (const file of webFonts) {
  copyFileSync(require(file), join(outDir, 'web', file));
  console.log(`web font: ${file}`);
}
