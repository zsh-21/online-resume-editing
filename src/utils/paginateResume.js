/**
 * 分页工具默认配置。
 */
const DEFAULT_OPTIONS = {
  /** 标题至少要与后续内容保留的高度。 */
  headingKeepWithNextPx: 28
};

/**
 * 生成顺序内容块列表。
 * @param {object} resumeData 简历数据。
 * @returns {Array<object>} 顺序块列表。
 */
export const createResumeBlocks = (resumeData) => {
  /** 块计数器。 */
  let blockIndex = 0;

  /**
   * 创建块对象。
   * @param {string} kind 块类型。
   * @param {object} payload 块内容。
   * @returns {object} 标准块对象。
   */
  const createBlock = (kind, payload) => ({
    id: `${kind}_${(blockIndex += 1)}`,
    kind,
    ...payload
  });

  /** 顺序块集合。 */
  const blocks = [];

  blocks.push(createBlock('sectionTitle', { iconKey: 'summary', title: '个人简介' }));
  blocks.push(createBlock('paragraph', { text: resumeData.summary || '', splitBehavior: 'line' }));

  blocks.push(createBlock('sectionTitle', { iconKey: 'skill', title: '核心技能' }));
  resumeData.skills.forEach((skill) => {
    blocks.push(
      createBlock('skillItem', {
        text: skill.description || '请填写技能描述',
        splitBehavior: 'line'
      })
    );
  });

  blocks.push(createBlock('sectionTitle', { iconKey: 'experience', title: '工作经历' }));
  resumeData.experiences.forEach((experience) => {
    blocks.push(
      createBlock('timelineHeading', {
        left: experience.company || '公司名称',
        right: experience.role || '岗位名称'
      })
    );
    blocks.push(
      createBlock('paragraph', {
        text: `${experience.startDate || '开始时间'} - ${experience.endDate || '结束时间'}${
          experience.location ? ` ｜ ${experience.location}` : ''
        }`,
        muted: true,
        splitBehavior: 'line'
      })
    );
    blocks.push(
      createBlock('paragraph', {
        text: `项目简介：${experience.projectSummary || '请填写项目简介。'}`,
        splitBehavior: 'line'
      })
    );
    blocks.push(
      createBlock('paragraph', {
        text: `核心职责与成果：${experience.responsibilityResults || '请填写核心职责与成果。'}`,
        splitBehavior: 'line'
      })
    );
    blocks.push(
      createBlock('paragraph', {
        text: `技术栈：${experience.techStack || '请填写技术栈。'}`,
        muted: true,
        splitBehavior: 'line'
      })
    );
  });

  blocks.push(createBlock('sectionTitle', { iconKey: 'project', title: '项目经历' }));
  resumeData.projects.forEach((project) => {
    blocks.push(
      createBlock('timelineHeading', {
        left: project.name || '项目名称',
        right: project.role || '承担角色'
      })
    );
    blocks.push(
      createBlock('paragraph', {
        text: `${project.startDate || '开始时间'} - ${project.endDate || '结束时间'}`,
        muted: true,
        splitBehavior: 'line'
      })
    );
    blocks.push(
      createBlock('paragraph', {
        text: `技术栈：${project.techStack || '请填写技术栈。'}`,
        muted: true,
        splitBehavior: 'line'
      })
    );
    blocks.push(
      createBlock('paragraph', {
        text: project.highlights || '请填写项目亮点。',
        splitBehavior: 'line'
      })
    );
  });

  blocks.push(createBlock('sectionTitle', { iconKey: 'education', title: '教育背景' }));
  resumeData.education.forEach((edu) => {
    blocks.push(createBlock('simpleTitle', { text: edu.school || '学校名称' }));
    blocks.push(
      createBlock('paragraph', {
        text: `${edu.major || '专业'} ｜ ${edu.degree || '学历'}`,
        splitBehavior: 'line'
      })
    );
    blocks.push(
      createBlock('paragraph', {
        text: `${edu.startDate || '开始时间'} - ${edu.endDate || '结束时间'}`,
        muted: true,
        splitBehavior: 'line'
      })
    );
  });

  blocks.push(createBlock('sectionTitle', { iconKey: 'summary', title: '自我评价' }));
  blocks.push(createBlock('paragraph', { text: resumeData.selfEvaluation || '', splitBehavior: 'line' }));

  return blocks;
};

/**
 * 克隆块对象。
 * @param {object} block 原始块。
 * @param {Partial<object>} patch 覆盖字段。
 * @returns {object} 新块对象。
 */
const cloneBlock = (block, patch) => ({
  ...block,
  ...patch,
  id: `${block.id}_${Math.random().toString(36).slice(2, 8)}`
});

/**
 * 尝试将可拆分文本块拆成两段。
 * @param {object} block 原始块。
 * @param {number} remainingHeight 当前页剩余高度。
 * @param {(block: object) => number} measureHeight 高度测量函数。
 * @returns {{ fit: object; rest: object } | null} 拆分结果。
 */
