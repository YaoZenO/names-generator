# names-generator · 取名台

人名、法号、功法、门派、国家、据点、地域等生成器。**纯前端运行**：无后端、无账号、不上传任何输入内容。

- 目标地址：<https://names.040925.xyz>（子域，指向本仓库的 Vercel 项目）——**尚未部署**
- 主站：<https://www.040925.xyz>（kasai-space，主站只挂一个入口链接）

## 当前进度（P0）

| 项 | 状态 |
|---|---|
| 工具箱页 `/` | 已完成 |
| 人名生成器 `/name/` | 已完成 |
| 其余 11 个生成器 | 待开放（入口在工具箱页显示为「待开放」，不可点） |
| 暗色模式 | 已实现（系统偏好 + 手动切换） |
| 稀有度档位 UI | 未实现（人名无稀有度；带稀有度的生成器开放时一起做） |

## 架构

- **Astro 7.4** 静态输出，无 API 路由、无服务端渲染。
- 生成逻辑是原生 JS 模块（`src/scripts/`），词库是 JSON（`src/vendor/hetu/data/`）。
- 样式分两层：`src/styles/tokens.css`（设计 token）+ `src/styles/site.css`（布局与组件）。
- 运行时依赖为零；`astro` 只是构建期依赖。

### 目录

```
src/
  layouts/BaseLayout.astro    页面外壳、主题脚本、页脚署名
  lib/generators.js           生成器统一出口（只做再导出）
  pages/index.astro           工具箱页
  pages/name/index.astro      人名生成器页
  scripts/name-page.js        人名页客户端逻辑
  styles/tokens.css           设计 token（明暗两态）
  styles/site.css             布局与组件
  vendor/hetu/                词库与算法（MIT，见 LICENSE）
tools/
  check-wordbanks.mjs         词库规模 + 再导出清单核对
```

## 词库来源与许可

词库与生成算法 vendor 自 npm 包 **`random_chinese_fantasy_names` 0.1.18**：

- 许可：**MIT**，`Copyright (c) 2021 Hetu (河图)`
- 许可证全文：`src/vendor/hetu/LICENSE`，线上副本 `/hetu-LICENSE.txt`
- 零依赖；34 个 JSON 文件、2,784 条词条
- 12 个导出函数：`getName` `getDao` `getSkill` `getBook` `getCreature` `getMaterial` `getTalisman` `getAlchemy` `getClan` `getNation` `getLocation` `getZone`

**两个实测坑（已在本仓库处理）**：

1. 该包的 `index.d.ts` 声明了 `getContinent`，但 `src/index.js` 里没有这个函数，第 12 个函数是 `getZone`。
2. `data/place/continent.json`（7 条）在源码中零引用，属包内死数据。

`node tools/check-wordbanks.mjs` 会把这两点连同词库规模一起复核。

## 与主站 kasai-space 的关系

**沿用**：设计 token（纸 `#faf6ee` / 墨 `#1b1712` / 次级 `#5a5247` / 强调 `#a8482c`、暗态 `#12100e` / `#e5ded2` / `#d97757`）、圆角三档（8 / 12 / 16px）、1px 实线分隔、无渐变无投影、44px 触控最小尺寸、焦点可见规则。

**未沿用**：

- 主站的「手动 > 当地日出日落 > 系统偏好」三段式主题语义，本项目只做「手动 > 系统偏好」两段。
- 主站自托管的拉丁字体（Archivo / Fraunces / Nunito Sans），本项目未自托管，回退系统字体。
- 主站的 `tools/stamp-assets.mjs` 缓存破坏机制，本项目直接用 Astro 默认的资源哈希。

## 本地开发

```bash
npm install
npm run dev        # 开发服务器
npm run build      # 构建到 dist/
npm run preview    # 预览产物
npm run check      # 词库规模与再导出清单核对
```

Node 版本要求与主站一致（主站使用 v24.14.1）。

## 部署

Vercel 项目直接绑定本仓库：构建命令 `npm run build`，输出目录 `dist`。域名在项目 Settings → Domains 里加 `names.040925.xyz`（子域走 CNAME，指向 Vercel 提供的目标）。

## 设计纪律

本页的设计约束来自 kasai-space 的 `DESIGN-PHILOSOPHY.md`：

- 签位是「可操作行」，不是三列同款卡片网格（§2.1）。
- 档位与钉住状态必须三重编码（文字 + 刻度粗细 + 字重 / `aria-pressed`），不靠颜色单独承载（§6）。
- 任何状态不得只靠颜色表达；正文对比度两态都要达标（§6）。
- 不新增渐变、不新增投影（A14 与阴影纪律）。
- 至少 1 个标志性交互 + 2 类辅助动态 + 完整状态设计 + 减少动态效果方案（§3.1）。
