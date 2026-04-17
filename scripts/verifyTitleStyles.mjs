import { execFileSync } from 'node:child_process';
import JSZip from 'jszip';
import { resumeUiConfig } from '../src/config/resumeUiConfig.js';
import { defaultResumeData } from '../src/data/defaultResume.js';

/**
 * 默认待检测地址。
 */
const DEFAULT_TARGET_URL = 'http://127.0.0.1:4173';

/**
 * Playwright 会话名称。
 */
const PLAYWRIGHT_SESSION = 'verify-title-styles';

/**
 * 标题配置集合。
 */
const titleLevels = resumeUiConfig.typography?.titleLevels;

/**
 * 标准 A4 页面宽度（pt）。
 */
const A4_WIDTH_PT = 595.28;

/**
 * 标准 A4 页面高度（pt）。
 */
const A4_HEIGHT_PT = 841.89;

/**
 * 解析 Playwright `--raw` 返回的 JSON 文本，兼容嵌套字符串场景。
 * @param {string} rawValue 原始输出。
 * @returns {any} 解析结果。
 */
const parseRawJson = (rawValue) => {
  /** 首次解析结果。 */
  const firstPass = JSON.parse(rawValue);
  return typeof firstPass === 'string' ? JSON.parse(firstPass) : firstPass;
};

/**
 * 转义正则特殊字符，避免文本匹配时误伤。
 * @param {string} value 原始文本。
 * @returns {string} 转义后的文本。
 */
const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 执行 Playwright CLI 命令并返回输出。
 * @param {string[]} args 命令参数。
 * @returns {string} 标准输出。
 */
const runPlaywright = (args) =>
  execFileSync(
    'npx.cmd',
    ['--yes', '--package', '@playwright/cli', 'playwright-cli', `-s=${PLAYWRIGHT_SESSION}`, ...args],
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }
  ).trim();

/**
 * 关闭浏览器会话。
 */
const closeSession = () => {
  try {
    runPlaywright(['close']);
  } catch {
    /**
     * 清理阶段允许会话不存在。
     */
  }
};

/**
 * 安装导出捕获逻辑，统一记录 DOCX 与 PDF 的 Blob 和下载文件名。
 */
const installExportCapture = () => {
  /**
   * 采用单行表达式，避免命令行环境对换行脚本的转义差异。
   */
  const installScript =
    "() => { if (window.__exportCaptureInstalled) { return true; } window.__exportCaptureInstalled = true; window.__exportCapture = { pdfBlob: null, docx: null, downloads: [] }; const originalCreateObjectURL = URL.createObjectURL.bind(URL); URL.createObjectURL = (object) => { const url = originalCreateObjectURL(object); if (object instanceof Blob) { if (object.type === 'application/pdf') { window.__exportCapture.pdfBlob = object; } if (object.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') { window.__exportCapture.docx = new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = () => reject(new Error('导出文件 Base64 读取失败。')); reader.readAsDataURL(object); }); } } return url; }; const originalClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function patchedClick() { if (this.download) { window.__exportCapture.downloads.push({ download: this.download, href: this.href }); } return originalClick.call(this); }; return true; }";

  runPlaywright(['eval', installScript]);
};

/**
 * 将颜色归一为小写十六进制格式。
 * @param {string} value 原始颜色。
 * @returns {string} 标准化颜色。
 */
const normalizeHexColor = (value) => value.trim().toLowerCase();

/**
 * 将十六进制颜色转换为 docx 所需的无井号格式。
 * @param {string} value 十六进制颜色。
 * @returns {string} docx 颜色值。
 */
const toDocxColor = (value) => normalizeHexColor(value).replace('#', '');

/**
 * 将 CSS 字号配置转换为像素值，便于与浏览器计算值对比。
 * @param {string} value 原始字号。
 * @returns {number} 像素值。
 */
const parseFontSizeToPx = (value) => {
  /** 提取后的数值。 */
  const numericValue = Number.parseFloat(value);
  if (!Number.isFinite(numericValue)) {
    return 0;
  }

  if (String(value).trim().toLowerCase().endsWith('rem')) {
    return numericValue * 16;
  }

  if (String(value).trim().toLowerCase().endsWith('pt')) {
    return (numericValue * 96) / 72;
  }

  return numericValue;
};

