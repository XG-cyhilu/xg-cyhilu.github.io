// Shared by the public, unauthenticated client and the offline snapshot builder.
export const owner = 'XG-STUDIO-Dev';
export const person = 'XG-cyhilu';
export const minimumStars = 2;
export const repoID = repo => `${repo.owner || owner}/${repo.name}`;
export const publishedRepos = repos => repos.filter(repo =>
  typeof repo?.name === 'string' && [owner, person].includes(repo.owner ?? owner) && /^[\w.-]+$/.test(repo.name) &&
  !/^\.\.?$/.test(repo.name) && !repo.private && !repo.archived && !repo.fork &&
  Number.isInteger(repo.stars) && repo.stars >= minimumStars);
export const day = 86400000;
export const days = 12 * 7;
const offset = 8 * 3600000;
export const dateKey = ms => new Date(ms + offset).toISOString().slice(0, 10);
export const startOfWindow = ms => Date.parse(dateKey(ms)) - offset - (days - 1) * day;

// The calendar, date options and commit list share a single Beijing-time window.
export function calendarDays({ updated, repos }, lang) {
  const start = startOfWindow(updated);
  const dates = Array.from({ length: days }, (_, index) => ({
    index, key: dateKey(start + index * day), commits: []
  }));
  for (const repo of repos) {
    for (const commit of repo.commits) {
      const index = Math.floor((commit.time - start) / day);
      if (commit.time <= updated) dates[index]?.commits.push({
        ...commit, title: commit.titles?.[lang] || commit.title, name: repo.name, id: repoID(repo)
      });
    }
  }
  for (const date of dates) date.commits.sort((a, b) => b.time - a.time);
  return dates;
}

export function filterDays(dates, repo, query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return dates.map(({ key, commits }) => ({
    key,
    commits: commits.filter(c => {
      if (repo && (repo.includes('/') ? c.id : c.name) !== repo) return false;
      if (!words.length) return true;
      const text = `${c.id} ${c.title} ${c.sha}`.toLowerCase();
      return words.every(word => text.includes(word));
    })
  })).reverse();
}

export async function pages(read, endpoint) {
  const items = [];
  for (let page = 1; ; page++) {
    const batch = await read(`${endpoint}${endpoint.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    if (!Array.isArray(batch)) throw Error('Unexpected GitHub response');
    items.push(...batch);
    if (batch.length < 100) return items;
  }
}

// Only switch languages when the author provided both explicitly labeled versions.
export function translations(text) {
  const headings = [...text.matchAll(/^(?:#{1,3}[ \t]+|\[)(English|EN|简体中文|中文|zh-CN)(?:\][ \t]*|[ \t]*\r?$)/gim)];
  const result = {};
  for (const [i, match] of headings.entries()) {
    const lang = /^en/i.test(match[1]) ? 'en' : 'zh-CN';
    const section = text.slice(match.index + match[0].length, headings[i + 1]?.index).trim();
    if (result[lang]) return;
    result[lang] = section;
  }
  if (result.en && result['zh-CN']) return result;
}

export async function getCatalog(read, previous, updated = Date.now()) {
  const sources = [[owner, `orgs/${owner}/repos?type=public`], [person, `users/${person}/repos?type=owner`]];
  const batches = await Promise.all(sources.map(async ([account, path]) => {
    const items = await pages(read, path);
    return publishedRepos(items.map(r => ({
      owner: account, name: r.name, stars: r.stargazers_count, private: r.private, archived: r.archived, fork: r.fork,
      branch: r.default_branch, pushed: r.pushed_at, description: r.description, language: r.language,
      license: r.license?.spdx_id === 'NOASSERTION' ? r.license.name : r.license?.spdx_id,
      forks: r.forks_count, modified: r.updated_at
    })));
  }));
  const repos = [...new Map(batches.flat().map(r => [repoID(r), r])).values()];
  for (const repo of repos) {
    const old = previous?.repos.find(r => repoID(r) === repoID(repo));
    const samples = old?.samples || (old ? [[previous.updated, old.stars]] : []);
    // One observed value per Beijing day. Never extrapolate missing dates.
    repo.samples = [...samples.filter(([time]) => dateKey(time) < dateKey(updated)).slice(-89), [updated, repo.stars]];
  }
  return { updated, repos };
}

export async function getActivity(read, previous, updated = Date.now(), catalog) {
  const start = startOfWindow(updated);
  const since = new Date(start).toISOString();
  const until = new Date(updated).toISOString();
  catalog ??= await getCatalog(read, previous, updated);
  const repos = [];
  for (const repo of publishedRepos(catalog.repos)) {
    const { branch, pushed } = repo;
    const old = previous?.repos.find(r => repoID(r) === repoID(repo) && r.branch === branch && r.pushed === pushed);
    let commits;
    if (!pushed || Date.parse(pushed) < start) {
      commits = [];
    } else if (old?.commits && previous.updated <= updated && startOfWindow(previous.updated) <= start) {
      commits = old.commits.filter(c => c.time >= start && c.time <= updated);
    } else {
      const params = new URLSearchParams({ sha: branch, since, until });
      const history = await pages(read, `repos/${repoID(repo)}/commits?${params}`).catch(error => {
        // GitHub returns 409 for the commits of a newly created, empty repository.
        if (error.status === 409) return [];
        throw error;
      });
      const unique = new Map();
      for (const { sha, commit, author } of history) {
        const time = Date.parse(commit.committer.date);
        if (!Number.isFinite(time) || time < start || time > updated) continue;
        const headline = text => text.split(/\r?\n/, 1)[0].slice(0, 180);
        const versions = translations(commit.message);
        const titles = versions && { en: headline(versions.en), 'zh-CN': headline(versions['zh-CN']) };
        unique.set(sha, { time, sha, title: headline(commit.message), titles, author: author?.login });
      }
      commits = [...unique.values()];
    }
    repos.push({ ...repo, commits });
  }
  return { updated, repos };
}

export async function getReleases(read, id) {
  const items = await pages(read, `repos/${id}/releases`);
  return items.filter(r => !r.draft && r.published_at).map(r => ({
    tag: r.tag_name, name: r.name, published: r.published_at, preview: r.prerelease,
    body: r.body || '',
    assets: r.assets.filter(a => a.state === 'uploaded').map(a => ({
      name: a.name, size: a.size, url: a.browser_download_url
    }))
  })).sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
}

export function getMembers(read) {
  return pages(read, `orgs/${owner}/public_members`).then(users => users.map(u => u.login));
}

export function readmeName(files, lang) {
  const names = files.filter(f => f.type === 'file').map(f => f.name);
  const suffixes = lang === 'en' ? ['en', 'en-us', 'english'] : ['zh-cn', 'zh-hans', 'zh', 'cn'];
  for (const suffix of suffixes) {
    const name = names.find(s => s.toLowerCase().replaceAll('_', '-').replace(/^readme-/, 'readme.') === `readme.${suffix}.md`);
    if (name) return name;
  }
  return names.find(s => /^readme\.md$/i.test(s));
}

export async function getReadme(read, id, lang) {
  const root = `repos/${id}`;
  const files = await read(`${root}/contents`);
  const name = readmeName(files, lang);
  const file = await read(name ? `${root}/contents/${encodeURIComponent(name)}` : `${root}/readme`);
  if (file.encoding !== 'base64') throw Error('Unsupported README');
  return new TextDecoder().decode(Uint8Array.from(atob(file.content), c => c.charCodeAt(0)));
}
