// Licences of every package shipped to visitors (production dependencies, all depths).
// Prints the count per licence and fails if any licence is not on the allow-list, so a new
// copyleft or non-commercial dependency is noticed (owner policy, 2026-12-02). `npm run licences`.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWED = new Set([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  '0BSD',
  'CC0-1.0',
]);

const paths = execFileSync('npm', ['ls', '--omit=dev', '--all', '--parseable'], {
  encoding: 'utf8',
})
  .trim()
  .split('\n')
  .slice(1); // the first line is this project
const byLicence = new Map();
const rejected = [];
for (const dir of new Set(paths)) {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const licence = typeof pkg.license === 'string' ? pkg.license : (pkg.license?.type ?? 'UNKNOWN');
  const name = `${pkg.name}@${pkg.version}`;
  byLicence.set(licence, [...(byLicence.get(licence) ?? []), name]);
  const parts = licence.replace(/[()]/g, '').split(/ OR /);
  if (!parts.some((p) => ALLOWED.has(p.trim()))) rejected.push(`${name}: ${licence}`);
}
for (const [licence, names] of [...byLicence].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`${licence}: ${names.length} (${names.join(', ')})`);
}
if (rejected.length) {
  console.error(`\nNot on the allow-list:\n${rejected.join('\n')}`);
  process.exit(1);
}
console.log(`\n${paths.length} production packages, all on the allow-list.`);
