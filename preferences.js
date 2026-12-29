// Apply preferences before painting. A language-specific deep link always wins.
(() => {
  let preferred;
  try {
    if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light';
    preferred = localStorage.getItem('language');
  } catch {}
  if (location.pathname !== '/' && location.pathname !== '/index.html') return;
  // Internal links from a Chinese page must stay in Chinese.
  if (document.referrer && new URL(document.referrer).origin === location.origin) return;
  if (preferred === 'en' || (!preferred && /^en\b/i.test(navigator.language))) {
    location.replace('/en/' + location.search + location.hash);
  }
})();
