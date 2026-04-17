/**
 * 标题样式默认配置，既用于页面默认展示，也用于导出场景兜底。
 */
export const defaultTitleLevels = {
  /** 姓名标题样式。 */
  headerName: {
    fontSize: '1.46rem',
    color: '#22314d',
    fontWeight: 700
  },
  /** 岗位标题样式。 */
  headerJobTitle: {
    fontSize: '0.94rem',
    color: '#4e607f',
    fontWeight: 500
  },
  /** 分节标题样式。 */
  sectionTitle: {
    fontSize: '1.12rem',
    color: '#1e3356',
    fontWeight: 700
  },
  /** 条目主标题样式。 */
  entryPrimaryTitle: {
    fontSize: '0.92rem',
    color: '#17233a',
    fontWeight: 700
  },
  /** 条目副标题样式。 */
  entrySecondaryTitle: {
    fontSize: '0.92rem',
    color: '#203253',
    fontWeight: 500
  }
};

/**
 * 归一化十六进制颜色值，统一为 6 位小写格式。
 * @param {string} value 原始颜色。
 * @returns {string} 标准化后的颜色。
 */
const normalizeHexColor = (value) => {
  /** 去掉井号后的原始颜色。 */
  const rawValue = String(value || '').trim().replace('#', '');

  if (rawValue.length === 3) {
    return `#${rawValue
      .split('')
      .map((char) => `${char}${char}`)
      .join('')}`.toLowerCase();
  }

  return `#${rawValue}`.toLowerCase();
};

/**
 * 归一化字重配置，兼容数值与关键字写法。
 * @param {string | number} value 原始字重。
 * @returns {number} 数值字重。
 */
const normalizeFontWeight = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  /** 规整后的字重字符串。 */
  const normalizedValue = String(value || '').trim().toLowerCase();
  if (normalizedValue === 'normal') {
    return 400;
  }
  if (normalizedValue === 'bold') {
    return 700;
  }

  /** 解析后的数值。 */
  const parsedValue = Number.parseInt(normalizedValue, 10);
  return Number.isFinite(parsedValue) ? parsedValue : 400;
};

/**
 * 将 CSS 字号配置换算为像素，便于导出链路复用。
 * @param {string | number} value 原始字号。
 * @returns {number} 像素值。
 */
const parseFontSizeToPx = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  /** 规整后的字号字符串。 */
  const normalizedValue = String(value || '').trim().toLowerCase();
  /** 提取后的字号数值。 */
  const numericValue = Number.parseFloat(normalizedValue);

  if (!Number.isFinite(numericValue)) {
    return 16;
  }

  if (normalizedValue.endsWith('rem')) {
    return numericValue * 16;
  }

  if (normalizedValue.endsWith('pt')) {
    return (numericValue * 96) / 72;
  }

  return numericValue;
};

/**
 * 对单个标题级别配置做归一化，缺项时回退到默认值。
 * @param {object | undefined} levelConfig 当前级别配置。
 * @param {object} fallbackConfig 默认配置。
 * @returns {{fontSize:string,color:string,fontWeight:number}} 归一化后的配置。
 */
const normalizeTitleLevel = (levelConfig, fallbackConfig) => ({
  fontSize: levelConfig?.fontSize || fallbackConfig.fontSize,
  color: normalizeHexColor(levelConfig?.color || fallbackConfig.color),
  fontWeight: normalizeFontWeight(levelConfig?.fontWeight ?? fallbackConfig.fontWeight)
});

/**
 * 获取归一化后的标题配置集合。
 * @param {object | undefined} typographyConfig 字体配置对象。
 * @returns {typeof defaultTitleLevels} 归一化标题配置。
 */
export const getTitleLevels = (typographyConfig) => ({
  headerName: normalizeTitleLevel(typographyConfig?.titleLevels?.headerName, defaultTitleLevels.headerName),
  headerJobTitle: normalizeTitleLevel(
    typographyConfig?.titleLevels?.headerJobTitle,
    defaultTitleLevels.headerJobTitle
  ),
  sectionTitle: normalizeTitleLevel(
    typographyConfig?.titleLevels?.sectionTitle,
    defaultTitleLevels.sectionTitle
  ),
  entryPrimaryTitle: normalizeTitleLevel(
    typographyConfig?.titleLevels?.entryPrimaryTitle,
    defaultTitleLevels.entryPrimaryTitle
  ),
  entrySecondaryTitle: normalizeTitleLevel(
    typographyConfig?.titleLevels?.entrySecondaryTitle,
    defaultTitleLevels.entrySecondaryTitle
  )
});

/**
 * 将标题配置转换为页面样式变量，统一驱动预览与 PDF 截图。
 * @param {typeof defaultTitleLevels} titleLevels 标题配置。
 * @returns {Record<string, string>} CSS 变量映射。
 */
export const buildTitleCssVariables = (titleLevels) => ({
  '--resume-title-header-name-size': titleLevels.headerName.fontSize,
  '--resume-title-header-name-color': titleLevels.headerName.color,
  '--resume-title-header-name-weight': String(titleLevels.headerName.fontWeight),
  '--resume-title-header-job-size': titleLevels.headerJobTitle.fontSize,
  '--resume-title-header-job-color': titleLevels.headerJobTitle.color,
  '--resume-title-header-job-weight': String(titleLevels.headerJobTitle.fontWeight),
  '--resume-title-section-size': titleLevels.sectionTitle.fontSize,
  '--resume-title-section-color': titleLevels.sectionTitle.color,
  '--resume-title-section-weight': String(titleLevels.sectionTitle.fontWeight),
  '--resume-title-entry-primary-size': titleLevels.entryPrimaryTitle.fontSize,
  '--resume-title-entry-primary-color': titleLevels.entryPrimaryTitle.color,
  '--resume-title-entry-primary-weight': String(titleLevels.entryPrimaryTitle.fontWeight),
  '--resume-title-entry-secondary-size': titleLevels.entrySecondaryTitle.fontSize,
  '--resume-title-entry-secondary-color': titleLevels.entrySecondaryTitle.color,
  '--resume-title-entry-secondary-weight': String(titleLevels.entrySecondaryTitle.fontWeight)
});

/**
 * 将 CSS 字号转换为 DOCX 所需的半磅字号。
 * @param {string | number} fontSize 原始字号配置。
 * @returns {number} DOCX 半磅字号。
 */
export const convertFontSizeToDocxHalfPoint = (fontSize) =>
  Math.max(2, Math.round(parseFontSizeToPx(fontSize) * 1.5));

/**
 * 将十六进制颜色转换为 DOCX 所需颜色格式。
 * @param {string} color 十六进制颜色。
 * @returns {string} 不带井号的颜色值。
 */
export const convertColorToDocxValue = (color) => normalizeHexColor(color).replace('#', '');

/**
 * 将 CSS 字重映射为 DOCX 的粗体布尔值。
 * @param {string | number} fontWeight 原始字重。
 * @returns {boolean} 是否应使用粗体。
 */
export const isDocxBold = (fontWeight) => normalizeFontWeight(fontWeight) >= 600;
