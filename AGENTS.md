# 项目代理说明

## 1. 项目定位

这是一个基于 Vite + React 的在线简历编辑器，目标是让用户在浏览器中完成以下流程：

- 编辑简历基础信息、技能、工作经历、项目经历、教育经历、自我评价。
- 实时查看按 A4 分页的简历预览。
- 调整 5 类标题样式，并让预览、PDF 导出、DOCX 导出保持一致。
- 将当前简历导出为 PDF 或 DOCX。
- 自动把简历数据和标题样式保存到本地 `localStorage`。

这个项目不是通用 CMS，也不是多模板系统；当前实现围绕单一简历模板展开，重点在分页稳定性和导出一致性。

## 2. 技术栈与运行方式

- 运行时：React 18 + Vite 5
- 导出：
  - PDF：`html2canvas` + `jspdf`
  - DOCX：`docx`
- 图标：`lucide-react`
- 校验脚本：Node.js + Playwright CLI + JSZip

常用命令：

```bash
npm run dev
npm run build
npm run lint
npm run verify:title-style-panel
npm run verify:title-styles
npm run verify:pdf-layout
```

说明：

- `verify:title-style-panel` 校验标题样式面板能否联动到预览。
- `verify:title-styles` 校验标题样式是否同时作用于预览、DOCX、PDF，并校验“求职意向”未混入正文/头部。
- `verify:pdf-layout` 校验预览分页是否符合 A4 比例且没有内容溢出。

## 3. 建议优先阅读的文件

如果你要修改功能，不必先通读全仓库，优先按下面顺序理解：

1. `src/App.jsx`
2. `src/hooks/useResumeState.js`
3. `src/components/ResumeFormPanel.jsx`
4. `src/components/ResumePreview.jsx`
5. `src/utils/paginateResume.js`
6. `src/utils/exportPdf.js`
7. `src/utils/exportDocx.js`
8. `src/utils/titleStyle.js`
9. `src/config/resumeUiConfig.js`
10. `src/data/defaultResume.js`

辅助文件：

- `src/components/TitleStylePanel.jsx`：标题样式编辑入口。
- `src/utils/fileName.js`：导出文件名规则。
- `src/utils/iconMap.jsx`：预览与导出共用图标映射。
- `scripts/*.mjs`：非 UI 手工验证之外的自动回归入口。

无需优先阅读：

- `dist/`
- `node_modules/`
- 日志文件

## 4. 当前模块职责

### `src/App.jsx`

- 页面壳层。
- 负责串联表单面板、预览区、导出按钮、重置逻辑。
- 把标题样式转换成 CSS 变量注入页面根节点。

### `src/hooks/useResumeState.js`

- 项目的单一状态入口。
- 管理 `resumeData` 和 `titleLevels`。
- 负责本地存储读写、数据迁移、列表项增删改移、重置。
- 本地存储键：`resume_playground_data`。

### `src/components/ResumeFormPanel.jsx`

- 编辑所有简历字段。
- 列表类数据统一通过 hook 暴露的方法操作。
- 标题样式面板也挂在这里。

### `src/components/ResumePreview.jsx`

- 把结构化简历数据渲染成分页后的 A4 预览。
- 通过隐藏测量容器计算每个内容块高度。
- 第一页和后续页容量分开测量，第一页会包含简历头部。

### `src/utils/paginateResume.js`

- 先把简历转换为顺序内容块，再按可用高度分页。
- 支持标题“尽量与后续内容保持在同页”。
- 对可拆分段落按文本切分，避免整段被粗暴挪页。

### `src/utils/exportPdf.js`

- 直接截取已经分页完成的 DOM 页面。
- 导出前会校验每一页是否满足 A4 比例，以及页面/内容区域是否溢出。
- 如果预览分页异常，PDF 导出会直接抛错，不会静默生成错误文件。

### `src/utils/exportDocx.js`

- 独立按数据结构重新拼装 DOCX，不复用 DOM。
- 标题样式来自统一的 `titleLevels` 配置。
- 图标先渲染为 SVG，再转 PNG 嵌入 DOCX。

### `src/utils/titleStyle.js`

- 标题样式单一真源。
- 负责默认值、归一化、CSS 变量转换、DOCX 字号/颜色/粗细映射。
- 当前维护 5 个标题层级：
  - `headerName`
  - `headerJobTitle`
  - `sectionTitle`
  - `entryPrimaryTitle`
  - `entrySecondaryTitle`

## 5. 核心数据结构

`resumeData` 当前主要包含：

- `profile`
  - `name`
  - `jobTitle`
  - `intention`
  - `email`
  - `phone`
  - `location`
  - `website`
  - `github`