/**
 * 将十六进制颜色转换为浏览器 rgb 字符串。
 * @param {string} value 十六进制颜色。
 * @returns {string} rgb 颜色字符串。
 */
const hexToRgbString = (value) => {
  /** 去除井号后的颜色值。 */
  const colorValue = normalizeHexColor(value).replace('#', '');
  /** 红色通道。 */
  const red = Number.parseInt(colorValue.slice(0, 2), 16);
  /** 绿色通道。 */
  const green = Number.parseInt(colorValue.slice(2, 4), 16);
  /** 蓝色通道。 */
  const blue = Number.parseInt(colorValue.slice(4, 6), 16);

  return `rgb(${red}, ${green}, ${blue})`;
};

/**
 * 将 CSS 字重转换为粗体布尔值。
 * @param {string | number} value CSS 字重。
 * @returns {boolean} 是否粗体。
 */
const toBoldFlag = (value) => Number.parseInt(String(value), 10) >= 600;

/**
 * 将 rem 字号转换为 docx 半磅字号。
 * @param {string} value CSS 字号。
 * @returns {number} docx 字号。
 */
const remToDocxHalfPoint = (value) => Math.max(2, Math.round(parseFontSizeToPx(value) * 1.5));

/**
 * 读取预览分页数量。
 * @returns {number} 预览页数。
 */
const readPreviewPageCount = () =>
  Number.parseInt(
    String(
      parseRawJson(
        runPlaywright([
          'eval',
          "() => JSON.stringify(document.querySelectorAll('.resume-export-page').length)",
          '--raw'
        ])
      )
    ),
    10
  );

/**
 * 读取指定导出类型的 Base64 数据。
 * @param {'docx' | 'pdf'} exportType 导出类型。
 * @returns {string} Base64 文本。
 */
const readCapturedBlobBase64 = (exportType) =>
  parseRawJson(
    runPlaywright([
      'eval',
      `async () => { const deadline = Date.now() + 8000; while (Date.now() < deadline) { const capture = window.__exportCapture?.${exportType}; if (capture) { return JSON.stringify(await capture); } await new Promise((resolve) => setTimeout(resolve, 50)); } throw new Error('${exportType.toUpperCase()} Blob 捕获超时。'); }`,
      '--raw'
    ])
  );

/**
 * 在浏览器上下文中读取 PDF 摘要信息，避免将整份 PDF 通过标准输出回传导致缓冲区溢出。
 * @returns {{type:string,size:number,pageCount:number,imageCount:number,mediaBoxes:Array<{width:number,height:number}>}} PDF 摘要。
 */
const readCapturedPdfSummary = () =>
  parseRawJson(
    runPlaywright([
      'eval',
      "async () => { const deadline = Date.now() + 8000; while (Date.now() < deadline) { const pdfBlob = window.__exportCapture?.pdfBlob; if (pdfBlob) { const buffer = await pdfBlob.arrayBuffer(); const bytes = new Uint8Array(buffer); const decoder = new TextDecoder('latin1'); const pdfText = decoder.decode(bytes); const pageCount = (pdfText.match(/\\/Type\\s*\\/Page\\b/g) || []).length; const imageCount = (pdfText.match(/\\/Subtype\\s*\\/Image\\b/g) || []).length; const mediaBoxes = Array.from(pdfText.matchAll(/\\/MediaBox\\s*\\[\\s*0\\s+0\\s+([0-9.]+)\\s+([0-9.]+)\\s*\\]/g)).map((match) => ({ width: Number.parseFloat(match[1]), height: Number.parseFloat(match[2]) })); return JSON.stringify({ type: pdfBlob.type, size: pdfBlob.size, pageCount, imageCount, mediaBoxes }); } await new Promise((resolve) => setTimeout(resolve, 50)); } throw new Error('PDF Blob 捕获超时。'); }",
      '--raw'
    ])
  );

/**
 * 读取指定扩展名的最新下载文件名。
 * @param {'pdf' | 'docx'} extension 文件扩展名。
 * @returns {string} 下载文件名。
 */
const readLastDownloadName = (extension) =>
  parseRawJson(
    runPlaywright([
      'eval',
      `() => JSON.stringify((window.__exportCapture?.downloads || []).filter((item) => item.download && item.download.endsWith('.${extension}')).slice(-1)[0]?.download || '')`,
      '--raw'
    ])
  );

