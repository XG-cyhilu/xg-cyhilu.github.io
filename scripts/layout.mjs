import { docs, organization, profile, wiki, group, mail, icon, external, escape, detailURL, selection } from '../catalog.js';

const current = selected => selected ? ' aria-current="page"' : '';
const button = (id, title, symbol, attrs = '') =>
  `<button class="icon-button" id="${id}" aria-label="${title}" title="${title}" ${attrs}>${icon(symbol)}</button>`;

function header(t, page, alternate) {
  const link = (key, text = t[key]) => `<a href="${t.root}${key === 'home' ? '' : `${key}/`}"${current(page === key || key === 'project' && page === 'detail')}>${text}</a>`;
  return `<header>
  <div class="wrap bar">
    <a class="brand" href="${t.root}" aria-label="XG STUDIO · ${t.home}"><img src="/XG-STUDIO-LOGO_1.png" width="2363" height="1837" alt="">XG STUDIO</a>
    <nav aria-label="${t.navigation}" id="nav">
      ${link('home')}${link('project', t.projects)}${link('activity')}${link('release', t.downloads)}${link('lab')}
      <details class="about-menu">
        <summary class="${['about','team','join'].includes(page) ? 'active' : ''}">${t.about}${icon('down')}</summary>
        <div>${link('about')}${link('team')}${link('join')}</div>
      </details>
      ${external(docs, t.docs)}
    </nav>
    <div class="tools">
      <a href="${organization}" target="_blank" rel="noopener" aria-label="XG STUDIO GitHub">${icon('github')}<span>GitHub</span></a>
      ${button('find-button', `${t.search} (Ctrl K)`, 'search', 'aria-keyshortcuts="Control+k Meta+k" aria-haspopup="dialog"')}
      <a id="language" lang="${t.en ? 'zh-CN' : 'en'}" href="${alternate}" aria-label="${t.en ? '简体中文' : 'English'}">${t.en ? '中' : 'EN'}</a>
      <button class="icon-button" id="theme" aria-label="${t.theme}" title="${t.theme}">${icon('sun')}${icon('moon')}</button>
      ${button('menu', t.menu, 'menu', 'aria-expanded="false" aria-controls="nav"')}
    </div>
  </div>
</header>`;
}

function footer(t) {
  return `<footer id="footer">
  <div class="footer-links">
    <div><h2>${t.projects}</h2>
      <a href="${t.root}project/">${t.project}</a><a href="${t.root}activity/">${t.activity}</a>
      <a href="${t.root}release/">${t.release}</a><a href="${t.root}lab/">${t.lab}</a>
    </div>
    <div><h2>${t.studioLinks}</h2>
      <a href="${t.root}about/">${t.about}</a><a href="${t.root}team/">${t.team}</a>
      <a href="${t.root}join/">${t.join}</a><a href="mailto:${mail}">${t.contact}</a>
    </div>
    <div><h2>${t.links}</h2>
      <a href="${docs}">${t.docs}</a><a href="${organization}">GitHub</a>
      <a href="${wiki}">${t.wiki}</a><a href="${group}">${t.group}</a>
    </div>
    <small>© 2026 XG STUDIO<a href="#home" class="icon-button" aria-label="${t.top}">${icon('right')}</a></small>
  </div>
  <div class="footer-mark" aria-hidden="true"><svg viewBox="0 0 1000 136" focusable="false">
    <text y="128" textLength="1000" lengthAdjust="spacingAndGlyphs">XG STUDIO</text>
  </svg></div>
</footer>`;
}

function finder(t) {
  return `<dialog id="finder" aria-label="${t.find}">
  <form method="dialog">${icon('search')}<input type="search" autocomplete="off" placeholder="${t.find}" aria-label="${t.find}" autofocus>
    <button class="icon-button" aria-label="${t.close}">${icon('close')}</button>
  </form>
  <div class="results"></div>
  <p role="status" hidden>${t.noLinks}</p>
  <button id="find-commits">${icon('commit')}<span>${t.history}</span>${icon('right')}</button>
</dialog>`;
}

function calendar(t) {
  return `<figure id="activity" aria-label="${t.calendar}">
    <div class="plot">
      <canvas id="contours" width="680" height="424" aria-hidden="true"></canvas>
      <canvas id="calendar" width="680" height="424" aria-label="${t.pick}" aria-describedby="calendar-help"></canvas>
      <div class="tip" aria-hidden="true" hidden><span></span><strong></strong></div>
      <button id="reset-camera" hidden>${icon('reset')}${t.resetView}</button>
    </div>
    <p id="calendar-help">${t.keys}</p>
    <figcaption>${icon('github')}<span id="summary">${t.history}</span>
      <button id="projection" aria-controls="calendar" hidden>${icon('tiles')}<span>${t.heatmap}</span></button>
      <button id="history" aria-controls="records" hidden>${t.records}${icon('right')}</button>
    </figcaption>
    <p id="orbit-help" hidden>${t.orbit}</p>
  </figure>`;
}

