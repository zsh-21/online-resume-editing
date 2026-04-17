import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * A4 页面默认配置。
 */
const DEFAULT_PDF_EXPORT_OPTIONS = {
  /** A4 宽度（毫米） */
  pageWidthMm: 210,
  /** A4 高度（毫米） */
  pageHeightMm: 297,
  /** PDF 页面边距（毫米） */
  marginMm: 4,
  /** html2canvas 渲染倍率 */
  canvasScale: 2,
  /** 页面尺寸校验容忍值（像素） */
  pageSizeTolerancePx: 3,
  /** 溢出校验容忍值（像素） */
  overflowTolerancePx: 2
};

/**
 * 校验单页导出节点是否严格符合 A4 尺寸与无溢出要求。
 * @param {HTMLElement} pageElement 单页节点。
 * @param {typeof DEFAULT_PDF_EXPORT_OPTIONS} options 导出配置。
 */
const validateExportPage = (pageElement, options) => {
  /** 当前页面尺寸信息。 */
  const pageRect = pageElement.getBoundingClientRect();
  /** 当前页面内容区节点。 */
  const contentElement = pageElement.querySelector('.resume-page-content');
  /** 依据 A4 比例换算的理论高度。 */
  const expectedHeight = (pageRect.width * options.pageHeightMm) / options.pageWidthMm;
  /** 页面高度误差。 */
  const pageHeightDelta = Math.abs(pageRect.height - expectedHeight);
  /** 页面整体溢出值。 */
  const pageOverflow = pageElement.scrollHeight - pageElement.clientHeight;
  /** 页面内容区溢出值。 */
  const contentOverflow = contentElement ? contentElement.scrollHeight - contentElement.clientHeight : 0;

  if (pageHeightDelta > options.pageSizeTolerancePx) {
    throw new Error(
      `PDF 导出已中止：检测到页面尺寸异常，当前页高度 ${pageRect.height.toFixed(2)}px，理论 A4 高度 ${expectedHeight.toFixed(2)}px。`
    );
  }

  if (pageOverflow > options.overflowTolerancePx || contentOverflow > options.overflowTolerancePx) {
    throw new Error('PDF 导出已中止：当前分页内容超出 A4 页面范围，请稍后重试。');
  }
};

/**
 * 等待文档字体加载完成，避免截图时出现字体回退或比例抖动。
 * @returns {Promise<void>} 加载完成后的 Promise。
 */
const waitForDocumentFonts = async () => {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
};

/**
 * 导出简历为 PDF。
 * @param {HTMLElement} previewElement 分页预览根节点。
 * @param {string} fileName 文件名。
 * @param {Partial<typeof DEFAULT_PDF_EXPORT_OPTIONS>} customOptions 自定义导出配置。
 * @returns {Promise<void>} 导出完成后的 Promise。
 */
export const exportResumePdf = async (previewElement, fileName, customOptions = {}) => {
  /** 本次导出配置。 */
  const options = { ...DEFAULT_PDF_EXPORT_OPTIONS, ...customOptions };

  if (!previewElement) {
    throw new Error('未找到简历预览区域，无法导出 PDF。');
  }

  /** 已分页页面节点列表。 */
  const pageElements = Array.from(previewElement.querySelectorAll('.resume-export-page'));
  if (pageElements.length === 0) {
    throw new Error('未生成可导出的分页内容，请稍后重试。');
  }

  await waitForDocumentFonts();

  pageElements.forEach((pageElement) => {
    validateExportPage(pageElement, options);
  });

  /** PDF 实例。 */
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  /** 可渲染宽度。 */
  const renderWidthMm = options.pageWidthMm - options.marginMm * 2;
  /** 可渲染高度。 */
  const renderHeightMm = options.pageHeightMm - options.marginMm * 2;

  for (let pageIndex = 0; pageIndex < pageElements.length; pageIndex += 1) {
    /** 当前页元素。 */
    const pageElement = pageElements[pageIndex];
    /** 当前页画布。 */
    const pageCanvas = await html2canvas(pageElement, {
      scale: options.canvasScale,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: pageElement.clientWidth,
      height: pageElement.clientHeight,
      windowWidth: pageElement.clientWidth,
      windowHeight: pageElement.clientHeight,
      scrollX: 0,
      scrollY: 0
    });

    /** 当前页图片数据。 */
    const pageImage = pageCanvas.toDataURL('image/png');
    /** 当前页渲染高度，正常情况下应与 A4 可渲染高度一致。 */
    const currentRenderHeightMm = Math.min(
      renderHeightMm,
      (pageCanvas.height * renderWidthMm) / pageCanvas.width
    );

    if (pageIndex > 0) {
      pdf.addPage();
    }

    pdf.addImage(
      pageImage,
      'PNG',
      options.marginMm,
      options.marginMm,
      renderWidthMm,
      currentRenderHeightMm
    );
  }

  pdf.save(fileName);
};
