import { owner, repoID } from './github.js';

export const docs = 'https://xg-studio-dev.github.io/XG-STUDIO-DOCS/';
export const organization = `https://github.com/${owner}`;
export const profile = 'https://github.com/XG-cyhilu';
export const wiki = 'https://wiki.shit.team/wiki/XG-cyhilu';
export const group = 'https://qm.qq.com/q/hZL1qd8kf0';
export const mail = '3923421431@qq.com';

const projects = {
  [`${owner}/XGStudio-cpp-UI-Pro`]: {
    type: 'library', icon: 'layers', cover: 'ui', tech: 'C++17 · Direct3D 11', doc: 'xgstudio-cpp-ui-pro',
    text: ['基于 Direct3D 11 和 HLSL 的 Windows 自绘控件库，支持 Mica、Acrylic 和自定义主题。',
      'Custom Windows controls built with Direct3D 11 and HLSL, with Mica, Acrylic and custom themes.']
  },
  [`${owner}/fluent-core`]: {
    type: 'library', icon: 'window', cover: 'fluent', tech: 'TypeScript · Web', doc: 'fluent-core',
    text: ['用 TypeScript 实现的 Fluent 2 控件，零外部依赖，可用于网页、WebView2 和 Tauri。',
      'Dependency-free Fluent 2 components in TypeScript for browsers, WebView2 and Tauri.']
  },
  [`${owner}/FileDeck`]: {
    type: 'app', icon: 'panels', tech: 'C++20 · Go · Direct3D 11',
    text: ['IDE 风格的 Windows 文件工作台，在同一个窗口内整合本地文件、SFTP 远程浏览、Git 状态与提交、PowerShell 终端。',
      'An IDE-style Windows file workbench combining local files, SFTP browsing, Git status and commits, and a PowerShell terminal in one window.']
  },
  [`${owner}/Void-Craft-Launcher--VCL`]: {
    type: 'app', icon: 'cube', tech: 'C++17 · Direct2D', doc: 'void-craft-launcher',
    text: ['面向 Minecraft Java 版的原生启动器。支持扫描本地版本和浏览 Modrinth 资源，正在重构中。',
      'A native launcher for Minecraft Java Edition with local version detection and Modrinth browsing. Currently being rewritten.']
  },
  [`${owner}/XGStudio-cpp-Core`]: {
    type: 'library', icon: 'chip', tech: 'C++17 · CMake', doc: 'xgstudio-cpp-core',
    text: ['面向 Windows 应用的 C++ 公共组件，日志、进程、网络和媒体等模块均可单独集成。',
      'Reusable C++ components for Windows apps, with separate logging, process, networking and media modules.']
  },
  [`${owner}/XGStudio-cpp-UI`]: {
    type: 'library', icon: 'panels', tech: 'C++17 · Direct2D', doc: 'xgstudio-cpp-ui',
    text: ['第一代 Windows 自绘控件库。基于 Direct2D，提供 Fluent 2 主题、文本编辑和输入法支持。',
      'Our first Direct2D control library for Windows, featuring Fluent 2 themes, text editing and IME support.']
  },
  [`${owner}/XG-STUDIO-DOCS`]: {
    type: 'documentation', icon: 'book',
    text: ['XG STUDIO 官方文档中心，收录项目介绍、开发指南和组件用法。', 'Studio documentation, project guides and component references.']
  }
};

export function describe(repo, t) {
  const id = repoID(repo);
  const item = projects[id] || {};
  const type = item.type || 'other';
  return {
    ...repo, id, type, icon: item.icon || 'cube', cover: item.cover,
    text: item.text?.[+t.en] || repo.description || '', tech: item.tech || repo.language || t[type],
    doc: item.doc ? `${docs}projects/${item.doc}/index.html` : type === 'documentation' ? docs : ''
  };
}

export function selection(repos, { sort, category, query, home }) {
  const words = query?.toLowerCase().trim().split(/\s+/) || [];
  const byStars = (a, b) => b.stars - a.stars || a.name.localeCompare(b.name);
  const compare = {
    name: (a, b) => a.name.localeCompare(b.name),
    updated: (a, b) => Date.parse(b.modified) - Date.parse(a.modified),
    popular: byStars,
    recommended: (a, b) => Number(!!b.cover) - Number(!!a.cover) || byStars(a, b)
  };
  const sorted = [...repos].sort(compare[sort] || compare.recommended);
  return (home ? sorted.slice(0, 5) : sorted).filter(r => {
    if (category && category !== 'all' && r.type !== category) return false;
    const text = `${r.id} ${r.text} ${r.tech} ${r.language || ''}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
}

// Reserve the shared entry, Windows device names and colliding file names.
export function routes(repos) {
  const paths = {};
  const used = new Set(['detail.html', 'index.html']);
  for (const repo of repos) {
    const name = repo.name.toLowerCase();
    let slug = repo.name;
    if (repos.some(other => other !== repo && other.name.toLowerCase() === name)
        || /^(\.|(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$))/i.test(name) || name.endsWith('.')) {
      slug = `${repo.owner}--${repo.name}`.replace(/\.$/, '.repo');
    }
    while (used.has(slug.toLowerCase())) slug = `${repo.owner}--${slug}`;
    used.add(slug.toLowerCase());
    paths[repoID(repo)] = slug;
  }
  return paths;
}

export function detailURL(root, id, paths) {
  const slug = paths[id];
  return `${root}project/${slug ? `${slug}/` : `detail.html?repo=${encodeURIComponent(id)}`}`;
}

export function escape(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
export const icon = (name, extra = '') => `<svg class="icon${extra ? ` ${extra}` : ''}" aria-hidden="true"><use href="/icons.svg#${name}"/></svg>`;
export const external = (url, text) => `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(text)}${icon('arrow')}</a>`;