/**
 * 点击指定文本的按钮，触发真实导出流程。
 * @param {string} buttonText 按钮文本。
 */
const clickButtonByText = (buttonText) => {
  runPlaywright([
    'eval',
    `() => { const button = Array.from(document.querySelectorAll('button')).find((item) => item.textContent?.includes('${buttonText}')); if (!button) { throw new Error('未找到按钮：${buttonText}'); } button.click(); return true; }`
  ]);
};

/**
 * 从 DOCX XML 中提取包含指定文本的运行块。
 * @param {string} documentXml DOCX 文档 XML。
 * @param {string} text 待定位文本。
 * @returns {string} 运行块 XML。
 */
const findDocxRunByText = (documentXml, text) => {
  /** 所有运行块。 */
  const runMatches = documentXml.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
  /** 当前文本在单个运行块中的匹配正则。 */
  const textPattern = new RegExp(`<w:t[^>]*>[\\s\\S]*?${escapeRegExp(text)}[\\s\\S]*?<\\/w:t>`);
  /** 匹配到的运行块。 */
  const matchedRun = runMatches.find((runXml) => textPattern.test(runXml));

  if (!matchedRun) {
    throw new Error(`DOCX 中未找到标题文本：${text}`);
  }

  return matchedRun;
};

/**
 * 断言单个 DOCX 标题文本运行块样式正确。
 * @param {string} documentXml DOCX 文档 XML。
 * @param {string} label 标题标签。
 * @param {string} text 标题文本。
 * @param {{fontSize:string,color:string,fontWeight:string|number}} styleConfig 标题配置。
 */
const assertDocxRunStyle = (documentXml, label, text, styleConfig) => {
  /** 标题运行块 XML。 */
  const runXml = findDocxRunByText(documentXml, text);
  /** 预期字号。 */
  const expectedSize = remToDocxHalfPoint(styleConfig.fontSize);
  /** 预期颜色。 */
  const expectedColor = toDocxColor(styleConfig.color);
  /** 预期字重状态。 */
  const expectedBold = toBoldFlag(styleConfig.fontWeight);
  /** 是否存在显式粗体标记。 */
  const hasBoldTag = /<w:b(?:Cs)?(?:\s+[^>]*)?\/?>/.test(runXml);
  /** 是否存在显式非粗体标记。 */
  const hasFalseBoldTag = /<w:b(?:Cs)?[^>]*w:val="false"[^>]*\/?>/.test(runXml);

  if (!runXml.includes(`w:val="${expectedSize}"`)) {
    throw new Error(`${label} 的 DOCX 字号未按配置生效。`);
  }

  if (!runXml.toLowerCase().includes(`w:val="${expectedColor}"`)) {
    throw new Error(`${label} 的 DOCX 颜色未按配置生效。`);
  }

  if (expectedBold && (!hasBoldTag || hasFalseBoldTag)) {
    throw new Error(`${label} 的 DOCX 字重未按配置生效。`);
  }

  if (!expectedBold && hasBoldTag && !hasFalseBoldTag) {
    throw new Error(`${label} 的 DOCX 字重未按配置生效。`);
  }
};

/**
 * 断言 PDF 实际导出结果满足 A4 页面与分页一致性要求。
 * @param {{type:string,size:number,pageCount:number,imageCount:number,mediaBoxes:Array<{width:number,height:number}>}} pdfSummary PDF 摘要。
 * @param {number} expectedPageCount 预览页数。
 */
