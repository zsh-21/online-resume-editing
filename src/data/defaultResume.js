/**
 * 默认简历数据版本号。
 */
export const RESUME_STORAGE_VERSION = '1.0.0';

/**
 * 创建带唯一后缀的本地数据项。
 * @param {string} prefix 前缀。
 * @returns {string} 唯一键。
 */
const createId = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;

/**
 * 默认简历数据。
 */
export const defaultResumeData = {
  /** 基础信息 */
  profile: {
    /** 姓名 */
    name: '张三',
    /** 目标岗位 */
    jobTitle: '前端开发工程师',
    /** 求职意向 */
    intention: '前端开发工程师 / Web 前端',
    /** 邮箱 */
    email: 'zhangsan@example.com',
    /** 电话 */
    phone: '13800138000',
    /** 所在地 */
    location: '重庆',
    /** 个人网站 */
    website: 'https://portfolio.example.com',
    /** GitHub */
    github: 'https://github.com/example'
  },
  /** 个人总结 */
  summary:
    '5年前端开发经验，熟悉 React/Vue 生态与工程化体系，具备从需求分析、架构设计、性能优化到交付上线的完整项目经验。',
  /** 核心技能描述列表 */
  skills: [
    { id: createId('skill'), description: '熟练使用 TypeScript 进行中大型前端项目开发与类型治理。' },
    { id: createId('skill'), description: '具备 React 组件设计、状态管理与性能优化的实践经验。' },
    { id: createId('skill'), description: '掌握 Vue3 组合式 API 与工程化构建流程。' },
    { id: createId('skill'), description: '能够落地 Vite/Webpack 构建优化与发布流程规范。' }
  ],
  /** 工作经历 */
  experiences: [
    {
      id: createId('exp'),
      company: '重庆某科技有限公司',
      role: '高级前端开发工程师',
      startDate: '2023.01',
      endDate: '至今',
      location: '重庆',
      projectSummary: '负责公司中后台与官网产品线的前端建设和重构升级。',
      responsibilityResults:
        '推动组件库标准化与性能治理，页面平均首屏渲染时间下降30%，并提升团队交付效率。',
      techStack: 'React + TypeScript + Vite + Ant Design'
    },
    {
      id: createId('exp'),
      company: '某互联网公司',
      role: '前端开发工程师',
      startDate: '2020.07',
      endDate: '2022.12',
      location: '成都',
      projectSummary: '参与多个核心业务模块迭代与平台能力建设。',
      responsibilityResults:
        '落地埋点监控与异常告警体系，显著提升线上问题定位效率和迭代稳定性。',
      techStack: 'Vue3 + TypeScript + ECharts + Pinia'
    }
  ],
  /** 项目经历 */
  projects: [
    {
      id: createId('project'),
      name: '智能办公平台',
      role: '前端负责人',
      startDate: '2024.10',
      endDate: '2025.01',
      techStack: 'React + TypeScript + Tailwind + Node',
      highlights:
        '建设在线文档生成与模板系统，支持配置化快速扩展，需求交付效率提升60%。'
    },
    {
      id: createId('project'),
      name: '大屏可视化平台',
      role: '核心开发',
      startDate: '2024.05',
      endDate: '2024.09',
      techStack: 'Vue3 + ECharts + Mapbox',
      highlights:
        '优化海量点位渲染链路，关键页面数据更新耗时由4秒降至100毫秒级。'
    }
  ],
  /** 教育经历 */
  education: [
    {
      id: createId('edu'),
      school: '重庆理工大学',
      major: '软件工程',
      degree: '本科',
      startDate: '2016.09',
      endDate: '2020.06'
    }
  ],
  /** 自我评价 */
  selfEvaluation:
    '注重工程质量与协作效率，擅长通过抽象复用与性能治理提升系统可维护性，能够快速推动需求落地。'
};
