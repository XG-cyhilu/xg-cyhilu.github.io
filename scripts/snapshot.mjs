// Run `node scripts/snapshot.mjs` with GitHub CLI to refresh the local fallback.
import { execFile } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { getActivity, getReleases, getMembers, repoID } from '../github.js';

async function read(endpoint) {
  const { stdout } = await promisify(execFile)('gh', ['api', endpoint], { maxBuffer: 8 * 1024 ** 2 });
  return JSON.parse(stdout);
}
const file = new URL('../activity.json', import.meta.url);
const previous = JSON.parse(await readFile(file, 'utf8'));
const snapshot = await getActivity(read, previous.repos.every(r => r.owner) ? previous : null);
snapshot.members = await getMembers(read);
const releases = { updated: snapshot.updated, items: {} };
for (const repo of snapshot.repos) {
  const id = repoID(repo);
  const versions = await getReleases(read, id);
  releases.items[id] = versions;
  console.log(id, repo.commits.length, 'commits,', versions.length, 'releases');
}
await writeFile(new URL('../releases.json', import.meta.url), JSON.stringify(releases) + '\n');
await writeFile(file, JSON.stringify(snapshot) + '\n');
