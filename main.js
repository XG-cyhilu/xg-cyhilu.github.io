const clock = document.querySelector('#clock');
const beijing = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', timeStyle: 'medium' });
function tick() {
  clock.textContent = beijing.format(new Date());
}
tick();
setInterval(tick, 1000);

const root = document.documentElement;
const theme = document.querySelector('#theme');
const views = document.querySelectorAll('[data-view]');
const projects = document.querySelector('.projects');
function remember(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  remember('theme', root.dataset.theme);
});
function setView(view) {
  projects.classList.toggle('list', view === 'list');
  for (const button of views) button.setAttribute('aria-pressed', button.dataset.view === view);
}
try {
  if (localStorage.getItem('view') === 'list') setView('list');
} catch {}
for (const button of views) {
  button.addEventListener('click', () => {
    setView(button.dataset.view);
    remember('view', button.dataset.view);
  });
}

const nav = document.querySelectorAll('nav a');
function markCurrent() {
  let current = '#home';
  if (window.scrollY > 40) {
    const bottom = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const projectsTop = document.querySelector('#projects').getBoundingClientRect().top;
    const linksTop = document.querySelector('#links').getBoundingClientRect().top;
    if (projectsTop < 110 || (bottom && location.hash !== '#links')) current = '#projects';
    else if (linksTop < 110 || bottom) current = '#links';
  }
  for (const link of nav) {
    if (link.hash === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
markCurrent();
window.addEventListener('scroll', markCurrent, { passive: true });
window.addEventListener('hashchange', markCurrent);

const about = document.querySelector('#about');
document.querySelector('#about-button').addEventListener('click', () => about.showModal());
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

// Index the real links so keyboard navigation stays in sync with the page.
const finder = document.querySelector('#finder');
const input = finder.querySelector('input');
const results = finder.querySelector('.results');
const empty = finder.querySelector('[role="status"]');
const entries = [...document.querySelectorAll('main a, .friends a')].map(source => {
  const link = source.cloneNode(false);
  const title = source.querySelector('strong')?.textContent || source.getAttribute('aria-label') || source.textContent.trim();
  link.removeAttribute('class');
  link.append(title, document.querySelector('.out').cloneNode(true));
  results.append(link);
  const info = source.closest('article');
  const description = info ? info.querySelector('p').textContent + info.querySelector('.tech').textContent : source.textContent;
  const terms = `${title} ${description} ${source.hostname}`;
  return { link, terms: terms.toLowerCase() };
});
let matches, selected;
function select(index) {
  results.querySelector('.selected')?.classList.remove('selected');
  selected = index;
  matches[selected]?.link.classList.add('selected');
  matches[selected]?.link.scrollIntoView({ block: 'nearest' });
}
function filter() {
  const words = input.value.trim().toLowerCase().split(/\s+/);
  matches = entries.filter(({ link, terms }) => {
    link.hidden = !words.every(word => terms.includes(word));
    return !link.hidden;
  });
  empty.hidden = matches.length !== 0;
  select(0);
}
function openFinder() {
  input.value = '';
  finder.showModal();
  filter();
}
document.querySelector('#find-button').addEventListener('click', openFinder);
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!finder.open && !about.open) openFinder();
  }
});
input.addEventListener('input', filter);
input.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    matches[selected]?.link.click();
  }
  if (matches.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    select((selected + step + matches.length) % matches.length);
  }
});
results.addEventListener('click', event => {
  if (event.target.closest('a')) finder.close();
});
