import { execFileSync } from 'node:child_process';

/**
 * A4 纸张宽度（毫米）。
 */
const A4_WIDTH_MM = 210;

/**
 * A4 纸张高度（毫米）。
 */
const A4_HEIGHT_MM = 297;

/**
 * 页面尺寸误差容忍值（像素）。
 */
const PAGE_SIZE_TOLERANCE_PX = 3;

/**
 * 内容溢出误差容忍值（像素）。
 */
const OVERFLOW_TOLERANCE_PX = 2;

/**
 * 默认待检测地址。
 */
const DEFAULT_TARGET_URL = 'http://127.0.0.1:4173';

/**
 * Playwright CLI 会话名称。
 */
const PLAYWRIGHT_SESSION = 'pdf-layout-check';

/**
 * 执行 Playwright CLI 命令并返回原始输出。
 * @param {string[]} args CLI 参数。
 * @returns {string} 标准输出文本。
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
 * 关闭测试浏览器，避免残留会话占用资源。
 */
const closePlaywrightSession = () => {
  try {
    runPlaywright(['close']);
  } catch {
    /**
     * 会话不存在时无需处理，保持清理逻辑幂等。
     */
  }
};

/**
 * 读取页面分页尺寸与溢出信息。
 * @returns {{pages:Array<{pageNumber:number,width:number,height:number,expectedHeight:number,pageOverflow:number,contentOverflow:number}>}} 页面指标。
 */
const readPageMetrics = () => {
  /**
   * 采用单行表达式，避免命令行环境对换行脚本的转义差异。
   */
  const evaluationScript =
    "() => { const pageElements = Array.from(document.querySelectorAll('.resume-export-page')); return { pages: pageElements.map((pageElement, pageIndex) => { const contentElement = pageElement.querySelector('.resume-page-content'); const rect = pageElement.getBoundingClientRect(); return { pageNumber: pageIndex + 1, width: rect.width, height: rect.height, expectedHeight: (rect.width * 297) / 210, pageOverflow: pageElement.scrollHeight - pageElement.clientHeight, contentOverflow: contentElement ? contentElement.scrollHeight - contentElement.clientHeight : 0 }; }) }; }";

  const rawResult = runPlaywright([
    'eval',
    evaluationScript,
    '--raw'
  ]);

  return JSON.parse(rawResult);
};

/**
 * 校验页面是否严格符合 A4 比例与无溢出要求。
 * @param {{pages:Array<{pageNumber:number,width:number,height:number,expectedHeight:number,pageOverflow:number,contentOverflow:number}>}} metrics 页面指标。
 */
const assertA4Layout = (metrics) => {
  if (!Array.isArray(metrics.pages) || metrics.pages.length === 0) {
    throw new Error('未找到可用于校验的简历分页节点。');
  }

  /** 校验失败信息集合。 */
  const violations = metrics.pages.flatMap((page) => {
    /** 当前页失败信息。 */
    const pageViolations = [];
    /** 当前页高度误差。 */
    const heightDelta = Math.abs(page.height - page.expectedHeight);

    if (heightDelta > PAGE_SIZE_TOLERANCE_PX) {
      pageViolations.push(
        `第 ${page.pageNumber} 页高度异常：实际 ${page.height.toFixed(2)}px，预期 ${page.expectedHeight.toFixed(2)}px。`
      );
    }

    if (page.pageOverflow > OVERFLOW_TOLERANCE_PX) {
      pageViolations.push(`第 ${page.pageNumber} 页容器发生溢出：${page.pageOverflow.toFixed(2)}px。`);
    }

    if (page.contentOverflow > OVERFLOW_TOLERANCE_PX) {
      pageViolations.push(`第 ${page.pageNumber} 页内容区发生溢出：${page.contentOverflow.toFixed(2)}px。`);
    }

    return pageViolations;
  });

  if (violations.length > 0) {
    throw new Error(violations.join('\n'));
  }
};

/**
 * 主执行入口。
 */
const main = () => {
  /** 目标地址。 */
  const targetUrl = process.argv[2] || DEFAULT_TARGET_URL;

  closePlaywrightSession();

  try {
    runPlaywright(['open', targetUrl]);
    const metrics = readPageMetrics();
    assertA4Layout(metrics);
    console.log(`A4 分页校验通过：${targetUrl}`);
  } finally {
    closePlaywrightSession();
  }
};

main();
