import { copyFile, cp, mkdir, readFile, readdir, rm, stat } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const origin = 'https://portfolio.invalid';

const entries = await readdir(root, { withFileTypes: true });
const pages = entries.filter(entry => entry.isFile() && entry.name.endsWith('.html'));
const files = [...pages.map(page => page.name), 'styles.css'];

if (!files.includes('index.html')) {
  throw new Error('The site needs an index.html at the repository root.');
}

await rm(output, { recursive: true, force: true });
await mkdir(output);
await Promise.all([
  ...files.map(file => copyFile(new URL(file, root), new URL(file, output))),
  cp(new URL('assets/', root), new URL('assets/', output), { recursive: true }),
]);

for (const file of files) {
  const source = await readFile(new URL(file, output), 'utf8');
  const referencePattern = file.endsWith('.css')
    ? /\burl\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/gi
    : /\s(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

  for (const [, doubleQuoted, singleQuoted, unquoted] of source.matchAll(referencePattern)) {
    const reference = doubleQuoted ?? singleQuoted ?? unquoted;
    const url = new URL(reference, `${origin}/${file}`);
    if (url.origin !== origin) continue;

    const pathname = url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname;
    const target = await stat(new URL(`.${pathname}`, output), { throwIfNoEntry: false });
    if (!target?.isFile()) {
      throw new Error(`${file} references ${reference}, which is missing from the build.`);
    }
  }
}

console.log(`Built ${pages.length} pages and checked their local assets.`);
