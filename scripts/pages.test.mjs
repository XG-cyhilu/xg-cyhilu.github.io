import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { generate, root, origin } from './pages.mjs';
import { getCatalog, getActivity, owner, person, publishedRepos, readmeName, repoID, day, getReleases, translations } from '../github.js';
import { routes, detailURL, selection, describe } from '../catalog.js';
import { language } from '../i18n.js';
import { markdown } from '../markdown.js';
import { resource, visibleHistory } from '../data.js';

const read = name => readFile(resolve(root, name), 'utf8');
const snapshot = JSON.parse(await read('activity.json'));
const releases = JSON.parse(await read('releases.json'));
const output = generate(snapshot);

test('the bundled catalog, commits and release downloads cover the same eligible projects', () => {
  assert.ok(Number.isFinite(snapshot.updated));
  assert.equal(releases.updated, snapshot.updated);
  assert.deepEqual(snapshot.repos, publishedRepos(snapshot.repos));
  assert.deepEqual(Object.keys(releases.items).sort(), snapshot.repos.map(repoID).sort());
  for (const r of snapshot.repos) {
    assert.ok(Array.isArray(r.commits));
    assert.equal(r.samples.at(-1)[1], r.stars);
    assert.equal(r.samples.at(-1)[0], snapshot.updated);
    for (const version of releases.items[repoID(r)]) {
      for (const asset of version.assets) {
        assert.ok(new URL(asset.url).href.startsWith(`https://github.com/${repoID(r)}/releases/download/`));
      }
    }
  }
});

