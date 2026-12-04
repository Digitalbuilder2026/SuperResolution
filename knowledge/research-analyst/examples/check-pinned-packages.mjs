#!/usr/bin/env node
// Check the pinned SuperResolution stack against the public npm registry.
//
// For each pinned package it reports: does the pinned version exist, its licence
// (must be on the permissive allowlist), deprecation, publish date, unpacked size,
// its peerDependency on @tensorflow/tfjs (must accept 4.11.0), and whether the
// registry's `latest` dist-tag is newer than our pin (flag only; never auto-upgrade).
//
// Usage: node check-pinned-packages.mjs [path/to/package.json]
//   With a package.json path, it also confirms the file pins exactly these versions.
// Exit code: 0 = all checks pass, 1 = at least one FAIL.
// Source of truth: https://registry.npmjs.org/<name> (npm registry metadata API).
import { readFileSync } from 'node:fs';

const PINNED = {
  '@tensorflow/tfjs': '4.11.0',
  upscaler: '1.0.0',
  '@upscalerjs/esrgan-slim': '1.0.0',
  '@upscalerjs/esrgan-medium': '1.0.0',
  '@upscalerjs/esrgan-thick': '1.0.0',
  '@upscalerjs/maxim-deblurring': '0.1.0',
};
const TFJS = PINNED['@tensorflow/tfjs'];
const PERMISSIVE = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD']);

const parse = (v) => v.split('-')[0].split('.').map(Number);
const cmp = (a, b) => { const x = parse(a), y = parse(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
// Minimal range check for the forms these packages use: exact, ~x.y.z, ^x.y.z.
function satisfies(version, range) {
  const r = range.trim();
  if (/^\d/.test(r)) return cmp(version, r) === 0;
  const base = r.slice(1); const [M, m] = parse(base);
  if (r[0] === '~') return cmp(version, base) >= 0 && cmp(version, `${M}.${m + 1}.0`) < 0;
  if (r[0] === '^') return cmp(version, base) >= 0 && cmp(version, `${M + 1}.0.0`) < 0;
  throw new Error(`unsupported range ${range}`);
}

let failures = 0;
const fail = (msg) => { failures++; return `FAIL ${msg}`; };

for (const [name, pin] of Object.entries(PINNED)) {
  const res = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}`);
  if (!res.ok) { console.log(`${name}: ${fail(`registry HTTP ${res.status}`)}`); continue; }
  const doc = await res.json();
  const v = doc.versions[pin];
  if (!v) { console.log(`${name}@${pin}: ${fail('pinned version not on registry')}`); continue; }
  const latest = doc['dist-tags'].latest;
  const notes = [];
  notes.push(PERMISSIVE.has(v.license) ? `licence ${v.license}` : fail(`licence ${v.license} not permissive`));
  if (v.deprecated) notes.push(fail(`deprecated: ${v.deprecated}`));
  const peer = v.peerDependencies?.['@tensorflow/tfjs'];
  if (peer) notes.push(satisfies(TFJS, peer) ? `peer tfjs ${peer} ok` : fail(`peer tfjs ${peer} rejects ${TFJS}`));
  notes.push(cmp(latest, pin) > 0 ? `NEWER latest=${latest} (flag only)` : `latest=${latest}`);
  console.log(`${name}@${pin}  published ${doc.time[pin].slice(0, 10)}  unpacked ${(v.dist.unpackedSize / 1e6).toFixed(1)} MB`);
  console.log(`    ${notes.join(' | ')}`);
}

const pkgPath = process.argv[2];
if (pkgPath) {
  const deps = JSON.parse(readFileSync(pkgPath, 'utf8')).dependencies ?? {};
  for (const [name, pin] of Object.entries(PINNED)) {
    if (deps[name] !== pin) console.log(`package.json ${name}: ${fail(`has "${deps[name]}", expected exact "${pin}"`)}`);
  }
  console.log(`package.json pins checked: ${pkgPath}`);
}
console.log(failures ? `RESULT: ${failures} failure(s)` : 'RESULT: all checks pass');
process.exit(failures ? 1 : 0);
