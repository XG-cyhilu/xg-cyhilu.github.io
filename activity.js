import { days, dateKey, calendarDays, repoID } from './github.js';
import { createCalendar } from './calendar.js';
import { records } from './records.js';
import { $, t, params, updateURL } from './ui.js';

const history = records();
export const openRecords = history.open;
export const ready = () => !!dates;

const chart = document.querySelector('#calendar');
const projection = document.querySelector('#projection');
const tip = document.querySelector('.tip');
const summary = document.querySelector('#summary');
let dates, selected, current;
let pinnedKey = params.get('date') || params.get('day'), flat = params.get('plot') === 'flat';

const plot = createCalendar(chart, {
  preview(index) {
    if (dates) highlight(dates[index] || selected);
  },
  pick(index) {
    select(dates[index]);
    openRecords(selected.key);
  },
  positionTip(x, y) {
    tip.hidden = false;
    tip.style.left = `${100 * x}%`;
    tip.style.top = `${100 * y}%`;
    tip.style.setProperty('--shift', `${Math.max(-1, Math.min(1, (.5 - x) / .375)) * 42}%`);
  }
});

function highlight(date) {
  current = date;
  tip.querySelector('span').textContent = date.key.slice(5).replace('-', '/');
  tip.querySelector('strong').textContent = t.commits(date.commits.length);
  chart.setAttribute('aria-valuenow', date.index);
  chart.setAttribute('aria-valuetext', `${date.key} · ${t.commits(date.commits.length)}`);
  plot.highlight(date.index);
}

function select(date) {
  pinnedKey = date.key;
  updateURL({ day: pinnedKey });
  selected = date;
  highlight(date);
}

function project() {
  projection.querySelector('span').textContent = flat ? t.contours : t.heatmap;
  projection.querySelector('use').setAttribute('href', `/icons.svg#${flat ? 'cube' : 'tiles'}`);
  plot.update(dates, selected.index, flat);
  highlight(selected);
}
projection.addEventListener('click', () => {
  flat = !flat;
  updateURL({ plot: flat ? 'flat' : '' });
  project();
});
chart.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const moves = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7, Home: -days, End: days };
  if (Object.hasOwn(moves, event.key)) {
    event.preventDefault();
    const index = Math.min(days - 1, Math.max(0, current.index + moves[event.key]));
    select(dates[index]);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    select(current);
    openRecords(selected.key);
  }
});

export function render(snapshot) {
  dates = calendarDays(snapshot, t.lang);
  history.update(snapshot, dates);
  selected = dates.find(d => d.key === pinnedKey)
    || dates.reduce((a, b) => a.commits.length > b.commits.length ? a : b);
  chart.setAttribute('role', 'slider');
  chart.setAttribute('aria-valuemin', 0);
  chart.setAttribute('aria-valuemax', days - 1);
  if ($('dialog#records')) chart.setAttribute('aria-haspopup', 'dialog');
  else chart.setAttribute('aria-controls', 'records');
  chart.setAttribute('tabindex', 0);
  project();
  const count = dates.reduce((n, d) => n + d.commits.length, 0);
  const ending = dateKey(snapshot.updated);
  const period = ending !== dateKey(Date.now()) ? `${t.through} ${ending.slice(5).replace('-', '/')}` : t.weeks;
  summary.textContent = `${period} · ${t.commits(count)}`;
  if ($('#activity-link')) $('#activity-link').textContent = summary.textContent;
  summary.title = `${dates[0].key} – ${ending} · ${t.eligibility} · ${t.defaultBranch}`;
  document.querySelector('#history').hidden = false;
  projection.hidden = false;
  const ranking = $('#ranking');
  if (ranking) {
    const sorted = [...snapshot.repos].sort((a,b) => b.commits.length - a.commits.length);
    ranking.replaceChildren();
    for (const r of sorted) {
      const button = document.createElement('button');
      const n = r.commits.length;
      button.style.setProperty('--share', `${100 * n / Math.max(1, sorted[0].commits.length)}%`);
      const number = document.createElement('span');
      number.textContent = t.number(n);
      const label = sorted.some(other => other !== r && other.name === r.name) ? repoID(r) : r.name;
      button.append(label, number);
      button.addEventListener('click', () => openRecords('', repoID(r)));
      ranking.append(button);
    }
    if (!sorted.length) ranking.textContent = t.noProjects;
  }
}
