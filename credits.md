# 项目预览图

- `ui.webp`：[XG STUDIO · XGStudio-cpp-UI-Pro](https://github.com/XG-STUDIO-Dev/XGStudio-cpp-UI-Pro/blob/main/docs/screenshots/_fin_mica_d.png)，[Apache-2.0](UI-LICENSE.txt)。
- `fluent.webp`：[XG STUDIO 文档中心 · fluent-core](https://github.com/XG-STUDIO-Dev/XG-STUDIO-DOCS/blob/540822f3a4d9cf4bc860701a55d7eb7260820e34/docs/assets/img/fluent-light.png)，[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。

预览图经过裁切并转换为 WebP，沿用各自的原许可。

## 动效参考

- `plasma.js`：首页的体积光流改编自维护者提供的 [glcss.dev 等离子体](third_party/glcss.dev/等离子体.html)，使用单次渲染完成光线步进和着色，支持指针转向和点击脉冲。
- `ink.js`：内页的墨迹拖尾、点击水花和流体压力计算改编自 [glcss.dev 泼墨](third_party/glcss.dev/泼墨.html)。两种动效在 WebGL 不可用时均改用 Canvas 2D 静态绘制。
- `bends.js`：项目区背景改编自 [glcss.dev 色彩弯折](third_party/glcss.dev/色彩弯折.html)，使用蓝、紫两个色带，降低正文区域亮度。
- `contours.js`、`terrain.js`（404 背景）：提交日历的等高线画法及 404 嶂线背景参考 [glcss.dev 嶂线](third_party/glcss.dev/1.html)。
- `pearl.js`、`effects.js`：实验室的虹彩和点击旋涡改编自 [glcss.dev 珠光](third_party/glcss.dev/珠光.html)，波浪与褶皱参考 [丝绸](third_party/glcss.dev/3.html)，用周期性偏移模拟 [条纹玻璃](third_party/glcss.dev/条纹剥离.html)。Canvas 2D 模式的线条参考 [嶂线](third_party/glcss.dev/1.html)。

上述本地示例未附单独的许可声明。

## 页脚

`scripts/layout.mjs`、`style.css` 的页脚布局与渐隐效果改编自 yophon 的 [1001-pages · 巨字页脚 03](https://github.com/yophon/1001-pages/blob/main/sketchbook/index.html#L213-L230)（[MIT 许可](third_party/1001-pages-LICENSE.txt)）。本站用 SVG 文字适配不同屏幕宽度。