const splitTextBlock = (block, remainingHeight, measureHeight) => {
  /** 原始文本。 */
  const sourceText = block.text || '';
  if (!sourceText.trim()) {
    return null;
  }

  /** 当前已知可放下的最大字符数。 */
  let bestLength = 0;
  /** 二分左边界。 */
  let left = 1;
  /** 二分右边界。 */
  let right = sourceText.length - 1;

  while (left <= right) {
    /** 当前测试位置。 */
    const middle = Math.floor((left + right) / 2);
    /** 当前前缀。 */
    const prefix = sourceText.slice(0, middle);
    /** 当前前缀高度。 */
    const currentHeight = measureHeight(cloneBlock(block, { text: prefix }));

    if (currentHeight <= remainingHeight) {
      bestLength = middle;
      left = middle + 1;
    } else {
      right = middle - 1;
    }
  }

  if (bestLength <= 0 || bestLength >= sourceText.length) {
    return null;
  }

  /** 更自然的分割位置。 */
  const preferredBreakIndex = Math.max(
    sourceText.lastIndexOf('。', bestLength),
    sourceText.lastIndexOf('，', bestLength),
    sourceText.lastIndexOf('；', bestLength),
    sourceText.lastIndexOf('：', bestLength),
    sourceText.lastIndexOf(' ', bestLength)
  );

  /** 实际分割位置。 */
  const splitIndex = preferredBreakIndex > 0 ? preferredBreakIndex + 1 : bestLength;
  /** 当前页文本。 */
  const fitText = sourceText.slice(0, splitIndex);
  /** 下一页文本。 */
  const restText = sourceText.slice(splitIndex);

  if (!fitText.trim() || !restText.trim()) {
    return null;
  }

  return {
    fit: cloneBlock(block, { text: fitText }),
    rest: cloneBlock(block, { text: restText })
  };
};

/**
 * 将顺序内容块分页装箱。
 * @param {Array<object>} blocks 原始块列表。
 * @param {(block: object) => number} measureHeight 高度测量函数。
 * @param {number} firstPageCapacity 首页可用高度。
 * @param {number} pageCapacity 常规页可用高度。
 * @param {object} options 额外配置。
 * @returns {Array<{ id: string; blocks: Array<object> }>} 分页结果。
 */
export const paginateResumeContent = (
  blocks,
  measureHeight,
  firstPageCapacity,
  pageCapacity,
  options = {}
) => {
  /** 合并后的配置。 */
  const config = { ...DEFAULT_OPTIONS, ...options };
  /** 待处理块队列。 */
  const queue = [...blocks];
  /** 最终分页结果。 */
  const pages = [];

  /**
   * 创建空白页面。
   * @param {number} pageIndex 页索引。
   * @returns {{ id: string; blocks: Array<object> }} 新页面。
   */
  const createPage = (pageIndex) => ({
    id: `page_${pageIndex + 1}`,
    blocks: []
  });

  /** 当前页索引。 */
  let pageIndex = 0;
  /** 当前页面对象。 */
  let currentPage = createPage(pageIndex);
  /** 当前页面剩余高度。 */
  let remainingHeight = firstPageCapacity;

  while (queue.length > 0) {
    /** 当前处理块。 */
    const currentBlock = queue.shift();
    if (!currentBlock) {
      break;
    }

    /** 当前块高度。 */
    const blockHeight = measureHeight(currentBlock);

    if (currentBlock.kind === 'sectionTitle') {
      /** 标题后的下一个块。 */
      const nextBlock = queue[0];
      /** 标题保护高度。 */
      const keepHeight = nextBlock ? measureHeight(nextBlock) : 0;

      if (
        currentPage.blocks.length > 0 &&
        blockHeight + Math.min(keepHeight, config.headingKeepWithNextPx) > remainingHeight
      ) {
        pages.push(currentPage);
        pageIndex += 1;
        currentPage = createPage(pageIndex);
        remainingHeight = pageCapacity;
      }
    }

    if (blockHeight <= remainingHeight) {
      currentPage.blocks.push(currentBlock);
      remainingHeight -= blockHeight;
      continue;
    }

    if (currentBlock.splitBehavior === 'line') {
      /** 文本拆分结果。 */
      const splitResult = splitTextBlock(currentBlock, remainingHeight, measureHeight);

      if (splitResult) {
        currentPage.blocks.push(splitResult.fit);
        pages.push(currentPage);
        pageIndex += 1;
        currentPage = createPage(pageIndex);
        remainingHeight = pageCapacity;
        queue.unshift(splitResult.rest);
        continue;
      }
    }

    if (currentPage.blocks.length === 0) {
      currentPage.blocks.push(currentBlock);
      pages.push(currentPage);
      pageIndex += 1;
      currentPage = createPage(pageIndex);
      remainingHeight = pageCapacity;
      continue;
    }

    pages.push(currentPage);
    pageIndex += 1;
    currentPage = createPage(pageIndex);
    remainingHeight = pageCapacity;
    queue.unshift(currentBlock);
  }

  if (currentPage.blocks.length > 0 || pages.length === 0) {
    pages.push(currentPage);
  }

  return pages;
};
