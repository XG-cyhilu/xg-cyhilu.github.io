# 仓库协作指南

## 项目性质与内容

`xg-cyhilu.github.io` 是 **XG-cyhilu 个人独立维护的开源网站项目**，通过 GitHub Pages 发布。网站使用 XG STUDIO 品牌，展示个人和工作室的公开项目、开发动态、技术实践及协作渠道。

内容以 Windows 原生应用、C++ 界面库、图形渲染、Fluent Design、Web 组件和开发工具为主。涉及成员、项目状态、历史、招募或联系方式时，以维护者提供的信息和可核实的公开资料为准。

当前版本为中文单页站。中英双语多页站的路由、动态数据来源和实施顺序见 [PLAN.md](PLAN.md)。修改时区分已实现功能和规划内容。

## 代码与资源

| 文件 | 职责 |
| --- | --- |
| `index.html`、`style.css`、`main.js` | 页面内容、响应式布局、主题、导航、项目筛选和快捷搜索 |
| `github.js`、`activity.js` | GitHub API、仓库筛选、缓存、提交统计和日历交互 |
| `calendar.js`、`contours.js` | Canvas 2D、WebGL 2、等高线投影、指针选取与渲染回退 |
| `records.js` | 项目卡片数据、提交记录查询和筛选 |
| `activity.json`、`scripts/snapshot.mjs` | 备用快照及生成脚本 |
| `scripts/github.test.mjs` | 数据筛选、日期边界、分页、缓存及投影测试 |

## 维护约定

- 保持 GitHub Pages 兼容。当前使用原生 HTML、CSS 和 JavaScript ES 模块，无需前端构建步骤。新增页面应支持直接访问和刷新。
- 面向访客的新功能按简体中文和英语两种语言设计，共用逻辑与布局。保留项目原名、作者原文和真实数据，避免在渲染代码中散落界面文案。
- 项目展示门槛为 **至少 2 Star**。复用 `github.js` 的筛选规则，确保实时数据、缓存、快照、分类和搜索一致。新增项目来源时排除私有、Fork 和归档仓库。
- 公开数据通过 GitHub API 获取。处理分页、限流、超时和空结果；标明缓存数据时间。禁止将访问令牌写入前端、仓库或公开快照。按文本渲染外部数据，展示 Markdown 时清理不安全的 HTML。
- 保留深浅色主题、移动端布局、键盘导航和减少动态效果偏好。三维渲染应支持 WebGL 不可用或上下文丢失时回退到 Canvas 2D。
- 使用维护者提供的 `XG-STUDIO-LOGO_1.png` 和由它缩制的 `favicon.png`，保持原色和比例。预览图来源及许可见 [credits.md](credits.md)，字体许可见 `fonts/`。引入新素材时记录来源与许可。`UI-LICENSE.txt` 适用于对应预览素材，不代表整个网站的许可。

## 本地验证

在仓库根目录分别运行：

```sh
python -m http.server 4173 --bind 127.0.0.1
```

浏览器访问 <http://127.0.0.1:4173/>。使用 HTTP 预览，确保 ES 模块和 JSON 请求正常加载。

```sh
node --test
```

修改界面后检查桌面和手机宽度、深浅主题及键盘操作。修改数据逻辑后验证接口失败时的回退和项目筛选。需要刷新备用数据时，在已配置 GitHub CLI 的环境中运行 `node scripts/snapshot.mjs`，并检查 `activity.json` 的变更。