test('all generated files are current and bilingual routes, metadata and local links resolve', async () => {
  const assets = new Set();
  for (const [file, text] of output) {
    assert.ok((await read(file)).replaceAll('\r\n','\n') === text, `Run node scripts/pages.mjs to update ${file}`);
    if (!file.endsWith('.html')) continue;
    const path = '/' + file.replace(/index\.html$/, '');
    const base = path.replace(/^\/en\//, '/');
    assert.ok(text.includes(`<html lang="${file.startsWith('en/') ? 'en' : 'zh-CN'}">`));
    const artwork = base === '/' ? 'plasma' : base === '/404.html' ? 'terrain' : 'ink';
    assert.ok(text.includes(`<div class="${artwork}" aria-hidden="true"></div>`), `${file}: ${artwork}`);
    assets.add(`${artwork}.js`);
    assert.ok(text.includes(`<link rel="canonical" href="${origin}${path}">`));
    assert.ok(text.includes(`hreflang="zh-CN" href="${origin}${base}"`));
    assert.ok(text.includes(`hreflang="en" href="${origin}/en${base}"`));
    assert.match(text, /<title>[^<]+<\/title>/);
    assert.match(text, /name="description" content="[^"]+"/);
    for (const [, href] of text.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (href.startsWith('#')) assert.ok(text.includes(`id="${href.slice(1)}"`), `${file}: ${href}`);
      const link = new URL(href, origin + path);
      if (link.origin !== origin) continue;
      const name = link.pathname.slice(1) + (link.pathname.endsWith('/') ? 'index.html' : '');
      if (name.endsWith('.html')) assert.ok(output.has(name), `${file}: ${name}`);
      else assets.add(name);
    }
    assert.doesNotMatch(text, /\bundefined\b/);
  }
  for (const [, path] of (await read('style.css')).matchAll(/url\("([^"]+)"\)/g)) assets.add(path);
  for (const path of assets) await access(resolve(root, path));
  for (const r of snapshot.repos) {
    for (const prefix of ['/', '/en/']) {
      const url = detailURL(prefix, repoID(r), routes(snapshot.repos));
      assert.ok(output.get(url.slice(1) + 'index.html').includes(`data-repo="${repoID(r)}"`));
    }
  }
  for (const file of ['404.html', 'en/404.html']) {
    const text = output.get(file);
    assert.ok(text.includes('<h1>HTTP ERROR 404 (Not Found)</h1>'), `${file}: error title`);
    assert.ok(text.includes('<div class="terrain" aria-hidden="true"></div>'), `${file}: topography background`);
  }
});

const mock = { name: 'Same', stargazers_count: 2, default_branch: 'main', pushed_at: new Date().toISOString() };
test('two-source pagination, duplicate names and new shared detail links retain repository identity', async () => {
  const read = async path => {
    if (path.startsWith('orgs/')) return [mock, { ...mock, name: 'Old', archived: true }];
    if (path.endsWith('page=1')) return Array(100).fill({ ...mock, fork: true });
    return [mock, { ...mock, name: 'Hidden', private: true }];
  };
  const { repos } = await getCatalog(read);
  const ids = repos.map(repoID);
  assert.deepEqual(ids, [`${owner}/Same`,`${person}/Same`]);
  const paths = routes(repos);
  assert.equal(paths[ids[1]], `${person}--Same`);
  assert.notEqual(paths[ids[0]], paths[ids[1]]);
  assert.equal(detailURL('/en/', `${person}/New`, paths), `/en/project/detail.html?repo=${person}%2FNew`);
  assert.deepEqual(publishedRepos(repos.map(r => ({ ...r, archived: true }))), []);
  const seen = [];
  await getActivity(async endpoint => {
    seen.push(endpoint.split('/commits')[0]);
    return [];
  }, null, Date.now(), { repos });
  assert.deepEqual(seen, ids.map(id => `repos/${id}`));
});

test('a personal project entering and leaving the 2-star range updates search, cards and stale history', async () => {
  let previous;
  const cached = { value: [{ ...mock, owner: person, stars: 2, commits: [{ time: 1 }] }] };
  const t = language('en');
  for (const stars of [1, 2, 3, 1]) {
    const current = await getCatalog(async path => path.startsWith('orgs/') ? [] :
      [{ ...mock, stargazers_count: stars }], previous, (previous?.updated || Date.now()) + day);
    const items = current.repos.map(r => describe(r, t));
    const expected = Number(stars >= 2);
    assert.equal(selection(items, { home: true }).length, expected);
    assert.equal(selection(items, { query: 'same' }).length, expected);
    assert.equal(visibleHistory(cached, current.repos).repos.length, expected);
    if (stars === 3) assert.deepEqual(current.repos[0].samples.map(s => s[1]), [2,3]);
    previous = current;
  }
});

test('offline and rate-limited requests retain the newest good data; a successful empty response clears it', async t => {
  const store = new Map();
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => store.get(key), setItem: (key, value) => store.set(key, value)
  } });
  t.after(() => { if (old) Object.defineProperty(globalThis, 'localStorage', old); else delete globalThis.localStorage; });
  const fallback = { updated: Date.now() - day, value: [1] };
  const fail = async () => { throw Error('HTTP 403'); };
  assert.equal((await resource('test', fail, { fallback })).source, 'snapshot');
  await resource('test', async () => [2]);
  assert.equal((await resource('test', fail, { fallback })).source, 'cache');
  assert.deepEqual((await resource('test', fail, { fallback, refresh: true })).value, [2]);
  assert.deepEqual((await resource('test', async () => [], { refresh: true })).value, []);
  assert.deepEqual((await resource('test', fail, { fallback })).value, []);
  await assert.rejects(resource('missing', fail), /403/);
});

test('readme language fallback, author sections, safe text and empty releases', async () => {
  const files = ['README.md','README_zh_CN.md','README.en.md'].map(name => ({ name, type: 'file' }));
  assert.equal(readmeName(files,'zh-CN'), 'README_zh_CN.md');
  assert.equal(readmeName(files,'en'), 'README.en.md');
  assert.equal(readmeName(files.slice(0,1),'en'), 'README.md');
  assert.equal(translations('## 中文\n修复\n## English\nFix').en, 'Fix');
  assert.equal(translations('[en] Fix\n[zh-CN] 修复')['zh-CN'], '修复');
  assert.equal(translations('Original'), undefined);
  const safe = markdown('# <img src=x>\n[example](javascript:alert)\n```\n<script>\n```', origin);
  assert.doesNotMatch(safe, /<img|<script|href="javascript:/);
  assert.deepEqual(await getReleases(async () => [], `${person}/Empty`), []);
});
