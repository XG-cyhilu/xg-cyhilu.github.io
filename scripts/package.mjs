// Stage only public assets. Reference HTML, scripts and repository files stay out of Pages.
import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { root, generate } from './pages.mjs';

const snapshot = JSON.parse(await readFile(resolve(root, 'activity.json'), 'utf8'));
const files = [
  ...generate(snapshot).keys(), 'activity.json', 'releases.json', 'style.css', 'icons.svg',
  'XG-STUDIO-LOGO_1.png', 'favicon.png', 'avatar.png', 'ui.webp', 'fluent.webp',
  'credits.md', 'UI-LICENSE.txt', 'third_party/1001-pages-LICENSE.txt',
  ...['archivo', 'mono'].flatMap(font => [`fonts/${font}.woff2`, `fonts/${font}-LICENSE.txt`]),
  ...(await readdir(root)).filter(name => name.endsWith('.js'))
];
for (const file of files) {
  const path = resolve(root, '_site', file);
  await mkdir(dirname(path), { recursive: true });
  await copyFile(resolve(root, file), path);
}