function records(t, dialog) {
  const tag = dialog ? 'dialog' : 'section';
  return `<${tag} id="records" class="${dialog ? '' : 'panel'}" aria-labelledby="records-title">
    <div class="dialog-head">
      <h2 id="records-title">${icon('github')}${dialog ? t.history : t.timeline}</h2>
      ${dialog ? `<form method="dialog"><button class="icon-button" aria-label="${t.close}">${icon('close')}</button></form>` : ''}
    </div>
    <div class="scope">
      <select id="repo" aria-label="${t.repoFilter}"></select>
      <select id="date" aria-label="${t.dateFilter}"></select>
      <label class="commit-query">${icon('search')}<input type="search" id="query" aria-label="${t.commitQuery}" placeholder="${t.commitQuery}" autocomplete="off"></label>
    </div>
    <div class="record-summary"><span role="status" id="total"></span><button id="reset-records">${t.clear}</button></div>
    <div class="commits" role="region" aria-label="${t.timeline}" tabindex="0"></div>
    <p class="source"></p>
  </${tag}>`;
}

function projects(t, home, directory) {
  const fallback = selection(directory.repos, { home }).map(r =>
    `<li><a href="${detailURL(t.root, r.id, directory.paths)}">${escape(r.id)}</a> · ${escape(r.text)}</li>`
  ).join('');
  return `<section id="projects" class="${home ? 'wrap' : ''}" aria-label="${t.projects}">
    <div class="heading">
      ${home ? `<h2>${t.featured}</h2>` : `<label class="commit-query">${icon('search')}<input type="search" id="project-query" aria-label="${t.query}" placeholder="${t.query}"></label>`}
      <div class="filters" role="group" aria-label="${t.category}"></div>
      ${home ? '' : `<select id="sort" aria-label="${t.sort}">${['recommended','popular','updated','name'].map(key => `<option value="${key}">${t[key]}</option>`).join('')}</select>`}
      <div class="views" role="group" aria-label="${t.layout}">
        ${['grid','list'].map(key => button(key, t[key], key === 'grid' ? 'tiles' : 'list', `data-view="${key}"`)).join('')}
      </div>
    </div>
    <div class="projects"></div>
    <noscript>${fallback ? `<ul>${fallback}</ul>` : t.noProjects}</noscript>
    <p class="no-projects" hidden>${t.noProjects} <button>${t.clear}</button></p>
    ${home ? `<a class="more" href="${t.root}project/">${t.allProjects}${icon('right')}</a>` : ''}
  </section>`;
}

const founder = t => `<div class="founder"><img src="/avatar.png" width="44" height="44" alt="">
  <span>${t.founder} <a href="${profile}">XG-cyhilu</a></span>${external(wiki, t.wiki)}</div>`;
const contact = t => `<div class="contact">${external(group, `${t.group} 903815517`)}${external(`mailto:${mail}`, mail)}</div>`;

function home(t, directory) {
  return `<div class="color-bends" aria-hidden="true"></div>
  <div class="hero">
    <div class="wrap intro"><div class="identity">
      <p class="kicker">${t.studio}</p><h1>XG STUDIO</h1>
      <p class="lead">${t.lead}</p>
      <div class="actions">
        <a href="${t.root}project/" class="primary">${t.explore}${icon('right')}</a>
        <a href="${docs}" target="_blank" rel="noopener">${icon('book')}${t.docs}</a>
      </div>
    </div></div>
    <div class="plasma" aria-hidden="true"></div>
    <div class="wrap hero-foot">
      <a href="#activity">${icon('github')}<span id="activity-link">${t.calendar}</span>${icon('right')}</a>
      <button id="motion" class="icon-button" aria-label="${t.pause}" hidden>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/><path d="M6 4v16l13-8Z"/></svg><span>${t.play}</span>
      </button>
    </div>
  </div>
  ${projects(t, true, directory)}
  <section class="wrap studio" id="studio">
    <div>
      <h2><a href="${t.root}about/">${t.story}${icon('right')}</a></h2>
      <p>${t.introduction}</p>${founder(t)}
      <h2><a href="${t.root}join/">${t.participate}${icon('right')}</a></h2>
      <p>${t.description('join')}</p>${contact(t)}
      <a class="inline-link" href="${t.root}activity/">${t.activity}${icon('right')}</a>
    </div>
    ${calendar(t)}
  </section>${records(t, true)}`;
}

