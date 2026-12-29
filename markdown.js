// Small, deliberately limited Markdown subset. Raw HTML is always text.
import { escape } from './catalog.js';

function inline(text, base) {
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*|!?\[([^\]]*)\]\(([^)\s]+)\)/g;
  let result = '', start = 0;
  for (const match of text.matchAll(pattern)) {
    result += escape(text.slice(start, match.index));
    const [raw, code, bold, label, url] = match;
    if (code) result += `<code>${escape(code)}</code>`;
    else if (bold) result += `<strong>${escape(bold)}</strong>`;
    else {
      let link;
      try { link = new URL(url, base); } catch {}
      result += link && ['https:', 'http:'].includes(link.protocol)
        ? `<a href="${escape(link.href)}" target="_blank" rel="noopener noreferrer">${escape(label || url)}</a>`
        : escape(raw);
    }
    start = match.index + raw.length;
  }
  return result + escape(text.slice(start));
}

export function markdown(text, base) {
  let code = false, html = '';
  for (const line of text.split(/\r?\n/)) {
    if (/^```/.test(line)) {
      html += code ? '</code></pre>' : '<pre><code>';
      code = !code;
    } else if (code) html += `${escape(line)}\n`;
    else if (/^#{1,6}\s/.test(line)) html += `<h3>${inline(line.replace(/^#+\s*/, ''), base)}</h3>`;
    else if (line.trim()) html += `<p>${inline(line.replace(/^[-*] /, '• '), base)}</p>`;
  }
  return html + (code ? '</code></pre>' : '');
}
