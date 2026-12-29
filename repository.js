import { getMembers, getReadme, getReleases, pages, calendarDays, person as maintainer, translations } from './github.js';
import { api, historyFor, json, resource, visibleHistory, readCache } from './data.js';
import { organization, external, escape, icon } from './catalog.js';
import { $, t, params, updateURL, errorBox, stamp, status } from './ui.js';
import { markdown } from './markdown.js';
import { timeline } from './records.js';

function source(item) {
  return `<small class="timestamp">${stamp(item)}${item.stale ? ` · <button data-retry>${t.retry}</button>` : ''}</small>`;
}
function person(login, description) {
  const name = encodeURIComponent(login);
  return `<a class="person" href="https://github.com/${name}?tab=overview" target="_blank" rel="noopener">
    <img width="36" height="36" loading="lazy" alt="" src="https://github.com/${name}.png?size=80">
    <span>${escape(login)}<small>${escape(description)}</small></span>${icon('arrow')}</a>`;
}
export async function team(catalog) {
  const bundled = catalog?.bundled;
  const snapshot = await json('/activity.json').catch(() => null);
  const cached = readCache('history');
  const history = cached?.updated > (snapshot?.updated || 0) && Array.isArray(cached.value)
    ? { ...cached, source: 'cache' }
    : snapshot && { value: snapshot.repos, updated: snapshot.updated, source: 'snapshot' };
  const counts = new Map();
  if (catalog && history) {
    for (const r of visibleHistory(history, catalog.repos).repos) {
      for (const { author } of r.commits) if (author) counts.set(author, (counts.get(author) || 0) + 1);
    }
    $('#contributions').textContent = `${t.weeks} · ${t.commits(counts.get(maintainer) || 0)} · ${stamp(history)}`;
  }
  function show(item) {
    $('#members').innerHTML = item.value.map(login =>
      person(login, history && catalog ? `${t.weeks} · ${t.commits(counts.get(login) || 0)}` : t.contributions)
    ).join('') || `<p>${t.noMembers}</p>`;
    status(item);
  }
  try {
    show(await resource('members', () => getMembers(api), {
      fallback: bundled && { updated: bundled.updated, value: bundled.members }, valid: Array.isArray, preview: show
    }));
  } catch { $('#members').innerHTML = errorBox(`${organization}/people`); $('#status').hidden = true; }
}

let releaseBundle;
async function versions(id, show) {
  releaseBundle ??= json('/releases.json').catch(() => null);
  const bundled = await releaseBundle;
  show(await resource(`releases.${id}`, () => getReleases(api, id), {
    fallback: bundled && { updated: bundled.updated, value: bundled.items[id] }, valid: Array.isArray, preview: show
  }));
}

function size(bytes) {
  const unit = bytes >= 1048576 ? 'MB' : 'KB';
  return `${t.number(Math.round(bytes / (unit === 'MB' ? 1048576 : 1024) * 10) / 10)} ${unit}`;
}
function renderRelease(id, release, item) {
  const base = `https://github.com/${id}/releases`;
  const tag = `${base}/tag/${encodeURIComponent(release.tag)}`;
  const assets = release.assets.filter(a => {
    try { return new URL(a.url).href.startsWith(`${base}/download/`); } catch { return false; }
  });
  const notes = translations(release.body)?.[t.lang] || release.body;
  $('#release-info').innerHTML = `<div class="eyebrow">${escape(release.tag)}${release.preview ? ` · ${t.preview}` : ''}</div>
    <h2>${escape(release.name || release.tag)}</h2>
    <div class="release-meta">${t.date(Date.parse(release.published))}${external(tag, 'GitHub')}</div>
    <h3>${t.assets}</h3>
    ${assets.map(a => `<a class="row asset" href="${escape(a.url)}">${icon('download')}${escape(a.name)}<small>${size(a.size)}</small></a>`).join('') || `<p>${t.noAssets}</p>`}
    <h3>${t.notes}</h3><div class="markdown">${notes ? markdown(notes, tag) : t.noNotes}</div>${source(item)}`;
}

export function downloads(repos) {
  const select = $('#release-repo'), info = $('#release-info'), list = $('#versions');
  const ordered = [...repos].sort((a,b) => b.stars - a.stars);
  select.replaceChildren(...ordered.map(r => new Option(r.id, r.id)));
  if (ordered.some(r => r.id === params.get('repo'))) select.value = params.get('repo');
  if (!ordered.length) {
    select.disabled = true;
    info.textContent = t.noProjects;
    return;
  }
  function load() {
    const id = select.value;
    info.textContent = t.loading;
    list.replaceChildren();
    versions(id, item => {
      if (id !== select.value) return;
      if (!item.value.length) {
        info.innerHTML = `<p>${t.noReleases}</p>${external(`https://github.com/${id}/releases`, 'GitHub Releases')}${source(item)}`;
        return;
      }
      const active = item.value.find(r => r.tag === params.get('version')) || item.value[0];
      list.innerHTML = `<h3>${t.version}</h3>`;
      function pick(release) {
        for (const button of list.querySelectorAll('button')) button.setAttribute('aria-pressed', button.value === release.tag);
        renderRelease(id, release, item);
      }
      for (const release of item.value) {
        const button = document.createElement('button');
        button.value = release.tag;
        button.textContent = release.tag;
        const time = document.createElement('time');
        time.textContent = t.date(Date.parse(release.published));
        button.append(time);
        button.addEventListener('click', () => {
          updateURL({ repo: id, version: release.tag });
          pick(release);
        });
        list.append(button);
      }
      pick(active);
    }).catch(() => {
      if (select.value === id) info.innerHTML = errorBox(`https://github.com/${id}/releases`);
    });
  }
  select.addEventListener('change', () => { updateURL({ repo: select.value, version: '' }); load(); });
  load();
}

