import { execFileSync } from 'node:child_process';

/**
 * 默认待检测地址。
 */
const DEFAULT_TARGET_URL = 'http://127.0.0.1:4173';

/**
 * Playwright 会话名称。
 */
const PLAYWRIGHT_SESSION = 'verify-title-style-panel';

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
 * 解析 Playwright `--raw` 返回的 JSON 文本。
 * @param {string} rawValue 原始输出。
 * @returns {any} 解析结果。
 */
const parseRawJson = (rawValue) => {
  /** 首次解析结果。 */
  const firstPass = JSON.parse(rawValue);
  return typeof firstPass === 'string' ? JSON.parse(firstPass) : firstPass;
};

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
 * 校验页面内标题样式编辑面板，并验证 5 级标题都能实时联动。
 * @param {string} targetUrl 待测地址。
 */
const verifyTitleStylePanel = (targetUrl) => {
  runPlaywright(['open', targetUrl]);

  /** 面板与预览联动结果。 */
  const result = parseRawJson(
    runPlaywright([
      'eval',
      "async () => { const panel = Array.from(document.querySelectorAll('.panel-section')).find((element) => element.textContent?.includes('标题样式')); if (!panel) { throw new Error('未找到标题样式面板。'); } const setInputValue = (input, value) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set; setter?.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); }; const applyLevel = (level, fontSize, color, fontWeight) => { const sizeInput = panel.querySelector(`[data-title-level=\"${level}\"][data-title-field=\"fontSize\"]`); const colorInput = panel.querySelector(`[data-title-level=\"${level}\"][data-title-field=\"color\"]`); const weightInput = panel.querySelector(`[data-title-level=\"${level}\"][data-title-field=\"fontWeight\"]`); if (!sizeInput || !colorInput || !weightInput) { throw new Error(`标题样式输入项不完整：${level}`); } setInputValue(sizeInput, fontSize); setInputValue(colorInput, color); setInputValue(weightInput, fontWeight); }; applyLevel('headerName', '1.88rem', '#112233', '800'); applyLevel('headerJobTitle', '1.24rem', '#223344', '600'); applyLevel('sectionTitle', '1.56rem', '#334455', '800'); applyLevel('entryPrimaryTitle', '1.18rem', '#445566', '700'); applyLevel('entrySecondaryTitle', '1.06rem', '#556677', '500'); await new Promise((resolve) => setTimeout(resolve, 100)); const readStyle = (selector) => { const element = document.querySelector(selector); if (!element) { throw new Error(`未找到预览节点：${selector}`); } const style = window.getComputedStyle(element); return { fontSize: style.fontSize, color: style.color, fontWeight: style.fontWeight, text: element.textContent || '' }; }; const intentionInHeader = Array.from(document.querySelectorAll('.contact-list li')).some((element) => (element.textContent || '').includes('求职意向')); const intentionSection = Array.from(document.querySelectorAll('.resume-section-title-text')).some((element) => (element.textContent || '').includes('求职意向')); return JSON.stringify({ headerName: readStyle('.resume-header-name'), headerJobTitle: readStyle('.resume-header-job-title'), sectionTitle: readStyle('.resume-section-title-text'), entryPrimaryTitle: readStyle('.timeline-title-row .resume-entry-primary-title'), entrySecondaryTitle: readStyle('.timeline-title-row .resume-entry-secondary-title'), schoolTitle: readStyle('.simple-title-text.resume-entry-secondary-title'), intentionInHeader, intentionSection }); }",
      '--raw'
    ])
  );

  /**
   * 断言单个标题样式。
   * @param {{fontSize:string,color:string,fontWeight:string}} actual 实际样式。
   * @param {{fontSize:number,color:string,fontWeight:string}} expected 预期样式。
   * @param {string} label 标题标签。
   */
  const assertStyle = (actual, expected, label) => {
    if (Math.abs(Number.parseFloat(actual.fontSize) - expected.fontSize) > 0.5) {
      throw new Error(`${label} 字号联动失败。实际 ${actual.fontSize}。`);
    }

    if (actual.color !== expected.color) {
      throw new Error(`${label} 颜色联动失败。实际 ${actual.color}。`);
    }

    if (actual.fontWeight !== expected.fontWeight) {
      throw new Error(`${label} 字重联动失败。实际 ${actual.fontWeight}。`);
    }
  };

  assertStyle(result.headerName, { fontSize: 30.08, color: 'rgb(17, 34, 51)', fontWeight: '800' }, '姓名标题');
  assertStyle(result.headerJobTitle, { fontSize: 19.84, color: 'rgb(34, 51, 68)', fontWeight: '600' }, '岗位标题');
  assertStyle(result.sectionTitle, { fontSize: 24.96, color: 'rgb(51, 68, 85)', fontWeight: '800' }, '分节标题');
  assertStyle(result.entryPrimaryTitle, { fontSize: 18.88, color: 'rgb(68, 85, 102)', fontWeight: '700' }, '条目主标题');
  assertStyle(result.entrySecondaryTitle, { fontSize: 16.96, color: 'rgb(85, 102, 119)', fontWeight: '500' }, '条目副标题');
  assertStyle(result.schoolTitle, { fontSize: 16.96, color: 'rgb(85, 102, 119)', fontWeight: '500' }, '学校标题');

  if (result.intentionInHeader) {
    throw new Error('求职意向仍出现在简历头部。');
  }

  if (result.intentionSection) {
    throw new Error('求职意向分节仍出现在正文中。');
  }
};

/**
 * 主入口。
 */
const main = () => {
  /** 待检测地址。 */
  const targetUrl = process.argv[2] || DEFAULT_TARGET_URL;

  closeSession();

  try {
    verifyTitleStylePanel(targetUrl);
    console.log(`标题样式面板校验通过：${targetUrl}`);
  } finally {
    closeSession();
  }
};

main();
