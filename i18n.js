// Used at page generation time and by the interactive components.
export const pages = {
  home: ['首页', 'Home', 'XG STUDIO 开发 Windows 原生界面库、Web 组件和桌面工具。浏览开源项目、技术文档与开发动态。', 'Explore Windows UI libraries, web components and desktop tools from XG STUDIO.'],
  project: ['项目中心', 'Projects', '探索工作室和个人维护的开源组件、应用与开发工具。', 'Explore open-source libraries, apps and developer tools from the studio and its founder.'],
  detail: ['项目详情', 'Project details', '查看项目说明、版本、贡献者与提交记录。', 'Read the project overview, browse releases and meet the contributors.'],
  activity: ['开发动态', 'Activity', '过去 12 周的默认分支提交记录，按北京时间统计。', 'Default branch commits over the last 12 weeks, grouped by Beijing time (UTC+8).'],
  release: ['下载中心', 'Downloads', '查看版本说明，从项目的 GitHub Releases 下载官方附件。', 'Read the release notes and download files directly from GitHub Releases.'],
  lab: ['实验室', 'Lab', '切换渲染方式，调节光带、波形和玻璃材质。', 'Experiment with light, waves and fluted glass across two rendering engines.'],
  about: ['关于我们', 'About', '从 Windows 桌面到浏览器，探索图形渲染与原生交互。', 'Exploring graphics and native interactions from the Windows desktop to the browser.'],
  team: ['团队成员', 'Team', '认识网站维护者和在 GitHub 公开组织身份的成员。', 'Meet the site maintainer and public members of the GitHub organization.'],
  join: ['加入我们', 'Join us', '从复现一个问题开始，参与代码、设计和双语文档协作。', 'Start with a bug report, or help with code, interface design and bilingual documentation.'],
  missing: ['页面未找到', 'Page not found', '请检查网址，或从下面的入口继续浏览。', 'Check the address or use one of the links below to keep exploring.']
};