- `summary`
- `skills`
- `experiences`
- `projects`
- `education`
- `selfEvaluation`

注意：

- `profile.intention` 目前存在于默认数据中，但当前模板不在预览正文、头部、DOCX 中展示。
- 校验脚本明确要求“求职意向”不要重新混入现有输出区域；改这部分时必须同步更新脚本和产品意图。
- `skills` 与 `experiences` 已带迁移逻辑，旧结构会在 `useResumeState` 中被兼容处理。

## 6. 当前关键约束

### 分页相关

- 预览区不是纯视觉占位，而是 PDF 导出的事实来源。
- 第一页容量和后续页容量不同，因为第一页包含头部。
- 标题块分页时要尽量和后续内容保持同页，避免孤立标题。
- 段落支持切分，切分优先按中文标点或空格附近断开。

### 导出相关

- PDF 基于预览 DOM 截图，所以改预览样式几乎一定会影响 PDF。
- DOCX 不依赖 DOM，但要和标题样式配置保持一致。
- 导出文件名统一由 `src/utils/fileName.js` 生成。

### 状态与存储相关

- 本地存储有版本号：`RESUME_STORAGE_VERSION`。
- 改数据结构时，优先补迁移逻辑，不要直接破坏已有本地数据。
- 列表项都依赖随机 ID；修改列表结构时不要破坏现有 `id` 语义。

### 配置相关

- 页面布局、头部尺寸、A4 尺寸、PDF 校验容忍值集中在 `src/config/resumeUiConfig.js`。
- 标题默认样式集中在 `src/utils/titleStyle.js`。
- 不要把阈值、颜色、字号、间距再散落回组件内部。

## 7. 修改时的高风险点

- 改 `.resume-export-page`、`.resume-page-content`、页边距、缩放比例时，必须回归 PDF 布局。
- 改 `createResumeBlocks()` 的输出顺序或块类型时，必须回归分页与预览。
- 改 `titleLevels` 结构时，必须同时检查：
  - 面板输入
  - CSS 变量注入
  - 预览样式
  - DOCX 样式映射
  - 自动校验脚本
- 改 `resumeData` 结构时，必须同时检查：
  - 默认数据
  - `useResumeState` 迁移逻辑
  - 表单面板
  - 预览块构建
  - DOCX 导出

## 8. 建议的最小验证策略

### 修改表单字段或状态结构后

执行：

```bash
npm run build
npm run lint
```

并补充检查：

- 本地存储能否正常恢复数据。
- 增删改移列表项是否仍然正常。

### 修改标题样式、预览样式、导出样式后

至少执行：

```bash
npm run build
npm run verify:title-style-panel
npm run verify:title-styles
npm run verify:pdf-layout
```

### 修改 PDF 导出或分页逻辑后

至少执行：

```bash
npm run build
npm run verify:pdf-layout
npm run verify:title-styles
```

### 修改 DOCX 导出后

至少执行：

```bash
npm run build
npm run verify:title-styles
```

## 9. 给后续 AI 的工作建议

- 先判断本次改动落在“表单/状态”“分页预览”“标题样式”“PDF 导出”“DOCX 导出”中的哪一条链路，再只读对应文件。
- 优先复用现有配置和工具函数，不要新增第二套字号、颜色、分页或文件名规则。
- 如果需求涉及新增简历区块，先确认它在以下链路是否都需要出现：
  - 表单
  - 默认数据
  - 本地迁移
  - 预览块构建
  - PDF
  - DOCX
  - 自动校验
- 如果只是调整视觉样式，先确认是否能通过 `resumeUiConfig` 或 `titleStyle` 解决，而不是直接改散落的硬编码。

## 10. 文档同步规则

- 后续只要新增功能、删除功能、调整交互、修改运行命令、变更导出链路、调整目录结构或修改验证方式，都必须同步更新 `README.md` 与 `AGENTS.md`。
- `README.md` 面向使用者，优先更新项目简介、功能说明、使用方式、导出说明、常用命令与注意事项。
- `AGENTS.md` 面向后续 AI 与维护者，优先更新模块职责、关键链路、数据结构、风险点与验证策略。
- 如果某次改动只影响内部实现、但不会改变使用方式，也要至少检查 `AGENTS.md` 是否需要补充新的实现约束。
- 不允许功能已经变更、但文档仍停留在旧状态。

## 11. 一句话总结

这是一个“单模板、强分页校验、强导出一致性”的简历编辑器；后续改动时，最值得优先保护的是本地数据兼容、A4 分页稳定性，以及标题样式在预览/PDF/DOCX 三条链路上的一致性。
