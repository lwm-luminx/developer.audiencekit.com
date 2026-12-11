// Vite plugin: writes third-party-licenses.txt beside the browser bundle, with the name, version, license and full
// license text of every npm package whose code ends up in the JavaScript the browser downloads. Inline @license
// comments only cover packages that ship them; this covers all of them. No dependencies of its own.
// Same file in hotmess.social, audience-kit.github.io, developer.audiencekit.com, audience_kit_api and hedonism_bot.
import fs from 'node:fs';
import path from 'node:path';

// Love Wins Media's own packages (the AudienceKit SDK and friends) aren't third-party.
const OWN = /^(@audiencekit\/|@lwm-luminx\/|audience-kit$|velvet-align$)/;
const LICENSE_FILE = /^(licen[cs]e|copying|notice)(\.|-|$)/i;

function packageOf(id) {
  const file = id.replace(/^\0/, '').split('?')[0];
  const at = file.lastIndexOf('/node_modules/');
  if (at < 0) return null;
  const parts = file.slice(at + '/node_modules/'.length).split('/');
  const name = parts[0].startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0];
  return { name, dir: file.slice(0, at + '/node_modules/'.length) + name };
}

function describe(dir) {
  let pkg = {};
  try { pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { /* keep the folder name */ }
  let license = pkg.license ?? pkg.licenses ?? 'UNKNOWN';
  if (typeof license === 'object') license = [].concat(license).map((l) => l.type ?? l).join(' OR ');
  let texts = [];
  try {
    texts = fs.readdirSync(dir).filter((f) => LICENSE_FILE.test(f)).sort()
      .map((f) => fs.readFileSync(path.join(dir, f), 'utf8').trim());
  } catch { /* no folder listing */ }
  return { version: pkg.version ?? '', license, texts };
}

// hashed: true names it assets/third-party-licenses-<hash>.txt (for bundles that only publish assets/), found through
// Vite's manifest under the key third-party-licenses.txt.
export default function thirdPartyLicenses({ fileName = 'third-party-licenses.txt', product = 'This site', hashed = false } = {}) {
  return {
    name: 'third-party-licenses',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Only the browser bundle is distributed; server and prerender builds run on our machines.
      if (this.environment && this.environment.name !== 'client') return;
      const found = new Map();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const id of chunk.moduleIds ?? Object.keys(chunk.modules ?? {})) {
          const p = packageOf(id);
          if (p && !OWN.test(p.name)) found.set(p.dir, p.name);
        }
      }
      const rule = '='.repeat(72);
      const entries = [...found].map(([dir, name]) => ({ name, ...describe(dir) }))
        .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
        .filter((e, i, all) => i === 0 || e.name !== all[i - 1].name || e.version !== all[i - 1].version);
      const lines = [
        'THIRD-PARTY SOFTWARE NOTICES',
        '',
        `${product} is copyright (c) 2026 Love Wins Media, Inc. Its JavaScript includes the open source packages`,
        'below, each under its own license; their license texts follow in full. Everything AudienceKit uses is',
        'listed at https://audiencekit.com/acknowledgements.',
        '',
        ...(entries.length ? entries.map((e) => `  - ${e.name}${e.version ? ` ${e.version}` : ''}: ${e.license}`)
          : ['  (none: this build ships no third-party JavaScript)']),
      ];
      for (const e of entries) {
        lines.push('', rule, `${e.name}${e.version ? ` ${e.version}` : ''} (${e.license})`, rule, '');
        lines.push(e.texts.length ? e.texts.join('\n\n') : `Licensed under ${e.license}; the package ships no license file.`);
      }
      const source = `${lines.join('\n')}\n`;
      this.emitFile(hashed ? { type: 'asset', name: fileName, originalFileName: fileName, source } : { type: 'asset', fileName, source });
    },
  };
}
