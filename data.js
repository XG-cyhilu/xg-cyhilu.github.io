import { dateKey, getCatalog, getActivity, publishedRepos, repoID } from './github.js';

const ttl = 30 * 60000;
export function readCache(key) {
  try { return JSON.parse(localStorage.getItem(`studio.v2.${key}`)); } catch { return null; }
}
export function remember(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}
export async function json(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Object.assign(Error(`HTTP ${response.status}`), { status: response.status });
  return response.json();
}
export const api = endpoint => json(`https://api.github.com/${endpoint}`);

// Keep the last good response even after expiry. A valid empty response replaces it.
export async function resource(key, load, { fallback, preview, valid = () => true, refresh = false } = {}) {
  const now = Date.now();
  const cached = readCache(key);
  const usable = item => item && Number.isFinite(item.updated) && item.value != null && valid(item.value);
  const local = usable(cached) && cached.updated <= now ? { ...cached, source: 'cache' } : null;
  const previous = usable(fallback) && (!local || fallback.updated > local.updated)
    ? { ...fallback, source: 'snapshot' } : local;
  if (!refresh && previous === local && local && now - local.updated < ttl && dateKey(local.updated) === dateKey(now)) return local;
  if (previous) preview?.(previous);
  try {
    const value = await load(previous, now);
    if (!valid(value)) throw Error('Unexpected response');
    const item = { updated: now, value };
    remember(`studio.v2.${key}`, JSON.stringify(item));
    return { ...item, source: 'live' };
  } catch (error) {
    if (previous) return { ...previous, stale: true };
    throw error;
  }
}

export function visibleHistory(item, repos) {
  const visible = new Map(publishedRepos(repos).map(r => [repoID(r), r]));
  return {
    ...item, repos: publishedRepos(item.value).filter(r => visible.has(repoID(r)))
      .map(r => ({ ...visible.get(repoID(r)), commits: r.commits }))
  };
}

export async function catalog(preview) {
  const bundled = await json('/catalog.json').catch(() => null);
  const prepare = item => ({
    ...item, repos: publishedRepos(item.value), paths: bundled?.paths || {}, bundled
  });
  const item = await resource('catalog', async (old, now) => {
    const previous = old && { updated: old.updated, repos: publishedRepos(old.value) };
    return (await getCatalog(api, previous, now)).repos;
  }, {
    fallback: bundled && { updated: bundled.updated, value: bundled.repos },
    valid: Array.isArray, preview: item => preview(prepare(item))
  });
  return prepare(item);
}

export async function historyFor(catalog, preview, single) {
  const bundled = await json('/activity.json').catch(() => null);
  const repos = single ? [single] : catalog.repos;
  const filter = entries => single ? entries.filter(r => repoID(r) === repoID(single)) : entries;
  const seed = bundled && filter(bundled.repos);
  const valid = rows => Array.isArray(rows) && rows.every(row => Array.isArray(row.commits));
  const key = single ? `history.${repoID(single)}` : 'history';
  const previous = readCache(key);
  const refresh = !valid(previous?.value) || repos.length !== previous.value.length ||
    repos.some(r => !previous.value.some(old => repoID(old) === repoID(r) && old.pushed === r.pushed && old.branch === r.branch));
  const item = await resource(key, async (old, now) => {
    // A stale catalog cannot confirm that the default branch is unchanged.
    // Retain the history's actual observation time and Beijing date window.
    if (old && catalog.stale) throw Error('Catalog refresh unavailable');
    const previous = old && { updated: old.updated, repos: old.value };
    return (await getActivity(api, previous, now, { repos })).repos;
  }, {
    valid, refresh, fallback: seed && { updated: bundled.updated, value: seed },
    preview: item => preview(visibleHistory(item, repos))
  });
  return visibleHistory(item, repos);
}
