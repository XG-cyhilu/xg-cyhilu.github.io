import { filterDays, repoID } from './github.js';
import { $, t, params, updateURL, stamp, page } from './ui.js';

export function commitLink(commit) {
  const link = document.createElement('a');
  link.target = '_blank';
  link.rel = 'noopener';
  link.href = `https://github.com/${commit.id}/commit/${encodeURIComponent(commit.sha)}`;
  const meta = document.createElement('small');
  meta.textContent = `${t.clock(commit.time)} · ${commit.id}`;
  const sha = document.createElement('code');
  sha.textContent = commit.sha.slice(0, 7);
  meta.append(sha);
  link.append(commit.title || commit.sha, meta);
  return link;
}

export function timeline(list, matches, key) {
  const fragment = document.createDocumentFragment();
  let count = 0;
  for (const { key: date, commits } of matches) {
    if (!commits.length || (key && date !== key)) continue;
    count += commits.length;
    const group = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = `${t.date(Date.parse(date))} · ${t.weekday(date)}`;
    const number = document.createElement('span');
    number.textContent = t.commits(commits.length);
    heading.append(number);
    group.append(heading, ...commits.map(commitLink));
    fragment.append(group);
  }
  if (!count) {
    const empty = document.createElement('p');
    empty.textContent = t.noCommits;
    fragment.append(empty);
  }
  list.replaceChildren(fragment);
  list.scrollTop = 0;
  return count;
}

export function records() {
  const panel = $('#records'), repo = $('#repo'), date = $('#date'), query = $('#query');
  const reset = $('#reset-records'), list = $('.commits');
  const dialog = page === 'home';
  let dates, matches;
  function display(save = true) {
    const count = timeline(list, matches, date.value);
    const range = `${dates[0].key.slice(5)} – ${dates.at(-1).key.slice(5)}`;
    $('#total').textContent = `${date.value || range} · ${t.commits(count)}`;
    reset.disabled = !repo.value && !date.value && !query.value;
    if (save && !dialog) updateURL({ repo: repo.value, date: date.value, q: query.value });
  }
  function filter(key, save) {
    if (!dates) return;
    matches = filterDays(dates, repo.value, query.value);
    const options = matches.filter(d => d.commits.length || d.key === key)
      .map(d => new Option(`${d.key} · ${t.commits(d.commits.length)}`, d.key));
    date.replaceChildren(new Option(t.dates, ''), ...options);
    if (matches.some(d => d.key === key)) date.value = key;
    display(save);
  }
  function update(snapshot, calendar) {
    const key = dates ? date.value : params.get('date');
    const selected = dates ? repo.value : params.get('repo');
    if (!dates && !dialog) query.value = params.get('q') || '';
    dates = calendar;
    repo.replaceChildren(new Option(t.repos, ''));
    for (const r of snapshot.repos) repo.add(new Option(repoID(r), repoID(r)));
    if (snapshot.repos.some(r => repoID(r) === selected)) repo.value = selected;
    panel.querySelector('.source').textContent = `${t.defaultBranch} · ${stamp(snapshot)}`;
    if (!dialog || panel.open) {
      const scroll = list.scrollTop;
      filter(key, false);
      list.scrollTop = scroll;
    }
  }
  function open(key = '', id = '', text = '') {
    if (!dates) return;
    repo.value = id;
    query.value = text;
    filter(key);
    if (dialog) panel.showModal();
    else {
      list.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'nearest' });
    }
  }
  $('#history').addEventListener('click', () => open());
  $('.projects')?.addEventListener('click', event => {
    const button = event.target.closest('button.changes');
    if (button) open('', button.dataset.id);
  });
  repo.addEventListener('change', () => filter(date.value));
  date.addEventListener('change', () => display());
  query.addEventListener('input', () => filter(date.value));
  reset.addEventListener('click', () => {
    repo.value = query.value = '';
    filter('');
    repo.focus();
  });
  return { open, update };
}