function stars(r) {
  const samples = r.samples || [];
  if (samples.length < 2) return '';
  const min = Math.min(...samples.map(s => s[1])), max = Math.max(...samples.map(s => s[1]));
  const start = samples[0][0], end = samples.at(-1)[0];
  const points = samples.map(([time, count]) =>
    `${(time - start) / (end - start) * 260},${max === min ? 21 : 39 - (count - min) / (max - min) * 36}`).join(' ');
  return `<figure class="trend" aria-label="${t.stars}">
    <svg viewBox="0 0 260 42" role="img"><title>${samples.map(([time, n]) => `${t.date(time)}: ${t.number(n)}`).join(' · ')}</title>
      <polyline points="${escape(points)}" fill="none" stroke="currentColor" stroke-width="2"/></svg>
    <figcaption>${t.date(start)} · ${t.number(samples[0][1])} → ${t.date(end)} · ${t.number(r.stars)}</figcaption>
  </figure>`;
}

async function readme(r, url) {
  const target = $('#readme');
  function show(item) {
    target.innerHTML = `<div class="markdown">${markdown(item.value, `${url}/blob/${encodeURIComponent(r.branch)}/`)}</div>${source(item)}`;
  }
  try {
    show(await resource(`readme.${r.id}.${t.lang}`, () => getReadme(api, r.id, t.lang), {
      valid: text => typeof text === 'string', preview: show
    }));
  } catch (error) {
    if (error.status === 404) target.textContent = t.readmeMissing;
    else target.innerHTML = errorBox(`${url}#readme`);
  }
}
async function contributors(r, url) {
  const target = $('#contributors');
  const load = async () => (await pages(api, `repos/${r.id}/contributors`))
    .map(({ login, contributions }) => ({ login, contributions }));
  function show(item) {
    target.innerHTML = (item.value.map(u => person(u.login, t.commits(u.contributions))).join('') || t.noContributors) + source(item);
  }
  try { show(await resource(`contributors.${r.id}`, load, { preview: show, valid: Array.isArray })); }
  catch { target.innerHTML = errorBox(`${url}/graphs/contributors`); }
}
export function detail(r, catalog) {
  const host = $('#detail');
  if (!r) {
    $('.mast h1').textContent = t.detail;
    $('.mast .lead').textContent = t.unavailable;
    host.innerHTML = `<a class="inline-link" href="${t.root}project/">${t.allProjects}${icon('right')}</a>`;
    return;
  }
  const url = `https://github.com/${r.id}`;
  const releaseURL = `${t.root}release/?repo=${encodeURIComponent(r.id)}`;
  document.title = `${r.id} · XG STUDIO`;
  if (!document.body.dataset.repo) {
    for (const link of document.querySelectorAll('link[rel="canonical"],link[hreflang]')) {
      const url = new URL(link.href);
      url.searchParams.set('repo', r.id);
      link.href = url.href;
    }
    $('meta[name="description"]').content = r.text || t.description('detail');
  }
  $('.mast h1').textContent = r.name;
  $('.mast .eyebrow').textContent = r.owner;
  $('.mast .lead').textContent = r.text;
  host.innerHTML = `<div class="detail-links">
    <a href="${t.root}project/">${icon('tiles')}${t.allProjects}</a>${external(url, t.source)}
    ${r.doc ? external(r.doc, t.docs) : ''}<a href="${releaseURL}">${icon('download')}${t.release}</a>
    <a href="#recent">${icon('commit')}${t.history}</a></div>
    <div class="detail-layout">
      <section class="panel inset"><h2>README</h2><div id="readme">${t.loading}</div></section>
      <aside>
        <section class="panel inset">
          <div class="metrics">${icon('star')}${t.number(r.stars)} Stars ${icon('fork')}${t.number(r.forks || 0)} Forks</div>
          ${stars(r)}
          <dl>${[[t.stack,r.tech],[t.license,r.license],[t.updated,r.modified && t.date(Date.parse(r.modified))]].map(([label,value]) => `<dt>${label}</dt><dd>${escape(value || t.unknown)}</dd>`).join('')}</dl>
        </section>
        <section class="panel inset"><h2>${t.version}</h2><div id="release-list">${t.loading}</div></section>
        <section class="panel inset"><h2>${t.contributors}</h2><div id="contributors">${t.loading}</div></section>
      </aside>
    </div>
    <section class="panel" id="recent"><div class="dialog-head"><h2>${t.history} · ${t.weeks}</h2></div>
      <div class="commits" tabindex="0">${t.loading}</div><p class="source"></p></section>`;
  readme(r, url);
  contributors(r, url);
  versions(r.id, item => {
    $('#release-list').innerHTML = (item.value.slice(0, 3).map(version =>
      `<a class="row" href="${releaseURL}&amp;version=${encodeURIComponent(version.tag)}">${escape(version.tag)}${icon('right')}</a>`).join('') || t.noReleases) + source(item);
  }).catch(() => { $('#release-list').innerHTML = errorBox(`${url}/releases`); });
  function recent(snapshot) {
    if (snapshot.repos.length) timeline($('#recent .commits'), calendarDays(snapshot, t.lang).reverse());
    else $('#recent .commits').innerHTML = errorBox(`${url}/commits`);
    $('#recent .source').textContent = stamp(snapshot);
  }
  historyFor(catalog, recent, r).then(recent).catch(() => { $('#recent .commits').innerHTML = errorBox(`${url}/commits`); });
}