function studio(t, page) {
  if (page === 'team') return `<div class="split">
    <section class="panel inset"><h2>${t.maintainer}</h2>${founder(t)}<p>${t.site}</p>
    ${external(`${profile}?tab=overview`, t.contributions)}<small id="contributions" class="timestamp"></small></section>
    <section class="panel inset"><h2>${t.members}</h2><div id="members"></div>${external(`${organization}/people`, 'GitHub')}</section>
  </div>`;
  const about = page === 'about';
  const topics = about
    ? [['window', t.native, t.directionText], ['layers', t.graphics, t.graphicsText], ['panels', 'Fluent Design', t.webText]]
    : [['search', t.issues, t.issueText], ['commit', t.code, t.codeText], ['book', t.design, t.designText]];
  const steps = [['09-19','Void-Craft-Launcher--VCL'],['11-22','XGStudio-cpp-UI'],['11-23','XGStudio-cpp-Core'],['12-03','XGStudio-cpp-UI-Pro'],['12-10','fluent-core']];
  return `${about ? `<div class="split">
    <section class="inset panel"><h2>${t.story}</h2><p>${t.introduction}</p>${founder(t)}
      <p>${t.site}</p>${external(`${profile}/xg-cyhilu.github.io`, t.source)}</section>
    <section class="inset panel"><h2>${t.milestones}</h2>
      ${steps.map(([date,name]) => `<a class="row" href="${organization}/${name}"><time>2026-${date}</time>${name}${icon('arrow')}</a>`).join('')}
    </section></div><h2 class="section-title">${t.directions}</h2>` : ''}
    <div class="split three">${topics.map(([symbol,title,copy]) => `<section class="panel inset">${icon(symbol)}<h2>${title}</h2><p>${copy}</p></section>`).join('')}</div>
    <div class="connect panel inset"><h2>${t.contact}</h2>${contact(t)}
      ${about ? `<a href="${t.root}team/">${t.team}${icon('right')}</a><a href="${t.root}join/">${t.join}${icon('right')}</a>` : external(`${docs}general/join.html`, t.joinGuide)}
    </div>`;
}

function lab(t) {
  const ranges = [['depth',100,55], ['glass',100,32], ['colour',360,0], ['speed',200,80]];
  return `<div class="workbench panel">
    <div class="stage" aria-label="${t.previewLab}" role="img"><canvas></canvas></div>
    <form class="controls">
      <label>${t.engine}<select id="engine"><option value="gpu">WebGL 2</option><option value="cpu">Canvas 2D</option></select></label>
      <p id="fallback" role="status" hidden>${t.noGPU}</p>
      ${ranges.map(([key,max,value]) => `<label>${t[key]}<output for="${key}"></output><input type="range" id="${key}" max="${max}" value="${value}"></label>`).join('')}
      <div><button type="button" id="play">${t.pause}</button><button type="reset">${icon('reset')}${t.restore}</button></div>
    </form>
  </div>`;
}

function content(t, page, directory) {
  switch (page) {
    case 'project': return projects(t, false, directory);
    case 'activity': return `<div class="split activity-view">
      <section class="panel inset"><h2>${t.calendar}</h2>${calendar(t)}<h2>${t.ranking}</h2><div id="ranking"></div></section>
      ${records(t, false)}</div>`;
    case 'detail': return `<div id="detail"></div>`;
    case 'release': return `<div class="release-layout">
      <aside class="panel inset"><label for="release-repo">${t.projects}</label><select id="release-repo"></select><div id="versions"></div></aside>
      <section class="panel inset" id="release-info"></section></div>`;
    case 'lab': return lab(t);
    case 'missing': return `<div class="actions"><a href="${t.root}" class="primary">${t.homeLink}${icon('right')}</a><a href="${t.root}project/">${t.project}</a></div>`;
    default: return studio(t, page);
  }
}

export function body(t, page, alternate, project, directory) {
  const label = project?.owner || (page === 'missing' ? '404' : 'XG STUDIO');
  const heading = project?.name || (page === 'missing' ? 'HTTP ERROR 404 (Not Found)' : t[page]);
  const description = project?.text || t.description(page);
  const status = ['about','join','lab','missing'].includes(page) ? '' : `<div class="wrap status" id="status" role="status">${t.loading}</div>`;
  return `${header(t, page, alternate)}
<main>
  ${page === 'home' ? home(t, directory) : `<div class="${page === 'missing' ? 'terrain' : 'ink'}" aria-hidden="true"></div>
  <div class="wrap interior">
    <div class="mast">
      ${page === 'missing' ? '' : `<div class="eyebrow">${escape(label)}</div>`}<h1>${escape(heading)}</h1>
      <p class="lead">${escape(description)}</p>
      ${page === 'missing' ? '<code id="requested"></code>' : ''}
    </div>
    ${content(t, page, directory)}
  </div>`}
  ${status}
</main>
${footer(t)}
${finder(t)}`;
}