const assertPdfDocument = (pdfSummary, expectedPageCount) => {
  if (pdfSummary.type !== 'application/pdf') {
    throw new Error(`PDF MIME 类型异常：${pdfSummary.type || '空值'}`);
  }

  if (pdfSummary.size <= 0) {
    throw new Error('PDF 文件大小异常：导出结果为空。');
  }

  if (pdfSummary.pageCount !== expectedPageCount) {
    throw new Error(`PDF 页数异常。实际 ${pdfSummary.pageCount} 页，预期 ${expectedPageCount} 页。`);
  }

  if (pdfSummary.mediaBoxes.length !== expectedPageCount) {
    throw new Error(`PDF 页面尺寸信息缺失。实际 ${pdfSummary.mediaBoxes.length} 条，预期 ${expectedPageCount} 条。`);
  }

  pdfSummary.mediaBoxes.forEach((mediaBox, index) => {
    /** 当前页宽度。 */
    const width = mediaBox.width;
    /** 当前页高度。 */
    const height = mediaBox.height;

    if (Math.abs(width - A4_WIDTH_PT) > 0.5 || Math.abs(height - A4_HEIGHT_PT) > 0.5) {
      throw new Error(
        `PDF 第 ${index + 1} 页尺寸异常。实际 ${width.toFixed(2)} × ${height.toFixed(2)}pt，预期 ${A4_WIDTH_PT} × ${A4_HEIGHT_PT}pt。`
      );
    }
  });

  if (pdfSummary.imageCount < expectedPageCount) {
    throw new Error(`PDF 页面截图资源数量不足。实际 ${pdfSummary.imageCount}，预期至少 ${expectedPageCount}。`);
  }
};

/**
 * 断言标题配置结构完整。
 */
const assertTitleConfig = () => {
  if (!titleLevels) {
    throw new Error('未找到 typography.titleLevels 配置。');
  }

  /** 必需标题级别。 */
  const requiredLevels = [
    'headerName',
    'headerJobTitle',
    'sectionTitle',
    'entryPrimaryTitle',
    'entrySecondaryTitle'
  ];

  requiredLevels.forEach((levelKey) => {
    /** 当前级别配置。 */
    const levelConfig = titleLevels[levelKey];
    if (!levelConfig) {
      throw new Error(`缺少标题级别配置：${levelKey}`);
    }

    ['fontSize', 'color', 'fontWeight'].forEach((fieldKey) => {
      if (!levelConfig[fieldKey]) {
        throw new Error(`标题级别 ${levelKey} 缺少字段：${fieldKey}`);
      }
    });
  });
};

/**
 * 校验页面预览标题样式是否与配置一致。
 * @param {string} targetUrl 待测地址。
 */
const verifyPreviewStyles = (targetUrl) => {
  runPlaywright(['open', targetUrl]);

  /**
   * 采用单行表达式，避免命令行环境对换行脚本的转义差异。
   */
  const evaluationScript =
    "() => JSON.stringify({ headerName: (() => { const element = document.querySelector('.resume-header h1'); const style = window.getComputedStyle(element); return { fontSize: style.fontSize, color: style.color, fontWeight: style.fontWeight }; })(), headerJobTitle: (() => { const element = document.querySelector('.resume-header h2'); const style = window.getComputedStyle(element); return { fontSize: style.fontSize, color: style.color, fontWeight: style.fontWeight }; })(), sectionTitle: (() => { const element = document.querySelector('.resume-section-title-text'); const style = window.getComputedStyle(element); return { fontSize: style.fontSize, color: style.color, fontWeight: style.fontWeight, text: element.textContent || '' }; })(), entryPrimaryTitle: (() => { const element = document.querySelector('.timeline-title-row strong'); const style = window.getComputedStyle(element); return { fontSize: style.fontSize, color: style.color, fontWeight: style.fontWeight }; })(), entrySecondaryTitle: (() => { const timelineElement = document.querySelector('.timeline-title-row span'); const schoolElement = document.querySelector('.simple-title-text'); const timelineStyle = window.getComputedStyle(timelineElement); const schoolStyle = window.getComputedStyle(schoolElement); return { timeline: { fontSize: timelineStyle.fontSize, color: timelineStyle.color, fontWeight: timelineStyle.fontWeight }, school: { fontSize: schoolStyle.fontSize, color: schoolStyle.color, fontWeight: schoolStyle.fontWeight } }; })(), intentionInHeader: Array.from(document.querySelectorAll('.contact-list li')).some((element) => (element.textContent || '').includes('求职意向')), intentionSection: Array.from(document.querySelectorAll('.resume-section-title-text')).some((element) => (element.textContent || '').includes('求职意向')) })";

  /** 页面校验结果。 */
  const result = parseRawJson(
    runPlaywright([
      'eval',
      evaluationScript,
      '--raw'
    ])
  );

  /**
   * 断言单个标题节点样式。
   * @param {{fontSize:string;color:string;fontWeight:string}} actual 实际样式。
   * @param {{fontSize:string;color:string;fontWeight:string}} expected 预期配置。
   * @param {string} label 标题标签。
   */
  const assertStyle = (actual, expected, label) => {
    if (Math.abs(Number.parseFloat(actual.fontSize) - parseFontSizeToPx(expected.fontSize)) > 0.5) {
      throw new Error(`${label} 字号未按配置生效。实际 ${actual.fontSize}，预期 ${expected.fontSize}。`);
    }

    if (actual.color !== hexToRgbString(expected.color)) {
      throw new Error(`${label} 颜色未按配置生效。实际 ${actual.color}，预期 ${expected.color}。`);
    }

    if (actual.fontWeight !== String(expected.fontWeight)) {
      throw new Error(`${label} 字重未按配置生效。实际 ${actual.fontWeight}，预期 ${expected.fontWeight}。`);
    }
  };

  assertStyle(result.headerName, titleLevels.headerName, '姓名标题');
  assertStyle(result.headerJobTitle, titleLevels.headerJobTitle, '岗位标题');
  assertStyle(result.sectionTitle, titleLevels.sectionTitle, '分节标题');
  assertStyle(result.entryPrimaryTitle, titleLevels.entryPrimaryTitle, '条目主标题');
  assertStyle(result.entrySecondaryTitle.timeline, titleLevels.entrySecondaryTitle, '条目副标题');
  assertStyle(result.entrySecondaryTitle.school, titleLevels.entrySecondaryTitle, '学校标题');

  if (result.intentionInHeader) {
    throw new Error('求职意向仍出现在简历头部。');
  }

  if (result.intentionSection) {
    throw new Error('求职意向分节仍出现在正文中。');
  }
};

