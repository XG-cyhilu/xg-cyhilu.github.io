import { language } from './i18n.js';
import { external, organization, profile, escape } from './catalog.js';

export const $ = selector => document.querySelector(selector);
export const page = document.body.dataset.page;
if (page === 'missing' && /^\/en(?:\/|$)/.test(location.pathname) && $('#english')) {
  document.documentElement.lang = 'en';
  document.body.replaceChildren($('#english').content);
  document.title = 'HTTP ERROR 404 (Not Found) · XG STUDIO';
  $('meta[name="description"]').content = language('en').description('missing');
  $('link[rel="canonical"]').href = $('link[hreflang="en"]').href;
}
export const t = language(document.documentElement.lang);
export const params = new URLSearchParams(location.search);
export function syncLanguage() {
  const link = $('#language');
  const path = t.en ? location.pathname.slice(3) || '/' : `/en${location.pathname}`;
  link.href = `${path.startsWith('//') ? '/' : path}${location.search}${location.hash}`;
}
export function updateURL(values) {
  for (const [name, value] of Object.entries(values)) {
    if (value) params.set(name, value);
    else params.delete(name);
  }
  const url = new URL(location.href);
  url.search = params.toString();
  history.replaceState(null, '', url);
  syncLanguage();
}
export function stamp(item) {
  return `${t[item.source]} · ${t.stamp(item.updated)} (UTC+8)`;
}
export function errorBox(url = organization) {
  return `<div class="problem">${t.failed} <button data-retry>${t.retry}</button> ${external(url, 'GitHub')}${url === organization ? external(profile, 'XG-cyhilu') : ''}</div>`;
}
export function status(item) {
  const target = $('#status');
  if (!target) return;
  target.innerHTML = item
    ? `${escape(stamp(item))}${item.stale ? ` · <button data-retry>${t.retry}</button>` : ''}`
    : errorBox();
}
