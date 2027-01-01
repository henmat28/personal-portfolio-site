import { copyFile, cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkProjectPhotos, projectPhotoDirectory, readProjects, renderProjects } from './projects.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const origin = 'https://portfolio.invalid';
const projects = await readProjects(root);
const publishedPhotos = await checkProjectPhotos(projects, root);
const publishedPhotoPaths = new Set(publishedPhotos);
for (const photo of publishedPhotos) {
  const parts = photo.split('/');
  while (parts.length > 2) {
    parts.pop();
    publishedPhotoPaths.add(parts.join('/'));
  }
}

const entries = await readdir(root, { withFileTypes: true });
const pages = entries.filter(entry => entry.isFile() && entry.name.endsWith('.html'));
const files = [...pages.map(page => page.name), 'styles.css'];

if (!files.includes('index.html')) {
  throw new Error('The site needs an index.html at the repository root.');
}

await rm(output, { recursive: true, force: true });
await mkdir(output);
await Promise.all([
  ...pages.map(async ({ name }) => {
    const source = await readFile(new URL(name, root), 'utf8');
    await writeFile(new URL(name, output), renderProjects(source, projects));
  }),
  copyFile(new URL('styles.css', root), new URL('styles.css', output)),
  cp(new URL('assets/', root), new URL('assets/', output), {
    recursive: true,
    filter: source => {
      const asset = relative(fileURLToPath(root), source).split(sep).join('/');
      return !asset.startsWith(projectPhotoDirectory) || publishedPhotoPaths.has(asset);
    },
  }),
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