/**
 * 校验 DOCX 导出标题样式是否与配置一致。
 */
const verifyDocxStyles = async () => {
  clickButtonByText('下载 DOCX');

  /** DOCX 二进制的 Base64 文本。 */
  const docxBase64 = readCapturedBlobBase64('docx');
  /** 最近一次下载的 DOCX 文件名。 */
  const downloadName = readLastDownloadName('docx');

  /** DOCX 压缩包对象。 */
  const zip = await JSZip.loadAsync(Buffer.from(docxBase64, 'base64'));
  /** 文档 XML 内容。 */
  const documentXml = await zip.file('word/document.xml').async('string');

  if (!downloadName.endsWith('.docx')) {
    throw new Error(`DOCX 下载文件名异常：${downloadName || '空值'}`);
  }

  assertDocxRunStyle(documentXml, '姓名标题', defaultResumeData.profile.name, titleLevels.headerName);
  assertDocxRunStyle(documentXml, '岗位标题', defaultResumeData.profile.jobTitle, titleLevels.headerJobTitle);
  assertDocxRunStyle(documentXml, '分节标题', '个人总结', titleLevels.sectionTitle);
  assertDocxRunStyle(
    documentXml,
    '条目主标题',
    defaultResumeData.experiences[0].company,
    titleLevels.entryPrimaryTitle
  );
  assertDocxRunStyle(
    documentXml,
    '条目副标题',
    defaultResumeData.experiences[0].role,
    titleLevels.entrySecondaryTitle
  );
  assertDocxRunStyle(
    documentXml,
    '学校标题',
    defaultResumeData.education[0].school,
    titleLevels.entrySecondaryTitle
  );

  if (documentXml.includes('求职意向')) {
    throw new Error('DOCX 中仍包含求职意向内容。');
  }
};

/**
 * 校验 PDF 实际导出链路已纳入标题样式回归。
 */
const verifyPdfExport = () => {
  /** 当前预览页数。 */
  const previewPageCount = readPreviewPageCount();

  clickButtonByText('下载 PDF');

  /** PDF 摘要信息。 */
  const pdfSummary = readCapturedPdfSummary();

  assertPdfDocument(pdfSummary, previewPageCount);
};

/**
 * 主入口。
 */
const main = async () => {
  /** 待检测地址。 */
  const targetUrl = process.argv[2] || DEFAULT_TARGET_URL;

  assertTitleConfig();
  closeSession();

  try {
    verifyPreviewStyles(targetUrl);
    installExportCapture();
    await verifyDocxStyles();
    verifyPdfExport();
    console.log(`标题样式配置校验通过：${targetUrl}`);
  } finally {
    closeSession();
  }
};

await main();
