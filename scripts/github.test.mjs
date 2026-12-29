import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarDays, day, filterDays, getActivity, publishedRepos, startOfWindow } from '../github.js';
import { project } from '../calendar.js';
import { dayAt } from '../contours.js';

const updated = Date.parse('2026-12-31T16:15:00Z');
const midnight = Date.parse('2026-12-31T16:00:00Z');
const start = startOfWindow(updated);

test('calendar includes 84 Beijing dates across New Year and excludes out-of-window commits', () => {
  const times = [start - 1, start, midnight - 1, midnight, updated, updated + 1];
  const dates = calendarDays({ updated, repos: [{ name: 'ui', commits: times.map(time => ({ time })) }] });
  assert.equal(dates.length, 84);
  assert.equal(start, midnight - 83 * day);
  assert.equal(dates[0].commits.length, 1);
  assert.equal(dates.at(-2).key, '2026-12-31');
  assert.equal(dates.at(-2).commits.length, 1);
  assert.equal(dates.at(-1).key, '2027-01-01');
  assert.deepEqual(dates.at(-1).commits.map(c => c.time), [updated, midnight]);
  assert.equal(dates.flatMap(d => d.commits).length, 4);
});

test('repo, title and SHA filters combine without changing calendar totals', () => {
  const dates = calendarDays({ updated, repos: [
    { name: 'cpp-ui', commits: [{ time: midnight, title: '修复 Mica 渲染', sha: 'abc123' }] },
    { name: 'web', commits: [{ time: updated, title: 'Add Mica', sha: 'abc456' }] }
  ] });
  assert.equal(filterDays(dates, 'web', 'mica')[0].commits.length, 1);
  assert.equal(filterDays(dates, 'web', '修复')[0].commits.length, 0);
  const matches = filterDays(dates, '', '  CPP   修复 ABC1  ');
  assert.equal(matches[0].commits[0].name, 'cpp-ui');
  assert.equal(matches[1].commits.length, 0);
  assert.deepEqual(filterDays(dates, '', '')[0].commits.map(c => c.name), ['web', 'cpp-ui']);
  assert.equal(dates.at(-1).commits.length, 2);
});

const repo = { name: 'ui', default_branch: 'main', pushed_at: new Date(midnight).toISOString(), stargazers_count: 2 };
test('the two-star rule applies to both cached and live repos before fetching commits', async () => {
  const repos = [0, 1, 2, 5].map(stars => ({ name: `r${stars}`, stars }));
  assert.deepEqual(publishedRepos(repos).map(r => r.name), ['r2', 'r5']);
  const reads = [];
  const snapshot = await getActivity(async endpoint => {
    if (endpoint.startsWith('users/')) return [];
    if (endpoint.startsWith('orgs/')) return repos.map(r => ({ ...repo, name: r.name, stargazers_count: r.stars }));
    reads.push(endpoint.split('/')[2]);
    return [];
  }, null, updated);
  assert.deepEqual(reads, ['r2', 'r5']);
  assert.deepEqual(snapshot.repos.map(r => r.name), reads);
  const dropped = await getActivity(async () => [{ ...repo, stargazers_count: 1 }], snapshot, updated);
  assert.deepEqual(dropped.repos, []);
});

test('contours stay inside the plot at all camera limits and visible markers select their dates', () => {
  const dates = calendarDays({ updated, repos: [] });
  dates[77].commits.push(...Array(100));
  dates[0].commits.push(...Array(10));
  for (const angle of [.27, .71, 1.22]) {
    for (const slope of [.29, .41, .56]) {
      const scene = project(dates, { angle, slope });
      const { points, week, weekday } = scene;
      const dx = Math.abs(week[0]) + Math.abs(weekday[0]);
      const dy = Math.abs(week[1]) + Math.abs(weekday[1]);
      assert.equal(points.length, 84);
      for (const p of points) {
        assert.ok(p.x - dx >= 0 && p.x + dx <= 680);
        assert.ok(p.y - p.h - dy >= 0 && p.y + dy <= 424);
        assert.equal(p.count, dates[p.index].commits.length);
        if (!p.count) assert.equal(p.h, 0);
        if (p.visible) assert.equal(dayAt(scene, p.x, p.y - p.h), p.index);
      }
      assert.ok(points[77].h > points[0].h && points[0].h > points[1].h);
      assert.equal(dayAt(scene, 0, 0), undefined);
    }
  }
});

test('the elevation field stays flat without commits and interpolates without overshoot', () => {
  const dates = calendarDays({ updated, repos: [] });
  const empty = project(dates);
  assert.ok(empty.field.every(h => h === 0));
  for (const p of empty.points) assert.equal(dayAt(empty, p.x, p.y), p.index);
  dates[31].commits.push(...Array(16));
  const ridge = project(dates);
  const p = ridge.points[31];
  assert.ok(ridge.field.every(h => h >= 0 && h <= ridge.peak + .0001));
  assert.ok(ridge.field.some(h => h > 0 && h < p.h));
  assert.equal(dayAt(ridge, p.x, p.y - p.h / 2), 31);
  dates[38].commits.push(...Array(4));
  const next = project(dates);
  assert.equal(next.points[38].h, next.points[31].h / 2);
  assert.ok(project(dates, undefined, 0).field.every(h => h === 0));
});

test('updates skip forks and private repos, deduplicate pages and reuse unchanged history', async () => {
  const items = Array.from({ length: 100 }, (_, i) => ({
    sha: `sha${i}`, commit: { committer: { date: repo.pushed_at }, message: 'title\nbody' }
  }));
  const snapshot = await getActivity(async endpoint => {
    if (endpoint.startsWith('users/')) return [];
    if (endpoint.startsWith('orgs/')) return [repo, { ...repo, fork: true }, { ...repo, private: true }];
    if (endpoint.endsWith('&page=1')) return items;
    assert.ok(endpoint.endsWith('&page=2'));
    return [items[99], { ...items[0], sha: 'last' }];
  }, null, updated);
  assert.equal(snapshot.repos.length, 1);
  assert.equal(snapshot.repos[0].commits.length, 101);
  assert.equal(snapshot.repos[0].commits[0].title, 'title');
  const later = await getActivity(async endpoint => {
    if (endpoint.startsWith('users/')) return [];
    assert.ok(endpoint.startsWith('orgs/'));
    return [repo];
  }, snapshot, updated + 84 * day);
  assert.equal(later.repos[0].commits.length, 0);
});

test('an empty repository does not block updates; rate limits still trigger the fallback', async () => {
  const read = status => async endpoint => {
    if (endpoint.startsWith('users/')) return [];
    if (endpoint.startsWith('orgs/')) return [repo];
    throw Object.assign(new Error(`HTTP ${status}`), { status });
  };
  const snapshot = await getActivity(read(409), null, updated);
  assert.deepEqual(snapshot.repos[0].commits, []);
  await assert.rejects(getActivity(read(403), null, updated), /403/);
});
