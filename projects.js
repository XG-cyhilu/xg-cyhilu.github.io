import { selection, detailURL, escape, icon } from './catalog.js';
import { remember } from './data.js';
import { repoID } from './github.js';
import { $, page, params, t, updateURL } from './ui.js';

export function directory() {
  const home = page === 'home';
  const container = $('.projects');
  const filters = $('.filters');
  const search = $('#project-query');
  const sort = $('#sort');
  const empty = $('.no-projects');
  const views = document.querySelectorAll('[data-view]');
  let repos, paths, stats, category = params.get('category') || 'all';
  if (!home) {
    search.value = params.get('q') || '';
    if ([...sort.options].some(o => o.value === params.get('sort'))) sort.value = params.get('sort');
    search.addEventListener('input', change);
    sort.addEventListener('change', change);
  }
  function setView(view) {
    container.classList.toggle('list', view === 'list');
    for (const button of views) button.setAttribute('aria-pressed', button.dataset.view === view);
  }
  let view = 'grid';
  try { if (localStorage.getItem('view') === 'list') view = 'list'; } catch {}
  setView(view);
  for (const button of views) button.addEventListener('click', () => {
    setView(button.dataset.view);
    remember('view', button.dataset.view);
  });

  function card(r, wide) {
    const title = repos.some(other => other !== r && other.name === r.name) ? r.id : r.name;
    const href = detailURL(t.root, r.id, paths);
    const meta = [r.owner, r.license, r.modified && t.ago(r.modified)].filter(Boolean).join(' · ');
    return `<article data-type="${r.type}" class="${r.cover ? 'feature' : ''} ${wide ? 'wide' : ''}">
      ${r.cover ? `<div class="cover ${r.cover === 'ui' ? 'native' : 'web'}"><img src="/${r.cover}.webp" alt="${escape(r.name)}" loading="lazy"></div>` : ''}
      <div class="info">
        <h3>${icon(r.icon, 'project-icon')}<a href="${href}">${escape(title)}${icon('right')}</a>
          <span class="stars" aria-label="${r.stars} GitHub Stars">${icon('star')}${t.number(r.stars)}</span>
        </h3>
        <p>${escape(r.text)}${home ? '' : `<small>${escape(meta)}</small>`}</p>
        <span class="tech">${escape(r.tech)}</span>
        ${home ? `<button class="changes" data-id="${r.id}" aria-haspopup="dialog" hidden></button>` :
          `<a class="changes" href="https://github.com/${r.id}/forks" aria-label="${escape(title)} · Forks">${icon('fork')}${t.number(r.forks ?? 0)} Forks</a>`}
        <a class="docs" href="${r.doc || `https://github.com/${r.id}`}" target="_blank" rel="noopener">${r.doc ? t.doc : 'GitHub'}${icon('arrow')}</a>
      </div>
    </article>`;
  }
  function history(snapshot) {
    stats = snapshot;
    for (const button of container.querySelectorAll('button.changes')) {
      const repo = stats?.repos.find(r => repoID(r) === button.dataset.id);
      if (!repo) continue;
      button.hidden = false;
      button.innerHTML = icon('commit') + t.commits(repo.commits.length);
      button.title = `${repo.name} · ${t.weeks} · ${t.commits(repo.commits.length)}`;
    }
  }
  function show() {
    if (!repos) return;
    const visible = selection(repos, { home, category, query: search?.value, sort: sort?.value });
    for (const button of filters.children) button.setAttribute('aria-pressed', button.dataset.filter === category);
    const full = visible.length === 5 && visible.filter(r => r.cover).length === 2 && visible[0].cover && visible[1].cover;
    container.classList.toggle('full', !!full);
    container.innerHTML = visible.map((r, i) => card(r, !full && visible.length % 2 && i === visible.length - 1)).join('');
    empty.hidden = !!visible.length;
    container.hidden = !visible.length;
    if (home) history(stats);
  }
  function change() {
    updateURL({ category: category === 'all' ? '' : category, q: search?.value, sort: sort?.value === 'recommended' ? '' : sort?.value });
    show();
  }
  filters.addEventListener('click', event => {
    if (event.target.dataset.filter) {
      category = event.target.dataset.filter;
      change();
    }
  });
  empty.querySelector('button').addEventListener('click', () => {
    category = 'all';
    if (search) search.value = '';
    change();
    (search || filters.firstChild).focus();
  });
  function render(items, routes) {
    repos = items;
    paths = routes;
    const types = new Set(selection(items, { home }).map(r => r.type));
    const available = ['all', ...['library','app','tool','documentation','other'].filter(type => types.has(type))];
    if (!available.includes(category)) category = 'all';
    filters.innerHTML = available.map(type => `<button data-filter="${type}">${t[type]}</button>`).join('');
    show();
  }
  return { render, history };
}
