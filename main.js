import { catalog, historyFor, remember } from './data.js';
import { describe, detailURL, docs, escape, icon, organization, selection } from './catalog.js';
import { $, t, page, params, status, errorBox, syncLanguage } from './ui.js';

const root = document.documentElement;
const menu = $('#menu');
const nav = $('#nav');
const about = $('.about-menu');
const finder = $('#finder');
const input = finder.querySelector('input');
const results = finder.querySelector('.results');
const commitSearch = $('#find-commits');
let projects = [], paths = {}, directory, activity, projectView;

$('#theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  remember('theme', root.dataset.theme);
});
syncLanguage();
window.addEventListener('hashchange', syncLanguage);
$('#language').addEventListener('click', () => remember('language', t.en ? 'zh-CN' : 'en'));

function showNav(expanded) {
  menu.setAttribute('aria-expanded', expanded);
  nav.classList.toggle('expanded', expanded);
  if (expanded) nav.querySelector('a').focus({ preventScroll: true });
  else about.open = false;
}
menu.addEventListener('click', () => showNav(!nav.classList.contains('expanded')));
function dismiss(event) {
  if (!about.contains(event.target)) about.open = false;
  if (!nav.contains(event.target) && !menu.contains(event.target)) showNav(false);
}
document.addEventListener('focusin', dismiss);
document.addEventListener('click', event => {
  dismiss(event);
  if (event.target.closest('[data-retry]')) location.reload();
  if (event.target.closest('nav a')) showNav(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && about.open) {
    about.open = false;
    about.querySelector('summary').focus();
  } else if (event.key === 'Escape' && nav.classList.contains('expanded')) {
    showNav(false);
    menu.focus();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!$('dialog[open]')) openFinder();
  }
});
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

const links = [...document.querySelectorAll('nav a, .footer-links div a')].map(a => ({
  title: a.textContent.trim(), url: a.href, terms: a.pathname
}));
let matches, selected;
function select(index) {
  finder.querySelector('.selected')?.classList.remove('selected');
  selected = index;
  matches[index]?.classList.add('selected');
  matches[index]?.scrollIntoView({ block: 'nearest' });
}
function filter() {
  const text = input.value.trim();
  const words = text.toLowerCase().split(/\s+/);
  const entries = selection(projects, {}).flatMap(r => {
    const title = projects.some(other => other !== r && other.name === r.name) ? r.id : r.name;
    const terms = `${r.id} ${r.text} ${r.tech}`;
    const items = [{ title, terms, url: detailURL(t.root, r.id, paths) }];
    if (r.doc && r.doc !== docs) items.push({ title: `${title} · ${t.doc}`, terms, url: r.doc });
    return items;
  });
  const seen = new Set();
  const show = [...entries, ...links].filter(({ url, title, terms }) => {
    if (seen.has(url) || !words.every(word => `${title} ${terms}`.toLowerCase().includes(word))) return false;
    seen.add(url);
    return true;
  });
  results.innerHTML = show.map(({ url, title }) => `<a href="${escape(url)}">${escape(title)}${icon(url.startsWith('http') && !url.startsWith(location.origin) ? 'arrow' : 'right')}</a>`).join('');
  finder.querySelector('[role="status"]').hidden = !!show.length;
  commitSearch.querySelector('span').textContent = text ? t.findCommits.replace('{q}', () => text) : t.history;
  matches = [...results.children, commitSearch];
  select(0);
}
function openFinder() {
  showNav(false);
  input.value = '';
  finder.showModal();
  filter();
  loadDirectory();
}
$('#find-button').addEventListener('click', openFinder);
input.addEventListener('input', filter);
input.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    matches[selected].click();
  } else if (['ArrowDown','ArrowUp'].includes(event.key)) {
    event.preventDefault();
    select((selected + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
  }
});
results.addEventListener('click', event => { if (event.target.closest('a')) finder.close(); });
commitSearch.addEventListener('click', () => {
  finder.close();
  const query = input.value.trim();
  if (activity?.ready()) activity.openRecords('', '', query);
  else location.href = `${t.root}activity/?q=${encodeURIComponent(query)}#records`;
});

function renderCatalog(item) {
  projects = item.repos.map(repo => describe(repo, t));
  paths = item.paths;
  projectView?.render(projects, paths);
  if (finder.open) filter();
  if (['home', 'project', 'detail', 'release'].includes(page)) status(item);
}
function loadDirectory() {
  directory ??= catalog(renderCatalog).then(item => {
    renderCatalog(item);
    return item;
  }).catch(error => {
    console.warn(error);
    status(null);
  });
  return directory;
}

async function init() {
  if (page === 'home') import('./hero.js');
  else if (page === 'missing') (await import('./terrain.js')).terrain();
  else import('./ink.js').then(({ splashInk }) => splashInk($('.ink')));
  if (page === 'missing') $('#requested').textContent = location.pathname + location.search + location.hash;
  if (page === 'lab') (await import('./effects.js')).lab();
  if (!['home', 'project', 'activity', 'detail', 'release', 'team'].includes(page)) return;
  if ($('#projects')) projectView = (await import('./projects.js')).directory();
  if ($('#calendar')) activity = await import('./activity.js');
  const item = await loadDirectory();
  if (page === 'team') return (await import('./repository.js')).team(item);
  if (!item) return;
  if (activity) {
    const update = snapshot => {
      activity.render(snapshot);
      projectView?.history(snapshot);
      status(item.stale ? item : snapshot);
    };
    try { update(await historyFor(item, update)); }
    catch { $('#summary').innerHTML = errorBox(); }
  }
  if (page === 'detail' || page === 'release') {
    const views = await import('./repository.js');
    if (page === 'release') views.downloads(projects);
    else {
      const id = document.body.dataset.repo || params.get('repo');
      views.detail(projects.find(r => r.id === id), item);
    }
  }
}
init().catch(error => { console.error(error); status(null); });
