import { defaultTitleLevels } from '../utils/titleStyle.js';

/**
 * 简历 Playground 页面视觉与布局配置。
 */
export const resumeUiConfig = {
  /** 主区域布局配置 */
  layout: {
    /** 编辑区宽度占比 */
    editorRatio: 35,
    /** 预览区宽度占比 */
    previewRatio: 65,
    /** 桌面端编辑区 sticky 顶部偏移（px） */
    editorStickyTopPx: 14
  },
  /** 顶部区域配置 */
  header: {
    /** 高度缩放比例（相对旧版） */
    heightScale: 0.7,
    /** 顶部栏纵向内边距（rem） */
    compactPaddingYRem: 0.52,
    /** 顶部栏横向内边距（rem） */
    compactPaddingXRem: 0.9,
    /** 简历头部上内边距（mm） */
    resumePaddingTopMm: 8,
    /** 简历头部下内边距（mm） */
    resumePaddingBottomMm: 6,
    /** 渐变起始色 */
    gradientStart: '#eef3ff',
    /** 渐变结束色 */
    gradientEnd: '#f9fbff'
  },
  /** 字体配置 */
  typography: {
    /** 简历 5 级标题样式配置。 */
    titleLevels: defaultTitleLevels
  },
  /** 分页预览配置 */
  preview: {
    /** A4 页面宽度（mm） */
    paperWidthMm: 210,
    /** A4 页面高度（mm） */
    paperHeightMm: 297,
    /** 预览页间距（mm） */
    pageGapMm: 0
  },
  /** PDF 导出配置 */
  pdf: {
    /** A4 导出边距（mm） */
    marginMm: 4,
    /** 画布渲染倍率 */
    canvasScale: 2,
    /** 页面尺寸校验容忍值（px） */
    pageSizeTolerancePx: 3,
    /** 内容溢出校验容忍值（px） */
    overflowTolerancePx: 2
  }
};
