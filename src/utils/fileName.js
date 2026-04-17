/**
 * 日期格式化为 YYYYMMDD。
 * @returns {string} 日期字符串。
 */
const formatDate = () => {
  /** 当前日期对象 */
  const now = new Date();
  /** 年 */
  const year = String(now.getFullYear());
  /** 月 */
  const month = String(now.getMonth() + 1).padStart(2, '0');
  /** 日 */
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

/**
 * 清洗文件名非法字符。
 * @param {string} text 文本。
 * @returns {string} 清洗后文本。
 */
const sanitize = (text) => text.replace(/[\\/:*?"<>|]/g, '_').trim();

/**
 * 构建导出文件名。
 * @param {string} name 姓名。
 * @param {string} jobTitle 岗位。
 * @param {'pdf'|'docx'} ext 扩展名。
 * @returns {string} 文件名。
 */
export const buildExportFileName = (name, jobTitle, ext) => {
  /** 文件前缀 */
  const prefix = sanitize(name || '匿名');
  /** 岗位片段 */
  const role = sanitize(jobTitle || '前端开发工程师');
  return `${prefix}_${role}_简历_${formatDate()}.${ext}`;
};