const messages = {
  studio: ['独立开源工作室', 'Independent open-source studio'],
  lead: ['从图形渲染到桌面应用，我们为开发者构建 Windows 原生界面库、Web 组件和开源工具。', 'We build native Windows UI libraries, web components and open-source tools for developers.'],
  explore: ['探索项目', 'Explore projects'], docs: ['技术文档', 'Docs'], doc: ['文档', 'Docs'],
  projects: ['项目', 'Projects'], downloads: ['下载', 'Downloads'], featured: ['精选项目', 'Featured projects'],
  allProjects: ['浏览全部项目', 'All projects'], navigation: ['站点导航', 'Site navigation'], menu: ['导航菜单', 'Menu'],
  theme: ['切换主题', 'Switch theme'], top: ['返回顶部', 'Back to top'], links: ['相关链接', 'Links'],
  studioLinks: ['工作室', 'Studio'], wiki: ['个人 Wiki', 'Personal wiki'], group: ['QQ 群', 'QQ group'],
  contact: ['联系我们', 'Contact'], close: ['关闭', 'Close'], search: ['搜索', 'Search'],
  find: ['搜索项目、文档或提交', 'Find projects, docs or commits'], noLinks: ['没有匹配的链接', 'No matching links'],
  findCommits: ['在提交记录中搜索“{q}”', 'Search commits for “{q}”'], history: ['GitHub 提交记录', 'GitHub commits'],
  category: ['项目分类', 'Categories'], all: ['全部', 'All'], app: ['桌面应用', 'Apps'], library: ['组件库', 'Libraries'],
  other: ['其他', 'Other'], tool: ['开发工具', 'Tools'], documentation: ['文档', 'Docs'],
  layout: ['项目布局', 'Layout'], grid: ['网格视图', 'Grid view'], list: ['列表视图', 'List view'],
  sort: ['排序方式', 'Sort projects'], updated: ['最近更新', 'Recently updated'], popular: ['星标最多', 'Most stars'],
  name: ['名称排序', 'Name A–Z'], recommended: ['推荐排序', 'Featured first'], query: ['搜索名称、描述或技术栈', 'Search projects or technologies'],
  noProjects: ['暂无符合条件的项目。', 'No matching projects.'], clear: ['清除筛选', 'Clear filters'],
  founder: ['创始人', 'Founder'], maintainer: ['网站维护者', 'Site maintainer'], story: ['关于 XG STUDIO', 'About XG STUDIO'],
  introduction: ['开发 Void Craft Launcher 时，我们把日志和进程管理等功能拆成了独立的 C++ 组件。现在，从 Windows 自绘控件到 Web 界面，你都可以直接取用我们的代码。', 'While building Void Craft Launcher, we split logging and process management into reusable C++ components. Today our projects span custom Windows controls and native web components.'],
  participate: ['参与协作', 'Get involved'], site: ['本站由 XG-cyhilu 个人独立开发与维护，源码在 GitHub 公开。', 'XG-cyhilu independently develops and maintains this open-source site.'],
  milestones: ['项目历程', 'Project milestones'], directions: ['技术方向', 'What we work on'],
  native: ['Windows 原生应用', 'Native Windows apps'], graphics: ['图形渲染', 'Graphics'],
  directionText: ['从启动器到通用组件，使用 C++17 和 CMake 开发桌面工具。', 'Building launchers and reusable desktop components with C++17 and CMake.'],
  graphicsText: ['用 Direct2D、Direct3D 11 和 HLSL 探索自绘控件、光照和材质。', 'Drawing controls, lights and materials with Direct2D, Direct3D 11 and HLSL.'],
  webText: ['用 TypeScript 实现 Fluent 2 控件，面向浏览器、WebView2 与 Tauri。', 'Implementing Fluent 2 controls for browsers, WebView2 and Tauri with TypeScript.'],
  members: ['公开成员', 'Public members'], noMembers: ['组织目前没有公开成员。', 'No organization members have made their membership public.'],
  contributions: ['公开贡献', 'Public contributions'], joinGuide: ['协作指南', 'Contribution guide'],
  issues: ['反馈问题', 'Report an issue'], issueText: ['先搜索项目已有的 Issues，再附上系统版本、复现步骤、预期结果和实际表现。', 'Search existing issues first. Include your system version, reproduction steps, expected result and what happened.'],
  code: ['贡献代码', 'Contribute code'], codeText: ['阅读仓库的 README 和贡献说明，先讨论较大的改动。提交 Pull Request 时写明改动范围和验证步骤。', 'Read the project README and contribution notes. Discuss larger changes first, then describe the scope and tests in your pull request.'],
  design: ['设计与文档', 'Design and docs'], designText: ['分享控件交互方案、深浅色主题截图，或补充中英文说明和可运行的示例。', 'Share interaction designs and screenshots in both themes, translate documentation or add runnable examples.'],
  calendar: ['提交日历', 'Commit calendar'], pick: ['选择提交日期', 'Select commit date'], resetView: ['重置视角', 'Reset view'],
  keys: ['上下键切换日期，左右键切换周，回车查看提交。', '↑ ↓ Day · ← → Week · Enter to inspect'],
  orbit: ['山峰越高，提交越多。拖动旋转，点击查看当天提交。', 'Higher peaks mean more commits. Drag to rotate, select a date to inspect.'],
  heatmap: ['平面图', 'Heatmap'], contours: ['等高线图', 'Contours'], records: ['查看记录', 'History'], weeks: ['近 12 周', '12 weeks'],
  through: ['截至', 'Through'], repos: ['全部仓库', 'All repositories'], dates: ['全部日期', 'All dates'],
  repoFilter: ['筛选仓库', 'Filter by repository'], dateFilter: ['筛选日期', 'Filter by date'],
  commitQuery: ['搜索提交标题、仓库或 SHA', 'Search title, repository or SHA'], timeline: ['提交时间线', 'Commit timeline'],
  ranking: ['仓库活跃度', 'Commits by repository'], noCommits: ['所选范围内没有提交。', 'No commits in this period.'],
  defaultBranch: ['默认分支 · 北京时间', 'Default branches · UTC+8'], eligibility: ['公开、非 Fork、未归档，至少 2 星', 'Public, non-fork, active repositories with 2+ stars'],
  loading: ['正在加载…', 'Loading…'], retry: ['重试', 'Retry'], failed: ['暂时无法获取数据。', 'Data is currently unavailable.'],
  cache: ['缓存', 'Cached'], snapshot: ['站点快照', 'Snapshot'], live: ['已同步', 'Synced'], unavailable: ['项目不在当前展示范围内。', 'This project is not currently listed.'],
  source: ['查看源码', 'Source code'], license: ['许可证', 'License'], stack: ['技术栈', 'Technology'], unknown: ['未标明', 'Unspecified'],
  contributors: ['贡献者', 'Contributors'], noContributors: ['暂无公开贡献者。', 'No public contributors.'],
  readmeMissing: ['仓库没有 README。', 'No README found.'], stars: ['Star 趋势', 'Star history'],
  version: ['版本', 'Version'], preview: ['预发布', 'Pre-release'], assets: ['发行附件', 'Release assets'],
  notes: ['更新说明', 'Release notes'], noNotes: ['此版本未提供更新说明。', 'No notes provided for this release.'],
  noReleases: ['此项目尚未发布版本。', 'No releases for this project yet.'], noAssets: ['此版本没有上传附件。', 'No files attached to this release.'],
  engine: ['渲染方式', 'Renderer'], glass: ['条纹玻璃', 'Fluted glass'], speed: ['速度', 'Speed'], colour: ['色相', 'Hue'],
  depth: ['波幅', 'Amplitude'], restore: ['恢复默认', 'Reset'], pause: ['暂停动画', 'Pause animation'], play: ['播放动画', 'Play animation'],
  noGPU: ['WebGL 2 不可用，已切换到 Canvas 2D。', 'WebGL 2 unavailable. Using Canvas 2D.'],
  previewLab: ['交互式光带预览', 'Interactive light preview'], homeLink: ['返回首页', 'Back home']
};

export function language(lang) {
  const en = lang === 'en';
  const t = Object.fromEntries(Object.entries({ ...pages, ...messages }).map(([key, pair]) => [key, pair[+en]]));
  const number = new Intl.NumberFormat(lang);
  const format = options => new Intl.DateTimeFormat(lang, { timeZone: 'Asia/Shanghai', ...options });
  const clock = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const stamp = format({ dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' });
  const date = format({ dateStyle: 'medium' });
  const weekday = format({ weekday: 'short' });
  const relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  return {
    ...t, en, lang, root: en ? '/en/' : '/', number: number.format, clock: clock.format, stamp: stamp.format, date: date.format,
    weekday: key => weekday.format(Date.parse(key)),
    description: page => pages[page][en ? 3 : 2],
    commits: n => `${number.format(n)} ${en ? (n === 1 ? 'commit' : 'commits') : '次提交'}`,
    ago(time) {
      const diff = (Date.parse(time) - Date.now()) / 60000;
      if (Math.abs(diff) < 60) return relative.format(Math.round(diff), 'minute');
      if (Math.abs(diff) < 1440) return relative.format(Math.round(diff / 60), 'hour');
      return relative.format(Math.round(diff / 1440), 'day');
    }
  };
}
